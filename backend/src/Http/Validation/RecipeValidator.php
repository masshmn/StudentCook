<?php

declare(strict_types=1);

namespace StudentCook\Http\Validation;

use StudentCook\Domain\Exceptions\ValidationException;

/**
 * Forme du corps de POST /api/recipes et PUT /api/recipes/{id} (sans accès à la base : l'existence des ingrédients
 * et l'unicité du nom sont vérifiées par RecipeService).
 * `mixed` sur les méthodes qui lisent le JSON brut : le client peut envoyer n'importe quel type,
 * c'est justement ce qu'elles vérifient (seul cas inévitable).
 */
final class RecipeValidator
{
    private const NAME_MIN_LENGTH = 2;
    private const NAME_MAX_LENGTH = 100;
    private const STEP_MAX_LENGTH = 1000;
    // Bornes hautes : évitent qu'une valeur absurde fausse les coûts (quantité × prix) et les listes.
    // Elles ne sont pas citées dans les messages (choix du binôme).
    private const PREP_TIME_MAX = 1440; // 24 h
    // Public : PlanningValidator borne les portions d'un repas (D7) à la même valeur.
    public const SERVINGS_MAX = 50;
    private const QUANTITY_MAX = 100000; // 100 kg, 100 L ou 100 000 pièces
    private const POSITIVE_INT_MESSAGE = 'Entier positif requis.';
    // Public : RecipeFilterValidator (F2) filtre sur les mêmes régimes.
    public const DIET_FLAGS = ['is_vegetarian', 'is_vegan', 'is_gluten_free', 'is_halal'];

    /**
     * Toutes les erreurs sont renvoyées d'un coup (un message par champ).
     *
     * @param array<string, mixed> $body corps JSON décodé
     * @return array{
     *     name: string, prep_time: int, servings: int,
     *     is_vegetarian: bool, is_vegan: bool, is_gluten_free: bool, is_halal: bool,
     *     ingredients: list<array{ingredient_id: int, quantity: int}>,
     *     steps: list<string>
     * } forme reprise telle quelle par RecipeService et RecipeRepository (create() et update())
     * @throws ValidationException
     */
    public function validate(array $body): array
    {
        $errors = [];

        $rawName = $body['name'] ?? null;
        $name = is_string($rawName) ? $this->cleanLine($rawName) : '';
        $nameLength = mb_strlen($name);
        if ($nameLength === 0) {
            $errors['name'] = 'Le nom est obligatoire.';
        } elseif ($nameLength < self::NAME_MIN_LENGTH) {
            $errors['name'] = 'Le nom est trop court.';
        } elseif ($nameLength > self::NAME_MAX_LENGTH) {
            $errors['name'] = 'Le nom est trop long.';
        }

        $prepTime = $body['prep_time'] ?? null;
        if (!$this->isIntBetween($prepTime, 1, self::PREP_TIME_MAX)) {
            $errors['prep_time'] = self::POSITIVE_INT_MESSAGE;
        }

        $servings = $body['servings'] ?? null;
        if (!$this->isIntBetween($servings, 1, self::SERVINGS_MAX)) {
            $errors['servings'] = self::POSITIVE_INT_MESSAGE;
        }

        $flags = [];
        foreach (self::DIET_FLAGS as $flag) {
            $flags[$flag] = $body[$flag] ?? null;
        }
        $dietError = $this->dietError($flags);
        if ($dietError !== null) {
            $errors['diets'] = $dietError;
        }

        $ingredients = $body['ingredients'] ?? null;
        $ingredientsError = $this->ingredientsError($ingredients);
        if ($ingredientsError !== null) {
            $errors['ingredients'] = $ingredientsError;
        }

        // Nettoyées une seule fois : la même liste est validée puis renvoyée.
        $steps = $this->cleanSteps($body['steps'] ?? null);
        $stepsError = $this->stepsError($steps);
        if ($stepsError !== null) {
            $errors['steps'] = $stepsError;
        }

        if ($errors !== []) {
            throw new ValidationException($errors);
        }

        return [
            'name' => $name,
            'prep_time' => $prepTime,
            'servings' => $servings,
            ...$flags,
            'ingredients' => $ingredients,
            'steps' => $steps,
        ];
    }

    /**
     * Texte sur une ligne : caractères invisibles retirés (contrôle, espace de largeur nulle…),
     * puis espaces multiples réduits à un. Dans cet ordre, sinon « Pâtes \u{200B} carbonara »
     * garderait deux espaces et contournerait la détection de doublon.
     */
    private function cleanLine(string $text): string
    {
        $visible = (string) preg_replace('/(?![\t\n\r])[\p{Cc}\p{Cf}]/u', '', $text);
        return trim((string) preg_replace('/\s+/u', ' ', $visible));
    }

    /**
     * Étapes nettoyées en gardant les retours à la ligne voulus (lignes vides retirées) ;
     * null si ce n'est pas une liste de textes.
     *
     * @return list<string>|null
     */
    private function cleanSteps(mixed $steps): ?array
    {
        if (!is_array($steps) || !array_is_list($steps)) {
            return null;
        }
        $cleanSteps = [];
        foreach ($steps as $step) {
            if (!is_string($step)) {
                return null;
            }
            $lines = array_map($this->cleanLine(...), preg_split('/\R/u', $step));
            $cleanSteps[] = implode("\n", array_filter($lines, fn (string $line): bool => $line !== ''));
        }
        return $cleanSteps;
    }

    // is_int strict : "20" (texte) et 20.5 sont refusés, comme le veut D5 pour les quantités.
    private function isIntBetween(mixed $value, int $min, int $max): bool
    {
        return is_int($value) && $value >= $min && $value <= $max;
    }

    /** @param array<string, mixed> $flags */
    private function dietError(array $flags): ?string
    {
        foreach ($flags as $value) {
            if (!is_bool($value)) {
                return 'Valeur de régime invalide.';
            }
        }
        // Même règle que le CHECK de la table recipes : végan ⇒ végétarien.
        if ($flags['is_vegan'] && !$flags['is_vegetarian']) {
            return 'Une recette végane est aussi végétarienne : coche « Végétarien ».';
        }
        return null;
    }

    private function ingredientsError(mixed $ingredients): ?string
    {
        if (!is_array($ingredients) || !array_is_list($ingredients)) {
            return 'Liste d\'ingrédients invalide.';
        }
        if ($ingredients === []) {
            return 'Ajoute au moins un ingrédient.';
        }

        $seenIds = [];
        foreach ($ingredients as $line) {
            if (!is_array($line) || !$this->isIntBetween($line['ingredient_id'] ?? null, 1, PHP_INT_MAX)) {
                return 'Choisis chaque ingrédient dans la liste.';
            }
            if (!$this->isIntBetween($line['quantity'] ?? null, 1, self::QUANTITY_MAX)) {
                return self::POSITIVE_INT_MESSAGE;
            }
            if (isset($seenIds[$line['ingredient_id']])) {
                return 'Cet ingrédient est déjà dans la liste.';
            }
            $seenIds[$line['ingredient_id']] = true;
        }
        return null;
    }

    /** @param list<string>|null $steps étapes déjà nettoyées par cleanSteps() */
    private function stepsError(?array $steps): ?string
    {
        if ($steps === null) {
            return 'Liste d\'étapes invalide.';
        }
        if ($steps === []) {
            return 'Ajoute au moins une étape.';
        }
        foreach ($steps as $step) {
            if ($step === '') {
                return 'Une étape ne peut pas être vide.';
            }
            if (mb_strlen($step) > self::STEP_MAX_LENGTH) {
                return 'Une étape est trop longue.';
            }
        }
        return null;
    }
}
