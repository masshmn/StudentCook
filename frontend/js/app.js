import { startRouter } from './router.js';
import * as homeView from './views/homeView.js';
import * as recipesView from './views/recipesView.js';
import * as recipeDetailView from './views/recipeDetailView.js';
import * as recipeFormView from './views/recipeFormView.js';
import * as planningView from './views/planningView.js';
import * as shoppingView from './views/shoppingView.js';
import * as ingredientsView from './views/ingredientsView.js';
import * as notFoundView from './views/notFoundView.js';

const routes = [
    { pattern: 'home', view: homeView },
    { pattern: 'recipes', view: recipesView },
    { pattern: 'recipes/new', view: recipeFormView },
    { pattern: 'recipes/:id', view: recipeDetailView },
    { pattern: 'recipes/:id/edit', view: recipeFormView },
    { pattern: 'planning', view: planningView },
    { pattern: 'shopping', view: shoppingView },
    { pattern: 'ingredients', view: ingredientsView },
];

startRouter({
    container: document.getElementById('app'),
    routes,
    notFoundView,
    defaultRoute: 'home',
});
