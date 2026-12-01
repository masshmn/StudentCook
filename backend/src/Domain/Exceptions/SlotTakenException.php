<?php

declare(strict_types=1);

namespace StudentCook\Domain\Exceptions;

class SlotTakenException extends AppException
{
    public function __construct(string $recipeName)
    {
        parent::__construct([
            'slot' => "Ce créneau est déjà pris par « {$recipeName} ». Retirez-la d'abord dans le planning.",
        ]);
    }
}
