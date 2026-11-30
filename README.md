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

## Suivi automatique (iPhone)

Basic-Fit et 1byone Health n'ont pas d'API publique, mais les deux peuvent écrire
dans **Apple Santé** sur iPhone. L'app expose une fonction `checkin` (poids +
séance) qu'un raccourci iOS peut appeler automatiquement :

1. App **Raccourcis** → nouveau raccourci.
2. Action *Rechercher des échantillons de santé* → type **Poids**, trier par date
   décroissante, limiter à **1**.
3. Action *Obtenir les détails des échantillons de santé* → *Quantité*, puis
   *Convertir l'unité* en **kilogrammes** si besoin.
4. (Optionnel) Action *Rechercher des entraînements* → type **Tous**, filtre
   date = aujourd'hui, limiter à 1 → récupérer *Type d'entraînement* et *Durée*.
5. Action *Obtenir le contenu de l'URL* :
   - URL : l'URL `/exec` du déploiement (celle déjà dans `index.html`)
   - Méthode : **POST**
   - Corps de requête → **JSON** :
     ```json
     {
       "key": "VOTRE_CLE_API",
       "fn": "checkin",
       "args": [{
         "poids": [Quantité convertie],
         "date": [Date actuelle au format AAAA-MM-JJ],
         "seance": { "source": "Basic-Fit", "type": [Type d'entraînement], "dureeMin": [Durée] }
       }]
     }
     ```
6. Activer une automatisation personnelle : *Automatisation → Nouvelle →
   Heure du jour* (ex: tous les matins) ou déclenchée à l'ouverture de l'app
   Santé/Basic-Fit/1byone Health, qui lance ce raccourci.

Le poids met à jour le profil et, si âge/taille/activité sont déjà renseignés
dans l'onglet Profil (via le calculateur), recalcule automatiquement calories
et macros. La séance est purement informative (historique affiché dans
l'onglet Profil). Une pesée peut aussi être saisie à la main dans l'app, sans
raccourci.

## Limites connues (v1)

- Pas de restrictions alimentaires/allergies ni de suivi de quantités en stock
  (volontairement simple : liste de courses recalculée chaque semaine).
- Pas de suivi de poids dans le temps (pas de graphique de progression).
- Pas de synchro Google Calendar : l'emploi du temps est saisi manuellement par
  jour de la semaine (rapide/normal/batch).
- Pas de notifications push (à envisager plus tard sur le même modèle que
  `mengschoul`, qui utilise déjà VAPID push).
