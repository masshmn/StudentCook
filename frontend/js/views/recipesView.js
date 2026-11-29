import { ApiError, get } from '../api.js';
import { clear, clearErrors, el, formatEuros, showFieldErrors } from '../dom.js';
import { DIETS, dietBadges, recipeSummary } from '../recipe.js';

// Le budget est saisi en euros mais envoyé en centimes : l'erreur de l'API (max_cost_cents)
// est rattachée au champ en euros (max_cost).
const FIELD_BY_PARAM = { max_cost_cents: 'max_cost' };
const EURO_AMOUNT = /^(\d+)(?:[.,](\d{1,2}))?$/;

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

function countLabel(count) {
    return count > 1 ? `${count} recettes` : `${count} recette`;
}

/**
 * « 2,50 » ou « 2.5 » → « 250 » (centimes, calcul entier : pas d'erreur d'arrondi des flottants).
 * Une saisie non convertible (« abc », « -2 », « 2,505 ») est envoyée telle quelle :
 * l'API répond 422 avec le message du champ, la règle de validation reste côté serveur.
 */
function budgetParam(text) {
    const match = EURO_AMOUNT.exec(text);
    if (match === null) {
        return text;
    }
    return String(Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0')));
}

// type="text" et non "number" : un champ number renvoie '' pour « abc », le filtre serait ignoré sans message.
function textFilter(name, label, placeholder, inputMode) {
    const id = `filter-${name}`;
    return el('div', { class: 'filter-bar__group' },
        el('label', { class: 'filter-bar__title', for: id }, label),
        el('input', { id, name, type: 'text', inputmode: inputMode, placeholder, autocomplete: 'off' }),
    );
}

/** @param {HTMLElement} container */
export async function render(container) {
    const subtitle = el('p', { class: 'page-header__subtitle', role: 'status' });
    const results = el('div', {});

    const dietButtons = DIETS.map(({ field, diet, label }) => el('button', {
        type: 'button',
        class: 'badge',
        'aria-pressed': 'false',
        dataset: { diet, field },
        onClick: (event) => {
            const button = event.currentTarget;
            button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true'));
            update();
        },
    }, label));

    // name="diets" : le fieldset reçoit l'erreur « diets » de l'API, comme dans le formulaire de recette.
    const form = el('form', { class: 'filter-bar filter-bar--fields', role: 'search', 'aria-label': 'Filtrer les recettes', novalidate: true },
        el('fieldset', { class: 'filter-bar__group', name: 'diets' },
            el('legend', { class: 'filter-bar__title' }, 'Régimes'),
            el('ul', { class: 'badge-list' }, dietButtons.map((button) => el('li', {}, button))),
        ),
        textFilter('max_cost', 'Budget max / portion (€)', 'ex. 2,50', 'decimal'),
        textFilter('max_prep_time', 'Temps max (min)', 'ex. 20', 'numeric'),
        // Titre vide (masqué aux lecteurs d'écran) : les boutons s'alignent sur les champs, quelle que soit la police.
        el('div', { class: 'filter-bar__group' },
            el('span', { class: 'filter-bar__title', 'aria-hidden': 'true' }, ' '),
            el('div', { class: 'filter-bar__actions' },
                el('button', { type: 'submit', class: 'button button--outline button--small' }, 'Filtrer'),
                el('button', { type: 'button', class: 'button button--outline button--small', onClick: reset }, 'Réinitialiser'),
            ),
        ),
    );
    // Cases : à chaque clic ; champs : à la sortie du champ (change) ou avec Entrée (submit).
    form.addEventListener('change', update);
    form.addEventListener('submit', (event) => {
        event.preventDefault();
        update();
    });

    function filterQuery() {
        const params = new URLSearchParams();
        for (const button of dietButtons) {
            if (button.getAttribute('aria-pressed') === 'true') {
                params.set(button.dataset.field, '1');
            }
        }
        const budget = form.elements.namedItem('max_cost').value.trim();
        if (budget !== '') {
            params.set('max_cost_cents', budgetParam(budget));
        }
        const prepTime = form.elements.namedItem('max_prep_time').value.trim();
        if (prepTime !== '') {
            params.set('max_prep_time', prepTime);
        }
        return params.toString();
    }

    function showResults(recipes, filtered) {
        subtitle.textContent = countLabel(recipes.length);
        if (recipes.length > 0) {
            results.replaceChildren(el('ul', { class: 'recipe-list' }, recipes.map(recipeRow)));
            return;
        }
        results.replaceChildren(el('div', { class: 'empty-state' }, filtered
            ? [
                el('p', {}, 'Aucune recette ne correspond à ces filtres.'),
                el('p', {}, 'Augmente le budget ou le temps, retire un régime ou clique sur « Réinitialiser ».'),
            ]
            : el('p', {}, 'Aucune recette pour le moment.'),
        ));
    }

    // Clics rapprochés : seule la réponse de la dernière requête est affichée (les réponses peuvent arriver dans le désordre).
    let lastRequest = 0;

    async function update() {
        const request = ++lastRequest;
        const query = filterQuery();
        let recipes;
        try {
            recipes = await get(query === '' ? '/recipes' : `/recipes?${query}`);
        } catch (error) {
            if (!(error instanceof ApiError)) {
                throw error;
            }
            if (request !== lastRequest) {
                return;
            }
            // Pas de liste affichée sous des filtres refusés : elle ne leur correspondrait pas.
            subtitle.textContent = '';
            clear(results);
            const errors = Object.fromEntries(
                Object.entries(error.errors).map(([param, message]) => [FIELD_BY_PARAM[param] ?? param, message]),
            );
            showFieldErrors(form, errors);
            return;
        }
        if (request !== lastRequest) {
            return;
        }
        clearErrors(form);
        showResults(recipes, query !== '');
    }

    function reset() {
        form.reset();
        dietButtons.forEach((button) => button.setAttribute('aria-pressed', 'false'));
        update();
    }

    container.append(
        el('div', { class: 'page-header' },
            el('div', {},
                el('h1', {}, 'Recettes'),
                subtitle,
            ),
            el('a', { class: 'button button--tomato', href: '#/recipes/new' }, '+ Nouvelle recette'),
        ),
        form,
        results,
    );

    await update();
}
