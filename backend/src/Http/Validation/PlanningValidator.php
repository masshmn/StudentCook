<?php

declare(strict_types=1);

namespace StudentCook\Http\Validation;

use StudentCook\Domain\Exceptions\ValidationException;

/**
 * Entrées du planning (F3). La date et le créneau arrivent de l'URL (texte, PUT et DELETE) ou du corps JSON
 * (tout type, POST), le reste du corps JSON : `mixed` est inévitable, c'est ce qui est vérifié ici.
 * Toutes les erreurs sont renvoyées d'un coup.
 */
final class PlanningValidator
{
    // Valeurs de la base (CHECK de meal_planning), gardées telles quelles dans l'URL.
    private const SLOTS = ['Midi', 'Soir'];
    private const VIEWS = ['day', 'week', 'month'];
    // SPEC F3 : vue par défaut.
    private const DEFAULT_VIEW = 'week';
    private const DATE_MESSAGE = 'Date invalide : format AAAA-MM-JJ attendu.';

    /**
     * GET /api/planning?view=day|week|month&date=AAAA-MM-JJ ; paramètre absent ou vide = semaine / aujourd'hui.
     *
     * @param array<string, mixed> $query paramètres de l'URL ($_GET)
     * @return array{view: string, date: string|null} date null pour aujourd'hui
     * @throws ValidationException
     */
    public function validatePeriod(array $query): array
    {
        $errors = [];

        $view = $query['view'] ?? '';
        if ($view !== '' && !in_array($view, self::VIEWS, true)) {
            $errors['view'] = 'Vue inconnue.';
        }

        $date = $query['date'] ?? '';
        if ($date !== '' && !$this->isDate($date)) {
            $errors['date'] = self::DATE_MESSAGE;
        }

        $this->throwIfAny($errors);
        return ['view' => $view === '' ? self::DEFAULT_VIEW : $view, 'date' => $date === '' ? null : $date];
    }

    /**
     * GET /api/planning/counts?date=AAAA-MM-JJ (D17) ; contrairement à la période, la date est obligatoire :
     * il n'y a pas de créneau « courant » à deviner.
     *
     * @param array<string, mixed> $query paramètres de l'URL ($_GET)
     * @return string la date, AAAA-MM-JJ
     * @throws ValidationException
     */
    public function validateWeekCounts(array $query): string
    {
        $date = $query['date'] ?? '';
        if (!$this->isDate($date)) {
            throw new ValidationException(['date' => self::DATE_MESSAGE]);
        }
        return $date;
    }

    /**
     * DELETE /api/planning/{date}/{slot}
     *
     * @throws ValidationException
     */
    public function validateSlot(string $date, string $slot): void
    {
        $this->throwIfAny($this->slotErrors($date, $slot));
    }

    /**
     * PUT /api/planning/{date}/{slot} avec {"recipe_id": 3, "servings": 2} ; servings facultatif.
     *
     * @param array<string, mixed> $body corps JSON décodé
     * @return array{recipe_id: int, servings: int|null} servings null = portions de la recette (D7)
     * @throws ValidationException
     */
    public function validateAssignment(string $date, string $slot, array $body): array
    {
        $this->throwIfAny([...$this->slotErrors($date, $slot), ...$this->mealErrors($body)]);
        return ['recipe_id' => $body['recipe_id'], 'servings' => $body['servings'] ?? null];
    }

    /**
     * POST /api/planning avec {"date": "2026-12-01", "slot": "Soir", "recipe_id": 3, "servings": 1}.
     *
     * @param array<string, mixed> $body corps JSON décodé
     * @return array{date: string, slot: string, recipe_id: int, servings: int|null}
     * @throws ValidationException
     */
    public function validateCreation(array $body): array
    {
        $date = $body['date'] ?? null;
        $slot = $body['slot'] ?? null;
        $this->throwIfAny([...$this->slotErrors($date, $slot), ...$this->mealErrors($body)]);
        return [
            'date' => $date,
            'slot' => $slot,
            'recipe_id' => $body['recipe_id'],
            'servings' => $body['servings'] ?? null,
        ];
    }

    /**
     * @param array<string, mixed> $body
     * @return array<string, string>
     */
    private function mealErrors(array $body): array
    {
        $errors = [];
        if (!$this->isIntBetween($body['recipe_id'] ?? null, 1, PHP_INT_MAX)) {
            $errors['recipe_id'] = 'Recette invalide.';
        }

        $servings = $body['servings'] ?? null;
        if ($servings !== null && !$this->isIntBetween($servings, 1, PHP_INT_MAX)) {
            $errors['servings'] = 'Nombre de portions invalide : entier positif requis.';
        } elseif (is_int($servings) && $servings > RecipeValidator::SERVINGS_MAX) {
            // Message distinct : « entier positif requis » serait faux pour 51 (bouton + au maximum).
            $errors['servings'] = 'Nombre de portions trop élevé.';
        }
        return $errors;
    }

    // mixed : depuis l'URL (PUT, DELETE) c'est du texte, depuis le corps JSON (POST) n'importe quel type.
    /** @return array<string, string> */
    private function slotErrors(mixed $date, mixed $slot): array
    {
        $errors = [];
        if (!$this->isDate($date)) {
            $errors['date'] = self::DATE_MESSAGE;
        }
        if (!in_array($slot, self::SLOTS, true)) {
            $errors['slot'] = 'Créneau invalide : Midi ou Soir.';
        }
        return $errors;
    }

    // Format strict puis existence du jour : « 2026-02-30 » a le bon format mais n'existe pas.
    private function isDate(mixed $value): bool
    {
        if (!is_string($value) || preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $value, $parts) !== 1) {
            return false;
        }
        return checkdate((int) $parts[2], (int) $parts[3], (int) $parts[1]);
    }

    // is_int strict : "3" (texte) et 3.5 sont refusés.
    private function isIntBetween(mixed $value, int $min, int $max): bool
    {
        return is_int($value) && $value >= $min && $value <= $max;
    }

    /**
     * @param array<string, string> $errors
     * @throws ValidationException
     */
    private function throwIfAny(array $errors): void
    {
        if ($errors !== []) {
            throw new ValidationException($errors);
        }
    }
}
