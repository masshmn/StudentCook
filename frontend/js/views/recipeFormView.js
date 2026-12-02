// Formulaire de création (#/recipes/new) et de modification (#/recipes/{id}/edit, pré-rempli).
// Aucune règle n'est vérifiée ici : le serveur valide tout et renvoie un message par champ.
import { get, post, put, putFile, remove, ApiError } from '../api.js';
import { INGREDIENT_SEARCH, countIngredients, formatUnitPrice, groupByAisle } from '../ingredientCatalog.js';
import { el, showErrors, showFieldErrors, clearErrors, formatEuros } from '../dom.js';
import { DIETS, backButton, photoUrl, quantityUnit, recipeNotFound } from '../recipe.js';
import { latestSearch, searchField, searchPath } from '../searchField.js';

const NO_UNIT = '—';
const CHOOSE_LABEL = 'Choisir dans le référentiel…';
const NO_MATCH = 'Aucun ingrédient ne correspond';
const INTEGER_ATTRIBUTES = { type: 'number', min: '1', step: '1', inputmode: 'numeric' };

/** Champ vide → null ; sinon le nombre tel quel (1,5 ou -2 sont envoyés et refusés par le serveur). */
function readNumber(value) {
    return value.trim() === '' ? null : Number(value);
}

function createField(id, label, input) {
    return el('div', { class: 'field' }, el('label', { for: id }, label), input);
}

/**
 * value : valeur de départ (modification), absente pour une création.
 * helpId : id d'une aide affichée ailleurs, lue avec le champ par les lecteurs d'écran ; absent → aucune.
 */
function createIntegerField(id, name, label, value, helpId) {
    return createField(id, label,
        el('input', { id, name, ...INTEGER_ATTRIBUTES, value, 'aria-describedby': helpId }));
}

function createRemoveButton(row, label) {
    return el('button', {
        type: 'button',
        class: 'remove-button',
        'aria-label': label,
        onClick: () => row.remove(),
    }, '×');
}

/** Options de la liste déroulante, groupées par rayon ; l'unité est posée sur chaque option. */
function createOptions(ingredients, emptyLabel) {
    return [
        el('option', { value: '' }, emptyLabel),
        ...[...groupByAisle(ingredients)].map(([aisle, aisleIngredients]) => el('optgroup', { label: aisle },
            aisleIngredients.map((ingredient) => el('option', {
                value: ingredient.id,
                dataset: { unit: ingredient.unit },
            // Le rayon est déjà le titre du groupe : seul le prix est ajouté (« Œufs (0,30 € / unité) »).
            }, `${ingredient.name} (${formatUnitPrice(ingredient)})`)),
        )),
    ];
}

/**
 * ingredients : tout le référentiel (ordre de l'API).
 * line : ligne de la recette modifiée ({ id, quantity } de GET /api/recipes/{id}) ; absente → ligne vide.
 */
function createIngredientRow(ingredients, line) {
    const unit = el('span', { class: 'ingredient-input__unit' }, NO_UNIT);
    const select = el('select', { 'aria-label': 'Ingrédient' }, createOptions(ingredients, CHOOSE_LABEL));
    const status = el('p', { class: 'visually-hidden', role: 'status' });
    const search = searchField({ ...INGREDIENT_SEARCH, landmark: false, onChange: () => filterOptions() });
    const choice = el('div', { class: 'ingredient-input__choice' }, search.element, select, status);

    // La règle de recherche est celle du serveur (D18) ; la valeur envoyée reste l'id choisi.
    // Erreur : les options restent celles d'avant, rien n'est perdu pendant la saisie de la recette.
    const filterOptions = latestSearch({
        search,
        errorBox: choice,
        load: (text) => get(searchPath('/ingredients', text)),
        onResult: (found) => {
            const chosen = select.value;
            // L'ingrédient déjà choisi reste proposé, sinon le choix disparaîtrait sans prévenir.
            const kept = new Set(found.map((ingredient) => ingredient.id)).add(Number(chosen));
            let emptyLabel = CHOOSE_LABEL;
            if (found.length === 0) {
                emptyLabel = chosen === '' ? NO_MATCH : 'Aucun autre ingrédient ne correspond';
            }
            const shown = ingredients.filter((ingredient) => kept.has(ingredient.id));
            select.replaceChildren(...createOptions(shown, emptyLabel));
            select.value = chosen;
            status.textContent = found.length === 0 ? NO_MATCH : countIngredients(found.length);
        },
        onFailure: () => {
            status.textContent = '';
        },
    });

    const showUnit = () => {
        // L'option vide n'a pas d'unité.
        const priceUnit = select.selectedOptions[0]?.dataset.unit;
        unit.textContent = priceUnit === undefined ? NO_UNIT : quantityUnit(priceUnit);
    };
    select.addEventListener('change', showUnit);
    const quantity = el('input', {
        ...INTEGER_ATTRIBUTES, class: 'ingredient-input__quantity', 'aria-label': 'Quantité', value: line?.quantity,
    });

    if (line !== undefined) {
        select.value = String(line.id);
        showUnit();
    }

    const row = el('li', { class: 'ingredient-input' }, choice, quantity, unit);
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
// text : étape de la recette modifiée ; la hauteur est ajustée une fois le formulaire affiché.
function createStepRow(text = '') {
    const textarea = el('textarea', {
        rows: '1', maxlength: '1000', 'aria-label': 'Étape',
        onInput: (event) => adjustHeight(event.target),
    });
    textarea.value = text;
    const row = el('li', { class: 'step-input' }, textarea);
    row.append(createRemoveButton(row, 'Retirer cette étape'));
    return row;
}

function createAddButton(text, onAdd) {
    return el('button', { type: 'button', class: 'button button--outline button--small', onClick: onAdd }, text);
}

/** Corps de POST /api/recipes ou PUT /api/recipes/{id}, lu tel quel dans le formulaire. */
function readRecipe(form, ingredientList, stepList) {
    const fields = form.elements;
    const recipe = {
        name: fields.namedItem('name').value,
        prep_time: readNumber(fields.namedItem('prep_time').value),
        servings: readNumber(fields.namedItem('servings').value),
        ingredients: [...ingredientList.children].map((row) => ({
            ingredient_id: readNumber(row.querySelector('select').value),
            quantity: readNumber(row.querySelector('.ingredient-input__quantity').value),
        })),
        steps: [...stepList.children].map((row) => row.querySelector('textarea').value),
    };
    for (const diet of DIETS) {
        recipe[diet.field] = fields.namedItem(diet.field).checked;
    }
    return recipe;
}

const REMOVE_PHOTO = 'remove';

/**
 * Champ « Photo du plat » (D19) : aperçu dans l'assiette, telle qu'elle s'affichera.
 * Aperçu lu avec FileReader (adresse data:, déjà permise par la CSP, pas de blob:).
 * change() : null (rien à faire), le File choisi, ou REMOVE_PHOTO.
 * @param {{ id: number, name: string, image: string|null }|null} recipe recette modifiée, null pour une création
 */
function createPhotoField(recipe) {
    const currentUrl = typeof recipe?.image === 'string' ? photoUrl(recipe) : null;
    let change = null;

    const preview = el('span', { class: 'plate plate--image photo-field__preview', 'aria-hidden': 'true' });
    const input = el('input', {
        id: 'recipe-photo', name: 'photo', type: 'file',
        accept: 'image/jpeg,image/png,image/webp', 'aria-describedby': 'recipe-photo-help',
    });
    const removeButton = el('button', { type: 'button', class: 'button button--outline button--small' },
        'Retirer la photo');

    const showPreview = (src) => {
        preview.hidden = src === null;
        removeButton.hidden = src === null;
        if (src === null) {
            preview.replaceChildren();
            return;
        }
        // Fichier qui n'est pas une image : pas d'aperçu, le serveur dira pourquoi à l'enregistrement.
        const image = el('img', { alt: '', class: 'plate__image', onError: () => { preview.hidden = true; } });
        // src posé hors de el(), qui refuse toute adresse data: : celle-ci vient du fichier local choisi
        // (FileReader) et une data: dans une <img> n'exécute aucun script.
        image.src = src;
        preview.replaceChildren(image);
    };

    input.addEventListener('change', () => {
        const file = input.files?.[0];
        if (file === undefined) {
            change = null;
            showPreview(currentUrl);
            return;
        }
        change = file;
        const reader = new FileReader();
        reader.addEventListener('load', () => {
            // Un autre fichier choisi entre-temps : son aperçu à lui s'affichera.
            if (change !== file) {
                return;
            }
            const isImage = typeof reader.result === 'string' && reader.result.startsWith('data:image/');
            showPreview(isImage ? reader.result : null);
            // Le fichier reste choisi (le serveur dira pourquoi il est refusé) : « Retirer » doit rester possible.
            removeButton.hidden = false;
        });
        reader.readAsDataURL(file);
    });
    removeButton.addEventListener('click', () => {
        input.value = '';
        change = currentUrl === null ? null : REMOVE_PHOTO;
        showPreview(null);
    });

    showPreview(currentUrl);
    const element = el('div', { class: 'box photo-field' },
        preview,
        el('div', { class: 'field photo-field__controls' },
            el('label', { for: 'recipe-photo' }, 'Photo du plat (facultatif)'),
            input,
            // <p> et non <span> : « .field > span » mettrait l'aide en gras.
            el('p', { id: 'recipe-photo-help', class: 'field__help' },
                'JPEG, PNG ou WebP, 8 Mo au plus. Choisir un autre fichier remplace la photo.'),
            removeButton,
        ),
    );
    return { element, change: () => change };
}

/** Envoie, remplace ou retire la photo une fois la recette enregistrée (routes séparées, D19). */
async function savePhoto(recipeId, change) {
    if (change instanceof File) {
        await putFile(`/recipes/${recipeId}/photo`, change);
    } else if (change === REMOVE_PHOTO) {
        await remove(`/recipes/${recipeId}/photo`);
    }
}

/** recipeHref : fiche de la recette modifiée, null pour une création (← et « Annuler » y ramènent). */
function createHeader(title, recipeHref) {
    return el('div', { class: 'screen-header' },
        recipeHref === null ? backButton() : backButton(recipeHref, 'Retour à la recette'),
        el('h1', {}, title),
    );
}

/**
 * @param {HTMLElement} container
 * @param {{ id?: number }} params paramètres de l'URL (id absent pour une création)
 */
export async function render(container, params) {
    const isEdit = params.id !== undefined;
    const title = isEdit ? 'Modifier la recette' : 'Nouvelle recette';
    const recipeHref = isEdit ? `#/recipes/${params.id}` : null;

    // Recette chargée en même temps que le référentiel (null pour une création).
    let ingredients;
    let recipe = null;
    try {
        [ingredients, recipe] = await Promise.all([
            get('/ingredients'),
            isEdit ? get(`/recipes/${params.id}`) : null,
        ]);
    } catch (error) {
        if (!(error instanceof ApiError)) {
            throw error;
        }
        if (isEdit && error.status === 404) {
            container.append(...recipeNotFound());
            return;
        }
        container.append(createHeader(title, recipeHref));
        showErrors(container, error.errors);
        return;
    }

    container.append(createHeader(title, recipeHref));
    if (!Array.isArray(ingredients) || ingredients.length === 0) {
        container.append(el('div', { class: 'empty-state' },
            el('p', {}, 'Aucun ingrédient dans le référentiel : impossible d\'enregistrer une recette.'),
        ));
        return;
    }

    const ingredientList = el('ul', { class: 'ingredient-list' }, recipe === null
        ? createIngredientRow(ingredients)
        : recipe.ingredients.map((line) => createIngredientRow(ingredients, line)));
    const stepList = el('ol', { class: 'step-list' }, recipe === null
        ? createStepRow()
        : recipe.steps.map((step) => createStepRow(step.description)));
    const photoField = createPhotoField(recipe);
    const saveButton = el('button', { type: 'submit', class: 'button button--tomato' },
        isEdit ? 'Enregistrer les modifications' : 'Enregistrer la recette');

    // name sur les fieldsets : showFieldErrors y rattache les erreurs diets / ingredients / steps.
    const main = el('div', { class: 'recipe-form__main' },
        el('div', { class: 'box recipe-form__identity' },
            createField('recipe-name', 'Nom de la recette',
                el('input', {
                    id: 'recipe-name', name: 'name', type: 'text', maxlength: '100',
                    autocomplete: 'off', placeholder: 'Ex. : Pâtes carbonara', value: recipe?.name,
                })),
            createIntegerField('recipe-prep-time', 'prep_time', 'Temps (min)', recipe?.prep_time),
            // Donnée de la recette (diviseur du prix par personne et de la règle de trois de D7), pas un
            // réglage du jour : rien n'est recalculé ici, c'est le planning qui adapte les quantités.
            createIntegerField('recipe-servings', 'servings', 'Nombre de personnes', recipe?.servings,
                'recipe-servings-help'),
            // Sur toute la largeur, sous les trois champs : trop long pour la colonne du nombre.
            el('span', { id: 'recipe-servings-help', class: 'field__help recipe-form__identity-help' },
                'Nombre de personnes prévu par les quantités ci-dessous. Pour cuisiner pour plus ou moins '
                + 'de monde, ajuste le nombre de personnes dans le planning.'),
        ),
        photoField.element,
        el('fieldset', { class: 'box', name: 'diets' },
            el('legend', {}, 'Régimes'),
            el('div', { class: 'badge-list checkbox-list' }, DIETS.map((diet) => el('label', { class: 'checkbox' },
                el('input', { type: 'checkbox', name: diet.field, checked: recipe?.[diet.field] === true }),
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
                () => ingredientList.append(createIngredientRow(ingredients))),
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
    // En modification, on montre le coût enregistré (calculé par le serveur), qui ne suit pas la saisie.
    const panel = el('aside', { class: 'box recipe-form__panel' },
        el('p', { class: 'recipe-form__panel-title' }, 'Coût par personne'),
        recipe !== null && el('p', { class: 'recipe-form__cost' }, formatEuros(recipe.cost_per_serving_cents)),
        recipe !== null && el('p', { class: 'recipe-form__total' },
            el('span', {}, 'Coût total'),
            el('span', {}, formatEuros(recipe.total_cost_cents)),
        ),
        el('p', { class: 'field__help' },
            recipe === null
                ? 'Calculé avec les prix du référentiel et affiché sur la fiche après l\'enregistrement. '
                : 'Coût avant modification, recalculé à l\'enregistrement. ',
            'Quantités entières : grammes, millilitres ou pièces.'),
        saveButton,
        el('a', { class: 'button button--outline', href: recipeHref ?? '#/recipes' }, 'Annuler'),
    );

    const form = el('form', { novalidate: true },
        el('div', { class: 'recipe-form' }, main, panel),
    );

    // Une création dont la photo est refusée est déjà enregistrée : l'envoi suivant la modifie (PUT).
    let recipeId = params.id;
    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        clearErrors(form);
        // Évite un double envoi si l'on clique deux fois pendant l'enregistrement.
        saveButton.disabled = true;
        let isRecipeSaved = false;
        try {
            const body = readRecipe(form, ingredientList, stepList);
            const response = recipeId !== undefined
                ? await put(`/recipes/${recipeId}`, body)
                : await post('/recipes', body);
            recipeId = response.id;
            isRecipeSaved = true;
            await savePhoto(recipeId, photoField.change());
            // replace : « Précédent » ne rouvre pas le formulaire déjà enregistré.
            location.replace(`#/recipes/${recipeId}`);
        } catch (error) {
            if (!(error instanceof ApiError)) {
                throw error;
            }
            if (isRecipeSaved) {
                // Sans hashchange : le formulaire reste affiché avec l'erreur ; un rafraîchissement rouvre la modification.
                history.replaceState(null, '', `#/recipes/${recipeId}/edit`);
            }
            showFieldErrors(form, isRecipeSaved
                ? { ...error.errors, saved: 'Recette enregistrée, mais pas la photo : choisissez un autre fichier '
                    + 'ou retirez-la.' }
                : error.errors);
            form.querySelector('[aria-invalid="true"], .notification--error')
                ?.scrollIntoView({ block: 'center' });
        } finally {
            saveButton.disabled = false;
        }
    });

    container.append(form);
    // Hauteur mesurable seulement une fois le texte affiché (étapes pré-remplies en modification).
    stepList.querySelectorAll('textarea').forEach(adjustHeight);
}
