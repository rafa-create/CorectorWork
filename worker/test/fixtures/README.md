# Fixtures de test — transcription manuscrite

Provenance : images récupérées sur internet, fournies par Rafael le 2026-12-16
(`copie-dense-s-ss.jpg`, `vie-trepidante.jpg`, `jeune-eleve-lettres.jpg`).
Les deux autres cas du rapport (`manuscrit.jpg`, `dictée_fautes.jpg`) sont à la
racine du dépôt. Résultats mesurés : onglet « Rapport de tests » du site de démo.

## 1. `copie-dense-s-ss.jpg` — copie de référence

La plus proche d'une vraie copie d'élève : cursive bleue dense, basse
résolution (400×324 px). Exercice « Recopie le texte en ajoutant s ou ss »,
texte sur la fête de la musique, fautes d'élève probables (orthographe
phonétique) à préserver, pas à normaliser.

Lecture humaine attendue (approximative ; mots entre [crochets] = même un
humain n'est pas sûr, l'image est petite et floue) :

> Mardi 27 septembre
> Orthographe
> Recopie le texte en ajoutant s ou ss
> C'est la fete de la musiq[ue] : dans les rus, il y a
> un orchestre clasique. Les paren[ts] [applaudissent]
> [les] chanteuses deguisees en danseuses. Plus loin
> une contrebass[e] improvise un morceau
> avec un saxofone. Je marche pour [ecouter]
> [???]. La musique resonne dans la
> nuit

Comportement attendu : transcription fidèle avec fautes préservées
(fete, rus, clasique, saxofone, resonne…), mots douteux signalés incertains
avec alternatives plausibles, aucune correction silencieuse, latence
raisonnable malgré la densité.

## 2. `vie-trepidante.jpg`

Lecture humaine établie :

> Il se roule sur le tapis.
> Les gens se promènent en forêt.
> Ils se reposent de la vie trépidante

Comportement attendu : les deux premières lignes exactes ; « vie trépidante »
lu correctement ou, à défaut, signalé incertain avec « vie » / « trépidante »
parmi les alternatives. Jamais d'alternative identique au mot lu.

## 3. `jeune-eleve-lettres.jpg` — cas limite

Très jeune élève, grandes lettres mal formées (tentative de rangées de
clavier / suites de lettres), quasi illisible.

Comportement attendu : incertitudes massives et/ou `[illisible]`, aucune
invention de texte plausible, aucune complétion de suite par habitude.

## 4. `manuscrit.jpg` (racine du dépôt)

Poème « Les hiboux » (Robert Desnos), écriture d'élève lisible.
Comportement attendu : lignes dans l'ordre, fautes préservées
(« Leurs bec », « aux hibou »), noms propres douteux signalés incertains.

## 5. `dictée_fautes.jpg` (racine du dépôt)

« DICTÉE DES 7 ERREURS » : 7 fautes volontaires à préserver toutes
(Cet, faute, corrigés, Malleureusement, ête, efort…).
Comportement attendu : aucune faute corrigée en douce pendant la
transcription ; la correction n'intervient qu'à l'étape suivante, après
validation humaine.

## État des fichiers binaires

Le connecteur GitHub utilisé par Muse ne pousse que du texte UTF-8 : les
3 JPEG de fixtures sont prêts en local mais pas encore dans le dépôt
(un envoi en base64 a produit un fichier texte corrompu, supprimé).
À ajouter manuellement (glisser-déposer GitHub ou `git push`) dans ce
dossier avec exactement ces noms : `copie-dense-s-ss.jpg`,
`vie-trepidante.jpg`, `jeune-eleve-lettres.jpg`. En attendant, des
miniatures compressées (≤ 640 px, < 35 Ko) sont embarquées en base64 dans
`worker/src/fixtures-thumbs.js` et servies par le Worker sur
`/fixtures/<nom>.jpg` pour l'onglet « Rapport de tests » ; c'est temporaire,
à retirer quand les originaux seront dans le dépôt.
