<?php

declare(strict_types=1);

namespace StudentCook\Domain\Services;

use StudentCook\Domain\Exceptions\RecipeNameTakenException;
use StudentCook\Domain\Exceptions\ValidationException;
use StudentCook\Domain\Repositories\IngredientRepository;
use StudentCook\Domain\Repositories\RecipeRepository;

final class RecipeService
{
    /**
     * Vérifie ce que le Validator ne peut pas voir sans la base, puis enregistre.
     *
     * @param array<string, int|string|bool|list<string|array<string, int>>> $recipe forme décrite par RecipeValidator::validate()
     * @return int id de la recette créée
     * @throws ValidationException ingrédient hors référentiel (422)
     * @throws RecipeNameTakenException nom déjà pris (409)
     */
    public function create(array $recipe): int
    {
        $ingredientIds = array_column($recipe['ingredients'], 'ingredient_id');
        // Les doublons sont déjà refusés par le Validator : comparer les nombres suffit.
        if ((new IngredientRepository())->countExisting($ingredientIds) !== count($ingredientIds)) {
            throw new ValidationException(['ingredients' => 'Ingrédient inconnu.']);
        }

        $recipeRepository = new RecipeRepository();
        // Noms déjà nettoyés des espaces (Validator) : reste la casse et les accents.
        $wantedName = NameSorter::normalize($recipe['name']);
        foreach ($recipeRepository->findAllNames() as $existingName) {
            if (NameSorter::normalize($existingName) === $wantedName) {
                throw new RecipeNameTakenException();
            }
        }

        return $recipeRepository->create($recipe);
    }
}
