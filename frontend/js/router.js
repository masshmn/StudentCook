// Routeur par hash : #/recipes, #/recipes/12, #/planning?view=month… Affiche la vue sans rechargement.
import { showErrors } from './dom.js';
import { ApiError } from './api.js';

const POSITIVE_INTEGER = /^[1-9][0-9]*$/;

/** « #/recipes/12/ » → ['recipes', '12'] ; null si l'encodage est invalide. */
function readSegments(hash) {
    const path = hash.replace(/^#\/?/, '').replace(/\/+$/, '');
    if (path === '') {
        return [];
    }
    try {
        return path.split('/').map(decodeURIComponent);
    } catch {
        return null; // ex. « #/%E0 »
    }
}

/** Compare les segments à un motif (« recipes/:id ») ; renvoie les paramètres ou null. */
function match(pattern, segments) {
    const parts = pattern.split('/');
    if (parts.length !== segments.length) {
        return null;
    }
    const params = {};
    for (let i = 0; i < parts.length; i++) {
        if (parts[i] === ':id') {
            const id = Number(segments[i]);
            if (!POSITIVE_INTEGER.test(segments[i]) || !Number.isSafeInteger(id)) {
                return null;
            }
            params.id = id;
        } else if (parts[i] !== segments[i]) {
            return null;
        }
    }
    return params;
}

/** Allume le lien du menu dont le premier segment correspond (null = aucun). */
function markActiveLink(firstSegment) {
    document.querySelectorAll('nav a[href^="#/"]').forEach((link) => {
        const linkSegment = link.getAttribute('href').replace(/^#\//, '').split('/')[0];
        // aria-current est la seule marque de l'état actif (le CSS s'appuie dessus).
        if (firstSegment !== null && linkSegment === firstSegment) {
            link.setAttribute('aria-current', 'page');
        } else {
            link.removeAttribute('aria-current');
        }
    });
}

const SITE_NAME = 'Student Cook';
// En local, la plupart des écrans s'affichent avant : pas de flash de « Chargement… ».
const LOADING_DELAY_MS = 300;

/**
 * Un changement d'écran sans rechargement n'est pas annoncé par les lecteurs d'écran :
 * le titre de l'onglet suit le h1, et le focus y est placé (sauf au premier affichage,
 * pour ne pas sauter le menu à l'ouverture de l'appli).
 */
function announceScreen(zone, moveFocus) {
    const heading = zone.querySelector('h1');
    document.title = heading === null ? SITE_NAME : `${heading.textContent} · ${SITE_NAME}`;
    if (heading === null || !moveFocus) {
        return;
    }
    heading.setAttribute('tabindex', '-1');
    heading.focus();
}

/** Le lien d'évitement ne peut pas viser « #app » : le routeur le lirait comme un écran inconnu. */
function setupSkipLink(container) {
    document.querySelector('.skip-link')?.addEventListener('click', (event) => {
        event.preventDefault();
        const target = container.querySelector('h1') ?? container;
        target.setAttribute('tabindex', '-1');
        target.focus();
    });
}

/**
 * routes : [{ pattern: 'recipes/:id', view: { render(container, params) } }]
 * params.query : paramètres après « ? » (URLSearchParams), lus par la vue qui en a besoin (Planning, #14).
 * defaultRoute : cible quand le hash est vide (« / » ou « #/ »)
 */
export function startRouter({ container, routes, notFoundView, defaultRoute }) {
    let isFirstScreen = true;

    async function navigate() {
        // « ? » ne fait pas partie du chemin : #/planning?view=month cherche la route « planning ».
        const queryStart = location.hash.indexOf('?');
        const path = queryStart === -1 ? location.hash : location.hash.slice(0, queryStart);
        const query = new URLSearchParams(queryStart === -1 ? '' : location.hash.slice(queryStart + 1));
        const segments = readSegments(path);

        if (segments !== null && segments.length === 0) {
            // replace : pas d'entrée parasite dans l'historique ; déclenche hashchange.
            location.replace(`#/${defaultRoute}`);
            return;
        }

        let view = notFoundView;
        let params = {};
        if (segments !== null) {
            for (const route of routes) {
                const found = match(route.pattern, segments);
                if (found !== null) {
                    view = route.view;
                    params = { ...found, query };
                    break;
                }
            }
        }

        markActiveLink(view === notFoundView ? null : (segments?.[0] ?? null));

        // Chaque navigation a sa propre zone : si l'écran change pendant qu'une vue attend
        // une réponse de l'API, cette vue écrit dans une zone déjà retirée (rien ne s'affiche).
        const zone = document.createElement('div');
        zone.className = 'view-zone';
        // Hors de la zone : une vue qui vide son conteneur ne l'efface pas avant la fin.
        const loading = document.createElement('p');
        loading.className = 'loading';
        loading.textContent = 'Chargement…';
        loading.hidden = true;
        container.replaceChildren(loading, zone);
        zone.setAttribute('aria-busy', 'true');
        const moveFocus = !isFirstScreen;
        isFirstScreen = false;
        const loadingTimer = setTimeout(() => { loading.hidden = false; }, LOADING_DELAY_MS);
        window.scrollTo(0, 0);

        try {
            await view.render(zone, params);
        } catch (error) {
            console.error(error);
            // Erreur d'API (serveur injoignable, 500…) : son message est plus utile que le texte générique.
            const errors = error instanceof ApiError ? error.errors : { view: "Impossible d'afficher cet écran." };
            showErrors(zone, errors);
        } finally {
            clearTimeout(loadingTimer);
            loading.remove();
            zone.removeAttribute('aria-busy');
        }

        // Un autre écran a été demandé pendant le chargement : il annoncera le sien.
        if (zone.isConnected) {
            announceScreen(zone, moveFocus);
        }
    }

    setupSkipLink(container);
    window.addEventListener('hashchange', navigate);
    navigate();
}
