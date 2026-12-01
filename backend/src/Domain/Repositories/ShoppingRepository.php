<?php

declare(strict_types=1);

namespace StudentCook\Domain\Repositories;

use StudentCook\Domain\AbstractRepository;

// Liste de courses (F4) : lecture seule du planning, la liste n'est jamais stockée.
final class ShoppingRepository extends AbstractRepository
{
    /**
     * Une ligne par ingrédient de chaque repas de la période, sans agrégation : la somme exacte
     * avec les portions du repas (D7) et l'arrondi au supérieur sont faits par ShoppingListService.
     * Dates AAAA-MM-JJ comparées comme des chaînes : l'ordre ISO est l'ordre chronologique.
     *
     * @param string $start AAAA-MM-JJ, inclus
     * @param string $end AAAA-MM-JJ, inclus
     * @return list<array{
     *     ingredient_id: int, name: string, aisle: string, image: string, unit: string, price_per_unit: int,
     *     quantity: int, meal_servings: int, recipe_servings: int
     * }> triées par rayon (ordre de la SPEC) puis nom
     */
    public function findIngredientLinesBetween(string $start, string $end): array
    {
        $statement = $this->pdo->prepare(
            'SELECT i.id AS ingredient_id, i.name, i.aisle, i.image, i.unit, i.price_per_unit,
                    ri.quantity, mp.servings AS meal_servings, r.servings AS recipe_servings
             FROM meal_planning mp
             JOIN recipes r ON r.id = mp.recipe_id
             JOIN recipe_ingredients ri ON ri.recipe_id = mp.recipe_id
             JOIN ingredients i ON i.id = ri.ingredient_id
             WHERE mp.meal_date BETWEEN :start AND :end
             ORDER BY ' . IngredientRepository::AISLE_ORDER . ', i.name'
        );
        $statement->execute([':start' => $start, ':end' => $end]);

        return $statement->fetchAll();
    }

    /**
     * Nombre de repas planifiés sur la période (D14), affiché à côté des dates.
     *
     * @param string $start AAAA-MM-JJ, inclus
     * @param string $end AAAA-MM-JJ, inclus
     */
    public function countMealsBetween(string $start, string $end): int
    {
        $statement = $this->pdo->prepare(
            'SELECT COUNT(*) FROM meal_planning WHERE meal_date BETWEEN :start AND :end'
        );
        $statement->execute([':start' => $start, ':end' => $end]);

        return (int) $statement->fetchColumn();
    }
}
