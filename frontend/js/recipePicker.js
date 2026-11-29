// Fenêtre de choix de recette (D10), partagée par le Planning et l'Accueil (F5).
import { el, openModal } from './dom.js';
import { dietDots, plate, pricePerServing } from './recipe.js';

// Toute la ligne est cliquable : le bouton du nom s'étend dessus (voir .picker__option dans components.css).
// Le bouton ne contient que le nom : la liste des régimes (<ul>) n'a pas le droit d'être dans un <button>.
function option(recipe, onChoose) {
    const detailsId = `picker-recipe-${recipe.id}`;
    const priceId = `picker-price-${recipe.id}`;
    return el('li', { class: 'picker__option' },
        plate(recipe.name),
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
            ),
        ),
        pricePerServing(recipe, { class: 'price picker__price', id: priceId }),
    );
}

/**
 * Ouvre la fenêtre et attend le choix (cycle de vie : openModal). Échap, « Annuler » et la croix
 * ferment sans rien choisir.
 * @param {{ title: string, recipes: Record<string, unknown>[] }} options
 *     recipes : déjà triées du moins cher au plus cher (ordre de GET /api/recipes, F2)
 * @returns {Promise<Record<string, unknown> | null>} la recette choisie, null si la fenêtre est fermée
 */
export async function pickRecipe({ title, recipes }) {
    let chosen = null;

    const dialog = el('dialog', { class: 'dialog picker', 'aria-labelledby': 'picker-title' });
    const choose = (recipe) => {
        chosen = recipe;
        dialog.close();
    };

    // method="dialog" : les boutons « submit » ferment la fenêtre sans envoyer de requête.
    dialog.append(el('form', { method: 'dialog' },
        el('div', { class: 'picker__header' },
            el('div', {},
                el('p', { class: 'picker__eyebrow' }, 'Ajouter au planning'),
                el('h2', { id: 'picker-title' }, title),
            ),
            el('button', { type: 'submit', class: 'icon-button', 'aria-label': 'Fermer' }, '×'),
        ),
        el('p', { class: 'picker__intro' }, 'Du moins cher au plus cher · prix par personne.'),
        recipes.length === 0
            ? el('p', {}, 'Aucune recette dans le catalogue.')
            : el('ul', { class: 'picker__list' }, recipes.map((recipe) => option(recipe, choose))),
        el('button', { type: 'submit', class: 'button button--outline picker__cancel' }, 'Annuler'),
    ));

    // Focus sur la 1re recette (la moins chère) plutôt que sur la croix : un Tab de moins.
    await openModal(dialog, dialog.querySelector('.picker__choose'));
    return chosen;
}
