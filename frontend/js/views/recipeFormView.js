// Formulaire de création (#/recipes/new). La modification (#/recipes/{id}/edit) est à venir.
// Aucune règle n'est vérifiée ici : le serveur valide tout et renvoie un message par champ.
import { get, post, ApiError } from '../api.js';
import { groupByAisle } from '../ingredientCatalog.js';
import { el, showErrors, showFieldErrors, clearErrors } from '../dom.js';
import { DIETS, backButton, quantityUnit } from '../recipe.js';

const NO_UNIT = '—';
const INTEGER_ATTRIBUTES = { type: 'number', min: '1', step: '1', inputmode: 'numeric' };

/** Champ vide → null ; sinon le nombre tel quel (1,5 ou -2 sont envoyés et refusés par le serveur). */
function readNumber(value) {
    return value.trim() === '' ? null : Number(value);
}

function createField(id, label, input) {
    return el('div', { class: 'field' }, el('label', { for: id }, label), input);
}

function createIntegerField(id, name, label) {
    return createField(id, label,
        el('input', { id, name, ...INTEGER_ATTRIBUTES }));
}

function createRemoveButton(row, label) {
    return el('button', {
        type: 'button',
        class: 'remove-button',
        'aria-label': label,
        onClick: () => row.remove(),
    }, '×');
}

/** Liste déroulante construite une fois, puis clonée pour chaque ligne ; l'unité est posée sur chaque option. */
function createSelectTemplate(aisles) {
    return el('select', { 'aria-label': 'Ingrédient' },
        el('option', { value: '' }, 'Choisir dans le référentiel…'),
        [...aisles].map(([aisle, aisleIngredients]) => el('optgroup', { label: aisle },
            aisleIngredients.map((ingredient) => el('option', {
                value: ingredient.id,
                dataset: { unit: ingredient.unit },
            }, ingredient.name)),
        )),
    );
}

function createIngredientRow(selectTemplate) {
    const unit = el('span', { class: 'ingredient-input__unit' }, NO_UNIT);
    const select = selectTemplate.cloneNode(true);
    select.addEventListener('change', () => {
        // L'option vide n'a pas d'unité.
        const priceUnit = select.selectedOptions[0]?.dataset.unit;
        unit.textContent = priceUnit === undefined ? NO_UNIT : quantityUnit(priceUnit);
    });
    const quantity = el('input', { ...INTEGER_ATTRIBUTES, 'aria-label': 'Quantité' });

    const row = el('li', { class: 'ingredient-input' }, select, quantity, unit);
    row.append(createRemoveButton(row, 'Retirer cet ingrédient'));
    return row;
}

/** Le champ grandit avec son texte (retour à la ligne) au lieu d'afficher une barre de défilement. */
function adjustHeight(textarea) {
    textarea.style.height = 'auto';
    // scrollHeight ne compte pas les bordures : on les ajoute (box-sizing: border-box).
    textarea.style.height = `${textarea.scrollHeight + textarea.offsetHeight - textarea.clientHeight}px`;
}

// Le numéro dans le rond vient d'un compteur CSS : il se met à jour seul quand on retire une étape.
function createStepRow() {
    const row = el('li', { class: 'step-input' },
        el('textarea', {
            rows: '1', maxlength: '1000', 'aria-label': 'Étape',
            onInput: (event) => adjustHeight(event.target),
        }),
    );
    row.append(createRemoveButton(row, 'Retirer cette étape'));
    return row;
}

function createAddButton(text, onAdd) {
    return el('button', { type: 'button', class: 'button button--outline button--small', onClick: onAdd }, text);
}

/** Corps de POST /api/recipes, lu tel quel dans le formulaire. */
function readRecipe(form, ingredientList, stepList) {
    const fields = form.elements;
    const recipe = {
        name: fields.namedItem('name').value,
        prep_time: readNumber(fields.namedItem('prep_time').value),
        servings: readNumber(fields.namedItem('servings').value),
        ingredients: [...ingredientList.children].map((row) => ({
            ingredient_id: readNumber(row.querySelector('select').value),
            quantity: readNumber(row.querySelector('input').value),
        })),
        steps: [...stepList.children].map((row) => row.querySelector('textarea').value),
    };
    for (const diet of DIETS) {
        recipe[diet.field] = fields.namedItem(diet.field).checked;
    }
    return recipe;
}

function createHeader(title) {
    return el('div', { class: 'screen-header' },
        backButton(),
        el('h1', {}, title),
    );
}

/**
 * @param {HTMLElement} container
 * @param {{ id?: number }} params paramètres de l'URL (id absent pour une création)
 */
export async function render(container, params) {
    if (params.id !== undefined) {
        container.append(
            createHeader(`Modifier la recette n° ${params.id}`),
            el('p', { class: 'coming-soon' }, 'Fonctionnalité à venir.'),
        );
        return;
    }

    container.append(createHeader('Nouvelle recette'));

    let ingredients;
    try {
        ingredients = await get('/ingredients');
    } catch (error) {
        if (!(error instanceof ApiError)) {
            throw error;
        }
        showErrors(container, error.errors);
        return;
    }
    if (!Array.isArray(ingredients) || ingredients.length === 0) {
        container.append(el('div', { class: 'empty-state' },
            el('p', {}, 'Aucun ingrédient dans le référentiel : impossible de créer une recette.'),
        ));
        return;
    }

    const selectTemplate = createSelectTemplate(groupByAisle(ingredients));

    const ingredientList = el('ul', { class: 'ingredient-list' }, createIngredientRow(selectTemplate));
    const stepList = el('ol', { class: 'step-list' }, createStepRow());
    const saveButton = el('button', { type: 'submit', class: 'button button--tomato' }, 'Enregistrer la recette');

    // name sur les fieldsets : showFieldErrors y rattache les erreurs diets / ingredients / steps.
    const main = el('div', { class: 'recipe-form__main' },
        el('div', { class: 'box recipe-form__identity' },
            createField('recipe-name', 'Nom de la recette',
                el('input', {
                    id: 'recipe-name', name: 'name', type: 'text', maxlength: '100',
                    autocomplete: 'off', placeholder: 'Ex. : Pâtes carbonara',
                })),
            createIntegerField('recipe-prep-time', 'prep_time', 'Temps (min)'),
            createIntegerField('recipe-servings', 'servings', 'Portions'),
        ),
        el('fieldset', { class: 'box', name: 'diets' },
            el('legend', {}, 'Régimes'),
            el('div', { class: 'badge-list checkbox-list' }, DIETS.map((diet) => el('label', { class: 'checkbox' },
                el('input', { type: 'checkbox', name: diet.field }),
                diet.label,
            ))),
            el('span', { class: 'field__help' }, 'Une recette végane est aussi végétarienne.'),
        ),
        el('fieldset', { class: 'box', name: 'ingredients' },
            el('legend', {}, 'Ingrédients'),
            // En-têtes visuels : chaque champ de ligne a déjà son aria-label.
            el('div', { class: 'ingredient-input ingredient-input--header', 'aria-hidden': 'true' },
                el('span', {}, 'Ingrédient'),
                el('span', {}, 'Quantité'),
            ),
            ingredientList,
            createAddButton('+ Ajouter un ingrédient',
                () => ingredientList.append(createIngredientRow(selectTemplate))),
        ),
        el('fieldset', { class: 'box', name: 'steps' },
            el('legend', {}, 'Étapes'),
            // D7 : les quantités ne vivent que dans la liste d'ingrédients.
            el('span', { class: 'field__help' }, 'Une action par étape, sans quantités : « Cuire les pâtes ».'),
            stepList,
            createAddButton('+ Ajouter une étape', () => stepList.append(createStepRow())),
        ),
    );

    // Coût en direct écarté (option a) : il est calculé côté serveur et affiché sur la fiche.
    const panel = el('aside', { class: 'box recipe-form__panel' },
        el('p', { class: 'recipe-form__panel-title' }, 'Coût par portion'),
        el('p', { class: 'field__help' },
            'Calculé avec les prix du référentiel et affiché sur la fiche après l\'enregistrement. '
            + 'Quantités entières : grammes, millilitres ou pièces.'),
        saveButton,
        el('a', { class: 'button button--outline', href: '#/recipes' }, 'Annuler'),
    );

    const form = el('form', { novalidate: true },
        el('div', { class: 'recipe-form' }, main, panel),
    );

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        clearErrors(form);
        // Évite une double création si l'on clique deux fois pendant l'envoi.
        saveButton.disabled = true;
        try {
            const response = await post('/recipes', readRecipe(form, ingredientList, stepList));
            location.hash = `#/recipes/${response.id}`;
        } catch (error) {
            if (!(error instanceof ApiError)) {
                throw error;
            }
            showFieldErrors(form, error.errors);
            form.querySelector('[aria-invalid="true"], .notification--error')
                ?.scrollIntoView({ block: 'center' });
        } finally {
            saveButton.disabled = false;
        }
    });

    container.append(form);
}
