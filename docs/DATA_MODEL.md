# Modèle de données — Student Cook

> SQLite 3 · Foreign keys activées · Contraintes CHECK · Montants en centimes

## Diagramme conceptuel

```
┌──────────────────┐ 1      n ┌────────────────────┐ n      1 ┌──────────────┐
│   ingredients    │──────────│ recipe_ingredients │──────────│   recipes    │
│ (référentiel,    │          └────────────────────┘          └──────┬───────┘
│  lecture seule)  │                                            1 │       │ 1
└────────┬─────────┘                                              │       │
         │ 1                                                    n │       │ n
         │                                         ┌──────────────▼┐   ┌──▼────────────┐
         │ n                                       │ recipe_steps  │   │ meal_planning │
┌────────▼─────────┐                               └───────────────┘   └───────────────┘
│  shopping_check  │
└──────────────────┘
```

> v2.1 : `weekly_planning` (semaine + jour) est remplacée par `meal_planning` (une **date** par repas) pour servir les vues jour/semaine/mois avec la même requête par intervalle de dates. `shopping_check` est indexée par **période** (jour, semaine, mois).

## Tables

### `ingredients`

Référentiel d'ingrédients (F0), **rempli uniquement par `database/seed.sql`**. L'API n'expose qu'une lecture (`GET`) : aucun INSERT/UPDATE/DELETE depuis l'application.

```sql
CREATE TABLE ingredients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE COLLATE NOCASE,
    aisle TEXT NOT NULL CHECK(aisle IN ('Fruits & Légumes', 'Épicerie', 'Frais', 'Surgelés', 'Viandes & Poissons', 'Autres')),
    price_per_unit INTEGER NOT NULL CHECK(price_per_unit >= 0), -- centimes
    unit TEXT NOT NULL CHECK(unit IN ('kg', 'L', 'unité')),
    image TEXT NOT NULL UNIQUE CHECK(image GLOB '[a-z0-9]*.webp'
        AND substr(image, 1, length(image) - 5) NOT GLOB '*[^a-z0-9-]*'),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_ingredients_aisle ON ingredients(aisle);
```

**Règles** :
- `UNIQUE` sur `name` protège le seed contre les doublons
- Prix en centimes (INTEGER) pour éviter les problèmes d'arrondi
- Le formulaire de recette propose ces lignes dans une liste déroulante (triée par rayon puis nom)
- `RESTRICT` conservé par sécurité : même via un outil SQL, un ingrédient utilisé ne peut pas être supprimé
- `image` (D12) : nom d'un fichier de `frontend/img/ingredients/` (ex. `tomato.webp`), écrit à la main dans le seed (pas déduit du nom : « Œufs », « Épinards »). `NOT NULL` : le référentiel est fixe, chaque ingrédient a son image. `UNIQUE` : une image copiée sur un mauvais ingrédient est refusée. Même `CHECK` que `recipes.image` (nom simple, sans `/` ni `..`)

---

### `recipes`

Recettes du catalogue (F1).

```sql
CREATE TABLE recipes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE COLLATE NOCASE,
    prep_time INTEGER NOT NULL CHECK(prep_time > 0), -- minutes
    servings INTEGER NOT NULL CHECK(servings > 0),
    is_vegetarian INTEGER NOT NULL DEFAULT 0 CHECK(is_vegetarian IN (0, 1)),
    is_vegan INTEGER NOT NULL DEFAULT 0 CHECK(is_vegan IN (0, 1)),
    is_gluten_free INTEGER NOT NULL DEFAULT 0 CHECK(is_gluten_free IN (0, 1)),
    is_halal INTEGER NOT NULL DEFAULT 0 CHECK(is_halal IN (0, 1)),
    image TEXT CHECK(image IS NULL OR (image GLOB '[a-z0-9]*.webp'
        AND substr(image, 1, length(image) - 5) NOT GLOB '*[^a-z0-9-]*')),
    is_favorite INTEGER NOT NULL DEFAULT 0 CHECK(is_favorite IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK(is_vegan = 0 OR is_vegetarian = 1) -- végan ⇒ végétarien
);
```

**Règles** :
- Les drapeaux régime sont des booléens (0/1), déclaratifs (cochés par l'utilisateur)
- `is_halal` : drapeau déclaratif, pas de certification
- `image` (D12, D21) : nom d'un fichier de `database/data/photos/` (volume Docker) ; `NULL` = l'assiette affiche l'initiale. Deux origines : le seed (ex. `shakshuka.webp`, copié depuis `frontend/img/recipes/` par `init.php`) et les photos envoyées (nom généré par le serveur, 32 caractères hexadécimaux + `.webp`). Écrite seulement par `PUT` / `DELETE /api/recipes/{id}/photo` : créer ou modifier les champs d'une recette n'y touche pas. Le `CHECK` n'accepte qu'un nom simple (minuscules, chiffres, tirets), sans `/` ni `..`
- Fichier hors transaction (D21) : nouveau fichier écrit, puis base mise à jour (fichier supprimé si elle échoue), puis ancien fichier supprimé après le commit. Supprimer la recette supprime son fichier après le commit
- `is_favorite` (D20, schéma v4) : écrit seulement par `PUT` / `DELETE /api/recipes/{id}/favorite` ; créer une recette le laisse à 0, la modifier n'y touche pas. Le favori disparaît avec la ligne : aucun favori orphelin possible
- Suppression interdite si la recette est référencée dans `meal_planning` (RESTRICT)
- Le coût par portion est **calculé dynamiquement**, jamais stocké

---

### `recipe_ingredients`

Table de liaison entre recettes et ingrédients (quantités).

```sql
CREATE TABLE recipe_ingredients (
    recipe_id INTEGER NOT NULL,
    ingredient_id INTEGER NOT NULL,
    quantity INTEGER NOT NULL CHECK(quantity > 0), -- g (kg), mL (L) ou nombre de pièces (unité)
    PRIMARY KEY (recipe_id, ingredient_id),
    FOREIGN KEY (recipe_id) REFERENCES recipes(id) ON DELETE CASCADE,
    FOREIGN KEY (ingredient_id) REFERENCES ingredients(id) ON DELETE RESTRICT
);

-- Pas d'index sur recipe_id : la clé primaire (recipe_id, ingredient_id) le couvre déjà.
CREATE INDEX idx_recipe_ingredients_ingredient ON recipe_ingredients(ingredient_id);
```

**Règles** :
- Clé primaire composite (une seule quantité par ingrédient par recette) : un doublon dans le formulaire est refusé en 422 **avant** l'INSERT
- `ON DELETE CASCADE` côté recette (comme `recipe_steps`) : supprimer une recette non planifiée supprime ses lignes d'ingrédients ; une recette planifiée reste protégée par le `RESTRICT` de `meal_planning`. `RESTRICT` côté ingrédient : un ingrédient utilisé ne peut pas être supprimé
- `ingredient_id` doit exister dans le référentiel : vérifié côté serveur (422 « Ingrédient inconnu. »), la FK garantit le reste
- Quantités **entières** (0 décimale, décision D5) : g pour `kg`, mL pour `L`, nombre de pièces pour `unité` ; pas de conversion
- Modification d'une recette : **transaction** pour DELETE puis INSERT des nouveaux ingrédients

---

### `recipe_steps`

Étapes de préparation d'une recette (ordre important).

```sql
CREATE TABLE recipe_steps (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    recipe_id INTEGER NOT NULL,
    step_number INTEGER NOT NULL CHECK(step_number > 0),
    description TEXT NOT NULL,
    UNIQUE (recipe_id, step_number),
    FOREIGN KEY (recipe_id) REFERENCES recipes(id) ON DELETE CASCADE
);

-- Pas d'index sur recipe_id : UNIQUE (recipe_id, step_number) le couvre déjà.
```

**Règles** :
- `step_number` commence à 1 et doit être séquentiel (validé côté serveur)
- `ON DELETE CASCADE` : si on supprime une recette, ses étapes sont supprimées automatiquement
- Modification : **transaction** pour DELETE puis INSERT des nouvelles étapes

---

### `meal_planning`

Planning des repas (F3), une ligne par repas daté.

```sql
CREATE TABLE meal_planning (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    meal_date TEXT NOT NULL CHECK(meal_date = date(meal_date)), -- format YYYY-MM-DD valide
    meal_slot TEXT NOT NULL CHECK(meal_slot IN ('Midi', 'Soir')),
    recipe_id INTEGER NOT NULL,
    servings INTEGER NOT NULL CHECK(servings > 0), -- portions de ce repas (D7)
    UNIQUE (meal_date, meal_slot),
    FOREIGN KEY (recipe_id) REFERENCES recipes(id) ON DELETE RESTRICT
);

-- Pas d'index sur meal_date : UNIQUE (meal_date, meal_slot) le couvre déjà.
CREATE INDEX idx_meal_planning_recipe ON meal_planning(recipe_id);
```

**Règles** :
- `CHECK(meal_date = date(meal_date))` refuse une date mal formée ou inexistante (ex : `2026-02-30`)
- `UNIQUE` : un seul plat par créneau et par date
- `servings` (D7) = portions de ce repas ; si le client n'envoie rien, la requête d'écriture y met `recipes.servings` (`INSERT … SELECT … COALESCE(:servings, servings) FROM recipes … ON CONFLICT`, une seule requête : une recette supprimée entre-temps n'insère rien → 422). Pas de `DEFAULT` SQL possible (il dépendrait d'une autre table). La liste de courses multiplie chaque quantité par `mp.servings / r.servings` (calcul exact, arrondi une seule fois par ingrédient, au supérieur)
- `ON DELETE RESTRICT` : impossible de supprimer une recette tant qu'elle a un repas. D11 : le Repository supprime les repas passés puis la recette, **dans une transaction** ; s'il reste un repas daté d'aujourd'hui ou plus tard, le RESTRICT fait échouer la suppression, traduite en 409
- Les vues jour/semaine/mois font **la même requête** avec un intervalle `[debut, fin]` calculé par le Service
- Le format ISO `YYYY-MM-DD` permet de comparer les dates comme des chaînes (`BETWEEN`)

---

### `shopping_check`

État des cases à cocher de la liste de courses (F4), par période.

```sql
CREATE TABLE shopping_check (
    period_type TEXT NOT NULL CHECK(period_type IN ('jour', 'semaine', 'mois')),
    period_start TEXT NOT NULL CHECK(period_start = date(period_start)), -- date, lundi ou 1er du mois
    ingredient_id INTEGER NOT NULL,
    is_checked INTEGER NOT NULL DEFAULT 0 CHECK(is_checked IN (0, 1)),
    PRIMARY KEY (period_type, period_start, ingredient_id),
    FOREIGN KEY (ingredient_id) REFERENCES ingredients(id) ON DELETE CASCADE
);
```

**Règles** :
- Uniquement l'état des cases (la liste elle-même est **calculée** depuis `meal_planning`)
- Une période est identifiée par `(period_type, period_start)` : `('jour', '2026-11-15')`, `('semaine', '2026-11-16')`, `('mois', '2026-11-01')`
- Les cases sont indépendantes d'une période à l'autre (cocher dans « mois » ne coche pas « semaine »)
- `period_start` est toujours calculé par le Service (lundi pour une semaine, 1er pour un mois), jamais pris tel quel du client
- La clé primaire couvre déjà la recherche par période (pas d'index supplémentaire)
- L'API dit `day` / `week` / `month` ; `ShoppingCheckRepository` les traduit en `jour` / `semaine` / `mois` (valeurs du `CHECK`), le schéma ne change pas
- Routes (#16) : `PUT /api/shopping/checks/{id}?period=…` coche (`INSERT … ON CONFLICT … DO UPDATE SET is_checked = excluded.is_checked`), `DELETE /api/shopping/checks/{id}?period=…` décoche (même requête avec 0), `DELETE /api/shopping/checks?period=…` décoche toute la période, bouton « Tout décocher » (un seul `DELETE`, sans transaction). Ingrédient inconnu ou période absente / invalide : 422
- `GET /api/shopping` renvoie `checked` sur chaque ligne, `aisle_totals` (sous-total par rayon, dans l'ordre des rayons ; `[]` si la liste est vide) et `remaining_cents` (« Reste à payer », D10) : somme des `cost_cents` des lignes non cochées (D15)

---

### `budgets`

Budget de la semaine et budget du mois (dépassement, D23), chacun facultatif. Vide après init.

```sql
CREATE TABLE budgets (
    period_type TEXT PRIMARY KEY CHECK(period_type IN ('semaine', 'mois')),
    amount_cents INTEGER NOT NULL CHECK(amount_cents BETWEEN 1 AND 100000) -- 0,01 € à 1 000 €
);
```

**Règles** :
- Une ligne par type de période au plus (clé primaire) ; pas de ligne = pas de budget, donc pas de jauge
- Les deux budgets sont indépendants : aucun n'est calculé à partir de l'autre
- L'API dit `week` / `month` ; `BudgetRepository` les traduit en `semaine` / `mois`, comme `shopping_check`
- Le coût comparé n'est pas stocké : c'est le total de la liste de courses de la semaine ou du mois affiché (`ShoppingListService::totalBetween()`, D15)
- Routes : `GET /api/budget?view=…&date=…`, `PUT /api/budget/{week|month}` (`INSERT … ON CONFLICT … DO UPDATE`), `DELETE /api/budget/{week|month}`

---

## Requêtes importantes

### Coût d'une recette

```sql
SELECT
    r.id,
    r.name,
    ROUND(SUM(ri.quantity * i.price_per_unit
              / CASE WHEN i.unit = 'unité' THEN 1.0 ELSE 1000.0 END) / r.servings) AS cost_per_serving_cents
FROM recipes r
LEFT JOIN recipe_ingredients ri ON r.id = ri.recipe_id
LEFT JOIN ingredients i ON ri.ingredient_id = i.id
WHERE r.id = ?
GROUP BY r.id;
```

**Note** : Division par 1000 car quantités en g/mL et prix au kg/L ; **pas** de division pour `unité` (quantité = nombre de pièces, prix à la pièce).

---

### Planning sur une période (jour, semaine ou mois)

```sql
SELECT mp.meal_date, mp.meal_slot, r.id AS recipe_id, r.name
FROM meal_planning mp
JOIN recipes r ON r.id = mp.recipe_id
WHERE mp.meal_date BETWEEN :debut AND :fin
ORDER BY mp.meal_date, mp.meal_slot;
```

---

### Liste de courses pour une période

```sql
SELECT i.id AS ingredient_id, i.name, i.aisle, i.unit, i.price_per_unit,
       ri.quantity, mp.servings AS meal_servings, r.servings AS recipe_servings
FROM meal_planning mp
JOIN recipes r ON r.id = mp.recipe_id
JOIN recipe_ingredients ri ON ri.recipe_id = mp.recipe_id
JOIN ingredients i ON i.id = ri.ingredient_id
WHERE mp.meal_date BETWEEN :start AND :end
ORDER BY CASE aisle WHEN 'Fruits & Légumes' THEN 1 … WHEN 'Autres' THEN 6 END, i.name;
```

**Note** : la requête renvoie **une ligne par ingrédient et par repas**, sans `SUM` (`ShoppingRepository`). L'agrégation est faite par `ShoppingListService` (#15), car elle suit la règle D7 de la SPEC § 4 :
- quantité exacte = Σ `quantity × meal_servings / recipe_servings`, gardée en **fraction d'entiers** (un `SUM` en SQL donnerait un réel : 3 × 200/3 g = 199,99… g) ;
- quantité affichée = arrondi **supérieur** de cette somme ; coût d'une ligne calculé sur la somme exacte (formule de `RecipeCostService`) puis arrondi au centime **une seule fois** ; sous-totaux par rayon, total et reste à payer = **sommes des lignes arrondies**, comme un ticket de caisse (D15) : ce qui est affiché s'additionne toujours.
- Rayons dans l'ordre de la SPEC (`IngredientRepository::AISLE_ORDER`), pas alphabétique ; noms re-triés en français à l'écran.
- Le nombre de repas de la période (`meal_count`, D14) est un `SELECT COUNT(*) FROM meal_planning WHERE meal_date BETWEEN :start AND :end`, sur les mêmes bornes.
- `:start` et `:end` sont calculés par le Service à partir de la date du jour (voir SPEC § 4 « Périodes »).

---

## Points de vigilance

- [ ] **PRAGMA foreign_keys = ON** à chaque connexion (sinon RESTRICT/CASCADE ignorés)
- [ ] Normaliser les noms de recettes (accents) avant comparaison avec `COLLATE NOCASE`
- [ ] Calculer les bornes de période côté serveur (lundi, 1er du mois, dernier jour du mois)
- [ ] Toujours calculer les coûts et listes, jamais les stocker
- [ ] **Transactions** pour modifications multi-tables : `beginTransaction()` → UPDATE/DELETE/INSERT → `commit()` (ou `rollBack()` si erreur)
  - Exemple : modifier recette = UPDATE recipes + DELETE/INSERT recipe_ingredients + DELETE/INSERT recipe_steps
  - Exemple : réinitialiser les cases d'une période = un seul `DELETE` (pas de transaction nécessaire)
- [ ] Vérifier les contraintes CHECK côté serveur avant INSERT/UPDATE
- [ ] Montants : stocker en centimes, afficher en euros (2 décimales)
- [ ] Photos (D21) : un fichier n'est pas transactionnel ; ne supprimer l'ancien qu'après le commit, et le nouveau si la base échoue
