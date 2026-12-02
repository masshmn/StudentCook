// Minuteur du mode cuisine (D22, #69), sans DOM : testable avec Node.
// Le temps restant est toujours recalculé à partir de l'heure de fin (Date.now()) : un compteur
// décrémenté par setInterval prendrait du retard quand le navigateur ralentit un onglet en arrière-plan.

// Fréquence d'affichage seulement : la justesse vient de l'heure de fin, pas du nombre de ticks.
const TICK_MS = 250;

/**
 * @param {{ onTick: (remainingMs: number) => void, onEnd: () => void }} callbacks
 *   onTick : à chaque affichage (et à chaque changement d'état) ; onEnd : une seule fois, à 0
 * @returns {{ start: (durationMs: number) => void, pause: () => boolean, resume: () => void,
 *   reset: () => void, dispose: () => void, isRunning: () => boolean }}
 */
export function createTimer({ onTick, onEnd }) {
    let endTime = null; // en marche : heure de fin
    let remainingMs = 0; // en pause : temps restant figé
    let intervalId = null;

    const stopTicking = () => {
        clearInterval(intervalId);
        intervalId = null;
    };

    function tick() {
        const remaining = Math.max(0, endTime - Date.now());
        onTick(remaining);
        if (remaining === 0) {
            stopTicking();
            endTime = null;
            remainingMs = 0;
            onEnd();
        }
    }

    function run(durationMs) {
        stopTicking();
        endTime = Date.now() + durationMs;
        intervalId = setInterval(tick, TICK_MS);
        tick();
    }

    return {
        start: run,
        // false si rien n'a été mis en pause : arrêté, ou déjà à 0 (la fin est alors signalée tout de suite,
        // sinon une pause entre deux ticks figerait un minuteur à 0 sans jamais appeler onEnd).
        pause() {
            if (endTime === null) {
                return false;
            }
            // Lu une seule fois : relu après le test, il pourrait être passé à 0 entre-temps.
            const remaining = endTime - Date.now();
            if (remaining <= 0) {
                tick();
                return false;
            }
            stopTicking();
            remainingMs = remaining;
            endTime = null;
            onTick(remainingMs);
            return true;
        },
        resume() {
            if (endTime === null && remainingMs > 0) {
                run(remainingMs);
            }
        },
        reset() {
            stopTicking();
            endTime = null;
            remainingMs = 0;
            onTick(0);
        },
        // En quittant le mode cuisine : plus aucun appel ensuite (rien ne sonne sur un autre écran).
        dispose() {
            stopTicking();
            endTime = null;
            remainingMs = 0;
        },
        isRunning: () => endTime !== null,
    };
}

/**
 * Temps restant → « 04:59 » (minutes sur deux chiffres au moins). Arrondi au supérieur :
 * « 00:01 » reste affiché jusqu'à la fin, « 00:00 » n'apparaît qu'à la fin.
 * @param {number} ms
 * @returns {string}
 */
export function formatTimer(ms) {
    const totalSeconds = Math.ceil(Math.max(0, ms) / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
