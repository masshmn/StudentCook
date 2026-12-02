// Affichage d'une recette, partagé par la liste, le détail (et plus tard la liste de courses).
import { put, remove } from './api.js';
import { el, formatEuros, tryApi } from './dom.js';

/**
 * Bouton « ← » : vers la liste des recettes par défaut, vers la fiche depuis le formulaire de modification.
 * @param {string} [href]
 * @param {string} [label] aria-label (le bouton n'affiche qu'une flèche)
 * @returns {HTMLAnchorElement}
 */
export const backButton = (href = '#/recipes', label = 'Retour aux recettes') => el('a', {
    class: 'button button--outline button--icon',
    href,
    'aria-label': label,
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

/**
 * Adresse de la photo du plat (D21) ; ?v= change à chaque envoi : une photo remplacée s'affiche tout de suite.
 * @param {{ id: number, image: string }} recipe
 * @returns {string}
 */
export const photoUrl = ({ id, image }) => `/api/recipes/${id}/photo?v=${encodeURIComponent(image)}`;

/**
 * Assiette décorative : photo du plat (seed D12 ou envoyée, D21), sinon l'initiale du nom.
 * Décorative : le nom est déjà écrit à côté (alt="", le lecteur d'écran le lirait deux fois).
 * @param {{ id: number, name: string, image: string|null }} recipe
 * @param {string} [modifier] classe en plus (ex. 'plate--large')
 * @returns {HTMLSpanElement}
 */
export function plate(recipe, modifier) {
    const { name, image } = recipe;
    // [...name][0] : premier caractère entier (charAt couperait un emoji en deux) ; '' si le nom est vide.
    const initial = ([...name][0] ?? '').toUpperCase();
    const span = el('span', { class: modifier === undefined ? 'plate' : `plate ${modifier}`, 'aria-hidden': 'true' });
    if (typeof image !== 'string') {
        span.append(initial);
        return span;
    }
    span.classList.add('plate--image');
    span.append(el('img', {
        src: photoUrl(recipe),
        alt: '',
        loading: 'lazy',
        class: 'plate__image',
        onError: () => {
            span.classList.remove('plate--image');
            span.replaceChildren(initial);
        },
    }));
    return span;
}

/** Champ de recherche du catalogue et de la fenêtre de choix (D17). */
export const RECIPE_SEARCH = {
    label: 'Rechercher une recette',
    placeholder: 'Rechercher une recette (ex. : pâtes, curry)',
};

/**
 * « 1 recette » / « 8 recettes » : nombre de résultats du catalogue et de la fenêtre de choix.
 * @param {number} count
 * @returns {string}
 */
export const countLabel = (count) => (count > 1 ? `${count} recettes` : `${count} recette`);

// data-diet correspond aux couleurs de components.css. Partagée avec le formulaire de recette.
// shortLabel : libellé des points de régime (maquette : « Végé »).
export const DIETS = [
    { field: 'is_vegetarian', diet: 'vegetarian', label: 'Végétarien', shortLabel: 'Végé' },
    { field: 'is_vegan', diet: 'vegan', label: 'Végan', shortLabel: 'Végan' },
    { field: 'is_gluten_free', diet: 'gluten-free', label: 'Sans gluten', shortLabel: 'Sans gluten' },
    { field: 'is_halal', diet: 'halal', label: 'Halal', shortLabel: 'Halal' },
];

/**
 * Points de régime « • Végé • Sans gluten • Halal » ; null si la recette n'a aucun régime.
 * Végan implique végétarien (règle du serveur) : « Végé » n'est pas répété à côté de « Végan ».
 * @param {Record<string, unknown>} recipe
 * @returns {HTMLUListElement|null}
 */
export function dietDots(recipe) {
    const diets = DIETS.filter(({ field }) => recipe[field] === true
        && !(field === 'is_vegetarian' && recipe.is_vegan === true));
    if (diets.length === 0) {
        return null;
    }
    return el('ul', { class: 'diet-dots' },
        diets.map(({ diet, shortLabel }) => el('li', { dataset: { diet } }, shortLabel)));
}

/**
 * Coût par portion « 1,34 € » ; « par personne » est lu par les lecteurs d'écran (planning, fenêtre de choix).
 * @param {{ cost_per_serving_cents: number }} recipe
 * @param {Record<string, string>} attributes ex. { class: 'slot__price' }
 * @returns {HTMLSpanElement}
 */
export const pricePerServing = (recipe, attributes) => el('span', attributes,
    formatEuros(recipe.cost_per_serving_cents),
    el('span', { class: 'visually-hidden' }, ' par personne'));

/**
 * « 1 personne », « 2 personnes » (texte affiché ; la donnée reste `servings`)
 * @param {number} count
 * @returns {string}
 */
export function formatServings(count) {
    return `${count} ${count > 1 ? 'personnes' : 'personne'}`;
}

/**
 * « 1 portion », « 2 portions » (compteur « Pour combien ? » de la fiche, maquette)
 * @param {number} count
 * @returns {string}
 */
export function formatPortions(count) {
    return `${count} ${count > 1 ? 'portions' : 'portion'}`;
}

/** Créneaux d'un jour, valeurs du CHECK de meal_planning (planning et fiche). */
export const SLOTS = ['Midi', 'Soir'];

/**
 * « 15 min · 2 pers. » (forme courte de la maquette pour les cartes du catalogue)
 * @param {{ prep_time: number, servings: number }} recipe
 * @returns {string}
 */
export function recipeSummary(recipe) {
    return `${recipe.prep_time} min · ${recipe.servings} pers.`;
}

/**
 * Cœur des favoris (D20), sur les cartes du catalogue et sur la fiche.
 * Un clic pendant la requête est ignoré : sans réponses dans le désordre, l'état affiché est celui enregistré.
 * @param {{ id: number, name: string, is_favorite: boolean }} recipe
 * @param {HTMLElement} errorBox conteneur qui affiche une erreur (404 si la recette a été supprimée entre-temps)
 * @param {(isFavorite: boolean) => void} [onChange] appelé avec l'état enregistré
 * @returns {HTMLButtonElement}
 */
export function favoriteButton(recipe, errorBox, onChange) {
    // Libellé neutre : c'est aria-pressed qui dit l'état (« Ajouter… », enfoncé, se contredirait).
    const button = el('button', {
        type: 'button',
        class: 'icon-button favorite-button',
        'aria-label': `${recipe.name} en favori`,
    });
    function show(isFavorite) {
        button.setAttribute('aria-pressed', String(isFavorite));
        button.textContent = isFavorite ? '♥' : '♡';
    }

    button.addEventListener('click', async () => {
        if (button.hasAttribute('aria-busy')) {
            return;
        }
        button.setAttribute('aria-busy', 'true');
        const path = `/recipes/${recipe.id}/favorite`;
        const wanted = button.getAttribute('aria-pressed') !== 'true';
        const saved = await tryApi(errorBox, () => (wanted ? put(path) : remove(path)));
        button.removeAttribute('aria-busy');
        if (saved === undefined) {
            return;
        }
        show(saved.is_favorite);
        onChange?.(saved.is_favorite);
    });

    show(recipe.is_favorite);
    return button;
}

/**
 * Ligne du catalogue, reprise par « Les moins chères » de l'Accueil. Toute la carte est cliquable :
 * le lien du nom s'étend sur la ligne (voir .recipe-row dans components.css).
 * @param {Record<string, unknown>} recipe
 * @param {'h2' | 'h3'} headingTag niveau sous le titre de la liste (h2 au catalogue, h3 sous un bloc de l'Accueil)
 * @param {HTMLElement} [action] bouton placé au-dessus du lien étendu (cœur du catalogue, D20)
 * @returns {HTMLLIElement}
 */
export function recipeRow(recipe, headingTag, action) {
    return el('li', { class: 'recipe-row' },
        plate(recipe),
        el('div', { class: 'recipe-row__body' },
            el(headingTag, { class: 'recipe-row__name' },
                el('a', { href: `#/recipes/${recipe.id}` }, recipe.name),
            ),
            el('div', { class: 'recipe-row__meta' },
                el('span', {}, recipeSummary(recipe)),
                dietDots(recipe),
            ),
        ),
        // Coût par personne (maquette : étiquette seule).
        el('span', { class: 'price recipe-row__price' }, formatEuros(recipe.cost_per_serving_cents)),
        action,
    );
}

/**
 * Quantités stockées en g (kg), mL (L) ou nombre de pièces (unité) : décision D5.
 * « 200 g », « 20 mL », « × 4 » (maquette).
 * @param {{ unit: string, quantity: number }} line
 * @returns {string}
 */
export function formatQuantity({ unit, quantity }) {
    return unit === 'kg' || unit === 'L' ? `${quantity} ${quantityUnit(unit)}` : `× ${quantity}`;
}

/**
 * Unité de saisie d'une quantité (D5) : g pour un prix au kg, mL pour un prix au L, sinon pièces.
 * @param {string} unit unité de prix du référentiel
 * @returns {string}
 */
export function quantityUnit(unit) {
    if (unit === 'kg') {
        return 'g';
    }
    if (unit === 'L') {
        return 'mL';
    }
    return 'pièces';
}
