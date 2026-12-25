---
name: deployer
description: Déploie Coach Nutrition — commit, push GitHub Pages, redéploiement Apps Script sur la même URL, contrôle en ligne et mise à jour de l'aperçu. À utiliser après chaque modification de index.html, sw.js ou apps-script/Code.gs, ou quand l'utilisateur tape /deployer.
---

# Déployer Coach Nutrition

L'utilisateur a demandé que je déploie moi-même, sans lui faire recoller de code. Enchaîner sans demander :

1. **Relire le diff** (`git status`, `git diff --stat`). Ne rien commiter de personnel (prénoms, poids, clés).
   Rien à commiter et HEAD déjà en ligne → le dire et s'arrêter.
2. **Commit** des fichiers du projet, message en français (titre court, puis le pourquoi), terminé par la
   ligne `Co-Authored-By` demandée par la session.
3. **Lancer** `bash tools/deployer.sh -d "<titre court>"` (timeout 10 min). Il fait : syntaxe + tests de
   `tools/tests/`, push, Apps Script (clasp push + `clasp deploy -i` sur le déploiement existant, seulement si
   Code.gs a changé), attente de GitHub Pages pour CE commit, comparaison de la page en ligne, aperçu dans
   `.apercu/coach-nutrition.html`.
   - Code 2 : fichiers non commités → revenir à l'étape 2.
   - Code 3 : le script en ligne a été modifié dans l'éditeur (copie dans `apps-script/Code.distant.js`) →
     montrer la différence à l'utilisateur et **demander** avant d'écraser. Ne jamais commiter Code.distant.js.
   - Autre échec : lire la sortie, corriger, relancer.
4. **Aperçu** (si l'écran a changé) : `get_artifact` sur `476dd7f5-5afb-4a0a-bf80-d96c27028b0f` pour la
   version, puis `publish_files` (`as: index.html`, `path` = chemin absolu de `.apercu/coach-nutrition.html`,
   `base_version` = cette version). Dire « mis à jour », pas « publié ».
5. **Réponse** à l'utilisateur, courte : ce qui a changé, ce qui a été vérifié et ce qui ne l'a pas été
   (vraie caméra, vraie IA, iPhone), et « ferme complètement l'app puis rouvre-la » pour voir la nouvelle version.
