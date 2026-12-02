<?php

declare(strict_types=1);

namespace StudentCook\Domain\Services;

// Tri par nom qui respecte les accents : COLLATE NOCASE de SQLite ne les connaît pas
// (« Pâtes » arriverait après « Poulet »). L'extension intl n'est pas dans l'image Docker,
// d'où une table de correspondance explicite.
final class NameSorter
{
    private const ACCENTS = [
        'à' => 'a', 'â' => 'a', 'ä' => 'a', 'á' => 'a', 'ã' => 'a', 'å' => 'a',
        'ç' => 'c',
        'é' => 'e', 'è' => 'e', 'ê' => 'e', 'ë' => 'e',
        'î' => 'i', 'ï' => 'i', 'í' => 'i', 'ì' => 'i',
        'ô' => 'o', 'ö' => 'o', 'ó' => 'o', 'ò' => 'o', 'ø' => 'o',
        'ù' => 'u', 'û' => 'u', 'ü' => 'u', 'ú' => 'u',
        'ÿ' => 'y', 'ñ' => 'n',
        'œ' => 'oe', 'æ' => 'ae',
    ];

    /** « Œufs » → « oeufs », « Pâtes » → « pates » */
    public static function normalize(string $name): string
    {
        return strtr(mb_strtolower($name, 'UTF-8'), self::ACCENTS);
    }

    /** Règle de recherche par nom (D17, D18) : « Œufs » contient « OEUF ». */
    public static function contains(string $name, string $search): bool
    {
        return str_contains(self::normalize($name), self::normalize($search));
    }

    /**
     * @template T of array{name: string}
     * @param list<T> $rows
     * @return list<T> mêmes lignes, triées par nom sans tenir compte des accents ni de la casse
     */
    public static function sortByName(array $rows): array
    {
        usort(
            $rows,
            fn (array $a, array $b): int => strcmp(self::normalize($a['name']), self::normalize($b['name'])),
        );
        return $rows;
    }
}
