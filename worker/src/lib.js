// Fonctions pures de la démo CorectorWork (testées par worker/test/lib.test.js).
// Aucune persistance : tout est traité en mémoire, le temps de la requête.

export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
export const MAX_TEXT_CHARS = 8000;
export const DEFAULT_MODEL = "@cf/google/gemma-4-26b-a4b-it";

export const CATEGORIES = [
  "orthographe lexicale",
  "accord",
  "conjugaison",
  "homophone",
  "ponctuation",
  "autre",
];

// --- Validation d'image par signature binaire (pas le type déclaré) ---
export function detectImageType(bytes) {
  if (!bytes || bytes.length < 12) return null;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
    bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
  ) return "image/png";
  const riff = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
  const webp = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
  if (riff === "RIFF" && webp === "WEBP") return "image/webp";
  return null;
}

export function bytesToBase64(bytes) {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

// --- Étape 1 : transcription fidèle ---
export const TRANSCRIBE_PROMPT = `Tu es un transcripteur fidèle de copies d'élèves en français. Transcris EXACTEMENT le texte visible dans l'image, ligne par ligne, dans l'ordre de lecture.

Règles absolues :
- Conserve les fautes d'orthographe, les accents manquants ou faux, la ponctuation et les majuscules EXACTEMENT tels qu'écrits. Ne corrige RIEN, même si un mot te semble fautif, même si tu reconnais un texte connu : transcris les lettres que tu vois, pas le texte que tu connais.
- Si deux mots sont écrits collés, laisse-les collés. Si un mot est répété, répète-le. Si un mot n'existe pas en français, écris-le tel quel.
- Vérifie chaque mot lettre par lettre, en particulier les lettres doubles : si une lettre habituellement double est écrite simple (ou l'inverse), transcris-la exactement comme elle est écrite, sans la « réparer ».
- N'ajoute aucun mot, n'en supprime aucun, ne reformule pas.
- Si un mot est illisible, écris [illisible] à sa place.
- Calibration : si l'écriture est mal formée (jeune élève, lettres isolées, suites de lettres), signale largement les lectures incertaines, y compris pour une lettre seule dont la forme est ambiguë, et mets [illisible] quand tu ne peux pas distinguer. Ne complète jamais une suite (alphabet, rangées de clavier, mot connu) par habitude : transcris les formes que tu vois, pas la suite attendue.
- Réponse courte : signale au maximum 12 mots incertains, les plus douteux, avec au maximum 2 alternatives chacun. Ne commente rien.
- Si tu hésites entre plusieurs lectures d'un mot (surtout les noms propres), mets dans le texte la lecture littérale la plus probable d'après les lettres tracées, et signale le mot dans "incertains".
- Les "alternatives" d'un mot incertain sont d'autres lectures DISTINCTES et plausibles, déduites à la fois de la forme des lettres ET du contexte de la phrase (le mot qui donnerait un sens à la phrase doit y figurer s'il est compatible avec le tracé). Ne répète jamais le mot lu dans ses alternatives, ne mets jamais deux fois la même alternative, et n'invente pas d'alternative si tu n'en vois aucune de plausible : laisse alors "alternatives": [].
- Pour chaque mot incertain, compte les lettres tracées, repère la première lettre et les accents visibles, puis cherche le mot français courant — y compris les expressions toutes faites — qui correspond à ce tracé ET rend la phrase idiomatique : il doit figurer dans les alternatives s'il diffère de ta lecture.
- Attention : une alternative n'est pas une correction orthographique déguisée. Si les lettres tracées épellent clairement un mot fautif, ce mot fautif reste dans le texte et tu ne proposes pas sa forme correcte en alternative. Les alternatives ne servent que lorsque le tracé lui-même est ambigu.
- Ignore les lignes du cahier, les marges et les dessins. Inclus le titre et la signature s'ils sont écrits.

Réponds UNIQUEMENT avec un objet JSON valide, sans texte autour, au format :
{"lignes": ["ligne 1", "ligne 2"], "incertains": [{"mot": "mot lu", "ligne": 1, "alternatives": ["autre lecture"]}]}`;

export function buildTranscribeMessages(dataUrl) {
  return [
    {
      role: "user",
      content: [
        { type: "text", text: TRANSCRIBE_PROMPT },
        { type: "image_url", image_url: { url: dataUrl } },
      ],
    },
  ];
}

// Alternatives propres : jamais le mot lu lui-même, jamais de doublon,
// jamais de vide. Comparaison insensible à la casse, mais sensible aux
// accents (foret / forêt sont deux lectures distinctes).
export function dedupeAlternatives(mot, alternatives) {
  const seen = new Set([String(mot ?? "").trim().toLowerCase()]);
  const out = [];
  for (const alt of Array.isArray(alternatives) ? alternatives : []) {
    const clean = String(alt ?? "").trim().slice(0, 80);
    const key = clean.toLowerCase();
    if (!clean || seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
    if (out.length >= 4) break;
  }
  return out;
}

// Seconde lecture ciblée : un seul appel supplémentaire, uniquement si la
// première lecture a signalé des mots incertains. Elle ne réécrit pas la
// transcription (pas de correction silencieuse) : elle réexamine les mots
// incertains lettre par lettre et enrichit leurs alternatives, que
// l'enseignant arbitre à l'étape de validation.
export function buildRereadMessages(dataUrl, transcription) {
  const lignes = Array.isArray(transcription?.lignes) ? transcription.lignes : [];
  const cibles = (Array.isArray(transcription?.incertains) ? transcription.incertains : [])
    .slice(0, 20)
    .map((i) => {
      const contexte = Number.isInteger(i.ligne) && lignes[i.ligne - 1]
        ? ` — ligne ${i.ligne} lue : « ${lignes[i.ligne - 1]} »`
        : "";
      return `- « ${i.mot} »${contexte}`;
    })
    .join("\n");
  const prompt = `Tu relis une copie d'élève en français. Une première transcription fidèle a signalé ces lectures incertaines :

${cibles}

Commence par retranscrire mentalement chaque ligne concernée en entier, mot à mot, pour comprendre la phrase. Puis, pour CHAQUE mot listé, réexamine l'image lettre par lettre à l'endroit correspondant : compte les lettres tracées, identifie la première lettre, les jambages, les boucles et les accents visibles (un accent aigu tracé est un indice fort), et confronte ce tracé au contexte de la phrase entière.
- Cherche activement le mot français courant — y compris les expressions toutes faites et collocations habituelles — qui correspond au tracé ET rend la phrase idiomatique. Si ta première lecture donne un mot qui n'existe pas ou une phrase sans sens, c'est le signe que tu as mal lu les lettres : reprends le tracé jusqu'à trouver la lecture qui explique à la fois les lettres et le sens.
- Méthode du mot manquant : remplace mentalement chaque mot incertain par « ___ » dans sa phrase et demande-toi quel mot français compléterait le sens de la phrase entière (sujet, verbe, compléments déjà lus) ; confronte ensuite ce candidat au tracé lettre par lettre. S'il est compatible avec les lettres, il doit apparaître en lecture retenue ou en alternative. Exemple de raisonnement : dans « boire un verre d'___ », le sens appelle « eau », à confirmer par le tracé. Ce raisonnement sert à LIRE, pas à corriger : si le tracé épelle clairement un mot fautif, on garde le mot fautif.
- "lecture_retenue" : la lecture littérale la plus probable d'après les lettres tracées.
- "alternatives" : les autres lectures DISTINCTES plausibles (jamais la répétition du mot initial, jamais de doublon, tableau vide si aucune autre lecture n'est plausible). Le mot idiomatique compatible avec le tracé doit y figurer s'il diffère de la lecture retenue.
- Ne corrige pas l'orthographe : si les lettres épellent clairement un mot fautif, la lecture retenue est ce mot fautif, et sa forme correcte n'est pas une alternative. Une alternative n'existe que si le tracé est réellement ambigu.
- Ne parle que des mots listés, ne retranscris pas la copie.

Réponds UNIQUEMENT avec un objet JSON valide, sans texte autour, au format :
{"relectures": [{"mot": "mot initial", "ligne": 1, "lecture_retenue": "lecture la plus probable", "alternatives": ["autre lecture distincte"]}]}`;
  return [
    {
      role: "user",
      content: [
        { type: "text", text: prompt },
        { type: "image_url", image_url: { url: dataUrl } },
      ],
    },
  ];
}

// Fusionne la seconde lecture dans les incertains : le texte transcrit ne
// change pas, seules les alternatives sont enrichies (lecture retenue en
// tête si elle diffère du mot initial), toujours dédupliquées.
export function mergeReread(transcription, parsed) {
  const incertains = (Array.isArray(transcription?.incertains) ? transcription.incertains : []).map(
    (i) => ({ ...i, alternatives: dedupeAlternatives(i.mot, i.alternatives) })
  );
  const relectures = Array.isArray(parsed?.relectures)
    ? parsed.relectures
    : Array.isArray(parsed?.incertains)
      ? parsed.incertains
      : [];
  for (const r of relectures.slice(0, 40)) {
    if (!r || typeof r.mot !== "string") continue;
    const mot = r.mot.trim();
    const cible =
      incertains.find(
        (i) => i.mot.toLowerCase() === mot.toLowerCase() && (r.ligne == null || i.ligne === r.ligne)
      ) || incertains.find((i) => i.mot.toLowerCase() === mot.toLowerCase());
    if (!cible) continue;
    const retenue = typeof r.lecture_retenue === "string" ? r.lecture_retenue.trim() : "";
    cible.alternatives = dedupeAlternatives(cible.mot, [
      ...(retenue ? [retenue] : []),
      ...(Array.isArray(r.alternatives) ? r.alternatives : []),
      ...cible.alternatives,
    ]);
  }
  return { ...transcription, incertains };
}

// --- Étape 2 : correction (texte seul, après validation humaine) ---
export function buildCorrectMessages(text) {
  const prompt = `Tu corriges l'orthographe d'une copie d'élève en français. Voici le texte transcrit, déjà validé par l'enseignant :

<copie>
${text}
</copie>

Consignes :
- Corrige uniquement l'orthographe, les accords, la conjugaison, les homophones et la ponctuation fautive. Préserve le sens, le style, le vocabulaire et les retours à la ligne. Ne réécris pas, n'améliore pas les phrases correctes.
- Ne signale pas les noms propres, ni [illisible], ni les choix de typographie (espaces avant la ponctuation, guillemets).
- Liste CHAQUE occurrence fautive séparément, dans l'ordre du texte.
- Catégories autorisées, exactement : ${CATEGORIES.map((c) => `"${c}"`).join(", ")}.
- Explication très courte, adaptée à un élève.

Réponds UNIQUEMENT avec un objet JSON valide, sans texte autour, au format :
{"texte_corrige": "le texte corrigé complet", "fautes": [{"original": "mot fautif", "correction": "mot corrigé", "categorie": "accord", "explication": "pourquoi, en quelques mots"}]}
Si le texte ne contient aucune faute, renvoie le texte inchangé et "fautes": [].`;
  return [{ role: "user", content: prompt }];
}

export function validateCorrectText(text) {
  if (typeof text !== "string") return { ok: false, error: "Texte manquant." };
  const trimmed = text.trim();
  if (!trimmed) return { ok: false, error: "Le texte à corriger est vide." };
  if (trimmed.length > MAX_TEXT_CHARS) {
    return { ok: false, error: `Texte trop long (${MAX_TEXT_CHARS} caractères maximum pour la démo).` };
  }
  return { ok: true, text: trimmed };
}

// Barème de la démo : 20 − 0,5 par faute, plancher 0. Note indicative.
export function computeScore(faultCount) {
  const n = Math.max(0, Math.floor(Number(faultCount) || 0));
  return Math.max(0, Math.round((20 - 0.5 * n) * 2) / 2);
}

// --- Lecture des réponses modèle (formats Workers AI variables) ---
export function extractModelText(result) {
  if (!result) return "";
  if (typeof result === "string") return result;
  const content = result?.choices?.[0]?.message?.content;
  if (typeof content === "string" && content.trim()) return content;
  if (typeof result.response === "string" && result.response.trim()) return result.response;
  if (result.response && typeof result.response === "object") return JSON.stringify(result.response);
  if (result.result) return extractModelText(result.result);
  return "";
}

export function parseJsonLoose(text) {
  if (typeof text !== "string") return null;
  const cleaned = text.replace(/```(?:json)?/gi, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
}

export function normalizeTranscription(parsed, rawText) {
  let lignes = [];
  let incertains = [];
  if (parsed && Array.isArray(parsed.lignes)) {
    lignes = parsed.lignes.map((l) => String(l ?? "").replace(/\s+$/u, ""));
    if (Array.isArray(parsed.incertains)) {
      const byKey = new Map();
      for (const i of parsed.incertains.slice(0, 40)) {
        if (!i || typeof i.mot !== "string" || !i.mot.trim()) continue;
        const mot = i.mot.trim().slice(0, 80);
        const ligne = Number.isInteger(i.ligne) ? i.ligne : null;
        const key = `${ligne ?? ""}:${mot.toLowerCase()}`;
        const existing = byKey.get(key);
        if (existing) {
          existing.alternatives = dedupeAlternatives(mot, [
            ...existing.alternatives,
            ...(Array.isArray(i.alternatives) ? i.alternatives : []),
          ]);
        } else {
          byKey.set(key, {
            mot,
            ligne,
            alternatives: dedupeAlternatives(mot, i.alternatives),
          });
        }
      }
      incertains = [...byKey.values()];
    }
  } else if (typeof rawText === "string" && rawText.trim()) {
    // Repli : le modèle n'a pas renvoyé de JSON exploitable, on garde son texte.
    lignes = rawText.replace(/```(?:json)?/gi, "").trim().split(/\r?\n/);
  }
  // Supprime les lignes vides en tête/queue et les doublons de lignes vides.
  lignes = lignes.filter((l, idx, arr) => l.trim() || (idx > 0 && arr[idx - 1].trim()));
  while (lignes.length && !lignes[lignes.length - 1].trim()) lignes.pop();
  return { lignes, incertains, texte: lignes.join("\n") };
}

export function normalizeCorrection(parsed, originalText) {
  const fautes = [];
  if (parsed && Array.isArray(parsed.fautes)) {
    for (const f of parsed.fautes.slice(0, 200)) {
      if (!f || typeof f.original !== "string" || typeof f.correction !== "string") continue;
      const original = f.original.trim().slice(0, 120);
      const correction = f.correction.trim().slice(0, 120);
      if (!original || !correction || original === correction) continue;
      fautes.push({
        original,
        correction,
        categorie: CATEGORIES.includes(f.categorie) ? f.categorie : "autre",
        explication: typeof f.explication === "string" ? f.explication.trim().slice(0, 240) : "",
      });
    }
  }
  const texteCorrige =
    parsed && typeof parsed.texte_corrige === "string" && parsed.texte_corrige.trim()
      ? parsed.texte_corrige.trim()
      : originalText;
  return {
    texte_corrige: texteCorrige,
    fautes,
    nombre_fautes: fautes.length,
    note: computeScore(fautes.length),
    bareme: "Note indicative : 20 − 0,5 point par faute relevée, plancher 0.",
  };
}

// Paramètres d'appel selon le modèle (Gemma 4 : raisonnement désactivé,
// sinon il consomme le budget de sortie et ralentit fortement la réponse —
// vérifié le 2026-12-16 : relecture avec raisonnement = 96 s, inexploitable).
// Température 0 par défaut ; la relecture ciblée monte légèrement pour ne
// pas répéter mécaniquement la première lecture.
export function modelParams(model, maxTokens, options = {}) {
  const params = {
    max_tokens: maxTokens,
    temperature: typeof options.temperature === "number" ? options.temperature : 0,
  };
  if (String(model).includes("gemma-4")) {
    params.chat_template_kwargs = { enable_thinking: false };
  }
  return params;
}
