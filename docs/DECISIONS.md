# Décisions — Student Cook

> Chaque décision : date, choix, raison, alternatives écartées.

---

## D1 — Ingrédients en référentiel fixe (15/11/2026)

**Choix** : Les ingrédients sont fournis par `database/seed.sql` et sélectionnés dans une liste déroulante du formulaire de recette. Aucune création, modification ni suppression depuis l'application.
**Raison** : Prix et rayons contrôlés et vérifiés une fois pour toutes ; moins d'écrans et de routes ; pas de doublons de saisie.
**Écarté** : CRUD des ingrédients (ancienne F0).

## D2 — Filtre halal (15/11/2026)

**Choix** : Drapeau déclaratif `is_halal` sur la recette, au même titre que végétarien/végan/sans gluten.
**Raison** : Cohérent avec les autres régimes, règle de filtrage déterministe.
**Écarté** : Déduction automatique à partir des ingrédients, certification.

## D3 — Planning daté avec vues jour / semaine / mois (15/11/2026)

**Choix** : Une date par repas (`meal_planning.meal_date`), trois vues sur les mêmes données ; liste de courses du jour, de la semaine ou du mois courant, cases à cocher par période.
**Raison** : Une seule requête par intervalle `[debut, fin]` sert toutes les vues.
**Écarté** : Garder `week_start_date + day_of_week` (vue mois impossible sans calculs croisés).

## D4 — Interface du planning : menu déroulant (15/11/2026) — remplacée par D10

> Remplacée le 29/11/2026 par D10 : fenêtre de choix de recette. Le drag & drop reste reporté en V2.

**Choix** : Un menu déroulant par créneau, dans les trois vues.
**Raison** : Simple en JS natif, utilisable au clavier et sur mobile, tient dans les cases de la vue Mois.
**Écarté pour le MVP** : Drag & drop → prévu en V2 (voir `humain/DEPASSEMENT.md`).

## D5 — Quantités entières, 0 décimale (15/11/2026)

**Choix** : `quantity INTEGER > 0` : grammes pour `kg`, millilitres pour `L`, nombre de pièces pour `unité`.
**Raison** : Pas d'arrondi flottant, cohérent avec les montants en centimes.
**Écarté** : 1 ou 2 décimales (0,5 œuf) → REAL ou stockage ×10, agrégation plus fragile.

## D6 — Suppression d'une recette planifiée : bloquée (15/11/2026) — remplacée par D11

> Remplacée le 29/11/2026 par D11 : seuls les repas d'aujourd'hui et à venir bloquent la suppression.

**Choix** : Refus en 409 avec le message « Impossible de supprimer cette recette car elle est planifiée dans un repas. » (`ON DELETE RESTRICT`).
**Raison** : Évite de vider des créneaux en silence ; l'utilisateur retire d'abord la recette du planning.
**Écarté** : `ON DELETE CASCADE` sur le planning.

## D7 — Portions par repas (26/11/2026) — version minimale, validée

**Choix** : Chaque repas planifié porte son nombre de portions (`meal_planning.servings`, entier ≥ 1), réglable par − / + dans le planning ; par défaut, celui de la recette. **Seule la liste de courses en tient compte** : `quantité × portions du repas ÷ portions de la recette`.
**Raison** : Un étudiant seul qui planifie une recette pour 4 achèterait 4 fois trop, contraire à l'objectif « petit prix ». Décidé avant de coder F3/F4 : ajouter la colonne plus tard imposerait de modifier une table déjà remplie et du code déjà écrit.
**Ce qui ne change pas** (aucune synchronisation) :
- La recette reste un modèle fixe : ses ingrédients, ses portions et sa fiche détail ne dépendent jamais du planning.
- Les étapes de préparation ne sont **pas** recalculées (texte libre, impossible à ajuster de façon fiable).
- Le coût par portion est inchangé (il est déjà ramené à 1 portion).
**Règle associée** : les étapes **n'écrivent pas de quantités** (« Cuire les pâtes », pas « Cuire 200 g de pâtes ») ; les quantités ne vivent que dans la liste d'ingrédients. S'applique au seed et est rappelée dans le formulaire.
**Arrondi** : par ingrédient, on somme les quantités exactes (fractions) de tous les repas de la période, puis on arrondit **une seule fois, au supérieur** (on n'achète pas 0,5 œuf). Le coût est calculé sur la quantité exacte et arrondi une seule fois, au total. *(Arrondi du coût remplacé par D15 : une fois par ligne, puis sommes.)*
**Écarté** : Toujours compter la recette entière (liste fausse pour un étudiant seul) ; recalculer les étapes ou la fiche recette (fragile, sans gain pour la liste) ; arrondir repas par repas (arrondis cumulés) ; reporter en V2 (coût de migration plus élevé une fois F3/F4 codés).

## D8 — Design system V1 « Cahier » (26/11/2026)

**Choix** : Charte « cahier d'étudiant » (papier `#F6F3EC`, encre `#171512`, tomate `#E8452C`, beurre `#FFD45C`, traits 1,5 px, ombre décalée) en CSS natif : `tokens.css` (variables), `components.css`, `style.css`. Documentation : `docs/DESIGN_SYSTEM.md`.
**Raison** : Identité visuelle cohérente sur les 4 écrans, sans dépendance ni build ; une seule source de vérité pour les couleurs.
**Polices** : Bricolage Grotesque et DM Sans (OFL) en fichiers locaux dans `frontend/fonts/` (ajoutées le 29/11/2026, #26 T7), jamais via Google Fonts (pas d'appel réseau externe).
**Écarté** : Framework CSS (Tailwind, Bootstrap), préprocesseur (Sass), polices en ligne.
**Mise à jour (29/11/2026, #10)** : le beurre est aussi autorisé pour le **bandeau de la fiche recette** (assiette avec l'initiale), comme la maquette, alors qu'il était réservé aux prix et au jour courant. Les régimes s'affichent en **points de couleur suivis du libellé** (« • Végé • Sans gluten ») sur la fiche et le catalogue ; les puces pastel restent pour les filtres (F2). Les assiettes gardent l'initiale du nom : la base n'a ni image ni couleur par recette.

## D9 — Fromages et drapeaux de régime (28/11/2026)

**Choix** : Une recette avec du fromage (parmesan, emmental, pesto) peut être marquée végétarienne et halal. Les drapeaux restent **déclaratifs** (D2) : la présure n'est pas vérifiée.
**Raison** : Convention courante en France ; retirer ces drapeaux viderait une grande partie du filtre végétarien du seed (recettes 1, 4, 10, 16, 22) et casserait les pré-requis de CN2.
**Limite assumée** : Le parmigiano et beaucoup d'emmentals sont faits avec de la présure animale ; un végétarien ou un mangeur halal strict doit vérifier l'étiquette. Vérification automatique ou certification : hors périmètre (SPEC, section 3).
**Écarté** : Retirer les drapeaux des recettes au fromage ; ajouter des ingrédients « fromage végétarien » (création d'ingrédient hors périmètre, D1).

## D10 — Écarts avec la maquette V1 (29/11/2026)

**Contexte** : La maquette V1 « Cahier » (D8) montre des écrans et des éléments absents de la SPEC v2.1. Chacun est tranché ici avant de coder F3 et F4 (issue #26, lot B).

**Acceptés dans le MVP** (SPEC v2.2, cas de test v2.3) :
- **Accueil (F5)**, page de démarrage : blocs « Aujourd'hui », « Ma semaine », « Créneaux libres » (d'aujourd'hui à dimanche) et « Les moins chères » (5 recettes). Le montant de « Ma semaine » est **le total de la liste de courses de la semaine** (calcul F4 réutilisé) : un seul chiffre, celui que l'étudiant paiera, sans 2e règle de calcul.
- **Fenêtre de choix de recette**, partout (Planning et Accueil), **à la place du menu déroulant de D4** : un seul composant pour tous les créneaux. Elle affiche nom, temps, coût par portion et badges régime, du moins cher au plus cher. `<dialog>` natif : focus dans la fenêtre, Échap pour fermer, retour du focus.
- **Ajouter au planning depuis la fiche recette** : date (par défaut aujourd'hui), créneau, portions (par défaut celles de la recette, D7). Créneau déjà occupé → **refus en 409**, rien n'est écrasé (même logique que D6).
- **Liste de courses** : « Dans le panier » (cochés / total) et « Reste à payer » (arrondi une seule fois sur la somme exacte des lignes non cochées, comme le total). *(Calcul remplacé par D15 : somme des lignes non cochées déjà arrondies.)*

**Raison** : L'Accueil et l'ajout depuis la fiche raccourcissent le parcours principal (« qu'est-ce que je mange, combien je paie ») sans nouvelle donnée : ils réutilisent F2, F3 et F4. La fenêtre remplace le menu pour avoir le même geste partout ; les deux compteurs de courses se calculent à partir de données déjà présentes.
**Coût assumé** : 1 écran, 1 composant de fenêtre et 1 route d'ajout de plus ; 3 cas de test de plus (CN8, CN9, CL4). La fenêtre demande plus de soin d'accessibilité que le `<select>` natif.
**Écarté (reporté dans `humain/DEPASSEMENT.md`)** : compteur de répétitions et recherche dans la fenêtre (piste 10), colonne « Recettes » des ingrédients (piste 11).
**Déjà tranché ailleurs** : polices de la maquette chargées par Google Fonts → interdit par D8, fichiers locaux à ajouter (#26, T7).

## D11 — Suppression d'une recette : bloquée seulement par un repas à venir (29/11/2026)

**Contexte** : Avec D6, une recette cuisinée une seule fois ne pouvait plus être supprimée sans effacer son repas passé du planning : le catalogue se figeait (issue #11).
**Choix** : Une recette planifiée **aujourd'hui ou plus tard** (`meal_date >= aujourd'hui`) reste protégée : refus en 409, message « Impossible de supprimer cette recette car elle est planifiée dans un repas à venir. ». Une recette planifiée **seulement avant aujourd'hui** est supprimée avec ses repas passés, dans **une transaction** (repas passés, puis recette ; ingrédients et étapes suivent par `CASCADE`).
**Raison** : Garde l'intention de D6 (ne jamais vider en silence un créneau qui reste à cuisiner) sans bloquer le catalogue ; l'historique des plannings est hors périmètre (SPEC F3). Aujourd'hui compte comme « à venir » : pas de règle sur l'heure ni sur le créneau.
**Détails** : La date du jour vient de PHP (fuseau de `backend/bootstrap.php`), pas de `date('now')` de SQLite (UTC). Le schéma ne change pas : c'est le `ON DELETE RESTRICT` de `meal_planning` qui bloque (les repas passés sont supprimés juste avant, dans la même transaction), traduit en 409 par le Repository. La fiche reçoit les compteurs (`meals`) pour prévenir avant le clic.
**Coût assumé** : La liste de courses de la semaine ou du mois courant perd les ingrédients des repas passés de la recette supprimée (courses normalement déjà faites). 1 cas de test de plus (CL5).
**Écarté** : `ON DELETE SET NULL` (repas passés sans recette à gérer dans planning et courses) ; archivage de la recette (corbeille, hors périmètre) ; `CASCADE` sur tout le planning (viderait des créneaux à venir).

## D12 — Images des ingrédients et des plats du seed générées par IA ; envoi de photo reporté (29/11/2026) — dépassement

**Contexte** : Reconnaître un ingrédient au nom seul est difficile (au magasin surtout). Le design system interdit les images (D8, « Sobriété ») et l'application n'appelle aucune API externe. Issues #44 (ingrédients et plats du seed) et #45 (photo envoyée par l'utilisateur), `humain/DEPASSEMENT.md` pistes 12 et 13.
**Test du 29/11/2026** (6 ingrédients, à l'aveugle, en 96, 48, 32 et 24 px : tomate, carotte, œuf, parmesan, colin, tofu) :
- **SVG dessinés par Claude** : tomate, carotte, œuf reconnus ; parmesan à moitié ; **colin et tofu non reconnus**.
- **Images réalistes générées par Gemini** (même modèle de prompt) : **les 6 reconnues**, style homogène ; colin et tofu peu lisibles sous 40 px (clairs sur fond clair).

**Choix (ingrédients, #44)** : Une image par ingrédient (44), **générée par IA pendant le développement**, relue par un humain, puis enregistrée dans le dépôt (`frontend/img/ingredients/`, WebP 256 px, ~10 Ko). Le nom du fichier est écrit à la main dans le seed (colonne `ingredients.image`, `CHECK` sur le format). Affichée à côté du nom, en 40 px minimum, sur l'écran Ingrédients, la fiche recette et la liste de courses. Le `<select>` du formulaire reste sans image.
**Choix (plats du seed, #44)** : Même procédé pour les **25 recettes du seed** (`frontend/img/recipes/`, colonne `recipes.image` **facultative**), mais en **WebP 384 px** (~15 Ko) : la grande assiette de la fiche fait 12 rem (192 px, ×2 pour les écrans Retina). Vue de dessus, assiette centrée qui remplit 88 % du cadre (originaux recadrés si besoin), pour un rendu identique dans le cercle de l'assiette. L'image remplace l'initiale dans l'assiette (catalogue, Accueil, fiche, fenêtre de choix) ; une recette sans image, dont toute recette créée par l'utilisateur, garde l'initiale (D8). Créer ou modifier une recette ne touche pas à `image`.
**Modèle de prompt** : « Photo culinaire réaliste de [sujet précis], seul, centré, vue de trois quarts légèrement plongeante, posé sur un fond uni couleur papier crème (#F6F3EC), lumière naturelle douce venant de la gauche, ombre légère, netteté sur tout le sujet. Sans texte, sans emballage, sans marque, sans logo, sans couverts, sans autre aliment. Format carré 1:1. » Les sujets ambigus sont précisés (emmental **râpé**, tomates **concassées**, bouillon cube **déballé**…). Pour un plat : « …de [nom du plat] avec [ingrédients principaux du seed], servi dans une assiette… », vue de trois quarts, même fond et même lumière ; relu **avec la liste d'ingrédients de la recette** (pas la version « classique » du plat). Outil, date et sujet de chaque image tracés dans `docs/IMAGES.md`.
**Raison** : Seule option du test qui fait reconnaître les ingrédients transformés ; style uniforme (même fond, même lumière) ; aucune API à l'exécution ; ~450 Ko pour 44 images, ~370 Ko de plus pour 25 plats. Le référentiel est en lecture seule (D1) : toutes les images sont connues d'avance, sans repli à gérer.
**Coût assumé** : Générer, relire et refaire 69 images ; deux colonnes de plus ; une vérification de plus dans `scripts/verify.sh` ; la règle « Sobriété » de D8 s'assouplit pour ces images locales. Une image IA peut être fausse (détail inventé) : la relecture humaine est obligatoire, comme pour les prix du seed. **Limite** : modifier complètement une recette du seed garde son image ; seule la suppression la retire, en attendant #45.
**Écarté** : SVG dessinés (colin et tofu non reconnus au test) ; emoji (une dizaine d'ingrédients sans équivalent, doublons 🧀 🐟 🥬 🥒 🫘, rendu selon l'OS) ; picto par rayon (ne distingue pas deux légumes) ; photos libres (Wikimedia, Pexels : fonds et angles disparates, 44 crédits) ; API d'images à l'exécution (interdit, panne en démo) ; originaux de 2048 px dans le dépôt (~100 Mo).

**Photos des recettes (#45)** : L'envoi d'une photo par l'utilisateur (création ou modification d'une recette) est **reporté** et demandera sa propre décision avant de coder. C'est la première route non JSON (`multipart/form-data`, les routes JSON refusent le reste en 415), un fichier écrit hors transaction, une extension GD à installer dans l'image Docker pour ré-encoder l'image (EXIF, position GPS, contenu caché) et des contrôles de sécurité d'envoi (OWASP). Sans photo, l'assiette avec l'initiale (D8) reste le repli. Cette décision devra réunir les deux origines d'images (fichiers du dépôt pour le seed, volume Docker pour les envois) sans jamais supprimer un fichier du dépôt. **Tranché par D21.**

## D13 — Planning : « Changer » une recette planifiée (29/11/2026)

**Contexte** : D10 n'ouvre la fenêtre de choix que depuis un créneau vide, alors que l'issue #13 demande qu'une autre recette **remplace** la précédente (une recette par date × créneau). Sans action dédiée, il faut vider le créneau (×) puis en choisir une autre.
**Choix** : Un créneau rempli propose « Changer », qui ouvre la même fenêtre de choix. La nouvelle recette remplace l'ancienne, avec **ses** portions (D7). Côté API, `PUT /api/planning/{date}/{slot}` ajoute ou remplace (upsert sur `UNIQUE(meal_date, meal_slot)`).
**Raison** : Un seul geste au lieu de deux, sans nouvelle route ni nouvelle fenêtre ; le planning est l'endroit où l'on réorganise ses repas.
**Ce qui ne change pas** : L'ajout depuis la fiche recette (D10, #37) **refuse** toujours un créneau pris (409, rien n'est écrasé) : depuis la fiche, l'utilisateur ne voit pas le planning et ne doit pas écraser un repas par mégarde. Sa route est `POST /api/planning` (#37) : `INSERT … ON CONFLICT DO NOTHING`, puis, si rien n'est écrit, lecture du créneau (409 avec le nom de la recette en place, ou 404 si la recette n'existe plus). Pas de violation de contrainte à intercepter, même avec deux onglets.
**Écarté** : Retirer puis ajouter (deux gestes, pas de remplacement) ; menu déroulant par créneau (remplacé par D10).

## D14 — Écran Courses : nombre de repas et libellés courts (29/11/2026)

**Contexte** : La maquette V1 affiche, sous le titre « Courses », la période suivie du nombre de repas (« Du 23 au 29 novembre · 9 repas ») et un sélecteur « Aujourd'hui | Semaine | Mois ». La SPEC v2.2 ne prévoit pas ce compteur et écrit « Cette semaine » / « Ce mois » (relu lors de la revue de #15).
**Choix** :
- Le sous-titre affiche le **nombre de repas planifiés sur la période** (« · 9 repas », « repas » invariable). L'API le renvoie (`meal_count` de `GET /api/shopping`), compté par `ShoppingRepository` sur les mêmes bornes que la liste.
- Le sélecteur devient « Aujourd'hui | Semaine | Mois » ; « Semaine » reste le choix par défaut.
**Raison** : Le compteur explique d'où vient la liste (« 9 repas → ces quantités ») sans nouvelle donnée ni nouvelle règle : un `COUNT` sur le planning déjà lu. Les libellés courts tiennent sur une ligne sur mobile ; le titre « Courses » et les dates du sous-titre disent déjà qu'il s'agit de la période courante.
**Coût assumé** : 1 requête et 1 champ d'API de plus ; SPEC (v2.3) et cas de test (v2.5) mis à jour pour les libellés.
**Écarté** : Sous-total par rayon (chaque sous-total arrondi séparément : leur somme peut différer d'un centime du total, qui est aussi celui de l'Accueil, D10) *(revu par D15 : accepté avec un arrondi par ligne)* ; compter les repas côté front (il ne reçoit que les ingrédients agrégés).

## D15 — Écran Courses : ticket de caisse, sous-total par rayon et « Tout décocher » (29/11/2026)

**Contexte** : La maquette V1 affiche un sous-total par rayon et le ticket dans une colonne de droite, avec un bouton « Tout décocher ». D14 avait écarté le sous-total : avec l'arrondi unique (D7, D10), la somme des rayons pouvait différer d'un centime du total. Le même écart existait déjà entre les lignes affichées et le total (relu lors de la revue de #16).
**Choix** :
- **Arrondi comme un ticket de caisse** : le coût de chaque ligne est calculé sur la quantité exacte puis arrondi au centime **une seule fois** ; le sous-total d'un rayon, le total et « Reste à payer » sont des **sommes de ces lignes arrondies**. Remplace, pour la liste de courses, l'arrondi unique au total de D7 et D10.
- **Sous-total par rayon** à droite du nom du rayon, calculé par l'API (`aisle_totals` de `GET /api/shopping`) : le front ne fait aucun calcul d'argent.
- **Colonne de droite** : le ticket (« Dans le panier », « Reste à payer », total) et le bouton restent visibles au défilement ; ils passent sous la liste sur téléphone et iPad (même mise en page que le panneau de la fiche recette).
- Le bouton « Réinitialiser les cases » devient **« Tout décocher »** (même route `DELETE /api/shopping/checks?period=…`, seule la période affichée est décochée).
- L'Accueil (F5, « Ma semaine ») **doit** reprendre `total_cents` de `ShoppingListService` (période `week`) et ne jamais recalculer ce total : un seul calcul, un seul chiffre.
**Raison** : Tout ce qui est affiché s'additionne (lignes → rayons → total ; lignes non cochées → reste à payer), comme sur un vrai ticket : l'étudiant peut vérifier à la main. Le sous-total aide à préparer son passage rayon par rayon.
**Coût assumé** : Le total peut s'écarter de quelques centimes du coût exact (chaque ligne perd ou gagne au plus ½ centime) ; 1 champ d'API de plus ; SPEC (v2.4), DATA_MODEL, DESIGN_SYSTEM, AGENTS.md et cas de test (CN5) mis à jour.
**Écarté** : Garder l'arrondi unique et accepter un écart d'un centime entre rayons et total (incohérence visible) ; répartir les centimes d'arrondi entre rayons pour tomber juste (plus de code, un rayon afficherait un centime de plus que ses lignes) ; calculer les sous-totaux dans le front (calcul métier hors des Services).

## D16 — Planning : vue Mois en lecture, état dans l'adresse (30/11/2026)

**Contexte** : Issue #14 (vues Jour et Mois, navigation). La SPEC demande d'assigner et de retirer « dans les trois vues », mais une case du calendrier est trop petite pour le nom, le prix, « Changer », le compteur et × (interview de spec de #14).
**Choix** :
- **Vue Mois en lecture** : chaque jour du mois affiche seulement le nom de ses plats (Midi / Soir) et est un bouton qui ouvre **sa vue Jour**, où l'on ajoute, change ou retire. Les jours grisés (hors du mois) n'ont ni repas ni bouton.
- **Changer de vue** part d'**aujourd'hui** s'il est dans la période affichée, sinon de son **premier jour** (lundi de la semaine, 1er du mois). Ex. : semaine du 28 décembre au 3 janvier → Mois : décembre.
- **Le serveur calcule tout** : bornes, jours de la période (`days`), grille du mois (`grid`, du lundi avant le 1er au dimanche après le dernier jour), dates de ◀ ▶, date de départ (`anchor`) et nombre de créneaux (`slot_count`) dans `GET /api/planning?view=day|week|month&date=…`. Le navigateur renvoie ces valeurs sans calculer de date.
- **Vue et date gardées dans l'adresse** (`#/planning?view=month&date=2027-01-01`) : retour arrière et rafraîchissement retrouvent la période ; le menu « Planning » revient à la semaine courante. ◀ ▶ et le sélecteur remplacent l'adresse (`replaceState`, pas d'entrée par clic) ; ouvrir un jour depuis le mois en ajoute une (`pushState`) : le retour arrière ramène au mois.
- **Titre de la semaine** : sans année (SPEC), sauf si la semaine change d'année (« Semaine du 28 décembre 2026 au 3 janvier 2027 ») ou n'est pas dans l'année en cours (« Semaine du 4 au 10 janvier 2027 »).
- **Sous-titre** : « N repas sur 2 / 14 / 2 × jours du mois ».
- **Vue Jour (maquette)** : une carte par créneau (Midi, Soir) avec grande assiette, nom, « 10 min · 1,19 € la portion », compteur « − 2 pers. + », **coût du repas** et « Changer » / « Retirer du créneau » ; créneau vide : « Rien de prévu » et « + Choisir une recette ». Le coût du repas (`cost_cents` de chaque repas dans `GET /api/planning`) suit la proportion de D7 (coût de la recette × portions du repas ÷ portions de la recette), calculé par `RecipeCostService` et **arrondi une seule fois** : 3 portions à 1,49 € donnent 4,46 €, pas 4,47 €. La recette elle-même ne change pas (D7).
**Raison** : Un calendrier lisible d'un coup d'œil ; les actions restent à un clic, dans une vue où elles tiennent. Un seul endroit pour les règles de dates (PHP, fuseau de `bootstrap.php`).
**Coût assumé** : En vue Mois, ajouter un repas demande un clic de plus ; SPEC (v2.5), DESIGN_SYSTEM et cas de test (CN6, CL6) mis à jour.
**Écarté** : Créneaux complets dans chaque case (illisible, surtout sur mobile) ; menu déroulant par créneau (D4, remplacé par D10) ; calculer les dates dans le navigateur (deux règles de fuseau et de mois à maintenir) ; garder la période en `localStorage` (perdue d'un onglet à l'autre, invisible dans l'adresse).

## D17 — Recherche de recettes par nom et compteur de répétitions (01/12/2026) — dépassement

**Contexte** : Issue #41 (piste 10 de `humain/DEPASSEMENT.md`, ajoutée par la PR #39). Quand le catalogue grandit, les filtres de F2 ne suffisent plus pour retrouver un plat précis, et la fenêtre de choix du planning (D10) n'aide pas à varier les repas.
**Choix** :
- **Règle de recherche** : une recette est gardée si son **nom contient** le texte saisi, sans tenir compte de la casse ni des accents (« creme » trouve « Pâtes crème… », « PATES » trouve « Pâtes… »). La comparaison se fait côté serveur avec `NameSorter::normalize()`, le même que pour le tri : `COLLATE NOCASE` ne gère pas les accents. Pas de recherche dans les ingrédients ni les étapes, pas de recherche approchée.
- **Un seul paramètre, une seule implémentation** : `q` de `GET /api/recipes`, combiné aux régimes, au budget et au temps (ET logique) ; le tri reste celui de F2 (coût puis nom). Le catalogue et la fenêtre de choix appellent la même route.
- **Texte vide** : un texte vide ou fait seulement d'espaces (supprimés en début et en fin) désactive le filtre, comme un régime ou un curseur non renseigné.
- **Longueur maximale : 100 caractères** (comptés en caractères, pas en octets). Au-delà : 422, `{"errors": {"q": "Recherche trop longue : 100 caractères au plus."}}`. Aucun nom de recette n'approche cette taille ; la limite évite seulement d'envoyer un texte démesuré à la comparaison.
- **Compteur de répétitions** : la fenêtre de choix affiche « déjà 2× cette semaine » à côté d'une recette déjà planifiée dans la **semaine du créneau choisi** (lundi → dimanche), rien si 0. Le nombre de repas par recette vient d'une route dédiée, `GET /api/planning/counts?date=AAAA-MM-JJ` (`{"recipe_id": n}` pour la semaine de cette date), calculée en une seule requête `GROUP BY` ; les bornes de la semaine sont celles de `PeriodService`. Un repas compte une fois, quelle que soit sa portion.
**Raison** : Une règle, un endroit, un test ; le planning garde ses données (le catalogue ne connaît pas le planning), et le front n'a aucune date ni aucun calcul à faire.
**Coût assumé** : 1 paramètre et 1 route d'API de plus, 1 requête de plus à l'ouverture de la fenêtre de choix ; SPEC (v2.7) et cas de test (CN11, v2.9) mis à jour.
**Écarté** : Ajouter le compteur à `GET /api/recipes` (mélange catalogue et planning, et le catalogue serait recalculé pour une semaine) ; filtrer côté navigateur (deuxième implémentation de la règle, accents à gérer deux fois) ; `LIKE` en SQL (pas d'accents) ; recherche approchée et suggestions automatiques (hors périmètre de l'issue).

## D18 — Recherche d'ingrédients par nom, sans tri (02/12/2026) — dépassement

**Contexte** : Issue #42 (piste 4 de `humain/DEPASSEMENT.md`). Retrouver un ingrédient dans le référentiel (F0) et dans la liste déroulante du formulaire de recette (F1) demande de parcourir 44 lignes réparties en 6 rayons.
**Choix** :
- **Même règle que D17** : un ingrédient est gardé si son **nom contient** le texte saisi, sans tenir compte de la casse ni des accents (« oeuf » trouve « Œufs » et « Bœuf haché »). Paramètre `q` de `GET /api/ingredients`, comparé côté serveur avec `NameSorter` ; texte vide ou fait d'espaces = pas de filtre ; plus de 100 caractères → 422, même message que pour les recettes. La lecture de `q` est partagée par les deux routes (un seul validateur).
- **Recherche côté serveur**, alors que la liste complète est déjà chargée : une seule implémentation de la règle des accents, validée et testable au `curl` (même raison que D17).
- **Écran Ingrédients** : un champ de recherche au-dessus des cartes de rayon ; un rayon sans résultat disparaît, les comptes suivent ; aucun résultat → « Aucun ingrédient ne correspond. » et un bouton pour vider la recherche.
- **Formulaire de recette** : chaque ligne garde son `<select>` (l'identifiant envoyé ne change pas : CL1 et le refus des doublons restent intacts) ; un champ de recherche au-dessus en filtre les options. L'ingrédient déjà choisi reste toujours dans la liste, même s'il ne correspond pas, pour ne pas perdre un choix sans prévenir.
- **Champ** : celui de D17 (`searchField()`), même délai de 300 ms, Entrée lance la recherche sans envoyer le formulaire.
**Raison** : Une règle, un endroit, un test ; le formulaire n'a rien à revalider puisque la valeur envoyée reste l'identifiant.
**Coût assumé** : 1 paramètre d'API ; 1 requête par recherche dans une ligne du formulaire ; SPEC (v2.8) et cas de test (CN12, v2.10) mis à jour.
**Écarté** : Tri par nom ou par prix (prévu par l'issue, retiré pour rester simple : les rayons gardent l'ordre de la SPEC, les noms l'ordre alphabétique) ; filtrer côté navigateur (deuxième règle des accents) ; `<input list>` + `<datalist>` (le navigateur filtre lui-même, sans ignorer les accents, et il faudrait retraduire un texte en identifiant) ; pagination (44 ingrédients).

## D19 — Copier et imprimer la liste de courses (02/12/2026) — dépassement

**Contexte** : Issue #70 (piste 14 de `humain/DEPASSEMENT.md`). La liste de courses ne sort pas de l'application : impossible de l'envoyer par message ou de l'emporter sur papier. F4 excluait « export PDF, partage » ; cette décision précise l'exclusion sans l'annuler.
**Choix** :
- **« Copier la liste »** copie un texte brut : une ligne de titre (« Liste de courses · » + période et nombre de repas, comme le sous-titre de l'écran), puis un bloc par rayon dans l'ordre de l'écran (nom du rayon, puis une ligne par ingrédient « - quantité unité nom », quantité écrite comme à l'écran : « 400 g », « 250 mL », « × 3 » pour les pièces), puis « Total estimé : 12,34 € » en dernière ligne.
- **Articles cochés** : gardés et suivis de « (pris) ». Le texte reprend exactement les lignes de l'écran et son total est celui du ticket.
- **Une seule source** : le texte est construit à partir de la dernière réponse de `GET /api/shopping` (relue après chaque case), avec les fonctions d'affichage de l'écran (`formatPeriod`, `groupByAisle`, `formatQuantity`, `formatEuros`). Aucune seconde formule de quantité ou de coût. Module unique `frontend/js/shoppingText.js`, sans DOM.
- **Copie** : `navigator.clipboard.writeText` (`localhost` est un contexte sécurisé). Message « Liste copiée. » annoncé aux lecteurs d'écran (`role="status"`). En cas d'échec (API absente, permission refusée), le texte s'affiche dans un champ en lecture seule, déjà sélectionné, avec la consigne de le copier à la main.
- **« Imprimer »** ouvre l'impression du navigateur (`window.print()`) avec une feuille `@media print` : sans menu, boutons, sélecteur ni messages ; cases à cocher vides (à cocher au stylo), lignes déjà prises barrées comme à l'écran ; aucun fond de couleur indispensable ; un rayon n'est pas coupé entre deux pages.
- **Liste vide, en chargement ou case en cours d'enregistrement** : les deux boutons sont désactivés (le texte ne correspondrait plus à l'écran).
**Raison** : Aucun changement côté serveur, aucune dépendance ; le texte et l'impression ne peuvent pas diverger de l'écran puisqu'ils en reprennent les données et les fonctions.
**Coût assumé** : 1 module front et une feuille d'impression ; SPEC (v2.9) et cas de test (CN13, v2.11) mis à jour.
**Écarté** : `document.execCommand('copy')` (obsolète ; le champ sélectionnable suffit comme repli) ; PDF généré par le serveur (bibliothèque externe, hors périmètre) ; envoi direct par mail ou SMS et partage entre utilisateurs (hors périmètre) ; articles cochés retirés du texte (le dernier montant ne correspondrait plus au total de l'écran).

## D20 — Recettes favorites : colonne, routes idempotentes, filtre gardé dans l'adresse (02/12/2026) — dépassement

**Contexte** : Issue #67. Retrouver vite les recettes qu'on refait souvent, sans compte (un seul utilisateur).
**Choix** :
- **Stockage** : colonne `recipes.is_favorite` (0/1, `CHECK`), comme les drapeaux de régime ; schéma v4 (`--reset` nécessaire). Supprimer la recette supprime son favori avec la ligne ; `create()` et `update()` ne l'écrivent pas : une recette créée n'est pas favorite, une recette modifiée le reste.
- **API** : `PUT /api/recipes/{id}/favorite` ajoute, `DELETE` retire ; les deux répondent 200 `{"id", "is_favorite"}`, même réponse si la demande est répétée (idempotent) ; id inexistant → 404 « Recette introuvable. ». Simple écriture d'une ligne, sans transaction ; `RecipeService::setFavorite()` traduit l'id inexistant en 404, comme `delete()`. `is_favorite` est renvoyé dans la liste et dans la fiche.
- **Filtre** : paramètre `favorites=1` de `GET /api/recipes`, combiné aux autres filtres (ET logique) dans `RecipeFilterService` ; vide = inactif, autre valeur → 422. Le tri ne change pas (coût puis nom).
- **Écran** : un vrai `<button>` cœur avec `aria-pressed` et un libellé neutre (« … en favori » : c'est `aria-pressed` qui dit l'état ; « Ajouter … » annoncé « enfoncé » se contredirait), sur chaque carte du catalogue (au-dessus du lien étendu : le clic n'ouvre pas la fiche) et sur la fiche. Tant que la requête n'a pas répondu, les clics sont ignorés (`aria-busy`, et non `disabled`, qui ferait perdre le focus au clavier) : pas de réponses dans le désordre, l'état affiché est celui enregistré. Avec « Mes favoris » coché, retirer un cœur enlève la carte sur place, sans relire le catalogue ; le compteur suit et le focus passe au cœur suivant.
- **Case « Mes favoris » gardée dans l'adresse** (`#/recipes?favorites=1`, `replaceState`, comme la période du planning en D16) : elle reste cochée après rechargement. Les autres filtres ne sont pas gardés (non demandé).
**Raison** : Le moins de code possible pour une information par recette ; une règle de filtre, un endroit, testable au `curl`.
**Coût assumé** : 1 colonne, 2 routes, 1 paramètre ; SPEC (v2.10), DATA_MODEL et cas de test (CN14) mis à jour.
**Écarté** : Table `favorites` (jointure et `CASCADE` pour un seul booléen) ; route qui inverse l'état (« toggle » : deux clics rapides donnent un résultat imprévisible) ; `localStorage` pour les favoris ou la case (invisible au serveur, perdu d'un navigateur à l'autre) ; cœur dans la fenêtre de choix, à l'Accueil ou dans la liste de courses (hors périmètre de l'issue).

## D21 — Photo d'une recette envoyée par l'utilisateur (02/12/2026) — dépassement

**Contexte** : Issue #45 (piste 13 de `humain/DEPASSEMENT.md`), reportée par D12. Première route qui reçoit un fichier : les routes JSON refusent tout autre corps (415, #26). Deux origines d'images : les 25 plats du seed (fichiers du dépôt, D12) et les photos envoyées.
**Choix** :
- **Routes** : `PUT /api/recipes/{id}/photo` (le **corps est le fichier lui-même**, pas un formulaire `multipart`) → 200 `{"image": "…"}` ; `DELETE /api/recipes/{id}/photo` → 204 (même sans photo) ; `GET /api/recipes/{id}/photo` → l'image, `Content-Type: image/webp` fixé par le serveur, `nosniff`, 404 si la recette n'a pas de photo. Les routes JSON de la recette ne changent pas (D12 : elles ne touchent pas à `image`). Le formulaire enregistre la recette, puis envoie, remplace ou retire la photo.
- **Contrôles (422, champ `photo`)**, dans cet ordre : fichier vide ; plus de **8 Mo** (lecture arrêtée à 8 Mo + 1 octet) ; type lu dans le **contenu** (`finfo`) : JPEG, PNG ou WebP seulement (l'extension et le `Content-Type` du navigateur sont ignorés) ; dimensions lues dans l'en-tête (`getimagesizefromstring`) **avant** de décoder : **16 mégapixels** au plus (largeur × hauteur ; bombe de décompression) ; image illisible.
- **Redressement** : un téléphone enregistre souvent la photo couchée et note son sens dans l'EXIF (`Orientation`), que GD ignore et que le ré-encodage efface ; l'extension **exif** lit ce sens (JPEG seulement) et GD tourne l'image avant de la ré-encoder. Sans cela, une photo prise en portrait s'afficherait tournée de 90°.
- **Ré-encodage GD** en WebP, **384 px au plus** par côté (comme les plats du seed, D12) (proportions gardées, jamais agrandie) : les métadonnées (EXIF, **position GPS** des photos de téléphone) et tout contenu caché disparaissent.
- **Stockage** : `database/data/photos/`, dans le volume Docker de la base (jamais dans `frontend/` ni dans le dépôt, `.gitignore`). Nom généré par le serveur : `bin2hex(random_bytes(16)).webp` ; aucun chemin n'est construit avec une donnée reçue, et `PhotoStorage` refuse tout nom qui ne respecte pas le `CHECK` de `recipes.image`.
- **Une seule colonne, un seul dossier** : `init.php` copie les images des 25 plats du seed (`frontend/img/recipes/`) dans `database/data/photos/` à la création de la base ; `--reset` vide d'abord ce dossier. `recipes.image` désigne toujours un fichier du volume : remplacer ou retirer l'image d'un plat du seed supprime la **copie**, jamais un fichier du dépôt. `SCHEMA_VERSION` passe à 5 (une base de version 4 n'a pas les copies : elle est refusée jusqu'au `--reset`).
- **Cohérence fichier / base** (le fichier n'est pas transactionnel) : écrire le nouveau fichier → mettre à jour la base → si la base échoue (ou si la recette n'existe plus), supprimer le nouveau fichier ; l'ancien fichier n'est supprimé **qu'après** le commit. Supprimer une recette (D11) supprime sa photo après le commit. Un fichier qu'on n'arrive pas à supprimer est journalisé, sans erreur pour l'utilisateur (la base est déjà juste ; au pire un fichier orphelin dans le volume).
- **Cache** : le front ajoute `?v=<nom du fichier>` à l'adresse de l'image ; une photo remplacée change d'adresse et s'affiche tout de suite. Le serveur répond `Cache-Control: no-cache` et `ETag` (304 si inchangée).
- **Extensions GD et exif dans le `Dockerfile`** (`docker-php-ext-install gd exif`, avec les bibliothèques système jpeg, png et webp) : extensions officielles de PHP, compilées dans l'image, pas des dépendances Composer ni des services externes. `fileinfo` est déjà dans l'image.
- **Limites revues le 02/12/2026** (mesures sur la branche) : le ticket proposait 2 Mo, 4000 px par côté et 800 px en sortie. Une photo de téléphone de 12 Mpx (4032 × 3024) était refusée (plus de 4000 px, et souvent 2 à 5 Mo) ; et 800 px stockait ~4 fois plus de pixels que l'écran n'en affiche (assiette de 192 px, 384 px en Retina) : 32 à 38 Ko au lieu de 11 à 14 Ko, pour le même rendu. Le stockage ne dépend que de la sortie (384 px) ; l'entrée n'est limitée que par la mémoire du décodage (~4 octets par pixel, `memory_limit` de 128 Mo), d'où une limite en **pixels** (16 Mpx ≈ 64 Mo) plutôt que par côté, et 8 Mo de fichier.
**Raison** : Le `PUT` avec le fichier brut fonctionne en PHP 8.3 : PHP ne lit le `multipart/form-data` (et ne remplit `$_FILES`) que pour un `POST`, `request_parse_body()` n'existe qu'à partir de PHP 8.4. Pas de `$_FILES`, donc pas de `upload_max_filesize` ni de `post_max_size` à régler (et pas de `$_FILES` vidé sans erreur). La protection du 415 est gardée : un `PUT` ou un `DELETE` venant d'un autre site déclenche toujours la vérification CORS du navigateur, refusée ici. Une seule colonne et un seul dossier : une seule route de lecture, une seule règle de suppression, aucun risque d'effacer un fichier du dépôt.
**Coût assumé** : 3 routes, 1 Validator, 1 Service, 1 classe d'infrastructure, 1 exception ; l'image Docker est plus longue à construire ; les 25 images du seed existent deux fois (~370 Ko copiés dans le volume) ; une base existante doit être recréée (`--reset`). SPEC (v2.11), DATA_MODEL et cas de test (CN15, CL7) mis à jour.
**Écarté** : `PUT` en `multipart` (non lu par PHP 8.3) ; `POST` en `multipart` (réglages `upload_max_filesize` / `post_max_size` dans l'image Docker et sur chaque machine) ; photo envoyée dans le JSON en base64 (+33 % de poids, limite de taille du JSON à revoir) ; deux colonnes `image` (dépôt) et `photo` (volume) (deux chemins de lecture, priorité à gérer) ; servir les photos comme fichiers statiques (le dossier du volume serait exposé en entier) ; garder le format d'origine sans ré-encoder (EXIF et GPS conservés, contenu caché possible) ; recadrage dans l'application, plusieurs photos, photo depuis une URL (hors périmètre de l'issue).

## D22 — Mode cuisine : étapes en plein écran avec minuteur (02/12/2026) — dépassement

**Contexte** : Issue #69 (piste 15 de `humain/DEPASSEMENT.md`). En cuisinant, la fiche recette oblige à faire défiler la page avec les mains occupées, et rien ne permet de minuter une cuisson. Numérotation : D19 à D21 reviennent aux PR #75 (copier / imprimer, #70), #78 (favoris, #67) et #76 (photo d'un plat, #45), fusionnées avant celle-ci.
**Choix** :
- **Fenêtre plein écran plutôt qu'une route** : « Cuisiner » ouvre un `<dialog>` modal par-dessus la fiche, avec le cycle de vie commun `openModal()` (Échap ferme, le focus revient au bouton, un changement d'écran ferme la fenêtre). La recette déjà chargée par la fiche est réutilisée : aucun appel serveur, et la fiche est retrouvée telle quelle, à la même position.
- **Étapes** : une à la fois, en grand (`textContent`), « Étape 2 sur 4 » ; « Précédent » désactivé à la première ; « Suivant » devient « Terminer » à la dernière (ferme la fenêtre). Clavier : ← et → changent d'étape, sauf quand le focus est dans un champ du minuteur.
- **Ingrédients** : panneau repliable (`<details>`) avec les quantités pour le nombre de portions de la recette, écrites comme sur la fiche.
- **Minuteur** (un seul) : durée en minutes et secondes (1 s à 99 min 59 s, sinon message sous les champs), « Démarrer » / « Pause » / « Reprendre », « Remettre à zéro ». Le temps restant est recalculé à chaque affichage à partir de l'**heure de fin** (`Date.now()`) : pas de dérive quand l'onglet passe en arrière-plan. Limite connue : après plusieurs minutes en arrière-plan, le navigateur espace fortement les rappels ; l'affichage reste juste au retour, mais le signal de fin (message, bip) peut arriver jusqu'à environ une minute en retard. Accepté : on cuisine l'appli ouverte, et un minuteur système serait hors périmètre (notifications). Module `frontend/js/timer.js` sans DOM.
- **Fin du minuteur** : « Temps écoulé ! » annoncé (`role="alert"`) et affichage mis en évidence (sans animation si `prefers-reduced-motion`) ; bip court produit par le navigateur (Web Audio, aucun fichier son), préparé au clic sur « Démarrer » car les navigateurs bloquent le son sans action de l'utilisateur. Son refusé : le signal visible suffit.
- **Écran allumé** : `navigator.wakeLock.request('screen')` à l'ouverture quand l'API existe ; refus ou absence ignorés.
- **En quittant** (bouton « Quitter », Échap, « Terminer », changement d'écran) : minuteur arrêté, son et maintien de l'écran libérés ; rien ne peut sonner sur un autre écran. Sans confirmation, même minuteur en marche : quitter est un geste volontaire, et une fenêtre de plus gênerait les mains occupées (choix de l'équipe après la relecture de la PR #77).
- **Recette sans étape** (impossible par l'API, F1) : bouton désactivé avec une explication.
**Raison** : Tout est côté navigateur, sans dépendance ; la fenêtre réutilise un cycle de vie déjà testé (fenêtre de choix, confirmation) et garde la fiche intacte.
**Coût assumé** : 2 modules front et un composant CSS ; SPEC (v2.12) et cas de test (CN16, v2.14) mis à jour.
**Écarté** : Route `#/recipes/:id/cook` (rechargerait la recette, et la fiche serait reconstruite au retour) ; API Fullscreen (la fenêtre couvre déjà l'écran de l'application ; le plein écran du navigateur reste disponible) ; compteur de `setInterval` (dérive en arrière-plan) ; fichier son (une ressource de plus pour un bip) ; minuteurs multiples, commande vocale, durée par étape en base, notifications système (hors périmètre de l'issue).

## D23 — Budget de la semaine ou du mois, avec jauge dans le planning (02/12/2026) — dépassement

**Contexte** : Issue #68 (piste 16 de `humain/DEPASSEMENT.md`). Numérotation : D22, SPEC v2.12, TESTS v2.14, CN16 et la piste 15 reviennent à la PR #77 (mode cuisine, #69). Un étudiant qui fait ses courses chaque semaine raisonne en budget hebdomadaire ; celui qui les fait une fois par mois, en budget mensuel. Une seule jauge hebdomadaire alerterait à tort le second dès qu'une semaine coûte plus que les autres.
**Choix** :
- **Deux budgets facultatifs et indépendants** : « Budget de la semaine » et « Budget du mois ». Aucun n'est déduit de l'autre (pas de répartition d'un budget mensuel en semaines, ni l'inverse).
- **Où** : écran Planning. En vue Semaine, le champ et la jauge du budget de la semaine ; en vue Mois, ceux du budget du mois ; en vue Jour, rien (pas de budget par jour). Montrer les deux champs ensemble laisserait croire que le budget du mois s'applique à la semaine affichée.
- **Période comparée** : la semaine ou le mois **affiché** (lundi → dimanche ; 1er → dernier jour), pas seulement la période courante. Une semaine à cheval sur deux mois compte entière dans sa jauge de semaine ; chacun de ses repas compte dans son propre mois.
- **Coût** : le total de la liste de courses de cette période, calculé par la même méthode que F4 (`ShoppingListService::totalBetween()`, règle D15 : chaque ligne arrondie une fois, puis somme). Aucune seconde formule : sur la semaine courante, la jauge et le total de l'écran Courses sont égaux.
- **Montant** : saisi en euros (« 50 », « 49,90 » ou « 49.90 », au plus 2 décimales), converti en centimes par le serveur sans nombre à virgule (lecture du texte), de 0,01 € à 1 000 €. Vide ou « Retirer » : le budget est supprimé et la jauge disparaît. Autre saisie (négatif, zéro, lettres, trop de décimales, au-delà de 1 000 €) : 422 sur le champ `amount`.
- **Affichage** : `<meter>` (« 18,00 € sur 20,00 € ») et « Reste 2,00 € ». Au-dessus du budget : message « ⚠ Budget dépassé de 2,00 € » et bordure tomate ; le texte et l'icône portent l'information, pas la couleur seule. Pile au budget : reste 0,00 €, pas d'alerte.
- **API** : `GET /api/budget?view=…&date=…` (budgets enregistrés + jauge de la période affichée : `null` en vue Jour ; sans budget, coût seul avec `budget_cents` et `remaining_cents` à `null`), `PUT /api/budget/{week|month}` avec `{"amount": "50"}` et `DELETE /api/budget/{week|month}` (204). Route séparée de `GET /api/planning` : si la jauge échoue, le planning s'affiche quand même (leçon de #41).
- **Stockage** : table `budgets` (une ligne par type de période, `CHECK` sur le type et sur le montant). Schéma en version 6 : une base existante doit être recréée (`php database/init.php --reset`).
- **Ajustements UX (02/12/2026, après essai à l'écran)** : le panneau poussait le planning vers le bas et, sans budget, ne montrait qu'un formulaire incompris. Champ, « OK » et « Retirer » à gauche, jauge à droite, sur une seule ligne sur ordinateur (aide gardée pour les lecteurs d'écran, `.visually-hidden`) ; jauge de 1,5 rem bordée d'encre, avec « 18,00 € sur 20,00 € · 90 % · Reste 2,00 € » sur la même ligne (pourcentage arrondi vers le bas : 100 % seulement budget atteint). Sans budget : « Coût de la semaine : 12,40 € · Pas de budget », sans barre (une barre vide ne voudrait rien dire) ; le serveur renvoie donc le coût même sans budget. Écarté : bandeau replié derrière « Modifier » et panneau sous le planning (l'alerte d'un mois chargé serait hors de l'écran).
**Raison** : Répond aux deux façons de faire les courses sans règle de conversion arbitraire (une semaine n'est pas un quart de mois) ; le coût ne peut pas diverger de la liste de courses puisqu'il en reprend le calcul.
**Coût assumé** : 1 table, 1 Repository, 1 Service, 1 Validator, 1 Controller, 3 routes, 1 module front ; SPEC (v2.13), cas de test (CN17, CN18, TESTS v2.15), réinitialisation de la base une fois.
**Écarté** : un seul budget avec un sélecteur « semaine / mois » (on perd l'un en choisissant l'autre) ; budget stocké dans le navigateur (`localStorage` : pas de validation serveur, perdu en changeant de navigateur) ; jauge dans la réponse de `GET /api/planning` (une erreur de calcul bloquerait le planning) ; budget par jour et historique des dépenses (hors périmètre de l'issue).

## D24 — Accueil : changer ou retirer le repas du jour ; cartes de rayon en colonnes (02/12/2026)

**Contexte** : Remarques d'interface. (1) À l'Accueil, on pouvait ajouter un plat pour aujourd'hui (D10) mais pas le retirer ni le changer : il fallait passer par le Planning. (2) Écran Ingrédients sur ordinateur : la grille alignait ses lignes sur la carte la plus haute. Il y avait donc des trous sous les cartes courtes (« Autres » restait sous « Viandes & Poissons » au lieu de remonter sous « Surgelés »), et replier une carte ne faisait pas remonter le contenu en dessous.
**Choix** :
- **Accueil** : un repas d'aujourd'hui affiche, sur une ligne pleine largeur en bas de la carte, « Changer » (même fenêtre de choix, `PUT /api/planning/{date}/{slot}` remplace la recette, comme D13) et « Retirer » (`DELETE /api/planning/{date}/{slot}`, la route du « × » du Planning). **Aucune nouvelle route.** Les libellés accessibles sont ceux du Planning. L'écran est relu après chaque écriture, même après une erreur. Le focus reste sur le créneau : il va sur le lien de la recette après « Changer », sur « + Choisir une recette » après « Retirer ». Un seul verrou ignore les clics pendant une écriture en cours (choix ou retrait).
- **Ingrédients** : `.aisle-grid` passe d'une grille CSS à des **colonnes CSS** (`columns`, toujours 1, 2 ou 3 selon l'écran). L'écart entre cartes est la marge du bas (`--space-4`, la même partout), et `break-inside: avoid` empêche de couper une carte. Le DOM ne change pas : l'ordre du clavier et du lecteur d'écran reste celui des rayons. À l'écran, on lit la 1re colonne de haut en bas, puis la suivante.
**Raison** : Réutiliser ce qui existe (routes, fenêtre de choix, libellés) ; une propriété CSS plutôt que du JS pour placer les cartes.
**Coût assumé** : Au repli d'une carte, le navigateur rééquilibre les colonnes : une carte **suivante** peut passer dans l'autre colonne. La carte cliquée ne bouge pas (vérifié en 2 et 3 colonnes). SPEC (v2.14) et cas de test (CN8, TESTS v2.17) mis à jour.
**Écarté** : Grille avec `grid-template-rows: masonry` (non disponible dans tous les navigateurs) ; colonnes flex remplies en JS (code et suivi du redimensionnement pour un gain faible) ; une route « vider aujourd'hui » propre à l'Accueil (doublon de la route du Planning).
