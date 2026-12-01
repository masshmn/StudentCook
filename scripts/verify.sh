#!/bin/sh
# Vérification avant PR, sans dépendance (pas de linter ni de framework de test, AGENTS.md) :
#   1. php -l sur chaque fichier PHP
#   2. node --check sur chaque fichier JS
#   3. schema.sql + seed.sql exécutés sur une base SQLite en mémoire, puis PRAGMA foreign_key_check
#      et images du seed : présentes, et aucune orpheline (D12)
# Usage, depuis n'importe quel dossier : sh scripts/verify.sh
# Code de sortie : 0 si tout passe, 1 sinon (chaque erreur est affichée).
# Ne touche jamais à la vraie base (database/data/).

cd "$(dirname "$0")/.." || exit 1

failures=0

fail() {
    printf '  ✗ %s\n' "$1"
    failures=$((failures + 1))
}

require() {
    if ! command -v "$1" >/dev/null 2>&1; then
        fail "$1 introuvable : à installer sur la machine (PHP 8.3 avec pdo_sqlite, Node.js), l'image Docker n'a pas Node"
        return 1
    fi
}

echo '1/3 · Syntaxe PHP (php -l)'
if require php; then
    count=0
    # Boucle sur la sortie de find (pas de tableau en sh POSIX) : les chemins du dépôt n'ont pas d'espace.
    for file in $(find backend database scripts -name '*.php' -not -path '*/data/*' | sort); do
        count=$((count + 1))
        output=$(php -l "$file" 2>&1) || fail "$output"
    done
    echo "  $count fichiers"
fi

echo '2/3 · Syntaxe JS (node --check)'
if require node; then
    count=0
    for file in $(find frontend -name '*.js' | sort); do
        count=$((count + 1))
        output=$(node --check "$file" 2>&1) || fail "$file : $output"
    done
    echo "  $count fichiers"
fi

echo '3/3 · schema.sql + seed.sql sur une base en mémoire'
if require php; then
    # PHP plutôt que la commande sqlite3 : déjà nécessaire au projet (pdo_sqlite), même moteur que l'appli.
    output=$(php -r '
        $pdo = new PDO("sqlite::memory:", null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
        $pdo->exec("PRAGMA foreign_keys = ON");
        foreach (["database/schema.sql", "database/seed.sql"] as $file) {
            try {
                $pdo->exec(file_get_contents($file));
            } catch (PDOException $e) {
                fwrite(STDERR, "$file : " . $e->getMessage() . "\n");
                exit(1);
            }
        }
        $orphans = $pdo->query("PRAGMA foreign_key_check")->fetchAll(PDO::FETCH_ASSOC);
        foreach ($orphans as $row) {
            fwrite(STDERR, "clé étrangère cassée : table {$row["table"]}, ligne {$row["rowid"]} → {$row["parent"]}\n");
        }
        // D12 : chaque image citée par le seed est suivie par git et présente (sinon image cassée dans un
        // clone ou dans Docker), et chaque image suivie est citée par le seed (sinon poids inutile).
        // git ls-files plutôt que le disque : une image non ajoutée passerait ici mais manquerait au dépôt.
        $imageErrors = 0;
        $imageCounts = [];
        foreach (["recipes", "ingredients"] as $table) {
            $cited = $pdo->query("SELECT image FROM $table WHERE image IS NOT NULL")->fetchAll(PDO::FETCH_COLUMN);
            $tracked = [];
            exec("git ls-files -- frontend/img/$table", $tracked);
            $files = array_map("basename", array_filter($tracked, "is_file"));
            foreach (array_diff($cited, $files) as $image) {
                fwrite(STDERR, "image du seed absente ou non suivie par git : frontend/img/$table/$image\n");
                $imageErrors++;
            }
            foreach (array_diff($files, $cited) as $image) {
                fwrite(STDERR, "image orpheline (absente du seed) : frontend/img/$table/$image\n");
                $imageErrors++;
            }
            $imageCounts[$table] = count($cited);
        }
        if ($orphans !== [] || $imageErrors > 0) {
            exit(1);
        }
        $recipes = $pdo->query("SELECT COUNT(*) FROM recipes")->fetchColumn();
        $ingredients = $pdo->query("SELECT COUNT(*) FROM ingredients")->fetchColumn();
        echo "$recipes recettes ({$imageCounts["recipes"]} avec image), $ingredients ingrédients "
            . "({$imageCounts["ingredients"]} avec image), aucune clé étrangère cassée";
    ' 2>&1) && echo "  $output" || fail "$output"
fi

if [ "$failures" -gt 0 ]; then
    echo "Échec : $failures erreur(s)."
    exit 1
fi
echo 'Tout est bon.'
