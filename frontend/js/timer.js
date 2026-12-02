// Minuteur du mode cuisine (D21, #69), sans DOM : testable avec Node.
// Le temps restant est toujours recalculé à partir de l'heure de fin (Date.now()) : un compteur
// décrémenté par setInterval prendrait du retard quand le navigateur ralentit un onglet en arrière-plan.

// Fréquence d'affichage seulement : la justesse vient de l'heure de fin, pas du nombre de ticks.
const TICK_MS = 250;

/**
 * @param {{ onTick: (remainingMs: number) => void, onEnd: () => void }} callbacks
 *   onTick : à chaque affichage (et à chaque changement d'état) ; onEnd : une seule fois, à 0
 * @returns {{ start: (durationMs: number) => void, pause: () => void, resume: () => void,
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
        pause() {
            if (endTime === null) {
                return;
            }
            stopTicking();
            remainingMs = Math.max(0, endTime - Date.now());
            endTime = null;
            onTick(remainingMs);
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
