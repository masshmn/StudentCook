<?php

declare(strict_types=1);

namespace StudentCook\Http\Controllers;

use StudentCook\Domain\Services\RecipePhotoService;
use StudentCook\Http\AbstractController;
use StudentCook\Http\Validation\RecipePhotoValidator;

// Photo d'une recette (D19). Le corps de PUT est le fichier lui-même, lu ici et non par le routeur.
final class RecipePhotoController extends AbstractController
{
    // GET /api/recipes/{id}/photo — 404 si la recette n'existe pas ou n'a pas de photo.
    public function show(int $id): void
    {
        $photo = (new RecipePhotoService())->find($id);

        // Le nom change à chaque envoi : il suffit comme ETag (304 si l'image affichée est la bonne).
        $etag = '"' . $photo['name'] . '"';
        header('Cache-Control: no-cache');
        header('ETag: ' . $etag);
        if (($_SERVER['HTTP_IF_NONE_MATCH'] ?? '') === $etag) {
            http_response_code(304);
            return;
        }
        // Type fixé par le serveur : toutes les photos sont ré-encodées en WebP (nosniff : index.php).
        header('Content-Type: image/webp');
        header('Content-Length: ' . filesize($photo['path']));
        readfile($photo['path']);
    }

    // PUT /api/recipes/{id}/photo — 422 (champ photo) avant 404, comme PUT /api/recipes/{id}.
    public function store(int $id): void
    {
        // Lecture arrêtée à MAX_BYTES + 1 : un fichier énorme n'est jamais chargé en entier.
        $body = file_get_contents('php://input', false, null, 0, RecipePhotoValidator::MAX_BYTES + 1);
        $photo = (new RecipePhotoValidator())->validate($body === false ? '' : $body);

        $this->json(['image' => (new RecipePhotoService())->replace($id, $photo['image'], $photo['orientation'])]);
    }

    // DELETE /api/recipes/{id}/photo — 204 même si la recette n'avait pas de photo.
    public function destroy(int $id): void
    {
        (new RecipePhotoService())->remove($id);

        http_response_code(204);
    }
}
