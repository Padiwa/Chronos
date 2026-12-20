# Format du fichier `evenements.json`

Version 2 : décrit le format lu par le site aujourd'hui (la version 2 ajoute les thèmes et la table `images` ; un fichier version 1 reste valide). Aucun changement d'apparence n'en dépend : un fichier conforme à cette spécification s'affiche comme l'actuel.

- Schéma pour l'éditeur : [`evenements.schema.json`](../evenements.schema.json) (VS Code le lit grâce à la clé `$schema`).
- Validation complète : `node scripts/valider.mjs` (code de sortie 1 en cas d'erreur).

Le mot **doit** marque une règle obligatoire (le script signale une erreur pour celles qu'il sait vérifier) ; **devrait** marque une recommandation (avertissement).

## 1. Chargement

- Le site lit `evenements.json` à la racine, par `fetch`, au démarrage (`js/main.js`). Le fichier doit donc être servi en HTTP (GitHub Pages, `python -m http.server`) ; depuis `file://`, la vue liste s'ouvre avec un message.
- Encodage UTF-8, JSON strict (pas de commentaires, pas de virgule finale).
- Mise en forme conseillée : une époque par bloc, **un événement par ligne**, pour des différences git lisibles.
- Les images sont des fichiers du site (`assets/illustrations/`), décrits par la table `images` (§ 6) avec leurs crédits ; les extraits de texte viennent de Wikipédia d'après la table `wikipedia` (§ 5). À la première sélection d'un événement, image et extraits sont rangés dans IndexedDB (base `frise`, magasin `illus`), puis réaffichés sans réseau.

## 2. Racine

```json
{
  "$schema": "./evenements.schema.json",
  "epoques": [ … ],
  "periodes": [ … ],
  "wikipedia": { … }
}
```

| Clé | Type | Obligatoire | Rôle |
|---|---|---|---|
| `$schema` | texte | non | chemin du schéma, pour l'éditeur ; ignoré par le site |
| `epoques` | tableau de 10 époques | oui | tout le contenu de la frise (§ 3) |
| `periodes` | tableau de périodes | non | ce qui dure, en bandes sous le fil (§ 4.4) |
| `wikipedia` | objet titre → article | oui | article de Wikipédia en français de chaque événement et de chaque période (§ 5) |
| `images` | objet titre → image | non | image libre de chaque événement et ses crédits (§ 6) ; sans elle, aucune image |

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
| 5 | thèmes | texte de codes, facultatif | § 4.3, par ex. `"M"` ou `"MI"` |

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

Les thèmes traversent les catégories : un événement a une seule catégorie, mais zéro, un ou plusieurs thèmes. Leurs boutons suivent ceux des catégories dans la même barre de filtres (après un filet) ; tout s'additionne : un événement s'affiche s'il est dans l'une des catégories cochées **ou** porte l'un des thèmes cochés ; rien de coché (ou « Tout ») = tout s'affiche. Les groupes du vivant n'ont pas de thème : ils sont dans la catégorie `V` (ou `H` pour la lignée humaine). Ils ne changent ni la couleur ni la place du nœud.

| Code | Nom (filtres) | Ce qu'il regroupe |
|---|---|---|
| `M` | Médecine | découvertes et progrès médicaux, grandes épidémies |
| `A` | Espace | cosmologie, astronomie, découvertes de planètes, conquête spatiale |
| `R` | Aéronautique | ballons, dirigeables, avions, hélicoptères (un lanceur ou un engin volant sur Mars peut porter `A` et `R`) |
| `O` | Automobile | inventions, création des marques (illustrée par leur premier modèle, jamais par un logo) et modèles marquants |
| `I` | Informatique | calcul automatique, ordinateurs, langages, réseaux, intelligence artificielle |
| `F` | Mode | vêtements, matières et inventions du textile, créateurs, silhouettes d'une époque |
| `N` | Musique | instruments, notation, genres, compositeurs, enregistrement et diffusion du son |
| `P` | Art | peinture, sculpture, gravure, photographie d'art, mouvements et œuvres (l'architecture seule reste dans la catégorie `C`) |
| `E` | Religions et pensée | sépultures et rites, religions, textes fondateurs, philosophes, édifices religieux |
| `L` | Alimentation | cuisson, domestications, fermentation, épices, conservation, révolution verte |

Codes sans doublon, dans n'importe quel ordre. Un code de thème ne reprend jamais un code de catégorie (une seule barre de filtres). Les noms viennent de `THEMES` (`js/donnees.js`, traduits dans `js/langue.js`) ; un nouveau thème s'y ajoute (le filtre suit tout seul), ainsi que dans le schéma et le script de validation.

### 4.4 Périodes

Ce qui dure (empires, glaciations, règnes, conflits, existence d'une espèce) s'affiche en **bandes** parallèles au fil, sous lui, et dans la vue liste à sa date de début.

```json
"periodes": [
  ["27 av. J.-C.", "476", "T", "Empire romain", "D'Auguste à la chute de Rome, un empire réunit tout le pourtour de la Méditerranée.", "E"]
]
```

| Position | Contenu | Règle |
|---|---|---|
| 0 | début | une date du § 4.1 **sans intervalle** (« ≈ 2,4 Md d'années », « ≈ 3150 av. J.-C. », « 1643 ») |
| 1 | fin | idem, plus récente que le début, ou `aujourd'hui` pour ce qui dure encore |
| 2 | catégorie | un code du § 4.2 : couleur de la bande, filtres |
| 3 | titre | unique parmi les périodes, 32 caractères conseillés ; il peut reprendre le titre de l'événement qui en marque le début (l'événement « Empire romain » et la bande « Empire romain » partagent alors leur article) |
| 4 | texte | une phrase : ce que c'est, pourquoi ça compte (180 caractères au plus) |
| 5 | thèmes | facultatif, codes du § 4.3 |

- Trier par date de début, la plus ancienne d'abord. Les bornes s'affichent ensemble quand l'unité est la même (« ≈ 3150 à 30 av. J.-C. »), suivies de la durée.
- Une période passe les filtres comme un événement (catégorie cochée ou thème coché).
- Vue 3D : les bandes se rangent en lignes à chaque image, la plus ancienne en haut ; au survol, une bulle donne dates, durée et texte ; un clic cadre la période et épingle la bulle, avec le lien vers l'article.
- Les périodes n'ont pas d'image ; leur article va dans la table `wikipedia` (§ 5) et leur traduction dans `periodes` des fichiers de langue (§ 7).

## 5. Table `wikipedia`

```json
"wikipedia": { "Lucy": "Lucy (australopithèque)", "Big Bang": "Big Bang" }
```

- Clé : le titre exact d'un événement (position 2) ou d'une période (position 3). Valeur : le titre d'un article de Wikipédia **en français**, avec des espaces (pas de `_`), sans URL.
- Chaque événement **devrait** avoir une entrée ; sans entrée, la fiche n'affiche que la fumée, sans image ni extrait. Une clé qui ne correspond à aucun événement **doit** être retirée.
- L'article fournit le résumé et l'introduction affichés dans la fiche (API `page/summary` et `extracts`, sous CC BY-SA, avec un lien vers l'article), et son image principale sert de point de départ à `scripts/images.py` (§ 6).
- Ne pas changer un titre d'événement sans changer sa clé ici et dans `images`. Le cache IndexedDB est indexé par article.

## 6. Table `images`

```json
"images": {
  "Lucy": {"fichier": "assets/illustrations/lucy.webp", "auteur": "120", "licence": "CC BY 2.5", "source": "https://commons.wikimedia.org/wiki/File:Reconstruction_of_the_fossil_skeleton_of_%22Lucy%22_the_Australopithecus_afarensis.jpg", "url_licence": "https://creativecommons.org/licenses/by/2.5"}
}
```

Une ligne par événement illustré. **Générée par `python3 scripts/images.py`** : ne pas l'écrire à la main.

| Clé | Rôle |
|---|---|
| `fichier` | chemin de l'image dans le site : WebP, 800 px de large au plus, dans `assets/illustrations/` ; le fichier **doit** exister |
| `auteur` | auteur tel que l'indique la page du fichier (texte brut, 160 caractères au plus) |
| `licence` | `Domaine public`, `CC0`, `CC BY x.y`, `CC BY-SA x.y`, `Licence Art Libre` ou `Attribution` ; **aucune autre** (pas de NC, ND, usage loyal, statut inconnu) |
| `source` | page du fichier sur Wikimedia Commons (licence complète, historique) |
| `url_licence` | texte de la licence, facultatif (absent pour le domaine public) |

- La fiche affiche « Image : auteur, licence », lien vers `source`. `CREDITS.md`, généré avec la table, liste toutes les images ; la vue liste y renvoie depuis son pied de page.
- Le script lit la licence image par image (`imageinfo`, `extmetadata` : `LicenseShortName`, `Artist`, `NonFree`), jamais d'après le site d'origine, et liste ce qu'il refuse. `--verifier` fait le tri sans rien écrire.
- Pour changer une image : changer l'article dans `wikipedia` (ou, sur Commons, l'image principale de l'article), supprimer l'ancien fichier, relancer le script.

## 7. Traductions : `i18n/<langue>.json`

La frise s'affiche en français, en anglais (`en`) et en espagnol (`es`). `evenements.json` reste la source, en français ; chaque autre langue a un fichier `i18n/<langue>.json`, lu au démarrage avec lui (un fichier absent ou illisible : la frise reste en français). La langue vient de l'adresse (`?lang=en`), sinon du choix mémorisé (`localStorage`, `frise-langue`), sinon du navigateur, sinon l'anglais ; le sélecteur de la barre recharge la page dans la langue choisie.

```json
{
 "epoques": [{"n": "The cosmos", "p": "From 13.8 to 4.54 billion years ago", "x": "…"}, …],
 "evenements": {"Grande Muraille": ["Great Wall of China", "…"], …},
 "periodes": {"Empire romain": ["Roman Empire", "…"], …},
 "wikipedia": {"Grande Muraille de Chine": "Great Wall of China", …}
}
```

- `epoques` : les 10 époques dans l'ordre, `n`, `p`, `x` traduits ; `nc` facultatif, nom court pour la barre des époques.
- `evenements` : titre français (exact) → `[titre, texte]` traduits. Tous les événements doivent y être ; les titres traduits sont uniques.
- `periodes` : de même pour chaque période (§ 4.4). Leurs bornes se traduisent seules (`datesPeriode`).
- `wikipedia` : article français → article de la même langue, produit par `python3 scripts/langues.py` (liens entre langues de Wikipédia). Sans article, la fiche montre l'image sans extrait.
- Les **dates ne se traduisent pas à la main** : `traduireDate` (`js/langue.js`) convertit chaque forme du § 4.1 (« ≈ 66 M d'années » → « ≈ 66 million years ago », « hace ≈ 66 millones de años »). Une nouvelle forme de date doit y être ajoutée aussi. Les années restent calculées sur la date française (`dateOrigine`).
- Les images sont communes à toutes les langues ; le cache IndexedDB range les extraits sous une clé préfixée de la langue (`en:Fungi`).
- Textes de l'interface : `TEXTES` dans `js/langue.js` ; textes fixes de `index.html` marqués `data-tr` (contenu), `data-tr-aria`, `data-tr-ph`, `data-tr-title`.

## 8. Ajouter un événement : procédure

1. Choisir l'époque qui contient la date, insérer la ligne à sa place chronologique.
2. Écrire la date dans une forme du § 4.1, choisir la catégorie, un titre unique, un texte d'une ou deux phrases rédigé soi-même.
3. Ajouter `"Titre": "Article"` dans `wikipedia`, après avoir vérifié l'article sur fr.wikipedia.org.
4. `python3 scripts/images.py` : télécharge son image si elle est libre et met à jour `images` et `CREDITS.md`.
5. Ajouter sa traduction dans `i18n/en.json` et `i18n/es.json` (`evenements`), puis `python3 scripts/langues.py` pour les articles.
6. `node scripts/valider.mjs` : aucune erreur (il vérifie aussi les traductions).
7. Servir le dossier et regarder l'événement dans les deux vues.

## 9. Évolutions prévues (non lues par le site)

- **Incertitude** : un 7ᵉ élément facultatif (objet `{debat: true}`…) plutôt qu'un changement de forme des événements.

Une évolution ne doit pas rendre invalide un fichier des versions précédentes : nouvelles clés et nouveaux éléments facultatifs seulement.
