<?php

declare(strict_types=1);

namespace StudentCook\Domain\Exceptions;

class PhotoNotFoundException extends AppException
{
    public function __construct()
    {
        parent::__construct(['photo' => 'Cette recette n\'a pas de photo.']);
    }
}
