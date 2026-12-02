# Dossier de conception — Student Cook

Sommaire des livrables demandés par la consigne (§6). Chaque ligne renvoie au fichier qui fait foi.

## Dossier de conception (§6.2)

| Pièce demandée | Où | État |
|---|---|---|
| Spécification finale, périmètre exclu, version minimale livrable | [`docs/SPEC.md`](SPEC.md) (§2.0 version minimale, §3 hors périmètre) | ✅ |
| Spécification de la séance 1 | [`docs/spec-notes-seance1.png`](spec-notes-seance1.png) — **notes Notion, pas une feuille manuscrite** (voir ci-dessous) | ⚠️ écart assumé |
| Comparaison spec de départ ↔ spécification assistée (séance 3, phase 2) | Section ci-dessous | ✅ |
| Modèle de données : entités, relations, contraintes | [`docs/DATA_MODEL.md`](DATA_MODEL.md), appliqué par [`database/schema.sql`](../database/schema.sql) | ✅ |
| Fichier de contexte projet | [`AGENTS.md`](../AGENTS.md) (+ [`CLAUDE.md`](../CLAUDE.md), réglages propres à Claude Code) | ✅ |
| Cas de vérification et leurs résultats | [`docs/TESTS.md`](TESTS.md) (cas figés avant le code, tableau « Résultats ») | ✅ API · ⏳ écrans |
| Décisions et écarts datés | [`docs/DECISIONS.md`](DECISIONS.md) (D1 à D23) | ✅ |
| Charte graphique | [`docs/DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md) | ✅ |

## Autres livrables

| Livrable | Où |
|---|---|
| Application + README d'installation (§6.1) | [`README.md`](../README.md) — `docker compose up --build` |
| Journal de prompts (§6.3) | [`humain/JOURNAL_PROMPTS.md`](../humain/JOURNAL_PROMPTS.md) (Iris) · [`humain/JOURNAL_PROMPTS_MASS.md`](../humain/JOURNAL_PROMPTS_MASS.md) (Mass) |
| Revue critique (§6.4) | [`humain/REVUE_CRITIQUE.md`](../humain/REVUE_CRITIQUE.md) |
| Templates de prompts | [`humain/prompts/`](../humain/prompts/README.md) |
| Pistes de dépassement | [`humain/DEPASSEMENT.md`](../humain/DEPASSEMENT.md) |

## Spécification de départ (séance 1)

**Écart à la consigne, assumé** : la consigne demandait une page manuscrite sur papier, photographiée. Nous avons pris nos notes de départ dans Notion (page créée le 30/09/2026). `spec-notes-seance1.png` est une **capture brute, non retouchée**, des quatre blocs d'origine : concept, périmètre et version minimale, hors périmètre, modèle de données. Nous n'avons pas recopié ces notes à la main après coup : cela aurait fabriqué une trace qui n'existait pas.

Trois états successifs servent à la comparaison :
1. **Notes de départ** (30/09, capture ci-dessus) ;
2. **Spécification v2** (06/10, Notion, rédigée avec l'IA : ses règles portent la mention « [proposition] ») ;
3. **Spécification actuelle** (`docs/SPEC.md` v2.13.1, décisions D1 à D23).

## Comparaison spec de départ ↔ spécification assistée (séance 3, phase 2)

### Ce que nos notes avaient oublié (relevé par l'interview avec l'IA, v2 du 06/10)

| Oubli | Pourquoi c'est un oubli | Où c'est réglé |
|---|---|---|
| Le **rayon** de l'ingrédient | Nous promettions une liste « consolidée par rayon » sans aucun champ rayon dans le modèle | `ingredients.aisle` (schéma) |
| Les **règles de coût** | Rien sur l'unité de calcul ni sur l'arrondi | Centimes entiers, arrondis une fois ; arrondi par ligne pour la liste (D15) |
| La **validation serveur** | Aucune règle de champ (longueurs, bornes, formats) | `Http/Validation/`, CHECK en base |
| Les **erreurs et états vides** | Aucun message prévu (champ vide, doublon, serveur injoignable, catalogue vide) | SPEC F1 à F5, `api.js`, cas CL3 |
| Le **créneau déjà occupé** | Comportement non défini | 409 depuis la fiche (CL4), « Changer » dans le planning (D13) |
| La **suppression d'une recette planifiée** | Comportement non défini | D6, puis D11 |
| Un **seed démontrable** | Sans recettes écartées par chaque filtre, les filtres ne se prouvent pas | « Chaque filtre écarte au moins une recette » (SPEC §6) |
| Les **risques résiduels** | Halal ≠ certification, prix estimés, absence de compte | `humain/REVUE_CRITIQUE.md` |

### Ce que l'IA avait proposé et que nous avons corrigé (vu par nous)

| Proposition de l'IA (v2) | Problème vu | Notre choix |
|---|---|---|
| **Créer des ingrédients** depuis l'écran dédié et depuis le formulaire de recette | Doublons (« tomate » / « tomates »), prix inventés, périmètre qui grossit | Référentiel fixe en lecture seule (D1) |
| **Régimes calculés** à partir de drapeaux sur chaque ingrédient (`is_meat`, `is_haram`…) | 5 drapeaux × 44 ingrédients à vérifier, cas ambigus (fromages) | Drapeaux déclaratifs sur la recette (D2, D9) |
| **Planning par semaine** (`week_start` + `day` 0-6) | Impossible d'afficher un jour ou un mois proprement, la frontière de mois devient fausse | Une vraie date par repas, vues jour / semaine / mois (D3, cas CP1) |
| **Remplacement silencieux** d'un créneau occupé | On perd un repas sans s'en rendre compte | 409 avec le nom de l'occupant depuis la fiche (CL4) ; remplacement seulement par l'action explicite « Changer » (D13) |
| **Suppression bloquée** dès qu'une recette apparaît au planning | Une recette cuisinée une seule fois devient insupprimable à vie | Blocage seulement par un repas à venir (D11) |
| **Python + FastAPI** (stack de la v2) | Dépendances pip à installer et à vérifier, plus de fichiers à expliquer | PHP 8.3 natif, zéro dépendance (AGENTS.md, « Choix techniques ») |

**Ce que la comparaison nous a appris** : nos notes disaient bien *quoi* faire (les 4 fonctionnalités et le hors périmètre ont tenu jusqu'au bout), mais presque rien sur *les cas qui fâchent*. L'IA les a fait apparaître. En revanche, plusieurs de ses réponses à ces cas (créer des ingrédients, régimes calculés, remplacement silencieux) agrandissaient le périmètre ou cachaient une perte de données : il a fallu les trancher nous-mêmes.
