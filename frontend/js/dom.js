// Helpers DOM : tout passe par createElement / textContent, jamais innerHTML (XSS).
import { ApiError } from './api.js';

// Attributs qui contiennent une URL : seuls #, chemins relatifs, http(s) et mailto sont acceptés.
const URL_ATTRIBUTES = new Set(['href', 'src', 'action', 'formaction', 'xlink:href']);
const ALLOWED_SCHEMES = /^(https?|mailto):/i;
const HAS_SCHEME = /^[a-z][a-z0-9+.-]*:/i;

/** Faux pour « javascript: », « data: »… y compris déguisés (« java\tscript: ») */
function isSafeUrl(value) {
    // Le navigateur ignore espaces et caractères de contrôle dans un schéma : on les retire aussi.
    const cleaned = String(value).replace(/[\u0000- \u007F]/g, '');
    return !HAS_SCHEME.test(cleaned) || ALLOWED_SCHEMES.test(cleaned);
}

const ERROR_ID_PREFIX = 'error-';

/**
 * Crée un élément.
 * el('a', { href: '#/recipes', class: 'button' }, 'Catalogue')
 * - attributs : class, dataset (objet), onXxx (fonction → écouteur), booléens, sinon setAttribute
 * - enfants : Node, texte (→ nœud texte), tableaux ; null / undefined / false sont ignorés
 */
export function el(tag, attributes = {}, ...children) {
    const element = document.createElement(tag);

    for (const [name, value] of Object.entries(attributes ?? {})) {
        if (value === null || value === undefined || value === false) {
            continue;
        }
        if (name === 'class') {
            element.className = value;
        } else if (name === 'dataset') {
            Object.assign(element.dataset, value);
        } else if (name.startsWith('on')) {
            // Un écouteur doit être une fonction : un texte serait du JS inline exécuté.
            if (typeof value !== 'function') {
                throw new Error(`el() : « ${name} » doit être une fonction.`);
            }
            element.addEventListener(name.slice(2).toLowerCase(), value);
        } else if (URL_ATTRIBUTES.has(name) && !isSafeUrl(value)) {
            throw new Error(`el() : URL interdite dans « ${name} » (seuls #, /, http(s) et mailto).`);
        } else if (value === true) {
            element.setAttribute(name, '');
        } else {
            element.setAttribute(name, String(value));
        }
    }

    appendChildren(element, children);
    return element;
}

function appendChildren(parent, children) {
    for (const child of children) {
        if (child === null || child === undefined || child === false) {
            continue;
        }
        if (Array.isArray(child)) {
            appendChildren(parent, child);
        } else if (child instanceof Node) {
            parent.append(child);
        } else {
            parent.append(document.createTextNode(String(child)));
        }
    }
}

/** Vide un conteneur sans innerHTML. */
export function clear(container) {
    container.replaceChildren();
}

/** Retire bandeau d'erreurs et messages sous les champs. */
export function clearErrors(container) {
    container.querySelectorAll('.notification--error, .field-error').forEach((node) => node.remove());
    container.querySelectorAll('[aria-invalid="true"]').forEach((field) => {
        field.removeAttribute('aria-invalid');
        // On ne retire que l'id ajouté par showFieldErrors (une aide du gabarit reste liée).
        const remaining = (field.getAttribute('aria-describedby') ?? '')
            .split(/\s+/)
            .filter((id) => id !== '' && !id.startsWith(ERROR_ID_PREFIX));
        if (remaining.length > 0) {
            field.setAttribute('aria-describedby', remaining.join(' '));
        } else {
            field.removeAttribute('aria-describedby');
        }
    });
}

/**
 * Affiche un bandeau d'erreurs globales en haut du conteneur.
 * errors : { champ: message } (format de l'API)
 */
export function showErrors(container, errors) {
    container.querySelectorAll(':scope > .notification--error').forEach((node) => node.remove());

    const messages = Object.values(errors ?? {}).map(String);
    if (messages.length === 0) {
        return;
    }

    container.prepend(notification('error', messages.length === 1
        ? el('p', {}, messages[0])
        : el('ul', {}, messages.map((message) => el('li', {}, message)))));
}

/**
 * Appel d'API dont l'erreur (serveur injoignable, 422…) s'affiche en haut du conteneur au lieu de
 * remonter : un clic ne doit jamais laisser l'écran à moitié à jour.
 * @param {HTMLElement} container écran qui affiche le bandeau d'erreurs
 * @param {() => Promise<unknown>} call
 * @returns {Promise<unknown>} la réponse, ou undefined après une erreur affichée
 */
export async function tryApi(container, call) {
    try {
        return await call();
    } catch (error) {
        if (!(error instanceof ApiError)) {
            throw error;
        }
        showErrors(container, error.errors);
        return undefined;
    }
}

// Un succès se relit sans perte : il part seul. Une erreur reste jusqu'au « × » (WCAG 2.2.1).
const SUCCESS_DURATION_MS = 5000;

function notification(type, content) {
    const banner = el('div', {
        class: `notification notification--${type}`,
        role: type === 'error' ? 'alert' : 'status',
    },
    content,
    el('button', {
        type: 'button',
        class: 'notification__close',
        'aria-label': 'Fermer le message',
        onClick: () => banner.remove(),
    }, '×'));
    if (type === 'success') {
        setTimeout(() => banner.remove(), SUCCESS_DURATION_MS);
    }
    return banner;
}

// Message pour l'écran suivant : une variable suffit, le routeur par hash ne recharge jamais la page.
let pendingNotice = null;

/**
 * @param {'success' | 'error'} type
 * @param {string} message
 */
export function setNotice(type, message) {
    pendingNotice = { type, message };
}

/**
 * Affiche en haut du conteneur le message laissé par setNotice(), une seule fois.
 * @param {HTMLElement} container
 */
export function showPendingNotice(container) {
    if (pendingNotice === null) {
        return;
    }
    const { type, message } = pendingNotice;
    pendingNotice = null;
    showNotice(container, type, message);
}

/**
 * Affiche tout de suite un message en haut du conteneur (ex. « Liste copiée. », D19), annoncé aux
 * lecteurs d'écran. Remplace le message du même type déjà affiché : deux clics n'empilent rien.
 * @param {HTMLElement} container
 * @param {'success' | 'error'} type
 * @param {string} message
 */
export function showNotice(container, type, message) {
    container.querySelectorAll(`:scope > .notification--${type}`).forEach((node) => node.remove());
    const text = el('p');
    container.prepend(notification(type, text));
    // Région live insérée vide puis remplie : déjà pleine, beaucoup de lecteurs d'écran ne la lisent pas.
    setTimeout(() => {
        text.textContent = message;
    }, 100);
}

/**
 * Cycle de vie commun des fenêtres modales (confirmation, choix de recette) : <dialog> natif ouvert
 * en modal, donc le focus reste dedans et Échap ferme ; un retour arrière du navigateur ferme aussi.
 * À la fermeture, la fenêtre est retirée et le focus rendu au bouton d'ouverture (s'il existe encore).
 * @param {HTMLDialogElement} dialog
 * @param {HTMLElement | null} initialFocus
 * @returns {Promise<void>} résolue à la fermeture (dialog.returnValue reste lisible)
 */
export function openModal(dialog, initialFocus) {
    const opener = document.activeElement;
    const cancelOnNavigation = () => dialog.close();

    return new Promise((resolve) => {
        dialog.addEventListener('close', () => {
            window.removeEventListener('hashchange', cancelOnNavigation);
            dialog.remove();
            if (opener instanceof HTMLElement && opener.isConnected) {
                opener.focus();
            }
            resolve();
        }, { once: true });
        window.addEventListener('hashchange', cancelOnNavigation);
        document.body.append(dialog);
        dialog.showModal();
        initialFocus?.focus();
    });
}

/**
 * Fenêtre de confirmation (voir openModal). Le focus part sur « Annuler » : un appui sur Entrée
 * ne confirme pas par mégarde.
 * confirmLabel null : fenêtre d'information (action impossible), un seul bouton « Fermer ».
 * @param {{ title: string, body: (Node | string | false)[], confirmLabel: string | null }} options
 * @returns {Promise<boolean>} true seulement si l'utilisateur confirme
 */
export async function confirmDialog({ title, body, confirmLabel }) {
    const cancelButton = el('button', { type: 'submit', value: 'cancel', class: 'button button--outline' },
        confirmLabel === null ? 'Fermer' : 'Annuler');
    // method="dialog" : le bouton cliqué ferme la fenêtre et donne sa value à dialog.returnValue.
    const dialog = el('dialog', {
        class: 'dialog', 'aria-labelledby': 'dialog-title', 'aria-describedby': 'dialog-body',
    },
        el('form', { method: 'dialog' },
            el('h2', { id: 'dialog-title' }, title),
            el('div', { class: 'dialog__body', id: 'dialog-body' }, body),
            el('div', { class: 'dialog__actions' },
                cancelButton,
                confirmLabel !== null
                    && el('button', { type: 'submit', value: 'confirm', class: 'button button--danger' }, confirmLabel),
            ),
        ),
    );

    await openModal(dialog, cancelButton);
    return dialog.returnValue === 'confirm';
}

/**
 * Affiche chaque erreur sous le champ de même `name` dans le formulaire.
 * Les erreurs sans champ correspondant vont dans le bandeau du formulaire.
 */
export function showFieldErrors(form, errors) {
    clearErrors(form);
    const withoutField = {};

    for (const [name, message] of Object.entries(errors ?? {})) {
        let field = form.elements.namedItem(name);
        if (field instanceof RadioNodeList) {
            field = field[0] ?? null;
        }
        if (!(field instanceof HTMLElement)) {
            withoutField[name] = message;
            continue;
        }

        showFieldError(field, name, message);
    }

    showErrors(form, withoutField);
}

/**
 * Marque un champ invalide et pose son message juste dessous (aria-invalid, aria-describedby).
 * Pour un champ hors <form> (recherche de recettes, D17) ; `name` sert à l'id du message.
 * Le message est retiré par clearErrors() du conteneur.
 */
export function showFieldError(field, name, message) {
    const messageId = `${ERROR_ID_PREFIX}${name}`;
    const existingHelp = field.getAttribute('aria-describedby');
    field.setAttribute('aria-invalid', 'true');
    field.setAttribute('aria-describedby', existingHelp ? `${existingHelp} ${messageId}` : messageId);
    field.after(el('p', { class: 'field-error', id: messageId }, String(message)));
}

const EURO_FORMAT = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });

/**
 * Centimes entiers → « 12,34 € » (espaces insécables, comme le veut fr-FR).
 * Valeur non entière : arrondie une seule fois ici. null / non numérique : « — ».
 */
export function formatEuros(cents) {
    if (typeof cents !== 'number' || !Number.isFinite(cents)) {
        return '—';
    }
    return EURO_FORMAT.format(Math.round(cents) / 100);
}

/**
 * Image locale de frontend/img/ (D12), décorative : le nom est toujours écrit à côté, d'où alt="".
 * Les plats passent par l'API (photoUrl() de recipe.js, D21) : seuls les ingrédients restent ici.
 * @param {'ingredients'} folder
 * @param {string} file nom venu de la base (CHECK : nom simple), encodé par précaution
 * @param {Object} attributes attributs de el(), dont onError : le repli si l'image ne charge pas
 * @returns {HTMLImageElement}
 */
export function localImage(folder, file, attributes) {
    return el('img', { src: `/img/${folder}/${encodeURIComponent(file)}`, alt: '', loading: 'lazy', ...attributes });
}
