<?php

declare(strict_types=1);

namespace StudentCook\Domain\Services;

use StudentCook\Domain\Repositories\RecipeRepository;

// Assemble recettes + coût par portion, et fixe l'ordre d'affichage.
// F2 (filtres, tri par coût) s'appuiera sur listWithCost() au lieu de refaire le calcul.
final class RecipeCatalogService
{
    private RecipeRepository $recipes;
    private RecipeCostService $costs;

    public function __construct()
    {
        $this->recipes = new RecipeRepository();
        $this->costs = new RecipeCostService();
    }

    /** @return list<array<string, int|string>> recettes triées par nom, avec 'cost_per_serving_cents' */
    public function listWithCost(): array
    {
        $linesByRecipe = $this->recipes->findAllIngredientLinesByRecipe();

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
     *
     * @return array<string, int|string|list<array<string, int|string>>>|null null si l'id n'existe pas
     */
    public function detailWithCost(int $id): ?array
    {
        $recipe = $this->recipes->findById($id);
        if ($recipe === null) {
            return null;
        }

        $lines = $recipe['ingredients'];
        $recipe['cost_per_serving_cents'] = $this->costs->costPerServingCents($lines, $recipe['servings']);
        $recipe['total_cost_cents'] = $this->costs->totalCents($lines);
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
