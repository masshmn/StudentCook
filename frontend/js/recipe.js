// Affichage d'une recette, partagé par la liste, le détail (et plus tard la liste de courses).
import { el } from './dom.js';

/**
 * Bouton « ← » vers la liste des recettes (fiche détail et formulaire).
 * @returns {HTMLAnchorElement}
 */
export const backButton = () => el('a', {
    class: 'button button--outline button--icon',
    href: '#/recipes',
    'aria-label': 'Retour aux recettes',
}, '←');

/**
 * Écran d'un id inexistant (404), commun à la fiche et au formulaire de modification :
 * un seul message (le titre), avec le moyen de revenir.
 * @returns {HTMLElement[]}
 */
export const recipeNotFound = () => [
    el('h1', {}, 'Recette introuvable'),
    el('a', { class: 'button', href: '#/recipes' }, 'Retour aux recettes'),
];

// data-diet correspond aux couleurs de components.css. Partagée avec le formulaire de recette.
export const DIETS = [
    { field: 'is_vegetarian', diet: 'vegetarian', label: 'Végétarien' },
    { field: 'is_vegan', diet: 'vegan', label: 'Végan' },
    { field: 'is_gluten_free', diet: 'gluten-free', label: 'Sans gluten' },
    { field: 'is_halal', diet: 'halal', label: 'Halal' },
];

/**
 * Badges des régimes cochés (liste vide si aucun).
 * @param {Record<string, unknown>} recipe
 * @returns {HTMLElement[]}
 */
export function dietBadges(recipe) {
    return DIETS
        .filter(({ field }) => recipe[field] === true)
        .map(({ diet, label }) => el('span', { class: 'badge', dataset: { diet } }, label));
}

/**
 * « 1 portion », « 2 portions »
 * @param {number} count
 * @returns {string}
 */
export function formatServings(count) {
    return `${count} ${count > 1 ? 'portions' : 'portion'}`;
}

/**
 * « 15 min · 2 portions »
 * @param {{ prep_time: number, servings: number }} recipe
 * @returns {string}
 */
export function recipeSummary(recipe) {
    return `${recipe.prep_time} min · ${formatServings(recipe.servings)}`;
}

/**
 * Quantités stockées en g (kg), mL (L) ou nombre de pièces (unité) : décision D5.
 * @param {{ unit: string, quantity: number }} line
 * @returns {string}
 */
export function formatQuantity({ unit, quantity }) {
    return `${quantity} ${quantityUnit(unit, quantity)}`;
}

/**
 * Unité de saisie d'une quantité (D5) : g pour un prix au kg, mL pour un prix au L, sinon pièces.
 * @param {string} unit unité de prix du référentiel
 * @param {number} [quantity] pour l'accord de « pièce » ; absente → pluriel (libellé de colonne)
 * @returns {string}
 */
export function quantityUnit(unit, quantity) {
    if (unit === 'kg') {
        return 'g';
    }
    if (unit === 'L') {
        return 'mL';
    }
    return quantity === 1 ? 'pièce' : 'pièces';
}
