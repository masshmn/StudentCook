<?php

declare(strict_types=1);

namespace StudentCook\Domain\Repositories;

use StudentCook\Domain\AbstractRepository;

// Référentiel en lecture seule (F0) : rempli par seed.sql, aucune méthode d'écriture.
final class IngredientRepository extends AbstractRepository
{
    /**
     * Ordre des rayons de la SPEC (§ 4 « Rayons »), écrit une seule fois : référentiel (F0)
     * et liste de courses (F4). « aisle » sans préfixe : seule la table ingredients a cette colonne.
     */
    public const AISLE_ORDER = "CASE aisle
                                    WHEN 'Fruits & Légumes' THEN 1
                                    WHEN 'Épicerie' THEN 2
                                    WHEN 'Frais' THEN 3
                                    WHEN 'Surgelés' THEN 4
                                    WHEN 'Viandes & Poissons' THEN 5
                                    WHEN 'Autres' THEN 6
                                END";

    /**
     * Rayons dans l'ordre de la SPEC (pas alphabétique), puis nom.
     * Le nom est comparé octet par octet : un nom accentué en tête (« Œufs ») passe
     * en fin de rayon (intl absent de l'image Docker) ; l'écran re-trie en français.
     *
     * @return list<array{id: int, name: string, aisle: string, price_per_unit: int, unit: string, image: string}>
     */
    public function findAll(): array
    {
        $statement = $this->pdo->prepare(
            'SELECT id, name, aisle, price_per_unit, unit, image
             FROM ingredients
             ORDER BY ' . self::AISLE_ORDER . ', name'
        );
        $statement->execute();

        return $statement->fetchAll();
    }

    /**
     * Nombre d'ids reçus qui existent dans le référentiel : le serveur ne fait pas confiance au client (CL1).
     *
     * @param list<int> $ids
     */
    public function countExisting(array $ids): int
    {
        if ($ids === []) {
            return 0;
        }

        // Un paramètre nommé par id (:id0, :id1…) : jamais de valeur concaténée dans le SQL.
        $parameters = [];
        foreach ($ids as $index => $id) {
            $parameters['id' . $index] = $id;
        }
        $placeholders = implode(', ', array_map(fn (string $name): string => ':' . $name, array_keys($parameters)));

        $statement = $this->pdo->prepare("SELECT COUNT(*) FROM ingredients WHERE id IN ($placeholders)");
        $statement->execute($parameters);

        return (int) $statement->fetchColumn();
    }
}
