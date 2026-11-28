import { get, ApiError } from '../api.js';
import { el, formatEuros } from '../dom.js';
import { dietBadges, formatQuantity, formatServings, backButton } from '../recipe.js';

/** Une case du bandeau « Temps · Portions · Par portion · Total ». */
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
        // Id inexistant : un seul message (le titre), avec le moyen de revenir.
        if (error instanceof ApiError && error.status === 404) {
            container.append(
                el('h1', {}, 'Recette introuvable'),
                el('a', { class: 'button', href: '#/recipes' }, 'Retour aux recettes'),
            );
            return;
        }
        throw error; // autres erreurs : affichées par le routeur
    }

    const badges = dietBadges(recipe);
    const perServing = formatEuros(recipe.cost_per_serving_cents);

    container.append(
        backButton(),
        el('header', { class: 'recipe-header' },
            el('div', {},
                // Pas de bloc vide (et donc pas d'espace) si la recette n'a aucun régime.
                badges.length > 0 && el('div', { class: 'badge-list' }, badges),
                el('h1', {}, recipe.name),
            ),
            el('p', { class: 'recipe-header__price' }, perServing, el('small', {}, 'la portion')),
        ),
        el('dl', { class: 'key-figures' },
            keyFigure('Temps', `${recipe.prep_time} min`),
            keyFigure('Portions', String(recipe.servings)),
            keyFigure('Par portion', perServing),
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
    );
}
