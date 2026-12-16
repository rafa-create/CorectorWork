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
  textarea{width:100%;min-height:220px;border:1px solid var(--line);border-radius:12px;padding:12px;font:inherit;font-size:1.02rem;resize:vertical;background:#fff}
  .split{display:grid;grid-template-columns:1fr;gap:14px}
  @media(min-width:760px){.split{grid-template-columns:1fr 1fr}.split img.preview{margin-top:0;max-height:70vh}}
  .uncertain{margin-top:10px;font-size:.93rem}
  .chip{display:inline-block;background:var(--warn-bg);border:1px solid #ecd27a;color:#5c4b00;border-radius:999px;padding:2px 10px;margin:2px 4px 2px 0}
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
</style>
</head>
<body>
<main>
  <header>
    <h1>CorectorWork</h1>
    <p>Photo d'une copie manuscrite → transcription fidèle à valider → correction d'orthographe.</p>
  </header>

  <div class="privacy" role="note">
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
    $("step2").scrollIntoView({ behavior: "smooth" });
  } catch (err) {
    stopTimer($("status1"));
    setError($("error1"), err.message + " Réessayez avec une photo plus nette ou plus légère.");
  } finally { $("transcribeBtn").disabled = false; }
});

function renderUncertain(data) {
  const inc = data.incertains || [];
  const box = $("uncertainBox"), hl = $("highlightBox");
  if (!inc.length && !(data.texte || "").includes("[illisible]")) {
    show(box, false); show(hl, false); return;
  }
  box.innerHTML = "<strong>Lectures incertaines à vérifier :</strong><br>" +
    inc.map((i) => '<span class="chip">' + esc(i.mot) +
      (i.alternatives && i.alternatives.length ? " → " + esc(i.alternatives.join(" / ")) + " ?" : "") + "</span>").join("");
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
</script>
</body>
</html>
`;
