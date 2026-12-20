# Chronos

**Du Big Bang à nous** : une frise chronologique interactive en 3D, de la naissance de l'Univers à 2026.

641 événements et espèces fossiles sont posés sur un seul fil lumineux, dans l'ordre et à l'échelle du temps. On y voyage au zoom, à la molette ou au doigt, et chaque événement s'ouvre sur une fiche illustrée.

**[Ouvrir Chronos](https://padiwa.github.io/Chronos/)**

![Vue d'ensemble : le fil du temps, du cosmos à nos jours](docs/captures/vue-ensemble.webp)

## Ce qu'on y trouve

- **13,8 milliards d'années sur un fil.** Une échelle atténuée garde lisibles à la fois le passé lointain et les derniers siècles. Le bouton « Échelle » passe en temps réel ou logarithmique.
- **Dix époques**, du cosmos à notre époque. Chacune a son propre fond animé, fait de traits abstraits : lignes de niveau en fusion, houle, cellules, orbites, réseau…
- **Des fiches illustrées.** Chaque événement a une image sous licence libre, avec son auteur et sa licence, et un extrait de l'article Wikipédia correspondant.
- **Des filtres cumulables** dans une seule barre :
  - 6 catégories : Univers et Terre, Vivant, Humanité, Histoire, Science, Constructions ;
  - 10 thèmes : Médecine, Espace, Aéronautique, Automobile, Informatique, Mode, Musique, Art, Religions et pensée, Alimentation.

  Un clic cadre la vue sur toutes les pièces retenues.
- **43 périodes en bandes sous le fil** : empires, glaciations, règnes, Renaissance, guerre froide… Au survol, leurs dates et leur durée ; un clic cadre la période.
- **Une recherche** (« dinosaure », « Newton », « 1889 »…) qui vole jusqu'au premier résultat.
- **Une vue liste** accessible et sans 3D, avec une spirale à l'échelle et « l'histoire de l'Univers en une année ».
- **En trois langues** : français, anglais et espagnol, au choix dans la barre (ou par l'adresse, `?lang=en`). Les extraits viennent du Wikipédia de la langue.
- **Hors ligne** : les images et les textes déjà consultés sont gardés dans le navigateur (IndexedDB).

| Une fiche | Un fond d'époque |
|---|---|
| ![Fiche d'Ourasphaira : image libre, crédit et extrait de Wikipédia](docs/captures/fiche.webp) | ![Révolution scientifique : orbites autour du fil](docs/captures/revolution-scientifique.webp) |

| Sur téléphone | La vue liste |
|---|---|
| ![Sur téléphone : le fil et la fiche en tiroir](docs/captures/telephone.webp) | ![Vue liste : spirale du temps à l'échelle](docs/captures/vue-liste.webp) |

## Naviguer

| Action | Souris et clavier | Au doigt |
|---|---|---|
| Avancer dans le temps | glisser, molette | glisser le long du fil |
| Pièce voisine | ← → ou ‹ › | coup sec, ou balayer la fiche |
| Ordre chronologique | Maj + ← → | |
| Époque suivante ou précédente | Page suiv. / Page préc. | barre des époques |
| Zoomer | Ctrl + molette, + − | pincer |
| Gros plan | second clic sur la pièce | second toucher |
| Fermer la fiche | Échap ou ✕ | ✕, ou toucher le vide |

## Lancer en local

Aucune installation ni étape de build : c'est une page HTML et des modules JavaScript. Le navigateur refuse de lire les données depuis `file://`, il faut donc servir le dossier :

```sh
python3 -m http.server
```

puis ouvrir http://localhost:8000.

## Organisation

| Fichier | Rôle |
|---|---|
| `index.html` | la page, son HTML et son CSS |
| `js/` | le script, en modules ES (`main.js` en est le point d'entrée) |
| `evenements.json` | les données : époques, événements, articles Wikipédia, images |
| `evenements.schema.json` | le schéma JSON des données |
| `docs/format-evenements.md` | la spécification du format des données |
| `assets/illustrations/` | les images, en WebP, 800 px |
| `three.min.js` | three.js r128, chargé localement |

Le détail du code (rôle de chaque module, principes de la vue 3D) est dans [`CLAUDE.md`](CLAUDE.md).

## Ajouter un événement

1. Ajouter une ligne dans `evenements.json`, à sa place dans son époque, sous la forme `[date, catégorie, titre, texte, majeur, thèmes]`. Le format et les formes de date reconnues sont décrits dans [`docs/format-evenements.md`](docs/format-evenements.md).
2. Associer le titre à son article Wikipédia dans la table `wikipedia`.
3. Télécharger son image libre et mettre à jour les crédits :
   ```sh
   python3 scripts/images.py
   ```
4. Vérifier les données :
   ```sh
   node scripts/valider.mjs
   ```

## Vérifier un changement

```sh
node scripts/valider.mjs                   # données (code 1 en cas d'erreur)
npx -p typescript@5 tsc -p jsconfig.json   # types (JSDoc + @ts-check)
python3 test_captures.py                   # captures ordinateur et téléphone (Playwright)
```

## Crédits

- **Images** : Wikimedia Commons, sous licence libre (domaine public, CC0, CC BY, CC BY-SA, Licence Art Libre). L'auteur et la licence de chaque image sont dans [`CREDITS.md`](CREDITS.md) et sur chaque fiche.
- **Textes des fiches** : extraits de Wikipédia (en français, en anglais ou en espagnol, selon la langue choisie), sous licence CC BY-SA, chargés depuis son API.
- **Rendu 3D** : [three.js](https://threejs.org) (licence MIT).
- **Polices** : Instrument Sans, Figtree et Familjen Grotesk, servies par Google Fonts.

## Licence

La licence du code n'est pas encore choisie. Les images et les textes repris gardent leurs propres licences, indiquées ci-dessus.
