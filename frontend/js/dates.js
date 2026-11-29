// Dates « AAAA-MM-JJ » de l'API, lues à minuit UTC et formatées en UTC : le fuseau du navigateur ne décale jamais le jour.
// (Mêmes règles que planningView.js, qui pourra s'en servir une fois #14 mergée, pour éviter un conflit.)

const DAY_MONTH = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', timeZone: 'UTC' });

/** @param {string} isoDate @returns {Date} */
const toDate = (isoDate) => new Date(`${isoDate}T00:00:00Z`);

// Typographie française : « 1er décembre », Intl écrit « 1 décembre ».
const dayNumber = (date) => (date.getUTCDate() === 1 ? '1er' : String(date.getUTCDate()));
const dayMonth = (date) => `${dayNumber(date)} ${DAY_MONTH.formatToParts(date).find((part) => part.type === 'month').value}`;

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
