# Cas de test — Student Cook

> 26 cas à vérifier manuellement avant la soutenance : 18 normaux, 7 limites, 1 piège.
> **Ces cas sont figés avant de coder. Toute modification doit être justifiée et versionnée.**
>
> **v2.1 (15/11/2026)** — alignement sur SPEC v2.1 :
> - CL1 et CP1 remplacés : ils testaient la création/suppression d'ingrédients, retirée du périmètre (référentiel fixe).
> - Tests indépendants : chacun se joue sur une base réinitialisée ; CN4, CL2 et CP1 utilisent les recettes du seed « Pâtes au pesto » et « Salade de pâtes » au lieu de la recette créée en CN1.
> - CN1 : ingrédients choisis dans une liste. CN2 : ajout du filtre halal. CN4 : listes jour/semaine/mois. CN6 : vues jour/mois.
>
> **v2.2 (26/11/2026)** — ajout de CN7 (portions par repas), justifié par la décision D7.
>
> **v2.3 (29/11/2026)** — alignement sur SPEC v2.2, justifié par la décision D10 (écarts avec la maquette V1) :
> - CN3 : choix dans la fenêtre de choix (plus de menu déroulant) et vérification au clavier.
> - CN5 : vérification de « Dans le panier » et « Reste à payer ».
> - Ajout de CN8 (Accueil, F5), CN9 (ajout au planning depuis la fiche) et CL4 (créneau déjà pris).
>
> **v2.4 (29/11/2026)** — justifié par la décision D11 (suppression bloquée seulement par un repas à venir) :
> - CL2 : suppression bloquée dès la fiche (fenêtre « Suppression impossible »), puis 409 au `curl` avec le nouveau message.
> - Ajout de CL5 (recette planifiée seulement dans le passé : supprimée avec ses repas passés).
>
> **v2.5 (29/11/2026)** — justifié par la décision D14 (écran Courses) :
> - Libellés du sélecteur : « Semaine » et « Mois » au lieu de « Cette semaine » et « Ce mois » (CN4, CN5, CN8, CP1).
> - CN4 : la période affichée indique aussi le nombre de repas planifiés.
>
> **v2.6 (29/11/2026)** — justifié par la décision D15 (ticket de caisse, sous-total par rayon, « Tout décocher ») :
> - CN5 : sous-totaux vérifiés, « Reste à payer » exact (plus « à 1 centime près »), étape « Tout décocher » ajoutée.
>
> **v2.7 (30/11/2026)** — justifié par la décision D16 (vue Mois en lecture, état dans l'adresse) :
> - CN6 : clic sur un jour du mois → vue Jour, adresse gardée après un rafraîchissement.
> - Ajout de CL6 (mois de 28 / 29 jours, semaine à cheval sur deux années, date invalide).
>
> **v2.8 (01/12/2026)** — justifié par la décision D12 (images des ingrédients et des plats, dépassement #44) :
> - Ajout de CN10 (images à côté du nom, initiale pour une recette créée, aucun appel externe, `verify.sh`).
>
> **v2.9 (01/12/2026)** — justifié par la décision D17 (recherche par nom, dépassement #41) :
> - Ajout de CN11 (recherche sans accent combinée à un régime, réinitialisation, fenêtre de choix et compteur de répétitions).
>
> **v2.10 (02/12/2026)** — justifié par la décision D18 (recherche d'ingrédients par nom, dépassement #42) :
> - Ajout de CN12 (recherche sans accent à l'écran Ingrédients et dans le formulaire de recette, aucun résultat, 422 au `curl`).
>
> **v2.11 (02/12/2026)** — justifié par la décision D19 (copier / imprimer la liste de courses, dépassement #70) :
> - Ajout de CN13 (texte copié comparé à l'écran, « (pris) », repli, impression, boutons désactivés sur liste vide).
>
> **v2.12 (02/12/2026)** — justifié par la décision D20 (recettes favorites, dépassement #67) :
> - Ajout de CN14 (2 favoris, « Mes favoris » combiné à un régime, rechargement, réinitialisation, modification et suppression, 404 au `curl`).
>
> **v2.13 (02/12/2026)** — justifié par la décision D21 (photo d'une recette envoyée, dépassement #45) :
> - Ajout de CN15 (ajouter, voir, remplacer et retirer une photo) et de CL7 (fichiers refusés, recette inexistante, suppression de la recette, `--reset`). Limites : 8 Mo, 16 Mpx, sortie en 384 px (revues le même jour, voir D21).
>
> **v2.14 (02/12/2026)** — justifié par la décision D22 (mode cuisine, dépassement #69) :
> - Ajout de CN16 (étapes une à une, clavier, ingrédients, minuteur de 5 s, Échap, minuteur arrêté en changeant d'écran).
>
> **v2.15 (02/12/2026)** — justifié par la décision D23 (budget de la semaine ou du mois, dépassement #68) :
> - Ajout de CN17 (budget de la semaine, alerte de dépassement, égalité avec la liste de courses, saisies refusées) et CN18 (budget du mois indépendant des semaines).
>
> **v2.16 (02/12/2026)** — justifié par les ajustements UX de D23 (essai à l'écran) :
> - CN17 et CN18 : sans budget, le coût de la semaine s'affiche (« Pas de budget ») au lieu de rien ; bouton « Enregistrer » renommé « OK » ; pourcentage attendu dans les chiffres de la jauge.
>
> **v2.17 (02/12/2026)** — justifié par la décision D24 (Accueil : changer ou retirer le repas du jour) :
> - CN8 : étape 5 ajoutée (« Changer » puis « Retirer » depuis l'Accueil).

---

## Cas normaux (18)

### CN1 — Créer une recette complète et la voir dans le catalogue

**Pré-requis** : Base initialisée avec le seed.

**Actions** :
1. Aller sur l'écran Catalogue
2. Cliquer sur « Nouvelle recette »
3. Saisir :
   - Nom : « Pâtes carbonara »
   - Temps : 20 minutes
   - Portions : 2
   - Végétarien : Non, Végan : Non, Sans gluten : Non, Halal : Non
   - Ingrédients, **choisis dans la liste déroulante** : Pâtes (200g), Lardons (100g), Œufs (2 unités), Parmesan (50g)
   - Étapes : « 1. Cuire les pâtes », « 2. Faire revenir les lardons », « 3. Mélanger »
4. Valider

**Résultat attendu** :
- La recette apparaît dans le catalogue
- Le coût par portion est calculé et affiché
- Les drapeaux régime sont corrects (aucun actif)
- Le formulaire ne propose aucun champ pour créer un nouvel ingrédient

---

### CN2 — Filtrer les recettes par régime (végétarien, puis halal)

**Pré-requis** : Dans le seed, au moins 1 recette végétarienne, 1 non-végétarienne, 1 halal et 1 non halal.

**Actions** :
1. Aller sur l'écran Catalogue
2. Activer le filtre « Végétarien »
3. Activer en plus le filtre « Halal »
4. Cliquer sur « Réinitialiser »

**Résultat attendu** :
- Étape 2 : seules les recettes végétariennes sont affichées, le nombre de résultats est correct
- Étape 3 : seules les recettes à la fois végétariennes **et** halal restent affichées
- Étape 4 : toutes les recettes sont réaffichées

---

### CN3 — Planifier un repas et le voir dans le planning

**Pré-requis** : Au moins 1 recette dans le catalogue.

**Actions** :
1. Aller sur l'écran Planning
2. Sur « Lundi Midi », cliquer sur « + Ajouter » : la fenêtre de choix s'ouvre
3. Appuyer sur Échap, puis rouvrir la fenêtre **au clavier** (Tab jusqu'au bouton, Entrée)
4. Choisir une recette dans la fenêtre

**Résultat attendu** :
- Étape 2 : le titre de la fenêtre rappelle le créneau ; les recettes sont triées du moins cher au plus cher, avec temps, coût par portion et badges régime
- Étape 3 : Échap ferme la fenêtre sans rien changer et le focus revient sur « + Ajouter » ; une fois rouverte, Tab reste dans la fenêtre
- La recette apparaît dans la case « Lundi Midi », avec les portions de la recette
- Un rafraîchissement de page conserve le planning
- Le nom de la recette est cliquable et ouvre le détail

---

### CN4 — Générer une liste de courses (jour, semaine, mois courants)

**Pré-requis** : Base réinitialisée (planning vide). Recettes du seed « Pâtes au pesto » (200g pâtes) et « Salade de pâtes » (150g pâtes).

**Actions** :
1. Planifier « Pâtes au pesto » **aujourd'hui** au Midi
2. Planifier « Salade de pâtes » un **autre jour de la semaine courante** au Soir
3. Aller sur l'écran Liste de courses (période par défaut : « Semaine »)
4. Choisir « Aujourd'hui »
5. Choisir « Mois »

**Résultat attendu** :
- Étape 3 : les pâtes apparaissent avec 350g (agrégation correcte), ingrédients groupés par rayon, coût total en euros, toutes les cases décochées
- Étape 4 : seuls les ingrédients de « Pâtes au pesto » apparaissent (pâtes : 200g)
- Étape 5 : les pâtes apparaissent avec 350g (si les deux jours sont dans le mois courant — sinon voir CP1)
- La période affichée et le nombre de repas sont indiqués en haut de la liste (étape 3 : « · 2 repas », étape 4 : « · 1 repas »)

---

### CN5 — Cocher des ingrédients dans la liste et retrouver l'état

**Pré-requis** : Liste de courses générée (CN4).

**Actions** :
1. Sur « Semaine », noter le total et le nombre d'ingrédients (N), puis cocher 3 ingrédients
2. Rafraîchir la page
3. Basculer sur « Mois »
4. Revenir sur « Semaine » et cliquer sur « Tout décocher »

**Résultat attendu** :
- Chaque rayon affiche un sous-total égal à la somme des prix de ses lignes ; la somme des sous-totaux est égale au total (D15)
- Avant de cocher : « Dans le panier » affiche 0 / N et « Reste à payer » est égal au total
- Après avoir coché : « Dans le panier » affiche 3 / N et « Reste à payer » = total − prix affichés des 3 ingrédients cochés, exactement (D15)
- Les 3 ingrédients cochés le restent après rafraîchissement, ainsi que les deux compteurs
- Les autres sont toujours décochés
- Dans la liste du mois, aucune case n'est cochée (état indépendant par période) et « Reste à payer » y est égal au total
- Après « Tout décocher » : toutes les cases de la semaine sont décochées, « Dans le panier » affiche 0 / N ; les cases des autres périodes ne changent pas
- Sur un ordinateur portable, le ticket et « Tout décocher » restent visibles à droite pendant le défilement ; sur téléphone, ils sont sous la liste

---

### CN6 — Changer de vue et naviguer dans le planning

**Pré-requis** : Base réinitialisée. Une recette du seed planifiée aujourd'hui au Midi, rien la semaine suivante.

**Actions** :
1. Noter la semaine affichée (ex : « Semaine du 16 au 22 novembre »)
2. Cliquer sur ▶ (semaine suivante), vérifier que le planning est vide
3. Cliquer sur ◀ (semaine précédente)
4. Passer en vue **Jour**, puis en vue **Mois**
5. En vue Mois, cliquer sur ▶, rafraîchir la page, puis cliquer sur « Aujourd'hui »
6. Cliquer sur la case d'aujourd'hui, puis « Retirer du créneau » ; enfin, retour arrière du navigateur

**Résultat attendu** :
- L'indicateur de période change correctement à chaque action (ex. le 30/11/2026 : « Lundi 30 novembre 2026 », « Semaine du 30 novembre au 6 décembre », « Novembre 2026 »)
- Le planning de la semaine +1 est vide ; le retour affiche à nouveau la recette
- La recette apparaît dans le créneau Midi d'aujourd'hui dans les vues Jour, Semaine et Mois (en Mois : son nom seulement)
- Le sous-titre indique « 1 repas sur 2 » (Jour), « sur 14 » (Semaine), « sur 2 × jours du mois » (Mois)
- Après le rafraîchissement, le mois suivant est toujours affiché (vue et date dans l'adresse) ; « Aujourd'hui » ramène au mois courant
- Étape 6 : la vue Jour d'aujourd'hui s'ouvre ; après « Retirer du créneau », le Midi affiche « Rien de prévu » et le focus est sur « + Choisir une recette » ; le retour arrière ramène au mois, dont la case n'affiche plus de plat

---

### CN7 — Portions d'un repas et liste de courses (D7)

**Pré-requis** : Base réinitialisée (planning vide). Recette du seed « Salade de pâtes » (2 portions, 150g pâtes).

**Actions** :
1. Planifier « Salade de pâtes » aujourd'hui au Midi : le compteur affiche 2 portions
2. Cliquer sur − : le compteur passe à 1, le bouton − devient inactif
3. Rafraîchir la page
4. Aller sur la Liste de courses, « Aujourd'hui »
5. Via `curl`, envoyer `servings: 0` pour ce repas

**Résultat attendu** :
- Étape 3 : le repas affiche toujours 1 portion (persisté)
- Étape 4 : pâtes 75g (150 × 1 / 2), coût divisé par 2
- Étape 5 : code 422, message en français, valeur en base inchangée
- La fiche de « Salade de pâtes » affiche toujours 2 portions et 150g de pâtes (la recette n'est pas modifiée)

---

### CN8 — Accueil : repas du jour, semaine et créneaux libres (F5)

**Pré-requis** : Base réinitialisée (planning vide). Recettes du seed « Pâtes au pesto » et « Salade de pâtes ».

**Actions** :
1. Ouvrir http://localhost:8000 (adresse vide)
2. Dans « Aujourd'hui », sur le Midi, cliquer sur « + Choisir une recette » et choisir « Pâtes au pesto »
3. Dans « Créneaux libres », cliquer sur « + » d'un autre jour de la semaine et choisir « Salade de pâtes »
4. Ouvrir l'écran Courses (« Semaine »), puis revenir à l'Accueil par le logo
5. Dans « Aujourd'hui », sur le Midi, cliquer sur « Changer » et choisir « Salade de pâtes », puis cliquer sur « Retirer »

**Résultat attendu** :
- Étape 1 : l'Accueil s'affiche ; « Ma semaine » indique 0 / 14 et un message au lieu d'un total ; « Créneaux libres » liste les créneaux d'aujourd'hui à dimanche, sans les jours passés ; « Les moins chères » montre 5 recettes par coût croissant
- Étape 2 : « Pâtes au pesto » apparaît au Midi d'aujourd'hui (nom cliquable vers la fiche) et le créneau disparaît des « Créneaux libres »
- Étape 3 : « Ma semaine » indique 2 / 14
- Étape 4 : le total de « Ma semaine » est **exactement** celui de l'écran Courses de la semaine
- Étape 5 : après « Changer », « Salade de pâtes » remplace « Pâtes au pesto » et « Ma semaine » reste à 2 / 14 (remplacée, pas ajoutée) ; après « Retirer », le Midi affiche « Rien de prévu », « Ma semaine » indique 1 / 14, le créneau revient dans « Créneaux libres » et le focus est sur « + Choisir une recette » ; le Planning (vue Jour) montre le même état

---

### CN9 — Ajouter au planning depuis la fiche recette

**Pré-requis** : Base réinitialisée (planning vide). Recette du seed « Salade de pâtes » (2 portions, 150g pâtes).

**Actions** :
1. Ouvrir la fiche de « Salade de pâtes »
2. Dans « Ajouter au planning » : laisser la date du jour, choisir « Soir », passer les portions à 1 avec −
3. Valider
4. Aller sur le Planning (vue Jour), puis sur la Liste de courses « Aujourd'hui »

**Résultat attendu** :
- Étape 2 : la date est pré-remplie avec aujourd'hui et les portions avec 2 (celles de la recette) ; à 1, le bouton − devient inactif
- Étape 3 : un message confirme la date et le créneau
- Étape 4 : « Salade de pâtes » est au Soir d'aujourd'hui avec 1 portion ; la liste compte 75g de pâtes (D7)
- La fiche affiche toujours 2 portions et 150g de pâtes

---

### CN10 — Images des ingrédients et des plats (D12)

**Pré-requis** : Base réinitialisée. Un repas « Shakshuka » planifié aujourd'hui (pour la liste de courses).

**Actions** :
1. Ouvrir l'écran Ingrédients, déplier tous les rayons
2. Ouvrir le catalogue, puis la fiche de « Shakshuka »
3. Ouvrir la liste de courses « Aujourd'hui »
4. Créer une recette (comme en CN1), la voir dans le catalogue et sur sa fiche
5. Dans les outils du navigateur, onglet Réseau, recharger chaque écran
6. Renommer un fichier de `frontend/img/ingredients/`, lancer `sh scripts/verify.sh`, puis remettre le nom

**Résultat attendu** :
- Étape 1 : les 44 ingrédients ont chacun leur image à côté du nom (40 px au moins) ; le nom reste écrit
- Étape 2 : chaque recette du seed montre l'image de son plat dans l'assiette ; la fiche montre la grande assiette avec l'image et, dans la liste des ingrédients, l'image de chacun (ex. œufs, poivrons, tomates concassées)
- Étape 3 : chaque ligne de la liste montre l'image de l'ingrédient à côté de son nom
- Étape 4 : la recette créée garde l'assiette avec son initiale (pas d'image cassée)
- Étape 5 : toutes les images viennent de `localhost` (aucun appel externe), sans erreur 404
- Étape 6 : `verify.sh` échoue et nomme l'image manquante ; une fois le nom remis, il passe

### CN11 — Rechercher une recette par nom (dépassement, D17)

**Pré-requis** : Base réinitialisée (seed : 5 recettes dont le nom contient « pâtes », une seule contient « crème », 2 de ces 5 pâtes sont végétariennes).

**Actions** :
1. Aller sur l'écran Catalogue, saisir « PATES » dans « Rechercher une recette »
2. Activer en plus le filtre « Végétarien »
3. Cliquer sur « Réinitialiser les filtres »
4. Saisir « creme », puis remplacer par trois espaces, puis par « zzz »
5. Planifier « Pâtes au pesto » à deux créneaux de la **même semaine**, puis ouvrir la fenêtre de choix sur un troisième créneau de cette semaine et saisir « pates »
6. Ouvrir la fenêtre de choix sur un créneau de la **semaine suivante**
7. Via `curl`, `GET /api/recipes?q=creme&is_vegetarian=1`, puis `?q=` suivi de 101 lettres

**Résultat attendu** :
- Étape 1 : les 5 recettes « Pâtes… » (sans tenir compte des accents ni de la casse), « 5 recettes », triées du moins cher au plus cher
- Étape 2 : seules « Pâtes au pesto » et « Pâtes aux légumes du soleil » restent, « 2 recettes »
- Étape 3 : le champ est vide, les filtres sont retirés, les 25 recettes sont réaffichées ; le bouton disparaît
- Étape 4 : « creme » → 1 recette (« Pâtes crème, lardons et champignons ») ; trois espaces → les 25 recettes (filtre inactif) ; « zzz » → « Aucune recette ne correspond » et « 0 recette », bouton « Réinitialiser » visible
- Étape 5 : la fenêtre de choix ne liste que les recettes « Pâtes… » et affiche « déjà 2× cette semaine » à côté de « Pâtes au pesto », rien à côté des autres
- Étape 6 : aucun compteur (« Pâtes au pesto » n'est pas planifiée cette semaine-là)
- Étape 7 : `[]` pour le premier appel (la seule recette « creme » n'est pas végétarienne) ; code 422 et `{"errors": {"q": "Recherche trop longue : 100 caractères au plus."}}` pour le second

**Justification** : la recherche doit ignorer les accents (`COLLATE NOCASE` ne les gère pas), se combiner aux autres filtres et se réinitialiser avec eux ; le compteur doit suivre la semaine du créneau choisi, pas la semaine courante.

### CN12 — Rechercher un ingrédient par nom (dépassement, D18)

**Pré-requis** : Base réinitialisée (seed : 44 ingrédients ; « oeuf » est contenu dans « Œufs » et « Bœuf haché », sans accent).

**Actions** :
1. Aller sur l'écran Ingrédients, saisir « OEUF » dans « Rechercher un ingrédient »
2. Remplacer par trois espaces
3. Saisir « zzz », puis cliquer sur « Vider la recherche »
4. Créer une recette : sur la première ligne d'ingrédient, saisir « riz » dans la recherche, choisir « Riz », quantité 200 ; sur cette même ligne, saisir ensuite « zzz »
5. Compléter le reste (nom, temps, personnes, une étape) et enregistrer
6. Via `curl`, `GET /api/ingredients?q=oeuf`, puis `?q=` suivi de 101 lettres, puis `POST /api/recipes` avec un `ingredient_id` inexistant (CL1)

**Résultat attendu** :
- Étape 1 : seuls « Œufs » (rayon Frais) et « Bœuf haché » (rayon Viandes & Poissons) restent ; les 4 autres rayons sont masqués ; chaque carte affiche « 1 ingrédient » ; le compteur annonce « 2 ingrédients sur 44 »
- Étape 2 : les 44 ingrédients et les 6 rayons (filtre inactif)
- Étape 3 : « Aucun ingrédient ne correspond. » ; après le clic, le champ est vide et les 44 ingrédients sont réaffichés
- Étape 4 : la liste déroulante ne propose que les ingrédients contenant « riz » ; avec « zzz », elle garde « Riz » (déjà choisi) et l'indique « Aucun autre ingrédient ne correspond »
- Étape 5 : la recette est enregistrée avec « Riz, 200 g » (la recherche ne change pas la valeur envoyée)
- Étape 6 : les 2 ingrédients de l'étape 1 ; code 422 et `{"errors": {"q": "Recherche trop longue : 100 caractères au plus."}}` ; code 422 sur `ingredients` (CL1 inchangé)

**Justification** : même règle des accents que la recherche de recettes (D17), appliquée par le serveur ; dans le formulaire, filtrer ne doit jamais faire perdre ni modifier l'ingrédient choisi.

---

### CN13 — Copier et imprimer la liste de courses (dépassement, D19)

**Pré-requis** : Base réinitialisée, planning vide.

**Actions** :
1. Aller sur l'écran Courses, période « Semaine »
2. Planifier dans la semaine courante « Pâtes au pesto », « Salade de pâtes » et « Gratin dauphinois », revenir sur Courses (« Semaine »), cocher un ingrédient
3. Cliquer sur « Copier la liste », coller le texte dans un éditeur
4. Cliquer sur « Imprimer » et regarder l'aperçu (sans imprimer)
5. Dans la console du navigateur, rendre la copie impossible (`navigator.clipboard.writeText = () => Promise.reject(new Error('refus'))`), puis cliquer de nouveau sur « Copier la liste »

**Résultat attendu** :
- Étape 1 : « Copier la liste » et « Imprimer » sont désactivés (liste vide)
- Étape 3 : « Liste copiée. » s'affiche ; le texte commence par « Liste de courses · » suivi de la période et du nombre de repas (« 3 repas ») ; les rayons sont dans l'ordre de l'écran ; chaque ligne reprend la quantité affichée (pièces arrondies au supérieur) puis le nom ; l'ingrédient coché est suivi de « (pris) » ; la dernière ligne « Total estimé : … » est égale au total du ticket
- Étape 4 : l'aperçu n'a ni menu, ni boutons, ni sélecteur de période ; les cases sont vides, la ligne cochée est barrée ; aucun rayon n'est coupé entre deux pages
- Étape 5 : un champ « Copie impossible… » affiche le même texte, déjà sélectionné

**Justification** : le texte et l'impression doivent reprendre exactement l'écran (mêmes données, aucune seconde formule) et rester utilisables quand le presse-papiers est refusé.

---

### CN14 — Recettes favorites et filtre « Mes favoris » (dépassement, D20)

**Pré-requis** : Base réinitialisée (schéma v6, aucun favori). Dans le seed, « Dahl de lentilles corail » est végétarien, « Riz cantonais » ne l'est pas ; aucune des deux n'est planifiée.

**Actions** :
1. Au catalogue, cliquer sur le cœur de « Dahl de lentilles corail » puis sur celui de « Riz cantonais »
2. Cocher « Mes favoris », puis activer « Végétarien »
3. Recharger la page (F5)
4. Décocher « Végétarien », puis retirer le cœur de « Riz cantonais »
5. Cliquer sur « Réinitialiser les filtres »
6. Ouvrir la fiche du Dahl : le cœur est plein ; modifier la recette (temps 35 min) et enregistrer
7. Remettre le cœur du Riz cantonais (depuis sa fiche), puis supprimer cette recette
8. Via `curl`, `PUT /api/recipes/9999/favorite` (corps `{}`), puis deux fois `PUT /api/recipes/3/favorite`, puis `GET /api/recipes?favorites=oui`
9. Au clavier : Tab jusqu'au cœur d'une carte, Entrée ; double-cliquer très vite sur un cœur, puis recharger

**Résultat attendu** :
- Étape 1 : les deux cœurs sont pleins ; le clic n'ouvre pas la fiche
- Étape 2 : « 2 recettes » (Dahl et Riz cantonais), puis « 1 recette » (Dahl) ; l'adresse devient `#/recipes?favorites=1`
- Étape 3 : « Mes favoris » est toujours coché, les deux cœurs sont pleins ; « Végétarien » n'est plus actif (seule la case est gardée) : « 2 recettes »
- Étape 4 : la carte du Riz cantonais disparaît tout de suite : « 1 recette »
- Étape 5 : « Mes favoris » est décoché, l'adresse redevient `#/recipes`, les 25 recettes sont affichées (cœur plein seulement sur le Dahl)
- Étape 6 : après l'enregistrement, le Dahl est toujours favori (fiche et catalogue)
- Étape 7 : la recette est supprimée ; `GET /api/recipes?favorites=1` ne renvoie que le Dahl (aucun favori orphelin)
- Étape 8 : code 404 et `{"errors": {"recipe": "Recette introuvable."}}` ; deux fois 200 `{"id": 3, "is_favorite": true}` ; code 422 et `{"errors": {"favorites": "Valeur du filtre « Mes favoris » invalide."}}`
- Étape 9 : le lecteur d'écran annonce « … en favori, bouton bascule » avec son état (enfoncé ou non) ; la fiche ne s'ouvre pas ; après le double clic, l'état affiché avant et après rechargement est le même

**Justification** : le favori est une donnée de la recette (supprimé avec elle, gardé à la modification) ; le filtre suit la règle ET de F2 et la case survit au rechargement grâce à l'adresse.

---

### CN15 — Ajouter, remplacer et retirer la photo d'un plat (dépassement, D21)

**Pré-requis** : Base réinitialisée. Une photo de téléphone en JPEG de 12 Mpx et de moins de 8 Mo (avec position GPS si possible) et une deuxième image PNG ou WebP.

**Actions** :
1. Créer une recette (comme en CN1) en choisissant la photo JPEG, **prise en portrait**, dans « Photo du plat » ; regarder l'aperçu, puis enregistrer
2. Ouvrir le catalogue, puis planifier la recette aujourd'hui (fenêtre de choix) et ouvrir l'Accueil et le Planning
3. Via `curl -D - -o photo.webp http://localhost:8000/api/recipes/{id}/photo`, lire les en-têtes et ouvrir le fichier téléchargé
4. Modifier la recette, choisir la deuxième image, enregistrer
5. Modifier la recette, cliquer sur « Retirer la photo », enregistrer
6. Modifier « Shakshuka » (recette du seed), cliquer sur « Retirer la photo », enregistrer

**Résultat attendu** :
- Étape 1 : l'aperçu montre la photo dans l'assiette avant l'envoi ; la fiche affiche la photo dans la grande assiette, **à l'endroit** (pas tournée de 90°)
- Étape 2 : la photo remplace l'initiale dans le catalogue, la fenêtre de choix, l'Accueil et le Planning
- Étape 3 : `Content-Type: image/webp`, `X-Content-Type-Options: nosniff` ; image de 384 px au plus de côté (une quinzaine de Ko), sans métadonnées (`exiftool` ou les propriétés du fichier ne montrent ni appareil ni position GPS)
- Étape 4 : la nouvelle image s'affiche tout de suite (sans vider le cache) ; `database/data/photos/` compte toujours un seul fichier pour cette recette (l'ancien est supprimé)
- Étape 5 : l'assiette affiche de nouveau l'initiale ; le fichier est supprimé du dossier
- Étape 6 : « Shakshuka » affiche l'initiale ; `frontend/img/recipes/shakshuka.webp` est toujours dans le dépôt (`git status` propre)

**Justification** : la photo est stockée hors de la base (fichier non transactionnel) ; chaque remplacement ou retrait doit laisser un fichier et un seul, et jamais toucher aux images du dépôt.

---

### CN16 — Cuisiner une recette étape par étape avec un minuteur (dépassement, D22)

**Pré-requis** : Base réinitialisée (seed : « Gratin dauphinois », 4 étapes, pour 3 personnes).

**Actions** :
1. Ouvrir la fiche « Gratin dauphinois », faire défiler jusqu'aux étapes, cliquer sur « Cuisiner »
2. Cliquer sur « Suivant » jusqu'à la dernière étape, puis appuyer sur ← et → ; revenir à l'étape 2
3. Ouvrir le panneau « Ingrédients »
4. Saisir 0 min 0 s et cliquer sur « Démarrer » ; puis 0 min 5 s, « Démarrer », « Pause » au bout de 2 s, attendre 3 s, « Reprendre » ; laisser finir
5. Relancer 0 min 30 s, passer à un autre onglet du navigateur 10 s, revenir
6. Appuyer sur Échap
7. Rouvrir « Cuisiner », lancer 0 min 5 s, puis cliquer sur « Planning » dans le menu avant la fin et attendre 10 s

**Résultat attendu** :
- Étape 1 : la fenêtre couvre l'écran ; « Étape 1 sur 4 » ; « Précédent » désactivé ; aucune requête réseau à l'ouverture (onglet Réseau des outils de développement)
- Étape 2 : « Étape 4 sur 4 » et « Terminer » à la place de « Suivant » ; ← et → changent d'étape
- Étape 3 : les ingrédients et quantités de la fiche (pour 3 personnes)
- Étape 4 : 0 s refusé avec un message sous les champs ; la pause fige l'affichage, « Reprendre » repart de la valeur figée ; à 00:00, « Temps écoulé ! » est affiché et mis en évidence, avec un bip si le son est permis
- Étape 5 : au retour, le temps restant a avancé d'environ 10 s (pas de retard)
- Étape 6 : la fiche est réaffichée à la même position ; le focus est sur « Cuisiner »
- Étape 7 : l'écran Planning s'affiche ; ni message ni bip 10 s plus tard

**Justification** : le mode cuisine ne doit rien recharger, le minuteur doit rester juste en arrière-plan et s'arrêter avec la fenêtre (vigilance de l'issue #69).

---

### CN17 — Budget de la semaine et alerte de dépassement (dépassement, D23)

**Pré-requis** : Base réinitialisée, planning vide.

**Actions** :
1. Aller sur Planning, vue Semaine (semaine courante)
2. Saisir « 20 » dans « Budget de la semaine », cliquer sur « OK »
3. Planifier des repas dans la semaine jusqu'à un total compris entre 15 et 20 € (noter le total de l'écran Courses, période « Semaine »)
4. Ajouter un repas qui fait passer le total au-dessus de 20 €
5. Recharger la page ; passer en vue Jour ; revenir en vue Semaine ; cliquer sur ▶ (semaine suivante, vide)
6. Revenir à la semaine courante, saisir successivement « -5 », « 0 », « abc », « 12,345 » et « 1000,01 » puis « OK »
7. Cliquer sur « Retirer »

**Résultat attendu** :
- Étape 1 : pas de barre ; « Coût de la semaine : 0,00 € · Pas de budget » ; pas de bouton « Retirer »
- Étape 2 : la jauge apparaît, « 0,00 € sur 20,00 € · 0 % · Reste 20,00 € », aucune alerte
- Étape 3 : le coût de la jauge est **égal** au total de l'écran Courses (« Semaine »), pas d'alerte
- Étape 4 : « ⚠ Budget dépassé de x,xx € » (x,xx = total − 20,00 €), jauge mise en évidence
- Étape 5 : le budget est conservé après rechargement ; aucune jauge en vue Jour ; semaine suivante : 0,00 €, pas d'alerte
- Étape 6 : chaque saisie est refusée avec un message sous le champ (422 au `curl` : `PUT /api/budget/week` avec `{"amount": "-5"}`) ; le budget enregistré reste 20,00 €
- Étape 7 : la barre et le message disparaissent, « Coût de la semaine : x,xx € · Pas de budget » reste ; le champ est vide

**Justification** : l'alerte n'a de sens que si son coût est exactement celui de la liste de courses (D15) et si une saisie invalide ne change rien.

---

### CN18 — Budget du mois indépendant des semaines (dépassement, D23)

**Pré-requis** : Base réinitialisée, planning vide, aucun budget de la semaine.

**Actions** :
1. Planning, vue Mois (mois courant) : saisir un budget du mois juste au-dessus du coût d'une semaine chargée, par exemple 15 €
2. Planifier une semaine coûteuse (environ 12 €) : vérifier la jauge du mois, puis passer en vue Semaine
3. Planifier, dans une autre semaine du même mois, des repas qui font passer le total du mois au-dessus de 15 €
4. Revenir en vue Mois ; passer au mois suivant (▶)

**Résultat attendu** :
- Étape 2 : jauge du mois sans alerte ; en vue Semaine, pas de barre ni d'alerte, seulement « Coût de la semaine : x,xx € · Pas de budget »
- Étape 3 : aucune alerte en vue Semaine
- Étape 4 : « ⚠ Budget dépassé de x,xx € » en vue Mois seulement, x,xx = total du mois − 15,00 € ; mois suivant vide : 0,00 €, pas d'alerte

**Justification** : celui qui fait ses courses au mois ne doit être prévenu que par le total du mois (issue #68).

---

## Cas limites (7)

### CL1 — Envoyer à l'API un ingrédient hors référentiel

**Pré-requis** : Base initialisée avec le seed (aucun ingrédient d'id 9999).

**Actions** :
1. Depuis l'onglet Réseau du navigateur (ou `curl`), envoyer une création de recette valide mais avec un ingrédient `{"ingredient_id": 9999, "quantity": 100}`

**Résultat attendu** :
- Code HTTP 422
- Réponse : `{"errors": {"ingredients": "Ingrédient inconnu."}}`
- La recette n'est pas créée (ni ses étapes : rien n'est écrit en base)

**Justification** : les ingrédients ne sont saisis que via une liste ; le serveur ne doit pas faire confiance au client.

---

### CL2 — Tenter de supprimer une recette planifiée

**Pré-requis** : Base réinitialisée. Recette du seed « Pâtes au pesto » planifiée aujourd'hui au Midi (via l'écran Planning).

**Actions** :
1. Ouvrir la fiche de « Pâtes au pesto »
2. Cliquer sur « Supprimer »
3. Via `curl -X DELETE`, supprimer quand même son id

**Résultat attendu** :
- Étape 2 : fenêtre « Suppression impossible » : « « Pâtes au pesto » est prévue dans 1 repas à venir. », puis les 2 étapes « Pour la supprimer » (retirer ce repas du planning, revenir cliquer sur « Supprimer ») ; un seul bouton « Fermer »
- Étape 3 : code HTTP 409, message « Impossible de supprimer cette recette car elle est planifiée dans un repas à venir. »
- La recette n'est pas supprimée ; le repas d'aujourd'hui est toujours dans le planning (aujourd'hui compte comme « à venir », D11)

---

### CL3 — Générer une liste de courses avec planning vide

**Pré-requis** : Planning vide pour la semaine courante.

**Actions** :
1. Aller sur l'écran Liste de courses

**Résultat attendu** :
- Message : « Aucun repas planifié sur cette période. Ajoutez des recettes à votre planning pour générer votre liste de courses. »
- Pas de tableau vide
- Lien vers l'écran Planning

---

### CL4 — Ajouter depuis la fiche sur un créneau déjà pris

**Pré-requis** : Base réinitialisée. « Pâtes au pesto » planifiée aujourd'hui au Midi (via le Planning).

**Actions** :
1. Ouvrir la fiche de « Salade de pâtes »
2. Dans « Ajouter au planning », choisir aujourd'hui et « Midi », puis valider
3. Via `curl` (avec `-H 'Content-Type: application/json'`), envoyer le même ajout avec une date invalide (`2026-02-30`), puis un créneau `Matin`

**Résultat attendu** :
- Étape 2 : code HTTP 409, message « Ce créneau est déjà pris par « Pâtes au pesto ». Retirez-la d'abord dans le planning. »
- Le Midi d'aujourd'hui contient toujours « Pâtes au pesto » (rien n'est écrasé)
- Étape 3 : code 422 dans les deux cas, message en français, rien n'est écrit en base

**Justification** : la contrainte `UNIQUE (meal_date, meal_slot)` doit se traduire par un message clair, jamais par une 500 ni par un remplacement silencieux.

---

### CL5 — Supprimer une recette planifiée seulement dans le passé (D11)

**Pré-requis** : Base réinitialisée. « Salade de pâtes » planifiée **hier** au Soir (via le Planning, en reculant d'un jour) et nulle part ailleurs.

**Actions** :
1. Ouvrir la fiche de « Salade de pâtes », cliquer sur « Supprimer », puis **annuler** (bouton ou Échap)
2. Cliquer de nouveau sur « Supprimer », puis confirmer
3. Revenir sur la vue Jour d'hier dans le Planning
4. Via `curl -X DELETE`, supprimer de nouveau l'id de « Salade de pâtes »

**Résultat attendu** :
- Étape 1 : la fenêtre liste « Seront supprimés : la recette, ses ingrédients et ses étapes · son repas passé du planning », puis « Cette action est définitive. » en gras ; après annulation, rien ne change
- Étape 2 : code HTTP 204 ; retour au catalogue avec « Recette « Salade de pâtes » supprimée. », qui disparaît seul après 5 s (ou au « × ») ; la recette n'est plus dans la liste
- Étape 3 : le Soir d'hier est vide (le repas passé est parti avec la recette)
- Étape 4 : code 404, `{"errors": {"recipe": "Recette introuvable."}}`

**Justification** : la frontière passé / à venir (aujourd'hui compte comme à venir) se teste avec une date de chaque côté (CL2 : aujourd'hui, CL5 : hier). La suppression du repas passé et de la recette se fait dans une transaction : sans `PRAGMA foreign_keys = ON`, le `RESTRICT` ne bloquerait plus CL2.

---

### CL6 — Bornes du calendrier (mois de 28 / 29 jours, changement d'année)

**Pré-requis** : Base réinitialisée.

**Actions** :
1. Ouvrir `#/planning?view=month&date=2028-02-10`, puis `#/planning?view=month&date=2027-02-10`
2. Ouvrir `#/planning?view=week&date=2026-12-31`, puis passer en vue **Mois**
3. Ouvrir `#/planning?view=month&date=2027-01-31` et cliquer sur ◀
4. Via `curl`, `GET /api/planning?view=month&date=2026-02-30`, puis `?view=year`

**Résultat attendu** :
- Étape 1 : « Février 2028 », 29 jours non grisés (du mardi 1er au mardi 29), grille de 5 lignes, sous-titre « sur 58 » ; « Février 2027 », 28 jours, grille de 4 lignes sans aucun jour grisé, « sur 56 »
- Étape 2 : « Semaine du 28 décembre 2026 au 3 janvier 2027 » ; la vue Mois affiche « Décembre 2026 » (premier jour de la semaine)
- Étape 3 : « Décembre 2026 » (pas de saut de mois depuis un 31)
- Étape 4 : code 422, `{"errors": {"date": "Date invalide : format AAAA-MM-JJ attendu."}}`, puis `{"errors": {"view": "Vue inconnue."}}` ; dans l'application, la même adresse affiche le message d'erreur

**Justification** : les bornes de mois (28 / 29 / 30 / 31 jours, années bissextiles) et le passage d'une année à l'autre sont calculés par le serveur ; ils ne se voient pas avec le mois courant seul.

---

### CL7 — Photos refusées et nettoyage des fichiers (dépassement, D21)

**Pré-requis** : Base réinitialisée. Une recette « Test photo » créée (id noté `{id}`). Un fichier texte renommé `faux.jpg`, une image JPEG de 9 Mo, une image JPEG de 5000 × 4000 px (20 Mpx) de moins de 8 Mo.

**Actions** :
1. Dans le formulaire de « Test photo », choisir `faux.jpg` puis enregistrer ; recommencer avec l'image de 9 Mo
2. Via `curl -X PUT --data-binary @… http://localhost:8000/api/recipes/{id}/photo` : le JPEG de 20 Mpx, puis un corps vide
3. `curl -X PUT --data-binary @photo.jpg …/api/recipes/9999/photo`
4. Ajouter une photo valide à « Test photo », noter le nom du fichier (`image` de `GET /api/recipes/{id}`), puis supprimer la recette depuis sa fiche
5. Ajouter une photo à une autre recette, puis `php database/init.php --reset` (Docker : `docker compose exec app php database/init.php --reset`)

**Résultat attendu** :
- Étape 1 : message sous le champ « Type de fichier non accepté : JPEG, PNG ou WebP. », puis « Photo trop lourde : 8 Mo au plus. » ; la recette garde l'initiale
- Étape 2 : 422 `{"errors": {"photo": "Image trop grande : 16 mégapixels au plus."}}`, puis `{"errors": {"photo": "Fichier vide : choisissez une photo."}}`
- Étape 3 : 404 `{"errors": {"recipe": "Recette introuvable."}}`
- Étapes 1 à 3 : le nombre de fichiers de `database/data/photos/` ne change pas (rien n'est enregistré)
- Étape 4 : le fichier noté n'existe plus dans `database/data/photos/`
- Étape 5 : le dossier ne contient plus que les 25 images du seed

**Justification** : le type se vérifie sur le contenu (jamais l'extension) ; une erreur ne doit laisser ni fichier orphelin ni base qui pointe vers un fichier absent.

---

## Cas piège (1)

### CP1 — Liste du mois courant et frontière de mois

**Pré-requis** : Base réinitialisée (planning vide). Recettes du seed « Pâtes au pesto » (200g pâtes) et « Salade de pâtes » (150g pâtes).

**Actions** :
1. Dans le planning, planifier « Pâtes au pesto » le **dernier jour du mois courant** au Midi
2. Planifier « Salade de pâtes » le **1er jour du mois suivant** au Midi
3. Aller sur l'écran Liste de courses, choisir « Mois »

**Résultat attendu** :
- Seuls les ingrédients de « Pâtes au pesto » apparaissent (pâtes : 200g, pas 350g)
- Le repas du mois suivant n'est pas compté, même s'il tombe dans la même semaine

**Justification** : piège classique des bornes de période — le mois n'est pas un multiple de semaines ; la borne de fin (`BETWEEN` inclusif, dernier jour = 28, 29, 30 ou 31) doit être calculée et non supposée.

---

## Résultats

Les cas ont été écrits **avant** le code de chaque fonctionnalité, puis figés (historique des versions en tête de fichier). On consigne ici chaque passage.

**Légende** : ✅ passe · ❌ échoue (lien vers la correction) · ⏳ à jouer.
**API** = partie serveur jouée au `curl` · **Écran** = partie navigateur jouée à la main.

### Passage du 02/12/2026 — `develop` 4a6bce7, base réinitialisée, API au `curl`

| Cas | API | Écran | Observé (API) |
|---|---|---|---|
| CN1 Créer une recette | ✅ | ⏳ | `POST /api/recipes` → 201 ; visible dans `GET /api/recipes` (26 recettes) |
| CN2 Filtres régime | ✅ | ⏳ | 25 → 14 végétariennes → 13 végétariennes **et** halal ; budget ≤ 1 € : 1 ; temps ≤ 15 min : 3 (chaque filtre écarte au moins une recette) |
| CN3 Planifier un repas | ✅ | ⏳ | `PUT /api/planning/2026-12-02/Midi` → 204 ; clavier, Échap et focus à vérifier à l'écran |
| CN4 Liste jour / semaine / mois | ✅ | ⏳ | Pesto (1 portion) aujourd'hui + Salade (2 portions) jeudi → pâtes 350 g sur la semaine et le mois, 200 g sur le jour ; `meal_count` 2 / 1 / 2 |
| CN5 Cases cochées par période | ⏳ | ⏳ | — |
| CN6 Vues et navigation | ⏳ | ⏳ | Calcul des périodes couvert par CL6 ; navigation à l'écran |
| CN7 Portions d'un repas | ✅ | ⏳ | `servings: 0` → 422 « Nombre de portions invalide : entier positif requis. » ; Salade à 1 portion → pâtes 75 g dans la liste du jour, la recette garde 2 portions |
| CN8 Accueil | ⏳ | ⏳ | — |
| CN9 Ajouter depuis la fiche | ✅ | ⏳ | `POST /api/planning` (Salade, ce soir, 1 portion) → 201 `{"meals":{"past":0,"upcoming":1}}` ; liste du jour : pâtes 75 g |
| CN10 Images | ✅ | ⏳ | `verify.sh` : 25 recettes et 44 ingrédients avec image ; aucune URL externe dans `frontend/` |
| CL1 Ingrédient hors référentiel | ✅ | — | 422 `{"ingredients":"Ingrédient inconnu."}` ; 26 recettes avant et après (rien écrit) |
| CL2 Supprimer une recette planifiée | ✅ | ⏳ | 409 « Impossible de supprimer cette recette car elle est planifiée dans un repas à venir. » |
| CL3 Liste avec planning vide | ⏳ | ⏳ | — |
| CL4 Créneau déjà pris | ✅ | ⏳ | 409 « Ce créneau est déjà pris par « Pâtes au pesto »… » ; `2026-02-30` → 422 ; `Matin` → 422 |
| CL5 Recette planifiée dans le passé | ✅ | ⏳ | Repas d'hier → `DELETE` 204, la vue Jour d'hier est vide ; 2ᵉ `DELETE` → 404 « Recette introuvable. » |
| CL6 Bornes du calendrier | ✅ | ⏳ | `date=2026-02-30` → 422 ; `view=year` → 422 « Vue inconnue. » ; février 2028 → 200 |
| CP1 Frontière de mois | ✅ | ⏳ | Pesto le 31/12 + Salade le 01/01 : la liste « Mois » de décembre ne compte pas le repas du 1er janvier |

**Hors cas, vérifié le même jour** : corps vide → 422 avec un message par champ ; doublon de nom sans casse ni accents (`pates au PESTO`) → 409 ; sans `Content-Type` → 415 ; JSON cassé → 422 ; nom de 5 000 caractères → 422 ; `POST` / `DELETE /api/ingredients` → 404 ; `/../backend/bootstrap.php` → 404 ; en-têtes CSP et `nosniff` présents.

**Installation sur un clone vierge** : `git clone` de `develop` dans un dossier neuf, puis `docker compose up --build` → conteneur démarré (PHP 8.3.37), front en 200, `GET /api/recipes` renvoie les 25 recettes du seed. Seul le port publié a été changé (8099), parce que le 8000 était occupé sur la machine de test.

**Reste à faire avant la soutenance** : jouer toutes les colonnes ⏳ dans le navigateur sur une base réinitialisée (`docker compose exec app php database/init.php --reset`), puis ajouter un passage daté ci-dessous.

---

## Checklist de vérification finale

Avant la soutenance, vérifier que :
- [ ] Les 26 cas passent sur une base réinitialisée (`php database/init.php --reset`)
- [ ] Tous les messages d'erreur sont en français
- [ ] Les montants sont affichés en euros avec 2 décimales
- [ ] Les codes HTTP sont corrects (422, 404, 409)
- [ ] Aucune console error dans le navigateur
- [ ] `PRAGMA foreign_keys = ON` est bien activé (tester CL2)
- [ ] Aucune route d'API ne permet de créer, modifier ou supprimer un ingrédient

