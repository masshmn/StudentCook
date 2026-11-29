import { ApiError, get, put, remove } from '../api.js';
import { clearErrors, el, showErrors } from '../dom.js';
import { plate, pricePerServing } from '../recipe.js';
import { pickRecipe } from '../recipePicker.js';

const SLOTS = ['Midi', 'Soir'];
const PERIOD_TITLE_ID = 'planning-period';

// Dates « AAAA-MM-JJ » lues à minuit UTC et formatées en UTC : le fuseau du navigateur ne décale jamais le jour.
const toDate = (isoDate) => new Date(`${isoDate}T00:00:00Z`);
const SHORT_WEEKDAY = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', timeZone: 'UTC' });
const LONG_DAY = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const DAY_MONTH = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', timeZone: 'UTC' });

/** « Lundi 30 novembre » */
const longDay = (isoDate) => {
    const text = LONG_DAY.format(toDate(isoDate));
    return text.charAt(0).toUpperCase() + text.slice(1);
};

/** En-tête de ligne « LUN 30 » (maquette) ; le nom complet du jour est lu par les lecteurs d'écran. */
function dayHeading(isoDate) {
    const day = toDate(isoDate);
    return [
        el('abbr', { class: 'planning__weekday', title: longDay(isoDate) }, SHORT_WEEKDAY.format(day).replace('.', '')),
        el('span', { class: 'planning__day-number' }, String(day.getUTCDate())),
    ];
}

/** « Lundi 30 novembre · Midi » : titre de la fenêtre de choix (SPEC F3) et libellés accessibles */
const slotLabel = (isoDate, slot) => `${longDay(isoDate)} · ${slot}`;

/** « Semaine du 23 au 29 novembre », « Semaine du 30 novembre au 6 décembre » */
function weekLabel(start, end) {
    const startDate = toDate(start);
    const endDate = toDate(end);
    const from = startDate.getUTCMonth() === endDate.getUTCMonth()
        ? String(startDate.getUTCDate())
        : DAY_MONTH.format(startDate);
    return `Semaine du ${from} au ${DAY_MONTH.format(endDate)}`;
}

const slotKey = (date, slot) => `${date}-${slot}`;

/** @param {HTMLElement} container */
export async function render(container) {
    const subtitle = el('p', { class: 'page-header__subtitle' });
    const periodTitle = el('h2', { class: 'period-nav__title', id: PERIOD_TITLE_ID });
    const board = el('div', { class: 'planning-scroll' });
    container.append(
        el('div', { class: 'page-header' },
            el('div', {}, el('h1', {}, 'Planning'), subtitle),
            // F4 : la liste est calculée à partir du planning ; l'écran Courses l'affiche (#15).
            el('a', { class: 'button button--tomato', href: '#/shopping' }, 'Générer la liste de courses'),
        ),
        el('div', { class: 'period-nav' }, periodTitle),
        board,
        el('p', { class: 'planning__help' },
            '« + Ajouter » pour choisir une recette, − / + pour le nombre de portions, '
            + '« Changer » pour une autre recette, × pour vider le créneau.'),
    );

    /**
     * Appel d'API dont l'erreur (serveur injoignable, 422…) s'affiche en haut de l'écran au lieu de
     * remonter : un clic ne doit jamais laisser l'écran à moitié à jour.
     * @returns {Promise<unknown>} la réponse, ou undefined après une erreur affichée
     */
    async function tryApi(call) {
        try {
            return await call();
        } catch (error) {
            if (!(error instanceof ApiError)) {
                throw error;
            }
            showErrors(container, error.errors);
            return undefined;
        }
    }

    // Après chaque action, la semaine est relue depuis l'API (seule source de vérité) puis redessinée ;
    // le focus est rendu au créneau touché (focusSelector), dont les boutons ont été recréés.
    async function refresh(date, slot, focusSelector) {
        const week = await tryApi(() => get('/planning?view=week'));
        if (week === undefined || !container.isConnected) {
            return;
        }
        subtitle.textContent = `${week.meals.length} repas sur ${week.period.days.length * SLOTS.length}`;
        periodTitle.textContent = weekLabel(week.period.start, week.period.end);
        board.replaceChildren(weekTable(week.period, week.meals));
        if (focusSelector !== undefined) {
            board.querySelector(`[data-slot-key="${slotKey(date, slot)}"] ${focusSelector}`)?.focus();
        }
    }

    /** Écrit puis relit la semaine, même après une erreur (ex. recette supprimée entre-temps, 422). */
    async function save(request, date, slot, focusSelector) {
        clearErrors(container);
        await tryApi(request);
        await refresh(date, slot, focusSelector);
    }

    // Un double clic pendant le chargement des recettes ouvrirait deux fenêtres l'une sur l'autre.
    let isPicking = false;

    async function chooseRecipe(date, slot) {
        if (isPicking) {
            return;
        }
        isPicking = true;
        try {
            clearErrors(container);
            // Relues à chaque ouverture : une recette créée ou supprimée dans un autre onglet est à jour.
            const recipes = await tryApi(() => get('/recipes'));
            const recipe = recipes === undefined ? null : await pickRecipe({ title: slotLabel(date, slot), recipes });
            if (recipe !== null) {
                // Sans servings : les portions de la recette choisie (D7), y compris en remplacement.
                await save(() => put(`/planning/${date}/${slot}`, { recipe_id: recipe.id }), date, slot, '.slot__recipe');
            }
        } finally {
            isPicking = false;
        }
    }

    function emptySlot(date, slot) {
        return el('div', { class: 'slot', dataset: { slotKey: slotKey(date, slot) } },
            el('button', {
                type: 'button',
                class: 'slot__add',
                'aria-label': `Ajouter une recette, ${slotLabel(date, slot)}`,
                onClick: () => chooseRecipe(date, slot),
            }, '+ Ajouter'),
        );
    }

    // D7 : seules les quantités de la liste de courses dépendent de ces portions.
    function servingsCounter(date, slot, meal) {
        const label = slotLabel(date, slot);
        const change = (delta, focusSelector) => {
            // Bloqués jusqu'au redessin : deux clics rapides enverraient deux fois la même valeur.
            minus.disabled = true;
            plus.disabled = true;
            save(() => put(`/planning/${date}/${slot}`, { recipe_id: meal.recipe.id, servings: meal.servings + delta }),
                date, slot, focusSelector);
        };

        const minus = el('button', {
            type: 'button',
            class: 'counter__minus',
            'aria-label': `Retirer une portion, ${label}`,
            disabled: meal.servings <= 1,
            onClick: () => change(-1, '.counter__minus'),
        }, '−');
        const plus = el('button', {
            type: 'button',
            class: 'counter__plus',
            'aria-label': `Ajouter une portion, ${label}`,
            onClick: () => change(1, '.counter__plus'),
        }, '+');

        return el('div', { class: 'counter', role: 'group', 'aria-label': `Portions, ${label}` },
            minus,
            el('output', { 'aria-live': 'polite' }, String(meal.servings)),
            plus,
        );
    }

    function filledSlot(date, slot, meal) {
        const label = slotLabel(date, slot);
        return el('div', { class: 'slot', dataset: { slotKey: slotKey(date, slot) } },
            plate(meal.recipe.name),
            el('div', { class: 'slot__body' },
                el('a', { class: 'slot__recipe', href: `#/recipes/${meal.recipe.id}`, title: meal.recipe.name }, meal.recipe.name),
                pricePerServing(meal.recipe, { class: 'slot__price' }),
            ),
            el('button', {
                type: 'button',
                class: 'slot__change',
                'aria-label': `Changer la recette, ${label}`,
                onClick: () => chooseRecipe(date, slot),
            }, 'Changer'),
            servingsCounter(date, slot, meal),
            el('button', {
                type: 'button',
                class: 'icon-button',
                'aria-label': `Retirer ${meal.recipe.name}, ${label}`,
                // Le créneau redevient vide : le focus va sur son « + Ajouter ».
                onClick: () => save(() => remove(`/planning/${date}/${slot}`), date, slot, '.slot__add'),
            }, '×'),
        );
    }

    // Maquette : un jour par ligne, Midi et Soir en colonnes ; la ligne du jour courant est surlignée.
    function weekTable(period, meals) {
        const mealsByKey = new Map(meals.map((meal) => [slotKey(meal.date, meal.slot), meal]));

        // Le titre visible de la période nomme le tableau (pas de <caption> qui le répéterait).
        return el('table', { class: 'planning', 'aria-labelledby': PERIOD_TITLE_ID },
            el('thead', {},
                el('tr', {},
                    el('th', { scope: 'col' }, el('span', { class: 'visually-hidden' }, 'Jour')),
                    SLOTS.map((slot) => el('th', { scope: 'col' }, slot)),
                ),
            ),
            el('tbody', {},
                period.days.map((date) => el('tr', { class: date === period.today ? 'planning__today' : false },
                    el('th', { scope: 'row', 'aria-current': date === period.today ? 'date' : false }, dayHeading(date)),
                    SLOTS.map((slot) => {
                        const meal = mealsByKey.get(slotKey(date, slot));
                        return el('td', {}, meal === undefined ? emptySlot(date, slot) : filledSlot(date, slot, meal));
                    }),
                )),
            ),
        );
    }

    await refresh();
}
