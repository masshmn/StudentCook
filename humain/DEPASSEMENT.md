# Pistes de dépassement — Student Cook

> Idées d'améliorations au-delà du MVP, à explorer après validation des fonctionnalités du MVP (F0 à F5).

---

## 1. Import de prix depuis Open Food Facts

### Description
Script hors ligne pour importer les prix moyens depuis la base Open Prices (ODbL).

### Intérêt
- Prix réalistes et à jour
- Réduction du travail manuel de seed
- Apprentissage : parsing de JSON, requêtes HTTP, normalisation

### Contraintes
- **Hors ligne uniquement** : télécharger le dump, parser localement
- **Licence ODbL** : citer la source dans le README
- **Pas d'API en temps réel** : mise à jour manuelle du seed

### Fichiers concernés
- `scripts/import-openfoodprices.php` (nouveau)
- `database/seed.sql` (généré automatiquement)

### Estimation
- Temps : 3-4h (découverte API, parsing, insertion)
- Complexité : moyenne

---

## 2. Export de la liste de courses en PDF

### Description
Générer un PDF téléchargeable depuis la liste de courses (bouton « Exporter PDF »).

### Intérêt
- Utilisabilité : imprimer ou envoyer la liste
- Apprentissage : génération de PDF en PHP (FPDF, TCPDF)

### Contraintes
- **Pas de lib externe si possible** : utiliser une lib légère (FPDF = 1 fichier)
- Mise en page simple : rayons, ingrédients, quantités, cases à cocher

### Fichiers concernés
- `backend/src/Services/PdfService.php` (nouveau)
- `backend/src/Controllers/ShoppingController.php` (route GET /shopping/export)
- `frontend/js/views/shopping.js` (bouton « Télécharger PDF »)

### Estimation
- Temps : 2-3h (découverte FPDF, mise en page)
- Complexité : faible-moyenne

---

## 3. Historique des semaines planifiées

### Description
Vue « Toutes mes semaines » avec liste chronologique et accès rapide.

### Intérêt
- Voir l'évolution des plannings
- Réutiliser une semaine passée (inspiration)

### Contraintes
- Pas de copier/coller de semaine (trop complexe pour le dépassement)
- Lecture seule (pas de modification des semaines passées)

### Fichiers concernés
- `frontend/js/views/history.js` (nouvel écran)
- `backend/src/Controllers/PlanningController.php` (route GET /planning/all)
- `backend/src/Repositories/PlanningRepository.php` (requête avec GROUP BY week)

### Estimation
- Temps : 2h (requête + affichage simple)
- Complexité : faible

---

## 4. Recherche et tri dans le référentiel d'ingrédients (amélioration F0)

### Description
Améliorer l'écran Ingrédients (lecture seule) et la liste déroulante du formulaire de recette avec :
- Recherche par nom
- Tri par rayon, prix, nom
- Pagination (si > 50 ingrédients)

### Intérêt
- Utilisabilité pour une base d'ingrédients large
- Apprentissage : pagination côté serveur, tri dynamique

### Contraintes
- **Toujours en lecture seule** : aucune création/modification/suppression d'ingrédient (hors périmètre)
- Respecter l'architecture (Service pour le tri, Repository pour les requêtes)
- Pas de lib JS externe (vanilla JS)

### Fichiers concernés
- `frontend/js/views/ingredients.js` (filtres et tri)
- `backend/src/Repositories/IngredientRepository.php` (WHERE + ORDER BY + LIMIT/OFFSET)

### Estimation
- Temps : 3h (requêtes dynamiques, UX)
- Complexité : moyenne

---

## 5. Gestion de plusieurs semaines (amélioration F3)

### Description
Fonctionnalités avancées de planning :
- **Drag & drop** d'une recette vers un créneau (V2 — décision D10 : fenêtre de choix dans le MVP)
- Copier/coller une semaine complète
- Dupliquer un repas (lundi → mardi)

> Les vues jour et mois font désormais partie du MVP (SPEC v2.1, F3).

### Intérêt
- Gain de temps pour l'utilisateur
- Apprentissage : manipulation de données structurées, transactions complexes

### Contraintes
- Respecter les contraintes UNIQUE (pas de doublon sur un créneau)
- Transaction pour copier une semaine (atomicité)

### Fichiers concernés
- `backend/src/Services/PlanningService.php` (logique de copie)
- `backend/src/Repositories/PlanningRepository.php` (INSERT multiples)
- `frontend/js/views/planning.js` (boutons « Copier semaine », « Coller »)

### Estimation
- Temps : 4-5h (logique complexe, tests)
- Complexité : élevée

---

## 6. Mode hors ligne (Progressive Web App)

### Description
Transformer l'application en PWA pour utilisation sans connexion.

### Intérêt
- Utilisabilité : accès même sans réseau
- Apprentissage : Service Workers, Cache API, manifest.json

### Contraintes
- SQLite en fichier = déjà « local », mais besoin de cache pour les assets
- Pas de synchronisation (monoposte)

### Fichiers concernés
- `frontend/manifest.json` (nouveau)
- `frontend/sw.js` (Service Worker, nouveau)
- `frontend/index.html` (lien vers manifest)

### Estimation
- Temps : 3-4h (découverte PWA, configuration)
- Complexité : moyenne

---

## 7. Tests automatisés (backend)

### Description
Ajouter des tests unitaires pour les Services et Repositories.

### Intérêt
- Qualité : non-régression
- Apprentissage : PHPUnit, tests de base de données

### Contraintes
- Pas de framework de tests lourd → PHPUnit minimal ou tests manuels en PHP
- Base de test séparée (`:memory:` SQLite)

### Fichiers concernés
- `tests/Services/RecipeServiceTest.php` (nouveau)
- `tests/Repositories/RecipeRepositoryTest.php` (nouveau)
- `phpunit.xml` (config, nouveau)

### Estimation
- Temps : 5-6h (setup PHPUnit, écriture tests)
- Complexité : moyenne-élevée

---

## 8. Calcul nutritionnel (protéines, calories)

### Description
Afficher les infos nutritionnelles par recette (calories, protéines, glucides, lipides).

### Intérêt
- Valeur ajoutée : santé en plus du budget
- Apprentissage : enrichissement du modèle de données

### Contraintes
- Données nutritionnelles par ingrédient (à ajouter manuellement ou importer)
- Calcul proportionnel aux quantités

### Fichiers concernés
- `database/schema.sql` (ajout colonnes nutrition dans `ingredients`)
- `backend/src/Services/RecipeService.php` (calcul total)
- `frontend/js/views/recipe-detail.js` (affichage)

### Estimation
- Temps : 4h (modèle + calcul + affichage)
- Complexité : moyenne

---

## 9. Mode multi-utilisateurs (authentification)

### Description
Transformer l'application monoposte en multi-utilisateurs avec comptes.

### Intérêt
- Partage de recettes entre utilisateurs
- Apprentissage : authentification, sessions, sécurité avancée

### Contraintes
- **Hors périmètre initial** : changement majeur d'architecture
- Besoin de sessions PHP, cookies, tokens
- Ajout de `user_id` dans toutes les tables

### Fichiers concernés
- `database/schema.sql` (table `users`, ajout `user_id` partout)
- `backend/src/Middleware/AuthMiddleware.php` (nouveau)
- `backend/src/Controllers/AuthController.php` (nouveau)
- Front : écran de connexion / inscription

### Estimation
- Temps : 10-12h (changement majeur)
- Complexité : élevée

**⚠️ Recommandation** : À éviter si le MVP n'est pas terminé (trop de changements).

---

## 10. Recherche de recettes par nom et fenêtre de choix enrichie (amélioration F2 / F3 / F5)

### Description
Ajouts reportés par D10 (maquette V1) et demandés pendant la revue du catalogue (29/11/2026) :
- **Barre de recherche dans le catalogue** : filtrer les recettes par nom, combinée aux filtres de F2 (ET logique)
- **Champ de recherche dans la fenêtre de choix** : même recherche, même règle
- **Compteur de répétitions** : « déjà 2× cette semaine » à côté de chaque recette de la fenêtre

### Intérêt
- Trouver vite une recette quand le catalogue grandit (25 recettes aujourd'hui : les filtres suffisent)
- Varier les repas de la semaine sans ouvrir le planning

### Contraintes
- **Une seule règle de recherche** pour le catalogue et la fenêtre : le nom contient le texte saisi, sans tenir compte des majuscules ni des accents (« creme » trouve « Crème brûlée »). Réutiliser `NameSorter::normalize()` : `COLLATE NOCASE` ne gère pas les accents
- Recherche faite **côté serveur**, dans `RecipeFilterService` avec les autres filtres (un paramètre de plus sur `GET /api/recipes`, validé dans `RecipeFilterValidator` : longueur maximale, texte vide = filtre inactif)
- Le compteur et le message « Aucune recette ne correspond » tiennent compte de la recherche ; « Réinitialiser les filtres » vide aussi le champ
- Champ accessible : `<input type="search">` avec un `<label>` (pas seulement un placeholder) ; requêtes espacées pendant la frappe, seule la dernière réponse affichée (comme les filtres)
- Compteur de répétitions : une requête sur la semaine du créneau choisi (pas forcément la semaine courante)
- Avant de coder : une décision dans `docs/DECISIONS.md`, les critères dans `docs/SPEC.md` (F2, F3) et un cas de test dans `docs/TESTS.md`

### Fichiers concernés
- `backend/src/Http/Validation/RecipeFilterValidator.php`, `backend/src/Domain/Services/RecipeFilterService.php`
- `frontend/js/views/recipesView.js` (barre de recherche dans le panneau de filtres)
- Composant de la fenêtre de choix (créé par #13)
- Repository du planning (comptage par recette sur `[lundi, dimanche]`)

### Estimation
- Temps : 3h (recherche catalogue 1h, fenêtre 1h, compteur 1h)
- Complexité : faible

---

## 11. Colonne « Recettes » dans le référentiel d'ingrédients (amélioration F0)

### Description
Afficher, pour chaque ingrédient, le nombre de recettes qui l'utilisent (maquette V1, reporté par D10).

### Intérêt
- Repérer les ingrédients les plus utiles à avoir chez soi

### Contraintes
- `COUNT` sur `recipe_ingredients` groupé par ingrédient, dans la même requête que la liste (pas de N+1)

### Fichiers concernés
- `backend/src/Domain/Repositories/IngredientRepository.php`
- `frontend/js/views/ingredientsView.js`

### Estimation
- Temps : 1h
- Complexité : faible

---

## 12. Images des ingrédients et des plats du seed générées par IA (amélioration F0 / F1 / F4 / F5)

### Description
Une photo réaliste par ingrédient, à côté du nom (écran Ingrédients, fiche recette, liste de courses), et par plat du seed, à la place de l'initiale (catalogue, Accueil, fiche, fenêtre de choix). Images générées par IA pendant le développement, relues, puis enregistrées dans le dépôt (D12, issue #44).

### Intérêt
- Reconnaître un ingrédient d'un coup d'œil, surtout au magasin, et un plat dans le catalogue
- Apprentissage : génération contrôlée (modèle de prompt), traçabilité d'un contenu IA, optimisation d'images

### Contraintes
- Aucune API à l'exécution : fichiers WebP dans `frontend/img/ingredients/` et `frontend/img/recipes/`
- Image d'un plat relue avec la liste d'ingrédients de la recette du seed ; recette créée par l'utilisateur → initiale
- Relecture humaine de chaque image ; outil et prompts tracés dans `docs/IMAGES.md`
- Le nom reste affiché ; miniature de 40 px minimum

### Fichiers concernés
- `database/schema.sql`, `database/seed.sql` (colonnes `ingredients.image` et `recipes.image`)
- `frontend/js/dom.js`, vues Ingrédients, fiche recette, liste de courses, catalogue, Accueil, fenêtre de choix
- `scripts/verify.sh` (fichiers présents)

### Estimation
- Temps : 6 à 7 h (dont 4 h de génération et de relecture)
- Complexité : faible (code) ; le temps va aux images

---

## 13. Photo d'une recette envoyée par l'utilisateur (amélioration F1)

### Description
Champ facultatif « Photo du plat » dans le formulaire de recette pour ajouter, remplacer ou retirer une photo (y compris celle d'un plat du seed, piste 12) ; l'initiale reste le repli (D12, issue #45).

### Intérêt
- Reconnaître ses propres recettes
- Apprentissage : envoi de fichier sécurisé (OWASP), cohérence fichier / base hors transaction

### Contraintes
- Décision dédiée avant de coder : route `multipart/form-data` séparée (les routes JSON restent en 415), extension GD dans le `Dockerfile`
- Type vérifié sur le contenu, image ré-encodée (EXIF et GPS supprimés), nom de fichier généré par le serveur, stockage dans le volume Docker

### Fichiers concernés
- `database/schema.sql` (`recipes.photo`), `Dockerfile`
- Validation, Service et Repository des photos ; `RecipeRepository.php`
- `frontend/js/api.js`, formulaire, fiche, catalogue, fenêtre de choix

### Estimation
- Temps : 6 à 8 h
- Complexité : moyenne à élevée

---

## 14. Copier / imprimer la liste de courses par rayon (amélioration F4)

### Description
Deux boutons dans l'écran Courses : « Copier la liste » (texte brut par rayon, à coller dans un message) et « Imprimer » (impression du navigateur, feuille dédiée). Issue #70, décision D19.

### Intérêt
- Emporter sa liste au magasin ou l'envoyer à un colocataire sans compte ni serveur en ligne
- Apprentissage : API Presse-papiers (contexte sécurisé, repli), feuille de style d'impression

### Contraintes
- Aucun changement côté serveur : le texte est construit à partir de la réponse de `GET /api/shopping` déjà affichée, sans seconde formule de quantité ni de coût
- Un seul module de mise en forme, sans accès au DOM (testable sans navigateur)
- Pas d'envoi direct (mail, SMS), pas de partage entre utilisateurs, pas de PDF généré par le serveur
- Copie impossible : texte affiché dans un champ sélectionnable

### Fichiers concernés
- `frontend/js/shoppingText.js` (nouveau), `frontend/js/views/shoppingView.js`, `frontend/js/dom.js`
- `frontend/css/style.css` (`@media print`), `frontend/css/components.css`

### Estimation
- Temps : 2 à 3 h
- Complexité : faible

## 15. Mode cuisine : étapes en plein écran avec minuteur (amélioration F1)

### Description
Un bouton « Cuisiner » sur la fiche recette ouvre les étapes une à une, en grand, avec les ingrédients à portée de main et un minuteur. Issue #69, décision D22.

### Intérêt
- Cuisiner sans faire défiler la fiche ni perdre sa place, les mains occupées
- Apprentissage : minuteur fiable en arrière-plan (heure de fin), son généré par le navigateur, maintien de l'écran allumé

### Contraintes
- Aucun appel serveur : les étapes et les ingrédients sont déjà chargés par la fiche
- Minuteur calculé à partir de l'heure de fin (`Date.now()`), jamais d'un compteur de `setInterval` ; arrêté en quittant
- Son seulement après une action de l'utilisateur, avec un signal visible en repli ; `navigator.wakeLock` seulement s'il existe
- Pas de commande vocale, de minuteurs multiples, de durée enregistrée en base ni de notification système

### Fichiers concernés
- `frontend/js/timer.js` et `frontend/js/cookMode.js` (nouveaux), `frontend/js/views/recipeDetailView.js`
- `frontend/css/components.css`

### Estimation
- Temps : 3 à 4 h
- Complexité : faible à moyenne

---

## 16. Budget de la semaine ou du mois avec jauge (amélioration F3 / F4)

### Description
Dans le Planning, un budget de la semaine (vue Semaine) et un budget du mois (vue Mois), indépendants ; une jauge compare au budget le total de la liste de courses de la période affichée et signale le dépassement. Issue #68, décision D23. (La piste 15 revient à la PR #77, mode cuisine.)

### Intérêt
- Garder ses repas dans ses moyens avant d'aller au magasin, que l'on fasse ses courses à la semaine ou au mois
- Apprentissage : réutiliser un calcul métier existant au lieu de le recopier, saisie d'un montant sans nombre à virgule, `<meter>` accessible

### Contraintes
- Un seul calcul de coût : celui de la liste de courses (D15)
- Les deux budgets ne sont jamais déduits l'un de l'autre
- Nouvelle table : la base doit être recréée une fois (`--reset`)
- Pas de budget par jour, pas d'historique des dépenses

### Fichiers concernés
- `database/schema.sql`, `database/init.php`
- `backend/src/Domain/Repositories/BudgetRepository.php`, `backend/src/Domain/Services/BudgetService.php`, `backend/src/Domain/Services/ShoppingListService.php`, `backend/src/Http/Validation/BudgetValidator.php`, `backend/src/Http/Controllers/BudgetController.php`, `backend/public/index.php`
- `frontend/js/budgetPanel.js` (nouveau), `frontend/js/views/planningView.js`, `frontend/css/components.css`

### Estimation
- Temps : 4 à 5 h
- Complexité : moyenne

---

## Critères de priorisation

Pour choisir une piste de dépassement :

1. **Intérêt pédagogique** : qu'est-ce qu'on apprend ?
2. **Valeur ajoutée** : améliore-t-il vraiment l'expérience utilisateur ?
3. **Temps disponible** : peut-on le faire en X heures ?
4. **Complexité** : risque de casser le MVP ?

**Ordre recommandé** :
1. Export PDF (facile, utile)
2. Historique des semaines (facile, UX)
3. Import Open Prices (apprentissage, gain de temps)
4. Interface ingrédients améliorée (UX, apprentissage)
5. PWA (apprentissage moderne, utile)
6. Calcul nutritionnel (valeur ajoutée)
7. Tests automatisés (qualité, mais chronophage)
8. Gestion avancée du planning (complexe)
9. Multi-utilisateurs (changement majeur, à éviter)

---

## Checklist avant de démarrer un dépassement

- [ ] Le MVP (F0 à F5) est **100% terminé et testé**
- [ ] Tous les cas de `TESTS.md` passent
- [ ] Le `JOURNAL_PROMPTS.md` est à jour
- [ ] La branche `main` est stable (pas de bugs connus)
- [ ] La piste de dépassement est documentée dans ce fichier
- [ ] On a estimé le temps nécessaire et on l'a disponible

**⚠️ Ne jamais sacrifier le MVP pour un dépassement.**
