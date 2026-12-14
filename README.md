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

### Mise à jour du script (agenda + notifications, 30/11/2026)

Cette version demande de nouvelles autorisations Google (lecture de l'agenda,
envoi vers le service de notifications d'Apple, déclencheurs horaires). Ordre à
respecter, sinon l'app web s'arrête :

1. Coller le nouveau `Code.gs` dans l'éditeur Apps Script et enregistrer.
2. Choisir la fonction **`installer`** dans la liste en haut, **Exécuter**, puis
   accepter les autorisations. Elle crée la clé de notification et deux
   déclencheurs (vers 8 h et vers 19 h, heure de Luxembourg).
3. *Déployer → Gérer les déploiements → crayon → Version : Nouvelle version →
   Déployer* : l'URL `/exec` reste la même, rien à changer dans `index.html`.
4. Pousser `index.html` et `sw.js` sur GitHub. Sur l'iPhone, ouvrir l'app deux
   fois (la première ouverture télécharge la nouvelle version, la seconde
   l'affiche).
5. Notifications : onglet Profil → « Activer les notifications », **depuis l'icône
   de l'écran d'accueil** (Safari seul ne peut pas les recevoir). Une notification
   d'essai arrive aussitôt.

## Fonctionnement

- **Objectif (perte de gras / maintien / prise de muscle)** : dans l'onglet
  Profil, un calculateur (formule de Mifflin-St Jeor) propose des calories et
  des macros à partir de vos stats (sexe/âge/poids/taille/activité) et de
  l'objectif choisi — déficit de 20% et macros plus riches en protéines en
  perte de gras, pour préserver la masse musculaire. Vous pouvez toujours
  ajuster calories/macros à la main avant d'enregistrer.
- En perte de gras, le choix favorise un peu les plats les plus riches en
  protéines (au tirage pour vos plats, au départage pour le petit-déjeuner et
  la collation).
- Le planning se régénère seul chaque nouvelle semaine (lundi), à partir de
  l'emploi du temps et de l'objectif calorique courants.
- **Écrans** (version simplifiée, 01/12) : 3 onglets. **Repas** : la séance
  du jour (Oui / Non), les repas d'aujourd'hui puis des jours suivants, la
  pesée en une ligne (la courbe en la touchant). **Courses** : par rayon,
  quantités arrondies, ce qui est en stock replié en bas. **Réglages** : Moi
  (calories et macros calculées seules), Repas à deux, Sport, Allergies et
  régime, et un bouton pour les notifications. L'agenda Google, le temps de
  cuisine par jour et les macros manuelles n'ont plus d'écran : le serveur
  garde leur réglage actuel.
- Toucher un repas ouvre sa fiche : calories et protéines de votre portion,
  partage du plat, nombre de convives, ingrédients à préparer, « Choisir dans
  mes recettes » (liste avec recherche) ou « Un autre plat au hasard ».
- Une semaine composée avant l'arrivée des plats favoris reçoit vos plats au
  déjeuner et au dîner dès la mise à jour du script (sans attendre lundi).
- Les recettes sont prédéfinies dans `apps-script/Code.gs` (`RECIPES`) : les
  modifier/en ajouter se fait directement dans ce fichier côté Apps Script.
- La liste de courses agrège les ingrédients de la semaine et se recalcule à
  chaque régénération de repas ; les cases cochées (« déjà en stock ») sont
  conservées item par item d'une régénération à l'autre, mais repartent à zéro
  chaque nouvelle semaine.
- **Restrictions alimentaires** (onglet Profil) : régime végétarien / vegan,
  allergies (gluten, lait, œufs, arachides, fruits à coque, poisson, crustacés,
  soja, sésame) et ingrédients à éviter en texte libre. Les allergènes sont
  déduits des ingrédients (`INGREDIENT_TAGS` dans `Code.gs` : à compléter pour
  toute nouvelle recette). Enregistrer ne remplace que les repas devenus
  interdits ; si plus aucune recette ne convient à un repas, il reste vide.
- **Agenda Google** : case « Adapter chaque semaine le temps de cuisine à mon
  agenda ». Le temps libre le soir (17h30–21h30 en semaine, 10h–21h30 le
  week-end, sur les agendas affichés dans Google Agenda) donne Rapide (< 1 h),
  Normal (1 h à 2 h 30) ou Batch (au-delà). Les événements « toute la journée »
  et les invitations refusées ne comptent pas. Appliqué chaque lundi, au bouton
  « Relire mon agenda », et chaque soir pour les jours suivants ; seuls les jours
  dont le temps change reçoivent de nouveaux repas.
- **Repas partagés** (onglet Profil) : grille jour × repas des repas pris à
  deux, et profil de l'autre personne (même calcul de besoins que le vôtre).
  Chaque semaine part de la grille (le sélecteur 👥 garde les exceptions ; un
  invité au-delà de 2 compte une portion entière). Sa portion = ses calories /
  les vôtres (ex. ×0,85), dans la liste de courses et sur chaque repas partagé
  (« À partager : vous 60 % · Camille 40 % », votre part incluant le bonus
  sport). Même régime : vos restrictions valent pour les repas partagés.
- **Sport habituel** (onglet Profil) : type et durée par jour (musculation,
  course, vélo, autre). Les jours de sport, les portions du déjeuner, du dîner et
  de la collation grossissent, liste de courses comprise. Le supplément vaut la
  dépense estimée de la séance (MET × poids × durée), à moitié en perte de gras
  (les estimations surestiment, et c'est le déficit qui fait maigrir), en entier
  sinon ; plafond ×1,6. Les recettes ne changent pas.
  Le matin d'une séance prévue, une carte en haut du Planning (et une
  notification vers 8 h) demande de la confirmer ou de l'annuler ; sans réponse
  elle reste prévue. Une séance reçue d'Apple Santé (Garmin, Basic-Fit) confirme
  le jour, même annulé le matin ou imprévu. Chaque lundi repart des habitudes.
- **Notifications** : vers 19 h les repas du lendemain (jamais le dimanche : le
  planning suivant naît le lundi) ; le lundi vers 8 h le planning et le nombre
  d'articles à acheter ; le matin, un rappel s'il n'y a pas eu de pesée depuis
  3 jours. Chacune se coupe dans l'onglet Profil.
- **Courbe du poids** : pesées et moyenne sur 7 jours (1 mois / 3 mois / tout),
  avec la tendance des 4 dernières semaines en kg/semaine et, en perte de gras,
  sa comparaison au rythme conseillé (0,5 à 1 % du poids par semaine).
- Une pesée recalcule calories et macros, mais **ne régénère plus le planning de
  la semaine en cours** : avec une pesée automatique chaque matin, il changeait
  tous les jours (liste de courses comprise). Les nouvelles calories s'appliquent
  le lundi suivant, ou tout de suite via « Régénérer toute la semaine ».

## Suivi automatique (iPhone)

1byone Health, Garmin Connect et Basic-Fit n'ont pas d'API ouverte : l'app ne
les lit **pas directement**. Le chemin est **Apple Santé** : chaque app y écrit
ses données, puis un raccourci iOS les envoie à la fonction `checkin` du script.

**Prérequis (à vérifier une fois)** : dans Santé › Partage › Apps, autoriser
1byone Health à écrire le **Poids**, et Garmin Connect / Basic-Fit à écrire les
**Entraînements**. Garmin Connect sait envoyer ses activités vers Santé (réglage
dans l'app Garmin). Pour l'app Basic-Fit, ce n'est pas vérifié : si aucune
séance n'apparaît dans Santé › Parcourir › Activité › Entraînements, elle n'y
écrit pas.

**Le raccourci** (app Raccourcis → nouveau raccourci) :

1. *Rechercher des échantillons de santé* → type **Poids**, date de début **au
   cours des 7 derniers jours**, sans limite.
2. *Répéter avec chaque élément* (sur les pesées) ; dans la boucle, une action
   *Dictionnaire* avec `poids` = *Valeur* (en **kilogrammes**) et `date` =
   *Date de début* formatée en **ISO 8601**. Fin de la boucle : la liste des
   dictionnaires = `Pesées`.
3. *Rechercher des échantillons de santé* → type **Entraînements**, date de
   début **au cours des 2 derniers jours**, sans limite.
4. *Répéter avec chaque élément* (sur les entraînements) ; dans la boucle, une
   action *Dictionnaire* avec :
   `source` = *Source*, `type` = *Type d'entraînement*,
   `debut` = *Date de début* formatée en **ISO 8601**,
   `dureeMin` = *Durée* (en minutes), `distanceKm` = *Distance* (en km, si
   présente). Fin de la boucle : la liste des dictionnaires = `Résultats`.
5. *Obtenir le contenu de l'URL* :
   - URL : l'URL `/exec` du déploiement (celle déjà dans `index.html`)
   - Méthode : **POST**
   - Corps de requête → **JSON** :
     ```json
     {
       "key": "VOTRE_CLE_API",
       "fn": "checkin",
       "args": [{
         "pesees": [Pesées],
         "seances": [Résultats de la boucle]
       }]
     }
     ```
6. Automatisations qui lancent ce raccourci, en **Exécuter immédiatement** :
   - *App → 1byone Health → Est fermée* : juste après la pesée, iPhone
     déverrouillé (iOS ne laisse pas lire Santé quand l'iPhone est verrouillé :
     une automatisation à heure fixe sur un iPhone verrouillé n'envoie rien) ;
   - *Heure du jour* (ex. 21 h), en filet.

Chaque pesée garde **sa** date (plus la date du passage du raccourci) : une
pesée manquée un matin est rattrapée au passage suivant, sur le bon jour ; deux
pesées le même jour, la plus tardive compte. L'ancien format `"poids"` +
`"date"` reste accepté (la date peut aussi être une date ISO 8601 complète).

Toutes les séances des 2 derniers jours sont envoyées (une course Garmin et une
séance Basic-Fit le même jour restent distinctes, avec leur source). Une séance
déjà reçue est remplacée, jamais dupliquée : le raccourci peut tourner plusieurs
fois par jour. L'ancien format `"seance": {…}` (une seule séance) reste accepté.
Le poids met à jour le profil et, si âge, taille et activité sont renseignés,
recalcule calories et macros. Les séances sont informatives (historique dans
l'onglet Profil). Une pesée peut aussi être saisie à la main dans l'app.

## Limites connues (v1)

- Pas de suivi de quantités en stock (volontairement simple : liste de courses
  recalculée chaque semaine).
- Plats favoris (`FAVORIS` dans `Code.gs`, valeurs **estimées**, relues dans
  [docs/recettes_favorites.md](docs/recettes_favorites.md)) : au déjeuner et au
  dîner, seuls eux sont choisis (les 16 recettes génériques de déjeuner/dîner ne
  servent qu'en secours si aucun favori ne respecte les restrictions), pour la
  **variété** : tirage au sort, aucun plat deux fois dans la semaine, ceux de la
  semaine précédente 4 fois moins probables, « Régénérer » évite ceux qu'on
  remplace. La **portion** de chaque plat est ajustée au budget calorique du
  repas (×0,5 à ×1,8, liste de courses comprise) ; les plats trop légers pour
  un repas (soupe, salade Rio Mare) ne sortent qu'à défaut.
- **Repas planifiés** : déjeuner et dîner seulement par défaut, qui se partagent
  toutes les calories du jour (54 % / 46 %). Petit-déjeuner et collation
  s'ajoutent dans Réglages › Moi (« Je prends aussi ») : recette la plus proche
  du budget, portion normale, et les portions du midi et du soir baissent
  d'autant. Le changement s'applique aussi à la semaine en cours.
- **Journal du jour** (Repas › Aujourd'hui, façon Yazio) : compteur « kcal
  mangées / objectif du jour » ; chaque repas du planning se coche « Mangé »
  (kcal figées à la portion du moment) ou « Pas mangé » (ses ingrédients
  sortent de la liste) ; « ＋ Ajouter un aliment » dans chaque repas cherche
  dans une base d'aliments courants (`FOODS`, valeurs moyennes), vos plats, ou
  les produits Open Food Facts (moteur search.openfoodfacts.org, produits
  vendus en FR/BE/LU, fiche produit lue si les calories manquent), ou scanne un
  code-barres (zxing-wasm chargé à la demande, vidéo ou photo). Quantité en portions ou en
  grammes. Le reste du budget du jour se répartit sur les repas restants
  (×0,5 à ×1,6). Derniers aliments gardés sur l'appareil. Hors ligne : envoyé plus tard.
- **Courses** : « Faire les courses jusqu'au [jour] » (3 jours par défaut,
  à partir d'aujourd'hui ou du lendemain des dernières courses). « ✓ Courses
  faites » (`coursesFaites(jour, semaineSuivante)`) décoche tout et fait avancer
  la liste ; « Annuler » restaure. Calcul dans l'app (`listeJours`), identique à
  `buildShoppingList`. Repas : aujourd'hui + 2 jours, la suite repliée.
- **Semaine suivante préparée à l'avance** (`db.nextWeek`, `preparerSuivante_`) :
  dès le vendredi, ou dès que les courses atteignent le vendredi ; reprise telle
  quelle le lundi (les courses du samedi couvrent lundi). Refaite si profil,
  restrictions, repas à deux ou avis 👎 changent, sauf si déjà achetée.
- **Pas à la maison** (`setAbsence(date, repas)`, `db.absences` par date, tout
  le foyer) : lien sur chaque jour du planning ou dans la fiche d'un repas. Le
  repas n'est plus à préparer : ses ingrédients sortent de la liste ; il compte
  comme mangé au budget prévu (sauf aliments notés au journal dans ce repas).
- **Foyer (2e personne)** : Réglages › Repas à deux › « Créer le lien de … »
  crée une 2e clé (propriété `API_KEY_2`, `inviter` / `revoquer`). Avec ce lien,
  elle partage planning, recettes, avis, restrictions et liste de courses, mais a
  son journal (`week.extras2` / `etat2`), son profil (`partage.profil2`) et sa
  part des repas partagés (ratio de ses besoins). Elle ne voit ni le poids, ni le
  sport, ni le journal du propriétaire ; pesée, sport, notifications et invitation
  lui sont refusés. Son journal ne change pas les portions ni la liste.
- **Saisie libre** (« ✏️ … : demander les kcal à une IA ou les taper ») : nom du
  plat + kcal ; boutons ChatGPT / Perplexity / Claude qui ouvrent l'IA avec la
  question déjà écrite (`IA_LIENS`, `?q=`), gratuit ; reviennent dans les récents.
- **Estimation par l'IA** (« ✨ Estimer … avec l'IA » ou « 📷 Photo du plat » dans
  « Ajouter un aliment ») : `estimerPlat` appelle l'API Anthropic depuis le script
  (Claude Haiku 5.5, effort bas, JSON imposé), photo réduite à 1024 px dans l'app.
  Clé `ANTHROPIC_API_KEY` dans les propriétés du script (jamais dans l'app) ;
  40 estimations par jour au plus (`IA_COMPTE`). Total modifiable avant l'ajout.
  Boutons IA masqués tant que la clé n'existe pas (`ia` dans le snapshot) : choix du user, solution gratuite.
- **Nouveautés à tester** : 34 plats nouveaux (`NOUVEAUTES` dans Code.gs) dans
  l'esprit des favoris ; chaque semaine 2 déjeuners/dîners (réglable 0-4 dans
  Réglages › Moi) en sont, tirés selon les ingrédients communs avec les plats
  aimés. Fiche du plat : 👍 l'ajoute aux plats, 👎 ne le propose plus (et le
  remplace s'il est encore prévu). Filtre « ✨ À tester » dans Recettes.
- Les séances de sport n'ajustent pas les calories (historique seulement).
