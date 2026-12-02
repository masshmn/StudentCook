<?php

declare(strict_types=1);

namespace StudentCook\Domain\Services;

use StudentCook\Domain\Repositories\IngredientRepository;

// Filtre en PHP et pas en SQL : LIKE et COLLATE NOCASE ignorent les accents (D18).
final class IngredientCatalogService
{
    private IngredientRepository $ingredients;

    public function __construct()
    {
        $this->ingredients = new IngredientRepository();
    }

    /**
     * @param string|null $search null = tout le référentiel
     * @return list<array{id: int, name: string, aisle: string, price_per_unit: int, unit: string, image: string}>
     *     ordre de IngredientRepository::findAll() (rayons de la SPEC, puis nom)
     */
    public function search(?string $search): array
    {
        $ingredients = $this->ingredients->findAll();
        if ($search === null) {
            return $ingredients;
        }

        return array_values(array_filter(
            $ingredients,
            fn (array $ingredient): bool => NameSorter::contains($ingredient['name'], $search),
        ));
    }
}
