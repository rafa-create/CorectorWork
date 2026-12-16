const path = require("path");
const fs = require("fs");
const { spawn } = require("child_process");
const express = require("express");
const cors = require("cors");
const multer = require("multer");
const NSpell = require("nspell");

const PORT = Number(process.env.PORT || 4000);
const UPLOADS_DIR = path.join(__dirname, "uploads");
const OCR_MAX_CONCURRENT = 1;
const OCR_TIMEOUT_MS = Number(process.env.OCR_TIMEOUT_MS || 90000);
const OCR_PROVIDER_PRIORITY = String(process.env.OCR_PROVIDER_PRIORITY || "ocrspace_first").toLowerCase();
const OCR_SPACE_API_URL = String(process.env.OCR_SPACE_API_URL || "https://api.ocr.space/parse/image");
// Clé via variable d'environnement uniquement (jamais en dur dans le dépôt).
const OCR_SPACE_API_KEY = String(process.env.OCR_SPACE_API_KEY || "");
const OCR_SPACE_LANGUAGE = String(process.env.OCR_SPACE_LANGUAGE || "fre");
const OCR_SPACE_ENGINE = String(process.env.OCR_SPACE_ENGINE || "2");
const OCR_SPACE_TIMEOUT_MS = Number(process.env.OCR_SPACE_TIMEOUT_MS || 45000);

fs.mkdirSync(UPLOADS_DIR, { recursive: true });
const DATA_PATH = path.join(__dirname, "data", "store.json");
fs.mkdirSync(path.dirname(DATA_PATH), { recursive: true });

function loadStore() {
  if (!fs.existsSync(DATA_PATH)) {
    return {
      nextStudentId: 1,
      nextSubmissionId: 1,
      students: [],
      submissions: [],
    };
  }
  try {
    return JSON.parse(fs.readFileSync(DATA_PATH, "utf8"));
  } catch {
    return {
      nextStudentId: 1,
      nextSubmissionId: 1,
      students: [],
      submissions: [],
    };
  }
}

function saveStore(store) {
  fs.writeFileSync(DATA_PATH, JSON.stringify(store, null, 2), "utf8");
}

const store = loadStore();

const app = express();
app.use(cors());
app.use(express.json({ limit: "2mb" }));
app.use("/uploads", express.static(UPLOADS_DIR));

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase() || ".jpg";
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 },
});

function nowIso() {
  return new Date().toISOString();
}

function deleteUploadedImage(filePath) {
  if (!filePath || !fs.existsSync(filePath)) return;
  try {
    fs.unlinkSync(filePath);
  } catch {
    // Best effort cleanup.
  }
}

async function loadFrenchSpell() {
  const dictionaryDir = path.dirname(require.resolve("dictionary-fr"));
  const aff = fs.readFileSync(path.join(dictionaryDir, "index.aff"));
  const dic = fs.readFileSync(path.join(dictionaryDir, "index.dic"));
  return new NSpell({ aff, dic });
}

function fixCase(sourceWord, candidate) {
  if (!candidate) return sourceWord;
  if (sourceWord === sourceWord.toUpperCase()) {
    return candidate.toUpperCase();
  }
  if (sourceWord[0] && sourceWord[0] === sourceWord[0].toUpperCase()) {
    return candidate[0].toUpperCase() + candidate.slice(1);
  }
  return candidate;
}

function normalizeWordForCompare(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function isSentenceStart(text, offset) {
  if (!offset || offset <= 0) return true;
  const before = String(text || "").slice(0, offset).trimEnd();
  if (!before) return true;
  const lastChar = before[before.length - 1];
  return /[.!?\n\r]/.test(lastChar);
}

function withTimeout(promise, timeoutMs) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Timeout spell init after ${timeoutMs}ms`));
    }, timeoutMs);

    promise
      .then((value) => {
        clearTimeout(timer);
        resolve(value);
      })
      .catch((error) => {
        clearTimeout(timer);
        reject(error);
      });
  });
}

async function getSpellChecker(appRef) {
  if (appRef.locals.spellInstance) {
    return appRef.locals.spellInstance;
  }
  if (!appRef.locals.spellPromise) {
    appRef.locals.spellPromise = withTimeout(loadFrenchSpell(), 15000)
      .then((spell) => {
        appRef.locals.spellInstance = spell;
        return spell;
      })
      .catch((error) => {
        appRef.locals.spellPromise = null;
        throw error;
      });
  }
  return appRef.locals.spellPromise;
}

async function runOcrWithLocalWorker(imagePath) {
  const workerScript = path.join(__dirname, "ocr-worker.js");
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [workerScript, imagePath], {
      stdio: ["ignore", "pipe", "pipe"],
    });
    let settled = false;
    let stdout = "";
    let stderr = "";

    const finish = (error, text) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeoutId);
      child.removeAllListeners();
      if (error) {
        reject(error);
      } else {
        resolve(text || "");
      }
    };

    const timeoutId = setTimeout(() => {
      const timeoutError = new Error(`OCR timeout after ${OCR_TIMEOUT_MS}ms`);
      timeoutError.code = "OCR_TIMEOUT";
      if (!child.killed) child.kill("SIGKILL");
      finish(timeoutError);
    }, OCR_TIMEOUT_MS);

    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString();
    });

    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });

    child.on("error", (error) => {
      finish(error);
    });

    child.on("exit", (code, signal) => {
      if (settled) return;
      try {
        const parsed = JSON.parse(stdout || "{}");
        if (parsed.ok) {
          finish(null, String(parsed.text || "").trim());
          return;
        }
        finish(new Error(parsed.error || stderr || "OCR worker failed"));
      } catch (_error) {
        finish(
          new Error(
            `OCR worker exited unexpectedly (code=${code}, signal=${signal || "none"}): ${stderr || stdout || "no output"}`
          )
        );
      }
    });
  });
}

async function runOcrWithOcrSpace(imagePath) {
  const imageBuffer = fs.readFileSync(imagePath);
  const formData = new FormData();
  formData.append("apikey", OCR_SPACE_API_KEY);
  formData.append("language", OCR_SPACE_LANGUAGE);
  formData.append("OCREngine", OCR_SPACE_ENGINE);
  formData.append("file", new Blob([imageBuffer]), path.basename(imagePath));

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), OCR_SPACE_TIMEOUT_MS);

  try {
    const response = await fetch(OCR_SPACE_API_URL, {
      method: "POST",
      body: formData,
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`OCR.space HTTP ${response.status}`);
    }
    const payload = await response.json();
    if (payload?.IsErroredOnProcessing) {
      throw new Error(`OCR.space processing error: ${payload?.ErrorMessage || payload?.ErrorDetails || "unknown"}`);
    }
    const parsedText = Array.isArray(payload?.ParsedResults)
      ? payload.ParsedResults.map((item) => String(item?.ParsedText || "")).join("\n")
      : "";
    const normalized = parsedText.trim();
    if (!normalized) {
      throw new Error("OCR.space returned empty text");
    }
    return normalized;
  } catch (error) {
    if (error?.name === "AbortError") {
      const timeoutError = new Error(`OCR.space timeout after ${OCR_SPACE_TIMEOUT_MS}ms`);
      timeoutError.code = "OCR_TIMEOUT";
      throw timeoutError;
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

async function runOcr(imagePath) {
  if (OCR_PROVIDER_PRIORITY === "local_first") {
    return runOcrWithLocalWorker(imagePath);
  }
  if (!OCR_SPACE_API_KEY) {
    return runOcrWithLocalWorker(imagePath);
  }
  try {
    return await runOcrWithOcrSpace(imagePath);
  } catch (error) {
    console.warn("OCR.space indisponible, fallback local:", String(error?.message || error));
    return runOcrWithLocalWorker(imagePath);
  }
}

function correctOrthography(rawText, spell) {
  let mistakes = 0;
  const suggestions = [];

  const correctedText = rawText.replace(/\b[\p{L}’-]+\b/gu, (word, offset, fullText) => {
    const lower = word.toLowerCase();
    if (spell.correct(lower)) {
      return word;
    }

    const proposed = spell.suggest(lower)[0];
    if (!proposed) {
      return word;
    }

    const correctedWord = fixCase(word, proposed);
    const normalizedOriginal = normalizeWordForCompare(word);
    const normalizedCorrected = normalizeWordForCompare(correctedWord);

    // Ignore no-op corrections (ex: "Gauguin" -> "Gauguin").
    if (!normalizedCorrected || normalizedOriginal === normalizedCorrected) {
      return word;
    }

    // Keep proper names untouched to avoid false positives (ex: "Taratonga" -> "Maratona"),
    // except when the token is at sentence start where normal words are often capitalized.
    if (/^[A-ZÀ-ÖØ-Ý][\p{L}’-]+$/u.test(word) && !isSentenceStart(fullText, offset)) {
      return word;
    }

    mistakes += 1;
    suggestions.push({ original: word, corrected: correctedWord });
    return correctedWord;
  });

  const orthographyScore = Math.max(0, Math.min(20, Number((20 - mistakes * 0.5).toFixed(2))));

  return {
    correctedText,
    mistakes,
    orthographyScore,
    suggestions,
  };
}

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    ocr_in_progress: Number(app.locals.ocrInProgress || 0),
    ocr_max_concurrent: OCR_MAX_CONCURRENT,
    ocr_provider_priority: OCR_PROVIDER_PRIORITY,
  });
});

app.get("/api/students", (_req, res) => {
  const students = store.students
    .map((student) => {
      const studentSubs = store.submissions.filter((submission) => submission.student_id === student.id);
      const average =
        studentSubs.length > 0
          ? Number(
              (
                studentSubs.reduce((sum, item) => sum + Number(item.score_orthography || 0), 0) /
                studentSubs.length
              ).toFixed(2)
            )
          : null;
      return {
        ...student,
        average_orthography: average,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, "fr"));
  res.json(students);
});

app.post("/api/students", (req, res) => {
  const name = String(req.body?.name || "").trim();
  const className = String(req.body?.className || "").trim();

  if (!name) {
    res.status(400).json({ error: "Le nom de l'élève est obligatoire." });
    return;
  }

  const created = {
    id: store.nextStudentId++,
    name,
    class_name: className || null,
    created_at: nowIso(),
  };
  store.students.push(created);
  saveStore(store);
  res.status(201).json(created);
});

app.delete("/api/students/:id", (req, res) => {
  const studentId = Number(req.params.id);
  if (!Number.isInteger(studentId)) {
    res.status(400).json({ error: "Identifiant d'élève invalide." });
    return;
  }

  const studentIndex = store.students.findIndex((item) => item.id === studentId);
  if (studentIndex < 0) {
    res.status(404).json({ error: "Élève introuvable." });
    return;
  }

  const removedStudent = store.students[studentIndex];
  store.students.splice(studentIndex, 1);

  const removedSubmissions = store.submissions.filter((item) => item.student_id === studentId);
  for (const submission of removedSubmissions) {
    if (submission?.image_path) {
      const uploadPath = path.join(UPLOAD_DIR, submission.image_path);
      deleteUploadedImage(uploadPath);
    }
  }
  store.submissions = store.submissions.filter((item) => item.student_id !== studentId);

  saveStore(store);
  res.json({
    ok: true,
    removed_student_id: removedStudent.id,
    removed_submissions: removedSubmissions.length,
  });
});

app.get("/api/students/:id/submissions", (req, res) => {
  const studentId = Number(req.params.id);
  if (!Number.isInteger(studentId)) {
    res.status(400).json({ error: "Identifiant d'élève invalide." });
    return;
  }

  const student = store.students.find((item) => item.id === studentId);
  if (!student) {
    res.status(404).json({ error: "Élève introuvable." });
    return;
  }

  const submissions = store.submissions
    .filter((item) => item.student_id === studentId)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .map((item) => ({
      ...item,
      criteria: item.criteria,
    }));

  res.json({ student, submissions });
});

app.get("/api/submissions/:id", (req, res) => {
  const submissionId = Number(req.params.id);
  if (!Number.isInteger(submissionId)) {
    res.status(400).json({ error: "Identifiant de copie invalide." });
    return;
  }

  const submission = store.submissions.find((item) => item.id === submissionId);
  if (!submission) {
    res.status(404).json({ error: "Copie introuvable." });
    return;
  }

  res.json({
    ...submission,
    criteria: submission.criteria,
  });
});

app.post("/api/submissions", upload.single("image"), async (req, res) => {
  const studentId = Number(req.body?.studentId);
  const title = String(req.body?.title || "").trim();
  const image = req.file;

  if (!Number.isInteger(studentId)) {
    res.status(400).json({ error: "studentId est obligatoire." });
    return;
  }

  const student = store.students.find((item) => item.id === studentId);
  if (!student) {
    res.status(404).json({ error: "Élève introuvable." });
    return;
  }

  if (!image) {
    res.status(400).json({ error: "Image de copie obligatoire." });
    return;
  }

  if (Number(app.locals.ocrInProgress || 0) >= OCR_MAX_CONCURRENT) {
    deleteUploadedImage(image.path);
    res.set("Retry-After", "20");
    res.status(429).json({
      error: "Traitement déjà en cours sur le serveur. Réessaie dans quelques instants.",
    });
    return;
  }

  const imagePath = image.path;
  app.locals.ocrInProgress = Number(app.locals.ocrInProgress || 0) + 1;
  try {
    const rawText = await runOcr(imagePath);
    let spell = null;
    try {
      spell = await getSpellChecker(app);
    } catch (error) {
      console.warn("Dictionnaire indisponible:", String(error?.message || error));
    }
    const orthography = spell
      ? correctOrthography(rawText, spell)
      : {
          correctedText: rawText,
          mistakes: 0,
          orthographyScore: 20,
          suggestions: [],
        };

    const criteria = {
      orthographe: {
        score: orthography.orthographyScore,
        mistakes: orthography.mistakes,
      },
    };

    const created = {
      id: store.nextSubmissionId++,
      student_id: studentId,
      title: title || "Copie sans titre",
      image_path: image.filename,
      text_raw: rawText,
      text_corrected: orthography.correctedText,
      mistakes_count: orthography.mistakes,
      score_orthography: orthography.orthographyScore,
      spelling_suggestions: orthography.suggestions,
      criteria,
      created_at: nowIso(),
    };

    store.submissions.push(created);
    saveStore(store);
    res.status(201).json({
      ...created,
      criteria,
      image_url: `/uploads/${created.image_path}`,
    });
  } catch (error) {
    deleteUploadedImage(imagePath);
    if (error?.code === "OCR_TIMEOUT") {
      res.status(504).json({
        error:
          "Le traitement est trop long pour cette image. Réessaie avec une image plus nette ou plus légère.",
      });
      return;
    }
    res.status(500).json({ error: "Impossible de traiter la copie.", details: String(error?.message || error) });
  } finally {
    app.locals.ocrInProgress = Math.max(0, Number(app.locals.ocrInProgress || 1) - 1);
  }
});

async function start() {
  app.locals.spellPromise = null;
  app.locals.spellInstance = null;
  app.locals.ocrInProgress = 0;

  app.listen(PORT, () => {
    console.log(`API Corector démarrée sur http://localhost:${PORT}`);
  });
}

start().catch((error) => {
  console.error("Échec au démarrage:", error);
  process.exit(1);
});
