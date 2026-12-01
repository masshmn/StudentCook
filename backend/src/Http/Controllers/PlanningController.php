<?php

declare(strict_types=1);

namespace StudentCook\Http\Controllers;

use StudentCook\Domain\Services\PlanningService;
use StudentCook\Domain\Services\RecipeService;
use StudentCook\Http\AbstractController;
use StudentCook\Http\Validation\PlanningValidator;

// Erreurs (422) levées en exceptions par le Validator ou le Service, traduites par index.php.
final class PlanningController extends AbstractController
{
    // GET /api/planning?view=day|week|month&date=AAAA-MM-JJ
    public function index(): void
    {
        $query = (new PlanningValidator())->validatePeriod($_GET);
        $planning = (new PlanningService())->period($query['view'], $query['date']);

        $planning['meals'] = array_map(function (array $meal): array {
            $meal['recipe'] = RecipeController::formatSummary($meal['recipe']);
            return $meal;
        }, $planning['meals']);

        $this->json($planning);
    }

    // GET /api/planning/counts?date=AAAA-MM-JJ — {"recipe_id": nombre de repas} de la semaine de cette date (D17).
    // (object) : un planning vide doit donner {} et non [].
    public function counts(): void
    {
        $date = (new PlanningValidator())->validateWeekCounts($_GET);

        $this->json((object) (new PlanningService())->weekCounts($date));
    }

    // POST /api/planning — ajout depuis la fiche recette.
    /** @param array<string, mixed> $body corps JSON décodé par le routeur */
    public function store(array $body): void
    {
        $meal = (new PlanningValidator())->validateCreation($body);
        (new PlanningService())->create($meal['date'], $meal['slot'], $meal['recipe_id'], $meal['servings']);

        // Compteurs de la fiche recalculés par le serveur : « à venir » suit D11 et le fuseau du serveur.
        $this->json([
            'date' => $meal['date'],
            'slot' => $meal['slot'],
            'meals' => (new RecipeService())->mealCounts($meal['recipe_id']),
        ], 201);
    }

    // PUT /api/planning/{date}/{slot} — ajoute ou remplace le repas du créneau.
    /** @param array<string, mixed> $body corps JSON décodé par le routeur */
    public function assign(string $date, string $slot, array $body): void
    {
        $meal = (new PlanningValidator())->validateAssignment($date, $slot, $body);
        (new PlanningService())->assign($date, $slot, $meal['recipe_id'], $meal['servings']);

        http_response_code(204);
    }

    // DELETE /api/planning/{date}/{slot}
    public function destroy(string $date, string $slot): void
    {
        (new PlanningValidator())->validateSlot($date, $slot);
        (new PlanningService())->remove($date, $slot);

        http_response_code(204);
    }
}
