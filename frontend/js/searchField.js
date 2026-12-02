// Champ de recherche par nom (D17, D18), partagé par le catalogue, la fenêtre de choix, l'écran Ingrédients
// et les lignes du formulaire de recette : même délai, même affichage de l'erreur du paramètre q.
import { ApiError } from './api.js';
import { clearErrors, el, showErrors, showFieldError } from './dom.js';

// Délai après la dernière frappe : une requête par pause plutôt qu'une par lettre.
const SEARCH_DELAY_MS = 300;

// Plusieurs champs par page (une ligne d'ingrédient chacun) : l'id sert au message d'erreur du champ.
let fieldCount = 0;

/**
 * Pas de <form> : dans la fenêtre de choix, le champ est déjà dans un formulaire (method="dialog"),
 * et Entrée y fermerait la fenêtre. Entrée lance donc la recherche tout de suite.
 *
 * @param {{ label: string, placeholder: string, onChange: () => void, landmark?: boolean }} options
 *     onChange : appelée après la pause de frappe (ou Entrée) ; elle relit value() et envoie la requête
 *     landmark : false dans une ligne répétée (formulaire de recette), sinon un repère « recherche » par ligne
 * @returns {{
 *     element: HTMLElement, input: HTMLInputElement, value: () => string,
 *     reset: () => void, showError: (message: string) => void
 * }}
 */
export function searchField({ label, placeholder, onChange, landmark = true }) {
    fieldCount += 1;
    const id = `search-field-${fieldCount}`;
    let timer;

    const input = el('input', {
        id,
        type: 'search',
        name: 'q',
        autocomplete: 'off',
        placeholder,
        // Pas de <label> visible : le texte d'exemple tient lieu de titre, mais le placeholder disparaît à la frappe
        // et n'est pas un nom accessible fiable ; aria-label garde donc le nom pour les lecteurs d'écran.
        'aria-label': label,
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
    const element = el('div', { class: 'field search-field', role: landmark ? 'search' : null }, input);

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
            showFieldError(input, id, message);
        },
    };
}

/**
 * Chemin d'une recherche par nom : « /ingredients » ou « /ingredients?q=oeuf ».
 * @param {string} base
 * @param {string} text texte cherché, '' = pas de paramètre
 * @returns {string}
 */
export function searchPath(base, text) {
    return text === '' ? base : `${base}?${new URLSearchParams({ q: text })}`;
}

/**
 * Requête relancée à chaque recherche, dont seule la dernière réponse est affichée : les réponses
 * peuvent arriver dans le désordre. Rien n'est affiché si `errorBox` a quitté la page entre-temps.
 * L'erreur de q s'affiche sous le champ, les autres dans le bandeau de `errorBox`.
 *
 * @template T
 * @param {{
 *     search: ReturnType<typeof searchField>, errorBox: HTMLElement,
 *     load: (text: string) => Promise<T>, onResult: (data: T, text: string) => void, onFailure: (text: string) => void
 * }} options
 *     text : celui de la requête, pas celui du champ, qui a pu changer pendant l'attente
 * @returns {() => Promise<void>} lance une requête
 */
export function latestSearch({ search, errorBox, load, onResult, onFailure }) {
    let lastRequest = 0;
    // Le champ n'est pas forcément dans errorBox : son erreur est effacée à part.
    const clearAll = () => {
        clearErrors(errorBox);
        clearErrors(search.element);
    };

    return async () => {
        const request = ++lastRequest;
        const text = search.value();
        let data;
        try {
            data = await load(text);
        } catch (error) {
            if (!(error instanceof ApiError)) {
                throw error;
            }
            if (request !== lastRequest || !errorBox.isConnected) {
                return;
            }
            clearAll();
            onFailure(text);
            const { q: searchError, ...otherErrors } = error.errors;
            if (searchError !== undefined) {
                search.showError(searchError);
            }
            showErrors(errorBox, otherErrors);
            return;
        }
        if (request !== lastRequest || !errorBox.isConnected) {
            return;
        }
        clearAll();
        onResult(data, text);
    };
}
