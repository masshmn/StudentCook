<?php

declare(strict_types=1);

namespace StudentCook\Domain\Services;

use UnexpectedValueException;

// Coût d'une recette, SPEC §4 : ligne = quantité × prix / 1000 (kg, L) ou quantité × prix (unité).
final class RecipeCostService
{
    /**
     * @param list<array<string, int|string>> $lines lignes avec 'quantity', 'price_per_unit' (centimes) et 'unit'
     * @return int coût par portion en centimes
     */
    public function costPerServingCents(array $lines, int $servings): int
    {
        return $this->costForServingsCents($lines, $servings, 1);
    }

    /**
     * Coût d'un repas du planning pour $servings portions (vue Jour, #14) : même proportion que la
     * liste de courses (D7), quantités × portions du repas ÷ portions de la recette.
     *
     * @param list<array<string, int|string>> $lines lignes avec 'quantity', 'price_per_unit' (centimes) et 'unit'
     * @return int coût en centimes
     */
    public function costForServingsCents(array $lines, int $recipeServings, int $servings): int
    {
        return $this->shareCents($this->totalThousandthsOfCent($lines), $recipeServings, $servings);
    }

    /**
     * Coût d'un repas de 1 à $maxServings portions (fiche, #37), le total exact n'étant calculé qu'une fois.
     *
     * @param list<array<string, int|string>> $lines lignes avec 'quantity', 'price_per_unit' (centimes) et 'unit'
     * @return list<int> centimes ; l'indice 0 correspond à 1 portion
     */
    public function mealCostsCents(array $lines, int $recipeServings, int $maxServings): array
    {
        $total = $this->totalThousandthsOfCent($lines);
        return array_map(
            fn (int $servings): int => $this->shareCents($total, $recipeServings, $servings),
            range(1, $maxServings),
        );
    }

    // Un seul arrondi, au résultat final (règle de la SPEC) : pas « coût par portion arrondi × portions ».
    private function shareCents(int $totalThousandthsOfCent, int $recipeServings, int $servings): int
    {
        return (int) round($totalThousandthsOfCent * $servings / (1000 * $recipeServings));
    }

    /**
     * @param list<array<string, int|string>> $lines lignes avec 'quantity', 'price_per_unit' (centimes) et 'unit'
     * @return int coût total de la recette (toutes portions) en centimes
     */
    public function totalCents(array $lines): int
    {
        return (int) round($this->totalThousandthsOfCent($lines) / 1000);
    }

    /** Coût d'une ligne en centimes, arrondi pour l'affichage seulement (les totaux partent des valeurs exactes). */
    public function lineCostCents(int $quantity, int $pricePerUnit, string $unit): int
    {
        return (int) round($this->lineCostThousandthsOfCent($quantity, $pricePerUnit, $unit) / 1000);
    }

    /** @param list<array<string, int|string>> $lines */
    private function totalThousandthsOfCent(array $lines): int
    {
        $total = 0;
        foreach ($lines as $line) {
            $total += $this->lineCostThousandthsOfCent($line['quantity'], $line['price_per_unit'], $line['unit']);
        }
        return $total;
    }

    /**
     * Coût exact d'une ligne en millièmes de centime : reste entier, donc aucun arrondi
     * intermédiaire. Réutilisable par la liste de courses (F4).
     */
    public function lineCostThousandthsOfCent(int $quantity, int $pricePerUnit, string $unit): int
    {
        return match ($unit) {
            // g × centimes/kg (ou mL × centimes/L) = millièmes de centime
            'kg', 'L' => $quantity * $pricePerUnit,
            'unité' => $quantity * $pricePerUnit * 1000,
            // Le CHECK de schema.sql l'empêche ; si ça arrive, mieux vaut une 500 qu'un prix faux.
            default => throw new UnexpectedValueException("Unité inconnue : « {$unit} »."),
        };
    }
}
