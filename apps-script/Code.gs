/**
 * Coach Nutrition — backend Google Apps Script.
 *
 * Deploiement :
 * 1. script.google.com -> Nouveau projet -> coller ce fichier (remplace Code.gs).
 * 2. Project Settings -> Script Properties -> ajouter "API_KEY" = une chaine secrete
 *    (ex: generee aleatoirement). C'est la clef utilisee dans l'URL #k= du front.
 * 3. Deployer -> Nouveau deploiement -> type "Application Web" -> executer en tant que Moi,
 *    acces "Tout le monde" -> copier l'URL /exec dans EXEC_URL de index.html.
 * 4. Au premier appel, un dossier Drive "CoachNutrition" et un fichier "db.json" sont crees
 *    automatiquement pour stocker profil / planning / courses.
 */

var DB_FOLDER_NAME = 'CoachNutrition';
var DB_FILE_NAME = 'db.json';

// ---------------------------------------------------------------------------
// Recettes predefinies. temps: 'rapide' (<=15 min), 'normal' (15-35 min),
// 'long' (35 min+, batch-cooking). kcal/proteines/glucides/lipides = par portion.
// ---------------------------------------------------------------------------
var RECIPES = [
  // --- Petit-dejeuner ---
  {id:'pd1', nom:'Porridge avoine-banane', type:'petit-dej', temps:'rapide', minutes:8, kcal:380, proteines:14, glucides:58, lipides:9,
    ingredients:[{nom:'Flocons avoine',qte:60,unite:'g',categorie:'Epicerie'},{nom:'Lait',qte:200,unite:'ml',categorie:'Cremerie'},{nom:'Banane',qte:1,unite:'pc',categorie:'Fruits & legumes'},{nom:'Miel',qte:10,unite:'g',categorie:'Epicerie'}]},
  {id:'pd2', nom:'Oeufs brouilles + pain complet', type:'petit-dej', temps:'rapide', minutes:10, kcal:420, proteines:24, glucides:30, lipides:20,
    ingredients:[{nom:'Oeufs',qte:3,unite:'pc',categorie:'Cremerie & oeufs'},{nom:'Pain complet',qte:2,unite:'tranche',categorie:'Feculents & cereales'},{nom:'Beurre',qte:10,unite:'g',categorie:'Cremerie & oeufs'}]},
  {id:'pd3', nom:'Yaourt grec, granola, fruits rouges', type:'petit-dej', temps:'rapide', minutes:5, kcal:360, proteines:22, glucides:40, lipides:11,
    ingredients:[{nom:'Yaourt grec',qte:200,unite:'g',categorie:'Cremerie & oeufs'},{nom:'Granola',qte:40,unite:'g',categorie:'Epicerie'},{nom:'Fruits rouges',qte:80,unite:'g',categorie:'Fruits & legumes'}]},
  {id:'pd4', nom:'Pancakes proteines', type:'petit-dej', temps:'normal', minutes:20, kcal:450, proteines:28, glucides:50, lipides:14,
    ingredients:[{nom:'Farine',qte:80,unite:'g',categorie:'Feculents & cereales'},{nom:'Oeufs',qte:2,unite:'pc',categorie:'Cremerie & oeufs'},{nom:'Lait',qte:150,unite:'ml',categorie:'Cremerie & oeufs'},{nom:'Whey proteine',qte:20,unite:'g',categorie:'Epicerie'},{nom:'Sirop erable',qte:15,unite:'g',categorie:'Epicerie'}]},
  {id:'pd5', nom:'Smoothie bowl mangue-epinard', type:'petit-dej', temps:'rapide', minutes:8, kcal:340, proteines:12, glucides:55, lipides:7,
    ingredients:[{nom:'Mangue surgelee',qte:150,unite:'g',categorie:'Fruits & legumes'},{nom:'Epinards frais',qte:30,unite:'g',categorie:'Fruits & legumes'},{nom:'Lait vegetal',qte:150,unite:'ml',categorie:'Cremerie & oeufs'},{nom:'Graines de chia',qte:10,unite:'g',categorie:'Epicerie'}]},
  {id:'pd6', nom:'Oeufs au plat, avocat, toast', type:'petit-dej', temps:'normal', minutes:18, kcal:480, proteines:22, glucides:32, lipides:28,
    ingredients:[{nom:'Oeufs',qte:2,unite:'pc',categorie:'Cremerie & oeufs'},{nom:'Avocat',qte:0.5,unite:'pc',categorie:'Fruits & legumes'},{nom:'Pain complet',qte:2,unite:'tranche',categorie:'Feculents & cereales'}]},

  // --- Dejeuner ---
  {id:'dj1', nom:'Salade poulet-quinoa', type:'dejeuner', temps:'rapide', minutes:15, kcal:520, proteines:38, glucides:45, lipides:18,
    ingredients:[{nom:'Blanc de poulet',qte:150,unite:'g',categorie:'Proteines'},{nom:'Quinoa cuit',qte:150,unite:'g',categorie:'Feculents & cereales'},{nom:'Tomates cerises',qte:100,unite:'g',categorie:'Fruits & legumes'},{nom:'Concombre',qte:80,unite:'g',categorie:'Fruits & legumes'},{nom:'Huile olive',qte:10,unite:'ml',categorie:'Epicerie'}]},
  {id:'dj2', nom:'Wrap thon-crudites', type:'dejeuner', temps:'rapide', minutes:10, kcal:480, proteines:30, glucides:48, lipides:16,
    ingredients:[{nom:'Tortilla ble',qte:2,unite:'pc',categorie:'Feculents & cereales'},{nom:'Thon en boite',qte:140,unite:'g',categorie:'Proteines'},{nom:'Carotte',qte:50,unite:'g',categorie:'Fruits & legumes'},{nom:'Salade',qte:30,unite:'g',categorie:'Fruits & legumes'},{nom:'Mayonnaise legere',qte:15,unite:'g',categorie:'Epicerie'}]},
  {id:'dj3', nom:'Riz saute aux legumes et tofu', type:'dejeuner', temps:'normal', minutes:25, kcal:540, proteines:24, glucides:65, lipides:17,
    ingredients:[{nom:'Riz',qte:150,unite:'g',categorie:'Feculents & cereales'},{nom:'Tofu ferme',qte:150,unite:'g',categorie:'Proteines'},{nom:'Poivron',qte:100,unite:'g',categorie:'Fruits & legumes'},{nom:'Brocoli',qte:100,unite:'g',categorie:'Fruits & legumes'},{nom:'Sauce soja',qte:15,unite:'ml',categorie:'Epicerie'}]},
  {id:'dj4', nom:'Pates completes au poulet et courgettes', type:'dejeuner', temps:'normal', minutes:22, kcal:580, proteines:36, glucides:62, lipides:16,
    ingredients:[{nom:'Pates completes',qte:120,unite:'g',categorie:'Feculents & cereales'},{nom:'Blanc de poulet',qte:150,unite:'g',categorie:'Proteines'},{nom:'Courgette',qte:150,unite:'g',categorie:'Fruits & legumes'},{nom:'Parmesan',qte:20,unite:'g',categorie:'Cremerie & oeufs'}]},
  {id:'dj5', nom:'Buddha bowl pois chiches', type:'dejeuner', temps:'normal', minutes:25, kcal:560, proteines:22, glucides:70, lipides:18,
    ingredients:[{nom:'Pois chiches cuits',qte:180,unite:'g',categorie:'Proteines'},{nom:'Patate douce',qte:150,unite:'g',categorie:'Fruits & legumes'},{nom:'Epinards frais',qte:50,unite:'g',categorie:'Fruits & legumes'},{nom:'Tahine',qte:15,unite:'g',categorie:'Epicerie'}]},
  {id:'dj6', nom:'Chili con carne maison', type:'dejeuner', temps:'long', minutes:45, kcal:600, proteines:40, glucides:50, lipides:22,
    ingredients:[{nom:'Boeuf hache 5%',qte:150,unite:'g',categorie:'Proteines'},{nom:'Haricots rouges',qte:150,unite:'g',categorie:'Epicerie'},{nom:'Tomates concassees',qte:200,unite:'g',categorie:'Epicerie'},{nom:'Oignon',qte:50,unite:'g',categorie:'Fruits & legumes'},{nom:'Riz',qte:80,unite:'g',categorie:'Feculents & cereales'}]},
  {id:'dj7', nom:'Curry de lentilles corail', type:'dejeuner', temps:'normal', minutes:30, kcal:520, proteines:22, glucides:68, lipides:14,
    ingredients:[{nom:'Lentilles corail',qte:120,unite:'g',categorie:'Epicerie'},{nom:'Lait de coco',qte:150,unite:'ml',categorie:'Epicerie'},{nom:'Riz',qte:120,unite:'g',categorie:'Feculents & cereales'},{nom:'Epinards frais',qte:50,unite:'g',categorie:'Fruits & legumes'}]},
  {id:'dj8', nom:'Bowl saumon-avocat-riz', type:'dejeuner', temps:'rapide', minutes:15, kcal:560, proteines:32, glucides:48, lipides:24,
    ingredients:[{nom:'Saumon fume',qte:120,unite:'g',categorie:'Proteines'},{nom:'Riz',qte:120,unite:'g',categorie:'Feculents & cereales'},{nom:'Avocat',qte:0.5,unite:'pc',categorie:'Fruits & legumes'},{nom:'Edamame',qte:60,unite:'g',categorie:'Fruits & legumes'}]},

  // --- Diner ---
  {id:'dn1', nom:'Omelette aux champignons, salade', type:'diner', temps:'rapide', minutes:12, kcal:380, proteines:24, glucides:10, lipides:26,
    ingredients:[{nom:'Oeufs',qte:3,unite:'pc',categorie:'Cremerie & oeufs'},{nom:'Champignons',qte:100,unite:'g',categorie:'Fruits & legumes'},{nom:'Salade',qte:50,unite:'g',categorie:'Fruits & legumes'}]},
  {id:'dn2', nom:'Papillote de poisson, legumes vapeur', type:'diner', temps:'normal', minutes:28, kcal:420, proteines:34, glucides:28, lipides:16,
    ingredients:[{nom:'Filet de poisson blanc',qte:150,unite:'g',categorie:'Proteines'},{nom:'Carotte',qte:100,unite:'g',categorie:'Fruits & legumes'},{nom:'Haricots verts',qte:100,unite:'g',categorie:'Fruits & legumes'},{nom:'Citron',qte:0.5,unite:'pc',categorie:'Fruits & legumes'}]},
  {id:'dn3', nom:'Soupe de legumes et croutons', type:'diner', temps:'normal', minutes:30, kcal:320, proteines:10, glucides:42, lipides:10,
    ingredients:[{nom:'Poireau',qte:100,unite:'g',categorie:'Fruits & legumes'},{nom:'Carotte',qte:100,unite:'g',categorie:'Fruits & legumes'},{nom:'Pomme de terre',qte:150,unite:'g',categorie:'Fruits & legumes'},{nom:'Pain complet',qte:1,unite:'tranche',categorie:'Feculents & cereales'}]},
  {id:'dn4', nom:'Poulet roti, legumes au four', type:'diner', temps:'long', minutes:50, kcal:540, proteines:42, glucides:35, lipides:22,
    ingredients:[{nom:'Cuisse de poulet',qte:200,unite:'g',categorie:'Proteines'},{nom:'Patate douce',qte:200,unite:'g',categorie:'Fruits & legumes'},{nom:'Courgette',qte:100,unite:'g',categorie:'Fruits & legumes'},{nom:'Huile olive',qte:10,unite:'ml',categorie:'Epicerie'}]},
  {id:'dn5', nom:'Dahl de lentilles', type:'diner', temps:'long', minutes:40, kcal:460, proteines:20, glucides:62, lipides:12,
    ingredients:[{nom:'Lentilles corail',qte:120,unite:'g',categorie:'Epicerie'},{nom:'Tomates concassees',qte:150,unite:'g',categorie:'Epicerie'},{nom:'Oignon',qte:50,unite:'g',categorie:'Fruits & legumes'},{nom:'Riz',qte:100,unite:'g',categorie:'Feculents & cereales'}]},
  {id:'dn6', nom:'Tartine avocat-oeuf poche', type:'diner', temps:'rapide', minutes:12, kcal:390, proteines:18, glucides:30, lipides:22,
    ingredients:[{nom:'Pain complet',qte:2,unite:'tranche',categorie:'Feculents & cereales'},{nom:'Avocat',qte:1,unite:'pc',categorie:'Fruits & legumes'},{nom:'Oeufs',qte:2,unite:'pc',categorie:'Cremerie & oeufs'}]},
  {id:'dn7', nom:'Gratin de legumes et dinde', type:'diner', temps:'long', minutes:45, kcal:480, proteines:36, glucides:30, lipides:20,
    ingredients:[{nom:'Escalope de dinde',qte:150,unite:'g',categorie:'Proteines'},{nom:'Courgette',qte:150,unite:'g',categorie:'Fruits & legumes'},{nom:'Tomate',qte:100,unite:'g',categorie:'Fruits & legumes'},{nom:'Emmental rape',qte:40,unite:'g',categorie:'Cremerie & oeufs'}]},
  {id:'dn8', nom:'Poke bowl crevettes', type:'diner', temps:'normal', minutes:20, kcal:430, proteines:28, glucides:42, lipides:14,
    ingredients:[{nom:'Crevettes',qte:150,unite:'g',categorie:'Proteines'},{nom:'Riz',qte:100,unite:'g',categorie:'Feculents & cereales'},{nom:'Edamame',qte:60,unite:'g',categorie:'Fruits & legumes'},{nom:'Concombre',qte:80,unite:'g',categorie:'Fruits & legumes'}]},
  {id:'dn9', nom:'Steak, haricots verts', type:'diner', temps:'rapide', minutes:15, kcal:450, proteines:38, glucides:14, lipides:26,
    ingredients:[{nom:'Steak de boeuf',qte:150,unite:'g',categorie:'Proteines'},{nom:'Haricots verts',qte:200,unite:'g',categorie:'Fruits & legumes'}]},
  {id:'dn10', nom:'Risotto aux champignons', type:'diner', temps:'long', minutes:40, kcal:500, proteines:14, glucides:68, lipides:16,
    ingredients:[{nom:'Riz arborio',qte:120,unite:'g',categorie:'Feculents & cereales'},{nom:'Champignons',qte:150,unite:'g',categorie:'Fruits & legumes'},{nom:'Parmesan',qte:30,unite:'g',categorie:'Cremerie & oeufs'},{nom:'Oignon',qte:40,unite:'g',categorie:'Fruits & legumes'}]},

  // --- Collations ---
  {id:'cl1', nom:'Pomme + beurre de cacahuete', type:'collation', temps:'rapide', minutes:2, kcal:220, proteines:6, glucides:26, lipides:11,
    ingredients:[{nom:'Pomme',qte:1,unite:'pc',categorie:'Fruits & legumes'},{nom:'Beurre de cacahuete',qte:20,unite:'g',categorie:'Epicerie'}]},
  {id:'cl2', nom:'Fromage blanc, noix', type:'collation', temps:'rapide', minutes:2, kcal:200, proteines:16, glucides:10, lipides:10,
    ingredients:[{nom:'Fromage blanc',qte:150,unite:'g',categorie:'Cremerie & oeufs'},{nom:'Noix',qte:15,unite:'g',categorie:'Epicerie'}]},
  {id:'cl3', nom:'Barre proteinee maison', type:'collation', temps:'rapide', minutes:3, kcal:180, proteines:12, glucides:18, lipides:7,
    ingredients:[{nom:'Flocons avoine',qte:30,unite:'g',categorie:'Epicerie'},{nom:'Whey proteine',qte:15,unite:'g',categorie:'Epicerie'},{nom:'Miel',qte:10,unite:'g',categorie:'Epicerie'}]},
  {id:'cl4', nom:'Houmous et batonnets de carotte', type:'collation', temps:'rapide', minutes:3, kcal:160, proteines:6, glucides:16, lipides:8,
    ingredients:[{nom:'Houmous',qte:60,unite:'g',categorie:'Epicerie'},{nom:'Carotte',qte:100,unite:'g',categorie:'Fruits & legumes'}]}
];

var MEAL_SLOTS = [
  {key:'petit-dej', type:'petit-dej', part:0.25},
  {key:'dejeuner', type:'dejeuner', part:0.35},
  {key:'diner', type:'diner', part:0.30},
  {key:'collation', type:'collation', part:0.10}
];

var TEMPS_ORDER = {rapide:0, normal:1, long:2};
var JOURS = ['lundi','mardi','mercredi','jeudi','vendredi','samedi','dimanche'];

// ---------------------------------------------------------------------------
// Entry points
// ---------------------------------------------------------------------------
function doPost(e) {
  var body = {};
  try { body = JSON.parse(e.postData.contents); } catch (err) {}
  return handle(body);
}

function doGet(e) {
  var body = {fn: e.parameter.fn, key: e.parameter.key, args: []};
  return handle(body);
}

function handle(body) {
  var out;
  try {
    var apiKey = PropertiesService.getScriptProperties().getProperty('API_KEY');
    if (!apiKey || body.key !== apiKey) {
      out = {error: 'cle invalide'};
    } else {
      var fn = body.fn;
      var args = body.args || [];
      if (typeof FUNCTIONS[fn] !== 'function') {
        out = {error: 'fonction inconnue: ' + fn};
      } else {
        out = {result: FUNCTIONS[fn].apply(null, args)};
      }
    }
  } catch (err) {
    out = {error: String(err)};
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

var FUNCTIONS = {
  data: function () { return getSnapshot(); },
  saveProfile: function (profile) {
    var db = loadDb();
    db.profile = normalizeProfile(profile);
    saveDb(db);
    return getSnapshot(db);
  },
  saveSchedule: function (schedule) {
    var db = loadDb();
    db.schedule = normalizeSchedule(schedule);
    saveDb(db);
    return getSnapshot(db);
  },
  regeneratePlan: function () {
    var db = loadDb();
    ensureWeek(db, true);
    saveDb(db);
    return getSnapshot(db);
  },
  regenerateMeal: function (jour, slotKey) {
    var db = loadDb();
    ensureWeek(db, false);
    var day = db.week.plan[jour];
    var usedIds = collectUsedIds(db.week.plan, jour, slotKey);
    day[slotKey] = pickRecipe(slotKey, db.week.schedule[jour], targetKcalFor(db.profile, slotKey), usedIds, day[slotKey] && day[slotKey].id, db.profile.objectif);
    db.week.shoppingList = buildShoppingList(db.week.plan, db.week.shoppingList, db.week.personnes);
    saveDb(db);
    return getSnapshot(db);
  },
  // Nombre de personnes pour UN repas d'UN jour de la semaine en cours (1 par defaut) :
  // affecte uniquement les quantites de la liste de courses, pas le choix des recettes.
  setPersonnes: function (jour, slotKey, n) {
    var db = loadDb();
    ensureWeek(db, false);
    n = Math.round(Number(n));
    if (!n || n < 1) n = 1;
    if (n > 20) n = 20;
    if (!db.week.personnes) db.week.personnes = defaultPersonnes();
    if (!db.week.personnes[jour]) db.week.personnes[jour] = {};
    db.week.personnes[jour][slotKey] = n;
    db.week.shoppingList = buildShoppingList(db.week.plan, db.week.shoppingList, db.week.personnes);
    saveDb(db);
    return getSnapshot(db);
  },
  toggleStock: function (itemKey, checked) {
    var db = loadDb();
    ensureWeek(db, false);
    db.week.shoppingList.checked[itemKey] = !!checked;
    saveDb(db);
    return getSnapshot(db);
  },
  // Point d'entree pour les sources externes (ex: raccourci iOS lisant Apple Sante) :
  // poids -> met a jour le profil + recalcule calories/macros si les stats sont connues ;
  // seance -> ajoute une ligne a l'historique d'activite (purement informatif, v1).
  checkin: function (payload) {
    payload = payload || {};
    var db = loadDb();
    if (!db.poidsHistory) db.poidsHistory = [];
    if (!db.activityLog) db.activityLog = [];
    var date = (typeof payload.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(payload.date)) ? payload.date : isoDate(new Date());
    var caloriesChanged = false;

    var poids = Number(payload.poids);
    if (poids > 0) {
      poids = Math.round(poids * 10) / 10;
      db.profile.stats.poids = poids;
      db.poidsHistory = db.poidsHistory.filter(function (e) { return e.date !== date; });
      db.poidsHistory.push({date: date, poids: poids});
      db.poidsHistory.sort(function (a, b) { return a.date.localeCompare(b.date); });
      if (db.poidsHistory.length > 90) db.poidsHistory = db.poidsHistory.slice(-90);

      var recalc = recalcCalories(db.profile);
      if (recalc) {
        db.profile.calories = recalc.calories;
        db.profile.proteinPct = recalc.proteinPct;
        db.profile.carbPct = recalc.carbPct;
        db.profile.fatPct = recalc.fatPct;
        caloriesChanged = true;
      }
    }

    var seance = payload.seance;
    if (seance && seance.type) {
      db.activityLog.push({
        date: date,
        source: String(seance.source || 'Basic-Fit').slice(0, 40),
        type: String(seance.type).slice(0, 60),
        dureeMin: Number(seance.dureeMin) || null,
        kcal: Number(seance.kcal) || null
      });
      db.activityLog.sort(function (a, b) { return a.date.localeCompare(b.date); });
      if (db.activityLog.length > 60) db.activityLog = db.activityLog.slice(-60);
    }

    ensureWeek(db, false);
    if (caloriesChanged) {
      db.week.plan = generatePlan(db.week.schedule, db.profile);
      db.week.shoppingList = buildShoppingList(db.week.plan, db.week.shoppingList, db.week.personnes);
    }
    saveDb(db);
    return getSnapshot(db);
  }
};

// Reprend la formule de Mifflin-St Jeor utilisee par le calculateur cote client,
// pour recalculer calories/macros automatiquement quand le poids est mis a jour
// (ex: via le raccourci iOS). Retourne null si les stats sont incompletes.
var ACTIVITY_FACTOR = {sedentaire: 1.2, leger: 1.375, modere: 1.55, intense: 1.725};
var OBJECTIF_ADJUST = {'perte-gras': 0.80, 'maintien': 1.0, 'prise-muscle': 1.10};
var OBJECTIF_MACROS = {
  'perte-gras': {proteinPct: 35, carbPct: 35, fatPct: 30},
  'maintien': {proteinPct: 30, carbPct: 40, fatPct: 30},
  'prise-muscle': {proteinPct: 25, carbPct: 50, fatPct: 25}
};
var CALORIES_PLANCHER = {homme: 1500, femme: 1200};

function recalcCalories(profile) {
  var s = profile.stats;
  if (!s || !s.age || !s.poids || !s.taille) return null;
  var bmr = s.sexe === 'femme'
    ? (10 * s.poids + 6.25 * s.taille - 5 * s.age - 161)
    : (10 * s.poids + 6.25 * s.taille - 5 * s.age + 5);
  var tdee = bmr * (ACTIVITY_FACTOR[s.activite] || 1.55);
  var calories = Math.round(tdee * (OBJECTIF_ADJUST[profile.objectif] || 1.0));
  var plancher = CALORIES_PLANCHER[s.sexe] || 1200;
  if (calories < plancher) calories = plancher;
  var macros = OBJECTIF_MACROS[profile.objectif] || OBJECTIF_MACROS.maintien;
  return {calories: calories, proteinPct: macros.proteinPct, carbPct: macros.carbPct, fatPct: macros.fatPct};
}

// ---------------------------------------------------------------------------
// Plan / shopping list logic
// ---------------------------------------------------------------------------
function targetKcalFor(profile, slotKey) {
  var slot = MEAL_SLOTS.filter(function (s) { return s.key === slotKey; })[0];
  return Math.round(profile.calories * slot.part);
}

function recipesFor(type) {
  return RECIPES.filter(function (r) { return r.type === type; });
}

function collectUsedIds(plan, exceptJour, exceptSlot) {
  var used = {};
  JOURS.forEach(function (j) {
    MEAL_SLOTS.forEach(function (s) {
      if (j === exceptJour && s.key === exceptSlot) return;
      var m = plan[j] && plan[j][s.key];
      if (m) used[m.id] = true;
    });
  });
  return used;
}

// En perte de gras, on favorise (parmi les recettes proches du budget calorique)
// celles les plus riches en proteines, pour la satiete et la preservation musculaire.
var PROTEIN_BONUS_PERTE_GRAS = 3; // kcal "virtuels" soustraits par gramme de proteines

function scoreRecipe(r, targetKcal, objectif) {
  var score = Math.abs(r.kcal - targetKcal);
  if (objectif === 'perte-gras') score -= r.proteines * PROTEIN_BONUS_PERTE_GRAS;
  return score;
}

function pickRecipe(slotKey, dayTemps, targetKcal, usedIds, excludeId, objectif) {
  var slot = MEAL_SLOTS.filter(function (s) { return s.key === slotKey; })[0];
  var maxOrder = TEMPS_ORDER[dayTemps] != null ? TEMPS_ORDER[dayTemps] : 2;
  var candidates = recipesFor(slot.type).filter(function (r) {
    return TEMPS_ORDER[r.temps] <= maxOrder && r.id !== excludeId;
  });
  if (candidates.length === 0) {
    candidates = recipesFor(slot.type).filter(function (r) { return r.id !== excludeId; });
  }
  var fresh = candidates.filter(function (r) { return !usedIds[r.id]; });
  var pool = fresh.length > 0 ? fresh : candidates;
  pool.sort(function (a, b) { return scoreRecipe(a, targetKcal, objectif) - scoreRecipe(b, targetKcal, objectif); });
  return pool[0] || candidates[0];
}

function generatePlan(schedule, profile) {
  var plan = {};
  var usedByType = {};
  JOURS.forEach(function (jour) {
    var dayTemps = schedule[jour] || 'normal';
    plan[jour] = {};
    MEAL_SLOTS.forEach(function (slot) {
      usedByType[slot.key] = usedByType[slot.key] || {};
      var target = targetKcalFor(profile, slot.key);
      var pick = pickRecipe(slot.key, dayTemps, target, usedByType[slot.key], null, profile.objectif);
      plan[jour][slot.key] = pick;
      usedByType[slot.key][pick.id] = true;
    });
  });
  return plan;
}

function defaultPersonnes() {
  var p = {};
  JOURS.forEach(function (j) {
    p[j] = {};
    MEAL_SLOTS.forEach(function (s) { p[j][s.key] = 1; });
  });
  return p;
}

function buildShoppingList(plan, previousList, personnes) {
  var totals = {}; // key "nom|unite" -> {nom, unite, categorie, qte}
  JOURS.forEach(function (jour) {
    MEAL_SLOTS.forEach(function (slot) {
      var recette = plan[jour][slot.key];
      if (!recette) return;
      var portions = (personnes && personnes[jour] && personnes[jour][slot.key]) || 1;
      recette.ingredients.forEach(function (ing) {
        var key = ing.nom + '|' + ing.unite;
        if (!totals[key]) totals[key] = {key: key, nom: ing.nom, unite: ing.unite, categorie: ing.categorie, qte: 0};
        totals[key].qte += ing.qte * portions;
      });
    });
  });
  var items = Object.keys(totals).map(function (k) {
    var it = totals[k];
    it.qte = Math.round(it.qte * 10) / 10;
    return it;
  });
  items.sort(function (a, b) { return a.categorie.localeCompare(b.categorie) || a.nom.localeCompare(b.nom); });
  var checked = {};
  if (previousList && previousList.checked) {
    items.forEach(function (it) {
      if (previousList.checked[it.key]) checked[it.key] = true;
    });
  }
  return {items: items, checked: checked};
}

function mondayOf(date) {
  var d = new Date(date);
  var day = d.getDay(); // 0 = dimanche
  var diff = (day === 0 ? -6 : 1 - day);
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function isoDate(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function ensureWeek(db, force) {
  var weekStart = isoDate(mondayOf(new Date()));
  if (force || !db.week || db.week.weekStart !== weekStart) {
    var plan = generatePlan(db.schedule, db.profile);
    var personnes = defaultPersonnes();
    db.week = {
      weekStart: weekStart,
      schedule: JSON.parse(JSON.stringify(db.schedule)),
      plan: plan,
      personnes: personnes,
      shoppingList: buildShoppingList(plan, force ? null : (db.week && db.week.shoppingList), personnes)
    };
  }
  if (!db.week.personnes) db.week.personnes = defaultPersonnes();
}

function normalizeProfile(p) {
  p = p || {};
  var calories = Number(p.calories) || 2000;
  var proteinPct = Number(p.proteinPct) || 30;
  var carbPct = Number(p.carbPct) || 40;
  var fatPct = Number(p.fatPct) || 30;
  var objectif = (p.objectif === 'perte-gras' || p.objectif === 'prise-muscle') ? p.objectif : 'maintien';
  // Stats corporelles : utilisees uniquement par le calculateur de besoins (cote client),
  // on les memorise pour ne pas avoir a les resaisir a chaque fois.
  var stats = p.stats || {};
  return {
    calories: calories, proteinPct: proteinPct, carbPct: carbPct, fatPct: fatPct, objectif: objectif,
    stats: {
      sexe: (stats.sexe === 'femme') ? 'femme' : 'homme',
      age: Number(stats.age) || null,
      poids: Number(stats.poids) || null,
      taille: Number(stats.taille) || null,
      activite: ['sedentaire','leger','modere','intense'].indexOf(stats.activite) >= 0 ? stats.activite : 'modere'
    }
  };
}

function normalizeSchedule(s) {
  var out = {};
  JOURS.forEach(function (j) {
    var v = s && s[j];
    out[j] = (v === 'rapide' || v === 'normal' || v === 'long') ? v : 'normal';
  });
  return out;
}

function defaultDb() {
  var profile = normalizeProfile({calories: 2000, proteinPct: 35, carbPct: 35, fatPct: 30, objectif: 'perte-gras'});
  var schedule = normalizeSchedule({
    lundi: 'rapide', mardi: 'normal', mercredi: 'normal', jeudi: 'rapide',
    vendredi: 'normal', samedi: 'long', dimanche: 'long'
  });
  return {profile: profile, schedule: schedule, week: null, poidsHistory: [], activityLog: []};
}

function getSnapshot(db) {
  db = db || loadDb();
  ensureWeek(db, false);
  saveDb(db);
  return {
    profile: db.profile,
    schedule: db.schedule,
    recipes: RECIPES,
    week: db.week,
    poidsHistory: db.poidsHistory || [],
    activityLog: db.activityLog || []
  };
}

// ---------------------------------------------------------------------------
// Storage (Drive JSON file)
// ---------------------------------------------------------------------------
function getDbFile() {
  var folders = DriveApp.getFoldersByName(DB_FOLDER_NAME);
  var folder = folders.hasNext() ? folders.next() : DriveApp.createFolder(DB_FOLDER_NAME);
  var files = folder.getFilesByName(DB_FILE_NAME);
  if (files.hasNext()) return files.next();
  var file = folder.createFile(DB_FILE_NAME, JSON.stringify(defaultDb()), MimeType.PLAIN_TEXT);
  return file;
}

function loadDb() {
  var file = getDbFile();
  var text = file.getBlob().getDataAsString();
  var db;
  try { db = JSON.parse(text); } catch (err) { db = defaultDb(); }
  if (!db.profile) db.profile = defaultDb().profile;
  if (!db.schedule) db.schedule = defaultDb().schedule;
  if (!db.poidsHistory) db.poidsHistory = [];
  if (!db.activityLog) db.activityLog = [];
  return db;
}

function saveDb(db) {
  var file = getDbFile();
  file.setContent(JSON.stringify(db));
}
