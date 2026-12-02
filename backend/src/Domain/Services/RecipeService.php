<?php

declare(strict_types=1);

namespace StudentCook\Domain\Services;

use StudentCook\Domain\Exceptions\RecipeIsPlannedException;
use StudentCook\Domain\Exceptions\RecipeNameTakenException;
use StudentCook\Domain\Exceptions\RecipeNotFoundException;
use StudentCook\Domain\Exceptions\ValidationException;
use StudentCook\Domain\Repositories\IngredientRepository;
use StudentCook\Domain\Repositories\PlanningRepository;
use StudentCook\Domain\Repositories\RecipeRepository;

/**
 * Vérifie ce que le Validator ne peut pas voir sans la base, puis enregistre.
 * $recipe a toujours la forme décrite par RecipeValidator::validate().
 */
final class RecipeService
{
    /**
     * @param array<string, int|string|bool|list<string|array<string, int>>> $recipe
     * @return int id de la recette créée
     * @throws ValidationException ingrédient hors référentiel (422)
     * @throws RecipeNameTakenException nom déjà pris (409)
     */
    public function create(array $recipe): int
    {
        $recipeRepository = new RecipeRepository();
        $this->checkIngredientsExist($recipe);
        $this->checkNameIsFree($recipe['name'], $recipeRepository->findAllNames(), null);

        return $recipeRepository->create($recipe);
    }

    /**
     * Remplace intégralement la recette $id (champs, ingrédients, étapes). Une recette
     * planifiée reste modifiable : le planning garde le même id et voit la nouvelle version.
     *
     * @param array<string, int|string|bool|list<string|array<string, int>>> $recipe
     * @throws RecipeNotFoundException id inexistant (404)
     * @throws ValidationException ingrédient hors référentiel (422)
     * @throws RecipeNameTakenException nom pris par une AUTRE recette (409)
     */
    public function update(int $id, array $recipe): void
    {
        $recipeRepository = new RecipeRepository();
        $namesById = $recipeRepository->findAllNames();
        // Avant l'ingrédient et le nom (la forme du corps est déjà validée par le Controller) :
        // une recette absente n'a ni ingrédient ni nom à contrôler.
        if (!isset($namesById[$id])) {
            throw new RecipeNotFoundException();
        }
        $this->checkIngredientsExist($recipe);
        $this->checkNameIsFree($recipe['name'], $namesById, $id);

        // false : supprimée entre-temps (ex. depuis un autre onglet).
        if (!$recipeRepository->update($id, $recipe)) {
            throw new RecipeNotFoundException();
        }
    }

    /**
     * D11 : les repas passés partent avec la recette ; un repas à venir restant la bloque (RESTRICT).
     * D21 : la photo est supprimée après le commit, jamais avant (suppression refusée = photo gardée).
     *
     * @throws RecipeIsPlannedException repas à venir (409, levée par le Repository)
     * @throws RecipeNotFoundException id inexistant (404)
     */
    public function delete(int $id): void
    {
        $deleted = (new RecipeRepository())->delete($id, $this->today());
        if (!$deleted['found']) {
            throw new RecipeNotFoundException();
        }
        (new RecipePhotoService())->deleteFile($deleted['image']);
    }

    /** @throws RecipeNotFoundException id inexistant (404) */
    public function setFavorite(int $id, bool $isFavorite): void
    {
        if (!(new RecipeRepository())->setFavorite($id, $isFavorite)) {
            throw new RecipeNotFoundException();
        }
    }

    /**
     * @return array{past: int, upcoming: int}
     */
    public function mealCounts(int $id): array
    {
        return (new PlanningRepository())->countMealsByRecipe($id, $this->today());
    }

    // Même « aujourd'hui » que le planning ; date('now') de SQLite serait en UTC (faux jour après minuit).
    private function today(): string
    {
        return (new PeriodService())->today();
    }

    /**
     * @param array<string, int|string|bool|list<string|array<string, int>>> $recipe
     * @throws ValidationException
     */
    private function checkIngredientsExist(array $recipe): void
    {
        $ingredientIds = array_column($recipe['ingredients'], 'ingredient_id');
        // Les doublons sont déjà refusés par le Validator : comparer les nombres suffit.
        if ((new IngredientRepository())->countExisting($ingredientIds) !== count($ingredientIds)) {
            throw new ValidationException(['ingredients' => 'Ingrédient inconnu.']);
        }
    }

    /**
     * Garder son propre nom (même avec une autre casse ou d'autres accents) n'est pas un doublon.
     *
     * @param array<int, string> $namesById noms existants [id => nom]
     * @param int|null $ownId recette modifiée, null pour une création
     * @throws RecipeNameTakenException
     */
    private function checkNameIsFree(string $name, array $namesById, ?int $ownId): void
    {
        // Noms déjà nettoyés des espaces (Validator) : reste la casse et les accents.
        $wantedName = NameSorter::normalize($name);
        foreach ($namesById as $existingId => $existingName) {
            if ($existingId !== $ownId && NameSorter::normalize($existingName) === $wantedName) {
                throw new RecipeNameTakenException();
            }
        }
    }
}
