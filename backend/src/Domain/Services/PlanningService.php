<?php

declare(strict_types=1);

namespace StudentCook\Domain\Services;

use StudentCook\Domain\Exceptions\ValidationException;
use StudentCook\Domain\Repositories\PlanningRepository;

// Planning daté (F3) : période calculée ici, repas complétés par le coût de leur recette.
final class PlanningService
{
    private PlanningRepository $planning;
    private PeriodService $periods;
    private RecipeCatalogService $catalog;

    public function __construct()
    {
        $this->planning = new PlanningRepository();
        $this->periods = new PeriodService();
        $this->catalog = new RecipeCatalogService();
    }

    /**
     * @param string|null $date AAAA-MM-JJ déjà validée ; null = semaine courante
     * @return array{
     *     period: array{view: string, start: string, end: string, today: string, days: list<string>},
     *     meals: list<array{date: string, slot: string, servings: int, recipe: array<string, int|string>}>
     * }
     */
    public function week(?string $date): array
    {
        $today = $this->periods->today();
        $week = $this->periods->week($date ?? $today);

        // Le coût par portion vient du catalogue : la formule n'est écrite qu'une fois (RecipeCostService).
        $recipesById = array_column($this->catalog->listWithCost(), null, 'id');

        $meals = array_map(fn (array $meal): array => [
            'date' => $meal['meal_date'],
            'slot' => $meal['meal_slot'],
            'servings' => $meal['servings'],
            'recipe' => $recipesById[$meal['recipe_id']],
        ], $this->planning->findBetween($week['start'], $week['end']));

        return [
            'period' => ['view' => 'week', 'today' => $today, ...$week],
            'meals' => $meals,
        ];
    }

    /**
     * @param int|null $servings null = portions de la recette (D7)
     * @throws ValidationException recette inexistante (422, choix de l'issue #13)
     */
    public function assign(string $date, string $slot, int $recipeId, ?int $servings): void
    {
        if (!$this->planning->assign($date, $slot, $recipeId, $servings)) {
            throw new ValidationException(['recipe_id' => 'Recette introuvable.']);
        }
    }

    public function remove(string $date, string $slot): void
    {
        $this->planning->delete($date, $slot);
    }
}
