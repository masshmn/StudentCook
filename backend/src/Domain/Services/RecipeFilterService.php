<?php

declare(strict_types=1);

namespace StudentCook\Domain\Services;

/**
 * Règle de suggestion de F2, déterministe et sans base : une recette n'est gardée que si elle
 * respecte TOUS les filtres actifs (logique ET), puis la liste est triée du moins cher au plus cher.
 * Les bornes de budget et de temps sont inclusives (« égales ou inférieures »).
 * La recherche par nom (D17) est un filtre comme les autres : le nom doit contenir le texte, sans tenir
 * compte de la casse ni des accents (même normalisation que le tri, `COLLATE NOCASE` ne les gère pas).
 */
final class RecipeFilterService
{
    /**
     * @param list<array<string, int|string>> $recipes recettes avec 'cost_per_serving_cents' (RecipeCatalogService)
     * @param array{diets: list<string>, max_cost_cents: int|null, max_prep_time: int|null, search: string|null, favorites: bool} $filters
     *     forme renvoyée par RecipeFilterValidator::validate()
     * @return list<array<string, int|string>>
     */
    public function apply(array $recipes, array $filters): array
    {
        $kept = array_values(array_filter(
            $recipes,
            fn (array $recipe): bool => $this->matches($recipe, $filters),
        ));

        // À coût égal, ordre par nom (sans accents) : même règle que « Les moins chères » de l'Accueil (D10).
        usort(
            $kept,
            fn (array $a, array $b): int => $a['cost_per_serving_cents'] <=> $b['cost_per_serving_cents']
                ?: strcmp(NameSorter::normalize($a['name']), NameSorter::normalize($b['name'])),
        );
        return $kept;
    }

    /**
     * @param array<string, int|string> $recipe
     * @param array{diets: list<string>, max_cost_cents: int|null, max_prep_time: int|null, search: string|null, favorites: bool} $filters
     */
    private function matches(array $recipe, array $filters): bool
    {
        foreach ($filters['diets'] as $flag) {
            // Drapeaux SQLite : 0 ou 1 (entiers).
            if ($recipe[$flag] !== 1) {
                return false;
            }
        }
        if ($filters['max_cost_cents'] !== null && $recipe['cost_per_serving_cents'] > $filters['max_cost_cents']) {
            return false;
        }
        if ($filters['max_prep_time'] !== null && $recipe['prep_time'] > $filters['max_prep_time']) {
            return false;
        }
        if ($filters['search'] !== null && !NameSorter::contains($recipe['name'], $filters['search'])) {
            return false;
        }
        if ($filters['favorites'] && $recipe['is_favorite'] !== 1) {
            return false;
        }
        return true;
    }
}
