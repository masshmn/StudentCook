<?php

declare(strict_types=1);

namespace StudentCook\Domain\Services;

use StudentCook\Domain\Repositories\RecipeRepository;

// Assemble recettes + coût par portion, et fixe l'ordre d'affichage.
final class RecipeCatalogService
{
    private RecipeRepository $recipes;
    private RecipeCostService $costs;
    private RecipeFilterService $filter;

    public function __construct()
    {
        $this->recipes = new RecipeRepository();
        $this->costs = new RecipeCostService();
        $this->filter = new RecipeFilterService();
    }

    /**
     * Catalogue filtré et trié par coût par portion croissant (F2). Le filtre budget porte sur le coût
     * calculé en PHP : le faire en SQL obligerait à écrire une 2e fois la formule de coût.
     *
     * @param array{diets: list<string>, max_cost_cents: int|null, max_prep_time: int|null, search: string|null, favorites: bool} $filters
     *     forme renvoyée par RecipeFilterValidator::validate() (aucun filtre actif : tout le catalogue)
     * @return list<array<string, int|string>>
     */
    public function search(array $filters): array
    {
        return $this->filter->apply($this->listWithCost(), $filters);
    }

    /**
     * @param array<int, list<array<string, int|string>>>|null $linesByRecipe lignes déjà lues par l'appelant
     *     (le planning s'en sert aussi pour le coût des repas : une seule lecture) ; null = lues ici
     * @return list<array<string, int|string>> recettes triées par nom, avec 'cost_per_serving_cents'
     */
    public function listWithCost(?array $linesByRecipe = null): array
    {
        $linesByRecipe ??= $this->recipes->findAllIngredientLinesByRecipe();

        $catalogue = array_map(
            function (array $recipe) use ($linesByRecipe): array {
                $lines = $linesByRecipe[$recipe['id']] ?? [];
                $recipe['cost_per_serving_cents'] = $this->costs->costPerServingCents($lines, $recipe['servings']);
                return $recipe;
            },
            $this->recipes->findAll(),
        );

        return NameSorter::sortByName($catalogue);
    }

    /**
     * Détail avec coût par portion, coût total, et ingrédients triés par nom avec leur coût ('cost_cents').
     * 'meal_costs_cents' : coût d'un repas de 1 à $maxServings portions (« 2 portions · 2,24 € » de la fiche, #37),
     * calculé comme dans le planning pour que les deux écrans affichent le même centime (D16).
     *
     * @return array<string, int|string|list<int>|list<array<string, int|string>>>|null null si l'id n'existe pas
     */
    public function detailWithCost(int $id, int $maxServings): ?array
    {
        $recipe = $this->recipes->findById($id);
        if ($recipe === null) {
            return null;
        }

        $lines = $recipe['ingredients'];
        $recipe['cost_per_serving_cents'] = $this->costs->costPerServingCents($lines, $recipe['servings']);
        $recipe['total_cost_cents'] = $this->costs->totalCents($lines);
        $recipe['meal_costs_cents'] = $this->costs->mealCostsCents($lines, $recipe['servings'], $maxServings);
        $recipe['ingredients'] = NameSorter::sortByName(array_map(
            function (array $line): array {
                $line['cost_cents'] = $this->costs->lineCostCents($line['quantity'], $line['price_per_unit'], $line['unit']);
                return $line;
            },
            $lines,
        ));
        return $recipe;
    }
}
