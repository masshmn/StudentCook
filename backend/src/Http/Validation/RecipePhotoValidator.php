<?php

declare(strict_types=1);

namespace StudentCook\Http\Validation;

use finfo;
use GdImage;
use StudentCook\Domain\Exceptions\ValidationException;

/**
 * Corps brut de PUT /api/recipes/{id}/photo (D21). Le type est lu dans le contenu :
 * l'extension et le Content-Type envoyés par le navigateur ne sont jamais consultés.
 */
final class RecipePhotoValidator
{
    // Une photo de téléphone de 12 Mpx pèse souvent 2 à 5 Mo : elle doit passer (ré-encodée ensuite en 384 px).
    public const MAX_BYTES = 8 * 1024 * 1024;
    // Décodée, une image prend ~4 octets par pixel : 16 Mpx ≈ 64 Mo, sous la limite de 128 Mo de PHP.
    // Compté en pixels et non par côté : 4032 × 3024 (12 Mpx) passe, 8064 × 6048 (48 Mpx) non.
    private const MAX_PIXELS = 16_000_000;
    private const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

    /**
     * @param string $body au plus MAX_BYTES + 1 octets (lecture arrêtée par le Controller)
     * @return array{image: GdImage, orientation: int} image décodée, à ré-encoder ; orientation EXIF (1 à 8, 1 = droite)
     * @throws ValidationException champ « photo » (422)
     */
    public function validate(string $body): array
    {
        if ($body === '') {
            throw self::error('Fichier vide : choisissez une photo.');
        }
        if (strlen($body) > self::MAX_BYTES) {
            throw self::error('Photo trop lourde : 8 Mo au plus.');
        }
        $type = (new finfo(FILEINFO_MIME_TYPE))->buffer($body);
        if (!in_array($type, self::ACCEPTED_TYPES, true)) {
            throw self::error('Type de fichier non accepté : JPEG, PNG ou WebP.');
        }

        // En-tête seulement : une image géante (bombe de décompression) est refusée avant d'être décodée.
        $size = @getimagesizefromstring($body);
        if ($size === false || $size[0] < 1 || $size[1] < 1) {
            throw self::error('Image illisible.');
        }
        if ($size[0] * $size[1] > self::MAX_PIXELS) {
            throw self::error('Image trop grande : 16 mégapixels au plus.');
        }

        // @ : GD signale une image corrompue par un avertissement en plus du false.
        $image = @imagecreatefromstring($body);
        if ($image === false) {
            throw self::error('Image illisible.');
        }
        return ['image' => $image, 'orientation' => $type === 'image/jpeg' ? self::jpegOrientation($body) : 1];
    }

    /**
     * Un téléphone enregistre souvent la photo couchée et note le sens dans l'EXIF, que GD ignore
     * et que le ré-encodage efface : sans lui, une photo prise en portrait s'afficherait tournée.
     */
    private static function jpegOrientation(string $body): int
    {
        $stream = fopen('php://memory', 'w+');
        if ($stream === false) {
            return 1;
        }
        fwrite($stream, $body);
        rewind($stream);
        // @ : un EXIF abîmé donne un avertissement ; la photo reste valable, simplement non redressée.
        $exif = @exif_read_data($stream);
        fclose($stream);
        $orientation = is_array($exif) ? ($exif['Orientation'] ?? 1) : 1;
        return is_int($orientation) && $orientation >= 1 && $orientation <= 8 ? $orientation : 1;
    }

    private static function error(string $message): ValidationException
    {
        return new ValidationException(['photo' => $message]);
    }
}
