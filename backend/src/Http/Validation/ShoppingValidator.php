<?php

declare(strict_types=1);

namespace StudentCook\Http\Validation;

use StudentCook\Domain\Exceptions\ValidationException;

// Paramètres de la liste de courses (F4) : seulement la période courante, jamais de date (hors périmètre de #15).
final class ShoppingValidator
{
    private const PERIODS = ['day', 'week', 'month'];
    // Choix par défaut de la SPEC F4 : « Semaine ».
    private const DEFAULT_PERIOD = 'week';

    /**
     * GET /api/shopping?period=day|week|month ; paramètre absent ou vide = semaine.
     *
     * @param array<string, mixed> $query paramètres de l'URL ($_GET) ; `mixed` : un tableau (?period[]=x) est possible
     * @throws ValidationException
     */
    public function validatePeriod(array $query): string
    {
        $period = $query['period'] ?? '';
        if ($period === '') {
            return self::DEFAULT_PERIOD;
        }
        if (!in_array($period, self::PERIODS, true)) {
            throw new ValidationException(['period' => 'Période invalide : day, week ou month attendu.']);
        }
        return $period;
    }

    /**
     * Cases à cocher (#16) : ?period=day|week|month obligatoire, pour ne jamais modifier
     * une autre période que celle affichée.
     *
     * @param array<string, mixed> $query paramètres de l'URL ($_GET)
     * @throws ValidationException
     */
    public function validateCheckPeriod(array $query): string
    {
        if (($query['period'] ?? '') === '') {
            throw new ValidationException(['period' => 'Période requise : day, week ou month.']);
        }
        return $this->validatePeriod($query);
    }
}
