import { get, ApiError } from '../api.js';
import { el, formatEuros, afficherErreurs } from '../dom.js';
import { pucesRegimes, resumeRecette, formatQuantite } from '../recette.js';

const lienRetour = () => el('a', { href: '#/recettes' }, '← Retour au catalogue');

/**
 * @param {HTMLElement} conteneur
 * @param {{ id: number }} params id de la recette, déjà validé par le routeur
 */
export async function afficher(conteneur, params) {
    let recette;
    try {
        recette = await get(`/recipes/${params.id}`);
    } catch (erreur) {
        // Id inexistant : on affiche le message de l'API (« Recette introuvable. »).
        if (erreur instanceof ApiError && erreur.status === 404) {
            conteneur.append(el('h1', {}, 'Recette introuvable'), lienRetour());
            afficherErreurs(conteneur, erreur.erreurs);
            return;
        }
        throw erreur; // autres erreurs : affichées par le routeur
    }

    const puces = pucesRegimes(recette);
    conteneur.append(
        lienRetour(),
        el('h1', {}, recette.name),
        el('p', {}, resumeRecette(recette)),
        // Pas de bloc vide (et donc pas d'espace) si la recette n'a aucun régime.
        ...(puces.length > 0 ? [el('div', { class: 'liste-puces' }, puces)] : []),
        el('p', {}, el('span', { class: 'prix' }, formatEuros(recette.cost_per_serving_cents)), ' par portion'),
        el('section', { class: 'boite' },
            el('h2', {}, 'Ingrédients'),
            el('ul', {}, recette.ingredients.map((ingredient) =>
                el('li', {}, `${ingredient.name} — ${formatQuantite(ingredient)}`),
            )),
        ),
        el('section', { class: 'boite' },
            el('h2', {}, 'Étapes'),
            el('ol', {}, recette.steps.map((etape) => el('li', {}, etape.description))),
        ),
    );
}
