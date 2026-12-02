<?php

declare(strict_types=1);

namespace StudentCook\Http\Validation;

use StudentCook\Domain\Exceptions\ValidationException;

// Budgets du planning (dépassement, D22) : période de l'URL et montant saisi en euros.
final class BudgetValidator
{
    private const PERIODS = ['week', 'month'];
    // 1 000 € : même borne que le CHECK de la table budgets.
    private const MAX_CENTS = 100000;
    private const AMOUNT_MESSAGE = 'Budget invalide : montant en euros de 0,01 € à 1 000 €, avec 2 décimales au plus.';

    /**
     * {period} de PUT et DELETE /api/budget/{period}.
     *
     * @throws ValidationException
     */
    public function validatePeriod(string $period): string
    {
        if (!in_array($period, self::PERIODS, true)) {
            throw new ValidationException(['period' => 'Période invalide : week ou month attendu.']);
        }
        return $period;
    }

    /**
     * {"amount": "49,90"} → 4990. Le texte est découpé en euros et centimes, jamais converti en float :
     * « 0,1 » + « 0,2 » ne donne pas 0,30000000000000004 €.
     *
     * @param array<string, mixed> $body corps JSON décodé ; `mixed` : amount peut avoir n'importe quel type
     * @return int montant en centimes, de 1 à 100 000
     * @throws ValidationException
     */
    public function validateAmount(array $body): int
    {
        $amount = $body['amount'] ?? null;
        if (!is_string($amount) || preg_match('/^(\d{1,4})(?:[.,](\d{1,2}))?$/', trim($amount), $parts) !== 1) {
            throw new ValidationException(['amount' => self::AMOUNT_MESSAGE]);
        }

        // « 49,9 » vaut 49,90 € : les centimes sont complétés à droite.
        $cents = (int) $parts[1] * 100 + (int) str_pad($parts[2] ?? '', 2, '0');
        if ($cents < 1 || $cents > self::MAX_CENTS) {
            throw new ValidationException(['amount' => self::AMOUNT_MESSAGE]);
        }
        return $cents;
    }
}
