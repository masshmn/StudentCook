<?php

declare(strict_types=1);

namespace StudentCook\Domain\Services;

use StudentCook\Domain\Exceptions\ValidationException;
use StudentCook\Domain\Repositories\IngredientRepository;
use StudentCook\Domain\Repositories\ShoppingCheckRepository;
use StudentCook\Domain\Repositories\ShoppingRepository;

/**
 * Liste de courses de la période courante (F4), calculée à chaque appel depuis le planning.
 * Règles de la SPEC § 4 « Portions par repas » (D7) :
 * - quantité d'un repas = quantité recette × portions du repas / portions de la recette (exacte) ;
 * - quantité affichée = arrondi SUPÉRIEUR de la somme exacte, par ingrédient ;
 * - coût d'une ligne calculé sur la somme exacte, puis arrondi au centime une seule fois ;
 * - sous-totaux par rayon, total et « Reste à payer » = sommes de ces coûts arrondis, comme un
 *   ticket de caisse : ce qui est affiché s'additionne toujours (D15, remplace l'arrondi unique de D10).
 */
final class ShoppingListService
{
    private ShoppingRepository $shopping;
    private ShoppingCheckRepository $checks;
    private IngredientRepository $ingredients;
    private PeriodService $periods;
    private RecipeCostService $costs;

    public function __construct()
    {
        $this->shopping = new ShoppingRepository();
        $this->checks = new ShoppingCheckRepository();
        $this->ingredients = new IngredientRepository();
        $this->periods = new PeriodService();
        $this->costs = new RecipeCostService();
    }

    /**
     * @param string $period day, week ou month, déjà validée
     * @return array{
     *     period: array{type: string, start: string, end: string, today: string},
     *     meal_count: int,
     *     items: list<array{
     *         ingredient_id: int, name: string, aisle: string, image: string, unit: string, quantity: int,
     *         cost_cents: int, checked: bool
     *     }>,
     *     aisle_totals: array<string, int>,
     *     total_cents: int,
     *     remaining_cents: int
     * } items et aisle_totals triés par rayon (ordre de la SPEC) ; listes vides si aucun repas sur la période
     */
    public function forCurrentPeriod(string $period): array
    {
        $today = $this->periods->today();
        $bounds = $this->currentBounds($period, $today);
        // Clés = ids cochés : isset() dans la boucle au lieu d'un in_array() par ligne.
        $checkedIds = array_flip($this->checks->findCheckedIds($period, $bounds['start']));

        $items = [];
        $aisleTotals = [];
        $remainingCents = 0;
        foreach ($this->linesBetween($bounds['start'], $bounds['end']) as $line) {
            $costCents = $line['cost_cents'];
            $aisleTotals[$line['aisle']] = ($aisleTotals[$line['aisle']] ?? 0) + $costCents;
            $checked = isset($checkedIds[$line['ingredient_id']]);
            if (!$checked) {
                $remainingCents += $costCents;
            }

            $items[] = [
                'ingredient_id' => $line['ingredient_id'],
                'name' => $line['name'],
                'aisle' => $line['aisle'],
                'image' => $line['image'],
                'unit' => $line['unit'],
                // Arrondi au supérieur en entiers : on achète au moins la quantité nécessaire.
                'quantity' => intdiv($line['numerator'] + $line['denominator'] - 1, $line['denominator']),
                'cost_cents' => $costCents,
                'checked' => $checked,
            ];
        }

        return [
            'period' => ['type' => $period, 'start' => $bounds['start'], 'end' => $bounds['end'], 'today' => $today],
            'meal_count' => $this->shopping->countMealsBetween($bounds['start'], $bounds['end']),
            'items' => $items,
            'aisle_totals' => $aisleTotals,
            'total_cents' => array_sum($aisleTotals),
            'remaining_cents' => $remainingCents,
        ];
    }

    /**
     * Total de la liste de courses entre deux dates (jauge de budget, D22) : même calcul que le ticket
     * de forCurrentPeriod(), sur n'importe quelle période, pour que la jauge et l'écran Courses soient égaux.
     *
     * @param string $start AAAA-MM-JJ, inclus
     * @param string $end AAAA-MM-JJ, inclus
     */
    public function totalBetween(string $start, string $end): int
    {
        return array_sum(array_column($this->linesBetween($start, $end), 'cost_cents'));
    }

    /**
     * Une ligne par ingrédient avec son coût, arrondi une seule fois (D15) : seul endroit de ce calcul.
     *
     * @return list<array<string, int|string>> lignes de aggregate() avec 'cost_cents'
     */
    private function linesBetween(string $start, string $end): array
    {
        return array_map(function (array $line): array {
            // Coût exact de la somme exacte (fraction numérateur / dénominateur), arrondi ici et nulle part ailleurs.
            $line['cost_cents'] = (int) round(
                $this->costs->lineCostThousandthsOfCent($line['numerator'], $line['price_per_unit'], $line['unit'])
                    / $line['denominator'] / 1000
            );
            return $line;
        }, $this->aggregate($this->shopping->findIngredientLinesBetween($start, $end)));
    }

    /**
     * PUT (true) ou DELETE (false) d'une case : seule la valeur enregistrée change.
     *
     * @param string $period day, week ou month, déjà validée
     * @throws ValidationException ingrédient absent du référentiel (422)
     */
    public function setChecked(string $period, int $ingredientId, bool $checked): void
    {
        if ($this->ingredients->countExisting([$ingredientId]) !== 1) {
            throw new ValidationException(['ingredient_id' => 'Ingrédient inconnu.']);
        }
        $this->checks->setChecked($period, $this->currentStart($period), $ingredientId, $checked);
    }

    // Seulement la période affichée : les cases des autres périodes ne bougent pas.
    public function resetChecks(string $period): void
    {
        $this->checks->resetPeriod($period, $this->currentStart($period));
    }

    /**
     * Toujours la période courante, calculée côté serveur (fuseau de bootstrap.php) : jamais une date du client.
     *
     * @return array{start: string, end: string}
     */
    private function currentBounds(string $period, string $today): array
    {
        return match ($period) {
            'day' => ['start' => $today, 'end' => $today],
            'week' => $this->periods->week($today),
            'month' => $this->periods->month($today),
        };
    }

    /*
     * Clé de la période dans shopping_check : le jour, le lundi ou le 1er du mois (DATA_MODEL.md).
     * Recalculée à chaque clic : une page ouverte avant minuit enregistre sur la nouvelle période
     * (revue de #16, conséquence voulue de « jamais une date du client »).
     */
    private function currentStart(string $period): string
    {
        return $this->currentBounds($period, $this->periods->today())['start'];
    }

    /**
     * Somme exacte par ingrédient, gardée en fraction d'entiers : 200 g × 1 / 3 ne vaut pas 66,67 g
     * mais 200/3 g, et trois repas comme celui-là font bien 200 g (un float donnerait 199,99… ou 200,00…01).
     * L'ordre des lignes (rayon puis nom) est conservé : un tableau PHP garde l'ordre d'insertion.
     *
     * @param list<array<string, int|string>> $lines lignes de ShoppingRepository::findIngredientLinesBetween()
     * @return list<array<string, int|string>> une ligne par ingrédient, avec 'numerator' et 'denominator'
     */
    private function aggregate(array $lines): array
    {
        $byIngredient = [];
        foreach ($lines as $line) {
            $id = $line['ingredient_id'];
            $numerator = $line['quantity'] * $line['meal_servings'];
            $denominator = $line['recipe_servings'];

            if (isset($byIngredient[$id])) {
                // a/b + c/d = (a×d + c×b) / (b×d), puis simplification pour garder des entiers petits.
                $previous = $byIngredient[$id];
                $numerator = $previous['numerator'] * $denominator + $numerator * $previous['denominator'];
                $denominator = $previous['denominator'] * $denominator;
            } else {
                $byIngredient[$id] = $line;
            }

            $divisor = $this->greatestCommonDivisor($numerator, $denominator);
            $byIngredient[$id]['numerator'] = intdiv($numerator, $divisor);
            $byIngredient[$id]['denominator'] = intdiv($denominator, $divisor);
        }

        return array_values($byIngredient);
    }

    // Algorithme d'Euclide ; les deux nombres sont strictement positifs (CHECK de schema.sql).
    private function greatestCommonDivisor(int $a, int $b): int
    {
        while ($b !== 0) {
            [$a, $b] = [$b, $a % $b];
        }
        return $a;
    }
}
