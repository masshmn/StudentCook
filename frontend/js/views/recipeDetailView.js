import { get, ApiError } from '../api.js';
import { el, formatEuros } from '../dom.js';
import { dietDots, formatQuantity, formatServings, backButton, plate, recipeNotFound } from '../recipe.js';

/** Une case du bandeau « Temps · Personnes · Total » (le prix par personne est déjà en grand au-dessus). */
const keyFigure = (label, value) => el('div', {}, el('dt', {}, label), el('dd', {}, value));

function ingredientRow(ingredient) {
    return el('li', { class: 'ingredient-row' },
        el('div', {},
            el('span', { class: 'ingredient-row__name' }, ingredient.name),
            el('span', { class: 'ingredient-row__aisle' }, ingredient.aisle),
        ),
        el('span', { class: 'ingredient-row__quantity' }, formatQuantity(ingredient)),
        el('span', { class: 'ingredient-row__cost' }, formatEuros(ingredient.cost_cents)),
    );
}

/**
 * @param {HTMLElement} container
 * @param {{ id: number }} params id de la recette, déjà validé par le routeur
 */
export async function render(container, params) {
    let recipe;
    try {
        recipe = await get(`/recipes/${params.id}`);
    } catch (error) {
        if (error instanceof ApiError && error.status === 404) {
            container.append(...recipeNotFound());
            return;
        }
        throw error; // autres erreurs : affichées par le routeur
    }

    const perServing = formatEuros(recipe.cost_per_serving_cents);
    // Une seule colonne. Le panneau d'actions de la maquette reviendra avec « Supprimer » (#11)
    // et « Ajouter au planning » (#13) : seul, il ne ferait que répéter « Modifier ».
    const content = [
        // Bandeau beurre avec l'assiette (D8 assoupli) ; retour à gauche, « Modifier » à droite.
        el('div', { class: 'recipe-hero' },
            el('div', { class: 'recipe-toolbar' },
                backButton(),
                el('a', { class: 'button button--outline', href: `#/recipes/${recipe.id}/edit` }, 'Modifier'),
            ),
            plate(recipe.name, 'plate--large'),
        ),
        el('header', { class: 'recipe-header' },
            el('div', {},
                dietDots(recipe),
                el('h1', {}, recipe.name),
            ),
            el('p', { class: 'recipe-header__price' }, perServing, el('small', {}, 'par personne')),
        ),
        el('dl', { class: 'key-figures' },
            keyFigure('Temps', `${recipe.prep_time} min`),
            keyFigure('Personnes', String(recipe.servings)),
            keyFigure('Total', formatEuros(recipe.total_cost_cents)),
        ),
        el('section', { class: 'recipe-section' },
            el('div', { class: 'recipe-section__title' },
                el('h2', {}, 'Ingrédients'),
                el('span', {}, `pour ${formatServings(recipe.servings)}`),
            ),
            el('ul', { class: 'ingredient-rows' }, recipe.ingredients.map(ingredientRow)),
        ),
        el('section', { class: 'recipe-section' },
            el('div', { class: 'recipe-section__title' }, el('h2', {}, 'Étapes')),
            el('ol', { class: 'steps' }, recipe.steps.map((step) => el('li', {}, step.description))),
        ),
    ];

    container.append(...content);
}
