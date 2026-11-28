import { el } from '../dom.js';

/** @param {HTMLElement} container */
export function render(container) {
    container.append(
        el('h1', {}, 'Page introuvable'),
        // location.hash vient de l'URL : affiché en texte uniquement (textContent).
        el('p', {}, `Aucun écran ne correspond à l'adresse « ${location.hash} ».`),
        el('a', { class: 'button', href: '#/recipes' }, 'Retour aux recettes'),
    );
}
