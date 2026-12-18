# Frise « Du Big Bang à nous »

Frise chronologique en français, du Big Bang à 2026 : 346 événements et espèces fossiles. Une page HTML autonome, sans étape de build.

## Fichiers

- `index.html` : toute la page (CSS, données, vue liste, vue 3D).
- `three.min.js` : three.js **r128**, chargé localement (`<script src="three.min.js">`). Ne pas passer à une version modulaire sans adapter le code (il utilise le global `THREE`, `outputEncoding`, `sRGBEncoding`, `convertSRGBToLinear`).
- `test_captures.py` : captures Playwright en formats ordinateur et téléphone.

Ouvrir `index.html` directement dans un navigateur suffit. Les polices viennent de Google Fonts, avec repli système hors ligne : Familjen Grotesk pour la vue liste, Instrument Sans (titres) et Figtree (texte) pour l'interface 3D.

## Interface 3D (refonte Hallmark, thème Ribbon de nuit)

- Le tampon Hallmark ouvre le premier `<style>` : thème, critique, dérogations. Le garder à jour.
- Toute couleur, police et marge passe par un jeton de `:root` (`--color-*`, `--font-*`, `--space-*`, `--radius-*`, `--metal-*`, `--shadow-*`). Les jetons `--n`, `--w`, `--a` et `--l-*` servent à la vue liste, qui n'a pas été refaite. Les couleurs de données (catégories, époques, fils) restent dans le script (`KK`, `KC`, `LC`).
- Nuit bleu-noir, encre crème, un seul accent ambre (`--color-accent`) : filtre actif, repère de la barre, date de la fiche, anneau de focus.
- En haut : une pilule flottante floutée (filtres + recherche), puis `#sc` (échelle) et `#tg` (Liste), pièces « usinées ». En bas : le dock `#dk` (barre des époques `#rl`, puis `#ct` : ‹ ›, étendue visible `#sw`, − Tout voir +). Hauteur du dock : `--dock` ; les seuils du script (`Ht-120`, `Ht-130`) en dépendent.
- **Téléphone** : au doigt, un glisser le long du fil fait défiler le temps (la sélection ne change qu'au relâcher, par aimantation) ; un coup sec (< 300 ms) passe à la pièce voisine du même fil ; un glisser en travers change de fil (`G`, `axes`, dans les gestes). Le sélecteur de fils `#lp` (dans le dock, téléphone seulement) liste les fils présents à la date courante dans leur ordre à l'écran. La fiche est un tiroir : tirer vers le haut la déplie (`.x`), vers le bas la replie, un balayage latéral passe à la voisine. La hauteur du dock est mesurée (`DKH`, `--dock`) et sert de seuil aux étiquettes et à la fiche.
- **Fiche sur fumée et images** : la fiche `#cd` n'a plus de fond CSS ; elle repose sur un canevas `.sm` (débord `--smoke-pad`) où `evf` dessine une fumée (rectangle arrondi aux bords rongés par un bruit `fbm` qui monte) et l'image de la pièce, nette, un peu transparente, aux bords effilochés. États `EV.st` : `in` (la fumée se forme), `on`, `out` (elle s'évapore en montant quand la fiche s'efface ; classe `.ev` le temps de l'effet), `off`. À l'apparition, la fiche jaillit de la pièce (`EV.pop`, animation `scale` depuis la pièce) ; elle reste transparente aux clics sauf ses liens. Le texte vit dans `.cx`, réécrit par `card`. Images : `W_` (titre de l'événement → article de Wikipédia en français, 343 pièces, chaque article vérifié existant et illustré ; un nouvel événement doit y être ajouté), `illus` va chercher l'image et l'extrait de l'article (API REST `page/summary`, vignette 500 px) et les range dans IndexedDB (base `frise`, magasin `illus`) ; ensuite ils s'affichent sans réseau. Sans image : fumée seule. Au clic, la fiche ajoute l'introduction de l'article (`v.x2`, API `action=query&prop=extracts&exintro`, coupée vers 1 500 caractères, en paragraphes dans `.wt`, qui défile) et un lien vers l'article ; sur téléphone, seul le résumé court (`v.x`). Au survol, la bulle `#tt` devient un aperçu (`.im` : image, date, titre, texte de l'événement) rangé à gauche du pointeur, donc de la pièce ; l'image n'est demandée qu'après 250 ms de survol, et aucun aperçu ne s'ouvre quand le pointeur est sur la fiche (`CR`). Crédit « Image : Wikipédia » vers la page du fichier. Ordinateur : fiche centrée, image de 540 px à gauche et texte à côté (`.im`, fiche jusqu'à 1200 px ; la largeur de l'image suit le `padding-left` ; fumée opaque sous le texte ; le titre d'accueil `#ti` s'efface tant qu'une fiche est ouverte) ; téléphone : bande en haut du tiroir déplié (repère `.ph`). L'API limite le débit (erreurs 429) : ne pas précharger en masse.
- Vérifier avec `node ~/.claude/skills/hallmark/scripts/sloplint.mjs index.html --genre atmospheric --scope app` : 0 FAIL attendu.

## Organisation de `index.html`

1. **En-tête + vue liste** (`#list`) : héros avec spirale SVG à l'échelle, bandeau « en une année », sections d'époque générées en JS.
2. **Vue 3D** (`#v3`, affichée par défaut via `body.d3`) : canvas WebGL + surcouches HTML (étiquettes d'époque `#eras`, fils `#lanes`, pastilles de piles `#bd`, fiche `#cd` et son trait `#cl`, époque en cours `#ep`, barre des époques `#rl`, bouton d'échelle `#sc`, commandes `#ct`). Le bouton `#tg` bascule entre les deux vues.
3. **Script unique** en fin de page, dans un bloc `{ }` :
   - `K` : catégories (`U` Univers et Terre, `V` Vivant, `H` Humanité, `T` Histoire, `S` Science, `C` Construction).
   - `E` : les 10 époques `{n, p, x, b, c, s, e}` (nom, période, accroche, fond, texte, SVG d'illustration, événements). Chaque événement : `[date affichée, catégorie, titre, texte, majeur?]`.
   - Filtres et recherche (communs aux deux vues, via `on3`).
   - `// ---------- Vue 3D ----------` : tout le moteur 3D dans `start()`.

## Vue 3D : principes

- **Dates** : `yr()` convertit la date affichée en années avant 2026 (`Md d'années`, `M d'années`, `ans`, `av. J.-C.`, `+ 3 minutes` après le Big Bang…). Toute nouvelle forme de date doit y être gérée.
- **Échelle du temps** : `WF` / `WI` (déformation de Box-Cox autour de `Y0 = 500` ans). `MODES` : atténuée (p = 0,25, défaut), logarithmique (p = 0), réelle (p = 1). Près d'aujourd'hui, 1 an = 1 unité. `o.yr` = années réelles, `o.ya` = coordonnée déformée. Choix mémorisé dans `localStorage` (`frise-echelle`).
- **Trois fils** : à partir de l'époque `FK = 5` (agriculture), Histoire / Sciences / Constructions sont décalés de `LY` sur l'axe Y.
- **Fil « Espèces »** : avant l'agriculture, les pièces dont le titre figure dans `SP` (organismes nommés, espèces humaines comprises ; `o.sp`) passent sur `l = -1`, sous le fil principal. Le fil va de `SPA` à `SPB` (première et dernière espèce, en coordonnée déformée) avec un raccord à chaque bout (`wires[6-8]`). Les événements du vivant (extinctions, « Premiers… », faunes) restent sur le fil principal. Un nouveau titre d'espèce doit être ajouté à `SP`. `has()` dit si un fil existe à une date (touches ↑ ↓).
- **Piles** : stables. `build()` donne à chaque pièce un seuil `o.rv` (= `GAP` / distance à la plus proche pièce plus prioritaire du même fil, majeurs d'abord) ; `cluster(s)` rend visibles les pièces telles que `s >= o.rv` (plus la pièce sélectionnée, toujours visible) et rattache les autres à la plus proche visible du même fil (`o.rep`, `o.cnt`). Zoomer ne fait qu'ajouter des pièces, dézoomer les retire dans l'ordre inverse.
- **Navigation** : la sélection ne change qu'au clic / toucher / clavier ; le survol à la souris éclaire la pièce (`o.hv`) et affiche une bulle (`tip`, `#tt`). ← → ‹ › et la molette (un cran) avancent dans le **même fil** (`along`, `same()`) ; ↑ ↓ ou un clic sur le nom d'un fil changent de fil (`lane`, `goLane`) ; Maj + ← → suivent l'ordre chronologique tous fils confondus via le « rail » (`step`, `build`, `prof`, `applyRail`), aussi utilisé par la barre `#rl`. Glisser = déplacement libre avec élan puis aimantation sur la pièce la plus proche (de préférence du même fil) ; pavé tactile = défilement continu ; Ctrl + molette / pincement = zoom ancré sous le curseur ; boutons et touches + − zooment autour de la pièce sélectionnée. Second clic = gros plan (`tcl`), où glisser ~100 px passe à la voisine du même fil. Caméra : cadrage fixe au milieu des fils présents à la date courante (`cy`), la pièce sélectionnée vient s'y placer.
- **Vols** : les déplacements programmés (`fly`, `eraGo`, changement de fil, recherche) suivent le chemin « optimal » de van Wijk & Nuij (`flyTo`, état `FZ`) : dézoom puis rezoom pour les grands sauts, durée selon la longueur du chemin. Toute action de l'utilisateur l'interrompt (`hush`). Le vol est minuté sur l'horloge réelle (`FZ.t0`), pas en images. Un clic sur une autre pièce (même en vue d'ensemble) = `fly(h, true)` : vol jusqu'à elle, sans dézoomer si l'on est déjà assez près ; un clic sur la pièce choisie qui couvre une pile ouvre la pile (`open`). `VW` = largeur visible en unités 3D.
- **Époques** : clic sur un nom d'époque ou Page préc. / suiv. (`eraGo`) = vol vers l'époque entière.
- **Vue d'ensemble + détail** : sur la barre `#rl`, un cadre (`#rl u`) montre la portion de temps visible (via `locate`) ; le repère blanc suit la pièce choisie, sinon le centre de la vue.
- **Zoom sémantique** : titres des pièces visibles proches du centre sous les pièces (`#tl`, 9 au plus), seulement s'il y a la place (évitent pièces, fiche `CR`, autres étiquettes).
- **Bornes du zoom** : `sMin` (vue complète, calculé dans `size()`), `ZO` (recul supplémentaire au-delà), `SMAX` (unités par an au zoom maximal).
- **Téléphone en portrait** (`vr`) : le fil devient vertical (caméra tournée de 90°).
- **Repères visuels** : `KK` (couleur par catégorie), `KI` (pictogramme SVG par catégorie, dessiné sur la face), `LC` (couleurs des fils Histoire / Sciences / Constructions). Tranche couleur de l'époque avant `FK`, couleur de la catégorie ensuite (garde les bandes d'époques en vue d'ensemble). Événements majeurs : pièce 1,22 fois plus grande (`o.mj`) et anneau gravé. Noms des fils épinglés au bord gauche (`pin`) ; noms d'époque évitent les pièces (`coins`). Fiche au centre de l'écran, devant la pièce choisie, sans trait de liaison ; sur téléphone, tiroir replié (« Lire la suite »). La fiche (`#cd.on`) ne s'affiche que quand la pièce choisie est posée à l'écran (pas pendant un vol, un glisser, l'élan ou un zoom) depuis 140 ms ; son contenu (`card`) n'est réécrit qu'à ce moment-là, et le nombre de pièces empilées tient dans l'en-tête (« + N ici ») pour garder une hauteur constante. Le survol de la pièce choisie n'ouvre pas de bulle.
- **Décor** : sphère de ciel (`sky`, shader : dégradé + nébuleuse en bruit) dont la palette `PAL` (une par époque) se fond vers l'époque en cours ; étoiles `stars` (Points) en parallaxe selon le déplacement (`uSh`) ; brouillard `S.fog` réglé sur `cdR`. Titre d'époque façon cinéma (`#et`, animation CSS) en entrant dans une époque. Halos additifs (`glow`) : pièce sélectionnée (`halo`) et événements majeurs (`MH`). Majeurs en or (`GOLD`) sur les trois fils. Faces : éclat radial et gravure (ombre claire sous les motifs).
- **Verre** : faces translucides (fond teinté de l'époque, motifs clairs ombrés ; plus dense et plus sombre pour la pièce sélectionnée via `face(…, hi)`), tranche sans fond. Faces dessinées de la plus lointaine à la plus proche : chaque image, `FO` trie les pièces par profondeur et recopie matrices (`FMx`) et cases d'atlas (`CELL`, copie intacte de `cell`) dans l'ordre. `renderOrder` : halos 0, faces 1, pièce héros 3, étoile 4.
- **Étoile** (`STAR`) : sprite discret qui se promène dans la pièce sélectionnée, rebondit sur le bord avec un léger angle aléatoire et laisse une courte traînée ; immobile si « réduire les animations ».
- **Rendu** : pièces en `InstancedMesh` (tranche métal + face texturée par un atlas canvas), une pièce « héros » pour la face nette de la pièce sélectionnée. La résolution baisse toute seule si l'appareil est lent. Si le contexte WebGL est perdu ou absent, retour automatique à la vue liste.
- `dbg()` (global) renvoie l'état courant pour les tests.

## Vérifier un changement

```
python test_captures.py
```

puis regarder `captures/`. Aucune erreur JS ne doit s'afficher.
