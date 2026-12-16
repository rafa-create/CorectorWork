// CorectorWork — démo publique sans stockage.
// Un seul Worker : page web + API JSON même origine, Workers AI en mémoire.
// Aucun D1/R2/KV, aucune persistance des images ni des textes, aucun log de contenu.
import {
  DEFAULT_MODEL,
  MAX_IMAGE_BYTES,
  buildCorrectMessages,
  buildRereadMessages,
  buildTranscribeMessages,
  bytesToBase64,
  detectImageType,
  extractModelText,
  mergeReread,
  modelParams,
  normalizeCorrection,
  normalizeTranscription,
  parseJsonLoose,
  validateCorrectText,
} from "./lib.js";
import { PAGE } from "./page.js";
import { FIXTURE_THUMBS } from "./fixtures-thumbs.js";

const SECURITY_HEADERS = {
  "content-security-policy":
    "default-src 'self'; img-src 'self' blob: data: https://raw.githubusercontent.com; style-src 'unsafe-inline'; " +
    "script-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; " +
    "frame-ancestors 'none'; form-action 'self'",
  "x-content-type-options": "nosniff",
  "referrer-policy": "no-referrer",
  "cache-control": "no-store",
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", ...SECURITY_HEADERS },
  });
}

function fail(status, error) {
  return json({ error }, status);
}

// Même origine : refuse les POST émis par un autre site dans le navigateur
// d'un visiteur. Les clients sans en-tête Origin (curl) restent soumis au
// rate limiting.
function isCrossSite(request) {
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      return new URL(origin).host !== new URL(request.url).host;
    } catch {
      return true;
    }
  }
  const site = request.headers.get("sec-fetch-site");
  return site === "cross-site";
}

// Repli mémoire (par isolate) si le binding ratelimit est absent en local.
const fallbackHits = new Map();
async function rateLimited(env, request, route, delta) {
  const ip = request.headers.get("cf-connecting-ip") || "inconnu";
  const key = `${route}:${ip}`;
  if (env.RATE_LIMITER && typeof env.RATE_LIMITER.limit === "function") {
    try {
      const { success } = await env.RATE_LIMITER.limit({ key, delta });
      return !success;
    } catch {
      return false; // ne jamais bloquer la démo sur une panne du limiteur
    }
  }
  const now = Date.now();
  const hits = (fallbackHits.get(key) || []).filter((t) => now - t < 60_000);
  if (hits.length + delta > 20) return true;
  for (let i = 0; i < delta; i++) hits.push(now);
  fallbackHits.set(key, hits);
  return false;
}

async function runModel(env, model, messages, maxTokens, options = {}) {
  if (!env.AI || typeof env.AI.run !== "function") {
    throw new Error("Workers AI non configuré sur ce Worker.");
  }
  const call = env.AI.run(model, { messages, ...modelParams(model, maxTokens, options) });
  const timeoutMs = options.timeoutMs || 90_000;
  const timeout = new Promise((_, reject) =>
    setTimeout(() => {
      const err = new Error("Délai dépassé côté modèle.");
      err.code = "MODEL_TIMEOUT";
      reject(err);
    }, timeoutMs)
  );
  return Promise.race([call, timeout]);
}

async function handleTranscribe(request, env) {
  const length = Number(request.headers.get("content-length") || 0);
  if (length > MAX_IMAGE_BYTES + 1024 * 1024) {
    return fail(413, "Image trop volumineuse (8 Mo maximum).");
  }
  let form;
  try {
    form = await request.formData();
  } catch {
    return fail(400, "Envoi invalide : image attendue en multipart.");
  }
  const file = form.get("image");
  if (!file || typeof file.arrayBuffer !== "function") {
    return fail(400, "Image manquante.");
  }
  if (file.size > MAX_IMAGE_BYTES) return fail(413, "Image trop volumineuse (8 Mo maximum).");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = detectImageType(bytes);
  if (!type) return fail(415, "Format non accepté : envoyez une image JPEG, PNG ou WebP.");

  const model = env.TRANSCRIBE_MODEL || DEFAULT_MODEL;
  const dataUrl = `data:${type};base64,${bytesToBase64(bytes)}`;
  const started = Date.now();
  let result;
  try {
    result = await runModel(env, model, buildTranscribeMessages(dataUrl), 1536, {
      timeoutMs: 90_000,
    });
  } catch (err) {
    if (err?.code === "MODEL_TIMEOUT") {
      return fail(
        504,
        "La lecture a pris trop longtemps (copie dense ou modèle lent). Réessayez, ou envoyez une photo plus cadrée, éventuellement en deux moitiés."
      );
    }
    return fail(502, "La transcription a échoué côté modèle. Réessayez dans un instant.");
  }
  const raw = extractModelText(result);
  let transcription = normalizeTranscription(parseJsonLoose(raw), raw);
  if (!transcription.texte.trim()) {
    return fail(502, "Aucun texte n'a pu être lu sur cette image. Essayez une photo plus nette.");
  }
  // Seconde lecture ciblée, uniquement en présence de mots incertains :
  // elle enrichit les alternatives sans réécrire la transcription.
  // Un échec de relecture ne fait pas échouer la transcription.
  let relecture = false;
  // Budget temps : si la première lecture a déjà été longue (copie dense),
  // on rend la transcription sans relecture plutôt que de faire attendre.
  if (transcription.incertains.length && Date.now() - started < 45_000) {
    try {
      const rereadModel = env.REREAD_MODEL || model;
      const reread = await runModel(
        env,
        rereadModel,
        buildRereadMessages(dataUrl, transcription),
        768,
        { temperature: 0.3, timeoutMs: 30_000 }
      );
      const parsed = parseJsonLoose(extractModelText(reread));
      if (parsed) {
        transcription = mergeReread(transcription, parsed);
        relecture = true;
      }
    } catch {
      // on garde la première lecture telle quelle
    }
  }
  return json({
    ...transcription,
    relecture,
    modele: model,
    duree_ms: Date.now() - started,
    stockage: "aucun",
  });
}

async function handleCorrect(request, env) {
  const length = Number(request.headers.get("content-length") || 0);
  if (length > 64 * 1024) return fail(413, "Texte trop volumineux pour la démo.");
  let body;
  try {
    body = await request.json();
  } catch {
    return fail(400, "Corps JSON invalide.");
  }
  const check = validateCorrectText(body?.texte);
  if (!check.ok) return fail(400, check.error);

  const model = env.CORRECT_MODEL || env.TRANSCRIBE_MODEL || DEFAULT_MODEL;
  const started = Date.now();
  let result;
  try {
    result = await runModel(env, model, buildCorrectMessages(check.text), 3072, {
      timeoutMs: 60_000,
    });
  } catch (err) {
    if (err?.code === "MODEL_TIMEOUT") {
      return fail(504, "La correction a pris trop longtemps. Réessayez dans un instant.");
    }
    return fail(502, "La correction a échoué côté modèle. Réessayez dans un instant.");
  }
  const parsed = parseJsonLoose(extractModelText(result));
  if (!parsed) return fail(502, "Réponse du modèle illisible. Réessayez.");
  return json({
    ...normalizeCorrection(parsed, check.text),
    modele: model,
    duree_ms: Date.now() - started,
    stockage: "aucun",
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === "/" || path === "/index.html") {
      if (request.method !== "GET" && request.method !== "HEAD") return fail(405, "Méthode non autorisée.");
      return new Response(request.method === "HEAD" ? null : PAGE, {
        headers: { "content-type": "text/html; charset=utf-8", ...SECURITY_HEADERS },
      });
    }

    // Miniatures des fixtures du rapport de tests, embarquées en base64
    // (les originaux ne sont pas encore dans le dépôt GitHub).
    const fixtureMatch = path.match(/^\/fixtures\/([a-z0-9-]+)\.jpg$/);
    if (fixtureMatch) {
      if (request.method !== "GET" && request.method !== "HEAD") return fail(405, "Méthode non autorisée.");
      const b64 = FIXTURE_THUMBS[fixtureMatch[1]];
      if (!b64) return fail(404, "Fixture introuvable.");
      const binary = atob(b64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      return new Response(request.method === "HEAD" ? null : bytes, {
        headers: {
          "content-type": "image/jpeg",
          "cache-control": "public, max-age=86400",
          "x-content-type-options": "nosniff",
        },
      });
    }

    if (path === "/api/health") {
      if (request.method !== "GET") return fail(405, "Méthode non autorisée.");
      return json({
        ok: true,
        service: "corectorwork-demo",
        stockage: "aucun",
        modele_transcription: env.TRANSCRIBE_MODEL || DEFAULT_MODEL,
        modele_correction: env.CORRECT_MODEL || env.TRANSCRIBE_MODEL || DEFAULT_MODEL,
      });
    }

    if (path === "/api/transcribe" || path === "/api/correct") {
      if (request.method !== "POST") return fail(405, "Méthode non autorisée.");
      if (isCrossSite(request)) return fail(403, "Requête inter-site refusée.");
      const route = path === "/api/transcribe" ? "transcribe" : "correct";
      // Transcription = jusqu'à 2 appels modèle (lecture + relecture ciblée).
      if (await rateLimited(env, request, route, route === "transcribe" ? 3 : 1)) {
        return fail(429, "Trop de demandes en peu de temps. Patientez une minute puis réessayez.");
      }
      return route === "transcribe" ? handleTranscribe(request, env) : handleCorrect(request, env);
    }

    return fail(404, "Page introuvable.");
  },
};
