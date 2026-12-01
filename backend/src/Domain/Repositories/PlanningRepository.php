<?php

declare(strict_types=1);

namespace StudentCook\Domain\Repositories;

use StudentCook\Domain\AbstractRepository;

// Dates AAAA-MM-JJ comparées comme des chaînes : l'ordre ISO est l'ordre chronologique.
final class PlanningRepository extends AbstractRepository
{
    /**
     * @param string $start AAAA-MM-JJ, inclus
     * @param string $end AAAA-MM-JJ, inclus
     * @return list<array{meal_date: string, meal_slot: string, recipe_id: int, servings: int}>
     */
    public function findBetween(string $start, string $end): array
    {
        $statement = $this->pdo->prepare(
            'SELECT meal_date, meal_slot, recipe_id, servings
             FROM meal_planning
             WHERE meal_date BETWEEN :start AND :end'
        );
        $statement->execute([':start' => $start, ':end' => $end]);
        return $statement->fetchAll();
    }

    /**
     * Nombre de repas par recette sur la période (D17). Une seule requête : les recettes absentes de la
     * période n'ont pas de ligne (compteur à 0 pour l'appelant). Les portions ne comptent pas, un repas = 1.
     *
     * @param string $start AAAA-MM-JJ, inclus
     * @param string $end AAAA-MM-JJ, inclus
     * @return array<int, int> nombre de repas, indexé par identifiant de recette
     */
    public function countByRecipeBetween(string $start, string $end): array
    {
        $statement = $this->pdo->prepare(
            'SELECT recipe_id, COUNT(*) AS meal_count
             FROM meal_planning
             WHERE meal_date BETWEEN :start AND :end
             GROUP BY recipe_id'
        );
        $statement->execute([':start' => $start, ':end' => $end]);

        $counts = [];
        foreach ($statement->fetchAll() as $row) {
            $counts[(int) $row['recipe_id']] = (int) $row['meal_count'];
        }
        return $counts;
    }

    /**
     * Ajoute le repas ou remplace celui du créneau (UNIQUE(meal_date, meal_slot)).
     * Une seule requête : la recette est lue au moment de l'écriture, donc une recette supprimée
     * entre-temps (autre onglet) n'insère rien au lieu de lever une erreur de clé étrangère.
     * Sans portions, celles de la recette (D7).
     *
     * @return bool false si la recette n'existe pas
     */
    public function assign(string $date, string $slot, int $recipeId, ?int $servings): bool
    {
        return $this->insertMeal(
            $date,
            $slot,
            $recipeId,
            $servings,
            'DO UPDATE SET recipe_id = excluded.recipe_id, servings = excluded.servings',
        );
    }

    /**
     * Comme assign(), mais un créneau déjà pris reste intact (D10) : DO NOTHING plutôt qu'une
     * violation de UNIQUE, donc pas d'erreur SQL même si un autre onglet écrit au même instant.
     *
     * @return bool false si rien n'est écrit : créneau pris ou recette inexistante
     */
    public function insertIfSlotFree(string $date, string $slot, int $recipeId, ?int $servings): bool
    {
        return $this->insertMeal($date, $slot, $recipeId, $servings, 'DO NOTHING');
    }

    /** @param string $onConflict clause fixe écrite dans cette classe, jamais une donnée reçue */
    private function insertMeal(string $date, string $slot, int $recipeId, ?int $servings, string $onConflict): bool
    {
        // Le WHERE est obligatoire avant ON CONFLICT dans un INSERT … SELECT (ambiguïté de syntaxe SQLite).
        $statement = $this->pdo->prepare(
            "INSERT INTO meal_planning (meal_date, meal_slot, recipe_id, servings)
             SELECT :meal_date, :meal_slot, id, COALESCE(:servings, servings)
             FROM recipes
             WHERE id = :recipe_id
             ON CONFLICT (meal_date, meal_slot) {$onConflict}"
        );
        $statement->execute([
            ':meal_date' => $date,
            ':meal_slot' => $slot,
            ':recipe_id' => $recipeId,
            ':servings' => $servings,
        ]);
        return $statement->rowCount() === 1;
    }

    // null si le créneau est libre.
    public function findRecipeNameAt(string $date, string $slot): ?string
    {
        $statement = $this->pdo->prepare(
            'SELECT recipes.name
             FROM meal_planning
             JOIN recipes ON recipes.id = meal_planning.recipe_id
             WHERE meal_date = :meal_date AND meal_slot = :meal_slot'
        );
        $statement->execute([':meal_date' => $date, ':meal_slot' => $slot]);
        $name = $statement->fetchColumn();
        return $name === false ? null : $name;
    }

    // Retirer un créneau déjà vide n'est pas une erreur : le résultat voulu est atteint.
    public function delete(string $date, string $slot): void
    {
        $statement = $this->pdo->prepare(
            'DELETE FROM meal_planning WHERE meal_date = :meal_date AND meal_slot = :meal_slot'
        );
        $statement->execute([':meal_date' => $date, ':meal_slot' => $slot]);
    }

    /**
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
