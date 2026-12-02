// Accueil (F5, D10) : aucune donnée propre, il relit le planning (F3), la liste de courses (F4) et le catalogue (F2).
import { get, put, remove } from '../api.js';
import { formatDateRange, formatPeriod, formatShortWeekday, slotLabel } from '../dates.js';
import { clearErrors, el, formatEuros, tryApi } from '../dom.js';
import { plate, pricePerServing, recipeRow } from '../recipe.js';
import { pickRecipe } from '../recipePicker.js';

const SLOTS = ['Midi', 'Soir'];
const CHEAPEST_COUNT = 5;
const FREE_TITLE_ID = 'home-free-title';

const slotKey = (date, slot) => `${date}-${slot}`;

function sectionTitle(id, title, aside) {
    return el('div', { class: 'home-section__title' }, el('h2', { id }, title), aside);
}

/**
 * @param {HTMLElement} container
 */
export async function render(container) {
    const content = el('div');
    container.append(content);

    // Un double clic pendant le chargement des recettes ouvrirait deux fenêtres l'une sur l'autre ;
    // un « Retirer » pendant un choix en cours enverrait deux écritures croisées.
    let isBusy = false;

    /** Relit l'écran, même après une erreur : il montre l'état réel du planning. */
    async function reload(focus) {
        const loaded = await tryApi(container, load);
        if (loaded === true) {
            restoreFocus(focus);
        }
    }

    // focus : { date, slot } pour le créneau rempli d'« Aujourd'hui », { freeIndex } pour les créneaux libres.
    async function chooseRecipe(date, slot, focus) {
        if (isBusy) {
            return;
        }
        isBusy = true;
        try {
            clearErrors(container);
            // undefined (erreur affichée) ou null (fenêtre fermée) : rien à enregistrer.
            const recipe = (await tryApi(container, () => pickRecipe({ date, slot }))) ?? null;
            if (recipe === null) {
                return;
            }
            // Même écriture que le Planning (F3) ; sans servings, les portions de la recette (D7).
            await tryApi(container, () => put(`/planning/${date}/${slot}`, { recipe_id: recipe.id }));
            await reload(focus);
        } finally {
            isBusy = false;
        }
    }

    // D24 : même route que « × » / « Retirer du créneau » du Planning (F3).
    async function removeMeal(date, slot) {
        if (isBusy) {
            return;
        }
        isBusy = true;
        try {
            clearErrors(container);
            await tryApi(container, () => remove(`/planning/${date}/${slot}`));
            // Le créneau redevient vide : le focus va sur son « + Choisir une recette ».
            await reload({ date, slot });
        } finally {
            isBusy = false;
        }
    }

    function restoreFocus(focus) {
        if (focus.freeIndex === undefined) {
            content.querySelector(`[data-slot-key="${slotKey(focus.date, focus.slot)}"] [data-focus]`)?.focus();
            return;
        }
        // Le créneau choisi a disparu de la liste : le suivant prend sa place, sinon le titre du bloc.
        const buttons = content.querySelectorAll('.home-free__add');
        const next = buttons[Math.min(focus.freeIndex, buttons.length - 1)];
        (next ?? content.querySelector(`#${FREE_TITLE_ID}`))?.focus();
    }

    // D24 : changer ou retirer sans passer par le Planning (mêmes libellés que F3, D13).
    // Ligne à part, pleine largeur : à côté de l'assiette et du prix, les deux boutons passeraient l'un sous l'autre.
    function mealActions(date, slot, meal) {
        return el('div', { class: 'home-meal__actions' },
            el('button', {
                type: 'button',
                class: 'button button--outline button--small',
                'aria-label': `Changer la recette, ${slotLabel(date, slot)}`,
                // Après le choix, le focus revient sur le lien de la nouvelle recette.
                onClick: () => chooseRecipe(date, slot, { date, slot }),
            }, 'Changer'),
            el('button', {
                type: 'button',
                class: 'button button--outline button--small',
                'aria-label': `Retirer ${meal.recipe.name}, ${slotLabel(date, slot)}`,
                onClick: () => removeMeal(date, slot),
            }, 'Retirer'));
    }

    function mealCard(date, slot, meal) {
        const headingId = `home-meal-${slot}`;
        const body = meal === undefined
            ? [
                el('p', { class: 'home-meal__details' }, 'Rien de prévu'),
                el('button', {
                    type: 'button',
                    class: 'slot__add home-meal__add',
                    'aria-label': `Choisir une recette, ${slotLabel(date, slot)}`,
                    dataset: { focus: 'add' },
                    onClick: () => chooseRecipe(date, slot, { date, slot }),
                }, '+ Choisir une recette'),
            ]
            : [
                el('a', {
                    class: 'home-meal__recipe',
                    href: `#/recipes/${meal.recipe.id}`,
                    dataset: { focus: 'recipe' },
                }, meal.recipe.name),
                el('p', { class: 'home-meal__details' }, `${meal.recipe.prep_time} min · ${meal.servings} pers.`),
            ];
        return el('section', {
            class: 'home-meal',
            'aria-labelledby': headingId,
            dataset: { slotKey: slotKey(date, slot) },
        },
        meal === undefined ? false : plate(meal.recipe),
        el('div', { class: 'home-meal__body' }, el('h3', { class: 'home-meal__label', id: headingId }, slot), ...body),
        // F5 : coût par portion (la maquette montrait le coût du repas).
        meal === undefined ? false : pricePerServing(meal.recipe, { class: 'price home-meal__price' }),
        meal === undefined ? false : mealActions(date, slot, meal));
    }

    function todayBlock(period, mealsByKey) {
        return el('section', { class: 'home-section', 'aria-labelledby': 'home-today-title' },
            sectionTitle('home-today-title', "Aujourd'hui",
                el('a', { href: '#/planning?view=day' }, 'Voir la journée')),
            el('div', { class: 'home-meals' },
                SLOTS.map((slot) => mealCard(period.today, slot, mealsByKey.get(slotKey(period.today, slot))))),
        );
    }

    function cheapestBlock(recipes) {
        return el('section', { class: 'home-section home-cheapest', 'aria-labelledby': 'home-cheapest-title' },
            sectionTitle('home-cheapest-title', 'Les moins chères',
                el('a', { href: '#/recipes' }, 'Toutes les recettes')),
            recipes.length === 0
                ? el('div', { class: 'empty-state' },
                    el('p', {}, 'Aucune recette dans le catalogue.'),
                    el('a', { class: 'button', href: '#/recipes/new' }, '+ Nouvelle recette'))
                // Déjà triées par coût par portion puis par nom (GET /api/recipes, F2).
                : el('ul', { class: 'recipe-list' },
                    recipes.slice(0, CHEAPEST_COUNT).map((recipe) => recipeRow(recipe, 'h3'))),
        );
    }

    function weekBlock(period, mealCount, shopping) {
        return el('section', { class: 'box home-week', 'aria-labelledby': 'home-week-title' },
            el('div', { class: 'home-week__header' },
                el('h2', { id: 'home-week-title' }, 'Ma semaine'),
                el('span', {}, formatDateRange(period.start, period.end))),
            el('div', { class: 'home-week__meter', 'aria-hidden': 'true' },
                Array.from({ length: period.slot_count }, (_, index) => el('span', {
                    class: index < mealCount ? 'home-week__segment home-week__segment--filled' : 'home-week__segment',
                }))),
            el('dl', { class: 'home-week__figures' },
                el('div', {}, el('dt', {}, 'Repas planifiés'), el('dd', {}, `${mealCount} / ${period.slot_count}`)),
                mealCount > 0 && el('div', { class: 'home-week__total' },
                    el('dt', {}, 'Liste de courses'),
                    // Total calculé par F4 pour la semaine : le même que l'écran Courses (D10).
                    el('dd', {}, formatEuros(shopping.total_cents)))),
            mealCount === 0
                ? el('p', { class: 'home-week__note' }, 'Aucun repas planifié cette semaine : la liste de courses est vide.')
                : el('p', { class: 'home-week__note' },
                    'Quantités ajustées aux portions de chaque repas, arrondies au supérieur ',
                    `(${shopping.items.length} ${shopping.items.length > 1 ? 'articles' : 'article'}).`),
            el('a', { class: 'button button--tomato', href: '#/planning' }, 'Voir le planning'),
            el('a', { class: 'button button--outline', href: '#/shopping' }, 'Ouvrir la liste de courses'),
        );
    }

    function freeBlock(period, mealsByKey) {
        // Jours passés ignorés : « aujourd'hui » vient du serveur (fuseau Europe/Paris), pas du navigateur.
        const freeSlots = period.days
            .filter((date) => date >= period.today)
            .flatMap((date) => SLOTS.map((slot) => ({ date, slot })))
            .filter(({ date, slot }) => !mealsByKey.has(slotKey(date, slot)));
        return el('section', { class: 'box home-free', 'aria-labelledby': FREE_TITLE_ID },
            el('div', { class: 'home-week__header' },
                el('h2', { id: FREE_TITLE_ID, tabindex: '-1' }, 'Créneaux libres'),
                freeSlots.length > 0 && el('span', { class: 'home-free__count' }, `${freeSlots.length} à remplir`)),
            freeSlots.length === 0
                ? el('p', {}, 'Ta semaine est complète.')
                : el('ul', { class: 'home-free__list' },
                    freeSlots.map(({ date, slot }, index) => el('li', {},
                        el('button', {
                            type: 'button',
                            class: 'slot__add home-free__add',
                            'aria-label': `Choisir une recette, ${slotLabel(date, slot)}`,
                            onClick: () => chooseRecipe(date, slot, { freeIndex: index }),
                        }, `+ ${formatShortWeekday(date)} ${slot.toLowerCase()}`)))),
        );
    }

    /** Relit les trois sources et redessine l'écran ; true si l'écran est à jour. */
    async function load() {
        const [planning, shopping, recipes] = await Promise.all([
            get('/planning?view=week'),
            get('/shopping?period=week'),
            get('/recipes'),
        ]);
        if (!container.isConnected) {
            return false;
        }
        const { period, meals } = planning;
        const mealsByKey = new Map(meals.map((meal) => [slotKey(meal.date, meal.slot), meal]));

        content.replaceChildren(
            el('div', { class: 'page-header' },
                el('div', {},
                    el('p', { class: 'home__date' }, formatPeriod({ type: 'day', start: period.today, end: period.today })),
                    el('h1', {}, 'On mange quoi pour ', el('span', { class: 'home__highlight' }, '2 balles'), ' ?')),
                el('a', { class: 'button', href: '#/recipes/new' }, '+ Nouvelle recette')),
            el('div', { class: 'home' },
                el('div', { class: 'home__main' }, todayBlock(period, mealsByKey), cheapestBlock(recipes)),
                el('div', { class: 'home__side' }, weekBlock(period, meals.length, shopping), freeBlock(period, mealsByKey))),
        );
        return true;
    }

    await load();
}
