#!/usr/bin/env bash
# Deploie le commit courant de Coach Nutrition (a lancer depuis la racine du depot, apres le commit) :
#   1. verifie la syntaxe (scripts de index.html, sw.js, apps-script/Code.gs)
#   2. pousse sur GitHub (main)
#   3. Apps Script : si Code.gs differe du script en ligne -> clasp push + redeploiement sur le
#      MEME deploiement (URL /exec inchangee). Si le script en ligne ne correspond a aucun commit
#      (modifie a la main dans l'editeur), on s'arrete (code 3) sans rien ecraser.
#   4. attend la fin du deploiement GitHub Pages de CE commit et compare la page en ligne a index.html
#   5. reconstruit l'apercu dans .apercu/coach-nutrition.html
# Usage : bash tools/deployer.sh [-d "description du deploiement Apps Script"]
# Codes : 0 ok, 1 erreur, 2 arbre de travail non commite, 3 Code.gs modifie en ligne.
set -euo pipefail

SCRIPT_ID=1L6QKkgfu5Am1QzjqlLY6p3Ci-vdLbe5ZIuvPIZKQHaNQiPFPqqDK5AGF
DEPLOY_ID=AKfycbx6vsjrgNeT6JEHKyhK2s_DzPaNE0gb1_TXDSZjz4YznCxJQ5BQ_LmYwV-0m3VOx0g0Qg
REPO=antoinew209/coach-nutrition
PAGE=https://antoinew209.github.io/coach-nutrition/

DESC=""
if [ "${1:-}" = "-d" ]; then DESC="${2:-}"; fi
cd "$(git rev-parse --show-toplevel)"
SHA=$(git rev-parse HEAD)
[ -n "$DESC" ] || DESC=$(git log -1 --format=%s | cut -c1-90)
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

echo "== 1. Syntaxe"
if [ -n "$(git status --porcelain -- index.html sw.js apps-script tools)" ]; then
  echo "Modifications non commitees :"; git status --short -- index.html sw.js apps-script tools
  exit 2
fi
node -e "
const fs = require('fs');
const s = fs.readFileSync('index.html', 'utf8'), re = /<script>([\s\S]*?)<\/script>/g;
let m, n = 0;
while ((m = re.exec(s))) { new Function(m[1]); n++; }
new Function(fs.readFileSync('sw.js', 'utf8'));
new Function(fs.readFileSync('apps-script/Code.gs', 'utf8'));
console.log('ok (' + n + ' script(s) dans index.html, sw.js, Code.gs)');
"
if [ -d tools/tests ]; then
  for t in tools/tests/*.js; do [ -e "$t" ] || continue; echo "-- $t"; node "$t"; done
fi

echo "== 2. GitHub"
git push -q origin HEAD:main
echo "pousse : $(git log -1 --format='%h %s')"

echo "== 3. Apps Script"
( cd "$TMP" && clasp clone "$SCRIPT_ID" >/dev/null 2>&1 ) || { echo "clasp clone a echoue (clasp login ?)"; exit 1; }
tr -d '\r' < "$TMP/Code.js" > "$TMP/distant.js"
tr -d '\r' < apps-script/Code.gs > "$TMP/local.js"
if cmp -s "$TMP/distant.js" "$TMP/local.js"; then
  echo "script en ligne deja a jour : rien a deployer"
else
  connu=""
  for h in $(git log --format=%H -- apps-script/Code.gs); do
    if git show "$h:apps-script/Code.gs" | tr -d '\r' | cmp -s - "$TMP/distant.js"; then connu=$h; break; fi
  done
  if [ -z "$connu" ]; then
    echo "ATTENTION : le script en ligne ne correspond a aucun commit de Code.gs (modifie dans l'editeur ?)."
    echo "Rien n'a ete ecrase. Copie du script en ligne : apps-script/Code.distant.js"
    cp "$TMP/Code.js" apps-script/Code.distant.js
    exit 3
  fi
  echo "en ligne = commit $(git log -1 --format=%h "$connu") -> mise a jour"
  cp apps-script/Code.gs "$TMP/Code.js"
  ( cd "$TMP" && clasp push -f >/dev/null && clasp deploy -i "$DEPLOY_ID" -d "$DESC" | tail -1 )
fi
rep=$(curl -sL "https://script.google.com/macros/s/$DEPLOY_ID/exec?fn=data")
echo "reponse sans cle : $rep"
case "$rep" in *"cle invalide"*) ;; *) echo "le script ne repond pas comme prevu"; exit 1;; esac

echo "== 4. GitHub Pages"
etat=""
for i in $(seq 1 60); do
  etat=$(gh run list -R "$REPO" -L 10 --json headSha,status,conclusion | node -e "
    const r = JSON.parse(require('fs').readFileSync(0, 'utf8')).filter(x => x.headSha === '$SHA')[0];
    console.log(r ? r.status + ' ' + (r.conclusion || '') : 'absent');")
  case "$etat" in completed*) break;; esac
  sleep 5
done
echo "deploiement Pages : $etat"
case "$etat" in "completed success") ;; *) echo "Pages n'a pas fini correctement"; exit 1;; esac
ok=""
for i in 1 2 3 4 5 6; do
  curl -s "$PAGE?x=$RANDOM$RANDOM" | tr -d '\r' > "$TMP/enligne.html"
  if tr -d '\r' < index.html | cmp -s - "$TMP/enligne.html"; then ok=1; break; fi
  sleep 10
done
[ -n "$ok" ] && echo "page en ligne = index.html du commit" || { echo "la page en ligne differe encore de index.html (cache CDN ?)"; exit 1; }

echo "== 5. Apercu"
mkdir -p .apercu
node tools/build_apercu.js . .apercu/coach-nutrition.html
echo "TERMINE : $(git log -1 --format='%h %s')"
