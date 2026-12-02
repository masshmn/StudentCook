<?php

declare(strict_types=1);

namespace StudentCook\Http\Controllers;

use StudentCook\Domain\Exceptions\RecipeNotFoundException;
use StudentCook\Domain\Services\PlanningService;
use StudentCook\Domain\Services\RecipeCatalogService;
use StudentCook\Domain\Services\RecipeService;
use StudentCook\Http\AbstractController;
use StudentCook\Http\Validation\RecipeFilterValidator;
use StudentCook\Http\Validation\RecipeValidator;

final class RecipeController extends AbstractController
{
    private RecipeCatalogService $catalog;

    public function __construct()
    {
        $this->catalog = new RecipeCatalogService();
    }

    // GET /api/recipes?is_vegetarian=1&is_halal=1&max_cost_cents=250&max_prep_time=20&q=creme (F2, q = recherche par nom, D17)
    // Paramètres invalides : ValidationException, convertie en 422 par index.php.
    public function index(): void
    {
        $filters = (new RecipeFilterValidator())->validate($_GET);

        $this->json(array_map(self::formatSummary(...), $this->catalog->search($filters)));
    }

    // GET /api/recipes/{id} — id inexistant : RecipeNotFoundException, convertie en 404 par index.php.
    public function show(int $id): void
    {
        $recipe = $this->catalog->detailWithCost($id, RecipeValidator::SERVINGS_MAX)
            ?? throw new RecipeNotFoundException();

        $detail = self::formatSummary($recipe);
        $detail['total_cost_cents'] = $recipe['total_cost_cents'];
        $detail['meal_costs_cents'] = $recipe['meal_costs_cents'];
        // price_per_unit n'est pas exposé : l'écran affiche le coût de la ligne, déjà calculé.
        $detail['ingredients'] = array_map(fn (array $ingredient): array => [
            'id' => $ingredient['id'],
            'name' => $ingredient['name'],
            'aisle' => $ingredient['aisle'],
            'image' => $ingredient['image'],
            'unit' => $ingredient['unit'],
            'quantity' => $ingredient['quantity'],
            'cost_cents' => $ingredient['cost_cents'],
        ], $recipe['ingredients']);
        $detail['steps'] = $recipe['steps'];
        $detail['meals'] = (new RecipeService())->mealCounts($id);
        $detail['plannable_days'] = PlanningService::plannableDays();

        $this->json($detail);
    }

    // POST /api/recipes — erreurs (422, 409) levées en exceptions, traduites par index.php.
    /** @param array<string, mixed> $body corps JSON décodé par le routeur */
    public function store(array $body): void
    {
        $recipe = (new RecipeValidator())->validate($body);
        $recipeId = (new RecipeService())->create($recipe);

        $this->json(['id' => $recipeId], 201);
    }

    // PUT /api/recipes/{id} — mêmes validations que store() ; id inexistant : 404 (RecipeService).
    /** @param array<string, mixed> $body corps JSON décodé par le routeur */
    public function update(int $id, array $body): void
    {
        $recipe = (new RecipeValidator())->validate($body);
        (new RecipeService())->update($id, $recipe);

        $this->json(['id' => $id]);
    }

    // DELETE /api/recipes/{id}
    public function destroy(int $id): void
    {
        (new RecipeService())->delete($id);

        http_response_code(204);
    }

    // PUT /api/recipes/{id}/favorite (D19) : idempotent, même réponse si le favori existe déjà.
    /** @param array<string, mixed> $body corps JSON imposé par le routeur pour un PUT, non utilisé */
    public function favorite(int $id, array $body): void
    {
        $this->setFavorite($id, true);
    }

    // DELETE /api/recipes/{id}/favorite (D19)
    public function unfavorite(int $id): void
    {
        $this->setFavorite($id, false);
    }

    private function setFavorite(int $id, bool $isFavorite): void
    {
        (new RecipeService())->setFavorite($id, $isFavorite);

        $this->json(['id' => $id, 'is_favorite' => $isFavorite]);
    }

    /**
     * Champs communs à la liste, au détail et au planning ; les drapeaux SQLite (0/1) deviennent des booléens JSON.
     *
     * @param array<string, int|string|null|list<array<string, int|string>>> $recipe
     * @return array<string, int|string|bool|null>
     */
    public static function formatSummary(array $recipe): array
    {
        return [
            'id' => $recipe['id'],
            'name' => $recipe['name'],
            'image' => $recipe['image'], // nom de fichier (D12) ou null : l'assiette affiche alors l'initiale
            'prep_time' => $recipe['prep_time'],
            'servings' => $recipe['servings'],
            'cost_per_serving_cents' => $recipe['cost_per_serving_cents'],
            'is_vegetarian' => (bool) $recipe['is_vegetarian'],
            'is_vegan' => (bool) $recipe['is_vegan'],
            'is_gluten_free' => (bool) $recipe['is_gluten_free'],
            'is_halal' => (bool) $recipe['is_halal'],
            'is_favorite' => (bool) $recipe['is_favorite'],
        ];
    }
}
