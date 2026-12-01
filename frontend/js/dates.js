// Dates « AAAA-MM-JJ » de l'API, lues à minuit UTC et formatées en UTC : le fuseau du navigateur ne décale jamais le jour.

const DAY_MONTH = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const WEEKDAY = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', timeZone: 'UTC' });
const MONTH_YEAR = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' });

/** @param {string} isoDate @returns {Date} */
export const toDate = (isoDate) => new Date(`${isoDate}T00:00:00Z`);

// Typographie française : « 1er décembre », Intl écrit « 1 décembre ».
const dayNumber = (date) => (date.getUTCDate() === 1 ? '1er' : String(date.getUTCDate()));
const dayMonth = (date) => `${dayNumber(date)} ${DAY_MONTH.formatToParts(date).find((part) => part.type === 'month').value}`;
// Intl écrit jours et mois en minuscules ; en tête de phrase, la majuscule est attendue.
/** @param {string} text @returns {string} */
export const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);

const SHORT_WEEKDAY = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', timeZone: 'UTC' });

/**
 * « Mer. » : calendrier du mois et créneaux libres de l'Accueil (maquette).
 * @param {string} isoDate AAAA-MM-JJ
 * @returns {string}
 */
export const formatShortWeekday = (isoDate) => capitalize(SHORT_WEEKDAY.format(toDate(isoDate)));

/**
 * « Mardi 1er décembre » : en-têtes et libellés accessibles du planning.
 * @param {string} isoDate AAAA-MM-JJ
 * @returns {string}
 */
export function formatLongDay(isoDate) {
    const date = toDate(isoDate);
    return `${capitalize(WEEKDAY.format(date))} ${dayMonth(date)}`;
}

const SHORT_MONTH = new Intl.DateTimeFormat('fr-FR', { month: 'short', timeZone: 'UTC' });

/**
 * « Mer. 25 nov. » : liste des jours de « Ajouter au planning » (maquette de la fiche).
 * @param {string} isoDate AAAA-MM-JJ
 * @returns {string}
 */
export function formatShortDay(isoDate) {
    const date = toDate(isoDate);
    return `${formatShortWeekday(isoDate)} ${dayNumber(date)} ${SHORT_MONTH.format(date)}`;
}

/**
 * « Lundi 30 novembre · Midi » : titre de la fenêtre de choix (SPEC F3) et libellés accessibles
 * des créneaux (Planning et Accueil).
 * @param {string} isoDate AAAA-MM-JJ
 * @param {string} slot Midi ou Soir
 * @returns {string}
 */
export const slotLabel = (isoDate, slot) => `${formatLongDay(isoDate)} · ${slot}`;

/**
 * Intervalle de dates, bornes incluses : « 29 novembre », « 23 au 29 novembre »,
 * « 1er au 30 novembre », « 30 novembre au 6 décembre » (le mois n'est répété que s'il change).
 * @param {string} start AAAA-MM-JJ
 * @param {string} end AAAA-MM-JJ
 * @returns {string}
 */
export function formatDateRange(start, end) {
    const startDate = toDate(start);
    const endDate = toDate(end);
    if (start === end) {
        return dayMonth(startDate);
    }
    const from = startDate.getUTCMonth() === endDate.getUTCMonth() ? dayNumber(startDate) : dayMonth(startDate);
    return `${from} au ${dayMonth(endDate)}`;
}

/**
 * Période selon son type (liste de courses, maquette V1 ; vues Jour et Mois du planning) :
 * « Mardi 24 novembre 2026 », « Du 23 au 29 novembre », « Novembre 2026 ».
 * @param {{type: string, start: string, end: string}} period renvoyée par GET /api/shopping
 * @returns {string}
 */
export function formatPeriod(period) {
    const startDate = toDate(period.start);
    if (period.type === 'day') {
        return `${formatLongDay(period.start)} ${startDate.getUTCFullYear()}`;
    }
    if (period.type === 'month') {
        return capitalize(MONTH_YEAR.format(startDate));
    }
    return `Du ${formatDateRange(period.start, period.end)}`;
}

/**
 * Titre de la période du planning (SPEC F3) : « Dimanche 15 novembre 2026 », « Novembre 2026 »,
 * « Semaine du 16 au 22 novembre ». La SPEC ne met pas d'année à la semaine : elle est ajoutée
 * seulement si la semaine change d'année (« Semaine du 28 décembre 2026 au 3 janvier 2027 »)
 * ou n'est pas dans l'année en cours (« Semaine du 4 au 10 janvier 2027 »), sinon deux années
 * auraient le même titre (#14).
 * @param {{view: string, start: string, end: string, today: string}} period renvoyée par GET /api/planning
 * @returns {string}
 */
export function formatPlanningPeriod(period) {
    if (period.view !== 'week') {
        return formatPeriod({ type: period.view, start: period.start, end: period.end });
    }
    const startYear = toDate(period.start).getUTCFullYear();
    const endYear = toDate(period.end).getUTCFullYear();
    if (startYear !== endYear) {
        const from = `${dayMonth(toDate(period.start))} ${startYear}`;
        return `Semaine du ${from} au ${dayMonth(toDate(period.end))} ${endYear}`;
    }
    const year = startYear === toDate(period.today).getUTCFullYear() ? '' : ` ${startYear}`;
    return `Semaine du ${formatDateRange(period.start, period.end)}${year}`;
}
