# Coach Nutrition — consignes pour Claude

App de nutrition personnelle (PWA) : planning de repas de la semaine, liste de courses, journal du jour
façon Yazio (aliments, code-barres, estimation des kcal par IA), sport, poids reçu d'Apple Santé,
recettes à partir des photos du frigo. Foyer de 2 personnes (2e lien d'accès, `API_KEY_2`).

## Façon de travailler avec l'utilisateur

- Réponses **en français**, courtes : le résultat d'abord, pas de récapitulatif. **Une seule question par message.**
- L'utilisateur veut une app **simple** : ne pas ajouter de détails, de réglages ou d'écrans sans demande.
- **Je déploie moi-même** (front ET Apps Script) avec `/deployer` : ne jamais demander de recoller Code.gs.
- **Jamais de clé** (API_KEY, GEMINI_API_KEY…) dans le chat, le code ou git : elles vivent dans les propriétés
  du script. Ne pas en demander, ne pas recopier une clé vue sur une capture.
- **Pas de données personnelles** dans git ni dans les messages de commit (prénoms, poids, e-mail…).
- Commentaires de code datés avec la demande de l'utilisateur (ex. `// 18/12, demande user « … »`) :
  ils expliquent les choix ; les garder à jour.

## Architecture

| Fichier | Rôle |
|---|---|
| `index.html` | Toute l'app : HTML + CSS + JS, sans build, ES5 (`var`, `function`). GitHub Pages, branche main. |
| `sw.js` | Service worker réseau d'abord ; une mise à jour se voit en fermant/rouvrant l'app. |
| `apps-script/Code.gs` | Backend Apps Script (`doPost` JSON `{key, fn, args}` → `{result}` / `{error}`), données dans Drive `CoachNutrition/db.json`. Le fichier distant s'appelle `Code.js`. |
| `tools/build_apercu.js` | Construit un aperçu autonome : vraie page + vrai Code.gs avec stubs Apps Script, données fictives, IA simulée. |
| `tools/deployer.sh` | Déploiement complet (voir `/deployer`). |
| `docs/recettes_favorites.md` | Relecture des plats favoris saisis dans `FAVORIS`. |

Repères dans le code :
- Front : `run(fn, args, opts)` appelle le serveur (file hors ligne si `queueable`) ; ajouter dans `LECTURES`
  toute fonction serveur qui n'écrit pas dans db.json. Mise à jour optimiste de `STATE` puis `render()`.
  Fiches : `openSheet(html)` / `closeSheet()`, `SHEET.kind` dit laquelle est ouverte.
- Serveur : `FUNCTIONS` = API publique ; `SANS_VERROU_` pour les appels longs qui n'écrivent pas (IA) ;
  `RESERVE_PROPRIETAIRE` pour ce que la 2e personne ne peut pas faire ; `loadDb()` / `saveDb()`.
- IA : Gemini (gratuit) prioritaire sur Anthropic si les deux clés existent. `appelGeminiEntree_(cle, entree, opts)`
  et `appelClaudeContenu_(cle, contenu, opts)` acceptent `{systeme, schema, max, reflexion, repli}` ;
  `compteIa_(sp)` = plafond commun `IA_MAX_JOUR` par jour. Toute nouvelle fonction IA doit être simulée dans
  `tools/build_apercu.js` (sinon l'aperçu affiche la réponse fictive de l'estimation des kcal).
- Toute nouvelle recette a ses étapes dans `ETAPES` (index.html).
- Code-barres : zxing-wasm 3.1.8 (IIFE, `ZXingWASM.readBarcodes`), chargé à la demande.

## Vérifier une modification

1. Syntaxe : fait par `tools/deployer.sh` (et à faire avant : `node -e` + `new Function` sur chaque `<script>`).
2. Logique serveur : petit banc node qui charge Code.gs dans `new Function` avec des stubs
   (`PropertiesService`, `UrlFetchApp`, `Utilities`, `loadDb` remplacé…), dans le scratchpad.
3. Écran : `node tools/build_apercu.js . .apercu/coach-nutrition.html`, puis `preview_start` « coach-apercu »
   (config permanente dans `C:\Users\WAN\.claude\launch.json`, sert `.apercu/` sur le port 8767), ouvrir `http://localhost:8767/coach-nutrition.html#k=demo`
   (**le `#k=demo` est obligatoire**, sinon « clé invalide ») et passer en taille mobile.
   Caméra : `navigator.mediaDevices.getUserMedia = async () => canvas.captureStream(15)`.
   « Blocked call to navigator.vibrate » dans la console = normal.
4. Pas vérifiable ici : vraie caméra, vraie IA, iPhone. Le dire à l'utilisateur.

## Déployer

`/deployer` (skill du projet). Aperçu partagé avec l'utilisateur, à mettre à jour après chaque changement
visible : artefact `476dd7f5-5afb-4a0a-bf80-d96c27028b0f` (https://claude.ai/artifact/9paiRbAKnZoh1CLhqW5qV8).

## Décisions en attente

- Déficit en perte de gras (−20 %) : l'utilisateur compare d'abord avec Yazio (objectif du jour de Yazio
  contre la ligne TDEE des Réglages). Ne pas changer le facteur avant ce retour.
