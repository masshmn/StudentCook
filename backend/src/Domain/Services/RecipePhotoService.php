<?php

declare(strict_types=1);

namespace StudentCook\Domain\Services;

use GdImage;
use RuntimeException;
use StudentCook\Domain\Exceptions\PhotoNotFoundException;
use StudentCook\Domain\Exceptions\RecipeNotFoundException;
use StudentCook\Domain\Repositories\RecipeRepository;
use StudentCook\Infrastructure\PhotoStorage;
use Throwable;

/**
 * Photo d'une recette (D21). Le fichier n'est pas transactionnel : nouveau fichier d'abord, base ensuite,
 * ancien fichier supprimé seulement après le commit. Une erreur ne laisse jamais la base pointer
 * vers un fichier absent.
 */
final class RecipePhotoService
{
    // Comme les plats du seed (D12) : 2× la grande assiette de la fiche (12 rem = 192 px, écrans Retina).
    private const MAX_SIDE = 384;
    private const WEBP_QUALITY = 80;
    // Orientation EXIF → [miroir horizontal d'abord, puis rotation de GD en degrés, sens inverse des aiguilles].
    // 2 et 4 : miroirs ; 3, 6, 8 : rotations (les cas des téléphones) ; 5 et 7 : miroir puis rotation.
    private const ORIENTATION_FIXES = [
        2 => [true, 0], 3 => [false, 180], 4 => [true, 180], 5 => [true, 90],
        6 => [false, 270], 7 => [true, 270], 8 => [false, 90],
    ];

    private RecipeRepository $recipes;
    private PhotoStorage $storage;

    public function __construct()
    {
        $this->recipes = new RecipeRepository();
        $this->storage = new PhotoStorage();
    }

    /**
     * @param int $orientation orientation EXIF (1 à 8) lue par le Validator
     * @return string nom du nouveau fichier
     * @throws RecipeNotFoundException id inexistant (404, le nouveau fichier est supprimé)
     */
    public function replace(int $id, GdImage $image, int $orientation): string
    {
        $name = $this->storage->write($this->encode($this->straighten($image, $orientation)));
        try {
            $previous = $this->recipes->replaceImage($id, $name);
        } catch (Throwable $exception) {
            $this->storage->delete($name);
            throw $exception;
        }
        if (!$previous['found']) {
            $this->storage->delete($name);
            throw new RecipeNotFoundException();
        }
        $this->deleteFile($previous['image']);
        return $name;
    }

    /** @throws RecipeNotFoundException id inexistant (404) */
    public function remove(int $id): void
    {
        $previous = $this->recipes->replaceImage($id, null);
        if (!$previous['found']) {
            throw new RecipeNotFoundException();
        }
        $this->deleteFile($previous['image']);
    }

    /**
     * @return array{path: string, name: string} chemin du fichier et nom (sert d'ETag)
     * @throws RecipeNotFoundException id inexistant (404)
     * @throws PhotoNotFoundException recette sans photo, ou fichier absent du volume (404)
     */
    public function find(int $id): array
    {
        $recipe = $this->recipes->findImage($id);
        if (!$recipe['found']) {
            throw new RecipeNotFoundException();
        }
        $path = $recipe['image'] === null ? null : $this->storage->pathOf($recipe['image']);
        if ($path === null) {
            throw new PhotoNotFoundException();
        }
        return ['path' => $path, 'name' => $recipe['image']];
    }

    /** Après le commit d'une suppression de recette, d'un remplacement ou d'un retrait. */
    public function deleteFile(?string $name): void
    {
        if ($name !== null) {
            $this->storage->delete($name);
        }
    }

    private function straighten(GdImage $image, int $orientation): GdImage
    {
        if (!isset(self::ORIENTATION_FIXES[$orientation])) {
            return $image;
        }
        [$isMirrored, $angle] = self::ORIENTATION_FIXES[$orientation];
        if ($isMirrored) {
            imageflip($image, IMG_FLIP_HORIZONTAL);
        }
        if ($angle === 0) {
            return $image;
        }
        $rotated = imagerotate($image, $angle, 0);
        if ($rotated === false) {
            throw new RuntimeException('Rotation de la photo impossible.');
        }
        return $rotated;
    }

    /**
     * Ré-encodage en WebP : les métadonnées (EXIF, position GPS) et tout contenu caché ne sont pas recopiés.
     * Réduite à MAX_SIDE px au plus, proportions gardées, jamais agrandie.
     */
    private function encode(GdImage $image): string
    {
        // Une image en palette (PNG) n'est acceptée ni par imagewebp() ni, proprement, par imagescale().
        imagepalettetotruecolor($image);
        $width = imagesx($image);
        $height = imagesy($image);
        $scale = min(1, self::MAX_SIDE / max($width, $height));
        $resized = imagescale($image, max(1, (int) round($width * $scale)), max(1, (int) round($height * $scale)));
        if ($resized === false) {
            throw new RuntimeException('Redimensionnement de la photo impossible.');
        }
        // Transparence d'un PNG ou d'un WebP gardée.
        imagesavealpha($resized, true);

        $stream = fopen('php://memory', 'w+');
        if ($stream === false || !imagewebp($resized, $stream, self::WEBP_QUALITY)) {
            throw new RuntimeException('Encodage WebP de la photo impossible.');
        }
        rewind($stream);
        $bytes = stream_get_contents($stream);
        fclose($stream);
        if ($bytes === false || $bytes === '') {
            throw new RuntimeException('Encodage WebP de la photo impossible.');
        }
        return $bytes;
    }
}
