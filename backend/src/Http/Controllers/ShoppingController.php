<?php

declare(strict_types=1);

namespace StudentCook\Http\Controllers;

use StudentCook\Domain\Services\ShoppingListService;
use StudentCook\Http\AbstractController;
use StudentCook\Http\Validation\ShoppingValidator;

// Erreurs (422) levées en exceptions par le Validator ou le Service, traduites par index.php.
final class ShoppingController extends AbstractController
{
    // GET /api/shopping?period=day|week|month
    public function index(): void
    {
        $period = (new ShoppingValidator())->validatePeriod($_GET);
        $this->json((new ShoppingListService())->forCurrentPeriod($period));
    }

    // PUT /api/shopping/checks/{id}?period=day|week|month — coche l'ingrédient {id}.
    /** @param array<string, mixed> $body corps JSON imposé par le routeur pour un PUT, non utilisé */
    public function check(int $ingredientId, array $body): void
    {
        $this->setChecked($ingredientId, true);
    }

    // DELETE /api/shopping/checks/{id}?period=day|week|month — décoche l'ingrédient {id}.
    public function uncheck(int $ingredientId): void
    {
        $this->setChecked($ingredientId, false);
    }

    // DELETE /api/shopping/checks?period=day|week|month — « Réinitialiser » la période affichée.
    public function reset(): void
    {
        $period = (new ShoppingValidator())->validateCheckPeriod($_GET);
        (new ShoppingListService())->resetChecks($period);

        http_response_code(204);
    }

    private function setChecked(int $ingredientId, bool $checked): void
    {
        $period = (new ShoppingValidator())->validateCheckPeriod($_GET);
        (new ShoppingListService())->setChecked($period, $ingredientId, $checked);

        http_response_code(204);
    }
}
