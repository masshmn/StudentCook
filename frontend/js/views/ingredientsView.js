// F0 : consultation seule du référentiel, aucun bouton créer / modifier / supprimer.
import { get, ApiError } from '../api.js';
import { INGREDIENT_SEARCH, countIngredients, formatUnitPrice, groupByAisle, thumbnail } from '../ingredientCatalog.js';
import { el, showErrors } from '../dom.js';
import { latestSearch, searchField, searchPath } from '../searchField.js';

// Même point de rupture que le CSS (760 px, voir tokens.css) : cartes repliées sur mobile.
const MOBILE_SCREEN = '(max-width: 760px)';

function createRow(ingredient) {
    return el('tr', {},
        el('th', { scope: 'row' }, el('span', { class: 'table__item' }, thumbnail(ingredient), ingredient.name)),
        el('td', { class: 'table__number' }, formatUnitPrice(ingredient)),
    );
}

// <details> natif : repliable au clic et au clavier, sans JS ni ARIA à gérer.
// Le h2 est hors du <summary> : VoiceOver et NVDA y effacent la sémantique de titre (le rayon
// disparaîtrait de la navigation par titres). Le CSS le replace sur la ligne du summary.
function createAisleCard(aisle, ingredients, titleId, open) {
    // data-aisle = valeur exacte de la base : la couleur de la pastille vient du CSS.
    return el('section', { class: 'box aisle-card', dataset: { aisle }, 'aria-labelledby': titleId },
        el('h2', { class: 'aisle-card__title', id: titleId },
            el('span', { class: 'aisle-dot', 'aria-hidden': 'true' }),
            aisle,
        ),
        el('details', { open },
            el('summary', { class: 'aisle-card__header' },
                el('span', { class: 'aisle-card__count' },
                    countIngredients(ingredients.length),
                    // Seul texte du bouton de repli lu hors contexte : il nomme le rayon.
                    el('span', { class: 'visually-hidden' }, ` du rayon ${aisle}`),
                ),
            ),
            el('table', { class: 'table', 'aria-labelledby': titleId },
                el('thead', {},
                    el('tr', {},
                        el('th', { scope: 'col' }, 'Nom'),
                        el('th', { scope: 'col', class: 'table__number' }, 'Prix'),
                    ),
                ),
                el('tbody', {}, ingredients.map(createRow)),
            ),
        ),
    );
}

/** @param {HTMLElement} container */
export async function render(container) {
    const title = el('h1', {}, 'Ingrédients');
    container.append(title);

    let ingredients;
    try {
        ingredients = await get('/ingredients');
    } catch (error) {
        if (!(error instanceof ApiError)) {
            throw error;
        }
        showErrors(container, error.errors);
        return;
    }

    if (!Array.isArray(ingredients) || ingredients.length === 0) {
        container.append(el('div', { class: 'empty-state' },
            el('p', {}, 'Aucun ingrédient dans le référentiel.'),
        ));
        return;
    }

    const total = ingredients.length;
    const subtitle = el('p', { class: 'subtitle', role: 'status' });
    const results = el('div', {});
    const search = searchField({ ...INGREDIENT_SEARCH, onChange: () => update() });
    // Ordinateur : tout est visible d'un coup d'œil. Mobile : les en-têtes tiennent sur un écran.
    // État fixé à l'affichage, pas suivi au redimensionnement (l'utilisateur garde la main).
    const isDesktop = !window.matchMedia(MOBILE_SCREEN).matches;

    function clearSearch() {
        search.reset();
        update();
        search.input.focus();
    }

    function showCount(text, count) {
        const label = text === '' ? countIngredients(total) : `${countIngredients(count)} sur ${total}`;
        subtitle.textContent = `${label} · référentiel fixe, consultation uniquement`;
    }

    function show(shownIngredients, text) {
        showCount(text, shownIngredients.length);

        if (shownIngredients.length === 0) {
            results.replaceChildren(el('div', { class: 'empty-state' },
                el('p', {}, 'Aucun ingrédient ne correspond.'),
                el('button', { type: 'button', class: 'button button--outline', onClick: clearSearch },
                    'Vider la recherche'),
            ));
            return;
        }

        // Pendant une recherche, cartes ouvertes : sur mobile, les résultats seraient cachés sinon.
        const open = isDesktop || text !== '';
        const grid = el('div', { class: 'aisle-grid' });
        let index = 0;
        for (const [aisle, aisleIngredients] of groupByAisle(shownIngredients)) {
            index += 1;
            grid.append(createAisleCard(aisle, aisleIngredients, `aisle-title-${index}`, open));
        }
        results.replaceChildren(grid);
    }

    const update = latestSearch({
        search,
        errorBox: results,
        load: (text) => get(searchPath('/ingredients', text)),
        onResult: show,
        // Pas de liste sous une recherche refusée : elle ne lui correspondrait pas.
        onFailure: (text) => {
            results.replaceChildren();
            showCount(text, 0);
        },
    });

    title.after(subtitle);
    container.append(el('div', { class: 'ingredient-search' }, search.element), results);
    show(ingredients, '');
}
