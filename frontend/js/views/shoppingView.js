import { el } from '../dom.js';

/** @param {HTMLElement} container */
export function render(container) {
    container.append(
        el('h1', {}, 'Liste de courses'),
        el('p', { class: 'coming-soon' }, 'Fonctionnalité à venir.'),
    );
}
