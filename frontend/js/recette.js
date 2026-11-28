// Affichage d'une recette, partagé par la liste, le détail (et plus tard la liste de courses).
import { el } from './dom.js';

/**
 * Bouton « ← » vers la liste des recettes (fiche détail et formulaire).
 * @returns {HTMLAnchorElement}
 */
export const boutonRetour = () => el('a', {
    class: 'bouton bouton--contour bouton--icone',
    href: '#/recettes',
    'aria-label': 'Retour aux recettes',
}, '←');

// data-regime correspond aux couleurs de composants.css. Partagée avec le formulaire de recette.
export const REGIMES = [
    { champ: 'is_vegetarian', regime: 'vegetarien', libelle: 'Végétarien' },
    { champ: 'is_vegan', regime: 'vegan', libelle: 'Végan' },
    { champ: 'is_gluten_free', regime: 'sans-gluten', libelle: 'Sans gluten' },
    { champ: 'is_halal', regime: 'halal', libelle: 'Halal' },
];

/**
 * Badges des régimes cochés (liste vide si aucun).
 * @param {Record<string, unknown>} recette
 * @returns {HTMLElement[]}
 */
export function pucesRegimes(recette) {
    return REGIMES
        .filter(({ champ }) => recette[champ] === true)
        .map(({ regime, libelle }) => el('span', { class: 'puce', dataset: { regime } }, libelle));
}

/**
 * « 1 portion », « 2 portions »
 * @param {number} nombre
 * @returns {string}
 */
export function formatPortions(nombre) {
    return `${nombre} ${nombre > 1 ? 'portions' : 'portion'}`;
}

/**
 * « 15 min · 2 portions »
 * @param {{ prep_time: number, servings: number }} recette
 * @returns {string}
 */
export function resumeRecette(recette) {
    return `${recette.prep_time} min · ${formatPortions(recette.servings)}`;
}

/**
 * Quantités stockées en g (kg), mL (L) ou nombre de pièces (unité) : décision D5.
 * @param {{ unit: string, quantity: number }} ligne
 * @returns {string}
 */
export function formatQuantite({ unit, quantity }) {
    return `${quantity} ${uniteQuantite(unit, quantity)}`;
}

/**
 * Unité de saisie d'une quantité (D5) : g pour un prix au kg, mL pour un prix au L, sinon pièces.
 * @param {string} unit unité de prix du référentiel
 * @param {number} [quantite] pour l'accord de « pièce » ; absente → pluriel (libellé de colonne)
 * @returns {string}
 */
export function uniteQuantite(unit, quantite) {
    if (unit === 'kg') {
        return 'g';
    }
    if (unit === 'L') {
        return 'mL';
    }
    return quantite === 1 ? 'pièce' : 'pièces';
}
