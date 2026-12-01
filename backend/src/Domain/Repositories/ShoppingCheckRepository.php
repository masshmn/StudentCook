<?php

declare(strict_types=1);

namespace StudentCook\Domain\Repositories;

use StudentCook\Domain\AbstractRepository;

/**
 * Cases à cocher de la liste de courses (F4, #16), une période = (type, date de début).
 * Seul l'état des cases est stocké : la liste reste calculée depuis le planning.
 * PRAGMA foreign_keys est activé par Database.php : un ingrédient supprimé emporte ses cases (CASCADE).
 */
final class ShoppingCheckRepository extends AbstractRepository
{
    // L'API parle en anglais (day, week, month) ; le CHECK de schema.sql garde les valeurs françaises.
    private const PERIOD_TYPES = ['day' => 'jour', 'week' => 'semaine', 'month' => 'mois'];

    /**
     * @param string $period day, week ou month, déjà validée
     * @param string $start AAAA-MM-JJ : le jour, le lundi ou le 1er du mois, calculé par le Service
     * @return list<int> ids des ingrédients cochés sur cette période
     */
    public function findCheckedIds(string $period, string $start): array
    {
        $statement = $this->pdo->prepare(
            'SELECT ingredient_id FROM shopping_check
             WHERE period_type = :type AND period_start = :start AND is_checked = 1'
        );
        $statement->execute($this->periodParameters($period, $start));

        return array_map('intval', $statement->fetchAll(\PDO::FETCH_COLUMN));
    }

    // Cocher deux fois ne crée pas de doublon : la clé primaire fait passer par la mise à jour.
    public function setChecked(string $period, string $start, int $ingredientId, bool $checked): void
    {
        $statement = $this->pdo->prepare(
            'INSERT INTO shopping_check (period_type, period_start, ingredient_id, is_checked)
             VALUES (:type, :start, :ingredient_id, :is_checked)
             ON CONFLICT (period_type, period_start, ingredient_id) DO UPDATE SET is_checked = excluded.is_checked'
        );
        $statement->execute($this->periodParameters($period, $start) + [
            ':ingredient_id' => $ingredientId,
            ':is_checked' => (int) $checked,
        ]);
    }

    // Une seule requête sur une seule table : pas besoin de transaction.
    public function resetPeriod(string $period, string $start): void
    {
        $statement = $this->pdo->prepare(
            'DELETE FROM shopping_check WHERE period_type = :type AND period_start = :start'
        );
        $statement->execute($this->periodParameters($period, $start));
    }

    /** @return array{':type': string, ':start': string} */
    private function periodParameters(string $period, string $start): array
    {
        return [':type' => self::PERIOD_TYPES[$period], ':start' => $start];
    }
}
