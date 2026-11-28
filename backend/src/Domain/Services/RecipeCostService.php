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
        // Un seul arrondi, au résultat final (règle de la SPEC).
        return (int) round($this->totalThousandthsOfCent($lines) / (1000 * $servings));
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
