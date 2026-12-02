// Fenêtre de choix de recette (D10), partagée par le Planning et l'Accueil (F5).
import { ApiError, get } from './api.js';
import { slotLabel } from './dates.js';
import { clearErrors, el, openModal, showErrors } from './dom.js';
import { countLabel, dietDots, plate, pricePerServing } from './recipe.js';
import { recipeSearchField } from './recipeSearch.js';

// Toute la ligne est cliquable : le bouton du nom s'étend dessus (voir .picker__option dans components.css).
// Le bouton ne contient que le nom : la liste des régimes (<ul>) n'a pas le droit d'être dans un <button>.
// repeatCount : fois où la recette est déjà planifiée dans la semaine du créneau choisi (D17), rien si 0.
function option(recipe, repeatCount, onChoose) {
    const detailsId = `picker-recipe-${recipe.id}`;
    const priceId = `picker-price-${recipe.id}`;
    return el('li', { class: 'picker__option' },
        plate(recipe),
        el('div', { class: 'picker__info' },
            el('button', {
                type: 'button',
                class: 'picker__choose',
                'aria-describedby': `${detailsId} ${priceId}`,
                onClick: () => onChoose(recipe),
            }, recipe.name),
            el('div', { class: 'picker__details', id: detailsId },
                el('span', {}, `${recipe.prep_time} min`),
                dietDots(recipe),
                repeatCount > 0 && el('span', { class: 'picker__repeat' }, `déjà ${repeatCount}× cette semaine`),
            ),
        ),
        pricePerServing(recipe, { class: 'price picker__price', id: priceId }),
    );
}

/**
 * Ouvre la fenêtre et attend le choix (cycle de vie : openModal). Échap, « Annuler » et la croix
 * ferment sans rien choisir. Le champ de recherche relit GET /api/recipes?q=… (même règle que le catalogue, D17).
 * La fenêtre charge elle-même ses données : un écran appelant ne peut plus oublier les répétitions (D17).
 * @param {{ date: string, slot: string }} options créneau à remplir (AAAA-MM-JJ, « Midi » ou « Soir »)
 * @returns {Promise<Record<string, unknown> | null>} la recette choisie, null si la fenêtre est fermée
 *   ou si l'utilisateur a changé d'écran pendant le chargement
 * @throws {ApiError} si les recettes ou les répétitions ne se chargent pas (la fenêtre ne s'ouvre pas)
 */
export async function pickRecipe({ date, slot }) {
    // Relues à chaque ouverture : une recette créée ou supprimée dans un autre onglet est à jour.
    // recipes : du moins cher au plus cher (ordre de GET /api/recipes, F2) ;
    // repetitions : nombre de repas par id de recette dans la semaine du créneau.
    // openModal ne surveille la navigation qu'une fois ouverte : un changement d'écran pendant le chargement
    // ouvrirait sinon la fenêtre sur le nouvel écran, pour un créneau qu'on a quitté.
    const hashAtOpening = window.location.hash;
    const [recipes, repetitions] = await Promise.all([
        get('/recipes'),
        get(`/planning/counts?${new URLSearchParams({ date })}`),
    ]);
    if (window.location.hash !== hashAtOpening) {
        return null;
    }
    let chosen = null;

    const dialog = el('dialog', { class: 'dialog picker', 'aria-labelledby': 'picker-title' });
    const choose = (recipe) => {
        chosen = recipe;
        dialog.close();
    };

    const search = recipeSearchField({ id: 'picker-search', onChange: () => update() });
    // Annonce le nombre de résultats aux lecteurs d'écran à chaque recherche.
    const status = el('p', { class: 'visually-hidden', role: 'status' });
    const emptyMessage = el('p', { class: 'picker__empty', hidden: true });
    // Reste l'enfant direct du formulaire : c'est elle qui défile (components.css).
    const list = el('ul', { class: 'picker__list' });

    function show(shownRecipes) {
        status.textContent = countLabel(shownRecipes.length);
        list.replaceChildren(...shownRecipes.map((recipe) => option(recipe, repetitions[recipe.id] ?? 0, choose)));
        list.hidden = shownRecipes.length === 0;
        emptyMessage.hidden = shownRecipes.length > 0;
        emptyMessage.textContent = search.value() === ''
            ? 'Aucune recette dans le catalogue.'
            : 'Aucune recette ne correspond à ta recherche.';
    }

    // Frappes rapprochées : seule la réponse de la dernière requête est affichée (comme le catalogue).
    let lastRequest = 0;

    async function update() {
        const request = ++lastRequest;
        const text = search.value();
        let found;
        try {
            found = await get(text === '' ? '/recipes' : `/recipes?${new URLSearchParams({ q: text })}`);
        } catch (error) {
            if (!(error instanceof ApiError)) {
                throw error;
            }
            // Fenêtre fermée ou réponse périmée : rien à afficher.
            if (request !== lastRequest || !dialog.isConnected) {
                return;
            }
            // Pas de liste sous une recherche refusée : elle ne lui correspondrait pas.
            list.replaceChildren();
            list.hidden = true;
            emptyMessage.hidden = true;
            status.textContent = '';
            const { q: searchError, ...otherErrors } = error.errors;
            clearErrors(form);
            if (searchError !== undefined) {
                search.showError(searchError);
            }
            showErrors(form, otherErrors);
            return;
        }
        if (request !== lastRequest || !dialog.isConnected) {
            return;
        }
        clearErrors(form);
        show(found);
    }

    // method="dialog" : les boutons « submit » ferment la fenêtre sans envoyer de requête.
    const form = el('form', { method: 'dialog' },
        el('div', { class: 'picker__header' },
            el('div', {},
                el('p', { class: 'picker__eyebrow' }, 'Ajouter au planning'),
                el('h2', { id: 'picker-title' }, slotLabel(date, slot)),
            ),
            el('button', { type: 'submit', class: 'icon-button', 'aria-label': 'Fermer' }, '×'),
        ),
        el('p', { class: 'picker__intro' }, 'Du moins cher au plus cher · prix par personne.'),
        search.element,
        status,
        emptyMessage,
        list,
        el('button', { type: 'submit', class: 'button button--outline picker__cancel' }, 'Annuler'),
    );
    dialog.append(form);
    show(recipes);

    // Focus sur la 1re recette (la moins chère) plutôt que sur la croix : un Tab de moins.
    // Aucune recette : le champ de recherche.
    await openModal(dialog, dialog.querySelector('.picker__choose') ?? search.input);
    return chosen;
}
