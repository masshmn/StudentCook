// F0 : consultation seule du référentiel, aucun bouton créer / modifier / supprimer.
import { get, ApiError } from '../api.js';
import { groupByAisle, formatUnitPrice, thumbnail } from '../ingredientCatalog.js';
import { el, showErrors } from '../dom.js';

// Même point de rupture que le CSS (760 px, voir tokens.css) : cartes repliées sur mobile.
const MOBILE_SCREEN = '(max-width: 760px)';

/** 1 → « 1 ingrédient », 3 → « 3 ingrédients » */
function countIngredients(count) {
    return `${count} ingrédient${count > 1 ? 's' : ''}`;
}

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

    title.after(el('p', { class: 'subtitle' },
        `${countIngredients(ingredients.length)} · référentiel fixe, consultation uniquement`,
    ));

    // Ordinateur : tout est visible d'un coup d'œil. Mobile : les en-têtes tiennent sur un écran.
    // État fixé à l'affichage, pas suivi au redimensionnement (l'utilisateur garde la main).
    const open = !window.matchMedia(MOBILE_SCREEN).matches;
    const grid = el('div', { class: 'aisle-grid' });
    let index = 0;
    for (const [aisle, aisleIngredients] of groupByAisle(ingredients)) {
        index += 1;
        grid.append(createAisleCard(aisle, aisleIngredients, `aisle-title-${index}`, open));
    }
    container.append(grid);
}
