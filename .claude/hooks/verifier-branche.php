<?php

declare(strict_types=1);

/*
 * Rappelle à Claude sur quelle branche et dans quel dossier il travaille (plusieurs worktrees
 * existent pour ce projet : se tromper de dossier, c'est modifier la mauvaise branche).
 *   php verifier-branche.php contexte  → SessionStart / UserPromptSubmit : texte ajouté au contexte
 *   php verifier-branche.php edition   → PreToolUse (Edit | Write) : demande confirmation sur main / develop
 */

const PROTECTED_BRANCHES = ['main', 'develop'];

function currentBranch(string $directory): ?string
{
    exec('git -C ' . escapeshellarg($directory) . ' branch --show-current 2>/dev/null', $outputLines, $exitCode);
    $branch = trim($outputLines[0] ?? '');
    return $exitCode === 0 && $branch !== '' ? $branch : null;
}

$mode = $argv[1] ?? '';
$payload = json_decode((string) file_get_contents('php://stdin'), true);
$payload = is_array($payload) ? $payload : [];

if ($mode === 'contexte') {
    $directory = (string) ($payload['cwd'] ?? getcwd());
    $branch = currentBranch($directory) ?? 'aucune (HEAD détaché ou hors dépôt)';
    echo "Branche actuelle : $branch · dossier : $directory. "
        . "Vérifie que c'est la branche du ticket avant de modifier un fichier, et annonce-la.\n";
    if (in_array($branch, PROTECTED_BRANCHES, true)) {
        echo "Attention : $branch est une branche partagée, travaille sur une branche de ticket (ou un worktree).\n";
    }
    exit(0);
}

if ($mode === 'edition') {
    $filePath = $payload['tool_input']['file_path'] ?? null;
    if (!is_string($filePath)) {
        exit(0);
    }
    // Branche du dossier du fichier (pas celle de la session) : couvre les worktrees voisins.
    $directory = dirname($filePath);
    while (!is_dir($directory) && $directory !== dirname($directory)) {
        $directory = dirname($directory);
    }
    $branch = currentBranch($directory);
    if ($branch === null || !in_array($branch, PROTECTED_BRANCHES, true)) {
        exit(0);
    }
    echo json_encode([
        'hookSpecificOutput' => [
            'hookEventName' => 'PreToolUse',
            'permissionDecision' => 'ask',
            'permissionDecisionReason' => "Ce fichier est sur la branche $branch (partagée). Confirmer la modification ?",
        ],
    ], JSON_UNESCAPED_UNICODE) . "\n";
    exit(0);
}

exit(0);
