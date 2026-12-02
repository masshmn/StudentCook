// Affichage du référentiel d'ingrédients (F0) : groupement par rayon, prix unitaire, miniature.
import { formatEuros, localImage } from './dom.js';

const COMPARE_NAMES = new Intl.Collator('fr').compare;

/** Champ de recherche de l'écran Ingrédients et des lignes du formulaire de recette (D18). */
export const INGREDIENT_SEARCH = {
    label: 'Rechercher un ingrédient',
    placeholder: 'Rechercher un ingrédient (ex. : riz, oeuf)',
};

/**
 * 1 → « 1 ingrédient », 3 → « 3 ingrédients »
 * @param {number} count
 * @returns {string}
 */
export function countIngredients(count) {
    return `${count} ingrédient${count > 1 ? 's' : ''}`;
}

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

/**
 * Miniature de l'ingrédient, toujours à côté de son nom (D12). Image qui ne charge pas : retirée, le nom suffit.
 * @param {{ image: string }} ingredient
 * @returns {HTMLImageElement}
 */
export const thumbnail = ({ image }) => localImage('ingredients', image, {
    class: 'thumbnail',
    onError: (event) => event.currentTarget.remove(),
});
