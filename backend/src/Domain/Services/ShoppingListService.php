<?php

declare(strict_types=1);

namespace StudentCook\Domain\Services;

use StudentCook\Domain\Repositories\ShoppingRepository;

/**
 * Liste de courses de la période courante (F4), calculée à chaque appel depuis le planning.
 * Règles de la SPEC § 4 « Portions par repas » (D7) :
 * - quantité d'un repas = quantité recette × portions du repas / portions de la recette (exacte) ;
 * - quantité affichée = arrondi SUPÉRIEUR de la somme exacte, par ingrédient ;
 * - coût d'une ligne calculé sur la somme exacte ; total arrondi une seule fois.
 */
final class ShoppingListService
{
    private ShoppingRepository $shopping;
    private PeriodService $periods;
    private RecipeCostService $costs;

    public function __construct()
    {
        $this->shopping = new ShoppingRepository();
        $this->periods = new PeriodService();
        $this->costs = new RecipeCostService();
    }

    /**
     * @param string $period day, week ou month, déjà validée
     * @return array{
     *     period: array{type: string, start: string, end: string, today: string},
     *     meal_count: int,
     *     items: list<array{ingredient_id: int, name: string, aisle: string, unit: string, quantity: int, cost_cents: int}>,
     *     total_cents: int
     * } items triés par rayon (ordre de la SPEC) ; liste vide si aucun repas sur la période
     */
    public function forCurrentPeriod(string $period): array
    {
        // Toujours la période courante, calculée côté serveur (fuseau de bootstrap.php) : jamais une date du client.
        $today = $this->periods->today();
        $bounds = match ($period) {
            'day' => ['start' => $today, 'end' => $today],
            'week' => $this->periods->week($today),
            'month' => $this->periods->month($today),
        };

        $items = [];
        $totalThousandthsOfCent = 0.0;
        foreach ($this->aggregate($this->shopping->findIngredientLinesBetween($bounds['start'], $bounds['end'])) as $line) {
            // Coût exact de la somme exacte (fraction numérateur / dénominateur) : aucun arrondi intermédiaire.
            $exactCost = $this->costs->lineCostThousandthsOfCent($line['numerator'], $line['price_per_unit'], $line['unit'])
                / $line['denominator'];
            $totalThousandthsOfCent += $exactCost;

            $items[] = [
                'ingredient_id' => $line['ingredient_id'],
                'name' => $line['name'],
                'aisle' => $line['aisle'],
                'unit' => $line['unit'],
                // Arrondi au supérieur en entiers : on achète au moins la quantité nécessaire.
                'quantity' => intdiv($line['numerator'] + $line['denominator'] - 1, $line['denominator']),
                // Arrondi pour l'affichage de la ligne seulement ; le total part des coûts exacts.
                'cost_cents' => (int) round($exactCost / 1000),
            ];
        }

        return [
            'period' => ['type' => $period, 'start' => $bounds['start'], 'end' => $bounds['end'], 'today' => $today],
            'meal_count' => $this->shopping->countMealsBetween($bounds['start'], $bounds['end']),
            'items' => $items,
            'total_cents' => (int) round($totalThousandthsOfCent / 1000),
        ];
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
