// Routeur par hash : #/recipes, #/recipes/12… Affiche la vue sans rechargement.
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

/**
 * routes : [{ pattern: 'recipes/:id', view: { render(container, params) } }]
 * defaultRoute : cible quand le hash est vide (« / » ou « #/ »)
 */
export function startRouter({ container, routes, notFoundView, defaultRoute }) {
    async function navigate() {
        const segments = readSegments(location.hash);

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
                    params = found;
                    break;
                }
            }
        }

        markActiveLink(view === notFoundView ? null : (segments?.[0] ?? null));

        // Chaque navigation a sa propre zone : si l'écran change pendant qu'une vue attend
        // une réponse de l'API, cette vue écrit dans une zone déjà retirée (rien ne s'affiche).
        const zone = document.createElement('div');
        zone.className = 'view-zone';
        container.replaceChildren(zone);
        window.scrollTo(0, 0);

        try {
            await view.render(zone, params);
        } catch (error) {
            console.error(error);
            // Erreur d'API (serveur injoignable, 500…) : son message est plus utile que le texte générique.
            const errors = error instanceof ApiError ? error.errors : { view: "Impossible d'afficher cet écran." };
            showErrors(zone, errors);
        }
    }

    window.addEventListener('hashchange', navigate);
    navigate();
}
