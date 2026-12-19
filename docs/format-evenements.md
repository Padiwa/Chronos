# Format du fichier `evenements.json`

Version 1 : décrit le format lu par le site aujourd'hui. Aucun changement d'apparence n'en dépend : un fichier conforme à cette spécification s'affiche comme l'actuel.

- Schéma pour l'éditeur : [`evenements.schema.json`](../evenements.schema.json) (VS Code le lit grâce à la clé `$schema`).
- Validation complète : `node scripts/valider.mjs` (code de sortie 1 en cas d'erreur).

Le mot **doit** marque une règle obligatoire (le script signale une erreur pour celles qu'il sait vérifier) ; **devrait** marque une recommandation (avertissement).

## 1. Chargement

- Le site lit `evenements.json` à la racine, par `fetch`, au démarrage (`js/main.js`). Le fichier doit donc être servi en HTTP (GitHub Pages, `python -m http.server`) ; depuis `file://`, la vue liste s'ouvre avec un message.
- Encodage UTF-8, JSON strict (pas de commentaires, pas de virgule finale).
- Mise en forme conseillée : une époque par bloc, **un événement par ligne**, pour des différences git lisibles.
- Les images ne sont pas dans ce fichier : elles viennent de Wikipédia à l'affichage, d'après la table `wikipedia` (§ 5), et sont gardées dans IndexedDB (base `frise`).

## 2. Racine

```json
{
  "$schema": "./evenements.schema.json",
  "epoques": [ … ],
  "especes": [ … ],
  "wikipedia": { … }
}
```

| Clé | Type | Obligatoire | Rôle |
|---|---|---|---|
| `$schema` | texte | non | chemin du schéma, pour l'éditeur ; ignoré par le site |
| `epoques` | tableau de 10 époques | oui | tout le contenu de la frise (§ 3) |
| `wikipedia` | objet titre → article | oui | article de Wikipédia en français de chaque événement (§ 5) |
| `especes` | tableau de textes | non | héritage de l'ancien fil « Espèces » ; n'est plus lu |

Toute autre clé est ignorée par le site ; le script de validation la signale.

## 3. Époques

Il **doit** y avoir exactement **10 époques, dans cet ordre** : le script associe à chaque position une couleur (`COULEURS_EPOQUES`), une palette de ciel (`PALETTES`), et la 6ᵉ époque marque le passage des couleurs d'époque aux couleurs de catégorie (`EPOQUE_AGRICULTURE = 5`). Ajouter, retirer ou déplacer une époque demande de modifier `js/vue3d.js`.

| # | `n` (nom) |
|---|---|
| 0 | Le cosmos |
| 1 | La Terre primitive |
| 2 | Le Paléozoïque |
| 3 | Le Mésozoïque |
| 4 | Des primates à l'homme |
| 5 | Premiers bâtisseurs et Antiquité |
| 6 | Moyen Âge |
| 7 | Révolution scientifique |
| 8 | L'âge industriel |
| 9 | Notre époque |

Chaque époque est un objet :

| Clé | Type | Rôle |
|---|---|---|
| `n` | texte non vide | nom (étiquettes 3D, titre de cinéma, barre des époques, vue liste) |
| `p` | texte non vide | période lisible, par ex. « De 539 à 252 millions d'années » (affichée, jamais calculée) |
| `x` | texte non vide | accroche d'une phrase (vue liste) |
| `b` | couleur `#rrggbb` | fond de la section (vue liste) |
| `c` | couleur `#rrggbb` | texte de la section ; doit contraster avec `b` |
| `s` | texte | contenu SVG de l'illustration (sans la balise `<svg>`), repère `viewBox="0 -6 320 168"`, couleur `currentColor` |
| `e` | tableau d'événements, au moins 1 | § 4 |

Aucune autre clé.

## 4. Événements

Un événement est un **tableau** de 4 à 6 éléments (forme compacte, une ligne par événement) :

```json
["≈ 3,2 M d'années", "H", "Lucy", "Cette australopithèque d'Éthiopie marche debout, avec un cerveau d'environ un tiers du nôtre.", 1]
```

| Position | Nom | Type | Règle |
|---|---|---|---|
| 0 | date | texte | une des formes du § 4.1 |
| 1 | catégorie | `U` `V` `H` `T` `S` `C` | § 4.2 |
| 2 | titre | texte non vide | **unique** dans tout le fichier (clé de `wikipedia` et du cache d'images) ; devrait tenir en 40 caractères |
| 3 | texte | texte non vide | une ou deux phrases, en français ; devrait tenir en 180 caractères (hauteur de la fiche) |
| 4 | majeur | `1` ou `0` (ou `true` / `false`), facultatif | `1` : nœud plus gros, en or, avec halo ; à réserver aux grands jalons (environ 1 sur 8). Écrire `0` quand des thèmes suivent |
| 5 | thèmes | texte de codes, facultatif | § 4.3, par ex. `"E"` ou `"EM"` |

- L'événement **doit** être rangé dans l'époque qui le contient : elle donne sa couleur et son époque à l'écran.
- Dans une époque, et d'une époque à la suivante, les événements **devraient** être dans l'ordre chronologique (du plus ancien au plus récent). La vue 3D retrie d'elle-même ; la vue liste les affiche dans l'ordre du fichier.
- **Typographie** : écrire les espaces ordinaires ; le site pose lui-même les espaces insécables (avant `: ; ? ! » %`, après `«`, entre les milliers : `13 000`). Apostrophe droite `'` acceptée.

### 4.1 Dates

La date est le texte affiché. Le site en déduit la position par `anneesAvant()` (`js/donnees.js`), en **années avant 2026**. Seules ces formes sont reconnues. Dans le tableau, `N` est un nombre : chiffres groupés par espaces (`13 000`), décimale avec une virgule (`4,54`). Dans les intervalles, **seul le premier nombre compte** pour la position : écrire la borne la plus ancienne en premier.

| Forme | Exemples | Position |
|---|---|---|
| `N Md d'années` | `13,8 Md d'années`, `≈ 4,4 Md d'années`, `≈ 4,1 à 3,8 Md d'années` | N × 10⁹ ans avant |
| `N M d'années` | `≈ 66 M d'années`, `≈ 7 à 6 M d'années` | N × 10⁶ ans avant |
| `N ans` | `≈ 36 000 ans`, `≈ 70 000 à 60 000 ans` | N ans avant |
| `N av. J.-C.` | `≈ 2560 av. J.-C.`, `Dès 518 av. J.-C.`, `3300 à 3100 av. J.-C.` | 2026 + N |
| `N` (année de notre ère) | `1969`, `1914 à 1918`, `1905 et 1915`, `Dès 785`, `Depuis 1998` | 2026 − N |
| `N à aujourd'hui` | `1882 à aujourd'hui` | **aujourd'hui** (0) : l'événement est placé au présent |
| `+ N minutes`, `+ N ans` | `+ 3 minutes`, `+ 380 000 ans` | temps **après** le Big Bang : 13,8 × 10⁹ − N |
| cas fixes | `Première fraction de seconde` (Big Bang), `Ier siècle av. – Ier siècle apr.` (50 av. J.-C.), `Xe au XIIe siècle` (950) | — |

- Préfixes permis : `≈ ` (environ), `Dès `, `Depuis ` (années de notre ère uniquement), `+ ` (après le Big Bang).
- La position **doit** tomber entre 0 et 13,8 × 10⁹ ans, et une année de notre ère ne doit pas dépasser 2026.
- Une nouvelle forme (« IIIe siècle », « vers 1200 »…) n'est valable qu'après l'avoir ajoutée à `anneesAvant()` **et** au script de validation.
- Deux événements à la même date restent distincts : la vue 3D les écarte d'un pas minimal.

### 4.2 Catégories

| Code | Nom (filtres) | Couleur du nœud, à partir de la 6ᵉ époque |
|---|---|---|
| `U` | Univers et Terre | `COULEURS_CATEGORIES` dans `js/vue3d.js` |
| `V` | Vivant | idem |
| `H` | Humanité | idem |
| `T` | Histoire | idem |
| `S` | Science | idem |
| `C` | Construction | idem |

Les noms viennent de `CATEGORIES` (`js/donnees.js`). Une nouvelle catégorie demande de modifier le script (catégories, couleurs, filtres et la classe CSS de la vue liste).

### 4.3 Thèmes

Les thèmes traversent les catégories : un événement a une seule catégorie, mais zéro, un ou plusieurs thèmes. Ils ont leur propre rangée de filtres (« Thèmes », sous la pilule), cumulables entre eux ; combinés aux catégories, un événement s'affiche s'il est dans l'une des catégories cochées **et** porte l'un des thèmes cochés. Ils ne changent ni la couleur ni la place du nœud.

| Code | Nom (filtres) | Ce qu'il regroupe |
|---|---|---|
| `E` | Espèces | apparition d'un groupe du vivant ou d'une espèce fossile (premières araignées, Lucy…) |
| `M` | Médecine | découvertes et progrès médicaux, grandes épidémies |
| `A` | Espace | cosmologie, astronomie, exploration spatiale |

Codes sans doublon, dans n'importe quel ordre. Les noms viennent de `THEMES` (`js/donnees.js`) ; un nouveau thème s'y ajoute (le filtre suit tout seul), ainsi que dans le schéma et le script de validation.

## 5. Table `wikipedia`

```json
"wikipedia": { "Lucy": "Lucy (australopithèque)", "Big Bang": "Big Bang" }
```

- Clé : le titre exact d'un événement (position 2). Valeur : le titre d'un article de Wikipédia **en français**, avec des espaces (pas de `_`), sans URL.
- Chaque événement **devrait** avoir une entrée ; sans entrée, la fiche n'affiche que la fumée, sans image ni extrait. Une clé qui ne correspond à aucun événement **doit** être retirée.
- L'article devrait exister et porter une image principale : c'est elle que la fiche affiche (API `page/summary`, vignette de 500 px), avec l'introduction de l'article au clic.
- Ne pas changer un titre d'événement sans changer sa clé ici. Le cache IndexedDB est indexé par titre d'événement : une image déjà vue reste en cache sous l'ancien titre.

## 6. Ajouter un événement : procédure

1. Choisir l'époque qui contient la date, insérer la ligne à sa place chronologique.
2. Écrire la date dans une forme du § 4.1, choisir la catégorie, un titre unique, un texte d'une ou deux phrases rédigé soi-même.
3. Ajouter `"Titre": "Article"` dans `wikipedia`, après avoir vérifié l'article sur fr.wikipedia.org.
4. `node scripts/valider.mjs` : aucune erreur.
5. Servir le dossier et regarder l'événement dans les deux vues.

## 7. Évolutions prévues (non lues par le site)

À spécifier en version 2, sans toucher au rendu :

- **Crédits d'image** : une table `images` (titre → `{fichier, auteur, licence, source}`), images hébergées dans `assets/`, licences libres uniquement (domaine public, CC0, CC BY, CC BY-SA), toujours mises en cache dans IndexedDB.
- **Incertitude** : un 7ᵉ élément facultatif (objet `{debat: true}`…) plutôt qu'un changement de forme des événements.

Une évolution ne doit pas rendre invalide un fichier version 1 : nouvelles clés et nouveaux éléments facultatifs seulement.
