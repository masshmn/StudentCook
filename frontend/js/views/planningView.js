import { el } from '../dom.js';

/** @param {HTMLElement} container */
export function render(container) {
    container.append(
        el('h1', {}, 'Planning des repas'),
        el('p', { class: 'coming-soon' }, 'Fonctionnalité à venir.'),
    );
}
