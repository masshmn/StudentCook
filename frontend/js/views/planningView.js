import { ApiError, get, put, remove } from '../api.js';
import { capitalize, formatLongDay, formatPlanningPeriod, toDate } from '../dates.js';
import { clearErrors, el, formatEuros, showErrors } from '../dom.js';
import { plate, pricePerServing } from '../recipe.js';
import { pickRecipe } from '../recipePicker.js';

const SLOTS = ['Midi', 'Soir'];
const PERIOD_TITLE_ID = 'planning-period';
// Valeurs de l'API (?view=) et libellés du sélecteur (SPEC F3) ; la vue par défaut est choisie par le serveur.
const VIEWS = [
    { value: 'day', label: 'Jour' },
    { value: 'week', label: 'Semaine' },
    { value: 'month', label: 'Mois' },
];

const SHORT_WEEKDAY = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', timeZone: 'UTC' });
/** « LUN » (en majuscules par le CSS) */
const shortWeekday = (isoDate) => SHORT_WEEKDAY.format(toDate(isoDate)).replace('.', '');
/** « Lun. » : en-têtes du calendrier du mois (maquette) */
const monthHeader = (isoDate) => capitalize(SHORT_WEEKDAY.format(toDate(isoDate)));

/** En-tête de ligne « LUN 30 » (maquette) ; le nom complet du jour est lu par les lecteurs d'écran. */
function dayHeading(isoDate) {
    return [
        el('abbr', { class: 'planning__weekday', title: formatLongDay(isoDate) }, shortWeekday(isoDate)),
        el('span', { class: 'planning__day-number' }, String(toDate(isoDate).getUTCDate())),
    ];
}

/** « Lundi 30 novembre · Midi » : titre de la fenêtre de choix (SPEC F3) et libellés accessibles */
const slotLabel = (isoDate, slot) => `${formatLongDay(isoDate)} · ${slot}`;

const slotKey = (date, slot) => `${date}-${slot}`;

/**
 * @param {HTMLElement} container
 * @param {{ query: URLSearchParams }} params « ?view=month&date=2027-01-01 » : vue et période gardées dans
 *     l'adresse, retrouvées après un retour arrière ou un rafraîchissement (#14, D16)
 */
export async function render(container, params) {
    const subtitle = el('p', { class: 'page-header__subtitle' });
    const viewButtons = VIEWS.map(({ value, label }) => el('button', {
        type: 'button',
        'aria-pressed': 'false',
        // D16 : la nouvelle vue part de la date choisie par le serveur (aujourd'hui s'il est affiché).
        onClick: () => show(value, shown?.anchor ?? ''),
    }, label));
    // tabindex -1 : reçoit le focus quand un jour du mois ouvre la vue Jour (le bouton cliqué disparaît).
    const periodTitle = el('h2', {
        class: 'period-nav__title',
        id: PERIOD_TITLE_ID,
        'aria-live': 'polite',
        tabindex: '-1',
    });
    const board = el('div', { class: 'planning-scroll' });
    const help = el('p', { class: 'planning__help' });
    // Maquette : grille de l'écran (components.css, .planning-screen). Ordinateur : « Aujourd'hui » et la liste
    // de courses en haut à droite ; mobile : « Aujourd'hui » à côté du titre, la liste en bas, pleine largeur.
    container.append(
        el('div', { class: 'planning-screen' },
            el('div', { class: 'planning-screen__title' }, el('h1', {}, 'Planning'), subtitle),
            // Sans date : le serveur renvoie la période qui contient aujourd'hui.
            el('button', {
                type: 'button',
                class: 'button button--outline planning-screen__today',
                onClick: () => show(shown?.view ?? '', ''),
            }, "Aujourd'hui"),
            // F4 : la liste est calculée à partir du planning ; l'écran Courses l'affiche (#15).
            el('a', {
                class: 'button button--tomato planning-screen__shopping',
                href: '#/shopping',
            }, 'Générer la liste de courses'),
            el('div', { class: 'planning-toolbar' },
                el('div', {
                    class: 'segments planning-views',
                    role: 'group',
                    'aria-label': 'Vue du planning',
                }, ...viewButtons),
                el('div', { class: 'period-nav' },
                    el('button', {
                        type: 'button',
                        class: 'button button--outline button--icon period-nav__previous',
                        'aria-label': 'Période précédente',
                        onClick: () => shown !== null && show(shown.view, shown.previous),
                    }),
                    periodTitle,
                    el('button', {
                        type: 'button',
                        class: 'button button--outline button--icon period-nav__next',
                        'aria-label': 'Période suivante',
                        onClick: () => shown !== null && show(shown.view, shown.next),
                    }),
                ),
            ),
            board,
            help,
        ),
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

    // Période affichée (réponse de l'API), remplacée seulement quand une nouvelle réponse arrive.
    let shown = null;
    // Dernières vue et date demandées, telles qu'envoyées à l'API : relues après chaque action sur un créneau.
    let requested = { view: params.query.get('view') ?? '', date: params.query.get('date') ?? '' };
    // Chaque demande incrémente ce compteur : une réponse lente (◀ ▶ rapides) n'écrase pas la dernière.
    let lastRequest = 0;

    /**
     * Lit une période et la dessine. Vue et date vont telles quelles au serveur, qui les valide et
     * calcule tout (bornes, grille du mois, ◀ ▶) : une adresse modifiée à la main donne un 422 affiché.
     * options.title : focus sur le titre de la période ; options.date, slot, target : focus rendu au créneau
     * touché par une action, dont les boutons ont été recréés (target : son data-focus, présent dans les
     * vues Jour et Semaine). options.push : nouvelle entrée d'historique (jour ouvert depuis le mois).
     */
    async function load(view, date, options = {}) {
        const query = new URLSearchParams();
        if (view !== '') {
            query.set('view', view);
        }
        if (date !== '') {
            query.set('date', date);
        }
        const request = ++lastRequest;
        // Dès la demande : un retrait fini pendant un ▶ relit la nouvelle période, pas l'ancienne.
        const previous = requested;
        requested = { view, date };
        const search = query.toString() === '' ? '' : `?${query}`;
        const planning = await tryApi(() => get(`/planning${search}`));
        if (planning === undefined && request === lastRequest) {
            // Échec : l'écran garde l'ancienne période, les actions suivantes doivent la relire elle.
            requested = previous;
        }
        if (planning === undefined || request !== lastRequest || !container.isConnected) {
            return;
        }

        shown = planning.period;
        // L'adresse suit la période sans recharger l'écran. replaceState pour ◀ ▶ et les vues (pas d'entrée
        // par clic) ; pushState pour un jour ouvert depuis le mois, que le retour arrière ramène au mois (D16).
        // Ce retour déclenche hashchange : le routeur redessine l'écran avec l'adresse du mois.
        if (options.push === true) {
            history.pushState(null, '', `#/planning${search}`);
        } else {
            history.replaceState(null, '', `#/planning${search}`);
        }

        viewButtons.forEach((button, index) => {
            button.setAttribute('aria-pressed', String(VIEWS[index].value === shown.view));
        });
        subtitle.textContent = `${planning.meals.length} repas sur ${shown.slot_count}`;
        periodTitle.textContent = formatPlanningPeriod(shown);
        // Repas rangés par créneau (« 2026-12-01-Midi ») : une seule table pour les trois vues.
        const mealsByKey = new Map(planning.meals.map((meal) => [slotKey(meal.date, meal.slot), meal]));
        board.replaceChildren(BOARDS[shown.view](shown, mealsByKey));
        // Vue Jour : chaque bouton dit ce qu'il fait, l'aide n'apporte rien.
        help.hidden = shown.view === 'day';
        help.replaceChildren(...(shown.view === 'month'
            ? monthLegend()
            : [
                '« + Ajouter » pour choisir une recette, − / + pour le nombre de portions, ',
                // Masquée sur téléphone avec le bouton « Changer » (components.css).
                el('span', { class: 'planning__help-change' }, '« Changer » pour une autre recette, '),
                '× pour vider le créneau.',
            ]));

        if (options.title === true) {
            periodTitle.focus();
        } else if (options.target !== undefined) {
            const slotSelector = `[data-slot-key="${slotKey(options.date, options.slot)}"]`;
            board.querySelector(`${slotSelector} [data-focus="${options.target}"]`)?.focus();
        }
    }

    /** Changement de vue ou de période demandé par l'utilisateur. */
    async function show(view, date, options) {
        clearErrors(container);
        await load(view, date, options);
    }

    /** Écrit puis relit la période, même après une erreur (ex. recette supprimée entre-temps, 422). */
    async function save(request, date, slot, focusTarget) {
        clearErrors(container);
        await tryApi(request);
        await load(requested.view, requested.date, { date, slot, target: focusTarget });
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
            // repetitions : repas déjà planifiés dans la semaine de ce créneau, pour « déjà 2× cette semaine » (D17).
            const loaded = await tryApi(() => Promise.all([get('/recipes'), get(`/planning/counts?date=${date}`)]));
            const recipe = loaded === undefined
                ? null
                : await pickRecipe({ title: slotLabel(date, slot), recipes: loaded[0], repetitions: loaded[1] });
            if (recipe !== null) {
                // Sans servings : les portions de la recette choisie (D7), y compris en remplacement.
                await save(() => put(`/planning/${date}/${slot}`, { recipe_id: recipe.id }), date, slot, 'recipe');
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
                dataset: { focus: 'add' },
                onClick: () => chooseRecipe(date, slot),
            }, '+ Ajouter'),
        );
    }

    /**
     * D7 : seules les quantités de la liste de courses (et le coût du repas) dépendent de ces portions.
     * withUnit : « 2 pers. » (vue Jour, maquette) au lieu de « 2 ».
     */
    function servingsCounter(date, slot, meal, withUnit = false) {
        const label = slotLabel(date, slot);
        const change = (delta, focusTarget) => {
            // Bloqués jusqu'au redessin : deux clics rapides enverraient deux fois la même valeur.
            minus.disabled = true;
            plus.disabled = true;
            save(() => put(`/planning/${date}/${slot}`, { recipe_id: meal.recipe.id, servings: meal.servings + delta }),
                date, slot, focusTarget);
        };

        const minus = el('button', {
            type: 'button',
            class: 'counter__minus',
            'aria-label': `Retirer une portion, ${label}`,
            disabled: meal.servings <= 1,
            dataset: { focus: 'minus' },
            onClick: () => change(-1, 'minus'),
        }, '−');
        const plus = el('button', {
            type: 'button',
            class: 'counter__plus',
            'aria-label': `Ajouter une portion, ${label}`,
            dataset: { focus: 'plus' },
            onClick: () => change(1, 'plus'),
        }, '+');

        return el('div', { class: 'counter', role: 'group', 'aria-label': `Portions, ${label}` },
            minus,
            el('output', { 'aria-live': 'polite' }, withUnit ? `${meal.servings} pers.` : String(meal.servings)),
            plus,
        );
    }

    function filledSlot(date, slot, meal) {
        const label = slotLabel(date, slot);
        return el('div', { class: 'slot', dataset: { slotKey: slotKey(date, slot) } },
            plate(meal.recipe.name),
            el('div', { class: 'slot__body' },
                el('a', {
                    class: 'slot__recipe',
                    href: `#/recipes/${meal.recipe.id}`,
                    title: meal.recipe.name,
                    dataset: { focus: 'recipe' },
                }, meal.recipe.name),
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
                onClick: () => save(() => remove(`/planning/${date}/${slot}`), date, slot, 'add'),
            }, '×'),
        );
    }

    // Vue Jour (maquette) : une carte par créneau, Midi et Soir côte à côte.
    function dayCards(period, mealsByKey) {
        const [date] = period.days;
        return el('div', { class: 'day-slots' },
            SLOTS.map((slot) => {
                const meal = mealsByKey.get(slotKey(date, slot));
                const headingId = `day-slot-${slot}`;
                return el('section', {
                    class: 'day-slot',
                    'aria-labelledby': headingId,
                    dataset: { slotKey: slotKey(date, slot) },
                },
                el('h3', { class: 'day-slot__label', id: headingId }, slot),
                meal === undefined ? emptyDayCard(date, slot) : filledDayCard(date, slot, meal));
            }),
        );
    }

    function emptyDayCard(date, slot) {
        return [
            el('p', { class: 'day-slot__empty' }, 'Rien de prévu'),
            el('button', {
                type: 'button',
                class: 'slot__add day-slot__add',
                'aria-label': `Choisir une recette, ${slotLabel(date, slot)}`,
                dataset: { focus: 'add' },
                onClick: () => chooseRecipe(date, slot),
            }, '+ Choisir une recette'),
        ];
    }

    function filledDayCard(date, slot, meal) {
        const label = slotLabel(date, slot);
        return [
            plate(meal.recipe.name, 'plate--day'),
            el('a', {
                class: 'day-slot__recipe',
                href: `#/recipes/${meal.recipe.id}`,
                dataset: { focus: 'recipe' },
            }, meal.recipe.name),
            el('p', { class: 'day-slot__details' },
                `${meal.recipe.prep_time} min · ${formatEuros(meal.recipe.cost_per_serving_cents)} la portion`),
            el('div', { class: 'day-slot__servings' },
                servingsCounter(date, slot, meal, true),
                // Calculé par le serveur pour les portions du repas (un seul arrondi).
                el('span', { class: 'price day-slot__cost' },
                    el('span', { class: 'visually-hidden' }, 'Coût du repas : '),
                    formatEuros(meal.cost_cents)),
            ),
            el('div', { class: 'day-slot__actions' },
                el('button', {
                    type: 'button',
                    class: 'button button--outline',
                    'aria-label': `Changer la recette, ${label}`,
                    onClick: () => chooseRecipe(date, slot),
                }, 'Changer'),
                el('button', {
                    type: 'button',
                    class: 'button button--outline',
                    'aria-label': `Retirer ${meal.recipe.name} du créneau, ${label}`,
                    onClick: () => save(() => remove(`/planning/${date}/${slot}`), date, slot, 'add'),
                }, 'Retirer du créneau'),
            ),
        ];
    }

    // Vue Semaine (maquette) : un jour par ligne, Midi et Soir en colonnes ; le jour courant est surligné.
    function weekTable(period, mealsByKey) {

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

    /**
     * Vue Mois (D16) : noms des plats seulement ; un jour du mois est un bouton qui ouvre sa vue Jour,
     * où l'on ajoute, change ou retire. Les jours grisés (hors du mois) n'ont ni repas ni bouton.
     */
    function monthCalendar(period, mealsByKey) {
        const isInMonth = (date) => date >= period.start && date <= period.end;

        // Les 7 premières cases de la grille commencent toujours un lundi : leurs noms font les en-têtes.
        const headers = period.grid.slice(0, 7).map((date) => el('div', {
            class: 'calendar__header',
            // Chaque bouton de jour porte déjà le nom complet du jour.
            'aria-hidden': 'true',
        }, monthHeader(date)));

        const days = period.grid.map((date) => {
            const number = el('span', { class: 'calendar__number' }, String(toDate(date).getUTCDate()));
            if (!isInMonth(date)) {
                const outside = { class: 'calendar__day calendar__day--outside-month', 'aria-hidden': 'true' };
                return el('div', outside, number);
            }

            const daySlots = SLOTS.map((slot) => ({ slot, meal: mealsByKey.get(slotKey(date, slot)) }));
            const spoken = daySlots
                .map(({ slot, meal }) => `${slot} : ${meal === undefined ? 'rien de prévu' : meal.recipe.name}`)
                .join(', ');
            return el('div', { class: 'calendar__day', 'aria-current': date === period.today ? 'date' : false },
                el('button', {
                    type: 'button',
                    class: 'calendar__open',
                    'aria-label': `${formatLongDay(date)}. ${spoken}. Ouvrir la journée`,
                    // Le bouton disparaît avec le calendrier : le focus va au titre de la nouvelle période.
                    onClick: () => show('day', date, { title: true, push: true }),
                },
                number,
                daySlots
                    .filter(({ meal }) => meal !== undefined)
                    // La couleur dit le créneau (légende sous le calendrier) ; le nom du créneau est dans
                    // title et dans l'aria-label du bouton. data-slot garde la valeur de la base, comme data-aisle.
                    .map(({ slot, meal }) => el('span', {
                        class: 'calendar__meal',
                        title: `${slot} : ${meal.recipe.name}`,
                        dataset: { slot },
                    }, meal.recipe.name)),
                ),
            );
        });

        return el('div', { class: 'calendar' }, ...headers, ...days);
    }

    // Maquette : « ▬ Midi ▬ Soir  Touche un jour pour l'ouvrir en vue Jour. »
    function monthLegend() {
        return [
            ...SLOTS.map((slot) => el('span', { class: 'calendar-legend__item' },
                el('span', { class: 'calendar-legend__swatch', dataset: { slot }, 'aria-hidden': 'true' }),
                slot)),
            el('span', {}, "Touche un jour pour l'ouvrir en vue Jour."),
        ];
    }

    // Mise en forme de chaque vue (valeurs de period.view renvoyées par le serveur).
    const BOARDS = { day: dayCards, week: weekTable, month: monthCalendar };

    await load(requested.view, requested.date);
}
