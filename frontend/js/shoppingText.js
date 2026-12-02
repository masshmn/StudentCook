// Liste de courses en texte brut (D18, #70) : à coller dans un message.
// Aucun accès au DOM (testable sans navigateur) et aucune formule : on reprend la réponse de
// GET /api/shopping et les fonctions d'affichage de l'écran, pour que le texte ne diverge jamais.
import { formatPeriod } from './dates.js';
import { formatEuros } from './dom.js';
import { groupByAisle } from './ingredientCatalog.js';
import { formatQuantity } from './recipe.js';

/**
 * Titre avec la période, un bloc par rayon (ordre de l'écran), une ligne « - quantité unité nom »
 * par ingrédient, « (pris) » après un article coché, puis le total estimé en dernière ligne.
 * @param {{ period: Record<string, string>, meal_count: number, items: Array<Record<string, unknown>>,
 *   total_cents: number }} shopping réponse de GET /api/shopping
 * @returns {string}
 */
export function shoppingText(shopping) {
    const lines = [`Liste de courses · ${formatPeriod(shopping.period)} · ${shopping.meal_count} repas`];
    for (const [aisle, items] of groupByAisle(shopping.items)) {
        lines.push('', aisle);
        for (const item of items) {
            lines.push(`- ${formatQuantity(item)} ${item.name}${item.checked ? ' (pris)' : ''}`);
        }
    }
    lines.push('', `Total estimé : ${formatEuros(shopping.total_cents)}`);
    return lines.join('\n');
}
