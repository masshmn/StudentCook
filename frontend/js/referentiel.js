// Référentiel d'ingrédients (F0), partagé par l'écran Ingrédients et le formulaire de recette.

const COMPARER_NOMS = new Intl.Collator('fr').compare;

/**
 * Regroupe par rayon en gardant l'ordre des rayons de l'API (SPEC, pas alphabétique).
 * Les noms sont re-triés en français : SQLite compare les octets (« Œufs » après « Yaourt »).
 * @template {{ aisle: string, name: string }} T
 * @param {T[]} ingredients
 * @returns {Map<string, T[]>}
 */
export function grouperParRayon(ingredients) {
    const rayons = new Map();
    for (const ingredient of ingredients) {
        if (!rayons.has(ingredient.aisle)) {
            rayons.set(ingredient.aisle, []);
        }
        rayons.get(ingredient.aisle).push(ingredient);
    }
    for (const ingredientsDuRayon of rayons.values()) {
        ingredientsDuRayon.sort((a, b) => COMPARER_NOMS(a.name, b.name));
    }
    return rayons;
}
