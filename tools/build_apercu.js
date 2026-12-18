// Construit l'aperçu artefact de Coach Nutrition : la vraie page + le vrai Code.gs exécuté dans la
// page (stubs Apps Script, base dans le localStorage du visiteur), données fictives.
// usage : node build_apercu.js <repo> <sortie.html>
const fs = require("fs"), path = require("path");
const REPO = process.argv[2], OUT = process.argv[3];
// fins de ligne Windows (CRLF, apres un git revert par exemple) ramenees a LF
const lf = s => s.replace(/\r\n/g, "\n");
let page = lf(fs.readFileSync(path.join(REPO, "index.html"), "utf8"));
const code = lf(fs.readFileSync(path.join(REPO, "apps-script/Code.gs"), "utf8"));
const rep = (a, b) => { if (page.split(a).length !== 2) throw new Error("introuvable : " + a.slice(0, 60)); page = page.replace(a, b); };

// squelette fourni par l'artefact
page = page.replace(/<!doctype html>\s*<html[^>]*>\s*<head>\s*/i, "")
  .replace(/<link rel="manifest"[^>]*>\s*<link rel="apple-touch-icon"[^>]*>\s*/, "")
  .replace(/<\/head>\s*<body>/, "")
  .replace(/<\/body>\s*<\/html>\s*$/, "");
rep("<title>Coach Nutrition</title>", '<title>Coach Nutrition</title>\n<meta name="claude:viewport-fit-sides" content="cover">');
rep("var KEY = localStorage.getItem('cn-key');", "var KEY = 'demo';");
rep("if ('serviceWorker' in navigator) {\n  window.addEventListener('load'", "if (false) {\n  window.addEventListener('load'");
rep("function pushSupported() { return", "function pushSupported() { return false && ");
// bandeau démo
rep("<style>", `<style>
  .demo-bar{background:#fff4d6;color:#5a4300;font-size:0.78rem;padding:6px max(16px, env(safe-area-inset-right,0px)) 6px max(16px, env(safe-area-inset-left,0px));text-align:center;}
  .demo-bar button{font:inherit;border:0;background:none;color:inherit;text-decoration:underline;cursor:pointer;padding:0 0 0 6px;}`);

const backend = `<script>
// ===== Aperçu : backend Apps Script simulé dans la page (données fictives) =====
(function(){
  var TZ_ = 'Europe/Luxembourg';
  function lit(k){ try { return localStorage.getItem(k); } catch(e){ return null; } }
  function ecrit(k, v){ try { localStorage.setItem(k, v); } catch(e){} }
  var parts = function(d, tz){ var o = {}; new Intl.DateTimeFormat('en-GB', {timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short'}).formatToParts(d).forEach(function(p){ o[p.type] = p.value; }); return o; };
  var offset = function(t, tz){ var p = parts(new Date(t), tz); return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) - Math.floor(t / 60000) * 60000; };
  var Utilities = {
    formatDate: function(d, tz, f){ var p = parts(d, tz);
      if (f === 'yyyy-MM-dd') return p.year + '-' + p.month + '-' + p.day;
      if (f === 'u') return String(['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].indexOf(p.weekday) + 1);
      if (f === 'H') return String(+p.hour);
      throw new Error('format ' + f); },
    parseDate: function(s, tz){ var m = /^(\\d{4})-(\\d{2})-(\\d{2}) (\\d{2}):(\\d{2})$/.exec(s); var g = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]); var t = g - offset(g, tz); t = g - offset(t, tz); return new Date(t); },
    DigestAlgorithm: {SHA_256: 'sha256'}, Charset: {UTF_8: 'utf8'},
    computeDigest: function(){ return new Array(32).fill(0); },
    base64EncodeWebSafe: function(b){ return btoa(String.fromCharCode.apply(null, b.map(function(x){ return (x + 256) % 256; }))).replace(/\\+/g, '-').replace(/\\//g, '_'); },
    sleep: function(){},
    getUuid: function(){ return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c){ var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }); },
    newBlob: function(s){ return {getBytes: function(){ return Array.from(new TextEncoder().encode(s)).map(function(x){ return x > 127 ? x - 256 : x; }); }}; }
  };
  var props = JSON.parse(lit('cn-demo-props') || 'null') || {API_KEY: 'demo', GEMINI_API_KEY: 'demo', ANTHROPIC_API_KEY: 'demo'};
  var saveProps = function(){ ecrit('cn-demo-props', JSON.stringify(props)); };
  var PropertiesService = {getScriptProperties: function(){ return {
    getProperty: function(k){ return props[k] || null; }, setProperty: function(k, v){ props[k] = String(v); saveProps(); },
    deleteProperty: function(k){ delete props[k]; saveProps(); }, setProperties: function(o){ Object.assign(props, o); saveProps(); } }; }};
  var dbText = lit('cn-demo-db');
  var file = {getBlob: function(){ return {getDataAsString: function(){ return dbText; }}; }, setContent: function(s){ dbText = s; ecrit('cn-demo-db', s); }, getId: function(){ return 'f1'; }, isTrashed: function(){ return false; }};
  var DriveApp = {
    getFoldersByName: function(){ return {hasNext: function(){ return true; }, next: function(){ return {
      getFilesByName: function(){ return {hasNext: function(){ return dbText != null; }, next: function(){ return file; }}; },
      createFile: function(n, s){ file.setContent(s); return file; } }; }}; },
    createFolder: function(){ return null; }, getFileById: function(){ return file; }
  };
  var CalendarApp = {GuestStatus: {NO: 'NO', YES: 'YES', OWNER: 'OWNER'}, getAllCalendars: function(){ return []; }};
  // Réponse d'IA fictive : un plat décomposé, pour voir l'écran d'estimation
  function fauxIa(texte){
    var nom = (texte || 'Plat en photo').replace(/^\\s+|\\s+$/g, '');
    return {nom: nom.charAt(0).toUpperCase() + nom.slice(1), elements: [
      {nom: 'Féculent (pâtes, riz ou pain)', quantite: '200 g cuit', kcal: 310, proteines: 10},
      {nom: 'Viande ou poisson', quantite: '120 g', kcal: 200, proteines: 30},
      {nom: 'Légumes', quantite: '100 g', kcal: 30, proteines: 2},
      {nom: 'Huile ou sauce', quantite: '1 c. à soupe', kcal: 90, proteines: 0}],
      kcal: 630, proteines: 42, confiance: 'moyenne', remarque: 'Aperçu : estimation fictive. Dans la vraie app, c\\'est l\\'IA qui décompose votre plat.'};
  }
  // Recettes fictives pour l'écran Frigo et placard
  function fauxFrigo(){
    return {ingredients: ['Courgettes', 'Œufs', 'Feta', 'Tomates cerises', 'Riz', 'Yaourt nature', 'Poulet'],
      recettes: [
        {nom: 'Omelette courgette-feta', minutes: 15, kcal: 420, proteines: 28, utilise: ['Courgettes', 'Œufs', 'Feta'], acheter: [],
          ingredients: [{nom: 'Œufs', quantite: '3'}, {nom: 'Courgette', quantite: '1'}, {nom: 'Feta', quantite: '50 g'}, {nom: 'Huile d\\'olive', quantite: '1 c. à café'}],
          etapes: ['Couper la courgette en fines rondelles.', 'La faire dorer 5 min à la poêle avec l\\'huile.', 'Battre les œufs, verser sur la courgette.', 'Émietter la feta, couvrir et cuire 4 min à feu doux.']},
        {nom: 'Riz sauté au poulet et tomates', minutes: 20, kcal: 610, proteines: 41, utilise: ['Riz', 'Poulet', 'Tomates cerises'], acheter: ['Sauce soja'],
          ingredients: [{nom: 'Riz cuit', quantite: '200 g'}, {nom: 'Poulet', quantite: '150 g'}, {nom: 'Tomates cerises', quantite: '10'}],
          etapes: ['Couper le poulet en dés.', 'Le saisir 6 min à la poêle.', 'Ajouter le riz et les tomates coupées en deux.', 'Faire sauter 5 min, assaisonner.']},
        {nom: 'Bol poulet, yaourt et légumes', minutes: 15, kcal: 480, proteines: 45, utilise: ['Poulet', 'Yaourt nature', 'Courgettes'], acheter: [],
          ingredients: [{nom: 'Poulet', quantite: '150 g'}, {nom: 'Yaourt nature', quantite: '1'}, {nom: 'Courgette', quantite: '½'}],
          etapes: ['Griller le poulet.', 'Râper la courgette.', 'Mélanger le yaourt avec sel, poivre et herbes.', 'Assembler le bol.']}],
      remarque: 'Aperçu : recettes fictives. Dans la vraie app, l\\'IA regarde vos photos.'};
  }
  var UrlFetchApp = {fetch: function(u, o){
    var t = '';
    try { var b = JSON.parse(o.payload); t = JSON.stringify(b).match(/"text":"((?:[^"\\\\]|\\\\.)*)"/g).pop().slice(8, -1); } catch(e){}
    t = t.replace(/^.*?Repas : /, '');
    var j = JSON.stringify(/frigo/.test(o.payload) ? fauxFrigo() : fauxIa(t));
    var corps = /generativelanguage/.test(u)
      ? {candidates: [{content: {parts: [{text: j}]}, finishReason: 'STOP'}], steps: [{type: 'model_output', content: [{type: 'text', text: j}]}], output_text: j}
      : {content: [{type: 'text', text: j}], stop_reason: 'end_turn'};
    return {getResponseCode: function(){ return 200; }, getContentText: function(){ return JSON.stringify(corps); }};
  }};
  var ScriptApp = {getProjectTriggers: function(){ return []; }, deleteTrigger: function(){}, newTrigger: function(){ var c = {timeBased: function(){ return c; }, everyDays: function(){ return c; }, atHour: function(){ return c; }, nearMinute: function(){ return c; }, inTimezone: function(){ return c; }, create: function(){} }; return c; }};
  var ContentService = {createTextOutput: function(s){ return {s: s, setMimeType: function(){ return this; }}; }, MimeType: {JSON: 'json'}};
  var MimeType = {PLAIN_TEXT: 'text/plain'}, Logger = {log: function(){}};
  var LockService = {getScriptLock: function(){ return {waitLock: function(){}, releaseLock: function(){}}; }};
  var console = {log: function(){}, warn: function(){}};
@@CODE@@
  ;
  var appel = function(fn, args){ return JSON.parse(doPost({postData: {contents: JSON.stringify({key: 'demo', fn: fn, args: args || []})}}).s); };
  if (dbText == null) {
    // Données fictives : un foyer de 2, dîners ensemble et déjeuners du week-end
    appel('saveProfile', [{calories: 2100, proteinPct: 35, carbPct: 35, fatPct: 30, objectif: 'perte-gras', stats: {sexe: 'homme', age: 35, poids: 82, taille: 180, activite: 'modere'}}]);
    var hab = {};
    ['lundi','mardi','mercredi','jeudi','vendredi','samedi','dimanche'].forEach(function(j){ hab[j] = {diner: true}; });
    hab.samedi.dejeuner = hab.dimanche.dejeuner = true;
    appel('savePartage', [{habitudes: hab, profil2: {prenom: 'Léa', sexe: 'femme', age: 32, poids: 60, taille: 167, activite: 'leger', objectif: 'maintien'}}]);
    var auj = new Date(); for (var i = 30; i >= 0; i -= 2) {
      var d = new Date(auj.getTime() - i * 864e5);
      appel('checkin', [{date: Utilities.formatDate(d, TZ_, 'yyyy-MM-dd'), poids: +(83.5 - (30 - i) * 0.05 + (Math.random() - 0.5) * 0.6).toFixed(1)}]);
    }
  }
  window.__cnApercu = {
    reponse: function(body){ var r = doPost({postData: {contents: body}}).s; return {json: function(){ return Promise.resolve(JSON.parse(r)); }}; },
    reset: function(){ try { ['cn-demo-db','cn-demo-props','cn-data','cn-queue','cn-recents'].forEach(function(k){ localStorage.removeItem(k); }); } catch(e){} location.reload(); }
  };
  var fetchNatif = window.fetch.bind(window);
  window.fetch = function(u, o){
    if (/script\\.google\\.com/.test(String(u))) {
      return new Promise(function(ok){ setTimeout(function(){ ok(window.__cnApercu.reponse(o.body)); }, 60); });
    }
    return fetchNatif(u, o);
  };
})();
</script>
<div class="demo-bar" id="demoBar">Aperçu avec des données fictives : rien n'est envoyé à ton script.<button type="button" id="demoReset">Repartir de zéro</button></div>
<script>document.getElementById('demoReset').addEventListener('click', function(){ window.__cnApercu.reset(); });</script>
`;
// avant le <script> principal de l'app (le premier <script> nu après le </style>)
const i = page.indexOf("\n<script>\n");
if (i < 0) throw new Error("script principal introuvable");
// le bandeau doit être dans le corps : on insère juste avant le premier élément du corps
const corps = page.indexOf("</style>") + "</style>".length;
page = page.slice(0, corps) + "\n" + backend.split("@@CODE@@").join(code) + page.slice(corps);
fs.writeFileSync(OUT, page);
console.log("ok", OUT, Math.round(page.length / 1024) + " Ko");
