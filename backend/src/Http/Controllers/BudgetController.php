<?php

declare(strict_types=1);

namespace StudentCook\Http\Controllers;

use StudentCook\Domain\Repositories\BudgetRepository;
use StudentCook\Domain\Services\BudgetService;
use StudentCook\Http\AbstractController;
use StudentCook\Http\Validation\BudgetValidator;
use StudentCook\Http\Validation\PlanningValidator;

// Budgets du planning (dépassement, D22). Erreurs (422) levées en exceptions, traduites par index.php.
final class BudgetController extends AbstractController
{
    // GET /api/budget?view=day|week|month&date=AAAA-MM-JJ — mêmes paramètres que GET /api/planning.
    public function show(): void
    {
        $query = (new PlanningValidator())->validatePeriod($_GET);
        $this->json((new BudgetService())->forView($query['view'], $query['date']));
    }

    // PUT /api/budget/{week|month} avec {"amount": "49,90"} — simple écriture : pas de Service.
    /** @param array<string, mixed> $body corps JSON décodé par le routeur */
    public function update(string $period, array $body): void
    {
        $validator = new BudgetValidator();
        $period = $validator->validatePeriod($period);
        (new BudgetRepository())->set($period, $validator->validateAmount($body));

        http_response_code(204);
    }

    // DELETE /api/budget/{week|month} — sans budget, ne fait rien (204 quand même).
    public function destroy(string $period): void
    {
        (new BudgetRepository())->delete((new BudgetValidator())->validatePeriod($period));

        http_response_code(204);
    }
}
