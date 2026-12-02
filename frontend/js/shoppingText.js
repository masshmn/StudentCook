// Liste de courses en texte brut (D19, #70) : à coller dans un message.
// Aucun accès au DOM (testable sans navigateur) et aucune formule : on reprend la réponse de
// GET /api/shopping et les fonctions d'affichage de l'écran, pour que le texte ne diverge jamais.
import { formatPeriod } from './dates.js';
import { formatEuros } from './dom.js';
import { groupByAisle } from './ingredientCatalog.js';
import { formatQuantity } from './recipe.js';

/**
 * « Du 30 novembre au 6 décembre · 3 repas » : sous-titre de l'écran Courses et titre du texte copié.
 * « repas » est invariable : « 1 repas », « 9 repas » (D14).
 * @param {{ period: Record<string, string>, meal_count: number }} shopping réponse de GET /api/shopping
 * @returns {string}
 */
export const periodLabel = (shopping) => `${formatPeriod(shopping.period)} · ${shopping.meal_count} repas`;

/**
 * Titre avec la période, un bloc par rayon (ordre de l'écran), une ligne « - quantité unité nom »
 * par ingrédient, « (pris) » après un article coché, puis le total estimé en dernière ligne.
 * @param {{ period: Record<string, string>, meal_count: number, items: Array<Record<string, unknown>>,
 *   total_cents: number }} shopping réponse de GET /api/shopping
 * @returns {string}
 */
export function shoppingText(shopping) {
    const lines = [`Liste de courses · ${periodLabel(shopping)}`];
    for (const [aisle, items] of groupByAisle(shopping.items)) {
        lines.push('', aisle);
        for (const item of items) {
            lines.push(`- ${formatQuantity(item)} ${item.name}${item.checked ? ' (pris)' : ''}`);
        }
    }
    lines.push('', `Total estimé : ${formatEuros(shopping.total_cents)}`);
    return lines.join('\n');
}
