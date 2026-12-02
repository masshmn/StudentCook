# Revue critique du code — Student Cook

> Revue du 02/12/2026 sur `develop` (4a6bce7), selon la checklist de la consigne (§6.4).
> Méthode : lecture du code, `sh scripts/verify.sh`, serveur `php -S` sur une base réinitialisée et une quarantaine de requêtes `curl` (sorties résumées dans `docs/TESTS.md`, « Résultats »).
> Les défauts sont classés par gravité à la fin : 🔴 à corriger avant la soutenance · 🟠 risque accepté et documenté · 🟢 mineur.

---

## 1. Chaque dépendance existe-t-elle vraiment, et est-elle légitime et à jour ?

**Oui. Le projet n'a aucune dépendance applicative** : pas de Composer, pas de npm, aucun CDN. Une recherche de `http(s)://` dans `frontend/` ne trouve aucun appel externe, et la CSP (`default-src 'self'`) bloquerait de toute façon un appel vers un autre site.

| Élément | Origine | Légitime ? | À jour ? |
|---|---|---|---|
| Image Docker `php:8.3-cli` | Image officielle Docker Hub | Oui | Étiquette **mineure**, sans version de correctif ni empreinte : la version exacte de PHP dépend du jour du build (🟢 D3) |
| `pdo_sqlite` | Compilé dans l'image officielle | Oui | Suit l'image |
| Polices Bricolage Grotesque, DM Sans | Fichiers `.woff2` locaux, licence OFL jointe | Oui | Sans objet |
| Images des plats et ingrédients | Générées par IA (Gemini), relues à la main, traçabilité dans `humain/images/PROMPTS.md` (D12) | Oui | Sans objet |

Les dépendances proposées par l'IA ont été refusées et tracées : Laravel, React, Alpine, PHP-CS-Fixer, Husky (AGENTS.md, journal Entrée #1).

## 2. Toute entrée utilisateur est-elle validée côté serveur et échappée à l'affichage ?

**Oui, vérifié.**
- **Validation** : chaque route d'écriture passe par un Validator (`Http/Validation/`). Types stricts (`is_int`), bornes (nom ≤ 100 caractères, temps ≤ 24 h, portions ≤ 50, quantité ≤ 100 000), ingrédient inexistant → 422, date `2026-02-30` → 422, créneau `Matin` → 422, `?period[]=x` → 422, corps non JSON → 422, `Content-Type` absent → 415. La base double ces règles avec des `CHECK`, des `UNIQUE` et des clés étrangères (`PRAGMA foreign_keys = ON` dans `Database.php`).
- **SQL** : `prepare()` + `execute()` partout. Les seuls `query()` / `exec()` sont dans `init.php` et `Database.php`, sans aucune donnée utilisateur.
- **Affichage** : aucun `innerHTML` dans le front. Tout passe par `el()` / `textContent` (`frontend/js/dom.js`), et `el()` refuse les attributs `on…` et les liens `javascript:`. Test : une recette nommée `<img src=x onerror=alert(1)>` est acceptée (201) puis affichée comme du texte.
- **Fichiers statiques** : la traversée `/../backend/bootstrap.php` et l'octet `%00` répondent 404 (`realpath` + préfixe). Les noms d'images sont contraints en base (`GLOB '[a-z0-9-]*.webp'`).

## 3. Aucun secret, aucune clé, aucun mot de passe en dur dans le dépôt ?

**Aucun.** L'application n'en a pas besoin (pas de compte, pas d'API externe). `.env*` est ignoré par git, et la base SQLite vit dans un volume Docker, jamais dans le dépôt.

## 4. Les erreurs sont-elles gérées jusqu'à l'utilisateur, ou seulement le chemin nominal ?

**Jusqu'à l'utilisateur, avec une limite de preuve.**
- Serveur : un seul `catch (AppException)` traduit les erreurs métier (422 / 404 / 409, messages en français). `Throwable` donne une 500 générique, avec le détail seulement dans les logs. Une erreur fatale PHP donne quand même une réponse JSON (shutdown handler).
- Front : `api.js` distingue serveur injoignable (`network`), réponse non JSON (`server`) et erreurs par champ. Les 7 vues qui chargent des données ont toutes un `catch` qui affiche un bandeau `role="alert"`.
- **Limite** : la coupure réseau et la 500 n'ont été vérifiées qu'en lisant le code, jamais en arrêtant le serveur pendant l'utilisation (🟠 D2).

## 5. Les droits d'accès sont-ils vérifiés côté serveur, et pas seulement masqués dans l'interface ?

**Sans objet pour les comptes** : l'application est mono-utilisateur, sans authentification, et c'est un choix assumé (SPEC, hors périmètre). Ce qui en tient lieu :
- **Réseau** : le port n'est publié que sur `127.0.0.1` (`docker-compose.yml`), donc l'application est injoignable depuis le Wi-Fi.
- **Autre site ouvert dans le navigateur (CSRF)** : les écritures exigent `Content-Type: application/json` (415 sinon), ce qui oblige le navigateur à demander une autorisation (CORS) qui n'est jamais accordée. `DELETE` n'est pas une méthode « simple » et passe aussi par cette autorisation. Aucune route `GET` ne modifie de données.
- **Référentiel d'ingrédients** : il est en lecture seule **côté serveur**, pas seulement dans l'interface. `POST` et `DELETE /api/ingredients` → 404, car aucune route n'existe.
- **Risque résiduel** : toute personne qui a accès à la machine (même session) a tous les droits (🟠 D4).

## 6. Le code fait-il exactement ce que la spécification demandait, ni plus ni moins ?

**Oui, à deux nuances près.**
- **Plus** : images des plats et des ingrédients (D12, cas CN10). Cet ajout est tracé comme du dépassement, avec sa décision et son cas de test. La recherche par nom (#41) est sur sa branche, pas encore dans `develop`.
- **Écarts assumés et datés** : 16 décisions (D1 à D16) dans `docs/DECISIONS.md`. Deux d'entre elles en remplacent d'autres (D4 → D10, D6 → D11) au lieu de les effacer.
- **Écart de message** : un corps de création **sans** drapeaux de régime renvoie « Valeur de régime invalide », alors que la vraie erreur est « drapeaux manquants ». Le formulaire envoie toujours les quatre drapeaux, donc l'utilisateur ne le voit pas, seulement l'API (🟢 D6).
- **Preuve navigateur incomplète** : plusieurs écrans n'ont été vérifiés par l'IA qu'au `curl` (journal : CN6, CL6, focus des fenêtres). Les cas de `docs/TESTS.md` doivent être joués à la main avant la soutenance (🔴 D1).

## 7. Y a-t-il du code mort, dupliqué, ou visiblement recopié d'ailleurs ?

- **Mort** : aucune méthode PHP publique inutilisée (vérifié par script). Côté JS, aucun export inutilisé, mais `capitalize` (`dates.js`) et `recipeSummary` (`recipe.js`) sont exportés alors qu'ils ne servent que dans leur propre fichier (🟢 D7). Aucun `TODO`, aucun code commenté.
- **Dupliqué** : `isIntBetween()` est écrit deux fois, à l'identique (`RecipeValidator`, `PlanningValidator`) (🟢 D5). On peut le justifier par la règle « pas de classe utilitaire pour 3 lignes », mais c'est contraire à notre règle DRY.
- **Recopié** : rien n'est recopié d'une source extérieure. Le code a été généré par Claude sur nos plans, puis relu et corrigé (journal).

## 8. Sauriez-vous expliquer chaque fichier à un collègue, maintenant, sans préparation ?

Tout ne se vaut pas, et nous le disons honnêtement :
- **Maîtrisés** : architecture (route → Controller → Validator → Service → Repository), schéma et contraintes, `api.js` / `dom.js`, règles métier (coût par portion, D7 portions, D11 suppression, D15 arrondi par ligne).
- **À revoir avant l'oral** (fichiers les plus longs ou les plus denses) : `frontend/js/views/planningView.js` (451 lignes), `backend/public/index.php` (expressions régulières du routeur), `PeriodService.php` (bornes de semaine et de mois), `ShoppingListService.php` (agrégation et arrondi). Un seul fichier de plus de 400 lignes : on peut l'expliquer, mais c'est le premier candidat à un découpage.

---

## Défauts hiérarchisés

| # | Gravité | Défaut | Conséquence | Décision |
|---|---|---|---|---|
| D1 | 🔴 | Écrans vérifiés en partie au `curl` seulement ; cas manuels de `TESTS.md` pas tous rejoués sur la version finale | Un défaut d'affichage peut passer inaperçu jusqu'à la démo | **À faire avant la soutenance** : jouer les 17 cas (18 avec #41) sur une base réinitialisée et remplir le tableau de résultats |
| D2 | 🟠 | Coupure réseau / 500 non testées en conditions réelles | Message d'erreur supposé correct mais pas observé | Test rapide : arrêter le conteneur pendant l'utilisation |
| D3 | 🟠 | `php:8.3-cli` non épinglé (correctif, empreinte) ; serveur intégré `php -S` (un seul processus, prévu pour le développement) | Build non reproductible à l'octet près ; pas fait pour la production | Accepté : application locale à un utilisateur, déploiement hors périmètre |
| D4 | 🟠 | Aucune authentification | Tout utilisateur de la machine a tous les droits | Accepté par la SPEC (mono-utilisateur, port local uniquement) |
| D5 | 🟢 | `isIntBetween()` dupliqué dans deux Validators | Une correction devrait être faite deux fois | Accepté (3 lignes) ; à factoriser si un 3ᵉ Validator en a besoin |
| D6 | 🟢 | Message « Valeur de régime invalide » quand les drapeaux sont absents | Message trompeur pour un client API, invisible dans l'interface | Accepté |
| D7 | 🟢 | Deux fonctions JS exportées sans être utilisées ailleurs | Surface d'API inutile | Accepté |
| D8 | 🟢 | Pas de migrations : une base d'un ancien schéma est refusée et doit être recréée (`--reset`) | Perte du planning lors d'un changement de schéma | Accepté pour un MVP ; documenté dans le README |
| D9 | 🟢 | Aucun test automatisé (choix « zéro dépendance ») | Les régressions ne sont détectées que par `verify.sh` (syntaxe, seed) et les cas manuels | Accepté par la consigne ; piste de dépassement |
