// Budget du planning (dépassement, D22) : champ et jauge de la semaine (vue Semaine) ou du mois (vue Mois),
// indépendants ; rien en vue Jour. Le coût vient du serveur (même calcul que la liste de courses, D15) :
// aucune somme ici. Panneau facultatif : une erreur s'affiche dans le panneau, jamais à la place du planning.
import { ApiError, get, put, remove } from './api.js';
import { clearErrors, el, formatEuros, showErrors, showFieldErrors } from './dom.js';

const LABELS = { week: 'Budget de la semaine', month: 'Budget du mois' };
const SPENT_LABELS = { week: 'Coût de la semaine', month: 'Coût du mois' };

/** 4990 → « 49,90 » : valeur du champ, sans passer par un nombre à virgule. */
function amountText(cents) {
    return `${Math.trunc(cents / 100)},${String(cents % 100).padStart(2, '0')}`;
}

/**
 * @returns {{ element: HTMLElement, refresh: (view: string, date: string) => Promise<void> }}
 *   refresh : à appeler après chaque chargement d'une période du planning (date : un jour de la période)
 */
export function createBudgetPanel() {
    const label = el('label', { for: 'budget-amount' });
    const input = el('input', {
        type: 'text', id: 'budget-amount', name: 'amount', inputmode: 'decimal', autocomplete: 'off',
        'aria-describedby': 'budget-help',
    });
    const removeButton = el('button', { type: 'button', class: 'button button--outline', onClick: () => clearBudget() },
        'Retirer');
    const form = el('form', { class: 'budget__form', novalidate: true },
        el('div', { class: 'field budget__field' },
            label,
            el('div', { class: 'budget__input' }, input, el('span', { 'aria-hidden': 'true' }, '€')),
            el('span', { class: 'field__help', id: 'budget-help' }, 'De 0,01 € à 1 000 €. Vide : pas de budget.'),
        ),
        el('div', { class: 'budget__actions' },
            el('button', { type: 'submit', class: 'button' }, 'Enregistrer'),
            removeButton,
        ),
    );
    const meter = el('meter', { class: 'budget__meter', min: 0, 'aria-describedby': 'budget-figures' });
    const figures = el('p', { class: 'budget__figures', id: 'budget-figures' });
    // Région live présente dès l'affichage : remplie au dépassement, elle est annoncée.
    const alert = el('p', { class: 'budget__alert', role: 'status' });
    const gauge = el('div', { class: 'budget__gauge' }, meter, figures);
    const panel = el('section', { class: 'box budget', 'aria-label': 'Budget' }, form, gauge, alert);
    panel.hidden = true;

    // Période affichée par le planning, et dernière demande : une réponse lente n'écrase pas la suivante.
    let current = null;
    let lastRequest = 0;
    // Dernier budget reçu pour la période du champ : le champ n'est réécrit que s'il change
    // (une action sur un créneau ne doit pas effacer une saisie en cours).
    let fieldState = null;

    function showGauge(view, budgets, state) {
        const budgetCents = budgets[view];
        if (fieldState === null || fieldState.view !== view || fieldState.cents !== budgetCents) {
            input.value = budgetCents === null ? '' : amountText(budgetCents);
            fieldState = { view, cents: budgetCents };
        }
        label.textContent = LABELS[view];
        removeButton.hidden = budgetCents === null;

        gauge.hidden = state === null;
        const isOver = state !== null && state.remaining_cents < 0;
        panel.classList.toggle('budget--over', isOver);
        alert.textContent = isOver ? `⚠ Budget dépassé de ${formatEuros(-state.remaining_cents)}` : '';
        if (state === null) {
            return;
        }
        meter.max = state.budget_cents;
        meter.value = Math.min(state.total_cents, state.budget_cents);
        meter.setAttribute('aria-label', `${SPENT_LABELS[view]} par rapport au budget`);
        figures.replaceChildren(
            el('span', { class: 'price' }, formatEuros(state.total_cents)),
            ` sur ${formatEuros(state.budget_cents)}`,
            isOver ? '' : ` · Reste ${formatEuros(state.remaining_cents)}`,
        );
    }

    /** Erreur de l'API affichée dans le panneau ; toute autre erreur est un bug et remonte. */
    function showApiError(error) {
        if (!(error instanceof ApiError)) {
            throw error;
        }
        showErrors(panel, error.errors);
    }

    async function refresh(view, date) {
        current = { view, date };
        const request = ++lastRequest;
        clearErrors(panel);
        // Vue Jour : pas de budget par jour (D22).
        if (view !== 'week' && view !== 'month') {
            panel.hidden = true;
            return;
        }
        panel.hidden = false;
        try {
            const response = await get(`/budget?view=${view}&date=${date}`);
            if (request === lastRequest) {
                showGauge(view, response.budgets, response.gauge);
            }
        } catch (error) {
            if (request === lastRequest) {
                showApiError(error);
            }
        }
    }

    async function save(request) {
        clearErrors(panel);
        const { view, date } = current;
        try {
            await request(view);
        } catch (error) {
            if (error instanceof ApiError && error.status === 422) {
                showFieldErrors(form, error.errors);
                return;
            }
            showApiError(error);
            return;
        }
        // Champ réécrit avec la valeur enregistrée (« 49,9 » devient « 49,90 »).
        fieldState = null;
        await refresh(view, date);
    }

    async function clearBudget() {
        await save((view) => remove(`/budget/${view}`));
        input.focus();
    }

    form.addEventListener('submit', (event) => {
        event.preventDefault();
        const amount = input.value.trim();
        // Champ vidé : même effet que « Retirer ».
        save((view) => (amount === '' ? remove(`/budget/${view}`) : put(`/budget/${view}`, { amount })));
    });

    return { element: panel, refresh };
}
