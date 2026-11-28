<?php

declare(strict_types=1);

/*
 * Hook PostToolUse (Edit | Write) : php -l sur un .php, node --check sur un .js.
 * Non bloquant : le fichier est déjà écrit ; le code 2 renvoie l'erreur à Claude pour qu'il corrige.
 * Entrée : JSON du hook sur l'entrée standard (tool_input.file_path).
 */

$payload = json_decode((string) file_get_contents('php://stdin'), true);
$filePath = is_array($payload) ? ($payload['tool_input']['file_path'] ?? null) : null;
if (!is_string($filePath) || !is_file($filePath)) {
    exit(0);
}

$commandsByExtension = [
    'php' => 'php -l',
    'js'  => 'node --check',
];
$extension = strtolower(pathinfo($filePath, PATHINFO_EXTENSION));
if (!isset($commandsByExtension[$extension])) {
    exit(0);
}

exec($commandsByExtension[$extension] . ' ' . escapeshellarg($filePath) . ' 2>&1', $outputLines, $exitCode);
if ($exitCode === 0) {
    exit(0);
}

// 127 : php ou node absent de la machine (binôme qui n'utilise que Docker) → on prévient sans bloquer.
$message = $exitCode === 127
    ? "Vérification de syntaxe impossible : « {$commandsByExtension[$extension]} » introuvable sur cette machine."
    : "Erreur de syntaxe dans $filePath, à corriger :\n" . implode("\n", $outputLines);
fwrite(STDERR, $message . "\n");
exit(2);
