// Formulaire de création (#/recettes/nouvelle). La modification (#/recettes/{id}/modifier) est à venir.
// Aucune règle n'est vérifiée ici : le serveur valide tout et renvoie un message par champ.
import { get, post, ApiError } from '../api.js';
import { grouperParRayon } from '../referentiel.js';
import { el, afficherErreurs, afficherErreursChamps, viderErreurs } from '../dom.js';
import { REGIMES, boutonRetour, uniteQuantite } from '../recette.js';

const SANS_UNITE = '—';
const ATTRIBUTS_ENTIER = { type: 'number', min: '1', step: '1', inputmode: 'numeric' };

/** Champ vide → null ; sinon le nombre tel quel (1,5 ou -2 sont envoyés et refusés par le serveur). */
function lireNombre(valeur) {
    return valeur.trim() === '' ? null : Number(valeur);
}

function creerChamp(id, libelle, champ) {
    return el('div', { class: 'champ' }, el('label', { for: id }, libelle), champ);
}

function creerChampEntier(id, nom, libelle) {
    return creerChamp(id, libelle,
        el('input', { id, name: nom, ...ATTRIBUTS_ENTIER }));
}

function creerBoutonRetirer(ligne, libelle) {
    return el('button', {
        type: 'button',
        class: 'bouton-retirer',
        'aria-label': libelle,
        onClick: () => ligne.remove(),
    }, '×');
}

/** Liste déroulante construite une fois, puis clonée pour chaque ligne ; l'unité est posée sur chaque option. */
function creerModeleSelecteur(rayons) {
    return el('select', { 'aria-label': 'Ingrédient' },
        el('option', { value: '' }, 'Choisir dans le référentiel…'),
        [...rayons].map(([rayon, ingredientsDuRayon]) => el('optgroup', { label: rayon },
            ingredientsDuRayon.map((ingredient) => el('option', {
                value: ingredient.id,
                dataset: { unite: ingredient.unit },
            }, ingredient.name)),
        )),
    );
}

function creerLigneIngredient(modeleSelecteur) {
    const unite = el('span', { class: 'saisie-ingredient__unite' }, SANS_UNITE);
    const selecteur = modeleSelecteur.cloneNode(true);
    selecteur.addEventListener('change', () => {
        // L'option vide n'a pas d'unité.
        const unitePrix = selecteur.selectedOptions[0]?.dataset.unite;
        unite.textContent = unitePrix === undefined ? SANS_UNITE : uniteQuantite(unitePrix);
    });
    const quantite = el('input', { ...ATTRIBUTS_ENTIER, 'aria-label': 'Quantité' });

    const ligne = el('li', { class: 'saisie-ingredient' }, selecteur, quantite, unite);
    ligne.append(creerBoutonRetirer(ligne, 'Retirer cet ingrédient'));
    return ligne;
}

/** Le champ grandit avec son texte (retour à la ligne) au lieu d'afficher une barre de défilement. */
function ajusterHauteur(champ) {
    champ.style.height = 'auto';
    // scrollHeight ne compte pas les bordures : on les ajoute (box-sizing: border-box).
    champ.style.height = `${champ.scrollHeight + champ.offsetHeight - champ.clientHeight}px`;
}

// Le numéro dans le rond vient d'un compteur CSS : il se met à jour seul quand on retire une étape.
function creerLigneEtape() {
    const ligne = el('li', { class: 'saisie-etape' },
        el('textarea', {
            rows: '1', maxlength: '1000', 'aria-label': 'Étape',
            onInput: (evenement) => ajusterHauteur(evenement.target),
        }),
    );
    ligne.append(creerBoutonRetirer(ligne, 'Retirer cette étape'));
    return ligne;
}

function creerBoutonAjouter(texte, ajouter) {
    return el('button', { type: 'button', class: 'bouton bouton--contour bouton--petit', onClick: ajouter }, texte);
}

/** Corps de POST /api/recipes, lu tel quel dans le formulaire. */
function lireRecette(formulaire, listeIngredients, listeEtapes) {
    const champs = formulaire.elements;
    const recette = {
        name: champs.namedItem('name').value,
        prep_time: lireNombre(champs.namedItem('prep_time').value),
        servings: lireNombre(champs.namedItem('servings').value),
        ingredients: [...listeIngredients.children].map((ligne) => ({
            ingredient_id: lireNombre(ligne.querySelector('select').value),
            quantity: lireNombre(ligne.querySelector('input').value),
        })),
        steps: [...listeEtapes.children].map((ligne) => ligne.querySelector('textarea').value),
    };
    for (const regime of REGIMES) {
        recette[regime.champ] = champs.namedItem(regime.champ).checked;
    }
    return recette;
}

function creerEntete(titre) {
    return el('div', { class: 'entete-ecran' },
        boutonRetour(),
        el('h1', {}, titre),
    );
}

/**
 * @param {HTMLElement} conteneur
 * @param {{ id?: number }} params paramètres de l'URL (id absent pour une création)
 */
export async function afficher(conteneur, params) {
    if (params.id !== undefined) {
        conteneur.append(
            creerEntete(`Modifier la recette n° ${params.id}`),
            el('p', { class: 'a-venir' }, 'Fonctionnalité à venir.'),
        );
        return;
    }

    conteneur.append(creerEntete('Nouvelle recette'));

    let ingredients;
    try {
        ingredients = await get('/ingredients');
    } catch (erreur) {
        if (!(erreur instanceof ApiError)) {
            throw erreur;
        }
        afficherErreurs(conteneur, erreur.erreurs);
        return;
    }
    if (!Array.isArray(ingredients) || ingredients.length === 0) {
        conteneur.append(el('div', { class: 'etat-vide' },
            el('p', {}, 'Aucun ingrédient dans le référentiel : impossible de créer une recette.'),
        ));
        return;
    }

    const modeleSelecteur = creerModeleSelecteur(grouperParRayon(ingredients));

    const listeIngredients = el('ul', { class: 'liste-ingredients' }, creerLigneIngredient(modeleSelecteur));
    const listeEtapes = el('ol', { class: 'liste-etapes' }, creerLigneEtape());
    const boutonEnregistrer = el('button', { type: 'submit', class: 'bouton bouton--tomate' }, 'Enregistrer la recette');

    // name sur les fieldsets : afficherErreursChamps y rattache les erreurs regimes / ingredients / steps.
    const principal = el('div', { class: 'formulaire-recette__principal' },
        el('div', { class: 'boite formulaire-recette__identite' },
            creerChamp('recette-nom', 'Nom de la recette',
                el('input', {
                    id: 'recette-nom', name: 'name', type: 'text', maxlength: '100',
                    autocomplete: 'off', placeholder: 'Ex. : Pâtes carbonara',
                })),
            creerChampEntier('recette-temps', 'prep_time', 'Temps (min)'),
            creerChampEntier('recette-portions', 'servings', 'Portions'),
        ),
        el('fieldset', { class: 'boite', name: 'regimes' },
            el('legend', {}, 'Régimes'),
            el('div', { class: 'liste-puces liste-cases' }, REGIMES.map((regime) => el('label', { class: 'case' },
                el('input', { type: 'checkbox', name: regime.champ }),
                regime.libelle,
            ))),
            el('span', { class: 'champ__aide' }, 'Une recette végane est aussi végétarienne.'),
        ),
        el('fieldset', { class: 'boite', name: 'ingredients' },
            el('legend', {}, 'Ingrédients'),
            // En-têtes visuels : chaque champ de ligne a déjà son aria-label.
            el('div', { class: 'saisie-ingredient saisie-ingredient--entete', 'aria-hidden': 'true' },
                el('span', {}, 'Ingrédient'),
                el('span', {}, 'Quantité'),
            ),
            listeIngredients,
            creerBoutonAjouter('+ Ajouter un ingrédient',
                () => listeIngredients.append(creerLigneIngredient(modeleSelecteur))),
        ),
        el('fieldset', { class: 'boite', name: 'steps' },
            el('legend', {}, 'Étapes'),
            // D7 : les quantités ne vivent que dans la liste d'ingrédients.
            el('span', { class: 'champ__aide' }, 'Une action par étape, sans quantités : « Cuire les pâtes ».'),
            listeEtapes,
            creerBoutonAjouter('+ Ajouter une étape', () => listeEtapes.append(creerLigneEtape())),
        ),
    );

    // Coût en direct écarté (option a) : il est calculé côté serveur et affiché sur la fiche.
    const panneau = el('aside', { class: 'boite formulaire-recette__panneau' },
        el('p', { class: 'formulaire-recette__titre-panneau' }, 'Coût par portion'),
        el('p', { class: 'champ__aide' },
            'Calculé avec les prix du référentiel et affiché sur la fiche après l\'enregistrement. '
            + 'Quantités entières : grammes, millilitres ou pièces.'),
        boutonEnregistrer,
        el('a', { class: 'bouton bouton--contour', href: '#/recettes' }, 'Annuler'),
    );

    const formulaire = el('form', { novalidate: true },
        el('div', { class: 'formulaire-recette' }, principal, panneau),
    );

    formulaire.addEventListener('submit', async (evenement) => {
        evenement.preventDefault();
        viderErreurs(formulaire);
        // Évite une double création si l'on clique deux fois pendant l'envoi.
        boutonEnregistrer.disabled = true;
        try {
            const reponse = await post('/recipes', lireRecette(formulaire, listeIngredients, listeEtapes));
            location.hash = `#/recettes/${reponse.id}`;
        } catch (erreur) {
            if (!(erreur instanceof ApiError)) {
                throw erreur;
            }
            afficherErreursChamps(formulaire, erreur.erreurs);
            formulaire.querySelector('[aria-invalid="true"], .notification--erreur')
                ?.scrollIntoView({ block: 'center' });
        } finally {
            boutonEnregistrer.disabled = false;
        }
    });

    conteneur.append(formulaire);
}
