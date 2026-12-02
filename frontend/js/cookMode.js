// Mode cuisine (D22, #69) : les étapes une à une en grand, les ingrédients et un minuteur, dans une
// fenêtre plein écran ouverte par-dessus la fiche. La recette est celle que la fiche a déjà chargée :
// aucun appel serveur, et la fiche est retrouvée telle quelle en quittant (cycle de vie : openModal).
import { clearErrors, el, openModal, showFieldError } from './dom.js';
import { formatQuantity, formatServings } from './recipe.js';
import { createTimer, formatTimer } from './timer.js';

const MAX_MINUTES = 99;
const MAX_SECONDS = 59;
const DURATION_ERROR = 'Durée invalide : de 1 s à 99 min 59 s.';

/** Entier entre 0 et max, sinon null ; champ vide : 0. « 1e » donne une valeur vide mais badInput : null. */
function readWholeNumber(input, max) {
    if (input.validity.badInput) {
        return null;
    }
    const value = input.value.trim() === '' ? 0 : Number(input.value);
    return Number.isInteger(value) && value >= 0 && value <= max ? value : null;
}

/**
 * Trois bips courts produits par le navigateur (aucun fichier son). Le contexte audio a été créé au
 * clic sur « Démarrer » : sans action de l'utilisateur, les navigateurs le gardent muet.
 * @param {AudioContext | null} audio
 */
function beep(audio) {
    if (audio === null) {
        return;
    }
    try {
        for (let index = 0; index < 3; index++) {
            const start = audio.currentTime + index * 0.4;
            const oscillator = audio.createOscillator();
            const gain = audio.createGain();
            oscillator.frequency.value = 880;
            gain.gain.value = 0.2;
            oscillator.connect(gain).connect(audio.destination);
            oscillator.start(start);
            oscillator.stop(start + 0.25);
        }
    } catch {
        // Son impossible : le signal visible suffit (D22).
    }
}

/** Minuteur unique : durée, Démarrer / Pause / Reprendre, Remettre à zéro, signal de fin. */
function timerBox() {
    const minutesInput = el('input', {
        type: 'number', id: 'cook-minutes', name: 'minutes', min: 0, max: MAX_MINUTES, value: 5, inputmode: 'numeric',
    });
    const secondsInput = el('input', {
        type: 'number', id: 'cook-seconds', name: 'seconds', min: 0, max: MAX_SECONDS, value: 0, inputmode: 'numeric',
    });
    const display = el('output', { class: 'cook-timer__display', for: 'cook-minutes cook-seconds' }, '00:00');
    // Région live présente dès l'affichage : remplie à la fin, elle est annoncée.
    const message = el('p', { class: 'cook-timer__message', role: 'alert' });
    const primaryButton = el('button', { type: 'button', class: 'button' }, 'Démarrer');
    const resetButton = el('button', { type: 'button', class: 'button button--outline' }, 'Remettre à zéro');
    const box = el('section', { class: 'box cook-timer', 'aria-labelledby': 'cook-timer-title' },
        el('h3', { id: 'cook-timer-title' }, 'Minuteur'),
        el('div', { class: 'cook-timer__fields' },
            el('div', { class: 'field' }, el('label', { for: 'cook-minutes' }, 'Minutes'), minutesInput),
            el('div', { class: 'field' }, el('label', { for: 'cook-seconds' }, 'Secondes'), secondsInput),
        ),
        display,
        el('div', { class: 'cook-timer__actions' }, primaryButton, resetButton),
        message,
    );

    let audio = null;
    let isPaused = false;

    // Au repos, l'affichage reprend la durée saisie (« 05:00 ») plutôt qu'un « 00:00 » trompeur.
    function showChosenDuration() {
        const minutes = readWholeNumber(minutesInput, MAX_MINUTES);
        const seconds = readWholeNumber(secondsInput, MAX_SECONDS);
        if (minutes !== null && seconds !== null) {
            display.textContent = formatTimer((minutes * 60 + seconds) * 1000);
        }
    }
    const isIdle = () => !timer.isRunning() && !isPaused;
    [minutesInput, secondsInput].forEach((input) => input.addEventListener('input', () => {
        if (isIdle()) {
            showChosenDuration();
        }
    }));

    const timer = createTimer({
        onTick: (remainingMs) => {
            display.textContent = formatTimer(remainingMs);
        },
        onEnd: () => {
            primaryButton.textContent = 'Démarrer';
            box.classList.add('cook-timer--done');
            message.textContent = 'Temps écoulé !';
            beep(audio);
        },
    });

    function clearEnd() {
        box.classList.remove('cook-timer--done');
        message.textContent = '';
    }

    primaryButton.addEventListener('click', () => {
        if (timer.isRunning()) {
            // pause() refuse quand le temps est écoulé : la fin vient d'être signalée (onEnd), rien à mettre en pause.
            if (timer.pause()) {
                isPaused = true;
                primaryButton.textContent = 'Reprendre';
            }
            return;
        }
        clearEnd();
        if (isPaused) {
            isPaused = false;
            timer.resume();
            primaryButton.textContent = 'Pause';
            return;
        }
        clearErrors(box);
        const minutes = readWholeNumber(minutesInput, MAX_MINUTES);
        const seconds = readWholeNumber(secondsInput, MAX_SECONDS);
        if (minutes === null || seconds === null || minutes * 60 + seconds === 0) {
            showFieldError(minutesInput, 'cook-duration', DURATION_ERROR);
            return;
        }
        // Créé ici, pendant le clic : c'est la seule façon d'avoir le droit de jouer le bip à la fin.
        const AudioContextClass = window.AudioContext ?? window.webkitAudioContext;
        if (audio === null && AudioContextClass !== undefined) {
            try {
                audio = new AudioContextClass();
            } catch {
                audio = null;
            }
        }
        audio?.resume().catch(() => {});
        timer.start((minutes * 60 + seconds) * 1000);
        primaryButton.textContent = 'Pause';
    });

    resetButton.addEventListener('click', () => {
        timer.reset();
        isPaused = false;
        clearEnd();
        clearErrors(box);
        primaryButton.textContent = 'Démarrer';
        showChosenDuration();
    });

    showChosenDuration();

    return {
        element: box,
        // En quittant : plus de tick ni de bip, contexte audio fermé.
        dispose() {
            timer.dispose();
            audio?.close().catch(() => {});
        },
    };
}

/**
 * Garde l'écran allumé tant que la fenêtre est ouverte, si le navigateur le permet (D22).
 * Le navigateur rend le verrou dès que la page est cachée (autre onglet, téléphone verrouillé) :
 * il est redemandé quand elle redevient visible.
 * @returns {() => void} libère le verrou (sans effet s'il n'a pas été obtenu)
 */
function keepScreenOn() {
    let lock = null;
    let released = false;

    function request() {
        navigator.wakeLock?.request('screen')
            .then((obtained) => {
                lock = obtained;
                // Fenêtre déjà fermée pendant la demande : on rend le verrou tout de suite.
                if (released) {
                    lock.release().catch(() => {});
                }
            })
            .catch(() => {}); // refusé (batterie faible, onglet caché…) : rien à faire
    }

    function onVisibilityChange() {
        if (document.visibilityState === 'visible' && !released) {
            request();
        }
    }

    request();
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
        released = true;
        document.removeEventListener('visibilitychange', onVisibilityChange);
        lock?.release().catch(() => {});
    };
}

/**
 * Ouvre le mode cuisine et attend sa fermeture (« Quitter », Échap, « Terminer » ou changement d'écran).
 * @param {{ name: string, servings: number, steps: { description: string }[],
 *   ingredients: { name: string, unit: string, quantity: number }[] }} recipe recette déjà chargée par la fiche
 * @returns {Promise<void>}
 */
export async function openCookMode(recipe) {
    const steps = recipe.steps;
    let index = 0;

    const progress = el('p', { class: 'cook-mode__progress' });
    const stepText = el('p', { class: 'cook-mode__text' });
    const previousButton = el('button', { type: 'button', class: 'button button--outline' }, '← Précédent');
    const nextButton = el('button', { type: 'button', class: 'button button--tomato' });
    const timer = timerBox();

    const dialog = el('dialog', { class: 'cook-mode', 'aria-labelledby': 'cook-title' },
        el('div', { class: 'cook-mode__header' },
            el('div', {},
                el('p', { class: 'cook-mode__eyebrow' }, 'Mode cuisine'),
                el('h2', { id: 'cook-title' }, recipe.name),
            ),
            el('button', { type: 'button', class: 'button button--outline', onClick: () => dialog.close() }, 'Quitter'),
        ),
        el('div', { class: 'cook-mode__layout' },
            // aria-live : le changement d'étape est lu, sans déplacer le focus des boutons.
            el('section', { class: 'cook-mode__step', 'aria-live': 'polite' },
                progress,
                stepText,
            ),
            el('div', { class: 'cook-mode__tools' },
                el('details', { class: 'box cook-mode__ingredients' },
                    el('summary', {}, `Ingrédients · pour ${formatServings(recipe.servings)}`),
                    el('ul', {}, recipe.ingredients.map((ingredient) => el('li', {},
                        el('span', {}, ingredient.name),
                        el('span', { class: 'cook-mode__quantity' }, formatQuantity(ingredient)),
                    ))),
                ),
                timer.element,
            ),
        ),
        el('div', { class: 'cook-mode__nav' }, previousButton, nextButton),
    );

    function showStep(newIndex) {
        index = newIndex;
        const isLast = index === steps.length - 1;
        progress.textContent = `Étape ${index + 1} sur ${steps.length}`;
        stepText.textContent = steps[index].description;
        // Bouton désactivé qui avait le focus : il le perdrait, on le passe à « Suivant ».
        if (index === 0 && document.activeElement === previousButton) {
            nextButton.focus();
        }
        previousButton.disabled = index === 0;
        nextButton.textContent = isLast ? 'Terminer ✓' : 'Suivant →';
    }

    previousButton.addEventListener('click', () => showStep(Math.max(0, index - 1)));
    nextButton.addEventListener('click', () => {
        if (index === steps.length - 1) {
            dialog.close();
            return;
        }
        showStep(index + 1);
    });

    dialog.addEventListener('keydown', (event) => {
        // Dans les champs du minuteur, les flèches gardent leur rôle (curseur, valeur).
        if (event.target instanceof HTMLInputElement) {
            return;
        }
        if (event.key === 'ArrowLeft' && index > 0) {
            event.preventDefault();
            showStep(index - 1);
        } else if (event.key === 'ArrowRight' && index < steps.length - 1) {
            event.preventDefault();
            showStep(index + 1);
        }
    });

    showStep(0);
    const releaseScreen = keepScreenOn();
    try {
        await openModal(dialog, nextButton);
    } finally {
        timer.dispose();
        releaseScreen();
    }
}
