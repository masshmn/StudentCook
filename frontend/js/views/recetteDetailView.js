import { get, ApiError } from '../api.js';
import { el, formatEuros } from '../dom.js';
import { pucesRegimes, formatQuantite, formatPortions } from '../recette.js';

const boutonRetour = () => el('a', {
    class: 'bouton bouton--contour bouton--icone',
    href: '#/recettes',
    'aria-label': 'Retour aux recettes',
}, '←');

/** Une case du bandeau « Temps · Portions · Par portion · Total ». */
const chiffreCle = (libelle, valeur) => el('div', {}, el('dt', {}, libelle), el('dd', {}, valeur));

function ligneIngredient(ingredient) {
    return el('li', { class: 'ligne-ingredient' },
        el('div', {},
            el('span', { class: 'ligne-ingredient__nom' }, ingredient.name),
            el('span', { class: 'ligne-ingredient__rayon' }, ingredient.aisle),
        ),
        el('span', { class: 'ligne-ingredient__quantite' }, formatQuantite(ingredient)),
        el('span', { class: 'ligne-ingredient__cout' }, formatEuros(ingredient.cost_cents)),
    );
}

/**
 * @param {HTMLElement} conteneur
 * @param {{ id: number }} params id de la recette, déjà validé par le routeur
 */
export async function afficher(conteneur, params) {
    let recette;
    try {
        recette = await get(`/recipes/${params.id}`);
    } catch (erreur) {
        // Id inexistant : un seul message (le titre), avec le moyen de revenir.
        if (erreur instanceof ApiError && erreur.status === 404) {
            conteneur.append(
                el('h1', {}, 'Recette introuvable'),
                el('a', { class: 'bouton', href: '#/recettes' }, 'Retour aux recettes'),
            );
            return;
        }
        throw erreur; // autres erreurs : affichées par le routeur
    }

    const puces = pucesRegimes(recette);
    const parPortion = formatEuros(recette.cost_per_serving_cents);

    conteneur.append(
        boutonRetour(),
        el('header', { class: 'entete-recette' },
            el('div', {},
                // Pas de bloc vide (et donc pas d'espace) si la recette n'a aucun régime.
                puces.length > 0 && el('div', { class: 'liste-puces' }, puces),
                el('h1', {}, recette.name),
            ),
            el('p', { class: 'entete-recette__prix' }, parPortion, el('small', {}, 'la portion')),
        ),
        el('dl', { class: 'chiffres-cles' },
            chiffreCle('Temps', `${recette.prep_time} min`),
            chiffreCle('Portions', String(recette.servings)),
            chiffreCle('Par portion', parPortion),
            chiffreCle('Total', formatEuros(recette.total_cost_cents)),
        ),
        el('section', { class: 'section-recette' },
            el('div', { class: 'section-recette__titre' },
                el('h2', {}, 'Ingrédients'),
                el('span', {}, `pour ${formatPortions(recette.servings)}`),
            ),
            el('ul', { class: 'lignes-ingredients' }, recette.ingredients.map(ligneIngredient)),
        ),
        el('section', { class: 'section-recette' },
            el('div', { class: 'section-recette__titre' }, el('h2', {}, 'Étapes')),
            el('ol', { class: 'etapes' }, recette.steps.map((etape) => el('li', {}, etape.description))),
        ),
    );
}
