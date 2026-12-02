<?php

declare(strict_types=1);

namespace StudentCook\Http\Validation;

use StudentCook\Domain\Exceptions\ValidationException;

/**
 * Paramètres de GET /api/recipes (F2). Ils arrivent de l'URL, donc toujours en texte
 * (ou en tableau avec « halal[]=1 ») : `mixed` est inévitable, c'est ce qui est vérifié ici.
 * Paramètre absent ou vide = filtre inactif ; paramètre inconnu = ignoré.
 */
final class RecipeFilterValidator
{
    // Un régime actif s'écrit « is_halal=1 » (mêmes noms que les champs JSON des recettes), le filtre D20 « favorites=1 ».
    private const ACTIVE_FILTER_VALUE = '1';
    // 9 chiffres tiennent dans un int PHP sans débordement (soit 9 999 999,99 € au plus).
    private const MAX_DIGITS = 9;

    /**
     * Toutes les erreurs sont renvoyées d'un coup (un message par champ).
     *
     * @param array<string, mixed> $query paramètres de l'URL ($_GET)
     * @return array{diets: list<string>, max_cost_cents: int|null, max_prep_time: int|null, search: string|null, favorites: bool}
     *     forme reprise telle quelle par RecipeFilterService::apply()
     * @throws ValidationException
     */
    public function validate(array $query): array
    {
        $errors = [];

        $diets = [];
        foreach (RecipeValidator::DIET_FLAGS as $flag) {
            $value = $query[$flag] ?? '';
            if ($value === '') {
                continue;
            }
            if ($value !== self::ACTIVE_FILTER_VALUE) {
                $errors['diets'] = 'Valeur de régime invalide.';
                continue;
            }
            $diets[] = $flag;
        }

        // Le front convertit les euros saisis en centimes ; une saisie qu'il ne sait pas convertir
        // (« abc », « -2 ») est envoyée telle quelle pour recevoir ce message.
        $maxCostCents = $this->optionalNaturalInt($query['max_cost_cents'] ?? '');
        if ($maxCostCents === false) {
            $errors['max_cost_cents'] = 'Budget invalide : indique un montant positif en euros (ex. 2,50).';
        }

        $maxPrepTime = $this->optionalNaturalInt($query['max_prep_time'] ?? '');
        if ($maxPrepTime === false) {
            $errors['max_prep_time'] = 'Temps invalide : indique un nombre entier de minutes positif.';
        }

        $favorites = $query['favorites'] ?? '';
        if ($favorites !== '' && $favorites !== self::ACTIVE_FILTER_VALUE) {
            $errors['favorites'] = 'Valeur du filtre « Mes favoris » invalide.';
        }

        // Toutes les erreurs sont renvoyées d'un coup : celle de q rejoint les autres.
        $search = null;
        try {
            $search = (new SearchValidator())->validate($query);
        } catch (ValidationException $exception) {
            $errors += $exception->getErrors();
        }

        if ($errors !== []) {
            throw new ValidationException($errors);
        }

        return [
            'diets' => $diets,
            'max_cost_cents' => $maxCostCents,
            'max_prep_time' => $maxPrepTime,
            'search' => $search,
            'favorites' => $favorites === self::ACTIVE_FILTER_VALUE,
        ];
    }

    /**
     * Entier ≥ 0 écrit en chiffres seulement : « 2.5 », « -1 », « 1e3 » et « 12abc » sont refusés.
     * 0 est accepté : la borne est inclusive, il n'affiche simplement aucune recette.
     *
     * @return int|null|false null si absent (filtre inactif), false si invalide
     */
    private function optionalNaturalInt(mixed $value): int|null|false
    {
        if ($value === '') {
            return null;
        }
        if (!is_string($value) || preg_match('/^\d{1,' . self::MAX_DIGITS . '}$/', $value) !== 1) {
            return false;
        }
        return (int) $value;
    }
}
