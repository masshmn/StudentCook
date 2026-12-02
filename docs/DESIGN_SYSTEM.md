# Design system V1 « Cahier » — Student Cook

> Décision : D8 (`docs/DECISIONS.md`). CSS natif, sans dépendance ni build.
> Fichiers : `frontend/css/tokens.css` (variables) · `frontend/css/components.css` (composants) · `frontend/css/style.css` (base, mise en page, import des deux autres).

## 1. Principes

- **Cahier d'étudiant** : fond papier, encre noire, traits de 1,5 px, ombre décalée pleine (pas de flou), un seul accent fort (tomate) et un surligneur (beurre) réservé aux **prix** (et au bandeau de la fiche, D8 mis à jour).
- **Lisible avant d'être joli** : contraste AA partout, focus toujours visible, cibles tactiles ≥ 2 rem.
- **Une seule source de vérité** : toute couleur, taille, espacement ou rayon passe par une variable de `tokens.css`.
- **Sobriété** : pas d'icône externe, pas de police téléchargée depuis Internet. Seules images : celles des ingrédients et des plats du seed, enregistrées dans le dépôt (`frontend/img/`, D12), et la photo d'un plat envoyée par l'utilisateur, servie par l'API (D21) ; jamais d'image chargée depuis Internet.

## 2. Variables (`tokens.css`)

### Couleurs

| Variable | Valeur | Usage |
|---|---|---|
| `--paper` | `#F6F3EC` | Fond de page |
| `--paper-dark` | `#ECE7DB` | En-têtes de tableau, jours hors mois |
| `--card` | `#FFFFFF` | Fond des boîtes, champs, lignes |
| `--ink` | `#171512` | Texte, bordures, bouton principal |
| `--ink-soft` | `#5C574F` | Texte secondaire (6,46:1 sur papier) |
| `--line-soft` | `#D9D2C3` | Séparateurs internes, créneaux vides |
| `--tomato` | `#E8452C` | Fond d'accent (bouton tomate) — **texte encre dessus** |
| `--tomato-dark` | `#B3311B` | Liens et focus (5,62:1 sur papier) |
| `--butter` / `--butter-light` | `#FFD45C` / `#FFF1C2` | Prix, aujourd'hui, survol, bandeau de la fiche (D8 mis à jour) |
| `--slot-noon` / `--slot-evening` | beurre / `#EEC6BC` | Étiquettes de repas du calendrier du mois et leur légende (Midi / Soir, #14) |
| `--success` / `--success-bg` | | Notification de succès |
| `--error` / `--error-bg` | | Erreurs, bouton danger |
| `--diet-*` | pastels | `vegetarian`, `vegan`, `gluten-free`, `halal` (puces de filtre) |
| `--diet-*-dot` | vives | Points de régime de la fiche et du catalogue |
| `--aisle-*` | | `produce`, `grocery`, `fresh`, `frozen`, `meat-fish`, `other` |

### Autres variables

- Polices : `--font-heading`, `--font-body`, `--font-numbers` (monospace pour prix et quantités).
- Tailles : `--text-xs` (0,75 rem) → `--text-xxl` (2,25 rem).
- Espacements : `--space-1` (4 px) → `--space-7` (48 px).
- Formes : `--radius-s|m|l|rond`, `--border`, `--border-soft`, `--border-thin` (1 px), `--shadow`, `--focus` (redéfini en beurre dans la barre sombre).
- Mise en page : `--sidebar-width` (224 px ; contenu à `--space-7` de la barre sur les 4 côtés), `--content-width` (1120 px, 3 colonnes de cartes), `--content-width-wide` (1280 px, écrans ≥ 1440 px).
- **Points de rupture : 760 px** (mobile ; répété en dur dans les `@media` et dans `views/ingredientsView.js` pour l'état replié par défaut) **et 1440 px** (très grand écran : contenu élargi, 3 colonnes de cartes). Les variables CSS ne sont pas lues dans les `@media`.

### Polices

Polices de la maquette : **Bricolage Grotesque** (titres) et **DM Sans** (texte), servies depuis `frontend/fonts/` (`BricolageGrotesque.woff2`, `DMSans.woff2`, déclarées en tête de `tokens.css`). Fichiers variables (toutes les graisses dans un seul fichier), jeu « latin » de Fontsource 5.3.0, licence SIL OFL 1.1 (`OFL-*.txt` à côté). Jamais de Google Fonts : la CSP bloque les polices d'un autre domaine. Polices système en repli tant que le fichier se charge (`font-display: swap`).

## 3. Composants

Les exemples sont du HTML **cible** : dans le code, on les construit avec `el()` de `dom.js` (jamais `innerHTML`).

### Boutons

```html
<button class="button">Enregistrer</button>                    <!-- principal : noir -->
<a class="button button--tomato" href="#/recipes/new">Nouvelle recette</a>
<button class="button button--outline">Annuler</button>
<button class="button button--danger">Supprimer</button>
<button class="button button--outline button--small">Aujourd'hui</button>
<button class="button button--outline button--icon" aria-label="Semaine précédente">◀</button>
```

Un seul bouton tomate par écran (l'action principale). `button--icon` exige un `aria-label`.

### Puces de régime

```html
<span class="badge" data-diet="vegetarian">Végétarien</span>
<!-- filtre : -->
<button class="badge" data-diet="halal" aria-pressed="false">Halal</button>
```

Regrouper dans `<ul class="badge-list">`. L'état d'un filtre passe par `aria-pressed` (lu par les lecteurs d'écran et par le CSS).

### Points de régime (fiche, catalogue)

```html
<ul class="diet-dots">
  <li data-diet="vegan">Végan</li>
  <li data-diet="gluten-free">Sans gluten</li>
</ul>
```

Créés par `dietDots()` (`recipe.js`) : libellés courts (« Végé »), « Végé » omis à côté de « Végan », rien si aucun régime.

### Segments (Jour / Semaine / Mois)

Budget et temps du catalogue : curseurs, voir « Filtres du catalogue ».

```html
<div class="segments" role="group" aria-label="Vue du planning">
  <button aria-pressed="false">Jour</button>
  <button aria-pressed="true">Semaine</button>
  <button aria-pressed="false">Mois</button>
</div>
```

### Filtres du catalogue (F2, `recipesView.js`)

```html
<section class="filter-panel" aria-label="Filtrer les recettes">
  <div class="field search-field" role="search">
    <input id="filter-search" type="search" name="q" autocomplete="off"
           placeholder="Rechercher une recette (ex. : pâtes, curry)" aria-label="Rechercher une recette">
  </div>
  <ul class="badge-list" aria-label="Régimes">
    <li><button type="button" class="badge badge--dot" data-diet="halal" aria-pressed="false">Halal</button></li>
  </ul>
  <div class="filter-panel__ranges">
    <div class="range-field">
      <div class="range-field__header">
        <label for="filter-budget">Budget max</label>
        <output class="range-field__value" for="filter-budget">≤ 1,50 €</output>
      </div>
      <input id="filter-budget" type="range" min="100" max="460" step="10" value="150" aria-valuetext="1,50 € maximum">
    </div>
  </div>
  <div class="filter-panel__footer">
    <p class="filter-panel__count" role="status">8 recettes</p>
    <button type="button" class="button button--outline button--small">Réinitialiser les filtres</button>
  </div>
</section>
```

- Budget (1 € à 4,50 €, pas de 0,10 €) et temps (10 à 60 min, pas de 5) en **curseurs** (SPEC : « curseur ou saisie ») ; la dernière position vaut « Tous ». La valeur s'affiche en glissant (`input`), la liste se met à jour au lâcher (`change`). L'écran ne peut pas envoyer de valeur invalide ; la validation reste côté serveur (422, critère 7 de #12 vérifié au `curl`).
- `.badge--dot` : point de couleur du régime, remplacé par ✓ et fond coloré une fois actif (l'état ne repose pas que sur la couleur).
- Le nombre de résultats n'apparaît qu'ici (`role="status"`, annoncé à chaque filtre) ; le sous-titre de l'en-tête dit l'ordre et l'unité (« Du moins cher au plus cher · prix par personne »). Aucun résultat : `.empty-state`.
- Recherche par nom (D17, `searchField()` dans `js/searchField.js`, partagée avec la fenêtre de choix, l'écran Ingrédients et le formulaire de recette, D18) : `<input type="search">` nommé par `aria-label` (le texte d'exemple tient lieu de titre visible), sans `<form>` (Entrée lance la recherche tout de suite ; dans la fenêtre de choix, un formulaire imbriqué fermerait la fenêtre). Requête envoyée 300 ms après la dernière frappe ; seule la dernière réponse est affichée. Texte de plus de 100 caractères : le message du serveur (422) s'affiche sous le champ (`.field-error`, `aria-invalid`) et la liste est vidée.
- « Réinitialiser les filtres » n'est affiché (`hidden`) que si un filtre est actif ou si le champ de recherche n'est pas vide ; après le clic, le champ est vidé et le focus passe à la recherche (premier filtre).

### Ligne de recette (catalogue)

```html
<ul class="recipe-list">
  <li class="recipe-row">
    <span class="plate" aria-hidden="true">P</span>
    <div class="recipe-row__body">
      <h2 class="recipe-row__name"><a href="#/recipes/3">Pâtes au pesto</a></h2>
      <div class="recipe-row__meta">
        <span>15 min · 2 pers.</span>
        <ul class="diet-dots">…</ul>
      </div>
    </div>
    <span class="price recipe-row__price">1,20 €</span>
  </li>
</ul>
```

Lignes sans boîte, séparées par un trait. Grille `auto-fill` de colonnes d'au moins 25rem, **sans `@media`** : 1 colonne sur téléphone et iPad (jusqu'à ~1150 px), 2 sur un portable, 3 sur très grand écran (≥ ~1450 px). Le temps et les régimes forment un texte qui passe à la ligne régime par régime. Chaque carte est un conteneur (`container-type: inline-size`) : sous 22rem de large, assiette et prix rétrécissent. « Prix par personne » est dit une fois, dans le sous-titre de la page.

Le prix est **toujours** formaté par `formatEuros()` (centimes → euros, arrondi une seule fois).

Toute la carte est cliquable : le lien du nom s'étend sur la ligne (`::after`), le focus du lien entoure la carte (`:has(… a:focus)`). Seul autre bouton d'une ligne : le cœur des favoris du catalogue (D20), placé au-dessus du lien par la règle `.recipe-row button` (`position: relative; z-index: 1`), sinon il serait recouvert ; il a son propre focus.

Cœur des favoris (D20) : `.icon-button.favorite-button`, glyphe ♡ / ♥ en `--tomato-dark`, `aria-pressed` et libellé neutre « *nom* en favori » ; `aria-busy` pendant la requête (clics ignorés). Sur la fiche, il est à droite du retour dans le bandeau, en carré bordé de 2,5 rem sur fond `--card`. Dans l'encadré des filtres du catalogue, « Mes favoris » est une case `.checkbox` sous les régimes.

### En-tête de page (titre + action principale)

```html
<div class="page-header">
  <div>
    <h1>Recettes</h1>
    <p class="page-header__subtitle">25 recettes</p>
  </div>
  <a class="button button--tomato" href="#/recipes/new">+ Nouvelle recette</a>
</div>
```

Plusieurs actions : les regrouper dans `<div class="page-header__actions">` (écran Courses, D19).

### Détail d'une recette

```html
<div class="recipe-detail">
<div class="recipe-detail__main">
<div class="recipe-hero">  <!-- bandeau beurre, l'assiette déborde en bas -->
  <div class="recipe-toolbar">
    <a class="button button--outline button--icon" href="#/recipes" aria-label="Retour aux recettes">←</a>
  </div>
  <span class="plate plate--large" aria-hidden="true">P</span>
</div>
<header class="recipe-header">
  <div>
    <ul class="diet-dots">…</ul>
    <h1>Pâtes au pesto</h1>
  </div>
  <p class="recipe-header__price">1,34 €<small>par personne</small></p>
</header>

<dl class="key-figures">
  <div><dt>Temps</dt><dd>15 min</dd></div>
  <div><dt>Personnes</dt><dd>1</dd></div>
  <div><dt>Total</dt><dd>1,34 €</dd></div>
</dl>

<section class="recipe-section">
  <div class="recipe-section__title"><h2>Ingrédients</h2><span>pour 1 personne</span></div>
  <ul class="ingredient-rows">
    <li class="ingredient-row">
      <img class="thumbnail" src="/img/ingredients/pasta.webp" alt="" loading="lazy">
      <div><span class="ingredient-row__name">Pâtes</span><span class="ingredient-row__aisle">Épicerie</span></div>
      <span class="ingredient-row__quantity">200 g</span>
      <span class="ingredient-row__cost">0,32 €</span>
    </li>
  </ul>
</section>
<section class="recipe-section">
  <div class="recipe-section__title"><h2>Étapes</h2></div>
  <ol class="steps"><li>…</li></ol>
</section>
</div>
<aside class="box recipe-detail__panel" aria-label="Actions sur la recette">
  <a class="button button--outline" href="#/recipes/1/edit">Modifier la recette</a>
  <button type="button" class="button button--danger">Supprimer</button>
  <p class="field__help">Une recette prévue aujourd'hui ou plus tard ne peut pas être supprimée.</p>
</aside>
</div>
```

Grande assiette du bandeau : 12 rem (7 rem sur téléphone), à cheval sur le bas du bandeau ; une seule variable, `--plate-large-size` sur `.recipe-hero`, fixe sa taille et la marge sous le bandeau. Seul écran où l'on voit le plat en grand, d'où les images de plats en 384 px (D12). Un seul lien de modification : « Modifier la recette » dans le panneau d'actions, à côté de « Supprimer » (le bandeau ne garde que le retour). `.recipe-detail` partage les règles de `.recipe-form` (conteneur et panneau collant, qui passe **sous** le contenu quand celui-ci aurait moins de 36rem). Le panneau de la fiche est plus large que celui du formulaire (base 20rem au lieu de 16rem), n'est pas collant (avec deux boîtes, il dépasserait la hauteur d'un écran de portable) et empile deux `.box` : le formulaire `.add-to-planning` (#37, D10, maquette de la fiche), puis les actions. Le formulaire : « Jour » (les 14 jours à partir d'aujourd'hui, `plannable_days` de `GET /api/recipes/{id}`, calculés par le serveur comme le veut D16 ; affichés « Mar. 1er déc. » par `formatShortDay()`) et « Créneau » (Midi / Soir) côte à côte (`.add-to-planning__when`) ; « Pour combien ? » : compteur en cases pleine largeur « − | 2 portions · 4,25 € | + » (coût exact du repas, `meal_costs_cents` de `GET /api/recipes/{id}`, le même centime que le planning ; + inactif à 50) ; rappel D7 « Les courses seront ajustées à ce nombre de portions (recette prévue pour 2). » ; bouton `.button` noir « Ajouter au planning → » ; enfin « Planifiée sur N créneaux, dont M à venir. » (`meals`, D11). Sous le bouton, une erreur (409, recette introuvable) passe par `showErrors()` ; le succès « Ajouté au planning : mardi 1er décembre, Soir. » et le lien vers la vue Jour s'affichent dans une région `role="status"`. « Supprimer » ouvre une fenêtre `.dialog` (`confirmDialog()` : `<dialog>` natif, focus sur « Annuler », Échap annule, focus rendu au bouton) dont le contenu (`body` : paragraphes, `.dialog__list`, `.dialog__warning` en gras, note discrète en `.field__help`) dépend de `meals` (D11) : repas à venir → « Suppression impossible », étapes numérotées et un seul bouton « Fermer » ; sinon liste de ce qui sera supprimé puis « Supprimer ». Espaces insécables avant « ? », « ; » et dans les guillemets. Un 409 tardif (autre onglet) s'affiche dans le panneau (`showErrors()`), une suppression réussie ramène au catalogue avec un `.notification--success` (`setNotice()` puis `showPendingNotice()`). Les pièces s'affichent « × 4 » (`formatQuantity()`).

`.key-figures` : 3 cases sur une ligne, même sur téléphone ; pas de case « Par personne », déjà affiché en grand dans l'en-tête. À l'écran, on dit « personnes » (la donnée reste `servings`). Le coût d'une ligne est arrondi pour l'affichage seulement ; le total et le prix par personne partent de la somme exacte.

### Boîte, prix, ticket

```html
<section class="box box--shadow">…</section>
<span class="price">3,45 €</span>

<div class="ticket">
  <div class="ticket__line"><span>Pâtes 200 g</span><span>0,30 €</span></div>
  <div class="ticket__total"><span>Total</span><span>3,45 €</span></div>
</div>
```

### Navigation de période

```html
<div class="planning-toolbar">
  <div class="segments planning-views" role="group" aria-label="Vue du planning">…</div>
  <div class="period-nav">
    <button class="button button--outline button--icon period-nav__previous" aria-label="Période précédente"></button>
    <h2 class="period-nav__title" aria-live="polite">Semaine du 16 au 22 novembre</h2>
    <button class="button button--outline button--icon period-nav__next" aria-label="Période suivante"></button>
  </div>
</div>
```

- Maquette : « Jour | Semaine | Mois » (segments de même largeur) puis ‹ titre › sur une ligne.
- Le titre a une **largeur fixe** (27 rem, texte centré) : les flèches ne bougent pas d'une vue ou d'une période à l'autre ; une semaine sur deux années passe sur deux lignes. Il ne rétrécit que si la place manque (tablette).
- Mobile : segments puis ‹ titre › en pleine largeur, l'un sous l'autre ; flèches de 3 rem, titre entre les deux.
- Chevrons ‹ › dessinés en CSS (`::before`, couleur du texte) : le glyphe « ‹ » est minuscule dans nos polices. Le nom du bouton est dans son `aria-label`.

### Budget du planning (D23, `createBudgetPanel()` dans `js/budgetPanel.js`)

```html
<section class="box budget budget--over" aria-label="Budget">
  <form class="budget__form" novalidate>
    <label class="budget__label" for="budget-amount">Budget de la semaine</label>
    <input id="budget-amount" name="amount" type="text" inputmode="decimal" placeholder="ex. 50" aria-describedby="budget-help">
    <span class="budget__unit" aria-hidden="true">€</span>
    <button class="button button--small">OK</button> <button class="button button--outline button--small">Retirer</button>
    <span class="visually-hidden" id="budget-help">De 0,01 € à 1 000 €. Vide : pas de budget.</span>
  </form>
  <div class="budget__gauge">
    <meter class="budget__meter" min="0" max="2000" value="2000" aria-label="Coût de la semaine par rapport au budget"></meter>
    <p class="budget__figures"><span class="price">22,00 €</span> sur 20,00 € · 110 %</p>
  </div>
  <p class="budget__alert" role="status">⚠ Budget dépassé de 2,00 €</p>
</section>
```

- Entre la barre de vues et le planning, en pleine largeur, **une ligne sur ordinateur** : le formulaire à gauche, la jauge et ses chiffres sur la place restante ; l'un sous l'autre sur téléphone (`flex-wrap`). Chiffres dans la police du texte, montants en `.price`, « Pas de budget » en `--ink-soft`. Vue Semaine : « Budget de la semaine » ; vue Mois : « Budget du mois » ; vue Jour : panneau masqué.
- Sans budget : pas de barre ni de « Retirer », seulement « Coût de la semaine : 12,40 € · Pas de budget » (`.budget__figures`). Avec budget : jauge beurre de 1,5 rem bordée d'encre, « 18,00 € sur 20,00 € · 90 % · Reste 2,00 € ».
- L'aide du champ est en `.visually-hidden` (lue par les lecteurs d'écran) ; un refus affiche le message complet sur sa propre ligne (`.field-error`, `order: 1`).
- Dépassement (`.budget--over`) : jauge tomate, bordure et ombre tomate foncé, message « ⚠ Budget dépassé de … » en `--error`. Le texte porte l'information, la couleur la souligne.
- `<meter>` redessiné avec les variables (`appearance: none`, pseudo-éléments WebKit et Firefox) : l'aspect natif varie selon le navigateur.
- `.budget__alert` n'est jamais en `display: none`, même vide : c'est une région live (vide, une marge négative annule l'écart du flex).

### Planning : tableau de la semaine (maquette V1)

Un jour par ligne, Midi et Soir en colonnes ; la ligne du jour courant est surlignée en beurre (`.planning__today`).

```html
<div class="planning-scroll">
  <table class="planning">
    <thead><tr><th scope="col"><span class="visually-hidden">Jour</span></th><th scope="col">Midi</th><th scope="col">Soir</th></tr></thead>
    <tbody>
      <tr class="planning__today">
        <th scope="row" aria-current="date">
          <abbr class="planning__weekday" title="Lundi 23 novembre">lun</abbr><span class="planning__day-number">23</span>
        </th>
        <td><div class="slot">
          <span class="plate" aria-hidden="true">P</span>
          <div class="slot__body">
            <a class="slot__recipe" href="#/recipes/1">Pâtes au pesto</a>
            <span class="slot__price">1,34 €<span class="visually-hidden"> par personne</span></span>
          </div>
          <button class="slot__change" aria-label="Changer la recette, Lundi 23 novembre · Midi">Changer</button>
          <div class="counter" role="group" aria-label="Portions, Lundi 23 novembre · Midi">…</div>
          <button class="icon-button" aria-label="Retirer Pâtes au pesto, Lundi 23 novembre · Midi">×</button>
        </div></td>
        <td><div class="slot">
          <button class="slot__add" aria-label="Ajouter une recette, Lundi 23 novembre · Soir">+ Ajouter</button>
        </div></td>
      </tr>
    </tbody>
  </table>
</div>
<p class="planning__help">« + Ajouter » pour choisir une recette, − / + pour le nombre de portions, …</p>
```

- Lignes compactes (assiette 2,5 rem) ; nom du repas sur une ligne, coupé par « … » si besoin, nom complet dans `title`. Ligne Midi / Soir de l'en-tête soulignée d'un trait épais.
- Créneau vide : grand bouton en pointillés tomate (`.slot__add`). × : `.icon-button` (bouton icône sans cadre, partagé avec la fenêtre de choix). Le tableau est nommé par le titre de la période (`aria-labelledby`), sans `<caption>` qui le répéterait. Le compteur prend une forme en cases dans un créneau (`.slot .counter`).
- « Changer » n'est pas sur la maquette : ajouté pour remplacer une recette sans la retirer (#13).
- Colonnes Midi / Soir de même largeur (`table-layout: fixed`) ; dans une colonne étroite, « Changer », le compteur et × passent sous le nom (`flex-wrap`).
- Chaque bouton porte la date et le créneau dans son `aria-label` (« + Ajouter » seul serait ambigu pour un lecteur d'écran). Après une action, la semaine est relue et le focus rendu au même créneau.
- Écran `.planning-screen` (flex qui passe à la ligne) : titre et sous-titre, « Aujourd'hui » (`.button--outline`), « Générer la liste de courses » (`.button--tomato`, lien vers `#/shopping`, F4), puis `.planning-toolbar` (« Jour | Semaine | Mois » et ‹ titre ›, #14), le planning et l'aide. Sur tablette, les boutons passent sous le titre si la place manque ; sur mobile, la liste de courses passe en bas, pleine largeur (`order`). Le sous-titre donne « N repas sur 2 / 14 / 2 × jours du mois ».
- Mobile (maquette) : le tableau de la semaine tient dans l'écran (plus de défilement horizontal), sans assiette ni « Changer » (toujours dans la vue Jour), et la phrase de l'aide sur « Changer » (`.planning__help-change`) est masquée ; dans le mois, chaque repas devient une barre de couleur Midi / Soir. Tailles réduites sur téléphone (titre de période, segments, flèches et « Aujourd'hui » à 2,25 rem, lignes de semaine et cartes du jour resserrées, assiette du jour à 5 rem) pour voir la période avec peu de défilement ; les boutons du compteur gardent au moins 1,75 rem (cible tactile).
- Vue, période et adresse : voir D16 (`#/planning?view=month&date=…`).

### Planning : vue Jour (maquette)

```html
<div class="day-slots">
  <section class="day-slot" aria-labelledby="day-slot-Midi" data-slot-key="2026-11-24-Midi">
    <h3 class="day-slot__label" id="day-slot-Midi">Midi</h3>
    <span class="plate plate--day" aria-hidden="true">O</span>
    <a class="day-slot__recipe" href="#/recipes/7">Omelette aux légumes</a>
    <p class="day-slot__details">10 min · 1,19 € la portion</p>
    <div class="day-slot__servings">
      <div class="counter" role="group" aria-label="Portions, Mardi 24 novembre · Midi">…<output>2 pers.</output>…</div>
      <span class="price day-slot__cost"><span class="visually-hidden">Coût du repas : </span>2,38 €</span>
    </div>
    <div class="day-slot__actions">
      <button class="button button--outline">Changer</button>
      <button class="button button--outline">Retirer du créneau</button>
    </div>
  </section>
  …
</div>
```

- Deux cartes côte à côte, l'une sous l'autre quand il reste moins de 2 × 20 rem. Compteur en cases (comme dans la semaine), plus grand ; « 2 pers. » et le coût en police de titre.
- Le coût du repas vient de l'API (`cost_cents`, D16) : le front ne calcule aucun montant.
- « Changer » n'est pas sur la maquette (D13). Créneau vide : « Rien de prévu » et « + Choisir une recette » (`.slot__add`, même libellé que l'Accueil).
- Après une action, le focus revient au même créneau grâce aux attributs `data-focus` (`recipe`, `minus`, `plus`, `add`), présents dans les vues Jour et Semaine.

### Fenêtre de choix de recette (D10, `pickRecipe()` dans `js/recipePicker.js`)

```html
<dialog class="dialog picker" aria-labelledby="picker-title">
  <form method="dialog">
    <div class="picker__header">
      <div><p class="picker__eyebrow">Ajouter au planning</p><h2 id="picker-title">Jeudi 26 novembre · Soir</h2></div>
      <button class="icon-button" aria-label="Fermer">×</button>
    </div>
    <p class="picker__intro">Du moins cher au plus cher · prix par personne.</p>
    <div class="field search-field" role="search">…</div> <!-- même champ que le catalogue (D17) -->
    <p class="visually-hidden" role="status">5 recettes</p>
    <p class="picker__empty" hidden>Aucune recette ne correspond à ta recherche.</p>
    <ul class="picker__list">
      <li class="picker__option">
        <span class="plate" aria-hidden="true">G</span>
        <div class="picker__info">
          <button type="button" class="picker__choose" aria-describedby="picker-recipe-23 picker-price-23">Gratin dauphinois</button>
          <div class="picker__details" id="picker-recipe-23"><span>60 min</span><ul class="diet-dots">…</ul><span class="picker__repeat">déjà 2× cette semaine</span></div>
        </div>
        <span class="price picker__price" id="picker-price-23">1,15 €<span class="visually-hidden"> par personne</span></span>
      </li>
    </ul>
    <button class="button button--outline picker__cancel">Annuler</button>
  </form>
</dialog>
```

- Partagée par le Planning et l'Accueil (F5). Recettes dans l'ordre de `GET /api/recipes` (moins chère d'abord). Seule la liste défile : l'en-tête et « Annuler » restent visibles.
- Le bouton ne contient que le nom (une liste `<ul>` est interdite dans un `<button>`) et s'étend sur toute la ligne (`::after`), dont il entoure le focus.
- Focus sur la 1re recette à l'ouverture ; Échap, la croix et « Annuler » ferment sans rien choisir ; le focus revient au bouton d'ouverture.
- Recherche (D17) : le champ relit `GET /api/recipes?q=…` (même règle que le catalogue) ; le nombre de résultats est annoncé dans un `role="status"` masqué. Entrée n'est pas envoyée au formulaire (elle fermerait la fenêtre).
- Compteur de répétitions (D17) : « déjà 2× cette semaine » (`.picker__repeat`, en encre et en gras) dans la ligne de détails, seulement si la recette est déjà planifiée dans la semaine du créneau choisi (lundi → dimanche, `GET /api/planning/counts?date=…`) ; il est lu avec les détails (`aria-describedby`). Ce nombre compte aussi le repas du créneau qu'on remplace avec « Changer ».

### Mode cuisine (D22, `openCookMode()` dans `js/cookMode.js`)

```html
<dialog class="cook-mode" aria-labelledby="cook-title">
  <div class="cook-mode__header">
    <div><p class="cook-mode__eyebrow">Mode cuisine</p><h2 id="cook-title">Gratin dauphinois</h2></div>
    <button type="button" class="button button--outline">Quitter</button>
  </div>
  <div class="cook-mode__layout">
    <section class="cook-mode__step" aria-live="polite">
      <p class="cook-mode__progress">Étape 2 sur 4</p>
      <p class="cook-mode__text">Frotter le plat avec l'ail…</p>
    </section>
    <div class="cook-mode__tools">
      <details class="box cook-mode__ingredients"><summary>Ingrédients · pour 3 personnes</summary><ul>…</ul></details>
      <section class="box cook-timer" aria-labelledby="cook-timer-title">… <output class="cook-timer__display">04:59</output> …
        <p class="cook-timer__message" role="alert"></p></section>
    </div>
  </div>
  <div class="cook-mode__nav">
    <button type="button" class="button button--outline">← Précédent</button>
    <button type="button" class="button button--tomato">Suivant →</button>
  </div>
</dialog>
```

Ouvert par « Cuisiner » (`.button.button--tomato.button--small`), à droite du titre « Étapes » de la fiche. `<dialog>` modal plein écran (fond papier, sans bordure), même cycle de vie que les autres fenêtres (`openModal()` : Échap ferme, focus rendu à « Cuisiner »). Texte de l'étape en `--text-xxl` (`--text-xl` sur mobile) ; « Précédent » / « Suivant » pleine largeur, 3,5 rem de haut ; « Suivant » devient « Terminer ✓ » à la dernière étape. Seul `.cook-mode__layout` défile. Fin du minuteur : `.cook-timer--done` (cadre et chiffres `--tomato-dark`, clignotement bref retiré si `prefers-reduced-motion`) et « Temps écoulé ! » dans `.cook-timer__message` (`role="alert"`). Durée invalide : message sous le champ Minutes (`showFieldError()`).

### Planning : calendrier du mois

```html
<div class="calendar">
  <div class="calendar__header" aria-hidden="true">Lun.</div> … <div class="calendar__header" aria-hidden="true">Dim.</div>
  <div class="calendar__day calendar__day--outside-month" aria-hidden="true"><span class="calendar__number">30</span></div>
  <div class="calendar__day" aria-current="date">
    <button type="button" class="calendar__open"
            aria-label="Mardi 1er décembre. Midi : Salade de pâtes, Soir : Dahl de lentilles. Ouvrir la journée">
      <span class="calendar__number">1</span>
      <span class="calendar__meal" data-slot="Midi" title="Midi : Salade de pâtes">Salade de pâtes</span>
      <span class="calendar__meal" data-slot="Soir" title="Soir : Dahl de lentilles">Dahl de lentilles</span>
    </button>
  </div>
</div>
<p class="planning__help">
  <span class="calendar-legend__item"><span class="calendar-legend__swatch" data-slot="Midi" aria-hidden="true"></span>Midi</span>
  <span class="calendar-legend__item"><span class="calendar-legend__swatch" data-slot="Soir" aria-hidden="true"></span>Soir</span>
  <span>Touche un jour pour l'ouvrir en vue Jour.</span>
</p>
```

- Maquette : en-têtes « Lun. » sur fond blanc soulignés d'un trait épais ; numéros en police de titre ; jour courant dans un rond encre ; jours hors du mois sur fond papier, numéro pâle, sans repas ni bouton, masqués aux lecteurs d'écran.
- Lecture seule (D16) : un jour du mois est un bouton (toute la case) qui ouvre sa vue Jour ; le focus va alors au titre de la période.
- Repas en étiquettes de couleur, `--slot-noon` (beurre) le midi et `--slot-evening` (rose) le soir, expliquées par la légende ; `data-slot` garde la valeur de la base (comme `data-aisle`). Le nom du créneau est aussi dans `title` et dans l'`aria-label` du bouton : la couleur n'est jamais la seule information.
- Nom sur une ligne, coupé par « … ». Les en-têtes de colonne viennent des 7 premières cases (la grille commence toujours un lundi).

### Compteur de portions (− / +)

Sert au réglage des portions d'un repas dans le planning (D7).

```html
<div class="counter" role="group" aria-label="Portions">
  <button type="button" aria-label="Retirer une portion">−</button>
  <output aria-live="polite">2</output>
  <button type="button" aria-label="Ajouter une portion">+</button>
</div>
```

Le bouton − est `disabled` à 1.

### Liste de courses

```html
<section class="aisle" data-aisle="Fruits & Légumes">
  <h2 class="aisle__title"><span class="aisle-dot" aria-hidden="true"></span>Fruits & Légumes</h2>
  <ul class="shopping-list">
    <li class="item">
      <label>
        <input type="checkbox">
        <img class="thumbnail" src="/img/ingredients/tomato.webp" alt="" loading="lazy">
        <span class="item__name">Tomates</span>
        <span class="item__quantity">400 g</span>
      </label>
      <span class="item__cost">1,20 €</span>
    </li>
  </ul>
</section>
```

Écran Courses (#15) : `h1` « Courses » (comme le menu) ; la quantité est alignée à droite, contre le prix (`margin-left: auto`). Sous le `h1`, `.page-header__subtitle` donne la période selon son type et le nombre de repas (« Mardi 24 novembre 2026 · 2 repas », « Du 23 au 29 novembre · 9 repas », « Novembre 2026 · 32 repas », `formatPeriod()` de `js/dates.js`, D14), puis `.segments.shopping-period` « Aujourd'hui | Semaine | Mois ». Chaque ligne a sa case dans le `<label>` (#16). L'en-tête de rayon (`.aisle__title`) se termine par son sous-total `.aisle__total`, calé à droite (`aisle_totals` de l'API, D15). Rayons et ticket sont dans `.shopping-layout` (même mise en page que `.recipe-form`) : `.shopping-layout__main` à gauche, `aside.shopping-summary` à droite, collant au défilement, qui passe sous la liste quand il reste moins de 36rem (téléphone, iPad). Le `.ticket` contient « Dans le panier » (« 3 / 12 ») et « Reste à payer » en `.ticket__line`, puis le `.ticket__total` ; « Reste à payer » vient de l'API (`remaining_cents`, D10, D15). Dans le ticket, sous le total, `.button.button--outline.shopping-summary__reset` « Tout décocher » (D15, pleine largeur, police du texte) ne décoche que la période affichée ; dessous, une note `.field__help.shopping-summary__note` rappelle que les cases sont gardées séparément pour le jour, la semaine et le mois. Sans repas sur la période : `.empty-state` (plus bas).

Copier / imprimer (D19, dépassement #70) : à droite du titre, `.page-header__actions` contient « Copier la liste » et « Imprimer » (`.button.button--outline`), désactivés tant que la liste affichée est vide, pendant un changement de période et pendant l'enregistrement d'une case. La copie réussie affiche « Liste copiée. » (`.notification--success`, `role="status"`, `showNotice()` de `js/dom.js`) ; refusée, elle affiche sous le sélecteur `.field.copy-fallback` : un `<label>` « Copie impossible… » et un `<textarea readonly>` `.copy-fallback__text` (police des chiffres) qui contient le texte, déjà sélectionné. Le texte vient de `shoppingText()` (`js/shoppingText.js`). Impression : bloc `@media print` en fin de `style.css` (menu, commandes, messages et repli masqués ; cases dessinées vides, ligne prise toujours barrée ; `.shopping-layout` en bloc et `break-inside: avoid` sur `.aisle` et le ticket).

Chaque rayon a un en-tête `.aisle__title` : pastille `.aisle-dot` puis le nom, sur un trait noir épais (3 px, `--line`). Les prix `.item__cost` ont une largeur minimale et sont calés à droite, pour que la colonne des quantités ne se décale pas.

`data-aisle` reprend **exactement** la valeur `aisle` de la base (valeurs fixées par le `CHECK`) : la couleur de la pastille en découle, sans table de correspondance en JS. Un article coché est barré.

La couleur est définie une seule fois : tout élément `[data-aisle]` reçoit `--aisle-color`, héritée par ses enfants (pastille `.aisle-dot`). Rayon inconnu : `--aisle-other`.

### Accueil (F5, `views/homeView.js`)

```html
<div class="home">
  <div class="home__main">
    <section class="home-section">  <!-- Aujourd'hui, puis Les moins chères -->
      <div class="home-section__title"><h2>Aujourd'hui</h2><a href="#/planning?view=day">Voir la journée</a></div>
      <div class="home-meals">
        <section class="home-meal" data-slot-key="2026-12-01-Midi">
          <span class="plate" aria-hidden="true">P</span>
          <div class="home-meal__body">
            <h3 class="home-meal__label">Midi</h3>
            <a class="home-meal__recipe" href="#/recipes/1">Pâtes au pesto</a>
            <p class="home-meal__details">15 min · 1 pers.</p>
          </div>
          <span class="price home-meal__price">1,34 €</span>
        </section>
      </div>
    </section>
  </div>
  <div class="home__side">
    <section class="box home-week">…</section>  <!-- Ma semaine -->
    <section class="box home-free">…</section>  <!-- Créneaux libres : .slot__add.home-free__add -->
  </div>
</div>
```

- Page de démarrage : l'adresse vide devient `#/home` (`defaultRoute`), visée aussi par le logo et l'entrée « Accueil » (1re du menu). `#/` ne suffirait pas : l'entrée active est trouvée par le 1er segment de l'adresse.
- En-tête : date du jour (`.home__date`), `h1` « On mange quoi pour **2 balles** ? » (`.home__highlight`, fond tomate, texte encre), « + Nouvelle recette ».
- Mise en page de `.recipe-form` : la colonne de droite (`.home__side`) passe sous le contenu quand il reste moins de 36rem.
- « Aujourd'hui » : coût **par portion** (SPEC F5) et portions du repas (« 1 pers. ») ; créneau vide : « Rien de prévu » et « + Choisir une recette » (fenêtre `pickRecipe()`).
- « Ma semaine » : barre de 14 segments (`aria-hidden`, le texte « x / 14 » suffit), puis le **total de la liste de courses de la semaine** (`total_cents` de `GET /api/shopping?period=week`, D10). Planning vide : message à la place du total.
- « Créneaux libres » : d'aujourd'hui à dimanche, « aujourd'hui » lu dans la réponse du serveur (fuseau Europe/Paris) ; libellé court « + Mer. soir », nom complet dans l'`aria-label`. Après un choix, le focus va au « + » suivant, ou au titre du bloc s'il n'en reste aucun ; depuis « Aujourd'hui », au lien de la recette ajoutée.
- « Les moins chères » : les 5 premières de `GET /api/recipes` (coût par portion, puis nom), en `recipeRow()` (ligne du catalogue, `js/recipe.js`) sur une seule colonne.
- **Écarts avec la maquette** : pas de « Coût des repas planifiés » (D10 : un seul montant, celui de la liste de courses), pas d'encart « Repas de la semaine » dans la barre latérale (absent de la SPEC).

### Miniature d'ingrédient (D12, `thumbnail()` dans `js/ingredientCatalog.js`)

```html
<img class="thumbnail" src="/img/ingredients/tomato.webp" alt="" loading="lazy">
```

- Carré de 2,5 rem (40 px, minimum lisible au test du 29/11), coins `--radius-s`, contour `--border-thin`, fond `--paper` ; image WebP 256 px. Construite par `localImage()` (`js/dom.js`) ; l'image de l'assiette, elle, vient de `GET /api/recipes/{id}/photo` (`photoUrl()` de `js/recipe.js`, D21).
- Toujours **à côté du nom** : l'image aide, le nom identifie. D'où `alt=""` (le lecteur d'écran lirait le nom deux fois).
- Une image qui ne charge pas est retirée : la ligne garde son nom, sans icône cassée.
- Utilisée dans le tableau du référentiel (`th` de la ligne), la liste des ingrédients de la fiche (`.ingredient-row`, avant le nom) et la liste de courses (`.item`, entre la case et le nom). Jamais dans le `<select>` du formulaire.
- Carrée, pour ne pas la confondre avec l'assiette ronde des plats (`.plate`).

### Référentiel d'ingrédients : carte de rayon et tableau

```html
<div class="aisle-grid">  <!-- colonnes CSS (D24) : 3 ≥ 1440 px, 2 sur ordinateur, 1 sur mobile -->
<section class="box aisle-card" data-aisle="Épicerie" aria-labelledby="aisle-title-2">
  <h2 class="aisle-card__title" id="aisle-title-2">
    <span class="aisle-dot" aria-hidden="true"></span>Épicerie
  </h2>
  <details open>
  <summary class="aisle-card__header">
    <span class="aisle-card__count">7 ingrédients<span class="visually-hidden"> du rayon Épicerie</span></span>
  </summary>
  <table class="table" aria-labelledby="aisle-title-2">
    <thead><tr><th scope="col">Nom</th><th scope="col" class="table__number">Prix</th></tr></thead>
    <tbody>
      <tr><th scope="row"><span class="table__item"><img class="thumbnail" …>Riz</span></th><td class="table__number">1,90 € / kg</td></tr>
    </tbody>
  </table>
  </details>
</section>
</div>
```

- Recherche (D18) : `.ingredient-search` contient le `searchField()` (« Rechercher un ingrédient ») entre le sous-titre et les cartes. Le sous-titre `.subtitle` est le compteur (`role="status"`) : « 44 ingrédients · … », puis « 2 ingrédients sur 44 · … » pendant une recherche. La grille est redessinée à chaque réponse de `GET /api/ingredients?q=…` : un rayon sans résultat disparaît, chaque carte compte ses lignes ; pendant une recherche, les cartes sont ouvertes, même sur mobile. Aucun résultat : `.empty-state` « Aucun ingrédient ne correspond. » et bouton `.button--outline` « Vider la recherche » (focus rendu au champ).
- Carte repliable : `<details>` natif (clic, Entrée ou Espace sur l'en-tête), chevron ▾ / ▸. Le `h2` est **hors du `<summary>`** (un titre dans un `summary` perd sa sémantique avec VoiceOver et NVDA) ; `.aisle-card` le pose sur la ligne de l'en-tête, sans bloquer les clics. Par défaut : **ouverte sur ordinateur, repliée sur mobile** (≤ 760 px, lu une fois à l'affichage).

`.table` est générique (en-tête en capitales sur trait épais, lignes séparées par `--border-thin`) ; `.table__number` aligne à droite, avec des chiffres à chasse fixe (`tabular-nums`) plutôt que `--font-numbers`, trop large pour les cartes. Sous un `h1`, `.subtitle` donne le compteur ou le contexte de l'écran.

### Formulaires

```html
<form class="form" novalidate>
  <div class="field">
    <label for="nom">Nom de la recette</label>
    <input id="nom" name="name" type="text">
    <span class="field__help">Entre 2 et 100 caractères.</span>
  </div>
  <fieldset class="field"><legend>Régimes</legend>…</fieldset>
  <div class="actions">
    <button class="button button--tomato">Enregistrer</button>
    <a class="button button--outline" href="#/recipes">Annuler</a>
  </div>
</form>
```

Chaque message a un bouton `×` (`.notification__close`). Un succès disparaît seul après 5 s ; une erreur reste jusqu'au `×` ou à l'action suivante (WCAG 2.2.1). Les erreurs sont posées par `showFieldErrors()` (`.field-error` + `aria-invalid` + `aria-describedby`) et `showErrors()` (`.notification--error`, `role="alert"`).

**Formulaire de recette** (`recipeFormView.js`) :
- `.screen-header` : bouton retour `←` (`button--icon`, avec `aria-label`) à côté du `h1`.
- `.recipe-form` : contenu, puis panneau collant avec les actions. Le panneau passe **sous** le contenu quand celui-ci aurait moins de 36rem (`flex-wrap`, sans `@media`) : une colonne sur téléphone et iPad.
- `fieldset.box` (sans `.field`) : la légende est affichée comme un titre dans la boîte ; le `name` du fieldset (`diets`, `ingredients`, `steps`) reçoit l'erreur de l'API.
- `.checkbox` dans `.badge-list` : case à cocher en pastille ; la pastille reste blanche, seule la case devient noire (`accent-color: var(--ink)`).
- `.ingredient-input` (`.ingredient-input__choice` : recherche de la ligne puis liste déroulante groupée par rayon ; quantité, unité g / mL / pièce(s), `×`, alignés sur la liste). La recherche (D18) reconstruit les options de sa ligne depuis `GET /api/ingredients?q=…` ; l'ingrédient déjà choisi reste proposé ; aucun résultat : 1re option « Aucun ingrédient ne correspond » (ou « Aucun autre… ») ; nombre de résultats dans un `role="status"` masqué ; erreur : celle de `q` sous le champ, les autres (serveur injoignable) en bandeau dans la ligne, et la liste garde ses options. Les 4 recherches passent par `latestSearch()` (`js/searchField.js`) : seule la dernière réponse est affichée et `.step-input` (numéro dans un rond par compteur CSS, texte, `×`).
- `.remove-button` : `×` sans bordure, avec un `aria-label` explicite.
- Pas de coût en direct dans le panneau : le coût est calculé côté serveur et affiché sur la fiche. En modification, le panneau montre le coût **enregistré** (`.recipe-form__cost`, `.recipe-form__total`), qui ne suit pas la saisie.
- Nombre de personnes : libellé « Nombre de personnes » et aide sur toute la largeur de `.recipe-form__identity` (`.recipe-form__identity-help`, reliée par `aria-describedby`) : c'est une donnée de la recette ; c'est le planning (D7) qui adapte les quantités.
- Photo du plat (D21) : `.box.photo-field` sous l'identité. À gauche, l'aperçu dans une assiette de 6 rem (`.plate.plate--image`, rendu identique au catalogue), masqué sans photo ; à droite, libellé « Photo du plat (facultatif) », champ fichier natif (`accept` JPEG, PNG, WebP), aide « JPEG, PNG ou WebP, 8 Mo au plus… » et bouton `.button--outline.button--small` « Retirer la photo », visible seulement s'il y a une photo. L'aperçu est lu en `data:` (`FileReader`) ; la photo part après l'enregistrement de la recette, et une erreur (422) s'affiche sous le champ.
- Options de la liste déroulante : « Œufs (0,30 € / unité) » (`formatUnitPrice()`, partagé avec l'écran Ingrédients).

### Notifications et état vide

```html
<div class="notification notification--success" role="status">
  <p>Recette enregistrée.</p>
  <button type="button" class="notification__close" aria-label="Fermer le message">×</button>
</div>

<div class="empty-state">
  <p>Aucun repas planifié sur cette période. Ajoutez des recettes à votre planning pour générer votre liste de courses.</p>
  <a class="button" href="#/planning">Aller au planning</a>
</div>
```

### Utilitaire

`.visually-hidden` : texte lu par les lecteurs d'écran mais invisible (légende et en-tête de la colonne des jours du tableau du planning).

## 4. Accessibilité

- **Contraste** (vérifié, WCAG AA ≥ 4,5:1) : encre/papier 16,4 · encre-douce/papier 6,5 · tomate-fonce/papier 5,6 · encre/tomate 4,6 · encre/beurre 12,9 · erreur/erreur-fond 6,0. **Blanc sur tomate = 3,95 : interdit** (d'où le texte encre sur `bouton--tomate`).
- **Focus** : contour `--focus` (3 px tomate foncé) sur liens, boutons et champs ; ne jamais le supprimer. Dans la barre sombre, contour beurre (tomate foncé illisible sur encre).
- **Barre sombre** (vérifié) : papier/encre 16,4 · tomate/encre 4,6 (logo) · beurre/encre 12,9 (focus).
- **États** : `aria-pressed` pour les boutons bascule, `aria-current="page"` pour le menu (posé par `router.js`), `aria-current="date"` pour aujourd'hui.
- **Couleur jamais seule** : un régime a toujours son libellé, un rayon son titre.
- **Sécurité** : toute donnée affichée passe par `textContent` / `el()` ; jamais `innerHTML`.
- **Mouvement** : animation de survol désactivée si `prefers-reduced-motion`.

## 5. Responsive

| Largeur | Navigation | Contenu |
|---|---|---|
| ≥ 1440 px | Comme ordinateur | 1280 px max ; 3 colonnes de cartes de rayon |
| > 760 px | Barre latérale fixe à gauche (`.site-header`), fond encre, logo « student**cook** » (`.logo__accent` en tomate) + menu vertical, lien actif sur fond tomate (texte encre) | 960 px max |
| ≤ 760 px | Barre flottante sombre en bas, menu horizontal, logo masqué | Marge basse de 6 rem ; tableau du planning défilant horizontalement |

La structure `header.site-header > nav > ul.menu` est la même dans les deux cas, seul le CSS change.

**Icônes du menu** : SVG écrits directement dans `index.html` (`.menu__icon`, `aria-hidden="true"`), trait en `currentColor` (elles suivent l'état actif). Le texte (`.menu__label`) est **toujours visible** : à droite de l'icône sur ordinateur, en dessous sur mobile. Aucune bibliothèque d'icônes.

**Favicon** : assiette avec l'initiale « s » (comme l'assiette de la fiche recette) : fond beurre, assiette blanche avec contour et ombre décalée en encre, « s » tomate. SVG intégré dans la balise `<link rel="icon">` de `index.html` (URI `data:`, autorisée par la CSP ; le serveur ne sert pas les `.svg`). **Seule exception à la règle des couleurs** : un favicon est un document à part et ne lit pas les variables, ses couleurs sont donc recopiées de `tokens.css` (`--butter`, `--ink`, `--card`, `--tomato`). Les mettre à jour si ces variables changent.

## 6. À ne pas faire

- Coder une couleur, une taille ou un espacement en dur hors de `tokens.css`.
- Mettre du texte blanc sur `--tomato`, ou du texte `--tomato` (non foncé) sur papier.
- Utiliser `--butter` pour autre chose que les prix, le jour courant et le bandeau de la fiche.
- Charger une police, une icône ou une feuille de style depuis Internet.
- Ajouter un framework CSS, un préprocesseur ou une étape de build.
- Utiliser `innerHTML` pour construire un composant.
- Ajouter un second point de rupture.

## 7. Point tranché

**Sélecteur de recette du planning.** Tranché par D10 (29/11/2026) : la **fenêtre de choix** de la maquette remplace le menu déroulant de D4, dans le Planning et sur l'Accueil. `<dialog>` natif (focus dans la fenêtre, Échap, retour du focus) ; chaque recette est un bouton avec nom, temps, coût par portion et badges régime. Recherche et compteur de répétitions : ajoutés ensuite par D17 (dépassement #41, `humain/DEPASSEMENT.md`, piste 10).
