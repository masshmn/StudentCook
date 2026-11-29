// Référentiel d'ingrédients (F0), partagé par l'écran Ingrédients et le formulaire de recette.
import { formatEuros } from './dom.js';

const COMPARE_NAMES = new Intl.Collator('fr').compare;

/**
 * Regroupe par rayon en gardant l'ordre des rayons de l'API (SPEC, pas alphabétique).
 * Les noms sont re-triés en français : SQLite compare les octets (« Œufs » après « Yaourt »).
 * @template {{ aisle: string, name: string }} T
 * @param {T[]} ingredients
 * @returns {Map<string, T[]>}
 */
export function groupByAisle(ingredients) {
    const aisles = new Map();
    for (const ingredient of ingredients) {
        if (!aisles.has(ingredient.aisle)) {
            aisles.set(ingredient.aisle, []);
        }
        aisles.get(ingredient.aisle).push(ingredient);
    }
    for (const aisleIngredients of aisles.values()) {
        aisleIngredients.sort((a, b) => COMPARE_NAMES(a.name, b.name));
    }
    return aisles;
}

/**
 * Prix du référentiel : « 0,30 € / unité », « 1,49 € / kg ».
 * @param {{ price_per_unit: number, unit: string }} ingredient prix en centimes
 * @returns {string}
 */
export function formatUnitPrice(ingredient) {
    return `${formatEuros(ingredient.price_per_unit)} / ${ingredient.unit}`;
}
