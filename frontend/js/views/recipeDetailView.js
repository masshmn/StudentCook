import { get, post, remove, ApiError } from '../api.js';
import { el, formatEuros, clearErrors, confirmDialog, setNotice, showErrors } from '../dom.js';
import { formatLongDay, formatShortDay } from '../dates.js';
import {
    SLOTS, dietDots, formatPortions, formatQuantity, formatServings, backButton, plate, recipeNotFound,
} from '../recipe.js';
import { thumbnail } from '../ingredientCatalog.js';
import { openCookMode } from '../cookMode.js';

// Espaces insécables (typographie française) : « ? » et « » » ne passent jamais seuls à la ligne.
const NBSP = ' ';
const quoted = (text) => `«${NBSP}${text}${NBSP}»`;

/**
 * D11 : un repas à venir bloque (bouton « Fermer » seul) ; des repas passés sont annoncés.
 * @param {{ name: string, meals: { past: number, upcoming: number } }} recipe
 */
function deleteDialogText({ name, meals: { past, upcoming } }) {
    if (upcoming > 0) {
        return {
            title: 'Suppression impossible',
            body: [
                el('p', {}, `${quoted(name)} est prévue dans ${upcoming} repas à venir.`),
                el('p', {}, `Pour la supprimer${NBSP}:`),
                el('ol', { class: 'dialog__list' },
                    el('li', {}, `retirez ${upcoming === 1 ? 'ce repas' : 'ces repas'} du planning${NBSP};`),
                    el('li', {}, `revenez sur cette fiche et cliquez sur ${quoted('Supprimer')}.`),
                ),
                past > 0 && el('p', { class: 'field__help' }, past === 1
                    ? 'Son repas passé sera alors supprimé avec elle.'
                    : `Ses ${past} repas passés seront alors supprimés avec elle.`),
            ],
            confirmLabel: null,
        };
    }

    const warning = el('p', { class: 'dialog__warning' }, 'Cette action est définitive.');
    const body = past === 0
        ? [el('p', {}, 'La recette, ses ingrédients et ses étapes seront supprimés.'), warning]
        : [
            el('p', {}, `Seront supprimés${NBSP}:`),
            el('ul', { class: 'dialog__list' },
                el('li', {}, 'la recette, ses ingrédients et ses étapes'),
                el('li', {}, past === 1 ? 'son repas passé du planning' : `ses ${past} repas passés du planning`),
            ),
            warning,
        ];
    return { title: `Supprimer ${quoted(name)}${NBSP}?`, body, confirmLabel: 'Supprimer' };
}

async function deleteRecipe(recipe, panel) {
    clearErrors(panel);
    try {
        // Relus au clic : le planning a pu changer (autre onglet, minuit) depuis l'ouverture de la fiche.
        const { meals } = await get(`/recipes/${recipe.id}`);
        if (!await confirmDialog(deleteDialogText({ name: recipe.name, meals }))) {
            return;
        }
        await remove(`/recipes/${recipe.id}`);
        setNotice('success', `Recette ${quoted(recipe.name)} supprimée.`);
    } catch (error) {
        if (!(error instanceof ApiError)) {
            throw error;
        }
        if (error.status !== 404) {
            showErrors(panel, error.errors);
            // Sur téléphone, le panneau est sous les étapes : le message serait hors de l'écran.
            panel.scrollIntoView({ block: 'nearest' });
            return;
        }
        // Déjà supprimée depuis un autre onglet.
        setNotice('error', Object.values(error.errors).join(' '));
    }
    location.hash = '#/recipes';
}

/** « Planifiée sur 8 créneaux, dont 2 à venir. » (maquette), à partir de `meals` (D11). */
function plannedText({ past, upcoming }) {
    const total = past + upcoming;
    if (total === 0) {
        return 'Pas encore planifiée.';
    }
    const coming = upcoming === 0 ? 'aucun' : String(upcoming);
    return `Planifiée sur ${total} créneau${total > 1 ? 'x' : ''}, dont ${coming} à venir.`;
}

/**
 * D10 : un créneau déjà pris est refusé (409), jamais remplacé. Les portions ne changent que ce repas (D7) :
 * la fiche garde celles de la recette.
 * Jours proposés (`plannable_days`) et coûts (`meal_costs_cents`) viennent du serveur : fuseau Europe/Paris
 * et arrondi unique (D16).
 * @param {{ id: number, servings: number, meal_costs_cents: number[], plannable_days: string[],
 *   meals: { past: number, upcoming: number } }} recipe
 */
function addToPlanningForm(recipe) {
    // Un coût par nombre de portions possible : leur nombre fixe le maximum.
    const maxServings = recipe.meal_costs_cents.length;
    let servings = recipe.servings;
    const servingsOutput = el('output', { 'aria-live': 'polite' });
    const step = (delta) => {
        servings += delta;
        showServings();
    };
    const minus = el('button', { type: 'button', 'aria-label': 'Retirer une portion', onClick: () => step(-1) }, '−');
    const plus = el('button', { type: 'button', 'aria-label': 'Ajouter une portion', onClick: () => step(1) }, '+');
    function showServings() {
        servingsOutput.textContent = `${formatPortions(servings)} · ${formatEuros(recipe.meal_costs_cents[servings - 1])}`;
        minus.disabled = servings <= 1;
        plus.disabled = servings >= maxServings;
    }
    showServings();

    // Région live présente dès l'affichage : remplie après coup, elle est lue par les lecteurs d'écran.
    const status = el('div', { role: 'status', class: 'add-to-planning__message' });
    // Sous le bouton plutôt qu'en tête du formulaire : le 409 s'affiche là où l'on vient de cliquer.
    const errorZone = el('div', { class: 'add-to-planning__message' });
    const planned = el('p', { class: 'field__help' }, plannedText(recipe.meals));

    const form = el('form', { class: 'box add-to-planning', 'aria-labelledby': 'add-to-planning-title' },
        el('h2', { id: 'add-to-planning-title' }, 'Ajouter au planning'),
        el('div', { class: 'add-to-planning__when' },
            el('div', { class: 'field' },
                el('label', { for: 'add-to-planning-date' }, 'Jour'),
                el('select', { id: 'add-to-planning-date', name: 'date' }, recipe.plannable_days.map(
                    (day) => el('option', { value: day }, formatShortDay(day)),
                )),
            ),
            el('div', { class: 'field' },
                el('label', { for: 'add-to-planning-slot' }, 'Créneau'),
                el('select', { id: 'add-to-planning-slot', name: 'slot' },
                    SLOTS.map((slot) => el('option', { value: slot }, slot))),
            ),
        ),
        el('div', { class: 'field' },
            el('span', { id: 'add-to-planning-servings' }, `Pour combien${NBSP}?`),
            el('div', { class: 'counter', role: 'group', 'aria-labelledby': 'add-to-planning-servings' },
                minus, servingsOutput, plus),
            el('p', { class: 'field__help' },
                `Les courses seront ajustées à ce nombre de portions (recette prévue pour ${recipe.servings}).`),
        ),
        el('button', { type: 'submit', class: 'button' }, 'Ajouter au planning →'),
        errorZone,
        status,
        planned,
    );

    let busy = false;
    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (busy) {
            return;
        }
        busy = true;
        clearErrors(form);
        status.replaceChildren();
        try {
            const meal = await post('/planning', {
                date: form.elements.namedItem('date').value,
                slot: form.elements.namedItem('slot').value,
                recipe_id: recipe.id,
                servings,
            });
            status.append(el('div', { class: 'notification notification--success' }, el('p', {},
                `Ajouté au planning${NBSP}: ${formatLongDay(meal.date).toLowerCase()}, ${meal.slot}. `,
                el('a', { href: `#/planning?view=day&date=${meal.date}` }, 'Voir ce jour dans le planning'),
            )));
            planned.textContent = plannedText(meal.meals);
        } catch (error) {
            if (!(error instanceof ApiError)) {
                throw error;
            }
            // Listes déroulantes : pas de saisie libre à signaler champ par champ, tout va sous le bouton.
            showErrors(errorZone, error.errors);
        } finally {
            busy = false;
        }
    });
    return form;
}

function actionsPanel(recipe) {
    const deleteButton = el('button', { type: 'button', class: 'button button--danger' }, 'Supprimer');
    const panel = el('aside', { class: 'box', 'aria-label': 'Actions sur la recette' },
        el('a', { class: 'button button--outline', href: `#/recipes/${recipe.id}/edit` }, 'Modifier la recette'),
        deleteButton,
        el('p', { class: 'field__help' },
            "Une recette prévue aujourd'hui ou plus tard ne peut pas être supprimée."),
    );
    // Drapeau plutôt que disabled : le bouton garde le focus, que la fenêtre lui rend à la fermeture.
    let busy = false;
    deleteButton.addEventListener('click', async () => {
        if (busy) {
            return;
        }
        busy = true;
        try {
            await deleteRecipe(recipe, panel);
        } finally {
            busy = false;
        }
    });
    return panel;
}

/** Une case du bandeau « Temps · Personnes · Total » (le prix par personne est déjà en grand au-dessus). */
const keyFigure = (label, value) => el('div', {}, el('dt', {}, label), el('dd', {}, value));

function ingredientRow(ingredient) {
    return el('li', { class: 'ingredient-row' },
        thumbnail(ingredient),
        el('div', {},
            el('span', { class: 'ingredient-row__name' }, ingredient.name),
            el('span', { class: 'ingredient-row__aisle' }, ingredient.aisle),
        ),
        el('span', { class: 'ingredient-row__quantity' }, formatQuantity(ingredient)),
        el('span', { class: 'ingredient-row__cost' }, formatEuros(ingredient.cost_cents)),
    );
}

/**
 * « Cuisiner » (D21) : ouvre le mode cuisine avec la recette déjà chargée (aucun appel serveur).
 * Sans étape (refusé par l'API, F1, mais on ne suppose rien) : désactivé, avec l'explication liée.
 */
function cookButton(recipe) {
    if (recipe.steps.length === 0) {
        return [
            el('button', {
                type: 'button', class: 'button button--small', disabled: true, 'aria-describedby': 'cook-unavailable',
            }, 'Cuisiner'),
            el('p', { class: 'field__help', id: 'cook-unavailable' }, 'Aucune étape à suivre pour cette recette.'),
        ];
    }
    // Drapeau : un double clic ouvrirait deux fenêtres l'une sur l'autre.
    let isOpen = false;
    return el('button', {
        type: 'button',
        class: 'button button--tomato button--small',
        onClick: async () => {
            if (isOpen) {
                return;
            }
            isOpen = true;
            try {
                await openCookMode(recipe);
            } finally {
                isOpen = false;
            }
        },
    }, 'Cuisiner');
}

/**
 * @param {HTMLElement} container
 * @param {{ id: number }} params id de la recette, déjà validé par le routeur
 */
export async function render(container, params) {
    let recipe;
    try {
        recipe = await get(`/recipes/${params.id}`);
    } catch (error) {
        if (error instanceof ApiError && error.status === 404) {
            container.append(...recipeNotFound());
            return;
        }
        throw error; // autres erreurs : affichées par le routeur
    }

    const perServing = formatEuros(recipe.cost_per_serving_cents);
    const content = [
        // Bandeau beurre avec l'assiette (D8 assoupli) et le retour ; « Modifier la recette » est dans
        // le panneau d'actions, avec « Supprimer » (un seul lien de modification sur la fiche).
        el('div', { class: 'recipe-hero' },
            el('div', { class: 'recipe-toolbar' }, backButton()),
            plate(recipe, 'plate--large'),
        ),
        el('header', { class: 'recipe-header' },
            el('div', {},
                dietDots(recipe),
                el('h1', {}, recipe.name),
            ),
            el('p', { class: 'recipe-header__price' }, perServing, el('small', {}, 'par personne')),
        ),
        el('dl', { class: 'key-figures' },
            keyFigure('Temps', `${recipe.prep_time} min`),
            keyFigure('Personnes', String(recipe.servings)),
            keyFigure('Total', formatEuros(recipe.total_cost_cents)),
        ),
        el('section', { class: 'recipe-section' },
            el('div', { class: 'recipe-section__title' },
                el('h2', {}, 'Ingrédients'),
                el('span', {}, `pour ${formatServings(recipe.servings)}`),
            ),
            el('ul', { class: 'ingredient-rows' }, recipe.ingredients.map(ingredientRow)),
        ),
        el('section', { class: 'recipe-section' },
            el('div', { class: 'recipe-section__title' }, el('h2', {}, 'Étapes'), cookButton(recipe)),
            el('ol', { class: 'steps' }, recipe.steps.map((step) => el('li', {}, step.description))),
        ),
    ];

    container.append(el('div', { class: 'recipe-detail' },
        el('div', { class: 'recipe-detail__main' }, content),
        el('div', { class: 'recipe-detail__panel' }, addToPlanningForm(recipe), actionsPanel(recipe)),
    ));
}
