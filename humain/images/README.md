# Images générées (D12, issue #44)

Images des 44 ingrédients et des 25 plats du seed, générées avec Gemini pendant le développement, puis relues par un humain (D12).

- `PROMPTS.md` : le prompt de chaque image, son nom de fichier et la répartition entre nous.
- `photos.html` : ouvre-la dans le navigateur pour voir les images présentes, en grand et en 40 px, et ce qui reste à générer (filtre par personne).
- Dépôt : l'original va dans `originals/` (ignoré par git, ~2,4 Mo), sous le nom de `PROMPTS.md` (ex. `originals/tofu.jpeg`). Puis `sh convert.sh` crée `tofu.webp` en 256 px : c'est lui qu'on commite (D12). Prérequis : `brew install webp`.
- Plats : une fois converti, le WebP est déplacé dans `frontend/img/recipes/` et son nom est écrit dans `database/seed.sql` (colonne `recipes.image`). Les ingrédients iront plus tard dans `frontend/img/ingredients/`.
- Relecture : vérifie qu'aucun détail n'est inventé (texte, marque, aliment en trop) et que l'aliment se reconnaît encore en 40 px. Sinon, régénère l'image.
