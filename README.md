# Coach Nutrition

PWA de coaching nutrition : à partir de votre objectif calorique/macros et de votre
emploi du temps hebdomadaire (temps de cuisine par jour), l'app génère un planning de
repas à partir de recettes prédéfinies, et en déduit automatiquement la liste de
courses de la semaine (vous cochez ce que vous avez déjà en stock).

Même modèle technique que `training-lab` / `LU-lab` : page unique `index.html`
(HTML/CSS/JS, sans build), PWA installable (`sw.js` + manifest), backend
Google Apps Script appelé en JSON (`{key, fn, args}` → `{result}` ou `{error}`),
accès protégé par une clé transmise une fois via `#k=` dans l'URL puis mémorisée
sur l'appareil, et file d'attente hors-ligne dans `localStorage`.

## Déploiement

1. **Apps Script** : sur [script.google.com](https://script.google.com), créer un
   nouveau projet, remplacer le contenu de `Code.gs` par celui de
   [`apps-script/Code.gs`](apps-script/Code.gs).
2. Dans *Paramètres du projet → Propriétés du script*, ajouter une propriété
   `API_KEY` avec une valeur secrète générée aléatoirement (c'est la clé qui ira
   dans `#k=`, ne jamais la commiter dans ce dépôt).
3. *Déployer → Nouveau déploiement → type « Application Web »* : exécuter en tant
   que *Moi*, accès *Tout le monde*. Copier l'URL `/exec`.
4. Dans [`index.html`](index.html), remplacer `EXEC_URL_HERE` (constante `EXEC`)
   par cette URL, puis commit/push.
5. Activer **GitHub Pages** sur ce dépôt (branche `main`, racine `/`).
6. Ouvrir `https://antoinew209.github.io/coach-nutrition/#k=VOTRE_CLE` une
   première fois sur chaque appareil (téléphone compris, puis « Ajouter à l'écran
   d'accueil ») : la clé est mémorisée et retirée de l'URL automatiquement.

Au premier appel, le script crée automatiquement un dossier Drive `CoachNutrition`
contenant `db.json` (profil, emploi du temps, planning et liste de courses de la
semaine en cours).

## Fonctionnement

- **Objectif (perte de gras / maintien / prise de muscle)** : dans l'onglet
  Profil, un calculateur (formule de Mifflin-St Jeor) propose des calories et
  des macros à partir de vos stats (sexe/âge/poids/taille/activité) et de
  l'objectif choisi — déficit de 20% et macros plus riches en protéines en
  perte de gras, pour préserver la masse musculaire. Vous pouvez toujours
  ajuster calories/macros à la main avant d'enregistrer.
- En perte de gras, le choix des recettes favorise, parmi celles qui collent
  au budget calorique du repas, les plus riches en protéines.
- Le planning se régénère seul chaque nouvelle semaine (lundi), à partir de
  l'emploi du temps et de l'objectif calorique courants.
- Chaque repas peut être changé individuellement (🔄) sans tout régénérer.
- Les recettes sont prédéfinies dans `apps-script/Code.gs` (`RECIPES`) : les
  modifier/en ajouter se fait directement dans ce fichier côté Apps Script.
- La liste de courses agrège les ingrédients de la semaine et se recalcule à
  chaque régénération de repas ; les cases cochées (« déjà en stock ») sont
  conservées item par item d'une régénération à l'autre, mais repartent à zéro
  chaque nouvelle semaine.

## Limites connues (v1)

- Pas de restrictions alimentaires/allergies ni de suivi de quantités en stock
  (volontairement simple : liste de courses recalculée chaque semaine).
- Pas de suivi de poids dans le temps (pas de graphique de progression).
- Pas de synchro Google Calendar : l'emploi du temps est saisi manuellement par
  jour de la semaine (rapide/normal/batch).
- Pas de notifications push (à envisager plus tard sur le même modèle que
  `mengschoul`, qui utilise déjà VAPID push).
