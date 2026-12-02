# Spécification fonctionnelle — Student Cook

> Version 2.14 — 2 décembre 2026
> Changements v2.14 (D24) : Accueil (F5), « Changer » et « Retirer » sur un repas d'aujourd'hui, sans passer par le Planning.
> Changements v2.13.1 (D23, ajustements UX) : panneau du budget resserré (champ et boutons sur une ligne, jauge plus épaisse avec pourcentage) ; sans budget, le coût de la période s'affiche seul (« Pas de budget »), sans jauge.
> Changements v2.13 (D23, dépassement #68) : planning (F3), budget de la semaine et budget du mois, chacun avec sa jauge et une alerte de dépassement.
> Changements v2.12 (D22, dépassement #69) : fiche recette (F1), mode cuisine (étapes une à une en grand, ingrédients, minuteur).
> Changements v2.11 (D21, dépassement #45) : photo du plat facultative dans le formulaire de recette (F1) : ajouter, remplacer ou retirer, aussi pour un plat du seed ; affichée partout où l'assiette l'est.
> Changements v2.10 (D20, dépassement #67) : recettes favorites (cœur sur le catalogue et la fiche, filtre « Mes favoris » gardé dans l'adresse).
> Changements v2.9 (D19, dépassement #70) : liste de courses (F4), boutons « Copier la liste » (texte brut par rayon) et « Imprimer » (feuille d'impression dédiée).
> Changements v2.8 (D18, dépassement #42) : recherche d'ingrédients par nom (F0, écran Ingrédients et liste déroulante du formulaire de recette).
> Changements v2.7.1 : section « Version minimale livrable » écrite noir sur blanc (§2.0) ; jusque-là, elle n'existait que dans l'ordre du backlog (issues #4 → #17).
> Changements v2.7 (D17, dépassement #41) : recherche de recettes par nom (F2, catalogue et fenêtre de choix), compteur « déjà n× cette semaine » dans la fenêtre de choix (F3).
> Changements v2.6 (D12, dépassement #44) : image de chaque ingrédient (F0, fiche recette, liste de courses) et de chaque plat du seed (catalogue, fiche, planning, fenêtre de choix) ; une recette créée garde l'assiette avec l'initiale.
> Changements v2.5 (D16) : planning (F3), vue Mois en lecture (un jour ouvre sa vue Jour), date de départ au changement de vue, vue et période gardées dans l'adresse, titre de semaine avec l'année si besoin.
> Changements v2.4 (D15) : liste de courses (F4), sous-total par rayon, ticket dans une colonne de droite, bouton « Tout décocher », montants arrondis par ligne puis additionnés (comme un ticket de caisse).
> Changements v2.3 (D14) : liste de courses (F4), nombre de repas de la période sous le titre, sélecteur « Aujourd'hui | Semaine | Mois ».
> Changements v2.2 (D10, écarts avec la maquette V1) : écran Accueil (F5, page de démarrage), fenêtre de choix de recette à la place du menu déroulant (F3), ajout au planning depuis la fiche recette (F3), « Dans le panier » et « Reste à payer » dans la liste de courses (F4).
> Changements v2.1 : ingrédients en référentiel fixe (plus de création), filtre halal, planning en vues jour/semaine/mois, liste de courses par jour/semaine/mois courant.
> Auteurs : Iris et Mass (binôme)

## 1. Vision générale

**Objectif** : Aider un étudiant à planifier ses repas à petit prix.

**Utilisateur** : Un seul utilisateur local, sans compte (pas d'authentification).

**Cas d'usage principal** :
1. Je consulte des recettes économiques adaptées à mes contraintes (régime, budget, temps)
2. Je planifie mes repas (midi et soir) et je les consulte par jour, par semaine ou par mois
3. Je génère automatiquement ma liste de courses du jour, de la semaine ou du mois, organisée par rayon
4. En ouvrant l'application, je vois d'un coup d'œil mes repas du jour, ma semaine et ce qu'il reste à planifier (Accueil)

## 2. Fonctionnalités du MVP

### 2.0 Version minimale livrable

Trois niveaux. On ne commence un niveau que lorsque le précédent fonctionne **de bout en bout** (écran → API → base), avec ses cas de `docs/TESTS.md`.

| Niveau | Contenu | Pourquoi ce découpage |
|---|---|---|
| **1. Noyau livrable** (ce qu'on s'engage à rendre) | Socle (Docker, base, routeur, `api.js`) · F0 référentiel en lecture · F1 CRUD des recettes · F3 planning en vue **Semaine** · F4 liste de courses de la **semaine**, agrégée par rayon, avec coût | C'est la chaîne complète du besoin : une recette → un repas planifié → une liste de courses chiffrée. Sans l'un des maillons, l'application ne rend pas service. |
| **2. MVP complet** (la présente SPEC) | F2 filtres (régime, budget, temps) · F3 vues Jour et Mois · F4 cases cochées par période, jour et mois, « Reste à payer » · F5 Accueil | Confort d'usage. Chaque élément est indépendant et peut être coupé sans casser le niveau 1. |
| **3. Dépassement** (hors MVP, décidé après le niveau 2) | Images des plats et des ingrédients (D12, #44) · recherche de recettes par nom (#41) · recherche d'ingrédients par nom (D18, #42) · copier / imprimer la liste de courses (D19, #70) · recettes favorites (D20, #67) · photo du plat envoyée (D21, #45) · mode cuisine (D22, #69) · budget de la semaine ou du mois (D23, #68) | Seulement une fois le niveau 2 terminé et testé (consigne : « on dépasse ce qui est fait »). |

Ce qui est **exclu** quoi qu'il arrive : section 3 « Hors périmètre ».

### F0 — Référentiel d'ingrédients (lecture seule)

**En tant qu'** utilisateur
**je veux** consulter la liste des ingrédients disponibles
**afin de** les sélectionner dans mes recettes

Les ingrédients forment un **référentiel fixe** fourni par `database/seed.sql`. L'utilisateur ne crée, ne modifie et ne supprime **aucun** ingrédient : il les **sélectionne dans une liste** lorsqu'il compose une recette.

**Écran** : Liste des ingrédients (consultation) avec :
- Image de l'ingrédient, à côté du nom (D12)
- Nom
- Rayon (Fruits & Légumes, Épicerie, Frais, Surgelés, Viandes & Poissons, Autres)
- Prix au kilo/litre (en centimes)
- Unité (kg, L, unité)

**Actions** :
- Consulter la liste
- Sélectionner un ingrédient dans le formulaire de recette (liste déroulante, voir F1)
- Rechercher un ingrédient par nom, à l'écran et dans chaque ligne du formulaire de recette (dépassement, D18)

**Critères d'acceptation** :
- [ ] La liste affiche tous les ingrédients triés par rayon puis par nom
- [ ] Les prix sont affichés en euros avec 2 décimales
- [ ] Aucune action de création, modification ou suppression n'est proposée (ni à l'écran, ni dans l'API)
- [ ] Chaque ingrédient affiche son image (40 px minimum) à côté de son nom ; une image qui ne charge pas disparaît, le nom reste (D12)
- [ ] Recherche (D18) : seuls les ingrédients dont le nom contient le texte saisi restent, sans tenir compte de la casse ni des accents (« oeuf » trouve « Œufs ») ; un rayon sans résultat est masqué et les nombres d'ingrédients se mettent à jour ; aucun résultat → « Aucun ingrédient ne correspond. » et un bouton pour vider la recherche
- [ ] Recherche dans le formulaire : elle filtre la liste déroulante de la ligne ; l'ingrédient déjà choisi reste proposé ; un identifiant inconnu ou un doublon restent refusés (422)
- [ ] API : `GET /api/ingredients?q=…`, même règle que `GET /api/recipes?q=…` (D17) ; texte vide = tous les ingrédients ; plus de 100 caractères → 422 `{"errors": {"q": "Recherche trop longue : 100 caractères au plus."}}`

**Hors périmètre** : Création, modification ou suppression d'ingrédient (depuis n'importe quel écran) ; image dans la liste déroulante du formulaire de recette ; tri par nom ou par prix et pagination (D18).

---

### F1 — Catalogue de recettes (CRUD)

**En tant qu'** utilisateur
**je veux** gérer un catalogue de recettes
**afin de** choisir mes plats de la semaine

**Écran principal** : Liste des recettes avec :
- Photo du plat (image du seed, D12, ou photo envoyée, D21) ; sinon, assiette avec l'initiale du nom (D8)
- Nom de la recette
- Temps de préparation (en minutes)
- Nombre de portions
- Coût par portion (calculé automatiquement)
- Drapeaux régime : végétarien, végan, sans gluten, halal

**Écran détail** :
- Tous les champs ci-dessus
- Liste des ingrédients avec leur image et leurs quantités (D12)
- Étapes de préparation (texte libre, **sans quantités** : elles restent dans la liste d'ingrédients — D7)

**Actions** :
- Créer une recette complète (nom, temps, portions, régimes, ingrédients, étapes)
  - Chaque ingrédient est **choisi dans la liste du référentiel (F0)** puis on saisit sa quantité
- Modifier une recette (remplacement complet des ingrédients et étapes)
- Ajouter, remplacer ou retirer la **photo du plat**, facultative, depuis le formulaire de création ou de modification (D21)
- Supprimer une recette, après confirmation, depuis sa fiche (refusée si elle est planifiée aujourd'hui ou plus tard ; ses repas passés sont supprimés avec elle — D11)
- Voir le détail d'une recette
- « Cuisiner » : suivre les étapes une à une en grand, avec les ingrédients et un minuteur — D22 (dépassement)

**Critères d'acceptation** :
- [ ] La liste affiche toutes les recettes avec leurs infos principales
- [ ] Le coût par portion est calculé à partir des ingrédients et prix unitaires
- [ ] Je peux créer une recette avec au moins 1 ingrédient et 1 étape
- [ ] Les ingrédients se choisissent uniquement dans une liste ; un identifiant d'ingrédient inconnu envoyé à l'API est refusé (422)
- [ ] Un même ingrédient ne peut pas être ajouté deux fois dans une recette (422)
- [ ] Je peux modifier tous les champs d'une recette existante
- [ ] La suppression d'une recette planifiée dans un repas à venir affiche un message d'erreur (409) ; une recette planifiée seulement dans le passé se supprime
- [ ] Les drapeaux régime sont clairement visibles (icônes ou badges)
- [ ] Une recette du seed affiche l'image de son plat (catalogue, fiche, planning, fenêtre de choix) ; une recette créée sans photo garde l'initiale, et modifier ses champs ne change pas l'image (D12)
- [ ] Le formulaire propose un champ facultatif « Photo du plat » : JPEG, PNG ou WebP, 8 Mo au plus, avec un aperçu avant l'enregistrement ; une photo existante (envoyée ou du seed) peut être remplacée ou retirée (D21)
- [ ] La photo s'affiche dans le catalogue, sur la fiche, dans le planning, sur l'Accueil et dans la fenêtre de choix ; sans photo, l'assiette garde l'initiale (D8)
- [ ] Fichier vide, trop lourd, d'un autre type (vérifié sur le contenu, pas sur l'extension), illisible ou de plus de 16 mégapixels : 422 sur le champ `photo`, message en français, rien n'est enregistré (D21)
- [ ] La photo est ré-encodée par le serveur (WebP, 384 px au plus, comme les plats du seed), à l'endroit même si le téléphone l'a enregistrée couchée : les métadonnées (dont la position GPS) ne sont pas gardées (D21)
- [ ] Supprimer une recette supprime sa photo ; remplacer ou retirer une photo supprime l'ancien fichier ; `php database/init.php --reset` vide le dossier des photos (D21)
- [ ] « Cuisiner » ouvre le mode cuisine sans appel serveur : une étape à la fois, « Étape 2 sur 4 », « Précédent » désactivé à la première, « Suivant » remplacé par « Terminer » à la dernière ; ← et → changent d'étape (D22)
- [ ] Le panneau « Ingrédients » du mode cuisine donne les quantités pour le nombre de portions de la recette (D22)
- [ ] Le minuteur accepte une durée en minutes et secondes, démarre, se met en pause, se remet à zéro ; à la fin, un signal visible (et sonore si le navigateur le permet) ; il ne dérive pas quand l'onglet est en arrière-plan (D22)
- [ ] « Quitter » ou Échap ramène à la fiche, à la même position, et arrête le minuteur ; une recette sans étape a un bouton « Cuisiner » désactivé avec une explication (D22)

**Hors périmètre** (mode cuisine, D22) : commande vocale, minuteurs multiples en parallèle, durée enregistrée par étape en base, notifications système.

---

### F2 — Filtres et suggestions

**En tant qu'** utilisateur
**je veux** filtrer les recettes selon mes contraintes
**afin de** trouver rapidement un plat adapté

**Filtres disponibles** :
- Régime alimentaire : végétarien, végan, sans gluten, halal (choix multiples)
- Budget maximum par portion (curseur ou saisie)
- Temps de préparation maximum (curseur ou saisie)
- Recherche par nom (dépassement, D17) : champ « Rechercher une recette », dans le catalogue et dans la fenêtre de choix du planning
- Mes favoris (dépassement, D20) : case du catalogue seulement

**Logique de suggestion** : règle déterministe simple
- Afficher les recettes qui respectent **tous** les filtres actifs
- Trier par coût croissant par défaut

**Critères d'acceptation** :
- [ ] Les filtres s'appliquent en temps réel (ou au clic sur « Filtrer »)
- [ ] Une recette n'apparaît que si elle respecte tous les critères
- [ ] Le nombre de résultats est affiché
- [ ] Je peux réinitialiser les filtres
- [ ] Chaque filtre écarte au moins une recette (validé dans les données de départ)

**Recherche par nom** (dépassement, D17) :
- [ ] Le champ ne garde que les recettes dont le **nom contient** le texte saisi ; majuscules et accents ignorés (« creme » trouve « Crème… », « PATES » trouve « Pâtes… »)
- [ ] Combinée aux régimes, au budget et au temps (ET logique) ; le tri reste celui de F2 (coût puis nom)
- [ ] Texte vide ou fait seulement d'espaces : le filtre est inactif
- [ ] Le nombre de résultats et le message « Aucune recette ne correspond » tiennent compte de la recherche ; « Réinitialiser les filtres » vide aussi le champ et apparaît dès qu'un texte est saisi
- [ ] Texte de plus de 100 caractères : message sur le champ (422)
- [ ] La fenêtre de choix du planning utilise le même champ et la même règle (même paramètre de l'API)

**Recettes favorites** (dépassement, D20) :
- [ ] Un bouton cœur sur chaque carte du catalogue et sur la fiche détail ; un clic ajoute ou retire le favori, l'état est conservé après rechargement ; cliquer sur le cœur n'ouvre pas la fiche
- [ ] Une case « Mes favoris » dans l'encadré des filtres ne garde que les favoris, combinée aux régimes, au budget, au temps et à la recherche (ET logique) ; le tri ne change pas
- [ ] La case cochée est gardée dans l'adresse (`#/recipes?favorites=1`) : elle reste cochée après rechargement
- [ ] Retirer un cœur quand « Mes favoris » est coché enlève la carte tout de suite ; le nombre de résultats et le message « Aucune recette ne correspond » tiennent compte du filtre ; « Réinitialiser les filtres » décoche aussi la case
- [ ] Modifier une recette garde son favori ; supprimer une recette supprime son favori ; une recette créée n'est pas favorite
- [ ] API : `PUT` (ajouter) et `DELETE` (retirer) `/api/recipes/{id}/favorite` → 200 `{"id": 3, "is_favorite": true}`, même réponse si la demande est répétée ; identifiant inexistant → 404 `{"errors": {"recipe": "Recette introuvable."}}` ; `GET /api/recipes?favorites=1`, toute autre valeur que `1` → 422

**Hors périmètre** : Algorithme de recommandation intelligent, historique des préférences, recherche dans les ingrédients ou les étapes, recherche approchée (fautes de frappe), suggestions automatiques (`humain/DEPASSEMENT.md`, piste 10) ; favoris par utilisateur, classement ou notes, cœur ou filtre « Mes favoris » dans la fenêtre de choix, l'Accueil ou la liste de courses (D20).

---

### F3 — Planning (vues jour, semaine, mois)

**En tant qu'** utilisateur
**je veux** planifier mes repas et les consulter par jour, par semaine ou par mois
**afin de** m'organiser et préparer ma liste de courses

Chaque repas planifié est rattaché à une **date** (AAAA-MM-JJ) et à un **créneau** (midi, soir). Les trois vues sont trois façons d'afficher les mêmes données.

**Vues** (sélecteur « Jour | Semaine | Mois ») :
- **Jour** : 1 jour × 2 créneaux (midi, soir)
- **Semaine** : tableau 7 jours (lundi → dimanche) × 2 créneaux — **vue par défaut**
- **Mois** : calendrier du mois (semaines en lignes, lundi → dimanche en colonnes), chaque case affiche le nom des plats du midi et du soir ; un clic sur un jour ouvre sa vue **Jour** (D16) ; les jours hors du mois sont grisés, sans repas ni clic

**Navigation** :
- Affichage par défaut : vue Semaine, semaine courante
- Boutons ◀ précédent / suivant ▶ : avancent d'un jour, d'une semaine ou d'un mois selon la vue
- Bouton « Aujourd'hui » : revient à la période courante
- Changer de vue part d'aujourd'hui s'il est dans la période affichée, sinon de son premier jour (D16)
- La vue et la période sont gardées dans l'adresse : retour arrière et rafraîchissement les retrouvent (D16)
- Indicateur de la période affichée :
  - Jour : « Dimanche 15 novembre 2026 »
  - Semaine : « Semaine du 16 au 22 novembre » ; l'année est ajoutée si la semaine change d'année ou n'est pas dans l'année en cours (D16)
  - Mois : « Novembre 2026 »

**Actions** (vues Jour et Semaine ; en vue Mois, depuis la vue Jour du jour cliqué — D16) :
- Assigner une recette à un créneau via la **fenêtre de choix** (D10, drag & drop prévu en V2)
- Remplacer la recette d'un créneau rempli (« Changer », même fenêtre de choix, portions de la nouvelle recette — D13)
- Retirer une recette d'un créneau
- Régler le nombre de portions du repas (− / +, minimum 1) ; par défaut, celui de la recette (D7)
- Voir le détail d'une recette depuis le planning
- Fixer un **budget de la semaine** (vue Semaine) ou un **budget du mois** (vue Mois), et voir une jauge « coût / budget » de la période affichée avec le reste disponible ; les deux budgets sont indépendants, aucun en vue Jour (dépassement, D23)
- Dans la fenêtre de choix, voir « déjà 2× cette semaine » à côté d'une recette déjà planifiée dans la **semaine du créneau choisi** (lundi → dimanche), rien si elle n'y est pas (dépassement, D17)

**Fenêtre de choix de recette** (D10, partagée par le Planning et l'Accueil) :
- S'ouvre depuis un créneau vide (« + Ajouter » / « + Choisir une recette ») ou depuis « Changer » sur un créneau rempli (D13) ; son titre rappelle le créneau (ex : « Mardi 25 novembre · Soir »)
- Liste toutes les recettes, **du moins cher au plus cher** par portion (même ordre que F2) ; pour chacune : nom, temps, coût par portion, badges régime
- Choisir une recette l'assigne au créneau avec les portions de la recette (D7) et ferme la fenêtre
- « Annuler », la croix ou la touche Échap ferment la fenêtre sans rien changer

**Ajouter au planning depuis la fiche recette** (D10) :
- Formulaire sur la fiche : **date** (par défaut aujourd'hui), **créneau** (Midi / Soir), **portions** (− / +, minimum 1, par défaut celles de la recette)
- Rappel sous les portions : seules les quantités de la liste de courses s'adaptent (D7)
- Si le créneau est déjà occupé, l'ajout est **refusé** (rien n'est écrasé) : l'utilisateur retire d'abord l'autre recette dans le planning
- Après l'ajout, un message confirme la date et le créneau

**Critères d'acceptation** :
- [ ] Le planning affiche la semaine courante au chargement
- [ ] Je peux basculer entre les vues Jour, Semaine et Mois
- [ ] Je peux naviguer avec les flèches dans chaque vue, et revenir à aujourd'hui
- [ ] Un repas planifié apparaît à la même date dans les trois vues
- [ ] Les mois de 28, 29, 30 et 31 jours et les semaines à cheval sur deux mois ou deux années s'affichent correctement
- [ ] Je peux assigner n'importe quelle recette à n'importe quel créneau
- [ ] Je peux retirer une recette d'un créneau
- [ ] Les modifications sont persistées en base
- [ ] Les créneaux vides sont clairement identifiables
- [ ] Le nombre de portions d'un repas est modifiable, persisté, et refusé s'il n'est pas un entier ≥ 1 (422)
- [ ] La fenêtre de choix est utilisable au clavier seul : à l'ouverture le focus va dans la fenêtre, Tab y reste, Échap la ferme, et le focus revient sur le bouton qui l'a ouverte
- [ ] Depuis la fiche d'une recette, je peux l'ajouter à une date et un créneau avec un nombre de portions ; le repas apparaît ensuite dans le planning
- [ ] Ajouter sur un créneau déjà occupé est refusé (409) avec le message « Ce créneau est déjà pris par « [nom de la recette] ». Retirez-la d'abord dans le planning. » ; le repas existant est inchangé
- [ ] Une date invalide, un créneau autre que Midi / Soir ou des portions < 1 sont refusés (422)
- [ ] Budget (dépassement, D23) : en vue Semaine, « Budget de la semaine » ; en vue Mois, « Budget du mois » ; chacun est conservé après rechargement, et vider le champ ou « Retirer » le supprime
- [ ] La jauge compare au budget le total de la liste de courses de la semaine ou du mois **affiché** (même calcul que F4) et affiche le reste ; elle se met à jour après chaque ajout, remplacement, retrait, changement de portions ou de période
- [ ] Le budget du mois n'alerte que sur le total du mois, jamais sur une semaine ; le budget de la semaine n'est jamais comparé au mois
- [ ] Au-dessus du budget : « ⚠ Budget dépassé de x,xx € », pas seulement une couleur ; sans budget, pas de jauge ni d'alerte, seulement le coût de la période et « Pas de budget » ; période vide : 0,00 €, pas d'alerte
- [ ] Un budget négatif, nul, non numérique, avec plus de 2 décimales ou au-delà de 1 000 € est refusé (422) avec un message sous le champ

**Hors périmètre** : Drag & drop (V2), copier/coller de semaine ou de jour, historique des plannings, vue année, compteur de répétitions et recherche dans la fenêtre de choix (`humain/DEPASSEMENT.md`, piste 10), budget par jour, répartition d'un budget du mois en semaines (ou l'inverse), historique des dépenses (D23).

---

### F4 — Liste de courses

**En tant qu'** utilisateur
**je veux** générer automatiquement ma liste de courses
**afin de** faire mes achats en une seule fois

**Génération** :
- Basée sur le planning d'une **période courante** au choix (sélecteur « Aujourd'hui | Semaine | Mois », D14) :
  - **Jour courant** : repas planifiés aujourd'hui
  - **Semaine courante** : du lundi au dimanche de la semaine en cours — **choix par défaut**
  - **Mois courant** : du 1er au dernier jour du mois en cours
- Agrégation des quantités par ingrédient
- Quantités ajustées aux portions de chaque repas (voir § 4 « Portions par repas », D7)
- Organisation par rayon
- Calcul du coût total

**Affichage** :
- Période affichée et nombre de repas planifiés sur la période (ex : « Du 16 au 22 novembre · 9 repas », « Mardi 24 novembre 2026 · 2 repas », « Novembre 2026 · 32 repas ») — D14
- Rayon (titre de section) et son sous-total — D15
- Liste des ingrédients avec leur image, quantité totale et coût (D12)
- Case à cocher pour chaque ingrédient
- Total général dans le ticket, en colonne de droite qui reste visible au défilement (sous la liste sur téléphone) — D15
- **Dans le panier** : nombre d'ingrédients cochés sur le nombre total (ex : « 3 / 12 ») — D10
- **Reste à payer** : coût des ingrédients non cochés, mis à jour à chaque case — D10

**Actions** :
- Générer la liste (bouton depuis le planning)
- Choisir la période : jour, semaine ou mois courant
- Cocher/décocher un ingrédient (persisté, **par période** : cocher dans la liste du mois ne coche pas la liste de la semaine)
- « Tout décocher » : décoche toutes les cases de la période affichée (et seulement celles-là) — D15
- « Copier la liste » et « Imprimer » : la liste affichée en texte brut par rayon, ou sur papier — D19 (dépassement)

**Critères d'acceptation** :
- [ ] La liste agrège correctement les quantités (ex : 2× 200g tomates = 400g)
- [ ] Une recette pour 2 planifiée pour 1 portion compte ses quantités divisées par 2
- [ ] Je peux générer la liste du jour, de la semaine et du mois courants
- [ ] Seuls les repas dont la date est dans la période choisie sont comptés (bornes incluses)
- [ ] Les ingrédients sont groupés par rayon
- [ ] Le coût total est affiché en euros
- [ ] Chaque rayon affiche son sous-total ; la somme des lignes d'un rayon est égale à son sous-total, et la somme des sous-totaux au total (D15)
- [ ] L'état des cases est persisté, séparément pour chaque période
- [ ] Si aucun repas n'est planifié sur la période, afficher un message explicatif
- [ ] « Dans le panier » et « Reste à payer » suivent les cases cochées ; sans case cochée, le reste à payer est égal au total, toutes cochées il vaut 0,00 €
- [ ] Chaque ligne affiche l'image de l'ingrédient à côté de son nom (D12)
- [ ] « Copier la liste » copie un texte brut : titre avec la période, un bloc par rayon (même ordre que l'écran), une ligne « quantité unité nom » par ingrédient avec les mêmes quantités que l'écran, « (pris) » après un article coché, et le total estimé en dernière ligne (D19)
- [ ] « Liste copiée. » est annoncé aux lecteurs d'écran ; si la copie est impossible, le texte s'affiche dans un champ sélectionnable (D19)
- [ ] « Imprimer » ouvre l'impression du navigateur : sans menu ni boutons, cases vides, un rayon n'est pas coupé entre deux pages (D19)
- [ ] Liste vide : « Copier la liste » et « Imprimer » sont désactivés (D19)

**Hors périmètre** : Liste de courses d'une période passée ou future (seule la période courante est proposée), période personnalisée, conversion d'unités, PDF généré par le serveur, envoi direct (mail, SMS), partage entre utilisateurs (D19).

---

### F5 — Accueil (D10)

**En tant qu'** utilisateur
**je veux** voir en ouvrant l'application mes repas du jour et l'état de ma semaine
**afin de** savoir tout de suite quoi cuisiner, quoi planifier et combien je vais dépenser

L'Accueil est la **page de démarrage** : l'adresse vide, le logo et l'entrée « Accueil » (en tête du menu) y mènent. Il n'a pas de données propres : il **réutilise** le planning (F3), la liste de courses (F4) et le tri par coût (F2).

**Blocs** :
- **Aujourd'hui** : date du jour, puis le Midi et le Soir. Un créneau rempli affiche la recette (nom, temps, coût par portion) avec un lien vers sa fiche ; un créneau vide affiche « Rien de prévu » et « + Choisir une recette » (fenêtre de choix, F3). Un créneau rempli propose aussi « Changer » (même fenêtre, la recette est remplacée, D13) et « Retirer » (le créneau redevient vide), comme le Planning (D24)
- **Ma semaine** (semaine courante, lundi → dimanche) : nombre de créneaux remplis sur 14, **total de la liste de courses de la semaine** (le même montant que l'écran Courses, « Semaine »), liens « Voir le planning » et « Ouvrir la liste de courses »
- **Créneaux libres** : les créneaux vides de la semaine courante, **d'aujourd'hui à dimanche** (les jours passés sont ignorés), chacun avec « + » qui ouvre la fenêtre de choix ; s'il n'y en a aucun : « Ta semaine est complète. »
- **Les moins chères** : les **5 recettes** au plus faible coût par portion (à égalité, par nom), avec un lien vers leur fiche, et un lien « Toutes les recettes »

**Critères d'acceptation** :
- [ ] L'application s'ouvre sur l'Accueil ; le logo et l'entrée « Accueil » du menu y ramènent
- [ ] Le bloc « Aujourd'hui » montre les repas planifiés aujourd'hui, Midi et Soir, et les créneaux vides sont clairement identifiables
- [ ] Choisir une recette depuis l'Accueil l'ajoute au planning (même fenêtre et même règle que F3) et l'Accueil se met à jour
- [ ] « Changer » et « Retirer » sur un repas d'aujourd'hui modifient le planning (mêmes routes que F3) ; l'Accueil se met à jour (« Ma semaine », « Créneaux libres ») et le focus reste sur le créneau (D24)
- [ ] « Ma semaine » affiche le bon nombre de créneaux remplis sur 14 et le même total que la liste de courses de la semaine (F4)
- [ ] « Créneaux libres » ne liste que les créneaux vides d'aujourd'hui à dimanche
- [ ] « Les moins chères » affiche les 5 recettes au plus faible coût par portion, dans l'ordre croissant
- [ ] Planning vide : « Aujourd'hui » et « Créneaux libres » proposent de choisir une recette, « Ma semaine » affiche 0 / 14 et un message au lieu d'un total

**Hors périmètre** : Statistiques sur plusieurs semaines, conseils personnalisés, Accueil configurable (choix ou ordre des blocs).

---

## 3. Hors périmètre (interdit dans le MVP)

- Photo du frigo / reconnaissance d'ingrédients (la photo d'un plat, D21, n'est qu'une illustration)
- Calcul nutritionnel (calories, macros)
- Conversion d'unités automatique (on garde l'unité d'origine)
- Intégration Too Good To Go ou autres API externes
- Comptes utilisateurs / authentification
- Prix en temps réel (on utilise des prix fixes en base)
- Déploiement en ligne (application locale uniquement)
- Création, modification ou suppression d'ingrédients (référentiel fixe)
- Certification halal ou détection automatique du caractère halal (simple drapeau déclaratif)

---

## 4. Règles métier

### Calcul du coût d'une recette
```
Quantités entières (0 décimale) : grammes si unité = kg, millilitres si L, nombre de pièces si « unité »
Coût d'une ligne (centimes) = quantité × prix / 1000   si unité = kg ou L
                            = quantité × prix          si unité = « unité »
Coût total (centimes) = Σ coût des lignes
Coût par portion (centimes) = Coût total / nombre_portions
Affichage (euros) = arrondi(Coût par portion / 100, 2 décimales)
```

### Portions par repas (D7)
```
Quantité d'un repas (exacte) = quantité recette × portions du repas / portions de la recette
Quantité affichée (par ingrédient) = arrondi SUPÉRIEUR( Σ quantités exactes des repas de la période )
Coût d'une ligne (centimes) = arrondi( coût de la Σ exacte ) — un seul arrondi par ligne (D15)
Sous-total d'un rayon = Σ coûts arrondis des lignes du rayon — comme un ticket de caisse (D15)
Coût total (centimes) = Σ sous-totaux = Σ coûts arrondis des lignes (D15)
Reste à payer (centimes) = Σ coûts arrondis des lignes NON cochées (D10, D15)
```
Exemple : recette pour 4 avec 200 g de pâtes, planifiée pour 1 → 50 g ; deux repas de 1 portion → 100 g.

Les portions d'un repas n'affectent **que** la liste de courses : la recette, sa fiche détail, ses étapes et son coût par portion restent inchangés.

### Jours, créneaux et périodes
- Jours : Lundi, Mardi, Mercredi, Jeudi, Vendredi, Samedi, Dimanche (le jour de la semaine se déduit de la date)
- Créneaux : Midi, Soir
- Périodes (calculées côté serveur, bornes incluses) :
  - Jour : `[date, date]`
  - Semaine : `[lundi, dimanche]` de la semaine contenant la date
  - Mois : `[1er du mois, dernier jour du mois]` (une semaine à cheval sur deux mois est découpée)
- La date « courante » est celle du serveur (fuseau `Europe/Paris`)

### Régimes
- Drapeaux déclaratifs cochés dans le formulaire : végétarien, végan, sans gluten, halal
- Cohérence validée côté serveur : végan ⇒ végétarien

### Rayons
1. Fruits & Légumes
2. Épicerie
3. Frais
4. Surgelés
5. Viandes & Poissons
6. Autres

---

## 5. Contraintes techniques

- **Base SQLite** avec contraintes RESTRICT (empêcher suppression d'ingrédient/recette si utilisé)
- **PRAGMA foreign_keys = ON** à chaque connexion
- **Transactions** pour les modifications de recettes (ingrédients + étapes)
- **Montants en centimes** en base (INTEGER), conversion en euros pour l'affichage
- **Validation côté serveur** : tous les formulaires doivent être validés par l'API
- **Format d'erreur** : `{"errors": {"field": "message"}}`

---

## 6. Données de départ

Fichier `database/seed.sql` avec :
- 44 ingrédients (couvrant tous les rayons) — c'est le référentiel définitif, aucun ajout depuis l'interface
- ~25 recettes variées :
  - Au moins 1 végétarienne, 1 végane, 1 sans gluten, 1 halal
  - Au moins 1 recette **non** halal (ex : lardons, vin) pour que le filtre écarte quelque chose
  - Au moins 1 recette écartée par chaque filtre (budget, temps, régime)
  - Prix réalistes pour un étudiant (1€ à 5€ par portion)
  - Étapes rédigées sans quantités (« Cuire les pâtes », pas « Cuire 200 g de pâtes ») — D7
  - Recettes imposées par `TESTS.md` (CN4, CL2, CP1) : « Pâtes au pesto » (200g de pâtes) et « Salade de pâtes » (150g de pâtes)
  - **Pas** de « Pâtes carbonara » (créée par le test CN1, le nom doit être libre)

---

## 7. Critères de succès du projet

- [ ] Toutes les fonctionnalités F0 à F5 sont implémentées
- [ ] Tous les cas de test de `TESTS.md` passent
- [ ] L'architecture en couches est respectée (3 règles d'or)
- [ ] Aucune dépendance externe (Composer, npm)
- [ ] Démarrage en une commande : `docker compose up --build`
- [ ] Code versionné, commits propres, journal de prompts complet

---

## 8. Décisions en suspens

Toutes tranchées, détail dans `docs/DECISIONS.md` :

- [x] Interface du planning : **fenêtre de choix** (drag & drop reporté en V2) — D4 (15/11), remplacée par D10 (29/11)
- [x] Écarts avec la maquette V1 : Accueil (F5), ajout depuis la fiche, « Dans le panier » / « Reste à payer » acceptés ; compteur de répétitions, recherche dans la fenêtre et colonne « Recettes » des ingrédients reportés — D10 (29/11)
- [x] Arrondi de la liste de courses : **par ligne, puis sommes** (ticket de caisse), sous-total par rayon, « Tout décocher » — D15 (29/11)
- [x] Décimales des quantités : **0** (entiers : g, mL ou nombre d'unités) — D5
- [x] Suppression d'une recette planifiée : **bloquée (409) si un repas est à venir** (aujourd'hui compris), autorisée avec ses repas passés sinon — D6 (15/11), remplacée par D11 (29/11)
