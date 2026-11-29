## Issue liée
Closes #

## Ce qui change
<!-- 2 ou 3 lignes : quoi et pourquoi -->

## Preuves de test
<!-- Cas de docs/TESTS.md vérifiés + commande ou capture (curl, navigateur) -->
- [ ] CN/CL/CP… :

## Checklist (voir « Règles de code » dans AGENTS.md)
- [ ] `sh scripts/verify.sh` passe (syntaxe PHP et JS, schéma et seed sur base en mémoire)
- [ ] Testé sur le serveur lancé (`php -S` ou `docker compose up`)
- [ ] Critères d'acceptation de l'issue respectés, rien hors périmètre
- [ ] Si `schema.sql` change : base à réinitialiser signalée (`php database/init.php --reset`)
