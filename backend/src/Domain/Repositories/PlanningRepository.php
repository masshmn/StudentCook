<?php

declare(strict_types=1);

namespace StudentCook\Domain\Repositories;

use StudentCook\Domain\AbstractRepository;

final class PlanningRepository extends AbstractRepository
{
    /**
     * Dates AAAA-MM-JJ comparées comme des chaînes : l'ordre ISO est l'ordre chronologique.
     *
     * @param string $today AAAA-MM-JJ, compté comme « à venir » (D11)
     * @return array{past: int, upcoming: int}
     */
    public function countMealsByRecipe(int $recipeId, string $today): array
    {
        $statement = $this->pdo->prepare(
            'SELECT COUNT(CASE WHEN meal_date < :today THEN 1 END) AS past,
                    COUNT(CASE WHEN meal_date >= :today THEN 1 END) AS upcoming
             FROM meal_planning
             WHERE recipe_id = :recipe_id'
        );
        $statement->execute(['recipe_id' => $recipeId, 'today' => $today]);
        $counts = $statement->fetch();

        return ['past' => (int) $counts['past'], 'upcoming' => (int) $counts['upcoming']];
    }
}
