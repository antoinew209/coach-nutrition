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
 * 5. Agenda + notifications (30/11) : nouvelles autorisations (Agenda en lecture, envoi web, declencheurs).
 *    Lancer `installer` depuis l'editeur et ACCEPTER avant de deployer cette version, sinon l'app web s'arrete.
 *    Puis Deployer -> Gerer les deploiements -> crayon -> Version : nouvelle version (garde la meme URL /exec).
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

// ---------------------------------------------------------------------------
// Plats favoris de l'utilisateur (sa liste du 30/11/2026). Quantites, calories et macros PAR PORTION :
// ESTIMATIONS faites a partir des ingredients (pas des valeurs mesurees), a corriger ici au besoin.
// Recettes recues avec leurs proportions (pesto, pesto rosso, carbonara, sauce Bonchon, cookies, gateau
// pistache, banana bread, matcha latte) : ramenees a une portion. Patisseries : une part (1 cookie...).
// ---------------------------------------------------------------------------
var C_FL = 'Fruits & legumes', C_EP = 'Epicerie', C_FC = 'Feculents & cereales', C_PR = 'Proteines',
  C_CO = 'Cremerie & oeufs', C_TR = 'Traiteur', C_SU = 'Surgeles';
var DD = ['dejeuner', 'diner'];
function I_(nom, qte, unite, categorie) { return {nom: nom, qte: qte, unite: unite, categorie: categorie}; }
function F_(id, nom, types, temps, minutes, kcal, p, g, l, ingredients) {
  var r = {id: id, nom: nom, temps: temps, minutes: minutes, kcal: kcal, proteines: p, glucides: g, lipides: l, ingredients: ingredients, fav: true};
  if (typeof types === 'string') r.type = types; else { r.types = types; r.type = types[0]; }
  return r;
}
// Pesto maison (sa recette : 40 g basilic, 45 g parmesan, 25 g pignons, 5 g ail, 80 g huile -> 4 portions)
function pestoMaison_(part) {
  return [I_('Basilic frais', Math.round(10 * part), 'g', C_FL), I_('Parmesan', Math.round(11 * part), 'g', C_CO),
    I_('Pignons', Math.round(6 * part), 'g', C_EP), I_('Ail', 1, 'gousse', C_FL), I_('Huile olive', Math.round(20 * part), 'ml', C_EP)];
}
var FAVORIS = [
  // --- Brunchs (petit-dejeuner) ---
  F_('fv1', 'Brunch : Wasa, Philadelphia, saumon fumé, avocat, œuf', 'petit-dej', 'rapide', 10, 640, 38, 30, 39,
    [I_('Wasa', 4, 'tranche', C_FC), I_('Philadelphia', 40, 'g', C_CO), I_('Saumon fume', 80, 'g', C_PR), I_('Avocat', 0.5, 'pc', C_FL), I_('Oeufs', 2, 'pc', C_CO)]),
  F_('fv2', 'Brunch : avocado toast aux épices guacamole', 'petit-dej', 'rapide', 10, 610, 24, 47, 35,
    [I_('Pain complet', 3, 'tranche', C_FC), I_('Avocat', 1, 'pc', C_FL), I_('Oeufs', 2, 'pc', C_CO), I_('Epices guacamole', 5, 'g', C_EP), I_('Citron', 0.5, 'pc', C_FL)]),

  // --- Riz + ... ---
  F_('fv3', 'Riz Loc Lac (rumsteak, tomates, oignons, œuf)', DD, 'normal', 30, 680, 46, 73, 21,
    [I_('Riz', 80, 'g', C_FC), I_('Rumsteak', 150, 'g', C_PR), I_('Tomate', 100, 'g', C_FL), I_('Oignon', 50, 'g', C_FL), I_('Oeufs', 1, 'pc', C_CO), I_('Sauce soja', 15, 'ml', C_EP), I_('Huile olive', 10, 'ml', C_EP)]),
  F_('fv4', 'Riz + fondue de poireaux', DD, 'normal', 30, 590, 11, 82, 23,
    [I_('Riz', 80, 'g', C_FC), I_('Poireau', 250, 'g', C_FL), I_('Creme fraiche', 50, 'g', C_CO), I_('Beurre', 10, 'g', C_CO)]),
  F_('fv5', 'Riz + poulet pané à la coréenne', DD, 'normal', 30, 750, 45, 97, 19,
    [I_('Riz', 80, 'g', C_FC), I_('Blanc de poulet', 150, 'g', C_PR), I_('Chapelure', 30, 'g', C_EP), I_('Sauce gochujang', 30, 'g', C_EP), I_('Huile olive', 15, 'ml', C_EP)]),
  F_('fv6', 'Riz gluant + chicken wings Lidl', DD, 'normal', 30, 720, 42, 70, 29,
    [I_('Riz gluant', 80, 'g', C_FC), I_('Chicken wings', 200, 'g', C_SU)]),
  F_('fv7', 'Riz + pavé de saumon', DD, 'normal', 20, 600, 37, 65, 21,
    [I_('Riz', 80, 'g', C_FC), I_('Pave de saumon', 150, 'g', C_PR), I_('Citron', 0.5, 'pc', C_FL), I_('Sauce soja', 10, 'ml', C_EP)]),
  F_('fv8', 'Riz + poulet sauce satay', DD, 'normal', 25, 625, 46, 76, 15,
    [I_('Riz', 80, 'g', C_FC), I_('Blanc de poulet', 150, 'g', C_PR), I_('Sauce satay', 50, 'g', C_EP), I_('Oignon', 50, 'g', C_FL)]),
  F_('fv9', 'Riz + bœuf rumsteak sauce satay', DD, 'normal', 25, 640, 44, 76, 17,
    [I_('Riz', 80, 'g', C_FC), I_('Rumsteak', 150, 'g', C_PR), I_('Sauce satay', 50, 'g', C_EP), I_('Oignon', 50, 'g', C_FL)]),
  F_('fv10', 'Riz + tenders de poulet épicés (Air Fryer)', DD, 'normal', 25, 650, 48, 85, 13,
    [I_('Riz', 80, 'g', C_FC), I_('Blanc de poulet', 150, 'g', C_PR), I_('Chapelure', 30, 'g', C_EP), I_('Oeufs', 0.5, 'pc', C_CO), I_('Huile olive', 5, 'ml', C_EP)]),
  F_('fv11', 'Riz + poulet sauce sésame', DD, 'normal', 25, 605, 43, 82, 12,
    [I_('Riz', 80, 'g', C_FC), I_('Blanc de poulet', 150, 'g', C_PR), I_('Sauce sesame', 40, 'g', C_EP), I_('Graines de sesame', 5, 'g', C_EP)]),
  F_('fv12', 'Riz + poulet sauce beurre de cacahuète', DD, 'normal', 25, 740, 51, 71, 28,
    [I_('Riz', 80, 'g', C_FC), I_('Blanc de poulet', 150, 'g', C_PR), I_('Beurre de cacahuete', 30, 'g', C_EP), I_('Sauce soja', 15, 'ml', C_EP), I_('Lait de coco', 50, 'ml', C_EP)]),
  F_('fv13', 'Riz + poisson pané façon fish & chips', DD, 'rapide', 20, 810, 32, 101, 31,
    [I_('Riz', 80, 'g', C_FC), I_('Poisson pane', 200, 'g', C_SU), I_('Sauce tartare', 30, 'g', C_EP)]),
  F_('fv14', 'Riz + saucisses à la citronnelle', DD, 'normal', 25, 715, 27, 66, 37,
    [I_('Riz', 80, 'g', C_FC), I_('Saucisses a la citronnelle', 150, 'g', C_PR)]),
  F_('fv15', 'Riz + poulet curry coco et noix de cajou', DD, 'normal', 30, 790, 48, 78, 32,
    [I_('Riz', 80, 'g', C_FC), I_('Blanc de poulet', 150, 'g', C_PR), I_('Lait de coco', 100, 'ml', C_EP), I_('Pate de curry', 15, 'g', C_EP), I_('Noix de cajou', 20, 'g', C_EP), I_('Oignon', 50, 'g', C_FL)]),
  F_('fv16', 'Riz + poulet pané mariné à la cambodgienne', DD, 'normal', 35, 745, 46, 95, 20,
    [I_('Riz', 80, 'g', C_FC), I_('Blanc de poulet', 150, 'g', C_PR), I_('Chapelure', 30, 'g', C_EP), I_('Sauce poisson', 10, 'ml', C_EP), I_('Citronnelle', 1, 'tige', C_FL), I_('Sucre', 10, 'g', C_EP), I_('Huile olive', 15, 'ml', C_EP)]),
  F_('fv17', 'Riz + poulet rôti, haricots verts et châtaignes', DD, 'long', 60, 680, 47, 83, 16,
    [I_('Riz', 60, 'g', C_FC), I_('Cuisse de poulet', 200, 'g', C_PR), I_('Haricots verts', 150, 'g', C_FL), I_('Chataignes', 80, 'g', C_EP)]),
  F_('fv18', 'Poulet frit coréen sauce ail-soja (Bonchon) + riz', DD, 'long', 60, 1160, 42, 106, 63,
    [I_('Riz', 80, 'g', C_FC), I_('Hauts de cuisse de poulet', 190, 'g', C_PR), I_('Fecule de mais', 20, 'g', C_EP), I_('Huile de friture', 15, 'ml', C_EP),
     I_('Sauce soja', 18, 'g', C_EP), I_('Sucre brun', 15, 'g', C_EP), I_('Miel', 13, 'g', C_EP), I_('Beurre', 25, 'g', C_CO), I_('Ail', 1, 'gousse', C_FL), I_('Huile de sesame', 1.5, 'g', C_EP)]),
  F_('fv19', 'Jumeokbap (boulettes de riz, algues, sésame, tobiko)', DD, 'normal', 25, 500, 14, 82, 12,
    [I_('Riz a sushi', 100, 'g', C_FC), I_('Algues assaisonnees', 5, 'g', C_EP), I_('Huile de sesame', 5, 'ml', C_EP), I_('Graines de sesame', 5, 'g', C_EP), I_('Tobiko', 30, 'g', C_PR)]),

  // --- Bowls, japonais ---
  F_('fv20', 'Sushis (makis saumon-avocat, saumon-Philadelphia)', DD, 'long', 45, 740, 32, 80, 32,
    [I_('Riz a sushi', 90, 'g', C_FC), I_('Saumon frais', 100, 'g', C_PR), I_('Avocat', 0.5, 'pc', C_FL), I_('Philadelphia', 30, 'g', C_CO), I_('Feuilles nori', 3, 'pc', C_EP), I_('Sauce soja', 15, 'ml', C_EP), I_('Vinaigre de riz', 15, 'ml', C_EP)]),
  F_('fv21', 'Chirashi (saumon et avocat)', DD, 'normal', 30, 730, 34, 78, 30,
    [I_('Riz a sushi', 90, 'g', C_FC), I_('Saumon frais', 120, 'g', C_PR), I_('Avocat', 0.5, 'pc', C_FL), I_('Vinaigre de riz', 15, 'ml', C_EP), I_('Sauce soja', 15, 'ml', C_EP), I_('Graines de sesame', 3, 'g', C_EP)]),
  F_('fv22', 'Onigiris de thon (sriracha)', DD, 'normal', 30, 560, 33, 74, 14,
    [I_('Riz a sushi', 90, 'g', C_FC), I_('Thon en boite', 100, 'g', C_PR), I_('Mayonnaise', 15, 'g', C_EP), I_('Sriracha', 10, 'g', C_EP), I_('Feuilles nori', 2, 'pc', C_EP)]),
  F_('fv23', 'Pokébowl poulet mariné, aubergines, champignons, fèves, sauce satay', DD, 'normal', 35, 720, 48, 75, 25,
    [I_('Riz', 70, 'g', C_FC), I_('Blanc de poulet', 130, 'g', C_PR), I_('Aubergine', 120, 'g', C_FL), I_('Champignons', 80, 'g', C_FL), I_('Edamame', 60, 'g', C_FL), I_('Sauce satay', 40, 'g', C_EP), I_('Huile olive', 10, 'ml', C_EP)]),
  F_('fv24', 'Pokébowl de légumes et saumon fumé', DD, 'normal', 20, 665, 38, 72, 25,
    [I_('Riz', 70, 'g', C_FC), I_('Saumon fume', 100, 'g', C_PR), I_('Avocat', 0.5, 'pc', C_FL), I_('Concombre', 80, 'g', C_FL), I_('Edamame', 60, 'g', C_FL), I_('Carotte', 60, 'g', C_FL), I_('Sauce soja', 15, 'ml', C_EP)]),
  F_('fv25', 'Tataki de saumon et petits légumes', DD, 'normal', 20, 520, 36, 19, 33,
    [I_('Saumon frais', 150, 'g', C_PR), I_('Graines de sesame', 5, 'g', C_EP), I_('Sauce soja', 20, 'ml', C_EP), I_('Courgette', 100, 'g', C_FL), I_('Carotte', 100, 'g', C_FL), I_('Poivron', 80, 'g', C_FL), I_('Huile olive', 10, 'ml', C_EP)]),
  F_('fv26', 'Pâtes de riz sautées au bœuf sauce saté', DD, 'normal', 25, 735, 40, 90, 23,
    [I_('Nouilles de riz', 90, 'g', C_FC), I_('Rumsteak', 130, 'g', C_PR), I_('Sauce satay', 40, 'g', C_EP), I_('Oignon', 40, 'g', C_FL), I_('Poivron', 80, 'g', C_FL), I_('Huile olive', 10, 'ml', C_EP)]),
  F_('fv27', 'Lote Tchah', DD, 'normal', 25, 665, 37, 83, 21,
    [I_('Nouilles de riz', 90, 'g', C_FC), I_('Boeuf hache 5%', 100, 'g', C_PR), I_('Oeufs', 1, 'pc', C_CO), I_('Pousses de soja', 80, 'g', C_FL), I_('Sauce soja', 15, 'ml', C_EP), I_('Sauce huitre', 15, 'ml', C_EP), I_('Huile olive', 10, 'ml', C_EP)]),
  F_('fv28', 'Ramens (pas maison)', DD, 'rapide', 5, 530, 11, 70, 22,
    [I_('Ramen instantane', 1, 'sachet', C_EP)]),

  // --- Pates, gnocchis, lasagnes ---
  F_('fv29', 'Pâtes au pesto (pesto maison)', DD, 'rapide', 15, 660, 20, 81, 29,
    [I_('Pates', 110, 'g', C_FC)].concat(pestoMaison_(1))),
  F_('fv30', 'Pâtes à la truffe', DD, 'rapide', 15, 690, 21, 84, 29,
    [I_('Pates', 110, 'g', C_FC), I_('Creme fraiche', 60, 'g', C_CO), I_('Sauce truffe', 30, 'g', C_EP), I_('Parmesan', 15, 'g', C_CO)]),
  F_('fv31', 'Pâtes au pesto rosso maison', DD, 'rapide', 20, 990, 24, 85, 62,
    [I_('Pates', 110, 'g', C_FC), I_('Tomate', 62, 'g', C_FL), I_('Tomates sechees', 12, 'g', C_EP), I_('Ail', 0.5, 'gousse', C_FL), I_('Basilic frais', 18, 'g', C_FL),
     I_('Pignons', 12, 'g', C_EP), I_('Huile olive', 50, 'ml', C_EP), I_('Parmesan', 10, 'g', C_CO), I_('Concentre de tomates', 2, 'g', C_EP)]),
  F_('fv32', 'Carbonara (guanciale, pecorino)', DD, 'rapide', 20, 835, 29, 73, 47,
    [I_('Pates', 100, 'g', C_FC), I_('Guanciale', 50, 'g', C_PR), I_('Pecorino', 25, 'g', C_CO), I_('Oeufs', 1, 'pc', C_CO)]),
  F_('fv33', 'Pavé de saumon et pâtes au pesto', DD, 'normal', 20, 735, 38, 67, 34,
    [I_('Pates', 90, 'g', C_FC), I_('Pave de saumon', 130, 'g', C_PR)].concat(pestoMaison_(0.75))),
  F_('fv34', 'Pâtes à la crème et saumon', DD, 'rapide', 15, 675, 32, 75, 28,
    [I_('Pates', 100, 'g', C_FC), I_('Saumon fume', 80, 'g', C_PR), I_('Creme fraiche', 60, 'g', C_CO)]),
  F_('fv35', 'Gnocchis sauce petits pois et crème fraîche', DD, 'rapide', 15, 660, 20, 96, 21,
    [I_('Gnocchis', 250, 'g', C_FC), I_('Petits pois', 120, 'g', C_SU), I_('Creme fraiche', 50, 'g', C_CO), I_('Parmesan', 15, 'g', C_CO)]),
  F_('fv36', 'Lasagnes bolognaises maison', DD, 'long', 75, 620, 46, 63, 20,
    [I_('Pates a lasagne', 60, 'g', C_FC), I_('Boeuf hache 5%', 120, 'g', C_PR), I_('Tomates concassees', 150, 'g', C_EP), I_('Oignon', 30, 'g', C_FL), I_('Bechamel', 100, 'g', C_CO), I_('Emmental rape', 25, 'g', C_CO)]),
  F_('fv37', 'Lasagnes vegan maison', DD, 'long', 75, 655, 27, 101, 16,
    [I_('Pates a lasagne', 60, 'g', C_FC), I_('Lentilles corail', 50, 'g', C_EP), I_('Tomates concassees', 150, 'g', C_EP), I_('Oignon', 30, 'g', C_FL), I_('Carotte', 60, 'g', C_FL), I_('Courgette', 100, 'g', C_FL), I_('Bechamel vegetale', 100, 'g', C_EP), I_('Huile olive', 10, 'ml', C_EP)]),
  F_('fv38', 'Linguine cacio e pepe', DD, 'rapide', 15, 615, 25, 80, 21,
    [I_('Linguine', 110, 'g', C_FC), I_('Pecorino', 40, 'g', C_CO), I_('Beurre', 10, 'g', C_CO)]),
  F_('fv39', 'Salade de pâtes du Sud (fusillis, tomates cerises, pignons, tapenade)', DD, 'rapide', 15, 560, 14, 71, 25,
    [I_('Pates', 90, 'g', C_FC), I_('Tomates cerises', 120, 'g', C_FL), I_('Pignons', 15, 'g', C_EP), I_('Tapenade', 30, 'g', C_EP), I_('Huile olive', 5, 'ml', C_EP)]),

  // --- Salades ---
  F_('fv40', 'Salade d\'Andalousie (mâche, jambon ibérique, burrata...)', DD, 'rapide', 10, 575, 34, 16, 41,
    [I_('Mache', 60, 'g', C_FL), I_('Jambon iberique', 50, 'g', C_PR), I_('Tomates cerises', 100, 'g', C_FL), I_('Pignons', 10, 'g', C_EP), I_('Raisins', 60, 'g', C_FL), I_('Pistaches', 10, 'g', C_EP), I_('Burrata', 100, 'g', C_CO)]),
  F_('fv41', 'Salade Delhaize « American Style »', DD, 'rapide', 2, 480, 22, 30, 30,
    [I_('Salade Delhaize American Style', 1, 'pc', C_TR)]),
  F_('fv42', 'Salade Rio Mare « Lentils »', DD, 'rapide', 2, 260, 18, 20, 11,
    [I_('Salade Rio Mare Lentils', 1, 'boite', C_EP)]),
  F_('fv43', 'Salade Delhaize « Kip Curry »', DD, 'rapide', 2, 450, 25, 35, 23,
    [I_('Salade Delhaize Kip Curry', 1, 'pc', C_TR)]),
  F_('fv44', 'Salade de riz, maïs, crevettes', DD, 'normal', 25, 530, 32, 70, 13,
    [I_('Riz', 70, 'g', C_FC), I_('Mais', 80, 'g', C_EP), I_('Crevettes', 120, 'g', C_PR), I_('Tomates cerises', 80, 'g', C_FL), I_('Huile olive', 10, 'ml', C_EP), I_('Citron', 0.5, 'pc', C_FL)]),
  F_('fv45', 'Salade de riz, maïs, fèves, tomates, saumon (mayo sriracha)', DD, 'normal', 30, 770, 38, 78, 33,
    [I_('Riz', 70, 'g', C_FC), I_('Mais', 60, 'g', C_EP), I_('Feves', 80, 'g', C_SU), I_('Tomates cerises', 80, 'g', C_FL), I_('Pave de saumon', 120, 'g', C_PR), I_('Mayonnaise', 20, 'g', C_EP), I_('Sriracha', 10, 'g', C_EP)]),
  F_('fv46', 'Salade de lentilles (feta, maïs, oignons rouges, tomates cerises)', DD, 'normal', 25, 540, 27, 53, 22,
    [I_('Lentilles vertes', 70, 'g', C_EP), I_('Feta', 50, 'g', C_CO), I_('Mais', 60, 'g', C_EP), I_('Oignon rouge', 30, 'g', C_FL), I_('Tomates cerises', 100, 'g', C_FL), I_('Huile olive', 10, 'ml', C_EP)]),
  F_('fv47', 'Salade d\'aubergines (tapas andalouses)', DD, 'normal', 35, 450, 9, 54, 22,
    [I_('Aubergine', 300, 'g', C_FL), I_('Huile olive', 20, 'ml', C_EP), I_('Tomate', 100, 'g', C_FL), I_('Oignon rouge', 30, 'g', C_FL), I_('Baguette', 60, 'g', C_FC)]),
  F_('fv48', 'Salade composée et toast de chèvre chaud', DD, 'rapide', 15, 645, 23, 45, 41,
    [I_('Salade', 80, 'g', C_FL), I_('Chevre', 80, 'g', C_CO), I_('Baguette', 60, 'g', C_FC), I_('Miel', 10, 'g', C_EP), I_('Noix', 15, 'g', C_EP), I_('Tomates cerises', 80, 'g', C_FL), I_('Huile olive', 10, 'ml', C_EP)]),
  F_('fv49', 'Salade composée (iceberg, maïs, avocat, tomates, œufs)', DD, 'rapide', 10, 460, 18, 22, 32,
    [I_('Salade iceberg', 100, 'g', C_FL), I_('Mais', 80, 'g', C_EP), I_('Avocat', 0.5, 'pc', C_FL), I_('Tomate', 100, 'g', C_FL), I_('Oeufs', 2, 'pc', C_CO), I_('Huile olive', 10, 'ml', C_EP)]),
  F_('fv50', 'Falafels vegan et salade de boulgour', DD, 'rapide', 15, 690, 20, 93, 26,
    [I_('Falafels', 150, 'g', C_SU), I_('Boulgour', 60, 'g', C_FC), I_('Concombre', 80, 'g', C_FL), I_('Poivron', 60, 'g', C_FL), I_('Oignon rouge', 20, 'g', C_FL), I_('Tomate', 80, 'g', C_FL), I_('Huile olive', 10, 'ml', C_EP)]),
  F_('fv51', 'Falafels et salade de lentilles (feta, maïs, tomates cerises)', DD, 'normal', 25, 770, 31, 80, 35,
    [I_('Falafels', 150, 'g', C_SU), I_('Lentilles vertes', 50, 'g', C_EP), I_('Feta', 40, 'g', C_CO), I_('Oignon rouge', 20, 'g', C_FL), I_('Mais', 50, 'g', C_EP), I_('Tomates cerises', 80, 'g', C_FL), I_('Huile olive', 10, 'ml', C_EP)]),

  // --- Poisson ---
  F_('fv52', 'Pavé de saumon et haricots verts', DD, 'normal', 20, 420, 34, 11, 25,
    [I_('Pave de saumon', 150, 'g', C_PR), I_('Haricots verts', 200, 'g', C_FL), I_('Huile olive', 5, 'ml', C_EP), I_('Citron', 0.5, 'pc', C_FL)]),
  F_('fv53', 'Fish & chips', DD, 'rapide', 20, 820, 30, 86, 40,
    [I_('Poisson pane', 200, 'g', C_SU), I_('Frites surgelees', 200, 'g', C_SU), I_('Sauce tartare', 30, 'g', C_EP)]),
  F_('fv54', 'Wraps fromage frais et saumon fumé', DD, 'rapide', 10, 565, 29, 52, 27,
    [I_('Tortilla ble', 2, 'pc', C_FC), I_('Philadelphia', 50, 'g', C_CO), I_('Saumon fume', 80, 'g', C_PR), I_('Salade', 20, 'g', C_FL), I_('Concombre', 50, 'g', C_FL)]),

  // --- Street food, four, sandwichs ---
  F_('fv55', 'Filet américain & frites', DD, 'rapide', 20, 660, 34, 50, 34,
    [I_('Filet americain', 180, 'g', C_PR), I_('Frites surgelees', 200, 'g', C_SU), I_('Salade', 30, 'g', C_FL)]),
  F_('fv56', 'Nachos de poulet (chips tortilla, cheddar, olives, poivrons)', DD, 'normal', 20, 810, 47, 59, 43,
    [I_('Tortilla chips', 80, 'g', C_EP), I_('Blanc de poulet', 120, 'g', C_PR), I_('Cheddar', 50, 'g', C_CO), I_('Olives', 30, 'g', C_EP), I_('Poivron', 80, 'g', C_FL), I_('Sauce salsa', 50, 'g', C_EP)]),
  F_('fv57', 'Tacos maison (nuggets, sauce blanche, frites allumettes)', DD, 'normal', 25, 920, 30, 89, 49,
    [I_('Tortilla ble', 1, 'pc', C_FC), I_('Nuggets de poulet', 150, 'g', C_SU), I_('Frites allumettes', 120, 'g', C_SU), I_('Sauce blanche', 40, 'g', C_EP)]),
  F_('fv58', 'Tenders de poulet (Air Fryer) et frites', DD, 'normal', 25, 635, 46, 75, 17,
    [I_('Blanc de poulet', 150, 'g', C_PR), I_('Chapelure', 30, 'g', C_EP), I_('Oeufs', 0.5, 'pc', C_CO), I_('Frites surgelees', 200, 'g', C_SU), I_('Ketchup', 20, 'g', C_EP)]),
  F_('fv59', 'Burgers veggie maison et frites de patates douces', DD, 'long', 45, 805, 27, 110, 28,
    [I_('Pain burger', 1, 'pc', C_FC), I_('Haricots rouges', 150, 'g', C_EP), I_('Flocons avoine', 20, 'g', C_EP), I_('Oignon', 30, 'g', C_FL), I_('Tomate', 60, 'g', C_FL), I_('Salade', 20, 'g', C_FL),
     I_('Sauce burger', 20, 'g', C_EP), I_('Patate douce', 250, 'g', C_FL), I_('Huile olive', 10, 'ml', C_EP)]),
  F_('fv60', 'Pizza maison', DD, 'normal', 30, 680, 36, 83, 23,
    [I_('Pate a pizza', 150, 'g', C_FC), I_('Sauce tomate', 60, 'g', C_EP), I_('Mozzarella', 80, 'g', C_CO), I_('Jambon blanc', 40, 'g', C_PR), I_('Champignons', 50, 'g', C_FL)]),
  F_('fv61', 'Hot dog & frites', DD, 'rapide', 15, 890, 26, 106, 40,
    [I_('Pain hot dog', 2, 'pc', C_FC), I_('Saucisses de Strasbourg', 100, 'g', C_PR), I_('Frites surgelees', 150, 'g', C_SU), I_('Ketchup', 20, 'g', C_EP), I_('Oignons frits', 10, 'g', C_EP)]),
  F_('fv62', 'Croque-monsieur et salade de boulgour', DD, 'normal', 20, 690, 34, 78, 26,
    [I_('Pain de mie', 4, 'tranche', C_FC), I_('Jambon blanc', 50, 'g', C_PR), I_('Emmental rape', 40, 'g', C_CO), I_('Beurre', 10, 'g', C_CO), I_('Boulgour', 40, 'g', C_FC), I_('Tomates cerises', 60, 'g', C_FL)]),
  F_('fv63', 'Grilled cheese (cheddar, petits oignons, Philadelphia)', DD, 'rapide', 10, 615, 22, 50, 35,
    [I_('Pain de mie', 4, 'tranche', C_FC), I_('Cheddar', 50, 'g', C_CO), I_('Philadelphia', 30, 'g', C_CO), I_('Oignon nouveau', 20, 'g', C_FL), I_('Beurre', 10, 'g', C_CO)]),
  F_('fv64', 'Grilled chicken sandwich (poulet, cheddar, maïs)', DD, 'rapide', 15, 640, 42, 55, 27,
    [I_('Pain de mie', 4, 'tranche', C_FC), I_('Blanc de poulet', 100, 'g', C_PR), I_('Cheddar', 40, 'g', C_CO), I_('Oignon nouveau', 20, 'g', C_FL), I_('Mais', 40, 'g', C_EP), I_('Beurre', 10, 'g', C_CO)]),
  F_('fv65', 'Soupe de patate douce et carotte', 'diner', 'normal', 35, 250, 4, 44, 6,
    [I_('Patate douce', 150, 'g', C_FL), I_('Carotte', 150, 'g', C_FL), I_('Oignon', 30, 'g', C_FL), I_('Huile olive', 5, 'ml', C_EP)]),

  // --- Collations (une part) ---
  F_('fv66', 'Cookie double chocolat (1)', 'collation', 'long', 30, 190, 3, 23, 10,
    [I_('Beurre', 8, 'g', C_CO), I_('Cassonade', 6, 'g', C_EP), I_('Sucre', 3, 'g', C_EP), I_('Oeufs', 0.06, 'pc', C_CO), I_('Farine', 12.5, 'g', C_FC), I_('Chocolat au lait', 5, 'g', C_EP), I_('Chocolat blanc', 5, 'g', C_EP)]),
  F_('fv67', 'Petit gâteau pistache (1 part)', 'collation', 'long', 45, 200, 4, 20, 10,
    [I_('Oeufs', 0.25, 'pc', C_CO), I_('Sucre', 10, 'g', C_EP), I_('Farine', 11, 'g', C_FC), I_('Beurre', 7.5, 'g', C_CO), I_('Pate de pistache', 5, 'g', C_EP), I_('Lait', 5, 'ml', C_CO)]),
  F_('fv68', 'Banana bread (1 tranche)', 'collation', 'long', 55, 200, 5, 25, 9,
    [I_('Banane', 0.2, 'pc', C_FL), I_('Oeufs', 0.2, 'pc', C_CO), I_('Beurre', 5, 'g', C_CO), I_('Farine d\'avoine', 18, 'g', C_FC), I_('Sucre', 4, 'g', C_EP), I_('Chocolat blanc', 4, 'g', C_EP), I_('Chocolat au lait', 4, 'g', C_EP)]),
  F_('fv69', 'Matcha latte', 'collation', 'rapide', 5, 115, 6, 17, 3,
    [I_('Matcha', 2, 'g', C_EP), I_('Lait', 150, 'ml', C_CO), I_('Sucre', 10, 'g', C_EP)])
];
RECIPES = RECIPES.concat(FAVORIS);

// ---------------------------------------------------------------------------
// Plats NOUVEAUX a tester (demande du user 01/12 : « des suggestions de nouveautes a tester »),
// dans l'esprit de ses favoris (riz et cuisines d'Asie, pates, bowls, street food). Valeurs ESTIMEES
// par portion. Apres degustation : 👍 -> rejoint les favoris, 👎 -> plus jamais propose.
// ---------------------------------------------------------------------------
function N_(id, nom, temps, minutes, kcal, p, g, l, ingredients) {
  var r = F_(id, nom, DD, temps, minutes, kcal, p, g, l, ingredients);
  r.fav = false;
  r.nouveau = true;
  return r;
}
var NOUVEAUTES = [
  N_('nv1', 'Bibimbap au bœuf', 'normal', 25, 640, 40, 75, 18,
    [I_('Riz', 80, 'g', C_FC), I_('Boeuf hache 5%', 120, 'g', C_PR), I_('Oeufs', 1, 'pc', C_CO), I_('Epinards frais', 60, 'g', C_FL), I_('Carotte', 50, 'g', C_FL), I_('Pousses de soja', 40, 'g', C_FL), I_('Sauce gochujang', 20, 'g', C_EP), I_('Huile de sesame', 5, 'ml', C_EP)]),
  N_('nv2', 'Poulet teriyaki, riz et brocolis', 'normal', 25, 585, 45, 80, 8,
    [I_('Riz', 80, 'g', C_FC), I_('Blanc de poulet', 150, 'g', C_PR), I_('Brocoli', 150, 'g', C_FL), I_('Sauce soja', 20, 'ml', C_EP), I_('Miel', 15, 'g', C_EP), I_('Graines de sesame', 5, 'g', C_EP)]),
  N_('nv3', 'Pad thaï aux crevettes', 'normal', 25, 760, 38, 100, 22,
    [I_('Nouilles de riz', 80, 'g', C_FC), I_('Crevettes', 120, 'g', C_PR), I_('Oeufs', 1, 'pc', C_CO), I_('Pousses de soja', 50, 'g', C_FL), I_('Cacahuetes', 15, 'g', C_EP), I_('Sauce poisson', 10, 'ml', C_EP), I_('Sucre brun', 10, 'g', C_EP), I_('Citron', 0.5, 'pc', C_FL), I_('Oignon nouveau', 20, 'g', C_FL), I_('Huile olive', 10, 'ml', C_EP)]),
  N_('nv4', 'Bò bún au bœuf', 'normal', 30, 620, 38, 75, 16,
    [I_('Nouilles de riz', 70, 'g', C_FC), I_('Rumsteak', 120, 'g', C_PR), I_('Salade', 40, 'g', C_FL), I_('Carotte', 50, 'g', C_FL), I_('Concombre', 60, 'g', C_FL), I_('Pousses de soja', 40, 'g', C_FL), I_('Cacahuetes', 15, 'g', C_EP), I_('Sauce poisson', 15, 'ml', C_EP), I_('Sucre', 8, 'g', C_EP), I_('Citron', 0.5, 'pc', C_FL), I_('Menthe fraiche', 5, 'g', C_FL)]),
  N_('nv5', 'Curry vert thaï au poulet et riz', 'normal', 30, 690, 42, 72, 24,
    [I_('Riz', 80, 'g', C_FC), I_('Blanc de poulet', 140, 'g', C_PR), I_('Lait de coco', 100, 'ml', C_EP), I_('Pate de curry', 20, 'g', C_EP), I_('Courgette', 100, 'g', C_FL), I_('Poivron', 60, 'g', C_FL), I_('Sauce poisson', 10, 'ml', C_EP)]),
  N_('nv6', 'Katsu curry japonais (poulet pané, riz)', 'long', 40, 880, 48, 110, 26,
    [I_('Riz', 80, 'g', C_FC), I_('Blanc de poulet', 140, 'g', C_PR), I_('Chapelure', 30, 'g', C_EP), I_('Oeufs', 0.5, 'pc', C_CO), I_('Farine', 15, 'g', C_FC), I_('Huile de friture', 20, 'ml', C_EP), I_('Roux de curry japonais', 25, 'g', C_EP), I_('Carotte', 60, 'g', C_FL), I_('Pomme de terre', 80, 'g', C_FL), I_('Oignon', 50, 'g', C_FL)]),
  N_('nv7', 'Donburi de saumon teriyaki', 'normal', 20, 700, 42, 75, 24,
    [I_('Riz a sushi', 80, 'g', C_FC), I_('Pave de saumon', 130, 'g', C_PR), I_('Sauce soja', 20, 'ml', C_EP), I_('Miel', 10, 'g', C_EP), I_('Edamame', 50, 'g', C_FL), I_('Graines de sesame', 5, 'g', C_EP)]),
  N_('nv8', 'Bulgogi de bœuf et riz', 'normal', 25, 640, 40, 80, 14,
    [I_('Riz', 80, 'g', C_FC), I_('Rumsteak', 140, 'g', C_PR), I_('Sauce soja', 25, 'ml', C_EP), I_('Sucre brun', 10, 'g', C_EP), I_('Huile de sesame', 5, 'ml', C_EP), I_('Ail', 1, 'gousse', C_FL), I_('Oignon', 60, 'g', C_FL), I_('Oignon nouveau', 15, 'g', C_FL), I_('Graines de sesame', 5, 'g', C_EP)]),
  N_('nv9', 'Udon sautés au poulet', 'rapide', 15, 560, 40, 70, 10,
    [I_('Nouilles udon', 200, 'g', C_FC), I_('Blanc de poulet', 120, 'g', C_PR), I_('Poivron', 60, 'g', C_FL), I_('Champignons', 60, 'g', C_FL), I_('Sauce soja', 20, 'ml', C_EP), I_('Sauce huitre', 10, 'ml', C_EP), I_('Huile de sesame', 5, 'ml', C_EP)]),
  N_('nv10', 'Riz cantonais aux crevettes', 'rapide', 20, 640, 38, 72, 20,
    [I_('Riz', 80, 'g', C_FC), I_('Crevettes', 100, 'g', C_PR), I_('Oeufs', 1, 'pc', C_CO), I_('Petits pois', 50, 'g', C_SU), I_('Jambon blanc', 40, 'g', C_PR), I_('Oignon nouveau', 15, 'g', C_FL), I_('Sauce soja', 10, 'ml', C_EP), I_('Huile olive', 10, 'ml', C_EP)]),
  N_('nv11', 'Porc au caramel vietnamien et riz', 'long', 45, 700, 35, 85, 22,
    [I_('Riz', 80, 'g', C_FC), I_('Echine de porc', 150, 'g', C_PR), I_('Sucre', 20, 'g', C_EP), I_('Sauce poisson', 15, 'ml', C_EP), I_('Oignon', 50, 'g', C_FL), I_('Ail', 1, 'gousse', C_FL)]),
  N_('nv12', 'Banh mi au poulet citronnelle', 'rapide', 20, 610, 40, 70, 18,
    [I_('Baguette', 120, 'g', C_FC), I_('Blanc de poulet', 120, 'g', C_PR), I_('Citronnelle', 1, 'tige', C_FL), I_('Carotte', 40, 'g', C_FL), I_('Concombre', 40, 'g', C_FL), I_('Coriandre fraiche', 5, 'g', C_FL), I_('Mayonnaise', 15, 'g', C_EP), I_('Sriracha', 5, 'g', C_EP)]),
  N_('nv13', 'Saumon au miso, riz et edamame', 'normal', 25, 640, 42, 65, 22,
    [I_('Riz', 70, 'g', C_FC), I_('Pave de saumon', 130, 'g', C_PR), I_('Pate miso', 15, 'g', C_EP), I_('Miel', 5, 'g', C_EP), I_('Edamame', 60, 'g', C_FL)]),
  N_('nv14', 'Ramen shoyu maison au poulet', 'normal', 30, 600, 48, 68, 12,
    [I_('Nouilles ramen', 90, 'g', C_FC), I_('Blanc de poulet', 120, 'g', C_PR), I_('Oeufs', 1, 'pc', C_CO), I_('Bouillon de volaille', 400, 'ml', C_EP), I_('Sauce soja', 20, 'ml', C_EP), I_('Oignon nouveau', 15, 'g', C_FL), I_('Champignons', 50, 'g', C_FL), I_('Epinards frais', 40, 'g', C_FL)]),
  N_('nv15', 'Orecchiette brocoli et saucisse', 'rapide', 20, 720, 34, 82, 26,
    [I_('Pates', 100, 'g', C_FC), I_('Chair a saucisse', 80, 'g', C_PR), I_('Brocoli', 150, 'g', C_FL), I_('Ail', 1, 'gousse', C_FL), I_('Parmesan', 15, 'g', C_CO), I_('Huile olive', 5, 'ml', C_EP)]),
  N_('nv16', 'Risotto citron et crevettes', 'normal', 30, 600, 35, 70, 16,
    [I_('Riz arborio', 80, 'g', C_FC), I_('Crevettes', 120, 'g', C_PR), I_('Parmesan', 15, 'g', C_CO), I_('Beurre', 10, 'g', C_CO), I_('Citron', 0.5, 'pc', C_FL), I_('Oignon', 40, 'g', C_FL), I_('Bouillon de volaille', 300, 'ml', C_EP)]),
  N_('nv17', 'Pâtes alla norma (aubergines, ricotta)', 'normal', 30, 670, 22, 90, 24,
    [I_('Pates', 100, 'g', C_FC), I_('Aubergine', 200, 'g', C_FL), I_('Tomates concassees', 150, 'g', C_EP), I_('Ricotta', 50, 'g', C_CO), I_('Huile olive', 15, 'ml', C_EP), I_('Basilic frais', 5, 'g', C_FL)]),
  N_('nv18', 'Gnocchis alla sorrentina', 'normal', 25, 625, 22, 90, 18,
    [I_('Gnocchis', 250, 'g', C_FC), I_('Sauce tomate', 120, 'g', C_EP), I_('Mozzarella', 60, 'g', C_CO), I_('Basilic frais', 5, 'g', C_FL), I_('Parmesan', 10, 'g', C_CO)]),
  N_('nv19', 'Penne arrabbiata au poulet', 'rapide', 20, 640, 48, 80, 14,
    [I_('Pates', 100, 'g', C_FC), I_('Blanc de poulet', 120, 'g', C_PR), I_('Tomates concassees', 150, 'g', C_EP), I_('Ail', 1, 'gousse', C_FL), I_('Huile olive', 10, 'ml', C_EP), I_('Parmesan', 10, 'g', C_CO)]),
  N_('nv20', 'Salade César au poulet', 'rapide', 15, 560, 50, 22, 30,
    [I_('Salade', 120, 'g', C_FL), I_('Blanc de poulet', 150, 'g', C_PR), I_('Parmesan', 20, 'g', C_CO), I_('Croutons', 25, 'g', C_EP), I_('Sauce Cesar', 30, 'g', C_EP)]),
  N_('nv21', 'Souvlaki de poulet, pita et tzatziki', 'normal', 30, 620, 52, 55, 20,
    [I_('Pain pita', 1, 'pc', C_FC), I_('Blanc de poulet', 150, 'g', C_PR), I_('Yaourt grec', 80, 'g', C_CO), I_('Concombre', 60, 'g', C_FL), I_('Tomate', 80, 'g', C_FL), I_('Oignon rouge', 20, 'g', C_FL), I_('Huile olive', 10, 'ml', C_EP), I_('Citron', 0.5, 'pc', C_FL)]),
  N_('nv22', 'Bowl mexicain (riz, poulet, haricots noirs, avocat)', 'normal', 25, 670, 45, 80, 18,
    [I_('Riz', 70, 'g', C_FC), I_('Blanc de poulet', 120, 'g', C_PR), I_('Haricots noirs', 80, 'g', C_EP), I_('Mais', 50, 'g', C_EP), I_('Avocat', 0.5, 'pc', C_FL), I_('Sauce salsa', 40, 'g', C_EP), I_('Citron', 0.5, 'pc', C_FL)]),
  N_('nv23', 'Quesadillas poulet-cheddar', 'rapide', 15, 660, 45, 58, 26,
    [I_('Tortilla ble', 2, 'pc', C_FC), I_('Blanc de poulet', 100, 'g', C_PR), I_('Cheddar', 40, 'g', C_CO), I_('Poivron', 50, 'g', C_FL), I_('Oignon rouge', 20, 'g', C_FL), I_('Sauce salsa', 30, 'g', C_EP)]),
  N_('nv24', 'Fajitas de bœuf', 'rapide', 20, 620, 42, 60, 20,
    [I_('Tortilla ble', 2, 'pc', C_FC), I_('Rumsteak', 130, 'g', C_PR), I_('Poivron', 100, 'g', C_FL), I_('Oignon', 60, 'g', C_FL), I_('Epices fajitas', 5, 'g', C_EP), I_('Yaourt grec', 40, 'g', C_CO), I_('Huile olive', 5, 'ml', C_EP)]),
  N_('nv25', 'Burger de poulet croustillant maison', 'normal', 30, 720, 48, 65, 26,
    [I_('Pain burger', 1, 'pc', C_FC), I_('Blanc de poulet', 130, 'g', C_PR), I_('Chapelure', 25, 'g', C_EP), I_('Oeufs', 0.5, 'pc', C_CO), I_('Salade', 20, 'g', C_FL), I_('Tomate', 40, 'g', C_FL), I_('Sauce burger', 20, 'g', C_EP), I_('Cheddar', 20, 'g', C_CO), I_('Huile de friture', 10, 'ml', C_EP)]),
  N_('nv26', 'Shakshuka et pain pita', 'normal', 25, 670, 32, 60, 32,
    [I_('Oeufs', 3, 'pc', C_CO), I_('Tomates concassees', 250, 'g', C_EP), I_('Poivron', 100, 'g', C_FL), I_('Oignon', 50, 'g', C_FL), I_('Feta', 30, 'g', C_CO), I_('Pain pita', 1, 'pc', C_FC), I_('Huile olive', 10, 'ml', C_EP)]),
  N_('nv27', 'Poulet tikka masala et riz basmati', 'long', 40, 720, 50, 80, 18,
    [I_('Riz', 80, 'g', C_FC), I_('Blanc de poulet', 150, 'g', C_PR), I_('Yaourt grec', 50, 'g', C_CO), I_('Pate tikka masala', 30, 'g', C_EP), I_('Tomates concassees', 100, 'g', C_EP), I_('Creme fraiche', 30, 'g', C_CO), I_('Oignon', 50, 'g', C_FL)]),
  N_('nv28', 'Saumon en croûte de sésame et nouilles soba', 'normal', 25, 650, 42, 62, 26,
    [I_('Nouilles soba', 80, 'g', C_FC), I_('Pave de saumon', 130, 'g', C_PR), I_('Graines de sesame', 10, 'g', C_EP), I_('Sauce soja', 15, 'ml', C_EP), I_('Brocoli', 100, 'g', C_FL)]),
  N_('nv29', 'Okonomiyaki (crêpe japonaise au chou)', 'normal', 30, 740, 28, 60, 40,
    [I_('Farine', 60, 'g', C_FC), I_('Oeufs', 2, 'pc', C_CO), I_('Chou blanc', 200, 'g', C_FL), I_('Poitrine de porc', 50, 'g', C_PR), I_('Mayonnaise', 15, 'g', C_EP), I_('Sauce okonomiyaki', 20, 'g', C_EP)]),
  N_('nv30', 'Pokébowl de thon mi-cuit', 'rapide', 20, 670, 45, 78, 20,
    [I_('Riz a sushi', 80, 'g', C_FC), I_('Thon frais', 130, 'g', C_PR), I_('Avocat', 0.5, 'pc', C_FL), I_('Edamame', 50, 'g', C_FL), I_('Concombre', 50, 'g', C_FL), I_('Sauce soja', 15, 'ml', C_EP), I_('Graines de sesame', 5, 'g', C_EP), I_('Mayonnaise', 10, 'g', C_EP)]),
  N_('nv31', 'Tartare de saumon avocat-mangue et riz', 'rapide', 20, 640, 35, 62, 27,
    [I_('Riz', 60, 'g', C_FC), I_('Saumon frais', 130, 'g', C_PR), I_('Avocat', 0.5, 'pc', C_FL), I_('Mangue surgelee', 80, 'g', C_FL), I_('Citron', 0.5, 'pc', C_FL), I_('Sauce soja', 10, 'ml', C_EP)]),
  N_('nv32', 'Crevettes ail et beurre, riz jasmin', 'rapide', 15, 570, 38, 70, 14,
    [I_('Riz', 80, 'g', C_FC), I_('Crevettes', 150, 'g', C_PR), I_('Beurre', 15, 'g', C_CO), I_('Ail', 2, 'gousse', C_FL), I_('Citron', 0.5, 'pc', C_FL), I_('Haricots verts', 100, 'g', C_FL)]),
  N_('nv33', 'Bœuf sauté aux brocolis et riz', 'rapide', 20, 600, 42, 75, 12,
    [I_('Riz', 80, 'g', C_FC), I_('Rumsteak', 130, 'g', C_PR), I_('Brocoli', 150, 'g', C_FL), I_('Sauce huitre', 20, 'ml', C_EP), I_('Sauce soja', 10, 'ml', C_EP), I_('Fecule de mais', 5, 'g', C_EP), I_('Ail', 1, 'gousse', C_FL)]),
  N_('nv34', 'Nouilles dan dan au bœuf', 'rapide', 20, 680, 40, 75, 22,
    [I_('Nouilles ramen', 90, 'g', C_FC), I_('Boeuf hache 5%', 100, 'g', C_PR), I_('Tahine', 20, 'g', C_EP), I_('Sauce soja', 15, 'ml', C_EP), I_('Epinards frais', 50, 'g', C_FL), I_('Oignon nouveau', 15, 'g', C_FL)]),
  // --- Hyper proteinees (03/12, demande user : ≥ 35 % des kcal en proteines, dans le style de ses favoris :
  // satay, sesame, coreen, cambodgien, poke, pesto, wraps, tenders...). Macros calculees depuis une table type Ciqual. ---
  N_('nvp1', 'Poulet satay protéiné (sauce skyr-cacahuète), riz et brocolis', 'normal', 25, 630, 62, 60, 14,
    [I_('Riz', 60, 'g', C_FC), I_('Blanc de poulet', 180, 'g', C_PR), I_('Brocoli', 150, 'g', C_FL), I_('Beurre de cacahuete', 12, 'g', C_EP), I_('Skyr', 60, 'g', C_CO), I_('Sauce soja', 15, 'ml', C_EP), I_('Citron', 0.5, 'pc', C_FL), I_('Huile olive', 5, 'ml', C_EP)]),
  N_('nvp2', 'Bœuf sauce sésame, haricots verts et riz', 'normal', 25, 545, 49, 56, 13,
    [I_('Riz', 55, 'g', C_FC), I_('Rumsteak', 180, 'g', C_PR), I_('Haricots verts', 150, 'g', C_FL), I_('Sauce soja', 15, 'ml', C_EP), I_('Graines de sesame', 5, 'g', C_EP), I_('Huile de sesame', 3, 'ml', C_EP), I_('Miel', 5, 'g', C_EP), I_('Ail', 1, 'gousse', C_FL)]),
  N_('nvp3', 'Poulet coréen gochujang (Air Fryer), riz et concombre', 'normal', 25, 535, 52, 67, 5,
    [I_('Riz', 60, 'g', C_FC), I_('Blanc de poulet', 190, 'g', C_PR), I_('Sauce gochujang', 20, 'g', C_EP), I_('Sauce soja', 10, 'ml', C_EP), I_('Miel', 8, 'g', C_EP), I_('Ail', 1, 'gousse', C_FL), I_('Concombre', 100, 'g', C_FL), I_('Graines de sesame', 3, 'g', C_EP)]),
  N_('nvp4', 'Loc lac léger (rumsteak, œuf, salade, tomates), riz', 'normal', 25, 580, 54, 48, 18,
    [I_('Riz', 50, 'g', C_FC), I_('Rumsteak', 180, 'g', C_PR), I_('Oeufs', 1, 'pc', C_CO), I_('Tomate', 100, 'g', C_FL), I_('Salade', 40, 'g', C_FL), I_('Oignon', 40, 'g', C_FL), I_('Sauce soja', 15, 'ml', C_EP), I_('Citron', 0.5, 'pc', C_FL), I_('Huile olive', 5, 'ml', C_EP)]),
  N_('nvp5', 'Poulet grillé à la citronnelle façon cambodgienne, riz et crudités', 'normal', 30, 530, 51, 60, 8,
    [I_('Riz', 60, 'g', C_FC), I_('Blanc de poulet', 190, 'g', C_PR), I_('Citronnelle', 1, 'tige', C_FL), I_('Ail', 1, 'gousse', C_FL), I_('Sauce poisson', 10, 'ml', C_EP), I_('Sucre', 5, 'g', C_EP), I_('Carotte', 50, 'g', C_FL), I_('Concombre', 80, 'g', C_FL), I_('Salade', 30, 'g', C_FL), I_('Huile olive', 5, 'ml', C_EP)]),
  N_('nvp6', 'Cabillaud laqué au miso, riz et edamame', 'normal', 25, 535, 52, 62, 8,
    [I_('Riz', 60, 'g', C_FC), I_('Dos de cabillaud', 200, 'g', C_PR), I_('Edamame', 80, 'g', C_FL), I_('Pate miso', 15, 'g', C_EP), I_('Miel', 5, 'g', C_EP), I_('Sauce soja', 5, 'ml', C_EP), I_('Oignon nouveau', 15, 'g', C_FL), I_('Graines de sesame', 3, 'g', C_EP)]),
  N_('nvp7', 'Pokébowl thon, edamame, sauce skyr-sriracha', 'rapide', 15, 570, 54, 62, 10,
    [I_('Riz a sushi', 60, 'g', C_FC), I_('Thon frais', 150, 'g', C_PR), I_('Edamame', 60, 'g', C_FL), I_('Concombre', 80, 'g', C_FL), I_('Carotte', 40, 'g', C_FL), I_('Avocat', 0.25, 'pc', C_FL), I_('Skyr', 40, 'g', C_CO), I_('Sriracha', 10, 'g', C_EP), I_('Sauce soja', 10, 'ml', C_EP)]),
  N_('nvp8', 'Onigiris au thon (skyr-sriracha) et edamame', 'rapide', 15, 575, 59, 69, 7,
    [I_('Riz a sushi', 70, 'g', C_FC), I_('Thon en boite', 140, 'g', C_PR), I_('Skyr', 40, 'g', C_CO), I_('Sriracha', 10, 'g', C_EP), I_('Feuilles nori', 2, 'pc', C_EP), I_('Edamame', 100, 'g', C_FL), I_('Sauce soja', 5, 'ml', C_EP)]),
  N_('nvp9', 'Pâtes au pesto et poulet grillé', 'rapide', 20, 595, 53, 54, 17,
    [I_('Pates', 70, 'g', C_FC), I_('Blanc de poulet', 170, 'g', C_PR), I_('Basilic frais', 5, 'g', C_FL), I_('Parmesan', 8, 'g', C_CO), I_('Pignons', 3, 'g', C_EP), I_('Huile olive', 10, 'ml', C_EP), I_('Ail', 1, 'gousse', C_FL), I_('Tomates cerises', 100, 'g', C_FL)]),
  N_('nvp10', 'Pâtes saumon fumé et crevettes, sauce skyr-citron', 'rapide', 20, 585, 58, 56, 13,
    [I_('Pates', 70, 'g', C_FC), I_('Saumon fume', 80, 'g', C_PR), I_('Crevettes', 80, 'g', C_PR), I_('Skyr', 100, 'g', C_CO), I_('Parmesan', 8, 'g', C_CO), I_('Citron', 0.5, 'pc', C_FL), I_('Epinards frais', 50, 'g', C_FL)]),
  N_('nvp11', 'Pâtes bolognaise au bœuf 5%', 'normal', 30, 580, 51, 56, 17,
    [I_('Pates', 60, 'g', C_FC), I_('Boeuf hache 5%', 180, 'g', C_PR), I_('Tomates concassees', 150, 'g', C_EP), I_('Oignon', 40, 'g', C_FL), I_('Carotte', 40, 'g', C_FL), I_('Ail', 1, 'gousse', C_FL), I_('Parmesan', 8, 'g', C_CO), I_('Huile olive', 5, 'ml', C_EP)]),
  N_('nvp12', 'Wraps de poulet épicé, sauce blanche au skyr', 'rapide', 20, 575, 61, 49, 14,
    [I_('Tortilla ble', 2, 'pc', C_FC), I_('Blanc de poulet', 170, 'g', C_PR), I_('Epices fajitas', 5, 'g', C_EP), I_('Skyr', 80, 'g', C_CO), I_('Ail', 1, 'gousse', C_FL), I_('Salade', 40, 'g', C_FL), I_('Tomate', 60, 'g', C_FL), I_('Cheddar', 15, 'g', C_CO)]),
  N_('nvp13', 'Burger de poulet grillé sauce skyr-sriracha, frites de patate douce', 'normal', 30, 635, 57, 66, 16,
    [I_('Pain burger', 1, 'pc', C_FC), I_('Blanc de poulet', 170, 'g', C_PR), I_('Cheddar', 15, 'g', C_CO), I_('Skyr', 40, 'g', C_CO), I_('Sriracha', 10, 'g', C_EP), I_('Salade', 20, 'g', C_FL), I_('Tomate', 50, 'g', C_FL), I_('Patate douce', 150, 'g', C_FL), I_('Huile olive', 5, 'ml', C_EP)]),
  N_('nvp14', 'Bowl mexicain protéiné (poulet, haricots noirs, maïs, skyr)', 'normal', 25, 640, 62, 69, 10,
    [I_('Riz', 40, 'g', C_FC), I_('Blanc de poulet', 170, 'g', C_PR), I_('Haricots noirs', 100, 'g', C_EP), I_('Mais', 50, 'g', C_EP), I_('Tomates cerises', 80, 'g', C_FL), I_('Salade', 30, 'g', C_FL), I_('Skyr', 60, 'g', C_CO), I_('Avocat', 0.25, 'pc', C_FL), I_('Epices fajitas', 5, 'g', C_EP), I_('Citron', 0.5, 'pc', C_FL)]),
  N_('nvp15', 'Salade poulet grillé, œufs, maïs, avocat (sauce skyr)', 'rapide', 15, 510, 61, 17, 20,
    [I_('Blanc de poulet', 160, 'g', C_PR), I_('Oeufs', 2, 'pc', C_CO), I_('Salade', 80, 'g', C_FL), I_('Mais', 50, 'g', C_EP), I_('Tomates cerises', 100, 'g', C_FL), I_('Avocat', 0.25, 'pc', C_FL), I_('Skyr', 50, 'g', C_CO), I_('Citron', 0.5, 'pc', C_FL)]),
  N_('nvp16', 'Salade de lentilles, thon et feta', 'rapide', 15, 505, 52, 39, 14,
    [I_('Lentilles vertes', 50, 'g', C_EP), I_('Thon en boite', 130, 'g', C_PR), I_('Feta', 30, 'g', C_CO), I_('Tomates cerises', 100, 'g', C_FL), I_('Oignon rouge', 30, 'g', C_FL), I_('Mais', 40, 'g', C_EP), I_('Huile olive', 5, 'ml', C_EP), I_('Citron', 0.5, 'pc', C_FL)]),
  N_('nvp17', 'Riz sauté kimchi, poulet et œuf', 'rapide', 20, 540, 51, 52, 13,
    [I_('Riz', 60, 'g', C_FC), I_('Blanc de poulet', 160, 'g', C_PR), I_('Kimchi', 80, 'g', C_EP), I_('Oeufs', 1, 'pc', C_CO), I_('Sauce soja', 10, 'ml', C_EP), I_('Oignon nouveau', 15, 'g', C_FL), I_('Huile de sesame', 5, 'ml', C_EP)]),
  N_('nvp18', 'Tenders de poulet panés au four (Air Fryer), sauce skyr-ail, patate douce', 'normal', 30, 625, 67, 55, 15,
    [I_('Blanc de poulet', 200, 'g', C_PR), I_('Chapelure', 30, 'g', C_EP), I_('Oeufs', 1, 'pc', C_CO), I_('Skyr', 60, 'g', C_CO), I_('Ail', 1, 'gousse', C_FL), I_('Patate douce', 150, 'g', C_FL), I_('Huile olive', 5, 'ml', C_EP)]),
  N_('nvp19', 'Nouilles de riz crevettes-poulet à la citronnelle', 'normal', 25, 515, 52, 55, 8,
    [I_('Nouilles de riz', 50, 'g', C_FC), I_('Crevettes', 100, 'g', C_PR), I_('Blanc de poulet', 100, 'g', C_PR), I_('Citronnelle', 1, 'tige', C_FL), I_('Carotte', 50, 'g', C_FL), I_('Concombre', 60, 'g', C_FL), I_('Salade', 30, 'g', C_FL), I_('Sauce poisson', 15, 'ml', C_EP), I_('Sucre', 5, 'g', C_EP), I_('Citron', 0.5, 'pc', C_FL), I_('Cacahuetes', 10, 'g', C_EP)]),
  N_('nvp20', 'Nouilles sautées au bœuf, brocolis et sauce huître', 'normal', 25, 530, 48, 52, 13,
    [I_('Nouilles de riz', 50, 'g', C_FC), I_('Rumsteak', 180, 'g', C_PR), I_('Brocoli', 150, 'g', C_FL), I_('Sauce huitre', 20, 'ml', C_EP), I_('Sauce soja', 10, 'ml', C_EP), I_('Ail', 1, 'gousse', C_FL), I_('Huile olive', 5, 'ml', C_EP)]),
  N_('nvp21', 'Ramen protéiné au poulet et œuf', 'normal', 30, 540, 57, 49, 11,
    [I_('Nouilles ramen', 60, 'g', C_FC), I_('Blanc de poulet', 150, 'g', C_PR), I_('Oeufs', 1, 'pc', C_CO), I_('Bouillon de volaille', 400, 'ml', C_EP), I_('Pate miso', 10, 'g', C_EP), I_('Sauce soja', 15, 'ml', C_EP), I_('Champignons', 60, 'g', C_FL), I_('Epinards frais', 50, 'g', C_FL), I_('Oignon nouveau', 15, 'g', C_FL)])
];
RECIPES = RECIPES.concat(NOUVEAUTES);

var MEAL_SLOTS = [
  {key:'petit-dej', type:'petit-dej', part:0.25},
  {key:'dejeuner', type:'dejeuner', part:0.35},
  {key:'diner', type:'diner', part:0.30},
  {key:'collation', type:'collation', part:0.10}
];

// Repas planifies (choix du user, 01/12 : « on est pas trop collation ni petit dejeuner ») :
// dejeuner et diner toujours ; petit-dej et collation seulement si coches dans le profil. Les
// calories du jour se repartissent sur les repas planifies (sans les deux autres : 54 % / 46 %).
var REPAS_OPTION = ['petit-dej', 'collation'];
function slotsActifs_(profile) {
  var r = (profile && profile.repas) || [];
  return MEAL_SLOTS.filter(function (s) { return REPAS_OPTION.indexOf(s.key) < 0 || r.indexOf(s.key) >= 0; });
}
function estActif_(profile, slotKey) {
  return slotsActifs_(profile).some(function (s) { return s.key === slotKey; });
}

var TEMPS_ORDER = {rapide:0, normal:1, long:2};
var JOURS = ['lundi','mardi','mercredi','jeudi','vendredi','samedi','dimanche'];
var TZ = 'Europe/Luxembourg';
var APP_URL = 'https://antoinew209.github.io/coach-nutrition/';

// ---------------------------------------------------------------------------
// Restrictions alimentaires : les allergenes et regimes sont deduits des ingredients
// (pas besoin de taguer chaque recette). Une nouvelle recette avec un ingredient absent
// de cette table n'a aucun tag : l'ajouter ici si elle contient un allergene.
// ---------------------------------------------------------------------------
var ALLERGENES = ['gluten', 'lait', 'oeufs', 'arachides', 'fruits-coque', 'poisson', 'crustaces', 'soja', 'sesame'];
var INGREDIENT_TAGS = {
  'Flocons avoine': ['gluten'], 'Pain complet': ['gluten'], 'Farine': ['gluten'], 'Granola': ['gluten', 'fruits-coque', 'miel'],
  'Tortilla ble': ['gluten'], 'Pates completes': ['gluten'], 'Sauce soja': ['gluten', 'soja'],
  'Lait': ['lait'], 'Beurre': ['lait'], 'Yaourt grec': ['lait'], 'Parmesan': ['lait'], 'Fromage blanc': ['lait'],
  'Emmental rape': ['lait'], 'Whey proteine': ['lait'],
  'Oeufs': ['oeufs'], 'Mayonnaise legere': ['oeufs'],
  'Beurre de cacahuete': ['arachides'], 'Noix': ['fruits-coque'],
  'Thon en boite': ['poisson'], 'Saumon fume': ['poisson'], 'Filet de poisson blanc': ['poisson'],
  'Crevettes': ['crustaces'],
  'Tofu ferme': ['soja'], 'Edamame': ['soja'],
  'Tahine': ['sesame'], 'Houmous': ['sesame'],
  'Blanc de poulet': ['viande'], 'Cuisse de poulet': ['viande'], 'Escalope de dinde': ['viande'],
  'Boeuf hache 5%': ['viande'], 'Steak de boeuf': ['viande'],
  'Miel': ['miel'],
  // --- ingredients des plats favoris (30/11) ; produits du commerce : tags prudents (composition inconnue) ---
  'Chapelure': ['gluten'], 'Sauce gochujang': ['gluten', 'soja'], 'Wasa': ['gluten'], 'Pates': ['gluten'], 'Linguine': ['gluten'],
  'Nuggets de poulet': ['gluten', 'viande'], 'Pain burger': ['gluten'], 'Gnocchis': ['gluten'], 'Pates a lasagne': ['gluten'],
  'Bechamel': ['gluten', 'lait'], 'Bechamel vegetale': ['gluten', 'soja'], 'Pain de mie': ['gluten'], 'Boulgour': ['gluten'],
  'Baguette': ['gluten'], 'Ramen instantane': ['gluten', 'soja'], 'Pate a pizza': ['gluten'], 'Pain hot dog': ['gluten'],
  'Poisson pane': ['gluten', 'poisson'], 'Falafels': ['gluten'], 'Sauce huitre': ['gluten', 'soja'], 'Oignons frits': ['gluten'],
  'Farine d\'avoine': ['gluten'], 'Sauce sesame': ['gluten', 'soja', 'sesame'],
  'Creme fraiche': ['lait'], 'Burrata': ['lait'], 'Philadelphia': ['lait'], 'Cheddar': ['lait'], 'Feta': ['lait'], 'Chevre': ['lait'],
  'Pecorino': ['lait'], 'Mozzarella': ['lait'], 'Sauce truffe': ['lait'], 'Chocolat au lait': ['lait'], 'Chocolat blanc': ['lait'],
  'Sauce blanche': ['lait', 'oeufs'], 'Mayonnaise': ['oeufs'], 'Sauce tartare': ['oeufs'], 'Sauce burger': ['oeufs'],
  'Filet americain': ['viande', 'oeufs'],
  'Sauce satay': ['arachides', 'soja'],
  'Pignons': ['fruits-coque'], 'Pistaches': ['fruits-coque'], 'Noix de cajou': ['fruits-coque'], 'Pate de pistache': ['fruits-coque'],
  'Pave de saumon': ['poisson'], 'Saumon frais': ['poisson'], 'Sauce poisson': ['poisson'], 'Tobiko': ['poisson'],
  'Salade Rio Mare Lentils': ['poisson'],
  'Graines de sesame': ['sesame'], 'Huile de sesame': ['sesame'],
  'Rumsteak': ['viande'], 'Jambon iberique': ['viande'], 'Chicken wings': ['viande'], 'Jambon blanc': ['viande'],
  'Saucisses a la citronnelle': ['viande'], 'Saucisses de Strasbourg': ['viande'], 'Guanciale': ['viande'],
  'Hauts de cuisse de poulet': ['viande'],
  'Salade Delhaize American Style': ['viande', 'oeufs', 'lait', 'gluten'], 'Salade Delhaize Kip Curry': ['viande', 'oeufs', 'lait', 'gluten'],
  // --- ingredients des plats nouveaux (01/12) ---
  'Cacahuetes': ['arachides'], 'Roux de curry japonais': ['gluten'], 'Nouilles udon': ['gluten'], 'Nouilles ramen': ['gluten'],
  'Nouilles soba': ['gluten'], 'Pate miso': ['soja'], 'Bouillon de volaille': ['viande'], 'Chair a saucisse': ['viande'],
  'Echine de porc': ['viande'], 'Poitrine de porc': ['viande'], 'Ricotta': ['lait'], 'Croutons': ['gluten'],
  'Sauce Cesar': ['lait', 'oeufs', 'poisson'], 'Pain pita': ['gluten'], 'Sauce okonomiyaki': ['gluten', 'soja'],
  'Thon frais': ['poisson'], 'Pate tikka masala': ['lait'],
  // --- plats hyper proteines (03/12) ; kimchi : souvent a la sauce poisson / crevettes ---
  'Skyr': ['lait'], 'Dos de cabillaud': ['poisson'], 'Kimchi': ['poisson', 'crustaces']
};
var REGIME_EXCLUT = {
  omnivore: [],
  vegetarien: ['viande', 'poisson', 'crustaces'],
  vegan: ['viande', 'poisson', 'crustaces', 'oeufs', 'lait', 'miel']
};

function norm_(s) {
  return String(s || '').toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae')
    .normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
}

function recipeTags(r) {
  var tags = {};
  (r.ingredients || []).forEach(function (ing) {
    (INGREDIENT_TAGS[ing.nom] || []).forEach(function (t) { tags[t] = true; });
  });
  return tags;
}

function recipeAllowed(r, restr) {
  if (!r) return false;
  if (!restr) return true;
  var tags = recipeTags(r);
  var interdits = (REGIME_EXCLUT[restr.regime] || []).concat(restr.allergenes || []);
  for (var i = 0; i < interdits.length; i++) if (tags[interdits[i]]) return false;
  var noms = [norm_(r.nom)].concat((r.ingredients || []).map(function (ing) { return norm_(ing.nom); }));
  var exclus = (restr.exclus || []).map(norm_).filter(Boolean);
  for (var j = 0; j < exclus.length; j++) {
    for (var k = 0; k < noms.length; k++) if (noms[k].indexOf(exclus[j]) >= 0) return false;
  }
  return true;
}

function normalizeRestrictions(r) {
  r = r || {};
  var exclus = Array.isArray(r.exclus) ? r.exclus : String(r.exclus || '').split(',');
  return {
    regime: REGIME_EXCLUT[r.regime] ? r.regime : 'omnivore',
    allergenes: (Array.isArray(r.allergenes) ? r.allergenes : []).filter(function (a) { return ALLERGENES.indexOf(a) >= 0; }),
    exclus: exclus.map(function (s) { return String(s).trim().slice(0, 40); }).filter(Boolean).slice(0, 30)
  };
}

// ---------------------------------------------------------------------------
// Entry points
// ---------------------------------------------------------------------------
function doPost(e) {
  var body = {};
  try { body = JSON.parse(e.postData.contents); } catch (err) {}
  return handle(body);
}

function doGet(e) {
  // Le service worker du telephone demande le texte de la derniere notification (push sans contenu).
  if (e.parameter.push != null) return json_(pushMessage_(String(e.parameter.push)));
  var body = {fn: e.parameter.fn, key: e.parameter.key, args: []};
  return handle(body);
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// Foyer (01/12) : la fiancee du user a son propre lien (cle API_KEY_2). Planning, recettes, avis,
// restrictions et liste de courses sont communs ; son journal (extras2, etat2), son profil
// (partage.profil2) et ses portions sont a elle, et elle ne voit pas le poids ni le journal du user.
var QUI_ = 'moi';
var SANS_VERROU_ = ['estimerPlat', 'recettesFrigo'];
var RESERVE_PROPRIETAIRE = ['saveSportHabits', 'setSport', 'checkin', 'savePush', 'setNotifs', 'syncCalendar', 'inviter', 'revoquer'];
function estP2_() { return QUI_ === 'p2'; }
function cleJ_(nom) { return estP2_() ? nom + '2' : nom; } // extras / etat du journal de la personne connectee

function handle(body) {
  var out;
  var lock = null;
  try {
    var sp = PropertiesService.getScriptProperties();
    var apiKey = sp.getProperty('API_KEY'), apiKey2 = sp.getProperty('API_KEY_2');
    QUI_ = (apiKey && body.key === apiKey) ? 'moi' : (apiKey2 && body.key === apiKey2) ? 'p2' : '';
    if (!QUI_) {
      out = {error: 'cle invalide'};
    } else {
      var fn = body.fn;
      // args en tableau ; un objet seul est accepte comme unique argument (plus simple a construire
      // dans un Raccourci iOS : args = dictionnaire {poids, date}, vu le 01/12)
      var args = Array.isArray(body.args) ? body.args : body.args && typeof body.args === 'object' ? [body.args] : [];
      if (typeof FUNCTIONS[fn] !== 'function') {
        out = {error: 'fonction inconnue: ' + fn};
      } else if (estP2_() && RESERVE_PROPRIETAIRE.indexOf(fn) >= 0) {
        out = {error: 'reserve au proprietaire de l\'app'};
      } else {
        // un seul acces a db.json a la fois (app, raccourci iOS, rappels du soir) ; l'estimation IA ne
        // touche pas db.json : sans verrou, ses 10-60 s d'attente ne bloquent plus le reste de l'app (04/12)
        if (SANS_VERROU_.indexOf(fn) < 0) {
          lock = LockService.getScriptLock();
          lock.waitLock(20000);
        }
        out = {result: FUNCTIONS[fn].apply(null, args)};
      }
    }
  } catch (err) {
    out = {error: String(err)};
  } finally {
    if (lock) { try { lock.releaseLock(); } catch (e2) {} }
    QUI_ = 'moi';
  }
  return json_(out);
}

// Semaine suivante (04/12, demande user « meme presentation pour chaque jour, meme au-dela de 4 jours ») :
// ses jours se modifient comme ceux de la semaine en cours. suivante(weekStart, fn, args) execute fn
// avec db.week = la semaine preparee (loadDb echange, saveDb remet en place avant d'ecrire). Si entre-temps
// weekStart est devenue la semaine en cours (envoi differe hors ligne), fn s'applique normalement.
var SUR_SUIVANTE_OK_ = ['regenerateMeal', 'setMeal', 'setPersonnes', 'addExtra', 'removeExtra'];
var SUR_SUIVANTE_ = '';

var FUNCTIONS = {
  data: function () { return getSnapshot(); },
  suivante: function (weekStart, fn, args) {
    if (SUR_SUIVANTE_OK_.indexOf(fn) < 0) throw new Error('action inconnue sur la semaine suivante');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(weekStart))) throw new Error('semaine invalide');
    SUR_SUIVANTE_ = String(weekStart);
    try { return FUNCTIONS[fn].apply(null, Array.isArray(args) ? args : []); } finally { SUR_SUIVANTE_ = ''; }
  },
  saveProfile: function (profile) {
    var db = loadDb();
    if (estP2_()) {
      var st = (profile && profile.stats) || {}, ancien = (db.partage && db.partage.profil2) || {};
      var pa = db.partage || {};
      db.partage = normalizePartage({habitudes: pa.habitudes, profil2: {prenom: ancien.prenom, objectif: profile && profile.objectif,
        sexe: st.sexe, age: st.age, poids: st.poids, taille: st.taille, activite: st.activite}});
      ensureWeek(db, false);
      oublieSuivante_(db);
      rebuildList_(db); // sa portion change avec ses besoins
      saveDb(db);
      return getSnapshot(db);
    }
    db.profile = normalizeProfile(profile);
    ensureWeek(db, false);
    oublieSuivante_(db);
    ajusteRepas_(db);
    rebuildList_(db); // la portion de la 2e personne est relative a vos calories
    saveDb(db);
    return getSnapshot(db);
  },
  // Repas partages : profil de la 2e personne + grille habituelle. La grille s'applique aux semaines
  // suivantes et, dans la semaine en cours, aux jours a venir (aujourd'hui compris).
  savePartage: function (p) {
    var db = loadDb();
    db.partage = normalizePartage(p);
    ensureWeek(db, false);
    oublieSuivante_(db);
    var idx = todayIndex_(), def = defaultPersonnes(db);
    JOURS.forEach(function (j, i) { if (i >= idx) db.week.personnes[j] = def[j]; });
    rebuildList_(db);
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
    if (JOURS.indexOf(jour) < 0 || !estActif_(db.profile, slotKey)) throw new Error('repas inconnu');
    var day = db.week.plan[jour];
    oublieStatut_(db, jour, slotKey);
    var usedIds = collectUsedIds(db.week.plan, jour, slotKey);
    day[slotKey] = pickRecipe(slotKey, db.week.schedule[jour], targetKcalFor(db.profile, slotKey), usedIds, day[slotKey] && day[slotKey].id, ctx_(db));
    rebuildList_(db);
    saveDb(db);
    return getSnapshot(db);
  },
  // Choix d'un plat precis pour un repas (onglet Recettes, ou detail d'un repas). La portion est
  // ajustee au budget comme pour un tirage ; les restrictions ne bloquent pas un choix explicite.
  setMeal: function (jour, slotKey, recipeId) {
    var db = loadDb();
    ensureWeek(db, false);
    if (JOURS.indexOf(jour) < 0 || !estActif_(db.profile, slotKey)) throw new Error('repas inconnu');
    var slot = MEAL_SLOTS.filter(function (s) { return s.key === slotKey; })[0];
    var r = RECIPES.filter(function (x) { return x.id === recipeId; })[0];
    if (!r) throw new Error('recette inconnue');
    if (recipesFor(slot.type).indexOf(r) < 0) throw new Error('cette recette ne se sert pas a ce repas');
    oublieStatut_(db, jour, slotKey);
    db.week.plan[jour][slotKey] = PLAT_SLOTS.indexOf(slotKey) >= 0
      ? avecPortion_(r, portionPour_(r, targetKcalFor(db.profile, slotKey))) : r;
    rebuildList_(db);
    saveDb(db);
    return getSnapshot(db);
  },
  // Courses tous les ~3 jours (01/12) : « Courses faites » couvre les repas jusqu'au jour donne ;
  // la liste suivante repart du lendemain, cases decochees. prochaine = true : jusqu'a ce jour de la
  // semaine suivante (courses du samedi qui couvrent lundi). '' annule.
  coursesFaites: function (jusqua, prochaine) {
    var db = loadDb();
    ensureWeek(db, false);
    if (jusqua && JOURS.indexOf(jusqua) < 0) throw new Error('jour inconnu');
    var at = new Date().toISOString();
    if (jusqua) {
      if (prochaine && !db.nextWeek) throw new Error('la semaine suivante n\'est pas encore prevue');
      db.week.courses = {jusqua: prochaine ? 'dimanche' : jusqua, at: at, avant: db.week.shoppingList.checked || {}};
      db.week.shoppingList.checked = {};
      if (prochaine) {
        db.nextWeek.courses = {jusqua: jusqua, at: at};
        if (db.nextWeek.shoppingList) db.nextWeek.shoppingList.checked = {};
      }
    } else {
      if (db.week.courses && db.week.courses.avant) db.week.shoppingList.checked = db.week.courses.avant;
      delete db.week.courses;
      if (db.nextWeek) delete db.nextWeek.courses;
    }
    saveDb(db);
    return getSnapshot(db);
  },
  // Pas a la maison tel jour : slots = repas concernes ([] = finalement a la maison).
  setAbsence: function (iso, slots) {
    var db = loadDb();
    ensureWeek(db, false);
    iso = String(iso || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) throw new Error('date invalide');
    var auj = todayIso_();
    if (iso < auj || iso > addDaysIso_(auj, 180)) throw new Error('date hors limites');
    var keys = MEAL_SLOTS.map(function (x) { return x.key; });
    slots = (Array.isArray(slots) ? slots : []).filter(function (k, i, a) { return keys.indexOf(k) >= 0 && a.indexOf(k) === i; });
    if (!db.absences) db.absences = {};
    if (slots.length) db.absences[iso] = slots; else delete db.absences[iso];
    // menage : les absences des semaines passees ne servent plus
    Object.keys(db.absences).forEach(function (d) { if (d < db.week.weekStart) delete db.absences[d]; });
    rebuildList_(db);
    rebuildSuivante_(db);
    saveDb(db);
    return getSnapshot(db);
  },
  // Estimation des kcal d'un plat decrit ou photographie (Claude Haiku 5.5, choix du user 01/12).
  // Rien n'est enregistre ici : l'app montre l'estimation, le user corrige puis l'ajoute au journal.
  estimerPlat: function (texte, imageB64, mediaType) {
    return estimerPlat_(texte, imageB64, mediaType);
  },
  // Frigo et placard (18/12, demande user « liquider les denrees deja achetees ») : photos et/ou liste
  // -> ingredients reconnus + 3 recettes qui les utilisent. Rien n'est enregistre ici.
  recettesFrigo: function (photos, texte, personnes, deja) {
    return recettesFrigo_(photos, texte, personnes, deja);
  },
  // Lien personnel de la 2e personne du foyer (cree une fois, reutilise ensuite) ; revoquer le coupe.
  inviter: function () {
    var sp = PropertiesService.getScriptProperties(), k = sp.getProperty('API_KEY_2');
    if (!k) { k = Utilities.getUuid().replace(/-/g, ''); sp.setProperty('API_KEY_2', k); }
    return getSnapshot();
  },
  revoquer: function () {
    PropertiesService.getScriptProperties().deleteProperty('API_KEY_2');
    return getSnapshot();
  },
  // Avis sur un plat goute : 'aime' (rejoint les favoris), 'pas' (plus jamais propose ; s'il est
  // encore prevu aujourd'hui ou plus tard dans la semaine, il est remplace), '' (efface l'avis).
  noteRecette: function (recipeId, avis) {
    var db = loadDb();
    ensureWeek(db, false);
    if (!RECIPES.some(function (r) { return r.id === recipeId; })) throw new Error('recette inconnue');
    if (['aime', 'pas', ''].indexOf(avis) < 0) throw new Error('avis inconnu');
    if (!db.gouts) db.gouts = {};
    if (avis) db.gouts[recipeId] = avis; else delete db.gouts[recipeId];
    if (avis === 'pas') {
      oublieSuivante_(db);
      var idx = todayIndex_(), change = false;
      JOURS.forEach(function (j, i) {
        if (i < idx) return;
        slotsActifs_(db.profile).forEach(function (s) {
          var m = db.week.plan[j][s.key];
          if (m && m.id === recipeId) { regenSlot_(db, j, s.key); change = true; }
        });
      });
      if (change) rebuildList_(db);
    }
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
    if (!db.week.personnes) db.week.personnes = defaultPersonnes(db);
    if (!db.week.personnes[jour]) db.week.personnes[jour] = {};
    db.week.personnes[jour][slotKey] = n;
    rebuildList_(db);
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
  // Restrictions (regime, allergenes, ingredients a eviter) : remplace seulement les repas
  // de la semaine qui ne les respectent plus, sans toucher aux autres.
  saveRestrictions: function (r) {
    var db = loadDb();
    db.restrictions = normalizeRestrictions(r);
    ensureWeek(db, false);
    repairPlan_(db);
    oublieSuivante_(db);
    saveDb(db);
    return getSnapshot(db);
  },
  // Agenda Google : auto = true -> lit l'agenda maintenant (jours restants de la semaine) et a chaque
  // nouvelle semaine ; auto = false -> revient a l'emploi du temps saisi a la main (semaines suivantes).
  syncCalendar: function (auto) {
    var db = loadDb();
    if (auto === true || auto === false) db.calendar.auto = auto;
    ensureWeek(db, false);
    if (auto !== false) applyCalendar_(db, todayIndex_());
    saveDb(db);
    return getSnapshot(db);
  },
  savePush: function (sid, sub, quiet) {
    var db = loadDb();
    if (!/^[\w-]{10,40}$/.test(String(sid)) || !sub || !PUSH_HOSTS.test(String(sub.endpoint || ''))) throw new Error('abonnement invalide');
    db.push.subs = db.push.subs.filter(function (x) { return x.sid !== sid && x.endpoint !== sub.endpoint; });
    db.push.subs.push({sid: sid, endpoint: sub.endpoint, at: new Date().toISOString()});
    if (!quiet) pushAll_(db, {title: 'Coach Nutrition', body: 'Notifications activées ✓'}, sid);
    saveDb(db);
    return getSnapshot(db);
  },
  // Seances habituelles : s'appliquent aux semaines suivantes et, dans la semaine en cours, aux jours
  // a venir (aujourd'hui compris) sans reponse ; un jour deja confirme ou annule ne bouge pas.
  saveSportHabits: function (habits) {
    var db = loadDb();
    db.sportHabits = normalizeSportHabits(habits);
    ensureWeek(db, false);
    var idx = todayIndex_();
    JOURS.forEach(function (j, i) {
      var e = db.week.sport[j];
      if (i < idx || (e && e.statut !== 'prevu')) return;
      var h = db.sportHabits[j];
      if (h) db.week.sport[j] = {type: h.type, dureeMin: h.dureeMin, statut: 'prevu', source: 'habitude'};
      else delete db.week.sport[j];
    });
    rebuildList_(db);
    saveDb(db);
    return getSnapshot(db);
  },
  // Journal : repas du planning « mange » (kcal figees a la portion du moment) ou « pas mange »
  // (son budget revient aux repas restants du jour, ses ingredients sortent de la liste) ; '' annule.
  setMealStatus: function (jour, slotKey, statut) {
    var db = loadDb();
    ensureWeek(db, false);
    if (JOURS.indexOf(jour) < 0 || !estActif_(db.profile, slotKey)) throw new Error('repas inconnu');
    if (['mange', 'saute', ''].indexOf(statut) < 0) throw new Error('statut inconnu');
    var m = db.week.plan[jour][slotKey], cle = cleJ_('etat');
    if (!db.week[cle]) db.week[cle] = {};
    var et = db.week[cle][jour] = db.week[cle][jour] || {};
    delete et[slotKey];
    if (statut === 'mange') {
      if (!m) throw new Error('aucun plat prevu');
      // la 2e personne mange sa part du plat (ses besoins / ceux du user), sans facteur sport
      var f = estP2_() ? ratio2_(db) : facteurRepas_(sportFacteurs_(db), db.week.etat, jour, slotKey, m);
      et[slotKey] = {statut: 'mange', kcal: Math.round(m.kcal * (m.portion || 1) * f), nom: m.nom,
        prot: Math.round((m.proteines || 0) * (m.portion || 1) * f)};
    } else if (statut === 'saute') {
      et[slotKey] = {statut: 'saute', kcal: 0};
    }
    if (!Object.keys(et).length) delete db.week[cle][jour];
    rebuildList_(db);
    saveDb(db);
    return getSnapshot(db);
  },
  // Petit-dej, collation ou autre pris hors planning : les portions du jour baissent d'autant.
  // L'identifiant vient de l'app (ajout hors ligne puis suppression possible avant l'envoi).
  addExtra: function (jour, id, type, kcal, label, qte, prot) {
    var db = loadDb();
    ensureWeek(db, false);
    if (JOURS.indexOf(jour) < 0) throw new Error('jour inconnu');
    var x = normalizeExtra_(id, type, kcal, label, qte, prot);
    var cle = cleJ_('extras');
    if (!db.week[cle]) db.week[cle] = {};
    var liste = (db.week[cle][jour] || []).filter(function (y) { return y.id !== x.id; });
    liste.push(x);
    db.week[cle][jour] = liste;
    rebuildList_(db);
    saveDb(db);
    return getSnapshot(db);
  },
  removeExtra: function (jour, id) {
    var db = loadDb();
    ensureWeek(db, false);
    var ex = db.week[cleJ_('extras')] || {};
    if (ex[jour]) {
      ex[jour] = ex[jour].filter(function (y) { return y.id !== String(id); });
      if (!ex[jour].length) delete ex[jour];
    }
    rebuildList_(db);
    saveDb(db);
    return getSnapshot(db);
  },
  // Reponse du matin (ou ajout d'une seance imprevue) : action 'confirme' | 'annule' | 'ajoute'.
  setSport: function (jour, action, type, dureeMin) {
    var db = loadDb();
    ensureWeek(db, false);
    if (JOURS.indexOf(jour) < 0) throw new Error('jour inconnu');
    var e = db.week.sport[jour];
    if (action === 'ajoute') {
      var n = normalizeSportEntry_({type: type, dureeMin: dureeMin});
      if (!n) throw new Error('type de seance inconnu');
      db.week.sport[jour] = {type: n.type, dureeMin: n.dureeMin, statut: 'confirme', source: 'ajout'};
    } else if (action === 'confirme' || action === 'annule') {
      if (!e) throw new Error('aucune seance ce jour-la');
      e.statut = action;
    } else {
      throw new Error('action inconnue');
    }
    rebuildList_(db);
    saveDb(db);
    return getSnapshot(db);
  },
  setNotifs: function (prefs) {
    var db = loadDb();
    db.notifs = normalizeNotifs(prefs);
    saveDb(db);
    return getSnapshot(db);
  },
  // Point d'entree pour les sources externes (ex: raccourci iOS lisant Apple Sante) :
  // poids -> met a jour le profil + recalcule calories/macros si les stats sont connues ;
  // seance / seances -> historique d'activite (purement informatif). Une meme seance renvoyee
  // plusieurs fois (raccourci lance a chaque ouverture) remplace la precedente au lieu de se dupliquer.
  checkin: function (payload) {
    payload = payload || {};
    var db = loadDb();
    if (!db.poidsHistory) db.poidsHistory = [];
    if (!db.activityLog) db.activityLog = [];
    // date AAAA-MM-JJ ou ISO 8601 complete (« Date de debut » de l'echantillon Sante) ; sinon aujourd'hui
    var date = jourIso_(payload.date) || todayIso_();

    // Le planning de la semaine n'est PAS regenere ici : avec une pesee automatique chaque matin, il
    // changerait tous les jours (et la liste de courses deja faite avec). Les nouvelles calories
    // s'appliquent a la semaine suivante, ou tout de suite via « Regenerer toute la semaine ».
    var brut = String(payload.poids == null ? '' : payload.poids);
    // Raccourci sans boucle (11/12) : sans limite, la variable « Echantillons de sante » arrive en
    // lignes (une valeur par ligne, la plus recente d'abord) et sa « Date de debut » aussi : on les
    // apparie ligne a ligne, comme une liste « pesees ».
    var lignesP = brut.split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean);
    var lignesD = String(payload.date == null ? '' : payload.date).split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean);
    var enLignes = [];
    if (lignesP.length > 1 || lignesD.length > 1) {
      lignesP.forEach(function (l, i) { enLignes.push({poids: l, date: lignesD[i] || (i === 0 ? date : '')}); });
      brut = '';
    }
    var poids = parseFloat(brut.replace(',', '.')); // 76,1 ou "76.1 kg" acceptes
    if (brut && !poidsOk_(poids)) throw new Error('poids invalide (' + brut.slice(0, 40) + ') : attendu entre ' + POIDS_MIN + ' et ' + POIDS_MAX + ' kg');
    var pesees = poids > 0 ? [{date: date, poids: poids}] : [];
    // Rattrapage (11/12, « parfois le poids n'est pas recupere ») : le raccourci peut envoyer les
    // pesees des derniers jours, chacune avec SA date ; un matin manque (iPhone verrouille, pesee
    // synchronisee apres le passage du raccourci) est repris au passage suivant.
    // Plusieurs pesees le meme jour : la plus tardive (heure de la date ISO) l'emporte.
    var parJour = {};
    (Array.isArray(payload.pesees) ? payload.pesees : []).concat(enLignes).forEach(function (e) {
      var p = parseFloat(String(e && e.poids != null ? e.poids : '').replace(',', '.')), d = jourIso_(e && e.date);
      if (!poidsOk_(p) || !d || d > todayIso_()) return;
      var t = String(e.date).trim();
      if (!parJour[d] || t > parJour[d].t) parJour[d] = {date: d, poids: p, t: t};
    });
    Object.keys(parJour).forEach(function (d) { pesees.push(parJour[d]); });
    pesees.forEach(function (e) {
      var kg = Math.round(e.poids * 10) / 10;
      db.poidsHistory = db.poidsHistory.filter(function (x) { return x.date !== e.date; });
      db.poidsHistory.push({date: e.date, poids: kg});
    });
    if (pesees.length) {
      db.poidsHistory.sort(function (a, b) { return a.date.localeCompare(b.date); });
      if (db.poidsHistory.length > 730) db.poidsHistory = db.poidsHistory.slice(-730);
      // le profil suit la pesee la plus recente (une ancienne pesee rattrapee ne l'ecrase pas)
      db.profile.stats.poids = db.poidsHistory[db.poidsHistory.length - 1].poids;

      var recalc = recalcCalories(db.profile);
      if (recalc) {
        db.profile.calories = recalc.calories;
        db.profile.proteinPct = recalc.proteinPct;
        db.profile.carbPct = recalc.carbPct;
        db.profile.fatPct = recalc.fatPct;
      }
    }

    var seances = Array.isArray(payload.seances) ? payload.seances : (payload.seance ? [payload.seance] : []);
    var datesSeances = {};
    seances.forEach(function (seance) {
      var s = normalizeSeance(seance, date);
      if (!s) return;
      db.activityLog = db.activityLog.filter(function (e) { return seanceKey(e) !== seanceKey(s); });
      db.activityLog.push(s);
      datesSeances[s.date] = true;
    });
    db.activityLog.sort(function (a, b) { return (a.date + (a.debut || '')).localeCompare(b.date + (b.debut || '')); });
    if (db.activityLog.length > 300) db.activityLog = db.activityLog.slice(-300);

    ensureWeek(db, false);
    // une seance reellement faite confirme le sport du jour (meme annule le matin, ou imprevu)
    Object.keys(datesSeances).forEach(function (d) { confirmeParSeances_(db, d); });
    rebuildList_(db); // calories (portion de la 2e personne) ou seances ont pu changer
    saveDb(db);
    return getSnapshot(db);
  }
};

// Seance venue d'Apple Sante (Garmin Connect, Basic-Fit, ...) ou saisie : {source, type, debut, dureeMin, distanceKm, kcal}.
function normalizeSeance(s, dateDefaut) {
  if (!s || !s.type) return null;
  var num = function (v) { var n = Number(String(v == null ? '' : v).replace(',', '.')); return n > 0 ? Math.round(n * 10) / 10 : null; };
  var debut = String(s.debut || '');
  var m = /(\d{4}-\d{2}-\d{2})[T ](\d{2}):(\d{2})/.exec(debut);
  return {
    date: m ? m[1] : ((typeof s.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s.date)) ? s.date : dateDefaut),
    debut: m ? m[2] + ':' + m[3] : '',
    source: String(s.source || 'Apple Santé').slice(0, 40),
    type: String(s.type).slice(0, 60),
    dureeMin: num(s.dureeMin),
    distanceKm: num(s.distanceKm),
    kcal: num(s.kcal)
  };
}

function seanceKey(s) {
  return [s.date, norm_(s.source), norm_(s.type), s.debut || Math.round(s.dureeMin || 0)].join('|');
}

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
  var total = slotsActifs_(profile).reduce(function (a, s) { return a + s.part; }, 0) || 1;
  return Math.round(profile.calories * slot.part / total);
}

function recipesFor(type) {
  return RECIPES.filter(function (r) { return r.types ? r.types.indexOf(type) >= 0 : r.type === type; });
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

// Tirage des plats (03/12, demande user « cibler des recettes hyper proteinees ») : a gout egal, la
// chance d'un plat croit avec la part de ses kcal venant des proteines : (part / 20 %)^2, soit
// x1 a 20 %, x3 a 35 %, x0,25 a 10 % (plancher 0,15). Vaut pour tous les objectifs.
function poidsProteines_(r) {
  if (!r || !r.kcal) return 1;
  return Math.max(0.15, Math.pow((4 * r.proteines / r.kcal) / 0.2, 2));
}

function scoreRecipe(r, targetKcal, objectif) {
  var score = Math.abs(r.kcal - targetKcal);
  if (objectif === 'perte-gras') score -= r.proteines * PROTEIN_BONUS_PERTE_GRAS;
  return score;
}

function ctx_(db) {
  return {objectif: db.profile.objectif, restrictions: db.restrictions, recent: recentMap_(db), gouts: db.gouts || {}, essais: db.essais || {}};
}

// Plat « aime » : un favori de la liste du user, ou un plat goute et note 👍 (01/12).
function aime_(r, gouts) { return !!(r && (r.fav || (gouts && gouts[r.id] === 'aime'))); }

// ---------------------------------------------------------------------------
// Dejeuner et diner (choix de l'utilisateur, 30/11) : uniquement ses plats favoris (les recettes
// generiques ne servent qu'en secours, si aucun favori ne respecte les restrictions), choisis pour
// la VARIETE ; la portion de chaque plat est ajustee au budget calorique du repas (ex. carbonara
// x0,8), dans la liste de courses comme a l'affichage. Petit-dejeuner et collation : comme avant
// (recette la plus proche du budget, portion normale).
// ---------------------------------------------------------------------------
var PLAT_SLOTS = ['dejeuner', 'diner'];
var PORTION_MIN = 0.5, PORTION_MAX = 1.8;
var RECENT_PENALITE = 0.25; // poids d'un plat servi la semaine precedente (tirage)
var RANDOM_ = function () { return Math.random(); };

function portionPour_(r, targetKcal) {
  return Math.max(PORTION_MIN, Math.min(PORTION_MAX, Math.round(targetKcal / r.kcal * 20) / 20));
}

function avecPortion_(r, p) {
  var c = {};
  for (var k in r) c[k] = r[k];
  c.portion = p;
  return c;
}

// Recettes du type pour ce repas, restrictions appliquees (favoris d'abord au dejeuner/diner).
function candidatsRepas_(slotKey, restrictions, gouts) {
  var slot = MEAL_SLOTS.filter(function (s) { return s.key === slotKey; })[0];
  var allowed = recipesFor(slot.type).filter(function (r) { return recipeAllowed(r, restrictions) && !(gouts && gouts[r.id] === 'pas'); });
  if (PLAT_SLOTS.indexOf(slotKey) >= 0) {
    var favs = allowed.filter(function (r) { return aime_(r, gouts); });
    if (favs.length) return favs;
  }
  return allowed;
}

// Plats de la semaine precedente : moins de chances de revenir tout de suite.
function recentMap_(db) {
  var m = {};
  (db.recent || []).forEach(function (id) { m[id] = true; });
  return m;
}

function idsDuPlan_(plan) {
  var ids = [];
  JOURS.forEach(function (j) {
    MEAL_SLOTS.forEach(function (s) { var r = plan && plan[j] && plan[j][s.key]; if (r) ids.push(r.id); });
  });
  return ids;
}

// Retourne null si aucune recette du type ne respecte les restrictions (le repas reste vide).
// excludeId (🔄) n'est ecarte que s'il reste une autre recette compatible.
function pickRecipe(slotKey, dayTemps, targetKcal, usedIds, excludeId, ctx) {
  ctx = ctx || {};
  var maxOrder = TEMPS_ORDER[dayTemps] != null ? TEMPS_ORDER[dayTemps] : 2;
  var allowed = candidatsRepas_(slotKey, ctx.restrictions, ctx.gouts);
  if (allowed.length === 0) return null;
  var others = allowed.filter(function (r) { return r.id !== excludeId; });
  if (others.length > 0) allowed = others;
  var candidates = allowed.filter(function (r) { return TEMPS_ORDER[r.temps] <= maxOrder; });
  if (candidates.length === 0) candidates = allowed;
  var fresh = candidates.filter(function (r) { return !usedIds[r.id]; });
  var pool = fresh.length > 0 ? fresh : candidates;

  if (PLAT_SLOTS.indexOf(slotKey) < 0) {
    pool.sort(function (a, b) { return scoreRecipe(a, targetKcal, ctx.objectif) - scoreRecipe(b, targetKcal, ctx.objectif); });
    return pool[0];
  }
  // Plats : on ecarte ceux qu'il faudrait reduire ou agrandir au-dela des bornes, puis tirage au sort
  // (plat de la semaine passee x0,25 ; plus le plat est proteine, plus il a de chances : poidsProteines_).
  var dansBornes = pool.filter(function (r) { var x = targetKcal / r.kcal; return x >= PORTION_MIN && x <= PORTION_MAX; });
  if (dansBornes.length) pool = dansBornes;
  var recent = ctx.recent || {};
  var poids = pool.map(function (r) {
    return (recent[r.id] ? RECENT_PENALITE : 1) * poidsProteines_(r);
  });
  var total = poids.reduce(function (a, b) { return a + b; }, 0), x = RANDOM_() * total, i = 0;
  while (i < pool.length - 1 && x >= poids[i]) { x -= poids[i]; i++; }
  return avecPortion_(pool[i], portionPour_(pool[i], targetKcal));
}

function generatePlan(schedule, profile, restrictions, recent, extra) {
  var plan = {};
  var used = {}; // un plat ne revient pas dans la semaine, meme s'il sert au dejeuner comme au diner
  extra = extra || {};
  var ctx = {objectif: profile.objectif, restrictions: restrictions, recent: recent || {}, gouts: extra.gouts || {}, essais: extra.essais || {}};
  JOURS.forEach(function (jour) {
    var dayTemps = schedule[jour] || 'normal';
    plan[jour] = {};
    slotsActifs_(profile).forEach(function (slot) {
      var target = targetKcalFor(profile, slot.key);
      var pick = pickRecipe(slot.key, dayTemps, target, used, null, ctx);
      plan[jour][slot.key] = pick;
      if (pick) used[pick.id] = true;
    });
  });
  ajouteNouveautes_(plan, schedule, profile, used, ctx, nbNouveautes_(profile));
  return plan;
}

// ---------------------------------------------------------------------------
// Nouveautes a tester (01/12) : chaque semaine, quelques dejeuners/diners (2 par defaut, reglable
// 0-4) sont remplaces par un plat jamais note, choisi au plus pres des gouts du user : un plat dont
// les ingredients reviennent souvent dans ses favoris a plus de chances (« selon ce que j'aime »),
// un plat deja propose sans avoir ete note en a moins. 👍 -> favori, 👎 -> plus jamais propose.
// ---------------------------------------------------------------------------
var NOUVEAUTES_DEFAUT = 2, NOUVEAUTES_MAX = 4;
function nbNouveautes_(profile) {
  var n = profile && profile.nouveautes;
  return n == null ? NOUVEAUTES_DEFAUT : n;
}

// Part des plats aimes (dejeuner/diner) qui contiennent chaque ingredient.
function profilGout_(gouts) {
  var freq = {}, n = 0;
  RECIPES.forEach(function (r) {
    if (!aime_(r, gouts) || !(r.types || [r.type]).some(function (t) { return PLAT_SLOTS.indexOf(t) >= 0; })) return;
    n++;
    var vu = {};
    r.ingredients.forEach(function (i) { if (!vu[i.nom]) { vu[i.nom] = true; freq[i.nom] = (freq[i.nom] || 0) + 1; } });
  });
  for (var k in freq) freq[k] /= n || 1;
  return freq;
}

function similarite_(r, freq) {
  if (!r.ingredients.length) return 0;
  return r.ingredients.reduce(function (a, i) { return a + (freq[i.nom] || 0); }, 0) / r.ingredients.length;
}

function pickNouveaute_(slotKey, dayTemps, targetKcal, usedIds, ctx) {
  var slot = MEAL_SLOTS.filter(function (s) { return s.key === slotKey; })[0];
  var gouts = ctx.gouts || {}, essais = ctx.essais || {};
  var pool = recipesFor(slot.type).filter(function (r) {
    return !aime_(r, gouts) && !gouts[r.id] && !usedIds[r.id] && recipeAllowed(r, ctx.restrictions);
  });
  if (!pool.length) return null;
  var maxOrder = TEMPS_ORDER[dayTemps] != null ? TEMPS_ORDER[dayTemps] : 2;
  var vite = pool.filter(function (r) { return TEMPS_ORDER[r.temps] <= maxOrder; });
  if (vite.length) pool = vite;
  var dansBornes = pool.filter(function (r) { var x = targetKcal / r.kcal; return x >= PORTION_MIN && x <= PORTION_MAX; });
  if (dansBornes.length) pool = dansBornes;
  if (!ctx.freq) ctx.freq = profilGout_(gouts);
  var poids = pool.map(function (r) {
    return (r.nouveau ? 1 : 0.4) * (0.3 + 3 * similarite_(r, ctx.freq)) * poidsProteines_(r) / (1 + (essais[r.id] || 0));
  });
  var total = poids.reduce(function (a, b) { return a + b; }, 0), x = RANDOM_() * total, i = 0;
  while (i < pool.length - 1 && x >= poids[i]) { x -= poids[i]; i++; }
  var c = avecPortion_(pool[i], portionPour_(pool[i], targetKcal));
  c.essai = true;
  return c;
}

// Remplace n dejeuners/diners de la semaine (jours differents, tires au sort) par des nouveautes.
function ajouteNouveautes_(plan, schedule, profile, used, ctx, n) {
  var slots = PLAT_SLOTS.filter(function (k) { return estActif_(profile, k); });
  if (!n || !slots.length) return;
  var jours = JOURS.slice();
  for (var i = jours.length - 1; i > 0; i--) { var j = Math.floor(RANDOM_() * (i + 1)), t = jours[i]; jours[i] = jours[j]; jours[j] = t; }
  jours.slice(0, n).forEach(function (jour, idx) {
    var k = slots[(idx + Math.floor(RANDOM_() * 2)) % slots.length];
    var nv = pickNouveaute_(k, schedule[jour] || 'normal', targetKcalFor(profile, k), used, ctx);
    if (!nv) return;
    var avant = plan[jour][k];
    if (avant) delete used[avant.id];
    plan[jour][k] = nv;
    used[nv.id] = true;
  });
}

// Recalcule un repas de la semaine en cours (en evitant les recettes deja ailleurs dans la semaine).
// ---------------------------------------------------------------------------
// Absences (01/12 : « dire tel jour je ne mangerai pas a la maison, rien a preparer ») : par DATE,
// pour tout le foyer, aussi loin qu'on veut. Le repas reste au planning mais n'est pas a preparer :
// ses ingredients sortent de la liste ; pour les portions, il compte comme mange au budget prevu
// (sauf si ce qui a ete mange dehors est note au journal dans ce repas).
// ---------------------------------------------------------------------------
function isoDu_(week, jour) { return addDaysIso_(week.weekStart, JOURS.indexOf(jour)); }
function absencesSemaine_(db, week) {
  var out = {}, abs = db.absences || {};
  if (!week) return out;
  JOURS.forEach(function (j) { var a = abs[isoDu_(week, j)]; if (a && a.length) out[j] = a; });
  return out;
}
function slotExtra_(x) { return MEAL_SLOTS.some(function (s) { return s.key === x.type; }) ? x.type : 'collation'; }

function oublieStatut_(db, jour, slotKey) {
  ['etat', 'etat2'].forEach(function (cle) {
    var et = db.week[cle] && db.week[cle][jour];
    if (!et || !et[slotKey]) return;
    delete et[slotKey];
    if (!Object.keys(et).length) delete db.week[cle][jour];
  });
}

function regenSlot_(db, jour, slotKey) {
  oublieStatut_(db, jour, slotKey);
  var usedIds = collectUsedIds(db.week.plan, jour, slotKey);
  db.week.plan[jour][slotKey] = pickRecipe(slotKey, db.week.schedule[jour], targetKcalFor(db.profile, slotKey), usedIds, null, ctx_(db));
}

// Apres un changement de restrictions : seuls les repas devenus interdits (ou vides) sont remplaces.
function repairPlan_(db) {
  var changed = false;
  JOURS.forEach(function (jour) {
    slotsActifs_(db.profile).forEach(function (slot) {
      var meal = db.week.plan[jour][slot.key];
      if (meal && recipeAllowed(meal, db.restrictions)) return;
      regenSlot_(db, jour, slot.key);
      changed = true;
    });
  });
  if (changed) rebuildList_(db);
  return changed;
}

// Nombre de recettes compatibles avec les restrictions, par repas (affiche dans l'onglet Profil).
function compatCounts_(restrictions, profile, gouts) {
  var out = {};
  slotsActifs_(profile).forEach(function (slot) {
    // au dejeuner/diner : vos plats favoris (les recettes generiques ne servent qu'en secours)
    var all = recipesFor(slot.type);
    if (PLAT_SLOTS.indexOf(slot.key) >= 0) all = all.filter(function (r) { return aime_(r, gouts); });
    out[slot.key] = {ok: all.filter(function (r) { return recipeAllowed(r, restrictions); }).length, total: all.length};
  });
  return out;
}

// Nombre de personnes par repas au debut de chaque semaine : 2 pour les repas partages habituels.
function defaultPersonnes(db) {
  var hab = db && db.partage && db.partage.habitudes;
  var p = {};
  JOURS.forEach(function (j) {
    p[j] = {};
    MEAL_SLOTS.forEach(function (s) { p[j][s.key] = (hab && hab[j] && hab[j][s.key]) ? 2 : 1; });
  });
  return p;
}

// ---------------------------------------------------------------------------
// Repas partages a deux : la 2e personne a son propre profil (meme calcul que l'utilisateur) ;
// sa portion = ses calories / celles de l'utilisateur (ex. 0,8). Un repas a n personnes compte :
// la portion de l'utilisateur (x facteur sport) + celle de la 2e personne + 1 par invite au-dela.
// Meme regime : les restrictions de l'utilisateur valent pour les repas partages.
// ---------------------------------------------------------------------------
function normalizePartage(p) {
  p = p || {};
  var hab = {};
  JOURS.forEach(function (j) {
    hab[j] = {};
    MEAL_SLOTS.forEach(function (s) { hab[j][s.key] = !!(p.habitudes && p.habitudes[j] && p.habitudes[j][s.key]); });
  });
  var q = p.profil2;
  var profil2 = null;
  if (q) {
    var n = normalizeProfile({objectif: q.objectif, stats: q});
    profil2 = {prenom: String(q.prenom || '').trim().slice(0, 30), objectif: n.objectif,
      sexe: n.stats.sexe, age: n.stats.age, poids: n.stats.poids, taille: n.stats.taille, activite: n.stats.activite};
  }
  return {habitudes: hab, profil2: profil2};
}

function calories2_(db) {
  var q = db.partage && db.partage.profil2;
  if (!q) return null;
  var r = recalcCalories({objectif: q.objectif, stats: q});
  return r ? r.calories : null;
}

// Portion de la 2e personne relativement a celle de l'utilisateur (1 si son profil est incomplet).
function ratio2_(db) {
  var c2 = calories2_(db), c1 = db.profile.calories;
  if (!c2 || !c1) return 1;
  return Math.max(0.5, Math.min(1.5, Math.round(c2 / c1 * 20) / 20));
}

// Portions totales d'un repas : n personnes, facteur sport de l'utilisateur, ratio de la 2e personne.
// p : portion du plat ajustee a votre budget ; la 2e personne mange r2 fois votre portion de base,
// un invite une portion normale de la recette.
function portionsRepas_(n, f, r2, p) {
  n = n || 1;
  p = p || 1;
  return p * (f + (n >= 2 ? r2 : 0)) + Math.max(0, n - 2);
}

function rebuildList_(db) {
  db.week.shoppingList = buildShoppingList(db.week.plan, db.week.shoppingList, db.week.personnes, sportFacteurs_(db), ratio2_(db), db.week.etat,
    absencesSemaine_(db, db.week));
}

// facteurs[jour] : portions agrandies les jours de sport (dejeuner, diner, collation ; la portion de
// l'utilisateur seulement, pas celles des autres personnes du repas). r2 : portion de la 2e personne.
function buildShoppingList(plan, previousList, personnes, facteurs, r2, etat, absences) {
  var totals = {}; // key "nom|unite" -> {nom, unite, categorie, qte}
  JOURS.forEach(function (jour) {
    MEAL_SLOTS.forEach(function (slot) {
      var recette = plan[jour][slot.key];
      if (!recette) return;
      var n = (personnes && personnes[jour] && personnes[jour][slot.key]) || 1;
      var st = etat && etat[jour] && etat[jour][slot.key];
      if (st && st.statut === 'saute') return;
      if (absences && absences[jour] && absences[jour].indexOf(slot.key) >= 0) return;
      var f = facteurRepas_(facteurs, etat, jour, slot.key, recette);
      var portions = portionsRepas_(n, f, r2 || 1, recette.portion);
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

// Planning d'une semaine (temps de cuisine + plats). Les nouveautes proposees sont comptees.
function planifieSemaine_(db, weekStart, recent) {
  // Agenda Google active : le temps de cuisine de chaque jour vient des soirees libres de la semaine ;
  // si l'agenda ne repond pas, l'emploi du temps saisi a la main prend le relais.
  var schedule = JSON.parse(JSON.stringify(db.schedule));
  if (db.calendar && db.calendar.auto) {
    try {
      var cal = calendarWeek_(weekStart);
      schedule = cal.schedule;
      db.calendar.detail = cal.detail;
      db.calendar.weekStart = weekStart;
      db.calendar.at = new Date().toISOString();
      db.calendar.erreur = '';
    } catch (err) {
      db.calendar.erreur = String(err).slice(0, 200);
    }
  }
  var plan = generatePlan(schedule, db.profile, db.restrictions, recent, {gouts: db.gouts, essais: db.essais});
  // nouveautes proposees : moins de chances de revenir si elles ne sont pas notees
  if (!db.essais) db.essais = {};
  JOURS.forEach(function (j) { PLAT_SLOTS.forEach(function (k) { var m = plan[j][k]; if (m && m.essai) db.essais[m.id] = (db.essais[m.id] || 0) + 1; }); });
  return {schedule: schedule, plan: plan};
}

function ensureWeek(db, force) {
  if (db.courante_) return; // action en cours sur la semaine suivante (voir suivante)
  var weekStart = addDaysIso_(todayIso_(), -todayIndex_()); // lundi, heure de Luxembourg
  if (!force && db.week && db.week.weekStart !== weekStart && db.nextWeek && db.nextWeek.weekStart === weekStart) {
    // la semaine preparee a l'avance (des le vendredi) devient la semaine en cours, telle quelle :
    // ses repas ont pu etre achetes aux courses du week-end
    db.recent = idsDuPlan_(db.week.plan);
    db.week = db.nextWeek;
    delete db.nextWeek;
    rebuildList_(db);
  } else if (force || !db.week || db.week.weekStart !== weekStart) {
    // plats de la semaine qui se termine (ou du planning qu'on regenere) : moins de chances de revenir
    if (db.week && db.week.plan) db.recent = force ? (db.recent || []).concat(idsDuPlan_(db.week.plan)) : idsDuPlan_(db.week.plan);
    var ps = planifieSemaine_(db, weekStart, recentMap_(db)), schedule = ps.schedule, plan = ps.plan;
    var personnes = defaultPersonnes(db);
    var oldList = force ? null : (db.week && db.week.shoppingList);
    // une regeneration forcee garde les reponses deja donnees sur le sport de la semaine
    var sport = (force && db.week && db.week.weekStart === weekStart && db.week.sport) ? db.week.sport : sportFromHabits_(db.sportHabits);
    var meme = force && db.week && db.week.weekStart === weekStart;
    var courses = meme && db.week.courses;
    var extras = (meme && db.week.extras) || {}, etat = (meme && db.week.etat) || {};
    var extras2 = (meme && db.week.extras2) || {}, etat2 = (meme && db.week.etat2) || {};
    [etat, etat2].forEach(function (e) {
      Object.keys(e).forEach(function (j) { Object.keys(e[j]).forEach(function (k) { if (db.week.plan[j] && db.week.plan[j][k]) plan[j][k] = db.week.plan[j][k]; }); });
    });
    db.week = {weekStart: weekStart, schedule: schedule, plan: plan, personnes: personnes, sport: sport, extras: extras, etat: etat,
      extras2: extras2, etat2: etat2, shoppingList: oldList, version: PLAN_VERSION};
    if (meme && courses) db.week.courses = courses;
    rebuildList_(db);
  }
  if (!db.week.personnes) db.week.personnes = defaultPersonnes(db);
  if (!db.week.sport) db.week.sport = sportFromHabits_(db.sportHabits);
  migrePlan_(db);
  preparerSuivante_(db, weekStart);
}

// ---------------------------------------------------------------------------
// Semaine suivante preparee a l'avance (01/12 : « les courses du samedi doivent couvrir lundi ») :
// des le vendredi, ou des que les courses faites atteignent le vendredi. Elle devient la semaine
// en cours le lundi sans etre regeneree. Un changement de profil, de restrictions, de repas a deux
// ou de sport la refait, sauf si des courses l'ont deja couverte.
// ---------------------------------------------------------------------------
var JOUR_PREPARE_SUIVANTE = 4; // vendredi
function preparerSuivante_(db, weekStart) {
  var next = addDaysIso_(weekStart, 7);
  if (db.nextWeek && db.nextWeek.weekStart !== next) delete db.nextWeek;
  if (db.nextWeek) return;
  var c = db.week.courses ? JOURS.indexOf(db.week.courses.jusqua) : -1;
  if (todayIndex_() < JOUR_PREPARE_SUIVANTE && c < JOUR_PREPARE_SUIVANTE) return;
  var recent = {};
  idsDuPlan_(db.week.plan).forEach(function (id) { recent[id] = true; });
  var ps = planifieSemaine_(db, next, recent);
  db.nextWeek = {weekStart: next, schedule: ps.schedule, plan: ps.plan, personnes: defaultPersonnes(db), sport: sportFromHabits_(db.sportHabits),
    extras: {}, etat: {}, extras2: {}, etat2: {}, shoppingList: null, version: PLAN_VERSION};
  rebuildSuivante_(db);
}
function oublieSuivante_(db) { if (db.nextWeek && !db.nextWeek.courses) delete db.nextWeek; }
// Calculs faits « comme si » la semaine suivante etait la semaine en cours.
function surSuivante_(db, fn) {
  if (!db.nextWeek) return null;
  var w = db.week;
  db.week = db.nextWeek;
  try { return fn(); } finally { db.week = w; }
}
function rebuildSuivante_(db) { surSuivante_(db, function () { rebuildList_(db); }); }

// Semaine composee avant l'arrivee des plats favoris (30/11) : ses dejeuners/diners generiques sont
// remplaces par des plats favoris (portion ajustee) des aujourd'hui, sans attendre lundi ; le reste
// (petit-dej, collations, personnes, sport, cases cochees) ne bouge pas. Une seule fois par semaine.
var PLAN_VERSION = 3;
function migrePlan_(db) {
  if (db.week.version >= PLAN_VERSION) return;
  if (db.week.version >= 2) { ajusteRepas_(db); db.week.version = PLAN_VERSION; return; }
  var change = false;
  JOURS.forEach(function (j) {
    PLAT_SLOTS.forEach(function (k) {
      var m = db.week.plan[j][k];
      if (m && m.fav && m.portion) return;
      var favs = candidatsRepas_(k, db.restrictions, db.gouts).filter(function (r) { return aime_(r, db.gouts); });
      if (!favs.length) return;
      if (m && m.fav) { db.week.plan[j][k] = avecPortion_(m, portionPour_(m, targetKcalFor(db.profile, k))); change = true; return; }
      regenSlot_(db, j, k);
      change = true;
    });
  });
  db.week.version = PLAN_VERSION;
  if (change) rebuildList_(db);
  ajusteRepas_(db);
}

// Semaine en cours recalee sur les repas planifies du profil : repas retires (petit-dej, collation
// decoches), repas ajoutes (coches), portions des plats recalculees sur le nouveau budget.
function ajusteRepas_(db) {
  var actifs = slotsActifs_(db.profile).map(function (s) { return s.key; }), change = false;
  JOURS.forEach(function (j) {
    var day = db.week.plan[j];
    MEAL_SLOTS.forEach(function (s) {
      if (actifs.indexOf(s.key) < 0) {
        if (s.key in day) { delete day[s.key]; change = true; }
        return;
      }
      if (!(s.key in day)) { regenSlot_(db, j, s.key); change = true; return; }
      var m = day[s.key];
      if (m && PLAT_SLOTS.indexOf(s.key) >= 0) {
        var p = portionPour_(m, targetKcalFor(db.profile, s.key));
        if (p !== m.portion) { m.portion = p; change = true; }
      }
    });
  });
  if (change) rebuildList_(db);
  return change;
}

// ---------------------------------------------------------------------------
// Sport : seances habituelles (profil) -> semaine. Les jours de sport, les portions du dejeuner,
// du diner et de la collation grossissent d'une part de la depense de la seance : la moitie en
// perte de gras (les estimations surestiment, et c'est le deficit qui fait maigrir), tout sinon.
// Le matin, l'utilisateur confirme ou annule ; une seance remontee par Apple Sante confirme d'elle-meme.
// statut : 'prevu' (habitude, pas de reponse = maintenu), 'confirme', 'annule'.
// ---------------------------------------------------------------------------
// Seances proposees par le user (01/12) : Les Mills Strength Development, Les Mills BODYPUMP,
// course base (endurance fondamentale, allure facile) de 30/45/60 min. MET = valeurs moyennes.
var SPORT_TYPES = {musculation: {label: 'Musculation', met: 5.0}, course: {label: 'Course', met: 9.8},
  velo: {label: 'Vélo', met: 7.5}, autre: {label: 'Sport', met: 6.0},
  'lm-strength': {label: 'Les Mills Strength Development', met: 5.0},
  'lm-bodypump': {label: 'Les Mills BODYPUMP', met: 6.0},
  // ajout 05/12 : cardio de sports de combat, MET d'un cours d'aerobic a fort impact
  'lm-bodycombat': {label: 'Les Mills BODYCOMBAT', met: 7.3},
  'course-base': {label: 'Course base', met: 8.8}};
var SPORT_SLOTS = ['dejeuner', 'diner', 'collation'];
// « Séance de musculation », mais « Séance Les Mills BODYPUMP » pour une séance nommée.
function seanceTxt_(type) {
  var l = SPORT_TYPES[type].label;
  return /^lm-/.test(type) ? 'Séance ' + l : 'Séance de ' + l.toLowerCase();
}
var SPORT_PART = {'perte-gras': 0.5, 'maintien': 1.0, 'prise-muscle': 1.0};
var SPORT_FACTEUR_MAX = 1.6;

function normalizeSportEntry_(e) {
  if (!e || !SPORT_TYPES[e.type]) return null;
  var d = Math.round(Number(e.dureeMin));
  return {type: e.type, dureeMin: d >= 10 && d <= 300 ? d : 60};
}

function normalizeSportHabits(h) {
  var out = {};
  JOURS.forEach(function (j) { out[j] = normalizeSportEntry_(h && h[j]); });
  return out;
}

function sportFromHabits_(habits) {
  var out = {};
  JOURS.forEach(function (j) {
    var e = habits && habits[j];
    if (e) out[j] = {type: e.type, dureeMin: e.dureeMin, statut: 'prevu', source: 'habitude'};
  });
  return out;
}

function sportKcal_(db, e) {
  var poids = (db.profile.stats && db.profile.stats.poids) || 75;
  return Math.round(SPORT_TYPES[e.type].met * poids * e.dureeMin / 60);
}

// {jour: {kcal, extra, pris, facteur}} pour les jours avec une seance non annulee ou un « en plus »
// (petit-dej, collation... pris hors planning, choix du user 01/12) : la seance agrandit les portions
// du jour, ce qui a ete mange en plus les reduit d'autant (en entier, quel que soit l'objectif).
var PORTION_JOUR_MIN = 0.5;
// Journal (01/12, facon Yazio) : un repas du planning peut etre note « mange » (kcal figees a ce
// moment-la) ou « pas mange » ; les aliments notes (db.week.extras) comptent en entier. Le budget du
// jour (repas planifies + sport) moins ce qui est deja mange se repartit sur les repas planifies
// restants (dejeuner, diner, collation), dans les bornes x0,5-x1,6. Sans journal : 1 + (sport - pris)/base.
function sportFacteurs_(db) {
  var out = {};
  var sport = (db.week && db.week.sport) || {}, extras = (db.week && db.week.extras) || {}, etats = (db.week && db.week.etat) || {};
  var part = SPORT_PART[db.profile.objectif] || 1;
  JOURS.forEach(function (j) {
    var e = sport[j];
    if (e && (e.statut === 'annule' || !SPORT_TYPES[e.type])) e = null;
    var pris = (extras[j] || []).reduce(function (a, x) { return a + x.kcal; }, 0);
    var et = etats[j] || {}, marques = Object.keys(et).length, abs = absencesSemaine_(db, db.week)[j] || [];
    if (!e && !pris && !marques && !abs.length) return;
    var day = (db.week.plan && db.week.plan[j]) || {};
    var budget = 0, reste = 0, fixe = 0, mange = 0;
    Object.keys(day).forEach(function (k) {
      var m = day[k];
      if (!m) return;
      var k0 = m.kcal * (m.portion || 1);
      budget += k0;
      var st = et[k];
      if (abs.indexOf(k) >= 0) {
        var note = (extras[j] || []).some(function (x) { return slotExtra_(x) === k; });
        if (!note) fixe += k0; // mange dehors, rien de note : compte pour ce qui etait prevu
        return;
      }
      if (st && st.statut === 'mange') mange += st.kcal;
      else if (st && st.statut === 'saute') return;
      else if (SPORT_SLOTS.indexOf(k) >= 0) reste += k0;
      else fixe += k0;
    });
    var kcal = e ? sportKcal_(db, e) : 0, extra = Math.round(kcal * part);
    var f = reste ? (budget + extra - pris - mange - fixe) / reste : 1;
    f = Math.max(PORTION_JOUR_MIN, Math.min(SPORT_FACTEUR_MAX, Math.round(f * 20) / 20));
    out[j] = {kcal: kcal, extra: extra, pris: pris, mange: mange, budget: Math.round(budget + extra), facteur: f};
  });
  return out;
}

// Facteur applique a un repas (portion de l'utilisateur), journal compris.
function facteurRepas_(facteurs, etat, jour, k, m) {
  var st = etat && etat[jour] && etat[jour][k];
  if (st && st.statut === 'saute') return 0;
  if (st && st.statut === 'mange') return m && m.kcal ? st.kcal / (m.kcal * (m.portion || 1)) : 1;
  return facteurs && facteurs[jour] && SPORT_SLOTS.indexOf(k) >= 0 ? facteurs[jour].facteur : 1;
}

// « En plus » : ce qu'on a mange hors planning un jour donne. L'app propose une liste d'aliments
// courants (le user ne connait pas les kcal, 01/12) : elle envoie le total estime + le libelle.
var EXTRA_TYPES = {'petit-dej': 'Petit déjeuner', dejeuner: 'Déjeuner', diner: 'Dîner', collation: 'Collation', autre: 'Autre'};
function normalizeExtra_(id, type, kcal, label, qte, prot) {
  if (!/^[\w-]{4,40}$/.test(String(id))) throw new Error('identifiant invalide');
  if (!EXTRA_TYPES[type]) throw new Error('type inconnu');
  kcal = Math.round(Number(kcal));
  if (!(kcal >= 1 && kcal <= 3000)) throw new Error('calories invalides');
  var x = {id: String(id), type: type, kcal: kcal};
  label = String(label || '').replace(/\s+/g, ' ').trim().slice(0, 160);
  if (label) x.label = label;
  qte = String(qte || '').replace(/\s+/g, ' ').trim().slice(0, 40);
  if (qte) x.qte = qte;
  var pr = prot === '' || prot == null ? NaN : Math.round(Number(prot));
  if (pr >= 0 && pr <= 300) x.prot = pr; // grammes de proteines (suivi 01/12)
  return x;
}

// Type de seance a partir du libelle Apple Sante / Garmin / Basic-Fit.
function sportTypeDe_(libelle) {
  var t = norm_(libelle);
  if (/bodypump|body pump/.test(t)) return 'lm-bodypump';
  if (/bodycombat|body combat/.test(t)) return 'lm-bodycombat';
  if (/strength development/.test(t)) return 'lm-strength';
  if (/course|run|jog|footing|trail/.test(t)) return 'course';
  if (/muscu|strength|force|weight|halter|functional|fonctionnel|crossfit|hiit/.test(t)) return 'musculation';
  if (/velo|cycl|bike|spinning|biking/.test(t)) return 'velo';
  return 'autre';
}

// Seances reelles d'un jour de la semaine en cours (journal d'activite) -> confirme le sport du jour.
function confirmeParSeances_(db, date) {
  var idx = Math.round((Date.parse(date + 'T12:00:00Z') - Date.parse(db.week.weekStart + 'T12:00:00Z')) / 864e5);
  if (idx < 0 || idx > 6) return;
  var jour = JOURS[idx];
  var seances = db.activityLog.filter(function (s) { return s.date === date; });
  if (!seances.length) return;
  var duree = 0, principale = seances[0];
  seances.forEach(function (s) {
    duree += s.dureeMin || 0;
    if ((s.dureeMin || 0) > (principale.dureeMin || 0)) principale = s;
  });
  var avant = db.week.sport[jour];
  db.week.sport[jour] = {
    type: sportTypeDe_(principale.type),
    dureeMin: Math.round(duree) || (avant && avant.dureeMin) || 60,
    statut: 'confirme',
    source: 'seance'
  };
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
  var repas = REPAS_OPTION.filter(function (k) { return Array.isArray(p.repas) && p.repas.indexOf(k) >= 0; });
  var nv = Number(p.nouveautes);
  var nouveautes = (p.nouveautes == null || p.nouveautes === '' || isNaN(nv)) ? NOUVEAUTES_DEFAUT : Math.max(0, Math.min(NOUVEAUTES_MAX, Math.round(nv)));
  return {
    calories: calories, proteinPct: proteinPct, carbPct: carbPct, fatPct: fatPct, objectif: objectif, repas: repas, nouveautes: nouveautes,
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
  return {profile: profile, schedule: schedule, week: null, poidsHistory: [], activityLog: [],
    restrictions: normalizeRestrictions(null), calendar: {auto: false}, push: {subs: []}, notifs: normalizeNotifs(null)};
}

function normalizeNotifs(p) {
  p = p || {};
  return {demain: p.demain !== false, courses: p.courses !== false, pesee: p.pesee !== false, sport: p.sport !== false};
}

function getSnapshot(db) {
  db = db || loadDb();
  ensureWeek(db, false);
  saveDb(db);
  var snap = snapshotProprietaire_(db);
  return estP2_() ? snapshotP2_(db, snap) : snap;
}

// ---------------------------------------------------------------------------
// Estimation par IA, cle dans les proprietes du script (jamais dans l'app) :
// GEMINI_API_KEY (gratuit, Google AI Studio, choix du user 01/12) sinon ANTHROPIC_API_KEY (Claude
// Haiku 5.5, payant). Reflexion basse, reponse en JSON impose par le schema.
// Garde-fou de cout : IA_MAX_JOUR estimations par jour pour tout le foyer.
// ---------------------------------------------------------------------------
var IA_MODELE = 'claude-haiku-5-5', IA_MAX_JOUR = 40;
var IA_SCHEMA = {
  type: 'object',
  properties: {
    nom: {type: 'string', description: 'Nom court du plat, en francais'},
    elements: {type: 'array', items: {
      type: 'object',
      properties: {
        nom: {type: 'string'},
        quantite: {type: 'string', description: 'Quantite estimee, ex. 250 g, 1 c. a soupe, 2 tranches'},
        kcal: {type: 'integer'},
        proteines: {type: 'integer', description: 'Grammes de proteines'}
      },
      required: ['nom', 'quantite', 'kcal', 'proteines'], additionalProperties: false
    }},
    kcal: {type: 'integer', description: 'Total des kcal'},
    proteines: {type: 'integer', description: 'Total des grammes de proteines'},
    confiance: {type: 'string', enum: ['bonne', 'moyenne', 'faible']},
    remarque: {type: 'string', description: 'Une phrase : hypothese principale ou ce qui ferait varier le total'}
  },
  required: ['nom', 'elements', 'kcal', 'proteines', 'confiance', 'remarque'], additionalProperties: false
};
var IA_SYSTEME = 'Tu estimes les calories d\'un repas que l\'utilisateur a mange, a partir de sa description et/ou ' +
  'd\'une photo. Decompose le repas en elements avec une quantite estimee, leurs kcal et leurs grammes de proteines. Sur une photo, estime ' +
  'les portions d\'apres la taille de l\'assiette et des couverts. Compte les matieres grasses de cuisson, ' +
  'sauces et accompagnements probables, meme non cites, en le signalant dans la remarque. Si la quantite n\'est ' +
  'pas precisee, prends une portion adulte habituelle. Le total kcal est la somme des elements. Reponds en ' +
  'francais. Si ce n\'est pas de la nourriture, renvoie elements vide, kcal 0 et explique-le dans remarque.';

function estimerPlat_(texte, imageB64, mediaType) {
  texte = String(texte || '').trim().slice(0, 500);
  imageB64 = imageB64 ? String(imageB64) : '';
  if (!texte && !imageB64) throw new Error('decrivez le plat ou ajoutez une photo');
  if (imageB64 && !/^image\/(jpeg|png|webp)$/.test(String(mediaType))) throw new Error('format de photo non pris en charge');
  if (imageB64.length > 4000000) throw new Error('photo trop lourde');
  var sp = PropertiesService.getScriptProperties();
  var cleGemini = sp.getProperty('GEMINI_API_KEY'), cle = sp.getProperty('ANTHROPIC_API_KEY');
  if (!cleGemini && !cle) throw new Error('estimation IA non configuree (cle GEMINI_API_KEY absente du script)');
  var n = compteIa_(sp);
  var r = cleGemini ? appelGemini_(cleGemini, texte, imageB64, mediaType) : appelClaude_(cle, texte, imageB64, mediaType);
  return nettoieEstimation_(r, texte, IA_MAX_JOUR - n - 1);
}
// Plafond commun a toutes les demandes IA du foyer ; renvoie le nombre deja fait aujourd'hui.
function compteIa_(sp) {
  var jour = todayIso_(), compte = String(sp.getProperty('IA_COMPTE') || '').split('|');
  var n = compte[0] === jour ? Number(compte[1]) || 0 : 0;
  if (n >= IA_MAX_JOUR) throw new Error('limite de ' + IA_MAX_JOUR + ' demandes IA par jour atteinte');
  sp.setProperty('IA_COMPTE', jour + '|' + (n + 1));
  return n;
}

// Gemini (gratuit, choix du user 01/12) : API Interactions, store:false -> rien n'est garde cote
// Google. Modeles Flash gratuits, le plus rapide d'abord (Flash-Lite, reflexion minimale : le user
// trouvait l'estimation lente le 01/12), les autres en secours si le modele est absent, sans quota
// ou sature (503 « high demand », frequent sur 3.8 Flash le 01/12) ; tous satures -> 2e tour apres 2 s.
var IA_BUDGET_MS = 35000;
var GEMINI_MODELES = ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.1-flash-lite'];
function schemaGemini_(s) { // meme schema, sans additionalProperties (pas toujours accepte)
  if (Array.isArray(s)) return s.map(schemaGemini_);
  if (!s || typeof s !== 'object') return s;
  var o = {};
  Object.keys(s).forEach(function (k) { if (k !== 'additionalProperties') o[k] = schemaGemini_(s[k]); });
  return o;
}
function requeteGemini_(cle, modele, entree, opts) {
  opts = opts || {};
  var t0 = Date.now();
  var rep = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
    method: 'post',
    contentType: 'application/json',
    headers: {'x-goog-api-key': cle, 'Api-Revision': '2026-05-20'},
    muteHttpExceptions: true,
    payload: JSON.stringify({
      model: modele,
      system_instruction: opts.systeme || IA_SYSTEME,
      input: entree,
      response_format: {type: 'text', mime_type: 'application/json', schema: schemaGemini_(opts.schema || IA_SCHEMA)},
      generation_config: {thinking_level: opts.reflexion || (/lite$/.test(modele) ? 'minimal' : 'low'), max_output_tokens: opts.max || 3000},
      store: false
    })
  });
  var brut = rep.getContentText() || '', corps = {};
  try { corps = JSON.parse(brut || '{}'); } catch (e) {}
  if (Array.isArray(corps)) corps = corps[0] || {}; // les erreurs arrivent parfois dans un tableau
  return {code: rep.getResponseCode(), corps: corps, brut: brut, ms: Date.now() - t0,
    msg: corps.error && corps.error.message ? String(corps.error.message).slice(0, 160) : ''};
}
function appelGemini_(cle, texte, imageB64, mediaType) {
  var entree = [];
  if (imageB64) entree.push({type: 'image', data: imageB64, mime_type: mediaType});
  entree.push({type: 'text', text: texte || 'Estime les calories de ce plat.'});
  return appelGeminiEntree_(cle, entree, {});
}
function appelGeminiEntree_(cle, entree, opts) {
  var repli = opts.repli || 'tapez les kcal';
  // Temps borne (04/12, « pas de connexion » sur iPhone) : Safari coupe une requete restee ~60 s sans
  // reponse ; passe IA_BUDGET_MS, on n'essaie plus d'autre modele et on le dit.
  var trace = [], quota = 0, sature = 0, debut = Date.now(), lent = false;
  for (var tour = 0; tour < 2 && !lent; tour++) {
    if (tour) Utilities.sleep(2000);
    for (var i = 0; i < GEMINI_MODELES.length; i++) {
      if (Date.now() - debut > IA_BUDGET_MS) { lent = true; break; }
      var m = GEMINI_MODELES[i], r = requeteGemini_(cle, m, entree, opts), code = r.code;
      trace.push(m.replace('gemini-', '') + ' ' + code + ' ' + Math.round(r.ms / 1000) + 's');
      // modele absent, quota epuise ou modele sature : modele suivant
      if (code === 404) continue;
      if (code === 429) { quota++; continue; }
      if (code === 503 || code === 500) { sature++; continue; }
      if (code === 400 && /api key/i.test(r.msg) || code === 401 || code === 403) throw new Error('cle Gemini refusee (' + code + (r.msg ? ' : ' + r.msg : '') + ')');
      if (code !== 200) throw new Error('service IA indisponible (' + m + ' ' + code + (r.msg ? ' : ' + r.msg : '') + ')');
      var t = texteGemini_(r.corps);
      if (!t) throw new Error(r.corps.status && r.corps.status !== 'completed' ? 'reponse incomplete, reessayez' : 'l\'IA n\'a pas pu repondre');
      try { return JSON.parse(t); } catch (e) { throw new Error('reponse de l\'IA illisible'); }
    }
    if (!sature) break; // inutile de refaire un tour pour des quotas epuises ou des modeles absents
  }
  throw new Error((lent ? 'l\'IA met trop de temps a repondre, reessayez ou ' + repli
    : sature ? 'service IA surcharge, reessayez dans un instant'
    : quota ? 'quota gratuit de l\'IA atteint, reessayez plus tard ou ' + repli : 'modele IA introuvable') +
    ' (' + trace.join(', ') + ')');
}
// A lancer depuis l'editeur (menu des fonctions > testGemini > Executer) : envoie a chaque modele la
// vraie requete d'estimation et montre la reponse brute dans le journal, sans afficher la cle.
function testGemini() {
  var cle = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
  if (!cle) { Logger.log('Pas de propriete GEMINI_API_KEY dans les proprietes du script.'); return; }
  Logger.log('Cle trouvee : ' + cle.length + ' caracteres, commence par ' + cle.slice(0, 4) + '...');
  GEMINI_MODELES.forEach(function (m) {
    var r = requeteGemini_(cle, m, [{type: 'text', text: 'une assiette de pates bolognaise'}]);
    Logger.log(m + ' -> HTTP ' + r.code + ' en ' + r.ms + ' ms : ' + (r.code === 200 ? texteGemini_(r.corps) : r.brut).slice(0, 500));
  });
  try { Logger.log('Estimation complete : ' + JSON.stringify(estimerPlat_('une assiette de pates bolognaise'))); }
  catch (e) { Logger.log('Estimation complete : ERREUR ' + e.message); }
}

function texteGemini_(corps) {
  var t = (corps.steps || []).filter(function (s) { return s.type !== 'thought' && s.content; }).map(function (s) {
    return (s.content || []).filter(function (c) { return (!c.type || c.type === 'text') && typeof c.text === 'string'; })
      .map(function (c) { return c.text; }).join('');
  }).join('');
  if (!t && corps.output_text) t = corps.output_text;
  if (!t && corps.candidates && corps.candidates[0]) {
    t = ((corps.candidates[0].content || {}).parts || []).filter(function (p) { return !p.thought; }).map(function (p) { return p.text || ''; }).join('');
  }
  return String(t || '').trim();
}

function appelClaude_(cle, texte, imageB64, mediaType) {
  var contenu = [];
  if (imageB64) contenu.push({type: 'image', source: {type: 'base64', media_type: mediaType, data: imageB64}});
  contenu.push({type: 'text', text: texte || 'Estime les calories de ce plat.'});
  return appelClaudeContenu_(cle, contenu, {});
}
function appelClaudeContenu_(cle, contenu, opts) {
  var rep = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
    method: 'post',
    contentType: 'application/json',
    headers: {'x-api-key': cle, 'anthropic-version': '2026-10-21'},
    muteHttpExceptions: true,
    payload: JSON.stringify({
      model: IA_MODELE,
      max_tokens: opts.max || 4000, // reflexion comprise
      system: opts.systeme || IA_SYSTEME,
      output_config: {effort: 'low', format: {type: 'json_schema', schema: opts.schema || IA_SCHEMA}},
      messages: [{role: 'user', content: contenu}]
    })
  });
  var code = rep.getResponseCode(), corps = {};
  try { corps = JSON.parse(rep.getContentText() || '{}'); } catch (e) {}
  if (code === 401) throw new Error('cle API Anthropic refusee');
  if (code === 429 || code === 529) throw new Error('service IA surcharge, reessayez dans un instant');
  if (code !== 200) throw new Error('service IA indisponible (' + code + (corps.error && corps.error.message ? ' : ' + String(corps.error.message).slice(0, 120) : '') + ')');
  if (corps.stop_reason === 'refusal') throw new Error('l\'IA n\'a pas pu repondre');
  if (corps.stop_reason === 'max_tokens') throw new Error('reponse incomplete, reessayez');
  var bloc = (corps.content || []).filter(function (b) { return b.type === 'text'; })[0];
  try { return JSON.parse(bloc.text); } catch (e) { throw new Error('reponse de l\'IA illisible'); }
}

function nettoieEstimation_(r, texte, restant) {
  r = r || {};
  var elements = (r.elements || []).slice(0, 20).map(function (x) {
    return {nom: String(x.nom || '').slice(0, 80), quantite: String(x.quantite || '').slice(0, 40), kcal: Math.max(0, Math.round(Number(x.kcal) || 0)),
      proteines: Math.max(0, Math.round(Number(x.proteines) || 0))};
  });
  var somme = elements.reduce(function (a, x) { return a + x.kcal; }, 0);
  var sommeP = elements.reduce(function (a, x) { return a + x.proteines; }, 0);
  return {
    nom: String(r.nom || texte || 'Plat').slice(0, 80),
    elements: elements,
    kcal: Math.min(5000, somme || Math.max(0, Math.round(Number(r.kcal) || 0))),
    proteines: Math.min(300, sommeP || Math.max(0, Math.round(Number(r.proteines) || 0))),
    confiance: ['bonne', 'moyenne', 'faible'].indexOf(r.confiance) >= 0 ? r.confiance : 'moyenne',
    remarque: String(r.remarque || '').slice(0, 240),
    restant: restant
  };
}

// ---------------------------------------------------------------------------
// Frigo et placard (18/12) : l'IA reconnait les produits sur 1 a 4 photos (et/ou une liste tapee)
// et propose 3 recettes qui les utilisent, les produits frais d'abord, dans le budget kcal d'un repas
// et les restrictions du foyer. Meme cle, meme plafond journalier que l'estimation des kcal.
// ---------------------------------------------------------------------------
var FRIGO_MAX_PHOTOS = 4;
var FRIGO_SCHEMA = {
  type: 'object',
  properties: {
    ingredients: {type: 'array', items: {type: 'string'}, description: 'Produits reconnus, nom court en francais'},
    recettes: {type: 'array', items: {
      type: 'object',
      properties: {
        nom: {type: 'string'},
        minutes: {type: 'integer', description: 'Temps total de preparation et cuisson'},
        kcal: {type: 'integer', description: 'kcal PAR PORTION'},
        proteines: {type: 'integer', description: 'Grammes de proteines PAR PORTION'},
        utilise: {type: 'array', items: {type: 'string'}, description: 'Produits reconnus que la recette utilise'},
        acheter: {type: 'array', items: {type: 'string'}, description: 'Ingredients absents a acheter (0 a 2), hors basiques'},
        ingredients: {type: 'array', items: {
          type: 'object',
          properties: {nom: {type: 'string'}, quantite: {type: 'string'}},
          required: ['nom', 'quantite'], additionalProperties: false
        }},
        etapes: {type: 'array', items: {type: 'string'}}
      },
      required: ['nom', 'minutes', 'kcal', 'proteines', 'utilise', 'acheter', 'ingredients', 'etapes'], additionalProperties: false
    }},
    remarque: {type: 'string', description: 'Une phrase : ce qui etait illisible ou une astuce anti-gaspi'}
  },
  required: ['ingredients', 'recettes', 'remarque'], additionalProperties: false
};
var FRIGO_SYSTEME = 'Tu aides a cuisiner avec ce qu\'il y a deja a la maison, pour ne rien gaspiller. A partir des photos ' +
  'd\'un frigo, d\'un placard ou d\'un plan de travail et/ou d\'une liste tapee, liste les produits alimentaires que tu reconnais ' +
  'avec une bonne certitude (ne devine pas ce qui est illisible ou cache). Propose ensuite 3 recettes simples, de tous les jours, ' +
  'nettement differentes, qui utilisent surtout ces produits, en priorite ceux qui se gardent peu (legumes et fruits frais, viande, ' +
  'poisson, produits laitiers, restes). Consideres comme toujours disponibles : sel, poivre, huile, vinaigre, epices et herbes seches ' +
  'courantes, eau. Tout autre ingredient manquant va dans acheter (au plus 2 par recette, idealement aucun). Les quantites des ' +
  'ingredients sont pour le nombre de personnes demande ; kcal et proteines sont PAR PORTION, matieres grasses de cuisson comprises. ' +
  'Etapes courtes et concretes (4 a 8), sans repeter les quantites. Respecte strictement les contraintes alimentaires donnees. ' +
  'Reponds en francais. Si aucune nourriture n\'est visible ni listee, renvoie ingredients et recettes vides et explique-le dans remarque.';

var OBJECTIF_TXT_ = {'perte-gras': 'perte de gras (plats riches en proteines et en legumes, peu gras)', 'maintien': 'maintien du poids',
  'prise-muscle': 'prise de muscle (plats riches en proteines)'};

function recettesFrigo_(photos, texte, personnes, deja) {
  deja = (Array.isArray(deja) ? deja : []).map(function (x) { return String(x).trim().slice(0, 80); }).filter(Boolean).slice(0, 12);
  texte = String(texte || '').trim().slice(0, 400);
  photos = (Array.isArray(photos) ? photos : []).filter(function (p) { return p && p.data; }).slice(0, FRIGO_MAX_PHOTOS);
  if (!texte && !photos.length) throw new Error('prenez une photo ou listez vos produits');
  var total = 0;
  photos.forEach(function (p) {
    if (!/^image\/(jpeg|png|webp)$/.test(String(p.type))) throw new Error('format de photo non pris en charge');
    total += String(p.data).length;
  });
  if (total > 12000000) throw new Error('photos trop lourdes');
  personnes = Math.max(1, Math.min(6, Math.round(Number(personnes) || 1)));
  var sp = PropertiesService.getScriptProperties();
  var cleGemini = sp.getProperty('GEMINI_API_KEY'), cle = sp.getProperty('ANTHROPIC_API_KEY');
  if (!cleGemini && !cle) throw new Error('IA non configuree (cle GEMINI_API_KEY absente du script)');
  var db = loadDb(), prof = db.profile, r = db.restrictions;
  var cible = prof && prof.calories ? targetKcalFor(prof, estActif_(prof, 'diner') ? 'diner' : 'dejeuner') : 650;
  var contraintes = [];
  if (r.regime && r.regime !== 'omnivore') contraintes.push('regime ' + r.regime);
  if (r.allergenes.length) contraintes.push('allergies : ' + r.allergenes.join(', '));
  if (r.exclus.length) contraintes.push('a eviter : ' + r.exclus.join(', '));
  var consigne = 'Recettes pour ' + personnes + ' personne' + (personnes > 1 ? 's' : '') + '. Vise environ ' + cible +
    ' kcal par portion. Objectif : ' + (OBJECTIF_TXT_[prof && prof.objectif] || 'equilibre') + '. ' +
    (contraintes.length ? 'Contraintes : ' + contraintes.join(' ; ') + '. ' : '') +
    (texte ? 'Produits disponibles en plus des photos : ' + texte + '. ' : '') +
    (deja.length ? 'Propose d\'autres idees que : ' + deja.join(' ; ') + '.' : '');
  var n = compteIa_(sp), res;
  var opts = {systeme: FRIGO_SYSTEME, schema: FRIGO_SCHEMA, max: 8000, reflexion: 'low', repli: 'tapez vos produits'};
  if (cleGemini) {
    var entree = photos.map(function (p) { return {type: 'image', data: p.data, mime_type: p.type}; });
    entree.push({type: 'text', text: consigne});
    res = appelGeminiEntree_(cleGemini, entree, opts);
  } else {
    var contenu = photos.map(function (p) { return {type: 'image', source: {type: 'base64', media_type: p.type, data: p.data}}; });
    contenu.push({type: 'text', text: consigne});
    res = appelClaudeContenu_(cle, contenu, opts);
  }
  return nettoieFrigo_(res, personnes, cible, IA_MAX_JOUR - n - 1);
}

function nettoieFrigo_(r, personnes, cible, restant) {
  r = r || {};
  var txt = function (v, n) { return String(v == null ? '' : v).trim().slice(0, n); };
  var liste = function (a, max, n) { return (Array.isArray(a) ? a : []).map(function (x) { return txt(x, n); }).filter(Boolean).slice(0, max); };
  var ent = function (v, max) { return Math.max(0, Math.min(max, Math.round(Number(v) || 0))); };
  return {
    ingredients: liste(r.ingredients, 60, 60),
    recettes: (Array.isArray(r.recettes) ? r.recettes : []).slice(0, 4).map(function (x) {
      x = x || {};
      return {
        nom: txt(x.nom, 80) || 'Recette',
        minutes: ent(x.minutes, 600),
        kcal: ent(x.kcal, 3000),
        proteines: ent(x.proteines, 300),
        utilise: liste(x.utilise, 20, 60),
        acheter: liste(x.acheter, 4, 60),
        ingredients: (Array.isArray(x.ingredients) ? x.ingredients : []).slice(0, 25).map(function (i) {
          return {nom: txt(i && i.nom, 60), quantite: txt(i && i.quantite, 40)};
        }).filter(function (i) { return i.nom; }),
        etapes: liste(x.etapes, 12, 300)
      };
    }).filter(function (x) { return x.etapes.length || x.ingredients.length; }),
    remarque: txt(r.remarque, 300),
    personnes: personnes,
    cible: cible,
    restant: restant
  };
}

function lienP2_() {
  var k = PropertiesService.getScriptProperties().getProperty('API_KEY_2');
  return k ? APP_URL + '#k=' + k : '';
}

function snapshotP2_(db, s) {
  var q = (db.partage && db.partage.profil2) || {};
  var week = {};
  for (var k in db.week) week[k] = db.week[k];
  week.extras = db.week.extras2 || {};
  week.etat = db.week.etat2 || {};
  week.sport = {};
  delete week.extras2; delete week.etat2;
  var fac = {};
  Object.keys(s.sportFacteurs || {}).forEach(function (j) { fac[j] = {facteur: s.sportFacteurs[j].facteur, extra: 0}; });
  s.week = week;
  s.sportFacteurs = fac; // pour les quantites a cuisiner (part du user comprise), sans son journal
  s.profile = {calories: calories2_(db) || db.profile.calories, proteinPct: db.profile.proteinPct, carbPct: db.profile.carbPct,
    fatPct: db.profile.fatPct, objectif: q.objectif || 'maintien', repas: db.profile.repas, nouveautes: db.profile.nouveautes,
    stats: {sexe: q.sexe || 'femme', age: q.age || null, poids: q.poids || null, taille: q.taille || null, activite: q.activite || 'modere'}};
  s.poidsHistory = [];
  s.activityLog = [];
  s.sportHabits = {};
  s.calendar = null;
  s.notifs = null;
  s.pushCount = 0;
  s.lienP2 = '';
  if (s.suivante) {
    var sv = {};
    for (var k2 in s.suivante) sv[k2] = s.suivante[k2];
    sv.sport = {}; sv.extras = s.suivante.extras2 || {}; sv.etat = s.suivante.etat2 || {}; delete sv.extras2; delete sv.etat2;
    s.suivante = sv;
  }
  var fs = {};
  Object.keys(s.facteursSuivante || {}).forEach(function (j) { fs[j] = {facteur: s.facteursSuivante[j].facteur, extra: 0}; });
  s.facteursSuivante = fs;
  s.moi = 'p2';
  return s;
}

function snapshotProprietaire_(db) {
  return {
    profile: db.profile,
    schedule: db.schedule,
    recipes: RECIPES,
    horsRestrictions: RECIPES.filter(function (r) { return !recipeAllowed(r, db.restrictions); }).map(function (r) { return r.id; }),
    week: db.week,
    poidsHistory: db.poidsHistory || [],
    activityLog: db.activityLog || [],
    restrictions: db.restrictions,
    compat: compatCounts_(db.restrictions, db.profile, db.gouts),
    gouts: db.gouts || {},
    calendar: db.calendar,
    notifs: db.notifs,
    sportHabits: db.sportHabits,
    sportFacteurs: sportFacteurs_(db),
    partage: db.partage,
    calories2: calories2_(db),
    ratio2: ratio2_(db),
    today: JOURS[todayIndex_()],
    pushCount: db.push.subs.length,
    vapid: vapidPublic_(),
    lienP2: lienP2_(),
    ia: !!(PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY') ||
      PropertiesService.getScriptProperties().getProperty('ANTHROPIC_API_KEY')), // boutons IA seulement si une cle existe
    suivante: db.nextWeek || null,
    facteursSuivante: surSuivante_(db, function () { return sportFacteurs_(db); }) || {},
    absences: absencesFutures_(db),
    moi: 'moi'
  };
}
function absencesFutures_(db) {
  var out = {}, abs = db.absences || {};
  Object.keys(abs).forEach(function (d) { if (d >= db.week.weekStart) out[d] = abs[d]; });
  return out;
}

// ---------------------------------------------------------------------------
// Storage (Drive JSON file)
// ---------------------------------------------------------------------------
// Le fichier est retrouve par son identifiant (memorise) plutot que cherche par nom a chaque appel :
// une recherche Drive coute ~1 s. Et on n'ecrit pas un contenu identique a celui lu.
var DB_FILE_ = null, DB_TXT_ = null;
function getDbFile() {
  if (DB_FILE_) return DB_FILE_;
  var sp = PropertiesService.getScriptProperties(), id = sp.getProperty('DB_FILE_ID');
  if (id) {
    try { var f = DriveApp.getFileById(id); if (!f.isTrashed()) return (DB_FILE_ = f); } catch (err) {}
  }
  var folders = DriveApp.getFoldersByName(DB_FOLDER_NAME);
  var folder = folders.hasNext() ? folders.next() : DriveApp.createFolder(DB_FOLDER_NAME);
  var files = folder.getFilesByName(DB_FILE_NAME);
  var file = files.hasNext() ? files.next() : folder.createFile(DB_FILE_NAME, JSON.stringify(defaultDb()), MimeType.PLAIN_TEXT);
  sp.setProperty('DB_FILE_ID', file.getId());
  return (DB_FILE_ = file);
}

// Poids plausible pour un adulte. Le 01/12, un Raccourci mal monte a envoye 7,29e31 kg : la pesee
// est refusee a l'entree, et une valeur absurde deja enregistree est retiree (calories recalculees).
var POIDS_MIN = 25, POIDS_MAX = 350;
// « 2026-12-11 » ou « 2026-12-11T07:12:00+01:00 » -> « 2026-12-11 » (date locale de l'iPhone) ; sinon null
function jourIso_(v) { var m = /^(\d{4}-\d{2}-\d{2})(?:$|[T ])/.exec(typeof v === 'string' ? v.trim() : ''); return m ? m[1] : null; }
function poidsOk_(p) { return typeof p === 'number' && p >= POIDS_MIN && p <= POIDS_MAX; }
function purgePoids_(db) {
  var avant = db.poidsHistory.length;
  db.poidsHistory = db.poidsHistory.filter(function (e) { return e && poidsOk_(e.poids); });
  var st = db.profile && db.profile.stats;
  if (!st || (db.poidsHistory.length === avant && (st.poids == null || poidsOk_(st.poids)))) return;
  st.poids = db.poidsHistory.length ? db.poidsHistory[db.poidsHistory.length - 1].poids : null;
  var recalc = st.poids ? recalcCalories(db.profile) : null;
  if (recalc) {
    db.profile.calories = recalc.calories;
    db.profile.proteinPct = recalc.proteinPct;
    db.profile.carbPct = recalc.carbPct;
    db.profile.fatPct = recalc.fatPct;
  }
}

function loadDb() {
  var file = getDbFile();
  var text = file.getBlob().getDataAsString();
  DB_TXT_ = text;
  var db;
  try { db = JSON.parse(text); } catch (err) { db = defaultDb(); }
  if (!db.profile) db.profile = defaultDb().profile;
  if (!db.schedule) db.schedule = defaultDb().schedule;
  if (!db.poidsHistory) db.poidsHistory = [];
  purgePoids_(db);
  if (!db.activityLog) db.activityLog = [];
  db.restrictions = normalizeRestrictions(db.restrictions);
  if (!db.calendar) db.calendar = {auto: false};
  if (!db.push || !Array.isArray(db.push.subs)) db.push = {subs: []};
  db.notifs = normalizeNotifs(db.notifs);
  db.sportHabits = normalizeSportHabits(db.sportHabits);
  db.partage = normalizePartage(db.partage);
  if (SUR_SUIVANTE_) {
    var vise = SUR_SUIVANTE_;
    SUR_SUIVANTE_ = ''; // les lectures suivantes (getSnapshot...) voient la vraie semaine
    ensureWeek(db, false);
    if (db.week.weekStart !== vise) {
      if (!db.nextWeek || db.nextWeek.weekStart !== vise) throw new Error('la semaine suivante n\'est plus prevue');
      db.courante_ = db.week;
      db.week = db.nextWeek;
    }
  }
  return db;
}

function saveDb(db) {
  if (db.courante_) { db.week = db.courante_; delete db.courante_; } // fin d'une action sur la semaine suivante
  var text = JSON.stringify(db);
  if (text === DB_TXT_) return; // rien de change : pas d'ecriture Drive
  getDbFile().setContent(text);
  DB_TXT_ = text;
}

// ---------------------------------------------------------------------------
// Dates (heure de Luxembourg, quel que soit le fuseau du projet Apps Script)
// ---------------------------------------------------------------------------
function todayIso_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'); }
// 0 = lundi ... 6 = dimanche
function todayIndex_() { return Number(Utilities.formatDate(new Date(), TZ, 'u')) - 1; }
function addDaysIso_(iso, n) {
  var d = new Date(iso + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// ---------------------------------------------------------------------------
// Agenda Google -> temps de cuisine par jour
// Minutes libres dans la fenetre ou l'on cuisine (soiree en semaine, journee le week-end),
// sur tous les agendas affiches dans Google Agenda. Evenements « toute la journee » et
// invitations refusees ignores.
// ---------------------------------------------------------------------------
var CAL_FENETRES = {semaine: ['17:30', '21:30'], weekend: ['10:00', '21:30']};
var CAL_SEUILS = {long: 150, normal: 60}; // minutes libres : >= 150 batch, >= 60 normal, sinon rapide

function tempsPourMinutes_(libres) {
  return libres >= CAL_SEUILS.long ? 'long' : (libres >= CAL_SEUILS.normal ? 'normal' : 'rapide');
}

function minutesOccupees_(intervals) {
  intervals = intervals.filter(function (x) { return x[1] > x[0]; }).sort(function (a, b) { return a[0] - b[0]; });
  var total = 0, cur = null;
  intervals.forEach(function (x) {
    if (!cur || x[0] > cur[1]) { if (cur) total += cur[1] - cur[0]; cur = [x[0], x[1]]; }
    else if (x[1] > cur[1]) cur[1] = x[1];
  });
  if (cur) total += cur[1] - cur[0];
  return total / 60000;
}

function calendarWeek_(weekStartIso) {
  var debutSemaine = Utilities.parseDate(weekStartIso + ' 00:00', TZ, 'yyyy-MM-dd HH:mm');
  var finSemaine = Utilities.parseDate(addDaysIso_(weekStartIso, 7) + ' 00:00', TZ, 'yyyy-MM-dd HH:mm');
  var events = [];
  CalendarApp.getAllCalendars().forEach(function (c) {
    if (c.isHidden() || !c.isSelected()) return;
    c.getEvents(debutSemaine, finSemaine).forEach(function (ev) {
      if (ev.isAllDayEvent()) return;
      var statut = null;
      try { statut = ev.getMyStatus(); } catch (err) {}
      if (statut === CalendarApp.GuestStatus.NO) return;
      events.push([ev.getStartTime().getTime(), ev.getEndTime().getTime()]);
    });
  });
  var schedule = {}, detail = {};
  JOURS.forEach(function (jour, i) {
    var iso = addDaysIso_(weekStartIso, i);
    var f = i >= 5 ? CAL_FENETRES.weekend : CAL_FENETRES.semaine;
    var a = Utilities.parseDate(iso + ' ' + f[0], TZ, 'yyyy-MM-dd HH:mm').getTime();
    var b = Utilities.parseDate(iso + ' ' + f[1], TZ, 'yyyy-MM-dd HH:mm').getTime();
    var busy = events.map(function (e) { return [Math.max(e[0], a), Math.min(e[1], b)]; });
    var libres = Math.max(0, Math.round((b - a) / 60000 - minutesOccupees_(busy)));
    schedule[jour] = tempsPourMinutes_(libres);
    detail[jour] = {date: iso, libres: libres, fenetre: f[0] + '-' + f[1]};
  });
  return {schedule: schedule, detail: detail};
}

// Applique l'agenda aux jours >= fromIdx de la semaine en cours : seuls les jours dont le temps
// de cuisine change voient leurs repas recalcules (les jours passes ne bougent jamais).
function applyCalendar_(db, fromIdx) {
  var cal = calendarWeek_(db.week.weekStart);
  db.calendar.detail = cal.detail;
  db.calendar.weekStart = db.week.weekStart;
  db.calendar.at = new Date().toISOString();
  db.calendar.erreur = '';
  var changes = [];
  JOURS.forEach(function (jour, i) {
    if (i < fromIdx || db.week.schedule[jour] === cal.schedule[jour]) return;
    db.week.schedule[jour] = cal.schedule[jour];
    slotsActifs_(db.profile).forEach(function (slot) { regenSlot_(db, jour, slot.key); });
    changes.push(jour);
  });
  if (changes.length) rebuildList_(db);
  db.calendar.changes = changes;
  return changes;
}

// ---------------------------------------------------------------------------
// Notifications (Web Push vers l'app ecran d'accueil de l'iPhone), meme mecanique que le portail
// de revisions : le push ne porte aucun contenu (pas de chiffrement), le service worker demande le
// texte avec l'identifiant du telephone (doGet ?push=<sid>). Seule la signature VAPID (ES256) est
// calculee ici, en JavaScript pur.
// ---------------------------------------------------------------------------
var PUSH_HOSTS = /^https:\/\/([\w-]+\.)*(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)\//;

// Texte de la derniere notification, pour un telephone abonne (pas de donnee sensible : noms de recettes).
function pushMessage_(sid) {
  var db = loadDb();
  if (!db.push.subs.some(function (x) { return x.sid === sid; })) return {};
  var m = JSON.parse(PropertiesService.getScriptProperties().getProperty('PUSH_MSG') || '{}');
  return m.at && Date.now() - m.at < 86400000 ? m : {};
}

// Envoie msg a tous les abonnements (ou seulement `only`) ; un abonnement que le service de push
// dit disparu (404/410) est retire. Le db est modifie, a l'appelant de le sauver.
function pushAll_(db, msg, only) {
  PropertiesService.getScriptProperties().setProperty('PUSH_MSG', JSON.stringify({title: msg.title, body: msg.body, at: Date.now()}));
  var res = {sent: 0, gone: 0, failed: 0};
  db.push.subs = db.push.subs.filter(function (s) {
    if (only && s.sid !== only) return true;
    var code = 0;
    try {
      var r = UrlFetchApp.fetch(s.endpoint, {method: 'post', payload: '', muteHttpExceptions: true,
        headers: {TTL: '43200', Urgency: 'normal', Authorization: vapidHeader_(s.endpoint)}});
      code = r.getResponseCode();
      if (code >= 300) console.warn('push ' + code + ' ' + r.getContentText().slice(0, 200));
    } catch (err) { console.warn('push ' + err); }
    if (code === 404 || code === 410) { res.gone++; return false; }
    if (code >= 200 && code < 300) { res.sent++; s.ok = new Date().toISOString(); s.fails = 0; }
    else { res.failed++; s.fails = (s.fails || 0) + 1; }
    return true;
  });
  return res;
}

// ---------- Rappels : vers 8h et vers 19h (declencheurs poses par `installer`) ----------
function rappels() {
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var db = loadDb();
    var soir = Number(Utilities.formatDate(new Date(), TZ, 'H')) >= 12;
    var idx = todayIndex_();
    ensureWeek(db, false);
    var parts = [];
    if (!soir) {
      var s = db.week.sport[JOURS[idx]];
      if (db.notifs.sport && s && s.statut === 'prevu') {
        parts.push(seanceTxt_(s.type) + ' prévue aujourd\'hui (' + s.dureeMin + ' min) : confirmez ou annulez dans l\'app.');
      }
      if (idx === 0 && db.notifs.courses) parts.push(coursesText_(db));
      if (db.notifs.pesee && !peseeRecente_(db, 3)) parts.push('Pas de pesée depuis 3 jours : pensez à vous peser.');
    } else {
      // l'agenda a pu changer depuis lundi : on recale les jours a partir de demain
      if (db.calendar.auto) { try { applyCalendar_(db, idx + 1); } catch (err) { db.calendar.erreur = String(err).slice(0, 200); } }
      if (db.notifs.demain && idx < 6) parts.push(demainText_(db, JOURS[idx + 1]));
    }
    parts = parts.filter(Boolean);
    if (parts.length && db.push.subs.length) {
      Logger.log(parts.join(' ') + ' -> ' + JSON.stringify(pushAll_(db, {title: 'Coach Nutrition', body: parts.join(' ')})));
    } else {
      Logger.log('rien a envoyer');
    }
    saveDb(db);
  } finally {
    lock.releaseLock();
  }
}

function coursesText_(db) {
  var list = db.week.shoppingList;
  var reste = list.items.filter(function (it) { return !list.checked[it.key]; }).length;
  return 'Nouvelle semaine : planning prêt, ' + reste + ' article' + (reste > 1 ? 's' : '') + ' sur la liste de courses.';
}

function peseeRecente_(db, jours) {
  var last = db.poidsHistory.length ? db.poidsHistory[db.poidsHistory.length - 1].date : '';
  return last >= addDaysIso_(todayIso_(), 1 - jours);
}

function demainText_(db, jour) {
  var day = db.week.plan[jour];
  if (!day) return '';
  var dj = day['dejeuner'], dn = day['diner'];
  var bouts = [];
  if (dj) bouts.push('déjeuner ' + dj.nom);
  if (dn) bouts.push('dîner ' + dn.nom + ' (' + dn.minutes + ' min)');
  if (!bouts.length) return '';
  var txt = 'Demain : ' + bouts.join(', ') + '.';
  var sp = db.week.sport[jour], f = sportFacteurs_(db)[jour];
  if (sp && f) txt += ' ' + seanceTxt_(sp.type) + ' (' + sp.dureeMin + ' min) : portions ×' + String(f.facteur).replace('.', ',') + '.';
  if (db.week.schedule[jour] === 'long') txt += ' Journée batch : prévoyez du temps pour cuisiner.';
  return txt;
}

// ---------- VAPID (RFC 8292) : un JWT signe en ES256 sur P-256 ----------
var P256_ = null;
function p256_() {
  return P256_ = P256_ || {
    p: BigInt('0xffffffff00000001000000000000000000000000ffffffffffffffffffffffff'),
    n: BigInt('0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551'),
    a: BigInt(-3),
    G: [BigInt('0x6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296'), BigInt('0x4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5')]
  };
}
function mod_(a, m) { var r = a % m; return r < BigInt(0) ? r + m : r; }
function inv_(a, m) {  // Euclide etendu
  var t = BigInt(0), nt = BigInt(1), r = m, nr = mod_(a, m);
  while (nr !== BigInt(0)) { var q = r / nr; var x = t - q * nt; t = nt; nt = x; x = r - q * nr; r = nr; nr = x; }
  return mod_(t, m);
}
function ecAdd_(P, Q) {
  var p = p256_().p, l;
  if (!P) return Q;
  if (!Q) return P;
  if (P[0] === Q[0]) {
    if (mod_(P[1] + Q[1], p) === BigInt(0)) return null;
    l = mod_((BigInt(3) * P[0] * P[0] + p256_().a) * inv_(BigInt(2) * P[1], p), p);
  } else l = mod_((Q[1] - P[1]) * inv_(Q[0] - P[0], p), p);
  var x = mod_(l * l - P[0] - Q[0], p);
  return [x, mod_(l * (P[0] - x) - P[1], p)];
}
function ecMul_(k, P) {
  var R = null, A = P;
  while (k > BigInt(0)) { if (k & BigInt(1)) R = ecAdd_(R, A); A = ecAdd_(A, A); k >>= BigInt(1); }
  return R;
}
function toBytes_(x) { var h = x.toString(16).padStart(64, '0'), b = []; for (var i = 0; i < 64; i += 2) b.push(parseInt(h.slice(i, i + 2), 16)); return b; }
function fromBytes_(b) { return BigInt('0x' + b.map(function (x) { return ((x + 256) % 256).toString(16).padStart(2, '0'); }).join('')); }
function b64u_(bytes) { return Utilities.base64EncodeWebSafe(bytes.map(function (x) { return x > 127 ? x - 256 : x; })).replace(/=+$/, ''); }
function randScalar_() {  // 3 UUID aleatoires (122 bits chacun), reduits mod n
  var h = '';
  for (var i = 0; i < 3; i++) h += Utilities.getUuid().replace(/-/g, '');
  return mod_(BigInt('0x' + h), p256_().n - BigInt(1)) + BigInt(1);
}
function vapidKeys_() {
  var sp = PropertiesService.getScriptProperties();
  var d = sp.getProperty('VAPID_D');
  if (!d) {
    var k = randScalar_(), Q = ecMul_(k, p256_().G);
    d = k.toString(16);
    sp.setProperties({VAPID_D: d, VAPID_PUB: b64u_([4].concat(toBytes_(Q[0]), toBytes_(Q[1])))});
  }
  return {d: BigInt('0x' + d), pub: sp.getProperty('VAPID_PUB')};
}
function es256_(input, d) {
  var z = fromBytes_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, input, Utilities.Charset.UTF_8));
  var n = p256_().n;
  for (;;) {
    var k = randScalar_(), R = ecMul_(k, p256_().G), r = mod_(R[0], n);
    if (r === BigInt(0)) continue;
    var s = mod_(inv_(k, n) * (z + r * d), n);
    if (s !== BigInt(0)) return toBytes_(r).concat(toBytes_(s));
  }
}
function vapidHeader_(endpoint) {
  var key = vapidKeys_(), aud = /^https:\/\/[^/]+/.exec(endpoint)[0];
  var enc = function (o) { return b64u_(Utilities.newBlob(JSON.stringify(o)).getBytes()); };
  var head = enc({typ: 'JWT', alg: 'ES256'}) + '.' + enc({aud: aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: APP_URL});
  return 'vapid t=' + head + '.' + b64u_(es256_(head, key.d)) + ', k=' + key.pub;
}
function vapidPublic_() { return PropertiesService.getScriptProperties().getProperty('VAPID_PUB') || ''; }

// A lancer UNE fois depuis l'editeur (et accepter les autorisations) AVANT de deployer :
// cles VAPID, rappels vers 8h et 19h, autorisation de lecture de l'agenda.
function installer() {
  vapidKeys_();
  CalendarApp.getAllCalendars();
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'rappels') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('rappels').timeBased().everyDays(1).atHour(8).nearMinute(0).inTimezone(TZ).create();
  ScriptApp.newTrigger('rappels').timeBased().everyDays(1).atHour(19).nearMinute(0).inTimezone(TZ).create();
  Logger.log('Installe : rappels vers 8h et 19h, agenda autorise, cle de notification prete.');
}
