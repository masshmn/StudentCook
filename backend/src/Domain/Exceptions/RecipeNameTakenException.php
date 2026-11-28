<?php

declare(strict_types=1);

namespace StudentCook\Domain\Exceptions;

// Doublon de nom (comparaison sans casse, sans accents, sans espaces en trop) : 409.
class RecipeNameTakenException extends AppException
{
    public function __construct()
    {
        parent::__construct(['name' => 'Une recette porte déjà ce nom.']);
    }
}
