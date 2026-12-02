<?php

declare(strict_types=1);

namespace StudentCook\Domain\Repositories;

use Closure;
use PDO;
use PDOException;
use StudentCook\Domain\AbstractRepository;
use StudentCook\Domain\Exceptions\RecipeIsPlannedException;
use Throwable;

// Pas d'ORDER BY sur les noms : COLLATE NOCASE ignore les accents, le tri est fait par NameSorter.
final class RecipeRepository extends AbstractRepository
{
    // image et is_favorite sont lues mais jamais écrites par create() / update() :
    // l'image vient de replaceImage() (D21), le favori de setFavorite() (D20).
    private const RECIPE_COLUMNS = 'id, name, prep_time, servings,
        is_vegetarian, is_vegan, is_gluten_free, is_halal, image, is_favorite';

    /** @return list<array<string, int|string|null>> toutes les recettes, sans ordre garanti */
    public function findAll(): array
    {
        $statement = $this->pdo->prepare('SELECT ' . self::RECIPE_COLUMNS . ' FROM recipes');
        $statement->execute();
        return $statement->fetchAll();
    }

    /**
     * Lignes d'ingrédients de toutes les recettes en UNE requête (évite une requête par recette).
     *
     * @return array<int, list<array<string, int|string>>> [recipe_id => [['quantity', 'price_per_unit', 'unit'], ...]]
     */
    public function findAllIngredientLinesByRecipe(): array
    {
        $statement = $this->pdo->prepare(
            'SELECT ri.recipe_id, ri.quantity, i.price_per_unit, i.unit
             FROM recipe_ingredients ri
             JOIN ingredients i ON i.id = ri.ingredient_id'
        );
        $statement->execute();

        $linesByRecipe = [];
        foreach ($statement->fetchAll() as $line) {
            $linesByRecipe[$line['recipe_id']][] = $line;
        }
        return $linesByRecipe;
    }

    /**
     * Recette avec ses ingrédients (clé 'ingredients', sans ordre garanti) et ses étapes
     * dans l'ordre (clé 'steps').
     *
     * @return array<string, int|string|list<array<string, int|string>>>|null null si l'id n'existe pas
     */
    public function findById(int $id): ?array
    {
        $statement = $this->pdo->prepare(
            'SELECT ' . self::RECIPE_COLUMNS . ' FROM recipes WHERE id = :id'
        );
        $statement->execute([':id' => $id]);
        $recipe = $statement->fetch();
        if ($recipe === false) {
            return null;
        }

        $statement = $this->pdo->prepare(
            'SELECT i.id, i.name, i.aisle, i.unit, i.price_per_unit, i.image, ri.quantity
             FROM recipe_ingredients ri
             JOIN ingredients i ON i.id = ri.ingredient_id
             WHERE ri.recipe_id = :id'
        );
        $statement->execute([':id' => $id]);
        $recipe['ingredients'] = $statement->fetchAll();

        $statement = $this->pdo->prepare(
            'SELECT step_number, description FROM recipe_steps WHERE recipe_id = :id ORDER BY step_number'
        );
        $statement->execute([':id' => $id]);
        $recipe['steps'] = $statement->fetchAll();

        return $recipe;
    }

    /**
     * Noms bruts indexés par id : RecipeService y lit à la fois l'existence d'une recette
     * et les doublons de nom (comparaison sans accents : COLLATE NOCASE ignore la casse ASCII, pas les accents).
     *
     * @return array<int, string> [id => nom]
     */
    public function findAllNames(): array
    {
        $statement = $this->pdo->prepare('SELECT id, name FROM recipes');
        $statement->execute();

        return $statement->fetchAll(PDO::FETCH_KEY_PAIR);
    }

    /**
     * Écrit la recette, ses ingrédients et ses étapes dans une seule transaction :
     * tout ou rien (CL1 : aucune ligne orpheline si une insertion échoue).
     *
     * @param array<string, int|string|bool|list<string|array<string, int>>> $recipe forme décrite par RecipeValidator::validate()
     * @return int id de la recette créée
     */
    public function create(array $recipe): int
    {
        return $this->inTransaction(function () use ($recipe): int {
            $statement = $this->pdo->prepare(
                'INSERT INTO recipes (name, prep_time, servings, is_vegetarian, is_vegan, is_gluten_free, is_halal)
                 VALUES (:name, :prep_time, :servings, :is_vegetarian, :is_vegan, :is_gluten_free, :is_halal)'
            );
            $statement->execute($this->recipeParameters($recipe));
            $recipeId = (int) $this->pdo->lastInsertId();

            $this->insertIngredientsAndSteps($recipeId, $recipe);
            return $recipeId;
        });
    }

    /**
     * Remplace tous les champs, les ingrédients et les étapes dans une seule transaction.
     * UPDATE (et non suppression + recréation) : l'id ne change pas, donc les repas du planning
     * qui pointent vers cette recette affichent la nouvelle version sans toucher à meal_planning.
     *
     * @param array<string, int|string|bool|list<string|array<string, int>>> $recipe forme décrite par RecipeValidator::validate()
     * @return bool false si l'id n'existe pas (rien n'est écrit)
     */
    public function update(int $id, array $recipe): bool
    {
        return $this->inTransaction(function () use ($id, $recipe): bool {
            $statement = $this->pdo->prepare(
                'UPDATE recipes
                 SET name = :name, prep_time = :prep_time, servings = :servings,
                     is_vegetarian = :is_vegetarian, is_vegan = :is_vegan,
                     is_gluten_free = :is_gluten_free, is_halal = :is_halal
                 WHERE id = :id'
            );
            $statement->execute(['id' => $id, ...$this->recipeParameters($recipe)]);
            // SQLite compte les lignes trouvées, même si les valeurs n'ont pas changé : 0 = id inexistant.
            if ($statement->rowCount() === 0) {
                return false;
            }

            $this->pdo->prepare('DELETE FROM recipe_ingredients WHERE recipe_id = :recipe_id')
                ->execute(['recipe_id' => $id]);
            $this->pdo->prepare('DELETE FROM recipe_steps WHERE recipe_id = :recipe_id')
                ->execute(['recipe_id' => $id]);
            $this->insertIngredientsAndSteps($id, $recipe);
            return true;
        });
    }

    /**
     * D11 : repas passés puis recette, tout ou rien (ingrédients et étapes suivent par CASCADE).
     * $today en paramètre (écart à la convention delete(int $id)) : la frontière passé / à venir
     * est une règle métier, calculée par le Service.
     * Écart à la convention (bool) : l'image est renvoyée pour que le Service supprime le fichier
     * après le commit (D21).
     *
     * @return array{found: bool, image: string|null} found false si l'id n'existe pas ; image : celle de la recette supprimée
     * @throws RecipeIsPlannedException un repas d'aujourd'hui ou à venir reste (RESTRICT, 409)
     */
    public function delete(int $id, string $today): array
    {
        try {
            return $this->inTransaction(function () use ($id, $today): array {
                $this->pdo->prepare('DELETE FROM meal_planning WHERE recipe_id = :recipe_id AND meal_date < :today')
                    ->execute(['recipe_id' => $id, 'today' => $today]);

                $deleted = $this->findImage($id);
                $this->pdo->prepare('DELETE FROM recipes WHERE id = :id')->execute(['id' => $id]);
                return $deleted;
            });
        } catch (PDOException $exception) {
            // 23000 : seule contrainte possible ici, le RESTRICT de meal_planning.
            if ($exception->getCode() === '23000') {
                throw new RecipeIsPlannedException();
            }
            throw $exception;
        }
    }

    /** @return bool false si l'id n'existe pas */
    public function setFavorite(int $id, bool $isFavorite): bool
    {
        $statement = $this->pdo->prepare('UPDATE recipes SET is_favorite = :is_favorite WHERE id = :id');
        $statement->execute(['id' => $id, 'is_favorite' => (int) $isFavorite]);
        // SQLite compte les lignes trouvées, même si la valeur ne change pas : 0 = id inexistant.
        return $statement->rowCount() > 0;
    }

    /**
     * @return array{found: bool, image: string|null} found false si l'id n'existe pas
     */
    public function findImage(int $id): array
    {
        $statement = $this->pdo->prepare('SELECT image FROM recipes WHERE id = :id');
        $statement->execute(['id' => $id]);
        $recipe = $statement->fetch();
        return ['found' => $recipe !== false, 'image' => $recipe === false ? null : $recipe['image']];
    }

    /**
     * Remplace (ou retire, avec null) l'image de la recette ; lecture de l'ancienne et écriture
     * dans la même transaction, pour que le Service supprime le bon fichier après le commit (D21).
     *
     * @return array{found: bool, image: string|null} found false si l'id n'existe pas (rien n'est écrit) ;
     *     image : celle d'avant le remplacement
     */
    public function replaceImage(int $id, ?string $image): array
    {
        return $this->inTransaction(function () use ($id, $image): array {
            $previous = $this->findImage($id);
            if ($previous['found']) {
                $this->pdo->prepare('UPDATE recipes SET image = :image WHERE id = :id')
                    ->execute(['id' => $id, 'image' => $image]);
            }
            return $previous;
        });
    }

    /**
     * Colonnes de la table recipes, communes à l'INSERT et à l'UPDATE (drapeaux en 0/1 pour les CHECK).
     *
     * @param array<string, int|string|bool|list<string|array<string, int>>> $recipe
     * @return array<string, int|string>
     */
    private function recipeParameters(array $recipe): array
    {
        return [
            'name' => $recipe['name'],
            'prep_time' => $recipe['prep_time'],
            'servings' => $recipe['servings'],
            'is_vegetarian' => (int) $recipe['is_vegetarian'],
            'is_vegan' => (int) $recipe['is_vegan'],
            'is_gluten_free' => (int) $recipe['is_gluten_free'],
            'is_halal' => (int) $recipe['is_halal'],
        ];
    }

    /**
     * À appeler dans une transaction ouverte : les étapes sont numérotées 1, 2, 3… dans l'ordre reçu.
     *
     * @param array<string, int|string|bool|list<string|array<string, int>>> $recipe
     */
    private function insertIngredientsAndSteps(int $recipeId, array $recipe): void
    {
        $ingredientStatement = $this->pdo->prepare(
            'INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity)
             VALUES (:recipe_id, :ingredient_id, :quantity)'
        );
        foreach ($recipe['ingredients'] as $line) {
            $ingredientStatement->execute([
                'recipe_id' => $recipeId,
                'ingredient_id' => $line['ingredient_id'],
                'quantity' => $line['quantity'],
            ]);
        }

        $stepStatement = $this->pdo->prepare(
            'INSERT INTO recipe_steps (recipe_id, step_number, description)
             VALUES (:recipe_id, :step_number, :description)'
        );
        foreach ($recipe['steps'] as $index => $description) {
            $stepStatement->execute([
                'recipe_id' => $recipeId,
                'step_number' => $index + 1,
                'description' => $description,
            ]);
        }
    }

    /**
     * Exécute $work entre beginTransaction() et commit() ; rollBack() puis relance si quoi que ce soit échoue.
     *
     * @template T of int|bool|array
     * @param Closure(): T $work
     * @return T
     */
    private function inTransaction(Closure $work): int|bool|array
    {
        $this->pdo->beginTransaction();
        try {
            $result = $work();
            $this->pdo->commit();
            return $result;
        } catch (Throwable $exception) {
            // commit() raté peut déjà avoir clos la transaction : un rollBack() de trop masquerait l'erreur d'origine.
            if ($this->pdo->inTransaction()) {
                $this->pdo->rollBack();
            }
            throw $exception;
        }
    }
}
