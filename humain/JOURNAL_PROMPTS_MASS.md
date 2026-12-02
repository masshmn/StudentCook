# Journal de prompts — Student Cook (Mass)

## Tableau de suivi des sessions

| Date | Session · branche | Intention | Prompt clé | Verdict | Ce qu'on a corrigé / à retenir | Réf. |
|---|---|---|---|---|---|---|
| ~13/11 | Claude (chat) · cadrage | Cadrer le projet : spec v2, choix de la stack, description du dépôt et README | (reconstitué) interview de spec : « pose-moi 5 questions avant de coder » (template 01) | ✅ validé (spec v2, v1 gardée pour la comparaison de la séance 3) | Stack Python + FastAPI remplacée par PHP sans framework + SQLite. La version notée au cadrage (PHP 8.4 + Apache) diffère du dépôt (PHP 8.3, image `php:8.3-cli`). | — |
| 2026-11-23 | Claude (chat) · `feat/4-base-de-donnees` | Schéma SQLite, seed et script d'initialisation | (reconstitué) voir entrée | ✅ validé (PR #19 approuvée et mergée le 25/11) | `recipe_ingredients.recipe_id` passé de `RESTRICT` à `CASCADE`, sinon une recette non planifiée ne pouvait pas être supprimée. 44 ingrédients au lieu de ~35. | Entrée #1 |
| 2026-11-27 | Claude (chat) · `feat/8-catalogue-recettes` | Catalogue : liste et détail avec coût par portion | (reconstitué) voir entrée | 🔁 corrigé (16 commentaires de revue) | Tri faux avec les accents, `findById` sans `null`, calcul métier dans le Controller. | Entrée #2 |
| 2026-11-28 | Claude (chat) · `feat/8-catalogue-recettes` | Corriger les 16 commentaires de la revue IA d'Iris sur la PR #24, puis merger | (réel) « la #8 l'ia d'iris a pas validé et a mis des commentaires que je dois d'abord corriger, regarde-les et fais le » | ✅ validé (PR #24 approuvée et mergée) | Tri sans accents via `NameSorter` (COLLATE NOCASE faux, intl absent de Docker) ; `findById` → `?array` ; calcul déplacé dans `RecipeCatalogService` ; plus de `mixed` ni de casts inutiles ; unité inconnue → exception ; module partagé `recette.js` ; erreurs API affichées par le routeur. Coûts des 25 recettes vérifiés identiques avant/après. Tri par coût (F2) volontairement reporté à #12. À retenir : patch appliqué « à l'aveugle » (terminal noir) → vérifier avec `git apply -R --check` ; conflit avec #25 dans `index.php` et `composants.css` (garder les deux côtés) ; merge bloqué tant que les conversations de revue ne sont pas toutes résolues (penser aux « outdated » repliées). | Entrée #2 |
| 2026-11-29 | Claude (chat) · `feat/10-edit-recipe` | Modifier une recette (remplacement en transaction) | (reconstitué) voir entrée | ✅ validé après ajustements (PR #32) | Format d'erreur de l'issue périmé depuis #31 (`erreurs` → `errors`). Iris a ensuite aligné l'écran sur la maquette. | Entrée #3 |
| 2026-11-29 | Claude (chat) · `feat/12-recipe-filters` | Filtres du catalogue et tri par coût | (reconstitué) voir entrée | 🔁 corrigé sur l'interface (PR #34 mergée) | Champs saisis remplacés par des curseurs (commit d'Iris). | Entrée #4 |
| 2026-11-29 | Claude (chat) · `feat/15-shopping-list` | Liste de courses agrégée par rayon | (reconstitué) voir entrée | 🔁 corrigé après revue (PR #54 mergée) | Sous-titre par période, en-tête de rayon, prix alignés. Nombre de repas et libellés courts ajoutés par Iris (D14). | Entrée #5 |
| 2026-11-29 | Claude (web) · `feat/16-shopping-checks` | Cases à cocher persistées par période | (réel) « on fait la 16 tjrs dans les règles du repo, si possible sans attendre que iris valide la 15 sinon dis moi » | 🔁 corrigé après revue (PR #55 mergée) | Bugs 1 à 3 et points qualité 2 à 6 corrigés. Arrondi unique remplacé ensuite par un arrondi par ligne (D15). | Entrée #6 |
| 2026-12-01 | Claude (chat) · `feat/44-images-mass` | Afficher les images des plats du seed (17 plats sur 25) | (reconstitué) voir entrée | ✅ validé (PR #57 mergée le 01/12, achevée par Iris) | Iris a ajouté les 8 plats restants, les 44 images d'ingrédients et le schéma v3. | Entrée #7 |
| 2026-12-01 | Claude (chat) · `feat/41-recipe-search` | Recherche de recettes par nom et compteur « déjà n× cette semaine » | (reconstitué) voir entrée | 🔁 corrigé en partie (PR #60 approuvée, encore ouverte) | Revue adverse : 3 points à corriger, 1 seul corrigé dans le code. Voir l'entrée. | Entrée #8 |

---

## Entrée #1 — Issue #4 : base de données (23/11/2026)

**Contexte** : socle, préalable à F0–F4. Branche `feat/4-base-de-donnees`, PR #19.
**Intention** : obtenir un schéma, un seed vérifiable et une initialisation rejouable.

**Prompts utilisés** — reconstitué (templates 02 puis 03). La PR indique : code généré avec Claude à partir du ticket #4, du modèle de données et de `TESTS.md`.

```markdown
## Contexte
Projet Student Cook : PHP natif + SQLite. Issue #4 (critères d'acceptation dans l'issue).
Sources : modèle de données (6 tables), docs/TESTS.md (pré-requis CN1 → CP1).

## Objectif
Propose d'abord un plan SANS code, attends ma validation, puis implémente
database/schema.sql, database/seed.sql, database/init.php et Database.php.

## Contraintes
- PRAGMA foreign_keys = ON à chaque connexion, ERRMODE_EXCEPTION
- Montants en centimes, quantités entières
- Schéma + seed dans une transaction ; --reset recrée la base à l'identique
- Hors périmètre : import externe, écriture d'ingrédients depuis l'application

## Vérification
php -l, puis un contrôle pour chaque contrainte CHECK et chaque pré-requis de test.
```

**Gardé / modifié / refusé**
- Modifié par rapport au modèle : `CASCADE` sur `recipe_ingredients.recipe_id` ; une recette planifiée reste protégée par `meal_planning`.
- Gardé : ingrédients retrouvés par leur nom, pour qu'une faute de frappe fasse échouer l'initialisation.
- Laissé à la relectrice : drapeaux gluten et végétarien (parmesan, pesto), puis tranché par D9.

**Vérifications** (PR) : contraintes refusées par la base, deux `--reset` identiques, `php -l` OK.
**Verdict** : ✅ validé.
**Améliorations du prompt** (proposition) : demander explicitement de tester la suppression d'une recette planifiée et non planifiée.

---

## Entrée #2 — Issue #8 : catalogue de recettes (27 et 28/11/2026)

**Contexte** : F1, liste et détail. Branche `feat/8-catalogue-recettes`, PR #24.
**Intention** : afficher les 25 recettes avec coût par portion et badges, puis le détail.

**Prompt 1** — reconstitué (templates 02 et 03)

```markdown
## Contexte
Projet Student Cook. Issue #8, cas CN1 (coût et drapeaux). Coût : règle SPEC §4.

## Objectif
Plan couche par couche SANS code, puis implémentation après validation :
GET /api/recipes et GET /api/recipes/{id}, écrans catalogue et détail.

## Contraintes
- Règles d'AGENTS.md (3 règles d'or, typage, textContent)
- Coût en centimes, un seul arrondi à la fin ; pas de requêtes N+1
- 404 « Recette introuvable. » pour un id inexistant
- Hors périmètre : création, modification, suppression, filtres
```

**Premier résultat** : fonctionnel (N+1 évité, un seul arrondi, CN1 OK), mais la revue a relevé des défauts : tri ignorant les accents, `findById` qui lance une exception au lieu de renvoyer `null`, `mixed` et conversions inutiles, calcul métier dans le Controller, unité inconnue traitée comme kg/L, import d'une vue par une autre.

**Prompt 2** — réel : « la #8 l'ia d'iris a pas validé et a mis des commentaires que je dois d'abord corriger, regarde-les et fais le »

**Gardé / modifié / refusé** : corrections détaillées dans le tableau de suivi. Tri par coût volontairement reporté à #12.
**Reste à vérifier** : CN3 (détail ouvert depuis le planning), impossible avant #13.
**Verdict** : 🔁 corrigé puis ✅ validé.
**Améliorations du prompt** (proposition) : citer dès le prompt 1 les pièges d'AGENTS.md (tri des accents) et la convention `findById(): ?array`.

---

## Entrée #3 — Issue #10 : modifier une recette (29/11/2026)

**Contexte** : F1. Branche `feat/10-edit-recipe`, PR #32.
**Intention** : modifier tous les champs sans perdre l'identifiant ni casser le planning.

**Prompts utilisés** — reconstitué (templates 02 et 03)

```markdown
## Contexte
Projet Student Cook. Issue #10. La création (#9) existe : réutilise son validateur.

## Objectif
Plan SANS code, puis après validation : PUT /api/recipes/{id} et formulaire pré-rempli.

## Contraintes
- Une seule transaction : recette + ingrédients + étapes (rollBack si échec)
- UPDATE (même id) : une recette planifiée reste modifiable, portions du repas inchangées
- Précise l'ordre des erreurs 422 / 404 / 409 dans le plan
- Garder son propre nom n'est pas un doublon

## Vérification
Panne simulée pendant l'écriture des étapes : la recette doit rester intacte.
```

**Gardé / modifié / refusé**
- Ordre des erreurs choisi au plan : forme (422), existence (404), ingrédient inconnu (422), doublon (409).
- Format d'erreur du code (`errors`) suivi à la place de celui de l'issue (`erreurs`), périmé depuis #31.
- Ajusté par Iris : écran aligné sur la maquette (libellé « Nombre de personnes », coût dans le panneau, retour à la fiche).

**Vérifications** (PR, faites par Claude sur une copie de la base) : 200, 422, 404, 409, 415, transaction, navigateur sans fenêtre. La PR laissait à refaire à la main : CN1 et une modification complète.
**Limite** : aucun cas dédié à la modification dans `docs/TESTS.md`.
**Verdict** : ✅ validé après ajustements.
**Améliorations du prompt** (proposition) : joindre la maquette pour éviter une seconde passe sur l'interface.

---

## Entrée #4 — Issue #12 : filtres du catalogue (29/11/2026)

**Contexte** : F2. Branche `feat/12-recipe-filters`, PR #34.
**Intention** : filtrer par régime, budget et temps, trier par coût croissant.

**Prompts utilisés** — reconstitué (templates 02 et 03)

```markdown
## Contexte
Projet Student Cook. Issue #12, cas CN2, SPEC F2.

## Objectif
Plan SANS code puis implémentation : filtres sur GET /api/recipes et panneau du catalogue.

## Contraintes
- Régimes cumulés en ET ; budget saisi en euros, envoyé en centimes
- Réutiliser le coût déjà calculé : pas de seconde formule en SQL
- Valeur négative ou non numérique : 422 avec un message par champ
- Message si aucun résultat ; bouton Réinitialiser
```

**Gardé / modifié / refusé**
- Gardé : filtrage dans `RecipeFilterService`, Repository inchangé.
- Changé : tri par défaut du nom vers le coût (SPEC F2).
- Corrigé par Iris : régimes en pastilles, budget et temps en curseurs, 3 colonnes, `[hidden]` prioritaire.

**Vérifications** (PR) : CN2 (25 → 14 → 13 → 25), budget 1,50 € = 7 recettes, 422 sur « -2 » et « abc ».
**Reste à faire** : la description de la PR parle encore de « champs saisis » alors qu'Iris a demandé « curseurs ».
**Verdict** : 🔁 corrigé sur l'interface, ✅ mergé.
**Améliorations du prompt** (proposition) : préciser le composant attendu pour budget et temps (critère de la maquette).

---

## Entrée #5 — Issue #15 : liste de courses (29/11/2026)

**Contexte** : F4. Branche `feat/15-shopping-list`, PR #54.
**Intention** : calculer la liste du jour, de la semaine ou du mois, groupée par rayon.

**Prompts utilisés** — reconstitué (templates 02 et 03, puis retours de revue)

```markdown
## Contexte
Projet Student Cook. Issue #15, cas CN4, CL3, CP1, décision D7 (portions par repas).

## Objectif
Plan SANS code puis implémentation : GET /api/shopping?period=day|week|month et écran Courses.

## Contraintes
- Liste calculée à chaque appel, jamais stockée
- Bornes incluses ; dernier jour du mois calculé, jamais supposé
- Quantités agrégées avec les portions, arrondies au supérieur
- Un seul arrondi du coût, sur la somme exacte
- État vide : message + lien vers le Planning
```

**Gardé / modifié / refusé**
- Ajoutés : `PeriodService::month()`, ordre des rayons dans une seule constante.
- Après revue : pistes 1, 2 et 4 faites (sous-titre, en-tête de rayon, prix alignés) ; piste 3 (colonne de droite) non retenue dans cette PR, ajoutée ensuite avec #16.
- Ajouté par Iris : nombre de repas et libellés courts (D14).

**Vérifications** (PR) : `verify.sh` OK, 225 g pour 3 × « Salade de pâtes » à 1 portion, 422 sur période invalide. CN4, CL3 et CP1 n'étaient pas cochés dans la PR.
**Verdict** : 🔁 corrigé après revue, ✅ mergé.
**Améliorations du prompt** (proposition) : fournir la maquette de l'écran dès le plan.

---

## Entrée #6 — Issue #16 : cases à cocher persistées par période (29/11/2026)

- **Date** : 29/11/2026
- **Branche** : `feat/16-shopping-checks`, créée depuis `feat/15-shopping-list` (branche empilée, PR #54 pas encore mergée)
- **Outil** : Claude (web), via un patch appliqué en local avec `git apply`

**Prompt clé** (réel)
> on fait la 16 tjrs dans les règles du repo, si possible sans attendre que iris valide la 15 sinon dis moi

**Ce que l'IA a proposé**
- Plan couche par couche avant de coder (règle de CLAUDE.md) : Repository → Service → Validation → Controller + routes → vue
- Branche empilée sur la 15, PR qui cible `feat/15-shopping-list`
- Point à trancher : `period_type` est en français dans le schéma (`jour/semaine/mois`) mais en anglais dans l'API de la 15 (`day/week/month`)

**Décisions prises**
- Option A : traduction `day → jour`, etc. dans `ShoppingCheckRepository`, sans changer le schéma (pas de base à réinitialiser)
- « Reste à payer » calculé par le serveur (`remaining_cents`) et arrondi une seule fois sur la somme exacte (D10), pas calculé par le front
- Après chaque case cochée, seuls les compteurs du ticket sont mis à jour, sans reconstruire la liste (le focus reste sur la case)

**Ce qu'on a corrigé**
- Cas limite : si on cochait une case pendant le chargement d'une autre période, la case partait dans la nouvelle période. Corrigé en gardant la période propre à chaque liste affichée.
- CSS devenu inutile retiré (`.item__main`, `.ticket__total:first-child`, qui ne servaient que tant que la 15 n'avait pas de cases)

**Vérifications**
- `sh scripts/verify.sh` OK
- Routes testées au `curl` : cocher, cocher deux fois, décocher, réinitialiser (semaine vidée, mois intact), erreurs 422 (ingrédient inconnu, période absente ou invalide)
- Reste à payer à 1 centime près de « total − cochés » (toléré par CN5, l'arrondi se fait une seule fois)
- **Non testé par l'IA** : l'écran dans le navigateur → CN5, CN4 et CL3 à vérifier à la main

**Incohérence repérée**
- L'issue #16 cite `MODELE_DONNEES.md`, alors que le fichier s'appelle `docs/DATA_MODEL.md`

**Suite : revue adverse sur la PR #55**
- Bugs corrigés : « Réinitialiser » pouvait viser une autre période que celle affichée ; une case était annulée alors que l'enregistrement avait réussi ; des réponses arrivées dans le désordre affichaient des compteurs périmés.
- Qualité : points 2 à 6 corrigés (dont `setChecked` unique), doc `DATA_MODEL` ajoutée. Point 1 (un aller-retour par case) non repris : l'API est restée inchangée.
- Bug 4 (passage à minuit) laissé tel quel, avec un commentaire dans le code.
- Ensuite, D15 (commit d'Iris) : arrondi par ligne puis sommes, sous-totaux, « Tout décocher ». L'arrondi unique décrit plus haut **n'est plus en vigueur**.

**Verdict** : 🔁 corrigé après revue, ✅ mergé.
**Améliorations du prompt** (proposition) : demander de tester les actions rapides, les réponses lentes et l'échec réseau.

---

## Entrée #7 — Issue #44 : images des plats, ma part (01/12/2026, dépassement)

**Contexte** : D12. Branche `feat/44-images-mass`, PR #57, mergée le 01/12 à 22:07 après ajouts d'Iris.
**Intention** : remplacer l'initiale de l'assiette par l'image du plat (17 plats sur 25 au moment de mon commit).

**Prompts utilisés** — reconstitué (templates 02 et 03)

```markdown
## Contexte
Projet Student Cook. Issue #44, partie « plats du seed », décision D12.

## Objectif
Plan SANS code puis implémentation : afficher l'image du plat dans le catalogue, la fiche,
le planning et la fenêtre de choix.

## Contraintes
- Colonne recipes.image facultative, remplie par le seed seulement, CHECK sur le nom
- Sans image : l'initiale reste
- Servir le type image/webp ; aucun appel réseau externe
- scripts/verify.sh échoue si une image citée manque
```

**Gardé / modifié / refusé**
- Mon commit : colonne `recipes.image`, `CHECK` sur le nom, MIME `webp`, repli sur l'initiale, contrôle dans `verify.sh`. Un champ `image` envoyé à la création est ignoré.
- Repris par Iris : 25 plats sur 25, recadrés et en 384 px, images des 44 ingrédients, colonne `ingredients.image`, schéma passé en v3 (donc `--reset` pour tout le monde).

**Vérifications** (PR) : `curl`, navigateur sans erreur console, `CHECK` sur `../x.webp`, `a/b.webp`, `A.webp`, `x.png`.
**Non vérifié** : CN10 à la main, téléphone réel, fenêtre de choix, vue Mois ; image du steak à relire (entier au lieu de haché).
**Verdict** : ✅ validé et mergé ; l'issue #44 reste ouverte.
**Améliorations du prompt** (proposition) : découper en deux demandes, plats puis ingrédients.

---

## Entrée #8 — Issue #41 : recherche de recettes par nom (01 et 02/12/2026, dépassement)

**Contexte** : D17, piste 10 de `humain/DEPASSEMENT.md`. Branche `feat/41-recipe-search`, PR #60 (approuvée, ouverte). Dépend de #12, #13 (Iris), #57 et #61 (Iris).
**Intention** : retrouver une recette par son nom dans le catalogue et dans la fenêtre de choix du planning, et voir combien de fois elle est déjà prévue dans la semaine.

**Prompts utilisés** — reconstitué (templates 02 et 03)

```markdown
## Contexte
Projet Student Cook. Issue #41 (dépassement), décision à écrire : D17. Cas de test à ajouter.
S'appuie sur RecipeFilterService (#12) et la fenêtre de choix du planning (#13).

## Objectif
Plan SANS code (docs d'abord : DECISIONS, SPEC, TESTS), puis implémentation après validation :
paramètre q de GET /api/recipes et champ de recherche ; compteur « déjà n× cette semaine ».

## Contraintes
- Nom contenant le texte, sans casse ni accents, avec NameSorter::normalize() (COLLATE NOCASE ne gère pas les accents)
- Une seule règle, un seul paramètre pour le catalogue et la fenêtre de choix
- Combiné aux filtres (ET) ; texte vide = filtre inactif ; longueur max à proposer (422 sur q)
- Compteur par une route dédiée, une seule requête GROUP BY ; semaine lundi → dimanche
- Délai de frappe court, seule la dernière réponse est affichée ; champ accessible
```

**Gardé / modifié / refusé**
- Gardé : `q` normalisé côté serveur, 100 caractères au plus, route `GET /api/planning/counts?date=…`, pas de compteur dans `GET /api/recipes`.
- Ajouté en cours de route : le champ fonctionne aussi dans la fenêtre ouverte depuis l'Accueil (#61, d'Iris), sans compteur.

**Revue adverse** (commentaire sur la PR, relu sur le code sans exécution) : 3 points à corriger et 6 mineurs.

| Point de la revue | État dans la branche au 02/12 |
|---|---|
| 1. La fenêtre de choix ne s'ouvre plus si `/planning/counts` échoue | non corrigé : `Promise.all` toujours dans `planningView.js` |
| 2. Échap vide le champ `type="search"` au lieu de fermer la fenêtre | non corrigé : `type: 'search'` toujours en place |
| 3. « déjà n× » compte le créneau remplacé par « Changer » | ✅ accepté et documenté (`DESIGN_SYSTEM.md`), pas corrigé dans le code |
| 4 à 8 (délai non annulé, double requête, message de liste vide, DRY, normalisation répétée) | non traités dans les commits visibles |
| 9. Recherche retirée du hors-périmètre de la SPEC et implémentée dans le même commit | ✅ explicité dans la PR et D17 |

Autres commits : centrage du numéro des étapes sur la fiche ; titre du champ remplacé par un texte d'exemple, avec `aria-label` pour le nom accessible.

**Vérifications** (PR) : `curl` (`q=PATES` → 5 recettes, avec « Végétarien » → 2, `creme` → 1, espaces → 25, 101 caractères → 422, `q[]` → 422, compteurs `{"1":3,"2":1}`), scénario CN11 joué dans Chrome avec Playwright, fenêtre de l'Accueil testée.
**Non vérifié** : CN11 à la main, lecteur d'écran, téléphone réel, cas « pates » puis Échap.
**Verdict** : 🔁 approuvée par Iris (« RAS ») malgré les points 1 et 2 de sa propre revue : à corriger ou à justifier avant le merge.
**Ce que j'écrirais autrement** (proposition) : demander dans le prompt de ne jamais bloquer une action principale à cause d'une donnée facultative (le compteur), et de tester les touches Échap et Entrée dans la fenêtre. C'est un échec instructif à présenter en soutenance.

---

## Cinq prompts réutilisables

Dérivés des templates du binôme et des défauts rencontrés ci-dessus. Pas encore évalués avec `humain/EVAL_PROMPT.md`.

### P1 — Plan d'implémentation (template 02)

```markdown
## Contexte
Projet Student Cook. Issue #[NUMERO] : [FONCTIONNALITE]. Cas de test : [CAS].
Maquette : [CAPTURE_OU_AUCUNE]. Dépend de : [BRANCHE_OU_PR].
## Objectif
Propose un plan couche par couche SANS code : fichiers, ordre, transactions, ordre des erreurs.
Signale les écarts entre l'issue, la SPEC et le code actuel.
## Attends ma validation avant de coder.
```

### P2 — Implémentation (template 03)

```markdown
## Contexte
Plan validé : [RESUME]. Branche : [BRANCHE].
## Consigne
Implémente [COUCHE], en respectant AGENTS.md. Hors périmètre : [EXCLUSIONS].
Après chaque fichier : php -l ou node --check. Termine par sh scripts/verify.sh
et la liste de ce que tu n'as PAS testé.
```

### P3 — Corriger les retours de revue (prompt maison)

```markdown
## Contexte
PR #[NUMERO], issue #[ISSUE]. Commentaires de revue : <revue>[COMMENTAIRES]</revue>
## Consigne
Pour chaque commentaire : accepté ou refusé, avec la raison. Attends ma validation,
puis corrige les points acceptés sans rien changer d'autre.
Vérifie que [RESULTAT_A_PRESERVER] est identique avant et après.
```

### P4 — Revue adverse, en conversation neuve (template 04)

```markdown
## Contexte
Spécification : <spec>[SECTION_ET_CRITERES]</spec>  Code : <code>[FICHIERS_OU_DIFF]</code>
## Consigne
Liste uniquement les écarts, bugs et risques de sécurité, par gravité (fichier, ligne, impact,
correction). Teste aussi : double clic, réponse lente, serveur coupé, accents, listes vides.
Aucune remarque de style.
```

### P5 — Vérification avant PR (template 06)

```markdown
## Contexte
Fonctionnalité : [FONCTIONNALITE]. Cas : [CAS] de docs/TESTS.md.
## Consigne
Pour chaque cas, donne les actions et le résultat observable attendu. Sépare ce que tu as
exécuté (commande et résultat) de ce qui reste à vérifier à la main. Ajoute un cas limite
et un cas piège sur [POINT_SENSIBLE].
```
