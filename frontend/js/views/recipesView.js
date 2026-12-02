import { get } from '../api.js';
import { clear, el, formatEuros, showPendingNotice } from '../dom.js';
import { DIETS, RECIPE_SEARCH, countLabel, favoriteButton, recipeRow } from '../recipe.js';
import { latestSearch, searchField } from '../searchField.js';

// Bornes des curseurs : couvrent le seed (1,15 € à 4,13 €, 15 à 60 min). La position après `max` vaut « Tous »,
// donc l'écran ne peut pas envoyer de valeur invalide ; la validation reste côté serveur (422, critère 7 de #12).
const BUDGET_RANGE = { min: 100, max: 450, step: 10 };
const PREP_TIME_RANGE = { min: 10, max: 60, step: 5 };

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

/**
 * @param {HTMLElement} container
 * @param {{ query: URLSearchParams }} params « Mes favoris » est gardé dans l'adresse (D20)
 */
export async function render(container, params) {
    const filters = {
        diets: new Set(), max_cost_cents: null, max_prep_time: null, favorites: params.query.get('favorites') === '1',
    };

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
    const favoritesInput = el('input', {
        type: 'checkbox',
        checked: filters.favorites,
        onChange: () => {
            filters.favorites = favoritesInput.checked;
            keepFavoritesInAddress();
            update();
        },
    });
    // Recherche par nom (D17) : même champ et même règle que la fenêtre de choix du planning.
    const search = searchField({ ...RECIPE_SEARCH, onChange: () => update() });
    // Affiché seulement si un filtre est actif (voir update()).
    const resetButton = el('button', {
        type: 'button', class: 'button button--outline button--small', hidden: true, onClick: reset,
    }, 'Réinitialiser les filtres');

    const panel = el('section', { class: 'filter-panel', 'aria-label': 'Filtrer les recettes' },
        search.element,
        el('ul', { class: 'badge-list', 'aria-label': 'Régimes' },
            dietButtons.map((button) => el('li', {}, button))),
        el('label', { class: 'checkbox filter-panel__favorites' }, favoritesInput, 'Mes favoris'),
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
        if (filters.favorites) {
            params.set('favorites', '1');
        }
        return params.toString();
    }

    // replaceState comme le planning (D16) : cocher n'ajoute pas d'entrée à l'historique.
    function keepFavoritesInAddress() {
        history.replaceState(null, '', filters.favorites ? '#/recipes?favorites=1' : '#/recipes');
    }

    function showResults(recipes, filtered) {
        resultCount.textContent = countLabel(recipes.length);
        if (recipes.length > 0) {
            results.replaceChildren(el('ul', { class: 'recipe-list' }, recipes.map((recipe) => {
                const heart = favoriteButton(recipe, panel, (isFavorite) => {
                    if (filters.favorites && !isFavorite) {
                        removeCard(heart);
                    }
                });
                return recipeRow(recipe, 'h2', heart);
            })));
            return;
        }
        results.replaceChildren(el('div', { class: 'empty-state' }, filtered
            ? [
                el('p', {}, 'Aucune recette ne correspond à ces filtres.'),
                el('p', {}, 'Change la recherche, augmente le budget ou le temps, retire un régime ou « Mes favoris », ou clique sur « Réinitialiser ».'),
            ]
            : el('p', {}, 'Aucune recette pour le moment.'),
        ));
    }

    // « Mes favoris » coché : la carte part tout de suite, sans relire le catalogue ; le focus passe au cœur
    // suivant (le bouton cliqué disparaît), ou à la case s'il n'en reste aucun.
    function removeCard(heart) {
        if (!heart.isConnected) {
            return; // liste déjà remplacée par une autre recherche
        }
        const card = heart.closest('li');
        const next = card.nextElementSibling ?? card.previousElementSibling;
        card.remove();
        if (next === null) {
            showResults([], true);
            favoritesInput.focus();
            return;
        }
        resultCount.textContent = countLabel(results.querySelectorAll('.recipe-row').length);
        next.querySelector('.favorite-button').focus();
    }

    // Clics rapprochés (filtres ou frappes) : seule la réponse de la dernière requête est affichée.
    const loadRecipes = latestSearch({
        search,
        errorBox: panel,
        load: async () => {
            const query = filterQuery();
            return { recipes: await get(query === '' ? '/recipes' : `/recipes?${query}`), filtered: query !== '' };
        },
        onResult: ({ recipes, filtered }) => showResults(recipes, filtered),
        // Pas de liste affichée sous des filtres refusés : elle ne leur correspondrait pas.
        onFailure: () => {
            resultCount.textContent = '';
            clear(results);
        },
    });

    function update() {
        // Aussi quand le champ ne contient que des espaces : le bouton permet de le vider.
        resetButton.hidden = filterQuery() === '' && search.input.value === '';
        return loadRecipes();
    }

    function reset() {
        filters.diets.clear();
        filters.max_cost_cents = null;
        filters.max_prep_time = null;
        filters.favorites = false;
        favoritesInput.checked = false;
        keepFavoritesInAddress();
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
