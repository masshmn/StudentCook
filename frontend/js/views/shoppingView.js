// Liste de courses (F4, #15) : calculée par l'API à partir du planning de la période courante.
import { ApiError, get } from '../api.js';
import { clearErrors, el, formatEuros, showErrors } from '../dom.js';
import { formatPeriod } from '../dates.js';
import { groupByAisle } from '../ingredientCatalog.js';
import { formatQuantity } from '../recipe.js';

// Valeurs de l'API (?period=) et libellés du sélecteur (SPEC, D14) ; « Semaine » par défaut.
const PERIODS = [
    { value: 'day', label: 'Aujourd\'hui' },
    { value: 'week', label: 'Semaine' },
    { value: 'month', label: 'Mois' },
];
const DEFAULT_PERIOD = 'week';
const EMPTY_MESSAGE = 'Aucun repas planifié sur cette période. '
    + 'Ajoutez des recettes à votre planning pour générer votre liste de courses.';

/** Une ligne : nom, quantité, coût (balisage de DESIGN_SYSTEM.md ; les cases à cocher arrivent avec #16). */
function itemRow(item) {
    return el('li', { class: 'item' },
        el('div', { class: 'item__main' },
            el('span', { class: 'item__name' }, item.name),
            el('span', { class: 'item__quantity' }, formatQuantity(item)),
        ),
        el('span', { class: 'item__cost' }, formatEuros(item.cost_cents)),
    );
}

/** Une section par rayon, dans l'ordre de l'API (SPEC) ; data-aisle donne la couleur de la pastille. */
function aisleSection(aisle, items) {
    return el('section', { class: 'aisle', 'data-aisle': aisle },
        el('h2', { class: 'aisle__title' }, el('span', { class: 'aisle-dot', 'aria-hidden': 'true' }), aisle),
        el('ul', { class: 'shopping-list' }, ...items.map(itemRow)),
    );
}

/** @param {HTMLElement} container */
export async function render(container) {
    const subtitle = el('p', { class: 'page-header__subtitle' });
    const buttons = PERIODS.map(({ value, label }) => el('button', { type: 'button', 'aria-pressed': 'false' }, label));
    const list = el('div');
    container.append(
        el('div', { class: 'page-header' }, el('div', {}, el('h1', {}, 'Courses'), subtitle)),
        el('div', { class: 'segments shopping-period', role: 'group', 'aria-label': 'Période de la liste de courses' }, ...buttons),
        list,
    );

    // Chaque clic incrémente ce compteur : une réponse lente d'un choix précédent n'écrase pas le dernier.
    let lastRequest = 0;

    async function show(period) {
        const request = ++lastRequest;
        buttons.forEach((button, index) => {
            button.setAttribute('aria-pressed', String(PERIODS[index].value === period));
        });

        const shopping = await get(`/shopping?period=${period}`);
        if (request !== lastRequest) {
            return;
        }

        // « repas » est invariable : « 1 repas », « 9 repas » (D14).
        subtitle.textContent = `${formatPeriod(shopping.period)} · ${shopping.meal_count} repas`;

        if (shopping.items.length === 0) {
            // CL3 : un message et un lien plutôt qu'un tableau vide.
            list.replaceChildren(el('div', { class: 'empty-state' },
                el('p', {}, EMPTY_MESSAGE),
                el('a', { class: 'button', href: '#/planning' }, 'Aller au planning'),
            ));
            return;
        }

        list.replaceChildren(
            ...[...groupByAisle(shopping.items)].map(([aisle, items]) => aisleSection(aisle, items)),
            el('div', { class: 'ticket' },
                el('div', { class: 'ticket__total' }, el('span', {}, 'Total'), el('span', {}, formatEuros(shopping.total_cents))),
            ),
        );
    }

    buttons.forEach((button, index) => {
        button.addEventListener('click', async () => {
            clearErrors(container);
            try {
                await show(PERIODS[index].value);
            } catch (error) {
                // Erreur après un clic : affichée en haut de l'écran (au premier affichage, le routeur s'en charge).
                if (!(error instanceof ApiError)) {
                    throw error;
                }
                showErrors(container, error.errors);
            }
        });
    });

    await show(DEFAULT_PERIOD);
}
