import { get } from '../api.js';
import { el, formatEuros } from '../dom.js';
import { dietBadges, recipeSummary } from '../recipe.js';

// Toute la carte est cliquable : le lien du nom s'étend sur la ligne (voir .recipe-row dans components.css).
function recipeRow(recipe) {
    // [...name][0] : premier caractère entier (charAt couperait un emoji en deux) ; '' si le nom est vide.
    const initial = ([...recipe.name][0] ?? '').toUpperCase();

    return el('li', { class: 'recipe-row' },
        el('span', { class: 'plate', 'aria-hidden': 'true' }, initial),
        el('div', { class: 'recipe-row__body' },
            el('h2', { class: 'recipe-row__name' },
                el('a', { href: `#/recipes/${recipe.id}` }, recipe.name),
            ),
            el('div', { class: 'recipe-row__meta' },
                el('span', {}, recipeSummary(recipe)),
                dietBadges(recipe),
            ),
        ),
        el('div', { class: 'recipe-row__price' },
            el('span', { class: 'price' }, formatEuros(recipe.cost_per_serving_cents)),
            el('small', {}, 'par portion'),
        ),
    );
}

/** @param {HTMLElement} container */
export async function render(container) {
    const recipes = await get('/recipes');
    const count = recipes.length > 1 ? `${recipes.length} recettes` : `${recipes.length} recette`;

    container.append(
        el('div', { class: 'page-header' },
            el('div', {},
                el('h1', {}, 'Recettes'),
                el('p', { class: 'page-header__subtitle' }, count),
            ),
            el('a', { class: 'button button--tomato', href: '#/recipes/new' }, '+ Nouvelle recette'),
        ),
    );

    if (recipes.length === 0) {
        container.append(el('div', { class: 'empty-state' }, el('p', {}, 'Aucune recette pour le moment.')));
        return;
    }

    container.append(el('ul', { class: 'recipe-list' }, recipes.map(recipeRow)));
}
