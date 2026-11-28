<?php

declare(strict_types=1);

namespace StudentCook\Domain\Repositories;

use StudentCook\Domain\AbstractRepository;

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
}
