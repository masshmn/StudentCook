import { ApiError, get } from '../api.js';
import { clear, clearErrors, el, formatEuros, showErrors, showPendingNotice } from '../dom.js';
import { DIETS, countLabel, dietDots, plate, recipeSummary } from '../recipe.js';
import { recipeSearchField } from '../recipeSearch.js';

// Bornes des curseurs : couvrent le seed (1,15 € à 4,13 €, 15 à 60 min). La position après `max` vaut « Tous »,
// donc l'écran ne peut pas envoyer de valeur invalide ; la validation reste côté serveur (422, critère 7 de #12).
const BUDGET_RANGE = { min: 100, max: 450, step: 10 };
const PREP_TIME_RANGE = { min: 10, max: 60, step: 5 };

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
        // Coût par personne (maquette : étiquette seule).
        el('span', { class: 'price recipe-row__price' }, formatEuros(recipe.cost_per_serving_cents)),
    );
}

/**
 * Curseur « Budget max  ≤ 1,50 € » : la valeur s'affiche pendant qu'on glisse, la liste se met à jour
 * au lâcher (change), pour ne pas envoyer une requête par pixel. Dernière position = « Tous » (null).
 * @returns {{ element: HTMLElement, reset: () => void }}
 */
function rangeFilter(id, label, { min, max, step }, format, onChange) {
    const anyValue = max + step;
    const input = el('input', { id, type: 'range', min, max: anyValue, step, value: anyValue });
    const output = el('output', { class: 'range-field__value', for: id });

    const currentValue = () => (Number(input.value) === anyValue ? null : Number(input.value));

    function refresh() {
        const value = currentValue();
        output.textContent = value === null ? 'Tous' : `≤ ${format(value)}`;
        input.setAttribute('aria-valuetext', value === null ? 'Tous' : `${format(value)} maximum`);
    }

    input.addEventListener('input', refresh);
    input.addEventListener('change', () => onChange(currentValue()));
    refresh();

    return {
        element: el('div', { class: 'range-field' },
            el('div', { class: 'range-field__header' }, el('label', { for: id }, label), output),
            input,
        ),
        reset() {
            input.value = String(anyValue);
            refresh();
        },
    };
}

/** @param {HTMLElement} container */
export async function render(container) {
    const filters = { diets: new Set(), max_cost_cents: null, max_prep_time: null };

    // Le nombre de résultats n'est affiché qu'une fois, dans l'encadré des filtres.
    const subtitle = el('p', { class: 'page-header__subtitle' }, 'Du moins cher au plus cher · prix par personne');
    const resultCount = el('p', { class: 'filter-panel__count', role: 'status' });
    const results = el('div', {});

    const dietButtons = DIETS.map(({ field, diet, label }) => el('button', {
        type: 'button',
        class: 'badge badge--dot',
        'aria-pressed': 'false',
        dataset: { diet },
        onClick: (event) => {
            if (filters.diets.has(field)) {
                filters.diets.delete(field);
            } else {
                filters.diets.add(field);
            }
            event.currentTarget.setAttribute('aria-pressed', String(filters.diets.has(field)));
            update();
        },
    }, label));

    const budget = rangeFilter('filter-budget', 'Budget max', BUDGET_RANGE, formatEuros, (value) => {
        filters.max_cost_cents = value;
        update();
    });
    const prepTime = rangeFilter('filter-prep-time', 'Temps max', PREP_TIME_RANGE, (minutes) => `${minutes} min`, (value) => {
        filters.max_prep_time = value;
        update();
    });
    // Recherche par nom (D17) : même champ et même règle que la fenêtre de choix du planning.
    const search = recipeSearchField({ id: 'filter-search', onChange: () => update() });
    // Affiché seulement si un filtre est actif (voir update()).
    const resetButton = el('button', {
        type: 'button', class: 'button button--outline button--small', hidden: true, onClick: reset,
    }, 'Réinitialiser les filtres');

    const panel = el('section', { class: 'filter-panel', 'aria-label': 'Filtrer les recettes' },
        search.element,
        el('ul', { class: 'badge-list', 'aria-label': 'Régimes' },
            dietButtons.map((button) => el('li', {}, button))),
        el('div', { class: 'filter-panel__ranges' }, budget.element, prepTime.element),
        el('div', { class: 'filter-panel__footer' }, resultCount, resetButton),
    );

    function filterQuery() {
        const params = new URLSearchParams();
        // Le texte passe par URLSearchParams (encodé) ; vide ou fait d'espaces : pas de paramètre.
        if (search.value() !== '') {
            params.set('q', search.value());
        }
        filters.diets.forEach((field) => params.set(field, '1'));
        if (filters.max_cost_cents !== null) {
            params.set('max_cost_cents', String(filters.max_cost_cents));
        }
        if (filters.max_prep_time !== null) {
            params.set('max_prep_time', String(filters.max_prep_time));
        }
        return params.toString();
    }

    function showResults(recipes, filtered) {
        resultCount.textContent = countLabel(recipes.length);
        if (recipes.length > 0) {
            results.replaceChildren(el('ul', { class: 'recipe-list' }, recipes.map(recipeRow)));
            return;
        }
        results.replaceChildren(el('div', { class: 'empty-state' }, filtered
            ? [
                el('p', {}, 'Aucune recette ne correspond à ces filtres.'),
                el('p', {}, 'Change la recherche, augmente le budget ou le temps, retire un régime ou clique sur « Réinitialiser ».'),
            ]
            : el('p', {}, 'Aucune recette pour le moment.'),
        ));
    }

    // Clics rapprochés : seule la réponse de la dernière requête est affichée (les réponses peuvent arriver dans le désordre).
    let lastRequest = 0;

    async function update() {
        const request = ++lastRequest;
        const query = filterQuery();
        // Aussi quand le champ ne contient que des espaces : le bouton permet de le vider.
        resetButton.hidden = query === '' && search.input.value === '';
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
            resultCount.textContent = '';
            clear(results);
            // L'erreur de la recherche (q) s'affiche sous son champ, les autres dans le bandeau de l'encadré.
            const { q: searchError, ...otherErrors } = error.errors;
            clearErrors(panel);
            if (searchError !== undefined) {
                search.showError(searchError);
            }
            showErrors(panel, otherErrors);
            return;
        }
        if (request !== lastRequest) {
            return;
        }
        clearErrors(panel);
        showResults(recipes, query !== '');
    }

    function reset() {
        filters.diets.clear();
        filters.max_cost_cents = null;
        filters.max_prep_time = null;
        dietButtons.forEach((button) => button.setAttribute('aria-pressed', 'false'));
        search.reset();
        budget.reset();
        prepTime.reset();
        // Le bouton va disparaître : le focus passe au premier filtre (la recherche) au lieu de se perdre.
        search.input.focus();
        update();
    }

    container.append(
        el('div', { class: 'page-header' },
            el('div', {},
                el('h1', {}, 'Recettes'),
                subtitle,
            ),
            el('a', { class: 'button', href: '#/recipes/new' }, '+ Nouvelle'),
        ),
        panel,
        results,
    );
    showPendingNotice(container);

    await update();
}
