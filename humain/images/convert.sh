#!/bin/sh
# Convertit chaque original de originals/ en WebP 256 px (~10 Ko, D12) à côté de ce script.
# Les originaux restent hors du dépôt (.gitignore). Prérequis : cwebp (brew install webp).
set -eu
cd "$(dirname "$0")"
command -v cwebp >/dev/null || { echo "cwebp introuvable : brew install webp" >&2; exit 1; }
for original in originals/*.png originals/*.jpg originals/*.jpeg originals/*.webp; do
    [ -e "$original" ] || continue
    name=$(basename "$original")
    target="${name%.*}.webp"
    # Plat déjà déplacé dans le front (D12) : ne pas recréer de doublon ici.
    if [ "$target" -nt "$original" ] || [ -e "../../frontend/img/recipes/$target" ]; then
        continue
    fi
    cwebp -quiet -q 80 -resize 256 256 "$original" -o "$target"
    echo "$target ($(wc -c < "$target" | tr -d ' ') octets)"
done
