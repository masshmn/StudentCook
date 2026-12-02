// Seul fichier du front autorisé à appeler fetch.

const PREFIX = '/api';

/** Erreur d'appel à l'API : le front affiche `errors` tel quel (format { champ: message }). */
export class ApiError extends Error {
    /**
     * @param {number} status code HTTP, 0 si le serveur est injoignable
     * @param {Record<string, string>} errors
     */
    constructor(status, errors) {
        super(Object.values(errors).join(' '));
        this.name = 'ApiError';
        this.status = status;
        this.errors = errors;
    }
}

const NETWORK_ERROR = { network: 'Serveur injoignable.' };
const SERVER_ERROR = { server: 'Erreur du serveur, réessayez.' };

function isErrorObject(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
        && Object.keys(value).length > 0;
}

async function request(method, path, body) {
    const options = { method, headers: { Accept: 'application/json' } };
    if (body instanceof Blob) {
        // Fichier envoyé tel quel (D21) : le serveur lit son type dans le contenu, pas dans l'en-tête.
        options.body = body;
    } else if (body !== undefined) {
        options.headers['Content-Type'] = 'application/json';
        options.body = JSON.stringify(body);
    }

    let response;
    try {
        response = await fetch(PREFIX + path, options);
    } catch {
        throw new ApiError(0, NETWORK_ERROR);
    }

    if (response.status === 204) {
        return null;
    }

    let data;
    try {
        data = await response.json();
    } catch {
        // Réponse vide ou non JSON (page HTML, erreur PHP…)
        throw new ApiError(response.status, SERVER_ERROR);
    }

    if (response.ok) {
        return data;
    }

    const errors = isErrorObject(data?.errors) ? data.errors : SERVER_ERROR;
    throw new ApiError(response.status, errors);
}

// Renvoient le JSON (null si 204) ou lèvent une ApiError. path sans /api : '/recipes/12'.

/** @param {string} path @returns {Promise<unknown>} */
export const get = (path) => request('GET', path);
/** @param {string} path @param {object} [body] @returns {Promise<unknown>} */
export const post = (path, body) => request('POST', path, body ?? {});
/** @param {string} path @param {object} [body] @returns {Promise<unknown>} */
export const put = (path, body) => request('PUT', path, body ?? {});
/** Envoie un fichier comme corps de la requête (photo d'une recette, D21). @param {string} path @param {File} file @returns {Promise<unknown>} */
export const putFile = (path, file) => request('PUT', path, file);
/** @param {string} path @returns {Promise<unknown>} */
export const remove = (path) => request('DELETE', path);
