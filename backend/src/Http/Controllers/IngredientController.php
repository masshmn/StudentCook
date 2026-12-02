<?php

declare(strict_types=1);

namespace StudentCook\Http\Controllers;

use StudentCook\Domain\Services\IngredientCatalogService;
use StudentCook\Http\AbstractController;
use StudentCook\Http\Validation\SearchValidator;

// Lecture seule : aucune action d'écriture, POST / PUT / DELETE tombent sur la 404 du routeur.
final class IngredientController extends AbstractController
{
    // GET /api/ingredients?q=oeuf (D18) — q invalide : ValidationException, convertie en 422 par index.php.
    public function index(): void
    {
        $search = (new SearchValidator())->validate($_GET);

        $this->json((new IngredientCatalogService())->search($search));
    }
}
