// Liste de courses (F4, #15, #16) : calculée par l'API à partir du planning de la période courante ;
// seules les cases à cocher sont enregistrées, par période.
import { ApiError, get, put, remove } from '../api.js';
import { clearErrors, el, formatEuros, showErrors, showNotice } from '../dom.js';
import { groupByAisle, thumbnail } from '../ingredientCatalog.js';
import { formatQuantity } from '../recipe.js';
import { periodLabel, shoppingText } from '../shoppingText.js';

// Valeurs de l'API (?period=) et libellés du sélecteur (SPEC, D14) ; « Semaine » par défaut.
const PERIODS = [
    { value: 'day', label: 'Aujourd\'hui' },
    { value: 'week', label: 'Semaine' },
    { value: 'month', label: 'Mois' },
];
const DEFAULT_PERIOD = 'week';
const EMPTY_MESSAGE = 'Aucun repas planifié sur cette période. '
    + 'Ajoutez des recettes à votre planning pour générer votre liste de courses.';

/** Une ligne : case, miniature, nom, quantité, coût (balisage de DESIGN_SYSTEM.md). */
function itemRow(item, onToggle) {
    const checkbox = el('input', { type: 'checkbox', checked: item.checked });
    checkbox.addEventListener('change', () => onToggle(item, checkbox));
    return el('li', { class: 'item' },
        el('label', {},
            checkbox,
            thumbnail(item),
            el('span', { class: 'item__name' }, item.name),
            el('span', { class: 'item__quantity' }, formatQuantity(item)),
        ),
        el('span', { class: 'item__cost' }, formatEuros(item.cost_cents)),
    );
}

/**
 * Une section par rayon, dans l'ordre de l'API (SPEC) ; data-aisle donne la couleur de la pastille.
 * Sous-total calculé par l'API : somme des prix affichés des lignes (D15).
 */
function aisleSection(aisle, items, totalCents, onToggle) {
    return el('section', { class: 'aisle', 'data-aisle': aisle },
        el('h2', { class: 'aisle__title' },
            el('span', { class: 'aisle-dot', 'aria-hidden': 'true' }),
            aisle,
            el('span', { class: 'aisle__total' }, formatEuros(totalCents)),
        ),
        el('ul', { class: 'shopping-list' }, ...items.map((item) => itemRow(item, onToggle))),
    );
}

/** « 3 / 12 » : ingrédients cochés sur le total (D10). */
function basketCount(items) {
    return `${items.filter((item) => item.checked).length} / ${items.length}`;
}

/** @param {HTMLElement} container */
export async function render(container) {
    const subtitle = el('p', { class: 'page-header__subtitle' });
    const buttons = PERIODS.map(({ value, label }) => el('button', { type: 'button', 'aria-pressed': 'false' }, label));
    const list = el('div');
    // Copier / imprimer (D19) : actifs seulement sur une liste non vide, à jour (voir updateActions).
    const copyButton = el('button', {
        type: 'button', class: 'button button--outline', disabled: true, onClick: () => copy(),
    }, 'Copier la liste');
    const printButton = el('button', {
        type: 'button', class: 'button button--outline', disabled: true, onClick: () => window.print(),
    }, 'Imprimer');
    // Repli quand le presse-papiers est refusé : le texte à copier à la main.
    const copyFallback = el('div');
    container.append(
        el('div', { class: 'page-header' },
            el('div', {}, el('h1', {}, 'Courses'), subtitle),
            el('div', { class: 'page-header__actions' }, copyButton, printButton),
        ),
        el('div', { class: 'segments shopping-period', role: 'group', 'aria-label': 'Période de la liste de courses' }, ...buttons),
        copyFallback,
        list,
    );

    // Chaque clic incrémente ce compteur : une réponse lente d'un choix précédent n'écrase pas le dernier.
    let lastRequest = 0;
    // Même principe pour les compteurs du ticket : seule la réponse la plus récente est affichée.
    let lastSummaryRequest = 0;
    // Période de la liste affichée, changée seulement quand sa réponse arrive : si le passage à une
    // autre période échoue ou tarde, les cases et les compteurs restent ceux de la liste visible.
    let displayedPeriod = null;
    // Dernière réponse de l'API pour la liste affichée, relue après chaque case : seule source du texte copié (D19).
    // Changée uniquement par setDisplayedShopping().
    let displayedShopping = null;
    // Pendant un changement de période ou l'enregistrement d'une case, displayedShopping ne correspond plus
    // à l'écran : copier ou imprimer donnerait une autre liste (D19).
    let isLoading = false;
    let pendingChecks = 0;
    // Compteurs du ticket, mis à jour après chaque case sans reconstruire la liste (le focus reste sur la case).
    const basket = el('span');
    const remaining = el('span');

    function updateSummary(shopping) {
        basket.textContent = basketCount(shopping.items);
        // Reste à payer calculé par le serveur, avec la même règle que le total (D15).
        remaining.textContent = formatEuros(shopping.remaining_cents);
    }

    async function refreshSummary(period) {
        const request = ++lastSummaryRequest;
        const shopping = await get(`/shopping?period=${period}`);
        if (request === lastSummaryRequest && period === displayedPeriod) {
            setDisplayedShopping(shopping);
            updateSummary(shopping);
        }
    }

    function updateActions() {
        const unavailable = displayedShopping === null || displayedShopping.items.length === 0
            || isLoading || pendingChecks > 0;
        copyButton.disabled = unavailable;
        printButton.disabled = unavailable;
    }

    /** Seul point de mise à jour de la liste copiée : le texte de repli, s'il est affiché, serait périmé. */
    function setDisplayedShopping(shopping) {
        displayedShopping = shopping;
        copyFallback.replaceChildren();
        updateActions();
    }

    // localhost est un contexte sécurisé : navigator.clipboard y existe, mais la permission peut être refusée.
    async function copy() {
        clearErrors(container);
        const text = shoppingText(displayedShopping);
        try {
            await navigator.clipboard.writeText(text);
        } catch {
            showCopyFallback(text);
            return;
        }
        copyFallback.replaceChildren();
        showNotice(container, 'success', 'Liste copiée.');
    }

    function showCopyFallback(text) {
        // value (propriété) : le texte n'est jamais interprété comme du HTML.
        const field = el('textarea', {
            id: 'shopping-text', class: 'copy-fallback__text', readonly: true, rows: text.split('\n').length,
        });
        field.value = text;
        copyFallback.replaceChildren(el('div', { class: 'field copy-fallback' },
            el('label', { for: 'shopping-text' },
                'Copie impossible : sélectionnez le texte ci-dessous et copiez-le (Ctrl+C ou ⌘+C).'),
            field,
        ));
        field.focus();
        field.select();
    }

    function showApiError(error) {
        if (!(error instanceof ApiError)) {
            throw error;
        }
        showErrors(container, error.errors);
    }

    // period : celle de la liste où se trouve la case, capturée à son affichage.
    async function toggle(period, item, checkbox) {
        clearErrors(container);
        // État voulu, lu avant la requête : un 2e clic pendant l'attente ne fausse pas le retour en arrière.
        const wanted = checkbox.checked;
        const path = `/shopping/checks/${item.ingredient_id}?period=${period}`;
        pendingChecks += 1;
        updateActions();
        try {
            try {
                await (wanted ? put(path) : remove(path));
            } catch (error) {
                // Échec de l'enregistrement seulement : la case reprend son état d'avant le clic.
                checkbox.checked = !wanted;
                showApiError(error);
                return;
            }
            // Case enregistrée : le texte copié la suit même si la relecture ci-dessous échoue.
            if (period === displayedPeriod) {
                setDisplayedShopping({
                    ...displayedShopping,
                    items: displayedShopping.items.map((line) => (
                        line.ingredient_id === item.ingredient_id ? { ...line, checked: wanted } : line)),
                });
            }
            try {
                await refreshSummary(period);
            } catch (error) {
                // La case est enregistrée : on la laisse, seuls les compteurs n'ont pas pu être relus.
                showApiError(error);
            }
        } finally {
            pendingChecks -= 1;
            updateActions();
        }
    }

    async function reset(period) {
        clearErrors(container);
        try {
            await remove(`/shopping/checks?period=${period}`);
            await show(period);
        } catch (error) {
            showApiError(error);
        }
    }

    async function show(period) {
        const request = ++lastRequest;
        isLoading = true;
        updateActions();
        let shopping;
        try {
            shopping = await get(`/shopping?period=${period}`);
        } finally {
            // Échec : la liste visible reste celle d'avant, ses boutons redeviennent utilisables.
            if (request === lastRequest) {
                isLoading = false;
                updateActions();
            }
        }
        if (request !== lastRequest) {
            return;
        }

        displayedPeriod = period;
        setDisplayedShopping(shopping);
        buttons.forEach((button, index) => {
            button.setAttribute('aria-pressed', String(PERIODS[index].value === period));
        });

        subtitle.textContent = periodLabel(shopping);

        if (shopping.items.length === 0) {
            // CL3 : un message et un lien plutôt qu'un tableau vide.
            list.replaceChildren(el('div', { class: 'empty-state' },
                el('p', {}, EMPTY_MESSAGE),
                el('a', { class: 'button', href: '#/planning' }, 'Aller au planning'),
            ));
            return;
        }

        updateSummary(shopping);
        const onToggle = (item, checkbox) => toggle(period, item, checkbox);
        list.replaceChildren(el('div', { class: 'shopping-layout' },
            el('div', { class: 'shopping-layout__main' },
                ...[...groupByAisle(shopping.items)]
                    .map(([aisle, items]) => aisleSection(aisle, items, shopping.aisle_totals[aisle], onToggle)),
            ),
            // Colonne de droite (maquette V1) : reste visible pendant qu'on coche les lignes.
            el('aside', { class: 'shopping-summary', 'aria-label': 'Récapitulatif des courses' },
                el('div', { class: 'ticket' },
                    el('div', { class: 'ticket__line' }, el('span', {}, 'Dans le panier'), basket),
                    el('div', { class: 'ticket__line' }, el('span', {}, 'Reste à payer'), remaining),
                    el('div', { class: 'ticket__total' }, el('span', {}, 'Total'), el('span', {}, formatEuros(shopping.total_cents))),
                    el('button', {
                        type: 'button',
                        class: 'button button--outline shopping-summary__reset',
                        onClick: () => reset(period),
                    }, 'Tout décocher'),
                    // Une case cochée sur « Aujourd'hui » reste décochée sur « Semaine » : on le dit (maquette).
                    el('p', { class: 'field__help shopping-summary__note' },
                        'Les cases cochées sont gardées séparément pour le jour, la semaine et le mois.'),
                ),
            ),
        ));
    }

    buttons.forEach((button, index) => {
        button.addEventListener('click', async () => {
            clearErrors(container);
            try {
                await show(PERIODS[index].value);
            } catch (error) {
                // Erreur après un clic : affichée en haut de l'écran (au premier affichage, le routeur s'en charge).
                showApiError(error);
            }
        });
    });

    await show(DEFAULT_PERIOD);
}
