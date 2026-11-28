<?php

declare(strict_types=1);

namespace StudentCook\Domain\Repositories;

use PDO;
use StudentCook\Domain\AbstractRepository;
use Throwable;

// Pas d'ORDER BY sur les noms : COLLATE NOCASE ignore les accents, le tri est fait par NameSorter.
final class RecipeRepository extends AbstractRepository
{
    private const RECIPE_COLUMNS = 'id, name, prep_time, servings,
        is_vegetarian, is_vegan, is_gluten_free, is_halal';

    /** @return list<array<string, int|string>> toutes les recettes, sans ordre garanti */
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
            'SELECT i.id, i.name, i.aisle, i.unit, i.price_per_unit, ri.quantity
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
     * Noms bruts : la comparaison sans accents se fait dans RecipeService
     * (COLLATE NOCASE ignore la casse ASCII, pas les accents).
     *
     * @return list<string>
     */
    public function findAllNames(): array
    {
        $statement = $this->pdo->prepare('SELECT name FROM recipes');
        $statement->execute();

        return $statement->fetchAll(PDO::FETCH_COLUMN);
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
        $this->pdo->beginTransaction();
        try {
            $recipeStatement = $this->pdo->prepare(
                'INSERT INTO recipes (name, prep_time, servings, is_vegetarian, is_vegan, is_gluten_free, is_halal)
                 VALUES (:name, :prep_time, :servings, :is_vegetarian, :is_vegan, :is_gluten_free, :is_halal)'
            );
            $recipeStatement->execute([
                'name' => $recipe['name'],
                'prep_time' => $recipe['prep_time'],
                'servings' => $recipe['servings'],
                'is_vegetarian' => (int) $recipe['is_vegetarian'],
                'is_vegan' => (int) $recipe['is_vegan'],
                'is_gluten_free' => (int) $recipe['is_gluten_free'],
                'is_halal' => (int) $recipe['is_halal'],
            ]);
            $recipeId = (int) $this->pdo->lastInsertId();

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

            $this->pdo->commit();
            return $recipeId;
        } catch (Throwable $exception) {
            // commit() raté peut déjà avoir clos la transaction : un rollBack() de trop masquerait l'erreur d'origine.
            if ($this->pdo->inTransaction()) {
                $this->pdo->rollBack();
            }
            throw $exception;
        }
    }
}
