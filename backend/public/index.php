<?php

declare(strict_types=1);

use StudentCook\Domain\Exceptions\AppException;
use StudentCook\Http\Controllers\BudgetController;
use StudentCook\Http\Controllers\ErrorController;
use StudentCook\Http\Controllers\IngredientController;
use StudentCook\Http\Controllers\PlanningController;
use StudentCook\Http\Controllers\RecipeController;
use StudentCook\Http\Controllers\RecipePhotoController;
use StudentCook\Http\Controllers\ShoppingController;

require dirname(__DIR__) . '/bootstrap.php';

/*
 * Table des routes API : [méthode HTTP, chemin, Controller, méthode du Controller].
 * {id} n'accepte qu'un entier strictement positif, transmis au Controller en int.
 * Les autres paramètres ({date}, {slot}) acceptent tout segment, transmis en texte : leur Validator
 * répond 422 avec un message par champ, plutôt qu'un 404 « Route introuvable ».
 * Pour POST / PUT / PATCH, le corps JSON décodé est passé en dernier argument.
 * Exemple : ['GET', '/api/recipes/{id}', RecipeController::class, 'show'],
 */
const API_ROUTES = [
    ['GET', '/api/ingredients', IngredientController::class, 'index'],
    ['GET', '/api/recipes', RecipeController::class, 'index'],
    ['GET', '/api/recipes/{id}', RecipeController::class, 'show'],
    ['POST', '/api/recipes', RecipeController::class, 'store'],
    ['PUT', '/api/recipes/{id}', RecipeController::class, 'update'],
    ['DELETE', '/api/recipes/{id}', RecipeController::class, 'destroy'],
    ['GET', '/api/recipes/{id}/photo', RecipePhotoController::class, 'show'],
    ['PUT', '/api/recipes/{id}/photo', RecipePhotoController::class, 'store'],
    ['DELETE', '/api/recipes/{id}/photo', RecipePhotoController::class, 'destroy'],
    ['PUT', '/api/recipes/{id}/favorite', RecipeController::class, 'favorite'],
    ['DELETE', '/api/recipes/{id}/favorite', RecipeController::class, 'unfavorite'],
    ['GET', '/api/planning', PlanningController::class, 'index'],
    ['GET', '/api/planning/counts', PlanningController::class, 'counts'],
    ['POST', '/api/planning', PlanningController::class, 'store'],
    ['PUT', '/api/planning/{date}/{slot}', PlanningController::class, 'assign'],
    ['DELETE', '/api/planning/{date}/{slot}', PlanningController::class, 'destroy'],
    ['GET', '/api/shopping', ShoppingController::class, 'index'],
    ['PUT', '/api/shopping/checks/{id}', ShoppingController::class, 'check'],
    ['DELETE', '/api/shopping/checks/{id}', ShoppingController::class, 'uncheck'],
    ['DELETE', '/api/shopping/checks', ShoppingController::class, 'reset'],
    ['GET', '/api/budget', BudgetController::class, 'show'],
    ['PUT', '/api/budget/{period}', BudgetController::class, 'update'],
    ['DELETE', '/api/budget/{period}', BudgetController::class, 'destroy'],
];

const JSON_BODY_METHODS = ['POST', 'PUT', 'PATCH'];

// Seule route dont le corps n'est pas du JSON : le fichier de la photo, lu par son Controller (D21).
const FILE_BODY_ROUTE = ['PUT', '/api/recipes/{id}/photo'];

const STATIC_MIME_TYPES = [
    'html' => 'text/html; charset=utf-8',
    'css'  => 'text/css; charset=utf-8',
    'js'   => 'text/javascript; charset=utf-8',
    'woff2' => 'font/woff2', // polices locales prévues par D8
    'webp' => 'image/webp', // images des plats et des ingrédients (D12)
];

// Paramètres entiers de route ; tout autre {nom} accepte un segment quelconque, transmis en texte.
const INT_ROUTE_PARAMETERS = ['{id}' => '([1-9][0-9]{0,17})'];
const TEXT_ROUTE_PARAMETER = '([^/]+)';

function routePatternToRegex(string $routePath): string
{
    $regex = preg_quote($routePath, '#');
    $regex = strtr($regex, array_combine(array_map(fn (string $name): string => preg_quote($name, '#'),
        array_keys(INT_ROUTE_PARAMETERS)), INT_ROUTE_PARAMETERS));
    return '#^' . preg_replace('#\\\{[a-z]+\\\}#', TEXT_ROUTE_PARAMETER, $regex) . '$#';
}

/**
 * Valeurs des paramètres dans l'ordre de la route ; les paramètres entiers deviennent des int.
 *
 * @param list<string> $values
 * @return list<int|string>
 */
function routeArguments(string $routePath, array $values): array
{
    preg_match_all('#\{[a-z]+\}#', $routePath, $parameters);
    return array_map(
        fn (string $name, string $value): int|string => isset(INT_ROUTE_PARAMETERS[$name]) ? (int) $value : $value,
        $parameters[0],
        $values,
    );
}

/** @return array<string, mixed>|null null si le corps n'est pas un objet JSON valide */
function readJsonObjectBody(): ?array
{
    $rawBody = file_get_contents('php://input');
    if ($rawBody === false || !str_starts_with(ltrim($rawBody), '{')) {
        return null;
    }
    try {
        $decodedBody = json_decode($rawBody, true, 64, JSON_THROW_ON_ERROR);
    } catch (JsonException) {
        return null;
    }
    return is_array($decodedBody) ? $decodedBody : null;
}

/**
 * Un autre site ouvert dans le navigateur peut envoyer sans permission une requête « simple »
 * (text/plain, formulaire) vers localhost. Exiger application/json oblige le navigateur à demander
 * l'accord du serveur (CORS), toujours refusé ici : ne jamais ajouter d'en-tête Access-Control-Allow-*.
 */
function hasJsonContentType(): bool
{
    $mediaType = strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '', 2)[0]));
    return $mediaType === 'application/json';
}

/**
 * Envoyés sur toutes les réponses (pages, fichiers, API, erreurs). La CSP n'autorise que nos propres
 * fichiers : un script injecté en ligne ou chargé depuis un autre domaine ne s'exécute pas (XSS),
 * et l'appli ne peut pas être affichée dans le cadre d'un autre site (clickjacking).
 * `data:` pour les images : l'icône vide d'index.html. Aucune police ni CSS externe (D8).
 */
function sendSecurityHeaders(): void
{
    header_remove('X-Powered-By');
    header("Content-Security-Policy: default-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    header('X-Content-Type-Options: nosniff');
    header('Referrer-Policy: no-referrer');
}

/**
 * Pas d'exigence de Content-Type pour l'envoi de photo : un PUT n'est jamais une requête « simple »,
 * le navigateur demande toujours l'accord du serveur (CORS, refusé) avant de l'envoyer depuis un autre site.
 */
function isFileUpload(string $httpMethod, string $requestPath): bool
{
    [$fileMethod, $filePath] = FILE_BODY_ROUTE;
    return $httpMethod === $fileMethod && preg_match(routePatternToRegex($filePath), $requestPath) === 1;
}

function dispatchApi(string $httpMethod, string $requestPath): void
{
    $isFileUpload = isFileUpload($httpMethod, $requestPath);
    // Avant la recherche de route : toutes les routes d'écriture, présentes et futures, sont protégées.
    if (in_array($httpMethod, JSON_BODY_METHODS, true) && !$isFileUpload && !hasJsonContentType()) {
        (new ErrorController())->unsupportedMediaType();
        return;
    }

    foreach (API_ROUTES as [$routeMethod, $routePath, $controllerClass, $controllerAction]) {
        if ($routeMethod !== $httpMethod) {
            continue;
        }
        if (preg_match(routePatternToRegex($routePath), $requestPath, $matches) !== 1) {
            continue;
        }

        $arguments = routeArguments($routePath, array_slice($matches, 1));

        if (in_array($httpMethod, JSON_BODY_METHODS, true) && !$isFileUpload) {
            $requestBody = readJsonObjectBody();
            if ($requestBody === null) {
                (new ErrorController())->invalidJson();
                return;
            }
            $arguments[] = $requestBody;
        }

        (new $controllerClass())->$controllerAction(...$arguments);
        return;
    }

    (new ErrorController())->routeNotFound();
}

function serveFrontend(string $requestPath): void
{
    $frontendRoot = realpath(dirname(__DIR__, 2) . '/frontend');
    // Dossier absent (montage raté) : false deviendrait le préfixe « / » et ouvrirait tout le disque.
    if ($frontendRoot === false) {
        error_log('Dossier frontend/ introuvable.');
        http_response_code(500);
        header('Content-Type: text/plain; charset=utf-8');
        echo 'Erreur interne du serveur.';
        return;
    }
    $relativePath = ltrim($requestPath, '/');
    // Un octet NUL (%00) ferait lever une ValueError à realpath() : 404 directement.
    $requestedFile = str_contains($relativePath, "\0")
        ? false
        : realpath($frontendRoot . '/' . ($relativePath === '' ? 'index.html' : $relativePath));

    // Fichier absent ou hors du dossier frontend/ (ex : /../backend/...) : 404.
    if (
        $requestedFile === false
        || !is_file($requestedFile)
        || !str_starts_with($requestedFile, $frontendRoot . DIRECTORY_SEPARATOR)
    ) {
        http_response_code(404);
        header('Content-Type: text/plain; charset=utf-8');
        echo 'Fichier introuvable.';
        return;
    }

    // Revalidation à chaque visite (no-cache) : un fichier modifié s'affiche tout de suite, un fichier
    // inchangé (les 69 images D12 surtout) n'est pas renvoyé, le serveur répond 304.
    $lastModified = gmdate('D, d M Y H:i:s', filemtime($requestedFile)) . ' GMT';
    header('Cache-Control: no-cache');
    header('Last-Modified: ' . $lastModified);
    if (($_SERVER['HTTP_IF_MODIFIED_SINCE'] ?? '') === $lastModified) {
        http_response_code(304);
        return;
    }

    $extension = strtolower(pathinfo($requestedFile, PATHINFO_EXTENSION));
    header('Content-Type: ' . (STATIC_MIME_TYPES[$extension] ?? 'application/octet-stream'));
    readfile($requestedFile);
}

$httpMethod = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
// Pas de parse_url() : il lit « //api/x » comme un nom d'hôte et perd « /api ».
// Les « / » répétés sont fusionnés pour que « //api/x » reste une requête API (réponse JSON).
$requestUri = explode('?', $_SERVER['REQUEST_URI'] ?? '/', 2)[0];
$requestPath = preg_replace('#/{2,}#', '/', rawurldecode($requestUri === '' ? '/' : $requestUri));
$isApiRequest = $requestPath === '/api' || str_starts_with($requestPath, '/api/');

// Erreur fatale (hors exception) : réponse JSON générique au lieu d'une page vide.
register_shutdown_function(function () use ($isApiRequest): void {
    $lastError = error_get_last();
    $fatalTypes = E_ERROR | E_PARSE | E_CORE_ERROR | E_COMPILE_ERROR;
    if ($isApiRequest && $lastError !== null && ($lastError['type'] & $fatalTypes) && !headers_sent()) {
        (new ErrorController())->serverError();
    }
});

sendSecurityHeaders();

try {
    if ($isApiRequest) {
        dispatchApi($httpMethod, $requestPath);
    } else {
        serveFrontend($requestPath);
    }
} catch (AppException $exception) {
    // Exception métier (422 / 404 / 409) : les Controllers n'ont pas de try/catch à écrire.
    if (!headers_sent()) {
        (new ErrorController())->appError($exception);
    }
} catch (Throwable $exception) {
    error_log((string) $exception);
    if (!headers_sent()) {
        (new ErrorController())->serverError();
    }
}
