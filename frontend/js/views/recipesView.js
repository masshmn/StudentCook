import { get } from '../api.js';
import { el, formatEuros } from '../dom.js';
import { dietDots, plate, recipeSummary } from '../recipe.js';

// Toute la carte est cliquable : le lien du nom s'étend sur la ligne (voir .recipe-row dans components.css).
function recipeRow(recipe) {
    return el('li', { class: 'recipe-row' },
        plate(recipe.name),
        el('div', { class: 'recipe-row__body' },
            el('h2', { class: 'recipe-row__name' },
                el('a', { href: `#/recipes/${recipe.id}` }, recipe.name),
            ),
            el('div', { class: 'recipe-row__meta' },
                el('span', {}, recipeSummary(recipe)),
                dietDots(recipe),
            ),
        ),
        // « par personne » est dit une fois dans le sous-titre de la page (maquette : étiquette seule).
        el('span', { class: 'price recipe-row__price' }, formatEuros(recipe.cost_per_serving_cents)),
    );
}

/** @param {HTMLElement} container */
export async function render(container) {
    const recipes = await get('/recipes');
    const count = recipes.length > 1 ? `${recipes.length} recettes` : `${recipes.length} recette`;
    const subtitle = recipes.length === 0 ? count : `${count} · prix par personne`;

    container.append(
        el('div', { class: 'page-header' },
            el('div', {},
                el('h1', {}, 'Recettes'),
                el('p', { class: 'page-header__subtitle' }, subtitle),
            ),
            el('a', { class: 'button', href: '#/recipes/new' }, '+ Nouvelle'),
        ),
    );

    if (recipes.length === 0) {
        container.append(el('div', { class: 'empty-state' }, el('p', {}, 'Aucune recette pour le moment.')));
        return;
    }

    container.append(el('ul', { class: 'recipe-list' }, recipes.map(recipeRow)));
}
