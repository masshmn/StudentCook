-- Schéma Student Cook — SQLite 3
-- Source : docs/DATA_MODEL.md
-- Exécuté par database/init.php (dans une transaction, avec PRAGMA foreign_keys = ON).
-- Montants en centimes (INTEGER), quantités entières (g, mL ou nombre de pièces).

-- ---------------------------------------------------------------------------
-- Référentiel d'ingrédients (F0) : rempli uniquement par seed.sql, lecture seule.
-- ---------------------------------------------------------------------------
CREATE TABLE ingredients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE COLLATE NOCASE,
    aisle TEXT NOT NULL CHECK(aisle IN ('Fruits & Légumes', 'Épicerie', 'Frais', 'Surgelés', 'Viandes & Poissons', 'Autres')),
    price_per_unit INTEGER NOT NULL CHECK(price_per_unit >= 0), -- centimes par kg, par L ou par pièce
    unit TEXT NOT NULL CHECK(unit IN ('kg', 'L', 'unité')),
    -- D12 : image dans frontend/img/ingredients/, écrite à la main dans le seed (référentiel fixe : jamais NULL).
    -- Nom de fichier simple (minuscules, chiffres, tirets) : aucun « / » ni « .. » ne peut sortir du dossier.
    image TEXT NOT NULL UNIQUE CHECK(image GLOB '[a-z0-9]*.webp'
        AND substr(image, 1, length(image) - 5) NOT GLOB '*[^a-z0-9-]*'),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_ingredients_aisle ON ingredients(aisle);

-- ---------------------------------------------------------------------------
-- Recettes (F1). Le coût par portion est calculé, jamais stocké.
-- ---------------------------------------------------------------------------
CREATE TABLE recipes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE COLLATE NOCASE,
    prep_time INTEGER NOT NULL CHECK(prep_time > 0), -- minutes
    servings INTEGER NOT NULL CHECK(servings > 0),
    is_vegetarian INTEGER NOT NULL DEFAULT 0 CHECK(is_vegetarian IN (0, 1)),
    is_vegan INTEGER NOT NULL DEFAULT 0 CHECK(is_vegan IN (0, 1)),
    is_gluten_free INTEGER NOT NULL DEFAULT 0 CHECK(is_gluten_free IN (0, 1)),
    is_halal INTEGER NOT NULL DEFAULT 0 CHECK(is_halal IN (0, 1)),
    -- D12, D21 : photo du plat dans database/data/photos/ (NULL = initiale) : image du seed copiée
    -- par init.php, ou photo envoyée (nom généré par le serveur). Jamais écrite par POST / PUT de la recette.
    -- Nom de fichier simple (minuscules, chiffres, tirets) : aucun « / » ni « .. » ne peut sortir du dossier.
    image TEXT CHECK(image IS NULL OR (image GLOB '[a-z0-9]*.webp'
        AND substr(image, 1, length(image) - 5) NOT GLOB '*[^a-z0-9-]*')),
    is_favorite INTEGER NOT NULL DEFAULT 0 CHECK(is_favorite IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK(is_vegan = 0 OR is_vegetarian = 1) -- végan ⇒ végétarien
);

-- ---------------------------------------------------------------------------
-- Ingrédients d'une recette. La clé primaire composite garantit
-- UNIQUE(recipe_id, ingredient_id) : un ingrédient une seule fois par recette.
-- CASCADE côté recette : supprimer une recette supprime ses lignes d'ingrédients
-- (un repas d'aujourd'hui ou à venir bloque la suppression : RESTRICT de meal_planning, D11).
-- RESTRICT côté ingrédient : un ingrédient utilisé ne peut pas être supprimé.
-- ---------------------------------------------------------------------------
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

-- ---------------------------------------------------------------------------
-- Étapes d'une recette (ordre : step_number à partir de 1).
-- ---------------------------------------------------------------------------
CREATE TABLE recipe_steps (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    recipe_id INTEGER NOT NULL,
    step_number INTEGER NOT NULL CHECK(step_number > 0),
    description TEXT NOT NULL,
    UNIQUE (recipe_id, step_number),
    FOREIGN KEY (recipe_id) REFERENCES recipes(id) ON DELETE CASCADE
);

-- Pas d'index sur recipe_id : UNIQUE (recipe_id, step_number) le couvre déjà.

-- ---------------------------------------------------------------------------
-- Planning (F3) : un repas = une date + un créneau. Vide après init.
-- RESTRICT : une recette avec un repas d'aujourd'hui ou à venir ne peut pas être supprimée (409) ;
-- ses repas passés sont supprimés avec elle, dans la même transaction (D11).
-- ---------------------------------------------------------------------------
CREATE TABLE meal_planning (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    meal_date TEXT NOT NULL CHECK(meal_date = date(meal_date)), -- AAAA-MM-JJ valide
    meal_slot TEXT NOT NULL CHECK(meal_slot IN ('Midi', 'Soir')),
    recipe_id INTEGER NOT NULL,
    servings INTEGER NOT NULL CHECK(servings > 0), -- portions de ce repas (D7)
    UNIQUE (meal_date, meal_slot),
    FOREIGN KEY (recipe_id) REFERENCES recipes(id) ON DELETE RESTRICT
);

-- Pas d'index sur meal_date : UNIQUE (meal_date, meal_slot) le couvre déjà.
CREATE INDEX idx_meal_planning_recipe ON meal_planning(recipe_id);

-- ---------------------------------------------------------------------------
-- Cases cochées de la liste de courses (F4), par période. Vide après init.
-- ---------------------------------------------------------------------------
CREATE TABLE shopping_check (
    period_type TEXT NOT NULL CHECK(period_type IN ('jour', 'semaine', 'mois')),
    period_start TEXT NOT NULL CHECK(period_start = date(period_start)), -- date, lundi ou 1er du mois
    ingredient_id INTEGER NOT NULL,
    is_checked INTEGER NOT NULL DEFAULT 0 CHECK(is_checked IN (0, 1)),
    PRIMARY KEY (period_type, period_start, ingredient_id),
    FOREIGN KEY (ingredient_id) REFERENCES ingredients(id) ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- Budgets du planning (dépassement, D23) : semaine et mois, indépendants et facultatifs.
-- Pas de ligne = pas de budget. Le coût comparé n'est pas stocké : c'est le total de la liste de courses.
-- ---------------------------------------------------------------------------
CREATE TABLE budgets (
    period_type TEXT PRIMARY KEY CHECK(period_type IN ('semaine', 'mois')),
    amount_cents INTEGER NOT NULL CHECK(amount_cents BETWEEN 1 AND 100000) -- 0,01 € à 1 000 €
);
