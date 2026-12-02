<?php

declare(strict_types=1);

namespace StudentCook\Infrastructure;

use RuntimeException;

/**
 * Seul endroit qui lit ou écrit les fichiers des photos de recettes (D19), dans le volume de la base.
 * Aucun chemin n'est construit avec une donnée reçue : les noms sont générés ici ou lus en base,
 * et refusés s'ils ne respectent pas le CHECK de recipes.image.
 */
final class PhotoStorage
{
    // Même règle que le CHECK de recipes.image : nom simple, aucun « / » ni « .. ».
    private const NAME_PATTERN = '/^[a-z0-9][a-z0-9-]*\.webp$/';

    public static function directory(): string
    {
        return dirname(Database::getPath()) . '/photos';
    }

    /**
     * @return string|null chemin du fichier, null si le nom est invalide ou si le fichier n'existe pas
     */
    public function pathOf(string $name): ?string
    {
        if (preg_match(self::NAME_PATTERN, $name) !== 1) {
            return null;
        }
        $path = self::directory() . '/' . $name;
        return is_file($path) ? $path : null;
    }

    /**
     * @return string nom du fichier écrit (32 caractères hexadécimaux + .webp)
     */
    public function write(string $webpBytes): string
    {
        $directory = self::directory();
        if (!is_dir($directory) && !mkdir($directory, 0775, true) && !is_dir($directory)) {
            throw new RuntimeException("Dossier des photos impossible à créer : $directory");
        }
        $name = bin2hex(random_bytes(16)) . '.webp';
        // Mode x : échoue au lieu d'écraser si le nom existait déjà (collision quasi impossible).
        $handle = fopen($directory . '/' . $name, 'x');
        if ($handle === false || fwrite($handle, $webpBytes) !== strlen($webpBytes) || !fclose($handle)) {
            throw new RuntimeException("Photo impossible à écrire : $name");
        }
        return $name;
    }

    /**
     * Appelé après le commit : la base est déjà juste, un échec ne laisse qu'un fichier orphelin.
     * Il est journalisé au lieu de faire échouer la requête.
     */
    public function delete(string $name): void
    {
        $path = $this->pathOf($name);
        if ($path !== null && !unlink($path)) {
            error_log("Photo impossible à supprimer : $path");
        }
    }
}
