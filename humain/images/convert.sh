#!/bin/sh
# Convertit chaque original de originals/<dossier>/ en WebP dans frontend/img/<dossier>/ (D12) :
# recipes en 384 px, ingredients en 256 px. Ne refait que les originaux plus récents que leur WebP.
# Les originaux restent hors du dépôt (.gitignore). Prérequis : cwebp (brew install webp).
set -eu
cd "$(dirname "$0")"
command -v cwebp >/dev/null || { echo "cwebp introuvable : brew install webp" >&2; exit 1; }
for folder_size in recipes:384 ingredients:256; do
    folder=${folder_size%:*}
    size=${folder_size#*:}
    for original in originals/"$folder"/*.png originals/"$folder"/*.jpg originals/"$folder"/*.jpeg originals/"$folder"/*.webp; do
        [ -e "$original" ] || continue
        name=$(basename "$original")
        target="../../frontend/img/$folder/${name%.*}.webp"
        if [ "$target" -nt "$original" ]; then
            continue
        fi
        cwebp -quiet -q 80 -resize "$size" "$size" "$original" -o "$target"
        echo "$target ($(wc -c < "$target" | tr -d ' ') octets)"
    done
done
