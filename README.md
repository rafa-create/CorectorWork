# CorectorWork

## Démo en ligne (sans stockage)

**https://corectorwork.site-ready.workers.dev**

Photo d'une copie manuscrite → **transcription fidèle** (avec les fautes, ligne par
ligne, mots incertains signalés) → **validation humaine** de la transcription →
**correction d'orthographe** classée par catégorie, avec note indicative /20
(20 − 0,5 par faute relevée).

La démo est publique et **ne stocke rien** : pas de compte, pas de base de
données (aucun D1/R2/KV), les images et les textes sont traités en mémoire le
temps de la requête puis oubliés. Ils transitent en revanche par Cloudflare
Workers AI pour être lus et corrigés — ne pas envoyer de copie identifiable si
on ne veut pas qu'elle passe par ce service.

### Architecture de la démo (`worker/`)

Un seul Cloudflare Worker (`worker/src/index.js`) sert l'interface web
responsive (mobile-first, sans framework) et l'API JSON même origine :

- `POST /api/transcribe` (multipart, image JPEG/PNG/WebP ≤ 8 Mo, type vérifié
  par signature binaire) : transcription fidèle par modèle vision Workers AI.
  Le prompt interdit toute correction silencieuse ; `[illisible]` et une liste
  de mots incertains (avec alternatives) sont renvoyés plutôt que des inventions.
- `POST /api/correct` (JSON, texte ≤ 8000 caractères) : correction par LLM,
  fautes classées (orthographe lexicale, accord, conjugaison, homophone,
  ponctuation), explication courte par faute, note calculée côté serveur.

Modèle par défaut : `@cf/google/gemma-4-26b-a4b-it` (raisonnement désactivé),
choisi après benchmark sur les images d'exemple du dépôt (`manuscrit.jpg`,
`dictée_fautes.jpg`) contre Mistral Small 3.1 vision et Llama 4 Scout : Gemma 4
est le plus fidèle sur le manuscrit (fautes préservées, incertitudes signalées)
et le moins cher. Modèles configurables via `TRANSCRIBE_MODEL` /
`CORRECT_MODEL` dans `worker/wrangler.jsonc`.

Sécurité de l'endpoint public : rate limiting par IP (binding Workers),
limites de taille, refus des requêtes inter-site, en-têtes CSP/sécurité,
aucun log du contenu des images ou des textes.

### Déployer / tester

```bash
cd worker
npm test          # tests des fonctions pures (node --test, sans dépendance)
npx wrangler dev  # développement local (binding AI distant)
npx wrangler deploy
```

## Legacy : suivi d'élèves auto-hébergé (`server/`, `web/`, `mobile/`)

L'ancien stack reste dans le dépôt, non déployé par la démo :

- `server` : API Node.js + stockage JSON local + OCR.space (clé via la variable
  d'environnement `OCR_SPACE_API_KEY`, jamais en dur) avec repli Tesseract
  local + dictionnaire français.
- `web` : interface React/Vite de suivi des copies par élève.
- `mobile` : application Expo de prise de photo.

```bash
cd server && npm install && OCR_SPACE_API_KEY=... npm run dev   # API sur :4000
cd web && npm install && npm run dev                            # VITE_API_URL=http://localhost:4000
cd mobile && npm install && npm start                           # adapter API_URL dans App.js
```

Limite connue du legacy : l'OCR classique (OCR.space/Tesseract) lit mal le
manuscrit et ses erreurs de lecture sont comptées comme des fautes de l'élève —
c'est ce que la démo Workers AI corrige avec la transcription fidèle validée
par un humain avant notation.
