<?php

declare(strict_types=1);

namespace StudentCook\Domain\Services;

use StudentCook\Domain\Exceptions\RecipeNotFoundException;
use StudentCook\Domain\Exceptions\SlotTakenException;
use StudentCook\Domain\Exceptions\ValidationException;
use StudentCook\Domain\Repositories\PlanningRepository;
use StudentCook\Domain\Repositories\RecipeRepository;

// Planning daté (F3) : période calculée ici, repas complétés par le coût de leur recette.
final class PlanningService
{
    // Midi et Soir (CHECK de meal_planning).
    private const SLOTS_PER_DAY = 2;
    // Jours proposés par « Ajouter au planning » sur la fiche (#37) ; l'API accepte toute date valide.
    private const PLANNABLE_DAYS = 14;

    private PlanningRepository $planning;
    private PeriodService $periods;
    private RecipeCatalogService $catalog;
    private RecipeRepository $recipes;
    private RecipeCostService $costs;

    public function __construct()
    {
        $this->planning = new PlanningRepository();
        $this->periods = new PeriodService();
        $this->catalog = new RecipeCatalogService();
        $this->recipes = new RecipeRepository();
        $this->costs = new RecipeCostService();
    }

    /**
     * @param string $view day, week ou month, déjà validée
     * @param string|null $date AAAA-MM-JJ déjà validée ; null = période courante
     * @return array{
     *     period: array{
     *         view: string, start: string, end: string, today: string, days: list<string>, grid?: list<string>,
     *         previous: string, next: string, anchor: string, slot_count: int
     *     },
     *     meals: list<array{
     *         date: string, slot: string, servings: int, cost_cents: int, recipe: array<string, int|string>
     *     }>
     * }
     */
    public function period(string $view, ?string $date): array
    {
        $today = $this->periods->today();
        $period = $this->periods->forView($view, $date ?? $today);

        // Lignes lues une fois, pour le coût par portion (catalogue) et le coût des repas (RecipeCostService).
        $linesByRecipe = $this->recipes->findAllIngredientLinesByRecipe();
        $recipesById = array_column($this->catalog->listWithCost($linesByRecipe), null, 'id');

        // Entre start et end seulement : les jours grisés de la grille du mois (grid) restent vides (#14).
        $meals = array_map(fn (array $meal): array => [
            'date' => $meal['meal_date'],
            'slot' => $meal['meal_slot'],
            'servings' => $meal['servings'],
            // Coût du repas pour ses portions (maquette de la vue Jour), arrondi une seule fois.
            'cost_cents' => $this->costs->costForServingsCents(
                $linesByRecipe[$meal['recipe_id']] ?? [],
                $recipesById[$meal['recipe_id']]['servings'],
                $meal['servings'],
            ),
            'recipe' => $recipesById[$meal['recipe_id']],
        ], $this->planning->findBetween($period['start'], $period['end']));

        return [
            'period' => [
                'view' => $view,
                'today' => $today,
                ...$period,
                // Date de départ quand on change de vue (D16) : aujourd'hui s'il est affiché, sinon le 1er jour.
                'anchor' => $today >= $period['start'] && $today <= $period['end'] ? $today : $period['start'],
                'slot_count' => count($period['days']) * self::SLOTS_PER_DAY,
            ],
            'meals' => $meals,
        ];
    }

    /**
     * Combien de fois chaque recette est déjà planifiée dans la semaine (lundi → dimanche) de $date (D17),
     * pour « déjà 2× cette semaine » dans la fenêtre de choix.
     *
     * @param string $date AAAA-MM-JJ déjà validée (le jour du créneau choisi)
     * @return array<int, int> nombre de repas, indexé par identifiant de recette (absente = 0)
     */
    public function weekCounts(string $date): array
    {
        $week = $this->periods->week($date);

        return $this->planning->countByRecipeBetween($week['start'], $week['end']);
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

    /**
     * Statique : la fiche recette n'a pas besoin des repositories que construit le constructeur.
     *
     * @return list<string> AAAA-MM-JJ, à partir d'aujourd'hui (D16 : le navigateur ne calcule pas de date)
     */
    public static function plannableDays(): array
    {
        return (new PeriodService())->daysFromToday(self::PLANNABLE_DAYS);
    }

    /**
     * @param int|null $servings null = portions de la recette (D7)
     * @throws SlotTakenException
     * @throws RecipeNotFoundException 404 (choix de l'issue #37, différent du 422 d'assign())
     */
    public function create(string $date, string $slot, int $recipeId, ?int $servings): void
    {
        if ($this->planning->insertIfSlotFree($date, $slot, $recipeId, $servings)) {
            return;
        }
        $takenBy = $this->planning->findRecipeNameAt($date, $slot);
        if ($takenBy !== null) {
            throw new SlotTakenException($takenBy);
        }
        throw new RecipeNotFoundException();
    }

    public function remove(string $date, string $slot): void
    {
        $this->planning->delete($date, $slot);
    }
}
