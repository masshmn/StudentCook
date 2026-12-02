<?php

declare(strict_types=1);

namespace StudentCook\Http\Validation;

use StudentCook\Domain\Exceptions\ValidationException;

/**
 * Paramètre `q` (recherche par nom), commun à GET /api/recipes (D17) et GET /api/ingredients (D18) :
 * mêmes bornes, mêmes messages.
 */
final class SearchValidator
{
    // Aucun nom n'approche cette taille : la limite évite seulement de comparer un texte démesuré.
    private const MAX_LENGTH = 100;

    /**
     * Un texte vide ou fait seulement d'espaces désactive le filtre ; la longueur est comptée sans eux.
     *
     * @param array<string, mixed> $query paramètres de l'URL ($_GET)
     * @return string|null null = pas de filtre
     * @throws ValidationException erreur sur le champ `q`
     */
    public function validate(array $query): ?string
    {
        $raw = $query['q'] ?? '';
        if (!is_string($raw)) {
            // « q[]=a » : un tableau n'est pas un texte à chercher.
            throw new ValidationException(['q' => 'Recherche invalide : indique un texte.']);
        }

        $text = trim($raw);
        if ($text === '') {
            return null;
        }
        if (mb_strlen($text, 'UTF-8') > self::MAX_LENGTH) {
            throw new ValidationException([
                'q' => 'Recherche trop longue : ' . self::MAX_LENGTH . ' caractères au plus.',
            ]);
        }
        return $text;
    }
}
