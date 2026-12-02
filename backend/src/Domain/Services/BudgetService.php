<?php

declare(strict_types=1);

namespace StudentCook\Domain\Services;

use StudentCook\Domain\Repositories\BudgetRepository;

/**
 * Jauge de budget du planning (dépassement, D23). Les deux budgets sont indépendants : la vue Semaine
 * n'utilise que le budget de la semaine, la vue Mois que celui du mois, la vue Jour aucun.
 */
final class BudgetService
{
    private BudgetRepository $budgets;
    private PeriodService $periods;
    private ShoppingListService $shopping;

    public function __construct()
    {
        $this->budgets = new BudgetRepository();
        $this->periods = new PeriodService();
        $this->shopping = new ShoppingListService();
    }

    /**
     * @param string $view day, week ou month, déjà validée
     * @param string|null $date AAAA-MM-JJ déjà validée ; null = aujourd'hui
     * @return array{
     *     budgets: array{week: int|null, month: int|null},
     *     gauge: array{period: string, start: string, end: string, total_cents: int, budget_cents: int|null,
     *         remaining_cents: int|null}|null
     * } gauge null en vue Jour ; budget_cents et remaining_cents null sans budget pour cette période ;
     *   remaining_cents négatif = dépassement
     */
    public function forView(string $view, ?string $date): array
    {
        $budgets = $this->budgets->findAll();
        if ($view !== 'week' && $view !== 'month') {
            return ['budgets' => $budgets, 'gauge' => null];
        }

        $day = $date ?? $this->periods->today();
        // Bornes de la période affichée (lundi → dimanche, 1er → dernier jour), pas de la période courante.
        $bounds = $view === 'week' ? $this->periods->week($day) : $this->periods->month($day);
        // Coût renvoyé même sans budget : l'écran l'affiche pour aider à choisir un montant (ajustement UX de D23).
        $totalCents = $this->shopping->totalBetween($bounds['start'], $bounds['end']);
        $budgetCents = $budgets[$view];

        return [
            'budgets' => $budgets,
            'gauge' => [
                'period' => $view,
                'start' => $bounds['start'],
                'end' => $bounds['end'],
                'total_cents' => $totalCents,
                'budget_cents' => $budgetCents,
                'remaining_cents' => $budgetCents === null ? null : $budgetCents - $totalCents,
            ],
        ];
    }
}
