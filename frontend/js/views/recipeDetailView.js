import { get, remove, ApiError } from '../api.js';
import { el, formatEuros, clearErrors, confirmDialog, setNotice, showErrors } from '../dom.js';
import { dietDots, formatQuantity, formatServings, backButton, plate, recipeNotFound } from '../recipe.js';
import { thumbnail } from '../ingredientCatalog.js';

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

function actionsPanel(recipe) {
    const deleteButton = el('button', { type: 'button', class: 'button button--danger' }, 'Supprimer');
    const panel = el('aside', { class: 'box recipe-detail__panel', 'aria-label': 'Actions sur la recette' },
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
            el('div', { class: 'recipe-section__title' }, el('h2', {}, 'Étapes')),
            el('ol', { class: 'steps' }, recipe.steps.map((step) => el('li', {}, step.description))),
        ),
    ];

    container.append(el('div', { class: 'recipe-detail' },
        el('div', { class: 'recipe-detail__main' }, content),
        actionsPanel(recipe),
    ));
}
