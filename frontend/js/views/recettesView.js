import { get } from '../api.js';
import { el, formatEuros } from '../dom.js';
import { pucesRegimes, resumeRecette } from '../recette.js';

// [...nom][0] : premier caractère entier (charAt couperait un emoji en deux).
function ligneRecette(recette) {
    return el('li', { class: 'ligne-recette' },
        el('span', { class: 'assiette', 'aria-hidden': 'true' }, [...recette.name][0].toUpperCase()),
        el('div', { class: 'ligne-recette__corps' },
            el('h2', { class: 'ligne-recette__nom' },
                el('a', { href: `#/recettes/${recette.id}` }, recette.name),
            ),
            el('div', { class: 'ligne-recette__meta' },
                el('span', {}, resumeRecette(recette)),
                pucesRegimes(recette),
            ),
        ),
        el('div', { class: 'ligne-recette__prix' },
            el('span', { class: 'prix' }, formatEuros(recette.cost_per_serving_cents)),
            el('small', {}, 'par portion'),
        ),
    );
}

/** @param {HTMLElement} conteneur */
export async function afficher(conteneur) {
    const recettes = await get('/recipes');

    conteneur.append(
        el('h1', {}, 'Catalogue de recettes'),
        el('a', { class: 'bouton bouton--tomate', href: '#/recettes/nouvelle' }, 'Nouvelle recette'),
    );

    if (recettes.length === 0) {
        conteneur.append(el('div', { class: 'etat-vide' }, el('p', {}, 'Aucune recette pour le moment.')));
        return;
    }

    conteneur.append(el('ul', { class: 'liste-recettes' }, recettes.map(ligneRecette)));
}
