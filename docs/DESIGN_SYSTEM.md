# Design system V1 « Cahier » — Student Cook

> Décision : D8 (`docs/DECISIONS.md`). CSS natif, sans dépendance ni build.
> Fichiers : `frontend/css/tokens.css` (variables) · `frontend/css/components.css` (composants) · `frontend/css/style.css` (base, mise en page, import des deux autres).

## 1. Principes

- **Cahier d'étudiant** : fond papier, encre noire, traits de 1,5 px, ombre décalée pleine (pas de flou), un seul accent fort (tomate) et un surligneur (beurre) réservé aux **prix** (et au bandeau de la fiche, D8 mis à jour).
- **Lisible avant d'être joli** : contraste AA partout, focus toujours visible, cibles tactiles ≥ 2 rem.
- **Une seule source de vérité** : toute couleur, taille, espacement ou rayon passe par une variable de `tokens.css`.
- **Sobriété** : pas d'image, pas d'icône externe, pas de police téléchargée depuis Internet.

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
- Mise en page : `--sidebar-width` (168 px), `--content-width` (960 px), `--content-width-wide` (1280 px, écrans ≥ 1440 px).
- **Points de rupture : 760 px** (mobile ; répété en dur dans les `@media` et dans `views/ingredientsView.js` pour l'état replié par défaut) **et 1440 px** (très grand écran : contenu élargi, 3 colonnes de cartes). Les variables CSS ne sont pas lues dans les `@media`.

### Polices

Par défaut : polices système. Les polices de la maquette (Bricolage Grotesque pour les titres, DM Sans pour le texte, licence OFL) sont prévues mais **non chargées** : déposer les fichiers dans `frontend/fonts/` (`BricolageGrotesque.woff2`, `DMSans.woff2`), puis décommenter le bloc `@font-face` en tête de `tokens.css`. Le bloc est commenté pour éviter des erreurs 404 dans la console tant que les fichiers manquent.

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

### Choix (budget, temps) et segments (Jour / Semaine / Mois)

```html
<div class="filter-bar">
  <div class="filter-bar__group">
    <span class="filter-bar__title">Budget / portion</span>
    <div class="segments" role="group" aria-label="Budget par portion">
      <button aria-pressed="true">Tous</button>
      <button aria-pressed="false">≤ 2 €</button>
    </div>
  </div>
</div>

<div class="segments" role="group" aria-label="Vue du planning">
  <button aria-pressed="false">Jour</button>
  <button aria-pressed="true">Semaine</button>
  <button aria-pressed="false">Mois</button>
</div>
```

### Filtres du catalogue (F2, `recipesView.js`)

```html
<form class="filter-bar filter-bar--fields" role="search" aria-label="Filtrer les recettes" novalidate>
  <fieldset class="filter-bar__group" name="diets">
    <legend class="filter-bar__title">Régimes</legend>
    <ul class="badge-list"><li><button type="button" class="badge" data-diet="halal" aria-pressed="false">Halal</button></li></ul>
  </fieldset>
  <div class="filter-bar__group">
    <label class="filter-bar__title" for="filter-max_cost">Budget max / personne (€)</label>
    <input id="filter-max_cost" name="max_cost" type="text" inputmode="decimal" placeholder="ex. 2,50">
  </div>
  <div class="filter-bar__group">
    <span class="filter-bar__title" aria-hidden="true">&nbsp;</span>
    <div class="filter-bar__actions">
      <button type="submit" class="button button--outline button--small">Filtrer</button>
      <button type="button" class="button button--outline button--small">Réinitialiser</button>
    </div>
  </div>
</form>
```

- Budget et temps **saisis** (et non des segments à valeurs fixes) : le critère 7 de l'issue #12 demande un message pour une saisie négative ou non numérique. `type="text"`, car un champ `number` renvoie une valeur vide pour « abc ».
- `.filter-bar--fields` : régimes sur une ligne entière, puis champs et boutons alignés en haut, pour qu'un message d'erreur sous un champ ne décale pas les autres. Le titre vide `aria-hidden` aligne les boutons sur les champs ; il est masqué sous 760 px.
- Le nombre de résultats est le sous-titre de l'en-tête (`role="status"`, annoncé à chaque filtre) ; aucun résultat : `.empty-state`.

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

Toute la carte est cliquable : le lien du nom s'étend sur la ligne (`::after`), le focus entoure la carte (`:focus-within`). Ne pas ajouter d'autre lien ou bouton dans une ligne : il serait recouvert.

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

### Détail d'une recette

```html
<div class="recipe-hero">  <!-- bandeau beurre, l'assiette déborde en bas -->
  <div class="recipe-toolbar">
    <a class="button button--outline button--icon" href="#/recipes" aria-label="Retour aux recettes">←</a>
    <a class="button button--outline" href="#/recipes/1/edit">Modifier</a>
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
```

Une seule colonne. Le panneau d'actions de la maquette sera ajouté avec « Supprimer » (#11) et « Ajouter au planning » (#13, D10) : seul, il ne ferait que répéter « Modifier ». Les pièces s'affichent « × 4 » (`formatQuantity()`).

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
<div class="period-nav">
  <button class="button button--outline button--icon" aria-label="Période précédente">◀</button>
  <h2 class="period-nav__title" aria-live="polite">Semaine du 16 au 22 novembre</h2>
  <button class="button button--outline button--icon" aria-label="Période suivante">▶</button>
  <button class="button button--outline button--small">Aujourd'hui</button>
</div>
```

### Planning : tableau (jour, semaine)

```html
<div class="planning-scroll">
  <table class="planning">
    <thead><tr><th scope="col"></th><th scope="col" aria-current="date">Lun. 16</th>…</tr></thead>
    <tbody>
      <tr>
        <th scope="row">Midi</th>
        <td><div class="slot">
          <label class="visually-hidden" for="c-2026-11-16-Midi">Lundi 16 midi</label>
          <select id="c-2026-11-16-Midi">…</select>
          <a class="slot__recipe" href="#/recipes/3">Pâtes au pesto</a>
        </div></td>
        <td><div class="slot slot--empty">…</div></td>
      </tr>
    </tbody>
  </table>
</div>
```

`.planning-scroll` permet le défilement horizontal sur mobile. Le jour courant porte `aria-current="date"`.

### Planning : calendrier du mois

```html
<div class="calendar">
  <div class="calendar__header">Lun</div> … <div class="calendar__header">Dim</div>
  <div class="calendar__day calendar__day--outside-month"><span class="calendar__number">27</span></div>
  <div class="calendar__day" aria-current="date">
    <span class="calendar__number">26</span>
    <select aria-label="26 novembre, midi">…</select>
    <select aria-label="26 novembre, soir">…</select>
  </div>
</div>
```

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
  <h2 class="aisle__title">Fruits & Légumes</h2>
  <ul class="shopping-list">
    <li class="item">
      <label>
        <input type="checkbox">
        <span class="item__name">Tomates</span>
        <span class="item__quantity">400 g</span>
      </label>
      <span class="item__cost">1,20 €</span>
    </li>
  </ul>
</section>
```

`data-aisle` reprend **exactement** la valeur `aisle` de la base (valeurs fixées par le `CHECK`) : la couleur du liseré en découle, sans table de correspondance en JS. Un article coché est barré.

La couleur est définie une seule fois : tout élément `[data-aisle]` reçoit `--aisle-color`, héritée par ses enfants (liseré `.aisle`, pastille `.aisle-dot`). Rayon inconnu : `--aisle-other`.

### Référentiel d'ingrédients : carte de rayon et tableau

```html
<div class="aisle-grid">  <!-- 3 colonnes ≥ 1440 px, 2 sur ordinateur, 1 sur mobile -->
<section class="box" data-aisle="Épicerie" aria-labelledby="aisle-title-2">
  <details open>
  <summary class="aisle-card__header">
    <h2 class="aisle-card__title" id="aisle-title-2">
      <span class="aisle-dot" aria-hidden="true"></span>Épicerie
    </h2>
    <span class="aisle-card__count">7 ingrédients</span>
  </summary>
  <table class="table" aria-labelledby="aisle-title-2">
    <thead><tr><th scope="col">Nom</th><th scope="col" class="table__number">Prix</th></tr></thead>
    <tbody>
      <tr><th scope="row">Riz</th><td class="table__number">1,90 € / kg</td></tr>
    </tbody>
  </table>
  </details>
</section>
</div>
```

- Carte repliable : `<details>` natif (clic, Entrée ou Espace sur l'en-tête), chevron ▾ / ▸. Par défaut : **ouverte sur ordinateur, repliée sur mobile** (≤ 760 px, lu une fois à l'affichage).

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

Les erreurs sont posées par `showFieldErrors()` (`.field-error` + `aria-invalid` + `aria-describedby`) et `showErrors()` (`.notification--error`, `role="alert"`).

**Formulaire de recette** (`recipeFormView.js`) :
- `.screen-header` : bouton retour `←` (`button--icon`, avec `aria-label`) à côté du `h1`.
- `.recipe-form` : contenu, puis panneau collant avec les actions. Le panneau passe **sous** le contenu quand celui-ci aurait moins de 36rem (`flex-wrap`, sans `@media`) : une colonne sur téléphone et iPad.
- `fieldset.box` (sans `.field`) : la légende est affichée comme un titre dans la boîte ; le `name` du fieldset (`diets`, `ingredients`, `steps`) reçoit l'erreur de l'API.
- `.checkbox` dans `.badge-list` : case à cocher en pastille ; la pastille reste blanche, seule la case devient noire (`accent-color: var(--ink)`).
- `.ingredient-input` (liste déroulante groupée par rayon, quantité, unité g / mL / pièce(s), `×`) et `.step-input` (numéro dans un rond par compteur CSS, texte, `×`).
- `.remove-button` : `×` sans bordure, avec un `aria-label` explicite.
- Pas de coût en direct dans le panneau : le coût est calculé côté serveur et affiché sur la fiche. En modification, le panneau montre le coût **enregistré** (`.recipe-form__cost`, `.recipe-form__total`), qui ne suit pas la saisie.
- Nombre de personnes : libellé « Nombre de personnes » et aide sur toute la largeur de `.recipe-form__identity` (`.recipe-form__identity-help`, reliée par `aria-describedby`) : c'est une donnée de la recette ; c'est le planning (D7) qui adapte les quantités.
- Options de la liste déroulante : « Œufs (0,30 € / unité) » (`formatUnitPrice()`, partagé avec l'écran Ingrédients).

### Notifications et état vide

```html
<div class="notification notification--success" role="status">Recette enregistrée.</div>

<div class="empty-state">
  <p>Aucun repas planifié sur cette période. Ajoutez des recettes à votre planning pour générer votre liste de courses.</p>
  <a class="button" href="#/planning">Aller au planning</a>
</div>
```

### Utilitaire

`.visually-hidden` : texte lu par les lecteurs d'écran mais invisible (libellés de `<select>` dans les cases du planning).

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

## 6. À ne pas faire

- Coder une couleur, une taille ou un espacement en dur hors de `tokens.css`.
- Mettre du texte blanc sur `--tomato`, ou du texte `--tomato` (non foncé) sur papier.
- Utiliser `--butter` pour autre chose que les prix, le jour courant et le bandeau de la fiche.
- Charger une police, une icône ou une feuille de style depuis Internet.
- Ajouter un framework CSS, un préprocesseur ou une étape de build.
- Utiliser `innerHTML` pour construire un composant.
- Ajouter un second point de rupture.

## 7. Point tranché

**Sélecteur de recette du planning.** Tranché par D10 (29/11/2026) : la **fenêtre de choix** de la maquette remplace le menu déroulant de D4, dans le Planning et sur l'Accueil. `<dialog>` natif (focus dans la fenêtre, Échap, retour du focus) ; chaque recette est un bouton avec nom, temps, coût par portion et badges régime. Recherche et compteur de répétitions : reportés (`humain/DEPASSEMENT.md`, piste 10).
