// Interface de la démo : un seul fichier HTML/CSS/JS, sans dépendance externe.
export const PAGE = `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="description" content="Démo CorectorWork : transcription fidèle d'une copie manuscrite puis correction d'orthographe, sans stockage.">
<title>CorectorWork — démo sans stockage</title>
<style>
  :root{--bg:#f4f6fb;--card:#fff;--ink:#17233b;--muted:#5a6a86;--accent:#1d4ed8;--accent2:#0f766e;
    --warn-bg:#fff7e0;--warn:#8a6d00;--err-bg:#fdecec;--err:#9b1c1c;--line:#dbe3f0;--radius:16px}
  *{box-sizing:border-box}
  body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;background:var(--bg);color:var(--ink);line-height:1.5}
  main{max-width:880px;margin:0 auto;padding:16px 14px 48px}
  header h1{font-size:1.7rem;margin:10px 0 2px}
  header p{color:var(--muted);margin:0 0 14px}
  .privacy{background:var(--warn-bg);border:1px solid #f0dfa0;color:#5c4b00;border-radius:var(--radius);padding:12px 14px;font-size:.93rem;margin-bottom:16px}
  .card{background:var(--card);border:1px solid var(--line);border-radius:var(--radius);padding:16px;margin-bottom:16px;box-shadow:0 1px 3px rgba(20,40,90,.05)}
  .card h2{font-size:1.12rem;margin:0 0 6px}
  .step{display:inline-block;background:var(--accent);color:#fff;border-radius:999px;width:1.55em;height:1.55em;line-height:1.55em;text-align:center;font-size:.9em;margin-right:.45em;vertical-align:-2px}
  .hint{color:var(--muted);font-size:.93rem;margin:4px 0 12px}
  .row{display:flex;gap:10px;flex-wrap:wrap}
  button,.filebtn{appearance:none;border:0;border-radius:12px;background:var(--accent);color:#fff;font-size:1rem;font-weight:600;
    padding:13px 18px;min-height:50px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:8px;flex:1 1 200px}
  button.secondary,.filebtn.secondary{background:#e8eefb;color:var(--accent)}
  button:disabled{opacity:.55;cursor:wait}
  .filebtn input{display:none}
  img.preview{width:100%;max-height:55vh;object-fit:contain;border:1px solid var(--line);border-radius:12px;background:#fafbfe;margin-top:12px}
  textarea{width:100%;min-height:96px;max-height:60vh;border:1px solid var(--line);border-radius:12px;padding:12px;font:inherit;font-size:1.02rem;resize:vertical;background:#fff}
  .split{display:grid;grid-template-columns:1fr;gap:14px}
  @media(min-width:760px){.split{grid-template-columns:1fr 1fr}.split img.preview{margin-top:0;max-height:70vh}}
  .uncertain{margin-top:10px;font-size:.93rem}
  .chip{display:inline-block;background:var(--warn-bg);border:1px solid #ecd27a;color:#5c4b00;border-radius:999px;padding:1px 9px;margin:2px 4px 2px 0;font-size:.92em}
  mark{background:#ffe58a;border-radius:3px;padding:0 2px}
  .highlight{white-space:pre-wrap;border:1px dashed var(--line);border-radius:12px;padding:12px;background:#fcfdff;font-size:.98rem;margin-top:10px}
  .status{margin-top:12px;font-weight:600;color:var(--accent)}
  .error{margin-top:12px;background:var(--err-bg);color:var(--err);border-radius:12px;padding:12px 14px;font-weight:600}
  .score{font-size:2.4rem;font-weight:800;color:var(--accent2);line-height:1}
  .bareme{color:var(--muted);font-size:.92rem}
  pre.corrected{white-space:pre-wrap;background:#f6fbf9;border:1px solid #cfe8dd;border-radius:12px;padding:14px;font:inherit}
  ul.faults{list-style:none;padding:0;margin:10px 0}
  ul.faults li{border-top:1px solid var(--line);padding:9px 2px}
  .cat{display:inline-block;background:#e8eefb;color:var(--accent);border-radius:999px;padding:1px 9px;font-size:.82rem;font-weight:700;margin-left:6px}
  .expl{color:var(--muted);font-size:.92rem}
  .hidden{display:none!important}
  footer{color:var(--muted);font-size:.88rem;text-align:center;margin-top:8px}
  nav.tabs{display:flex;gap:8px;margin:0 0 16px}
  nav.tabs button{flex:1;background:#e8eefb;color:var(--accent)}
  nav.tabs button[aria-selected="true"]{background:var(--accent);color:#fff}
  .fixture img{width:100%;max-height:300px;object-fit:contain;border:1px solid var(--line);border-radius:12px;background:#fafbfe}
  .fixture .img-missing{border:1px dashed var(--line);border-radius:12px;background:#fafbfe;color:var(--muted);padding:24px 12px;text-align:center}
  .fixture pre{white-space:pre-wrap;background:#fcfdff;border:1px dashed var(--line);border-radius:12px;padding:10px;font:inherit;font-size:.93rem}
  .badge{display:inline-block;border-radius:999px;padding:1px 10px;font-size:.85rem;font-weight:700}
  .badge.partiel{background:var(--warn-bg);color:#5c4b00;border:1px solid #ecd27a}
  .badge.nonvalide{background:var(--err-bg);color:var(--err);border:1px solid #f0b4b4}
  .badge.valide{background:#e2f4ec;color:#0f766e;border:1px solid #a7ddc8}
  .fixture p{margin:6px 0;font-size:.95rem}
  dialog#introDialog{border:1px solid var(--line);border-radius:var(--radius);padding:20px;max-width:min(92vw,480px);color:var(--ink);box-shadow:0 12px 40px rgba(23,35,59,.25)}
  dialog#introDialog::backdrop{background:rgba(23,35,59,.5)}
  dialog#introDialog h2{margin:0 0 10px;font-size:1.2rem}
  dialog#introDialog p{margin:0 0 10px}
  dialog#introDialog .row{margin-top:16px}
  dialog#introDialog a{color:var(--accent);font-weight:600}
  .budget-wrap{overflow-x:auto;margin:10px 0}
  table.budget{border-collapse:collapse;width:100%;min-width:340px;font-size:.93rem}
  table.budget th,table.budget td{border:1px solid var(--line);padding:8px 10px;text-align:left;vertical-align:top}
  table.budget th{background:#e8eefb;color:var(--accent)}
  table.budget td.num{white-space:nowrap;font-weight:600}
</style>
</head>
<body>
<main>
  <header>
    <h1>CorectorWork</h1>
    <p>Photo d'une copie manuscrite → transcription fidèle à valider → correction d'orthographe.</p>
  </header>

  <dialog id="introDialog" aria-labelledby="introTitle">
    <h2 id="introTitle">Prototype de test — pas un correcteur automatique.</h2>
    <p>Les modèles d'IA utilisés (Workers AI) sont encore trop faibles pour lire
    de façon fiable l'écriture manuscrite des élèves.</p>
    <p>La lecture de l'écriture manuscrite reste imparfaite : sur une copie dense,
    environ 1 mot sur 3 peut être faux, et certaines erreurs ne sont pas signalées.
    <strong>Ne notez jamais sans relire et corriger la transcription.</strong></p>
    <p>Ce qui marche le mieux : textes courts et nets, dictées.</p>
    <p>Aucune image ni aucun texte n'est conservé.</p>
    <p>Détail des mesures : <a href="#tests" id="introTestsLink">Rapport de tests</a>.</p>
    <div class="row">
      <button id="introCloseBtn">J'ai compris, tester</button>
    </div>
  </dialog>

  <nav class="tabs" role="tablist" aria-label="Sections">
    <button role="tab" id="tabBtnCorriger" aria-selected="true">Corriger une copie</button>
    <button role="tab" id="tabBtnTests" aria-selected="false">Rapport de tests</button>
  </nav>

  <div class="privacy" role="note" id="privacyBox">
    <strong>Démo publique, sans stockage.</strong> Rien n'est enregistré par l'application :
    pas de compte, pas de base de données, l'image et le texte sont traités en mémoire puis oubliés.
    Ils transitent en revanche par <strong>Cloudflare Workers AI</strong> pour être lus et corrigés :
    n'envoyez pas une copie identifiable si vous ne voulez pas qu'elle passe par ce service.
  </div>

  <section class="card" id="step1">
    <h2><span class="step">1</span>Photographier la copie</h2>
    <p class="hint">Cadrez la page entière, bien droite et sans ombre. La photo est réduite sur votre téléphone avant l'envoi.</p>
    <div class="row">
      <label class="filebtn">Prendre une photo
        <input type="file" id="camera" accept="image/*" capture="environment">
      </label>
      <label class="filebtn secondary">Choisir dans la galerie
        <input type="file" id="gallery" accept="image/jpeg,image/png,image/webp">
      </label>
    </div>
    <img class="preview hidden" id="preview" alt="Aperçu de la copie envoyée">
    <p class="status hidden" id="status1" role="status"></p>
    <p class="error hidden" id="error1" role="alert"></p>
    <div class="row" style="margin-top:12px">
      <button id="transcribeBtn" disabled>Transcrire fidèlement</button>
    </div>
  </section>

  <section class="card hidden" id="step2">
    <h2><span class="step">2</span>Vérifier la transcription</h2>
    <p class="hint">Le modèle a transcrit <strong>avec les fautes</strong>, sans corriger. Comparez avec la photo,
    corrigez les erreurs de lecture (mots surlignés = lecture incertaine, <mark>[illisible]</mark> = non lu),
    puis lancez la correction. La note ne vaut que si cette étape est juste.</p>
    <div class="split">
      <img class="preview" id="preview2" alt="Copie à comparer avec la transcription">
      <div>
        <label for="transcription"><strong>Transcription (modifiable)</strong></label>
        <textarea id="transcription" spellcheck="false"></textarea>
        <div class="uncertain hidden" id="uncertainBox"></div>
        <div class="highlight hidden" id="highlightBox" aria-label="Transcription avec incertitudes surlignées"></div>
      </div>
    </div>
    <p class="status hidden" id="status2" role="status"></p>
    <p class="error hidden" id="error2" role="alert"></p>
    <div class="row" style="margin-top:12px">
      <button id="correctBtn">Valider et corriger l'orthographe</button>
      <button class="secondary" id="restartBtn">Recommencer</button>
    </div>
  </section>

  <section class="card hidden" id="step3">
    <h2><span class="step">3</span>Correction</h2>
    <p><span class="score" id="score"></span> <span class="bareme" id="bareme"></span></p>
    <h3>Texte corrigé</h3>
    <pre class="corrected" id="corrected"></pre>
    <h3 id="faultsTitle">Fautes relevées</h3>
    <ul class="faults" id="faults"></ul>
    <div class="row">
      <button class="secondary" id="copyBtn">Copier le résultat</button>
      <button class="secondary" id="downloadBtn">Télécharger (.txt)</button>
      <button id="againBtn">Nouvelle copie</button>
    </div>
    <p class="status hidden" id="status3" role="status"></p>
  </section>


  <section class="card hidden" id="testsSection" aria-label="Rapport de tests">
    <h2>Rapport de tests — transcription manuscrite</h2>
    <p class="hint" id="reportMeta"></p>
    <p><strong>Méthode :</strong> transcription fidèle (fautes de l'élève préservées, jamais corrigées en douce),
    mots douteux signalés incertains avec alternatives distinctes, seconde lecture ciblée des mots incertains,
    puis validation humaine obligatoire avant toute correction ou note. Images de test récupérées sur internet,
    fournies le 16/12/2026 ; copie « Mardi 27 septembre » = référence, la plus proche d'une vraie copie.</p>
    <div id="reportCards"></div>
    <h3>Directions testées</h3>
    <div id="reportDirections"></div>
    <h3>Conclusion</h3>
    <div id="reportConclusion"></div>
  </section>

  <footer>Démo CorectorWork — transcription et correction par Workers AI, aucun stockage côté application.</footer>
</main>

<script>
"use strict";
const $ = (id) => document.getElementById(id);
let imageBlob = null, previewUrl = null, lastResult = null, timer = null;

function show(el, on) { el.classList.toggle("hidden", !on); }
function setStatus(el, msg) { el.textContent = msg || ""; show(el, !!msg); }
function setError(el, msg) { el.textContent = msg || ""; show(el, !!msg); }
function startTimer(el, label) {
  const t0 = Date.now();
  const tick = () => setStatus(el, label + " (" + Math.round((Date.now() - t0) / 1000) + " s — le modèle lit la copie, cela peut prendre une minute)");
  tick(); timer = setInterval(tick, 1000);
}
function stopTimer(el) { if (timer) clearInterval(timer); timer = null; setStatus(el, ""); }
function esc(s) { return String(s).replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }

// Réduction côté client : max 2000 px, JPEG, orientation EXIF respectée.
async function prepareImage(file) {
  let bitmap;
  try { bitmap = await createImageBitmap(file, { imageOrientation: "from-image" }); }
  catch { bitmap = await createImageBitmap(file); }
  const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale), h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas"); canvas.width = w; canvas.height = h;
  canvas.getContext("2d").drawImage(bitmap, 0, 0, w, h);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Conversion impossible"))), "image/jpeg", 0.87));
}

async function onFile(file) {
  if (!file) return;
  setError($("error1"), "");
  try {
    imageBlob = await prepareImage(file);
  } catch {
    imageBlob = file; // repli : envoi tel quel, le serveur validera le format
  }
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = URL.createObjectURL(imageBlob);
  $("preview").src = previewUrl; $("preview2").src = previewUrl;
  show($("preview"), true);
  $("transcribeBtn").disabled = false;
  setStatus($("status1"), "Photo prête (" + Math.round(imageBlob.size / 1024) + " Ko).");
}
$("camera").addEventListener("change", (e) => onFile(e.target.files[0]));
$("gallery").addEventListener("change", (e) => onFile(e.target.files[0]));

async function postJson(url, options) {
  const res = await fetch(url, options);
  let data = null;
  try { data = await res.json(); } catch {}
  if (!res.ok) throw new Error((data && data.error) || ("Erreur " + res.status));
  return data;
}

$("transcribeBtn").addEventListener("click", async () => {
  if (!imageBlob) return;
  setError($("error1"), ""); $("transcribeBtn").disabled = true;
  startTimer($("status1"), "Transcription fidèle en cours…");
  try {
    const form = new FormData();
    form.append("image", imageBlob, "copie.jpg");
    const data = await postJson("/api/transcribe", { method: "POST", body: form });
    stopTimer($("status1"));
    $("transcription").value = data.texte || "";
    renderUncertain(data);
    show($("step2"), true); show($("step3"), false);
    fitTextarea();
    $("step2").scrollIntoView({ behavior: "smooth" });
  } catch (err) {
    stopTimer($("status1"));
    setError($("error1"), err.message + " Réessayez avec une photo plus nette ou plus légère.");
  } finally { $("transcribeBtn").disabled = false; }
});

// Hauteur du textarea adaptée au nombre de lignes transcrites.
function fitTextarea() {
  const ta = $("transcription");
  ta.style.height = "auto";
  ta.style.height = Math.max(96, ta.scrollHeight + 2) + "px";
}
$("transcription").addEventListener("input", fitTextarea);

// Alternatives propres côté affichage aussi : jamais le mot lui-même,
// jamais de doublon (le serveur déduplique déjà, ceinture et bretelles).
function cleanAlternatives(i) {
  const seen = new Set([String(i.mot || "").trim().toLowerCase()]);
  const out = [];
  for (const a of i.alternatives || []) {
    const clean = String(a || "").trim();
    const key = clean.toLowerCase();
    if (!clean || seen.has(key)) continue;
    seen.add(key); out.push(clean);
  }
  return out;
}

function renderUncertain(data) {
  const inc = data.incertains || [];
  const box = $("uncertainBox"), hl = $("highlightBox");
  if (!inc.length && !(data.texte || "").includes("[illisible]")) {
    show(box, false); show(hl, false); return;
  }
  box.innerHTML = "<strong>Lectures incertaines à vérifier :</strong><br>" +
    inc.map((i) => {
      const alts = cleanAlternatives(i);
      return '<span class="chip">' + esc(i.mot) +
        (alts.length ? " → " + esc(alts.join(" / ")) + " ?" : "") + "</span>";
    }).join("");
  show(box, inc.length > 0);
  let html = esc(data.texte || "");
  for (const i of inc) {
    const safe = esc(i.mot).replace(/[.*+?^$()|[\\]{}]/g, "\\\\$&");
    html = html.replace(new RegExp(safe, "g"), "<mark>$&</mark>");
  }
  html = html.replace(/\\[illisible\\]/g, "<mark>[illisible]</mark>");
  hl.innerHTML = html; show(hl, true);
}

$("correctBtn").addEventListener("click", async () => {
  const texte = $("transcription").value.trim();
  if (!texte) { setError($("error2"), "La transcription est vide."); return; }
  setError($("error2"), ""); $("correctBtn").disabled = true;
  startTimer($("status2"), "Correction en cours…");
  try {
    const data = await postJson("/api/correct", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ texte }),
    });
    stopTimer($("status2"));
    lastResult = data;
    $("score").textContent = String(data.note).replace(".", ",") + " / 20";
    $("bareme").textContent = data.bareme + " (" + data.nombre_fautes + " faute" + (data.nombre_fautes > 1 ? "s" : "") + ")";
    $("corrected").textContent = data.texte_corrige;
    $("faultsTitle").textContent = data.fautes.length ? "Fautes relevées" : "Aucune faute relevée";
    $("faults").innerHTML = data.fautes.map((f) =>
      "<li><strong>" + esc(f.original) + "</strong> → <strong>" + esc(f.correction) + "</strong>" +
      '<span class="cat">' + esc(f.categorie) + "</span>" +
      (f.explication ? '<div class="expl">' + esc(f.explication) + "</div>" : "") + "</li>").join("");
    show($("step3"), true);
    $("step3").scrollIntoView({ behavior: "smooth" });
  } catch (err) {
    stopTimer($("status2"));
    setError($("error2"), err.message);
  } finally { $("correctBtn").disabled = false; }
});

function resultText() {
  if (!lastResult) return "";
  const lines = ["Note indicative : " + lastResult.note + "/20 (" + lastResult.nombre_fautes + " fautes)", "",
    "Texte corrigé :", lastResult.texte_corrige, "", "Fautes :"];
  for (const f of lastResult.fautes) lines.push("- " + f.original + " → " + f.correction + " (" + f.categorie + ")" + (f.explication ? " : " + f.explication : ""));
  return lines.join("\\n");
}
$("copyBtn").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(resultText()); setStatus($("status3"), "Résultat copié."); }
  catch { setStatus($("status3"), "Copie automatique impossible sur ce navigateur : utilisez le téléchargement."); }
});
$("downloadBtn").addEventListener("click", () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([resultText()], { type: "text/plain;charset=utf-8" }));
  a.download = "correction.txt"; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
});
function restart() {
  imageBlob = null; lastResult = null;
  $("transcription").value = ""; $("camera").value = ""; $("gallery").value = "";
  show($("preview"), false); show($("step2"), false); show($("step3"), false);
  $("transcribeBtn").disabled = true; setStatus($("status1"), ""); setError($("error1"), ""); setError($("error2"), "");
  window.scrollTo({ top: 0, behavior: "smooth" });
}
$("restartBtn").addEventListener("click", restart);
$("againBtn").addEventListener("click", restart);

// --- Rapport de tests : données mesurées, à mettre à jour à chaque campagne ---
const RAW = "https://raw.githubusercontent.com/rafa-create/CorectorWork/main/";
const TEST_REPORT = {
  date: "16/12/2026",
  modele: "@cf/google/gemma-4-26b-a4b-it (Workers AI)",
  fixtures: [
    { titre: "Copie de référence — « Mardi 27 septembre » (s/ss)", statut: "nonvalide", statutLabel: "Non validé",
      img: "/fixtures/copie-dense-s-ss.jpg",
      attendu: "Cursive dense, basse résolution (400×324). Lecture humaine approx. : « Recopie le texte en ajoutant s ou ss / C'est la fete de la musiq… dans les rus… un orchestre clasique… chanteuses deguisees en danseuses… une contrebass improvise un morceau avec un saxofone… la musique resonne dans la nuit » (mots douteux même pour un humain).",
      obtenu: "« Bcopie le beibe en ajonbons orss / C'éba la fete de la musiq: dans la rus il sa / un orchestre clasige. Les paron qlodis / chanteres deguise en danserese plus lon / une conreltar imprise un marsel / arec un sacrafone… la musiqe resone dans la nuif » — 12 mots signalés incertains, alternatives parfois justes (texte, saxophone, improvise, nuit selon les variantes).",
      mesure: "≈ 1 mot sur 3 juste ; fautes préservées (fete, rus, clasige…) mais beaucoup de mots faux, une partie seulement signalée. Latence 29 s (117 s avant plafonnement des incertains et garde-fous).",
      commentaire: "Le cas réel le plus dur : petite image floue + cursive dense. Préparation d'image (contraste/upscale) : léger mieux, pas de miracle. Découpage en bandes : alternatives meilleures, transcription pas nettement meilleure, latence totale supérieure — non retenu." },
    { titre: "« Vie trépidante »", statut: "partiel", statutLabel: "Partiel",
      img: "/fixtures/vie-trepidante.jpg",
      attendu: "« Il se roule sur le tapis. / Les gens se promènent en forêt. / Ils se reposent de la vie trépidante »",
      obtenu: "Lignes 1-2 parfaites ; ligne 3 : « Ils se reposent de la voi traependante », incertains signalés (voi → voix ; traependante → transparente / traversée).",
      mesure: "13/15 mots justes, 6,8 s. Alternatives dupliquées du premier test corrigées (déduplication serveur + UI).",
      commentaire: "La seconde lecture ciblée n'a pas fait apparaître « vie / trépidante » malgré le prompt contexte : échec honnête sur ce cas, mais l'erreur est signalée et l'enseignant tranche à la validation." },
    { titre: "Dictée des 7 erreurs", statut: "partiel", statutLabel: "Partiel",
      img: RAW + "dict%C3%A9e_fautes.jpg",
      attendu: "7 fautes volontaires à préserver toutes (Cet, faute, corrigés, Malleureusement, ête, efort…).",
      obtenu: "« Cet dictée comporte trop de faute… de les corrigés. Malleureusement, vous n'ête pas concentrés… un plus grand effort. »",
      mesure: "6 fautes sur 7 préservées, 3,4 s, aucun incertain signalé.",
      commentaire: "« efort » encore corrigé en douce en « effort » : limite connue du modèle, d'où la validation humaine avant notation." },
    { titre: "Poème « Les hiboux »", statut: "partiel", statutLabel: "Partiel",
      img: RAW + "manuscrit.jpg",
      attendu: "17 lignes, fautes préservées (« Leurs bec », « aux hibou »), noms propres douteux signalés.",
      obtenu: "Texte globalement juste, fautes préservées, 10 incertains signalés (noms propres surtout, alternatives parfois vides après déduplication).",
      mesure: "≈ 85 % de mots justes, 29,9 s (relecture incluse).",
      commentaire: "Bon comportement de signalement ; latence élevée pour une page dense." },
    { titre: "Jeune élève — lettres mal formées", statut: "partiel", statutLabel: "Partiel",
      img: "/fixtures/jeune-eleve-lettres.jpg",
      attendu: "Cas limite quasi illisible : incertitudes massives ou [illisible], aucune invention.",
      obtenu: "Rangées de lettres lues (« a g e r t y u / p q s t y u i e / q s t u v w x y z / a b c d… »), 12 lettres signalées incertaines.",
      mesure: "24,5 s. Calibration améliorée (0 incertain au premier passage, 12 après correctif).",
      commentaire: "Le modèle complète encore des suites (alphabet) par habitude : à ne pas utiliser pour noter ce niveau d'écriture." }
  ],
  directions: [
    "Seconde lecture ciblée des mots incertains : retenue (enrichit les alternatives, ne réécrit jamais la transcription). N'a pas résolu « vie trépidante ».",
    "Raisonnement Gemma activé en relecture : 96 s, inexploitable — rejeté. Mistral Small 3.1 en relecture : 94 s, inexploitable — rejeté.",
    "Découpage en 3 bandes avec chevauchement (copie dense) : alternatives meilleures, transcription pas nettement meilleure, latence cumulée supérieure — non retenu.",
    "Préparation d'image contraste + upscale ×3 (copie dense) : léger mieux (« texte », « Recopie » en alternative) — piste client à confirmer sur vraies photos.",
    "Autres modèles vision (Moondream, Llama 3.2 Vision, Qwen, GLM, DeepSeek payant) : exploration en cours, aucun changement de modèle sans gain mesuré sur la copie de référence.",
    "Contexte enseignant (consigne, mots de la leçon, niveau) : piste prioritaire suivante, effet à mesurer sur la copie de référence."
  ],
  conclusion: {
    points: [
      "<strong>Avant (OCR.space + Tesseract) :</strong> trop faible sur la cursive, et les erreurs d'OCR étaient comptées comme des fautes de l'élève.",
      "<strong>Workers AI gratuit :</strong> principaux modèles vision testés (Gemma 4 retenu, Mistral Small, Llama Scout ; prompt, bandes, relecture, préparation d'image). Ces modèles sont trop faibles pour lire de façon fiable l'écriture manuscrite des élèves et industrialiser la correction de copies denses. En gratuit, l'essentiel a été testé.",
      "<strong>Pour vraiment mieux :</strong> acheter un modèle frontière en API (Gemini, GPT ou Claude en vision), à benchmarker d'abord sur la copie de référence avec le même protocole avant tout engagement : plus puissant ne garantit ni la préservation des fautes ni le signalement des incertitudes. Vigilance : données de mineurs chez un prestataire externe."
    ],
    budgetIntro: "Budget estimé si l'on passe à un modèle payant (tarifs API relevés le 16/12/2026, à revérifier avant engagement). Hypothèses par copie : 1 photo ≈ 1 500–2 700 tokens image + prompt, sortie transcription + correction ≈ 800 tokens ; seconde lecture éventuelle = ×2. Hébergement Cloudflare négligeable à cette échelle.",
    budgetRows: [
      ["Modèle intermédiaire (ex. Gemini Flash, GPT Sol, Claude Sonnet)", "≈ 0,5–1,5 centime", "≈ 1–3 €/mois", "≈ 4–12 €/mois"],
      ["Modèle frontière haut de gamme (ex. Gemini Carbon, Claude Opus, GPT Astra)", "≈ 2–5 centimes", "≈ 4–10 €/mois", "≈ 16–40 €/mois"]
    ],
    budgetNote: "Usage professeur : 200 copies/mois = 1 classe de 25 élèves × 8 copies ; 800 copies/mois = 4 classes. Fourchette globale : environ 1 à 10 €/mois pour une classe, 4 à 40 €/mois pour quatre classes, selon le modèle. Le coût n'est donc pas l'obstacle principal ; la fiabilité mesurée et la protection des données des élèves le sont."
  }
};
function renderReport() {
  $("reportMeta").textContent = "Dernier passage : " + TEST_REPORT.date + " — modèle : " + TEST_REPORT.modele + ". Résultats mesurés via l'API déployée, sans retouche.";
  $("reportCards").innerHTML = TEST_REPORT.fixtures.map((f) =>
    '<article class="fixture"><h3>' + esc(f.titre) + ' <span class="badge ' + f.statut + '">' + esc(f.statutLabel) + "</span></h3>" +
    '<img loading="lazy" alt="Fixture : ' + esc(f.titre) + '" src="' + f.img + '">' +
    "<p><strong>Attendu :</strong> " + esc(f.attendu) + "</p>" +
    "<p><strong>Obtenu :</strong> " + esc(f.obtenu) + "</p>" +
    "<p><strong>Mesure :</strong> " + esc(f.mesure) + "</p>" +
    "<p><strong>Commentaire :</strong> " + esc(f.commentaire) + "</p></article>").join("");
  $("reportCards").querySelectorAll("img").forEach((im) => {
    im.addEventListener("error", () => {
      const ph = document.createElement("p");
      ph.className = "img-missing";
      ph.textContent = "Image de la fixture indisponible pour le moment.";
      im.replaceWith(ph);
    }, { once: true });
  });
  $("reportDirections").innerHTML = "<ul>" + TEST_REPORT.directions.map((d) => "<li>" + esc(d) + "</li>").join("") + "</ul>";
  const c = TEST_REPORT.conclusion;
  $("reportConclusion").innerHTML =
    "<ul>" + c.points.map((p) => "<li>" + p + "</li>").join("") + "</ul>" +
    "<p>" + esc(c.budgetIntro) + "</p>" +
    '<div class="budget-wrap"><table class="budget"><thead><tr><th>Modèle payant</th><th>Par copie</th><th>200 copies/mois</th><th>800 copies/mois</th></tr></thead><tbody>' +
    c.budgetRows.map((r) => "<tr><td>" + esc(r[0]) + '</td><td class="num">' + esc(r[1]) + '</td><td class="num">' + esc(r[2]) + '</td><td class="num">' + esc(r[3]) + "</td></tr>").join("") +
    "</tbody></table></div>" +
    "<p>" + esc(c.budgetNote) + "</p>";
}
function showTab(tests) {
  $("tabBtnCorriger").setAttribute("aria-selected", String(!tests));
  $("tabBtnTests").setAttribute("aria-selected", String(tests));
  show($("testsSection"), tests);
  show($("privacyBox"), !tests); show($("step1"), !tests);
  if (tests) { show($("step2"), false); show($("step3"), false); renderReport(); }
  history.replaceState(null, "", tests ? "#tests" : location.pathname);
}
$("tabBtnCorriger").addEventListener("click", () => showTab(false));
$("tabBtnTests").addEventListener("click", () => showTab(true));
if (location.hash === "#tests") showTab(true);

// Pop-up de préambule : une fois par visite (sessionStorage, rien côté serveur).
(function intro() {
  const dlg = $("introDialog");
  if (!dlg || typeof dlg.showModal !== "function") return;
  let seen = false;
  try { seen = sessionStorage.getItem("cw-intro-seen") === "1"; } catch (e) { /* stockage bloqué : on affiche */ }
  if (seen) return;
  const markSeen = () => { try { sessionStorage.setItem("cw-intro-seen", "1"); } catch (e) {} };
  $("introCloseBtn").addEventListener("click", () => { markSeen(); dlg.close(); });
  $("introTestsLink").addEventListener("click", (ev) => {
    ev.preventDefault(); markSeen(); dlg.close(); showTab(true);
  });
  dlg.addEventListener("close", markSeen);
  dlg.showModal();
})();

</script>
</body>
</html>
`;
