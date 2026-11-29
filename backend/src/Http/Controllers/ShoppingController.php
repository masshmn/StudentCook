<?php

declare(strict_types=1);

namespace StudentCook\Http\Controllers;

use StudentCook\Domain\Services\ShoppingListService;
use StudentCook\Http\AbstractController;
use StudentCook\Http\Validation\ShoppingValidator;

// Erreur (422) levée en exception par le Validator, traduite par index.php.
final class ShoppingController extends AbstractController
{
    // GET /api/shopping?period=day|week|month
    public function index(): void
    {
        $period = (new ShoppingValidator())->validatePeriod($_GET);
        $this->json((new ShoppingListService())->forCurrentPeriod($period));
    }
}
