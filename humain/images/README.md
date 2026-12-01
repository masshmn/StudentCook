# Images générées (D12, issue #44)

Images des 44 ingrédients et des 25 plats du seed, générées avec Gemini pendant le développement, puis relues par un humain (D12).

- `PROMPTS.md` : le prompt de chaque image, son nom de fichier et la répartition entre nous.
- `photos.html` : ouvre-la dans le navigateur pour voir les images présentes, en grand et en 40 px, et ce qui reste à générer (filtre par personne).
- Dépôt : l'original va dans `originals/ingredients/` ou `originals/recipes/` (ignoré par git), sous le nom de `PROMPTS.md` (ex. `originals/ingredients/tofu.jpeg`). Puis `sh convert.sh` crée le WebP dans le dossier du même nom de `frontend/img/` (tailles : D12). On commite ce WebP et on écrit son nom dans `database/seed.sql` (colonne `image`) ; `scripts/verify.sh` signale un oubli. Prérequis : `brew install webp`.
- Plats : vue de dessus, assiette centrée qui remplit 88 % du cadre ; recadre l'original avant si besoin.
- Refaire une image : remplace l'original, puis `sh convert.sh` (il ne refait que les originaux plus récents que leur WebP).
- Relecture : vérifie qu'aucun détail n'est inventé (texte, marque, aliment en trop) et que l'aliment se reconnaît encore en 40 px. Sinon, régénère l'image.
