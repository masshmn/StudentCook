<?php

declare(strict_types=1);

namespace StudentCook\Domain\Repositories;

use StudentCook\Domain\AbstractRepository;

/**
 * Budgets du planning (dépassement, D23) : une ligne par type de période, absente = pas de budget.
 * Une seule table, une requête par opération : pas de transaction.
 */
final class BudgetRepository extends AbstractRepository
{
    // L'API parle en anglais (week, month) ; le CHECK de schema.sql garde les valeurs françaises.
    private const PERIOD_TYPES = ['week' => 'semaine', 'month' => 'mois'];

    /** @return array{week: int|null, month: int|null} montants en centimes, null sans budget */
    public function findAll(): array
    {
        $statement = $this->pdo->prepare('SELECT period_type, amount_cents FROM budgets');
        $statement->execute();
        $amounts = $statement->fetchAll(\PDO::FETCH_KEY_PAIR);

        $budgets = [];
        foreach (self::PERIOD_TYPES as $period => $type) {
            $budgets[$period] = isset($amounts[$type]) ? (int) $amounts[$type] : null;
        }
        return $budgets;
    }

    /** @param string $period week ou month, déjà validée */
    public function set(string $period, int $amountCents): void
    {
        $statement = $this->pdo->prepare(
            'INSERT INTO budgets (period_type, amount_cents) VALUES (:type, :amount)
             ON CONFLICT (period_type) DO UPDATE SET amount_cents = excluded.amount_cents'
        );
        $statement->execute([':type' => self::PERIOD_TYPES[$period], ':amount' => $amountCents]);
    }

    /** @param string $period week ou month, déjà validée ; sans budget, ne fait rien */
    public function delete(string $period): void
    {
        $statement = $this->pdo->prepare('DELETE FROM budgets WHERE period_type = :type');
        $statement->execute([':type' => self::PERIOD_TYPES[$period]]);
    }
}
