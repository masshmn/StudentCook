// Champ « Rechercher une recette » (D17), partagé par le catalogue et la fenêtre de choix :
// même libellé, même délai, même affichage de l'erreur de GET /api/recipes?q=… (une seule règle de recherche).
import { clearErrors, el, showFieldError } from './dom.js';

// Délai après la dernière frappe : une requête par pause plutôt qu'une par lettre.
const SEARCH_DELAY_MS = 300;

/**
 * Pas de <form> : dans la fenêtre de choix, le champ est déjà dans un formulaire (method="dialog"),
 * et Entrée y fermerait la fenêtre. Entrée lance donc la recherche tout de suite.
 *
 * @param {{ id: string, onChange: () => void }} options
 *     onChange : appelée après la pause de frappe (ou Entrée) ; elle relit value() et envoie la requête
 * @returns {{
 *     element: HTMLElement, input: HTMLInputElement, value: () => string,
 *     reset: () => void, showError: (message: string) => void
 * }}
 */
export function recipeSearchField({ id, onChange }) {
    let timer;

    const input = el('input', {
        id,
        type: 'search',
        name: 'q',
        autocomplete: 'off',
        placeholder: 'Rechercher une recette (ex. : pâtes, curry)',
        // Pas de <label> visible : le texte d'exemple tient lieu de titre, mais le placeholder disparaît à la frappe
        // et n'est pas un nom accessible fiable ; aria-label garde donc le nom pour les lecteurs d'écran.
        'aria-label': 'Rechercher une recette',
        onInput: () => {
            clearTimeout(timer);
            timer = setTimeout(onChange, SEARCH_DELAY_MS);
        },
        onKeydown: (event) => {
            if (event.key === 'Enter') {
                event.preventDefault();
                clearTimeout(timer);
                onChange();
            }
        },
    });
    const element = el('div', { class: 'field search-field', role: 'search' }, input);

    return {
        element,
        input,
        /** Texte cherché sans les espaces autour : '' = pas de recherche (comme le serveur). */
        value: () => input.value.trim(),
        reset() {
            clearTimeout(timer);
            input.value = '';
        },
        showError(message) {
            clearErrors(element);
            showFieldError(input, 'q', message);
        },
    };
}
