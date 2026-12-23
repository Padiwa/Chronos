// @ts-check
// Langues de la frise : français (langue des données), anglais, espagnol.
// Choix : paramètre d'adresse ?lang=, puis choix mémorisé (localStorage « frise-langue »), puis langue du navigateur, sinon l'anglais.
// Les textes de l'interface sont dans TEXTES ; les époques, événements et articles traduits dans i18n/<langue>.json.

/** @typedef {'fr'|'en'|'es'} Langue */
/** Langues proposées, dans l'ordre du sélecteur. */
export const LANGUES=/** @type {const} */({fr:'Français',en:'English',es:'Español'});

/** @param {any} l @returns {l is Langue} */
const connue=l=>typeof l==='string'&&l in LANGUES;
/** @type {Langue} */
export const langue=(()=>{if(typeof location==='undefined')return 'fr';try{const u=new URLSearchParams(location.search).get('lang');if(connue(u)){localStorage.setItem('frise-langue',u);return u}const m=localStorage.getItem('frise-langue');if(connue(m))return m}catch(_){}
for(const l of navigator.languages||[navigator.language]){const c=(l||'').slice(0,2).toLowerCase();if(connue(c))return c}return 'en'})();

/** Change de langue : la page est rechargée dans la nouvelle langue (adresse ?lang=…). @param {string} l */
export const changerLangue=l=>{if(!connue(l)||l===langue)return;try{localStorage.setItem('frise-langue',l)}catch(_){}const u=new URL(location.href);u.searchParams.set('lang',l);location.replace(u)};

// ---- textes de l'interface -------------------------------------------------------------------
// clés « page.* » : textes fixes de index.html (attribut data-tr, data-tr-aria, data-tr-ph, data-tr-title), absents en français (la page est écrite en français)
const fr={
categories:{U:'Univers et Terre',V:'Vivant',H:'Humanité',T:'Histoire',S:'Science',C:'Construction'},
categoriesFiltre:{C:'Constructions'},
themes:{M:'Médecine',A:'Espace',R:'Aéronautique',O:'Automobile',I:'Informatique',F:'Mode',N:'Musique',P:'Art',E:'Religions et pensée',L:'Alimentation'},
duree2:'Durée : ',aucunePeriode:'Aucune période à l\'écran',periodesLoin:'Rapprochez-vous pour voir les périodes',
tout:'Tout',liste:'Liste',vue3d:'Vue 3D',langue:'Langue',
echelle:'Échelle : ',modes:['atténuée','logarithmique','réelle'],
aLEcran:"À l'écran : environ ",
aideTactile:"Glissez le long du fil pour parcourir le temps, d'un coup sec pour passer à la pièce suivante. Pincez pour zoomer. Tirez la fiche vers le haut pour la lire.",
aideSouris:"Glissez ou tournez la molette pour avancer, Ctrl + molette pour zoomer, ← → ou ‹ › passent à la pièce voisine, Maj + ← → suivent l'ordre chronologique, Page préc. / suiv. sautent d'une époque à l'autre.",
agrandir:'Agrandir la fiche',reduire:'Réduire la fiche',fermer:'Fermer la fiche (Échap)',
pileClic:'Cliquez la pièce pour ouvrir la pile',pileToucher:'Touchez la pièce pour ouvrir la pile',ici:n=>`+ ${n} ici`,
lireSuite:'Lire la suite',lireArticle:"Lire l'article sur Wikipédia",image:'Image : ',
spirale:{bigbang:'Big Bang',neuf:"9 Md d'années",terre:'Terre',oxygene:'Oxygène',animaux:'Animaux',nous:'Nous'},
duree:{md:" Md d'années",m:" M d'années",an:'1 an',ans:' ans',decimale:','},
};
/** @type {typeof fr & {page?:Record<string,string>}} */
const en={
categories:{U:'Universe and Earth',V:'Life',H:'Humankind',T:'History',S:'Science',C:'Building'},
categoriesFiltre:{C:'Buildings'},
themes:{M:'Medicine',A:'Space',R:'Aviation',O:'Cars',I:'Computing',F:'Fashion',N:'Music',P:'Art',E:'Religion and thought',L:'Food'},
duree2:'Lasted ',aucunePeriode:'No period on screen',periodesLoin:'Zoom in to see the periods',
tout:'All',liste:'List',vue3d:'3D view',langue:'Language',
echelle:'Scale: ',modes:['softened','logarithmic','linear'],
aLEcran:'On screen: about ',
aideTactile:'Swipe along the thread to travel through time, flick to jump to the next piece. Pinch to zoom. Pull the card up to read it.',
aideSouris:'Drag or turn the wheel to move, Ctrl + wheel to zoom, ← → or ‹ › go to the next piece, Shift + ← → follow chronological order, Page Up / Down jump from one era to the next.',
agrandir:'Expand the card',reduire:'Shrink the card',fermer:'Close the card (Esc)',
pileClic:'Click the piece to open the stack',pileToucher:'Tap the piece to open the stack',ici:n=>`+ ${n} here`,
lireSuite:'Read more',lireArticle:'Read the article on Wikipedia',image:'Image: ',
spirale:{bigbang:'Big Bang',neuf:'9 billion years',terre:'Earth',oxygene:'Oxygen',animaux:'Animals',nous:'Us'},
duree:{md:' billion years',m:' million years',an:'1 year',ans:' years',decimale:'.'},
page:{
'aria.cv':'3D timeline. Left and right arrows change piece, plus and minus zoom.',
ti:'From the Big Bang to us: <span id="nb"></span> events and species, in order. Distances follow time, on a scale softened towards the distant past: the “Scale” button switches to linear or logarithmic time. The filters at the top choose what shows on the thread.',
hz:'Ctrl + wheel to zoom in or out',
'aria.pr':'Periods on screen','aria.pv':'Previous piece','aria.nx':'Next piece','aria.zo':'Zoom out','aria.zi':'Zoom in','title.zo':'Zoom out (− key, or Ctrl + wheel)','title.zi':'Zoom in (+ key, or Ctrl + wheel)',al:'Show all',
nd:'The list of events (<code>evenements.json</code>) could not be loaded. Open the page from a server: in the folder, run <code>python -m http.server</code>, then go to <code>http://localhost:8000</code>.',
hero1:'From the Big Bang to us, 13.8 billion years in one timeline: the birth of the Universe, the appearance of species up to humans, then our great discoveries and monuments.',
hero2:'The spiral is to scale. The history of <i>Homo sapiens</i> takes up only 0.002% of it: too little to be drawn.',
annee:'What if it all fitted into a single year?',
anneeListe:'<li><b>1 January, 0:00</b>Big Bang</li><li><b>2 September</b>Formation of the Earth</li><li><b>Mid-September</b>First traces of life</li><li><b>25 December</b>First dinosaurs</li><li><b>30 December</b>Their extinction</li><li><b>31 Dec., 23:48</b><i>Homo sapiens</i></li><li><b>12 s before midnight</b>Invention of writing</li>',
'aria.filtres':'Filters','ph.q':'Search: dinosaur, Newton, 1889…','aria.q':'Search the timeline',
no:'Nothing matches. Try another word or the “All” filter.',
pied:'<p><b>Reading the dates.</b> Dates before writing are estimates, revised as new fossils and dating methods come along. For a monument, the two years give the start and end of the main construction.</p><p><b>A species does not appear in a day.</b> Dates for living things usually match the oldest known fossil of the group. And evolution is a tree, not a ladder: several human species lived at the same time.</p><p><b>Images.</b> All under a free licence, from Wikimedia Commons: authors and licences in the <a href="CREDITS.md">image credits</a>. Additional texts: Wikipedia, CC BY-SA.</p>',
}};
/** @type {typeof en} */
const es={
categories:{U:'Universo y Tierra',V:'Seres vivos',H:'Humanidad',T:'Historia',S:'Ciencia',C:'Construcción'},
categoriesFiltre:{C:'Construcciones'},
themes:{M:'Medicina',A:'Espacio',R:'Aeronáutica',O:'Automóvil',I:'Informática',F:'Moda',N:'Música',P:'Arte',E:'Religiones y pensamiento',L:'Alimentación'},
duree2:'Duración: ',aucunePeriode:'Ningún periodo en pantalla',periodesLoin:'Acérquese para ver los periodos',
tout:'Todo',liste:'Lista',vue3d:'Vista 3D',langue:'Idioma',
echelle:'Escala: ',modes:['atenuada','logarítmica','real'],
aLEcran:'En pantalla: unos ',
aideTactile:'Desliza a lo largo del hilo para recorrer el tiempo, con un golpe seco pasas a la pieza siguiente. Pellizca para hacer zoom. Tira de la ficha hacia arriba para leerla.',
aideSouris:'Arrastra o gira la rueda para avanzar, Ctrl + rueda para hacer zoom, ← → o ‹ › pasan a la pieza vecina, Mayús + ← → siguen el orden cronológico, Re Pág / Av Pág saltan de una época a otra.',
agrandir:'Ampliar la ficha',reduire:'Reducir la ficha',fermer:'Cerrar la ficha (Esc)',
pileClic:'Haz clic en la pieza para abrir la pila',pileToucher:'Toca la pieza para abrir la pila',ici:n=>`+ ${n} aquí`,
lireSuite:'Leer más',lireArticle:'Leer el artículo en Wikipedia',image:'Imagen: ',
spirale:{bigbang:'Big Bang',neuf:'9 mil millones de años',terre:'Tierra',oxygene:'Oxígeno',animaux:'Animales',nous:'Nosotros'},
duree:{md:' mil millones de años',m:' millones de años',an:'1 año',ans:' años',decimale:','},
page:{
'aria.cv':'Línea del tiempo en 3D. Flechas izquierda y derecha para cambiar de pieza, más y menos para hacer zoom.',
ti:'Del Big Bang a nosotros: <span id="nb"></span> acontecimientos y especies, en orden. Las distancias siguen el tiempo, con una escala atenuada hacia el pasado lejano: el botón «Escala» pasa a tiempo real o logarítmico. Los filtros de arriba eligen lo que se muestra en el hilo.',
hz:'Ctrl + rueda para acercar o alejar',
'aria.pr':'Periodos en pantalla','aria.pv':'Pieza anterior','aria.nx':'Pieza siguiente','aria.zo':'Alejar','aria.zi':'Acercar','title.zo':'Alejar (tecla −, o Ctrl + rueda)','title.zi':'Acercar (tecla +, o Ctrl + rueda)',al:'Ver todo',
nd:'No se pudo cargar la lista de acontecimientos (<code>evenements.json</code>). Abre la página desde un servidor: en la carpeta, ejecuta <code>python -m http.server</code> y ve a <code>http://localhost:8000</code>.',
hero1:'Del Big Bang a nosotros, 13 800 millones de años en una línea del tiempo: el nacimiento del Universo, la aparición de las especies hasta el ser humano, y luego nuestros grandes descubrimientos y monumentos.',
hero2:'La espiral está a escala. La historia de <i>Homo sapiens</i> ocupa solo el 0,002 %: demasiado poco para dibujarla.',
annee:'¿Y si todo cupiera en un solo año?',
anneeListe:'<li><b>1 de enero, 0:00</b>Big Bang</li><li><b>2 de septiembre</b>Formación de la Tierra</li><li><b>Mediados de septiembre</b>Primeros rastros de vida</li><li><b>25 de diciembre</b>Primeros dinosaurios</li><li><b>30 de diciembre</b>Su extinción</li><li><b>31 dic., 23:48</b><i>Homo sapiens</i></li><li><b>12 s antes de medianoche</b>Invención de la escritura</li>',
'aria.filtres':'Filtros','ph.q':'Buscar: dinosaurio, Newton, 1889…','aria.q':'Buscar en la línea del tiempo',
no:'Nada coincide. Prueba otra palabra o el filtro «Todo».',
pied:'<p><b>Cómo leer las fechas.</b> Las fechas anteriores a la escritura son estimaciones, revisadas según los fósiles y los métodos de datación. Para un monumento, los dos años indican el inicio y el final de la obra principal.</p><p><b>Una especie no aparece en un día.</b> Las fechas de los seres vivos corresponden en general al fósil más antiguo conocido del grupo. Y la evolución es un árbol, no una escalera: varias especies humanas vivieron al mismo tiempo.</p><p><b>Imágenes.</b> Todas con licencia libre, procedentes de Wikimedia Commons: autores y licencias en los <a href="CREDITS.md">créditos de las imágenes</a>. Textos complementarios: Wikipedia, CC BY-SA.</p>',
}};
/** Textes de l'interface dans la langue choisie. */
export const T=/** @type {typeof en} */({fr,en,es}[langue]);

/** Pose les textes fixes de la page (index.html est écrit en français). */
export const traduirePage=()=>{document.documentElement.lang=langue;const p=T.page;if(!p)return;
for(const el of document.querySelectorAll('[data-tr]')){const k=el.getAttribute('data-tr')||'';if(k in p)el.innerHTML=p[k]}
for(const [a,attr] of [['aria','aria-label'],['ph','placeholder'],['title','title']])for(const el of document.querySelectorAll(`[data-tr-${a}]`)){const k=a+'.'+el.getAttribute(`data-tr-${a}`);if(k in p)el.setAttribute(attr,p[k])}};

// ---- dates --------------------------------------------------------------------------------------
/** Nombre écrit à la française (« 1 500 », « 13,8 ») -> nombre. @param {string} s */
const lireNombre=s=>parseFloat(s.replace(/[\s\u00a0]/g,'').replace(',','.'));
/** Nombre dans la langue : séparateur de milliers à partir de 10 000 (pas dans les années), décimale de la langue. @param {number} v */
export const ecrireNombre=v=>{const [e,d]=String(v).split('.');const m=e.length>4?e.replace(/\B(?=(\d{3})+$)/g,langue==='en'?',':'\u00a0'):e;return d?m+T.duree.decimale+d:m};
const UNITES={en:{md:'billion years ago',m:'million years ago',ans:'years ago',av:'BC',apres:'after the Big Bang'},es:{md:'mil millones de años',m:'millones de años',ans:'años',av:'a. C.',apres:'tras el Big Bang'}};
const N=String.raw`\d[\d\s\u00a0]*(?:,\d+)?`;
const FORME=new RegExp(String.raw`^(Dès |Depuis )?(${N})(?: (à|et) (${N}|aujourd'hui))?(?: (Md d'années|M d'années|ans|av\. J\.-C\.))?$`);
/**
 * Date affichée (en français dans evenements.json) -> date dans la langue choisie. Les formes reconnues sont celles de anneesAvant() ;
 * une forme inconnue est rendue telle quelle.
 * @param {string} d
 */
export const traduireDate=d=>{if(langue==='fr')return d;const en=langue==='en',U=UNITES[langue];
let p='';if(d.startsWith('≈ ')){p='≈ ';d=d.slice(2)}
if(/^Première fraction/.test(d))return p+(en?'First fraction of a second':'Primera fracción de segundo');
let m=d.match(new RegExp(String.raw`^\+ (${N}) (minutes|ans)$`));if(m)return p+'+ '+ecrireNombre(lireNombre(m[1]))+' '+(m[2]==='minutes'?(en?'minutes':'minutos'):(en?'years':'años'));
if(/^Ier siècle av/.test(d))return p+(en?'1st century BC – 1st century AD':'Siglo I a. C. – siglo I d. C.');
if(/^Xe au XIIe/.test(d))return p+(en?'10th–12th century':'Siglos X–XII');
m=d.match(FORME);if(!m)return p+d;
const [,deb,a,lien,b,u]=m,na=ecrireNombre(lireNombre(a)),nb=b&&b!=="aujourd'hui"?ecrireNombre(lireNombre(b)):b;
const deux=lien==='et'?`${na} ${en?'and':'y'} ${nb}`:nb==="aujourd'hui"?`${na}–${en?'present':'actualidad'}`:nb?`${na}–${nb}`:na;
const debut=deb?(deb==='Dès '?(en?'From ':'Desde '):(en?'Since ':'Desde ')):'';
if(!u)return p+debut+deux;
if(u==='av. J.-C.')return p+debut+deux+' '+U.av;
const unite=u==="Md d'années"?U.md:u==="M d'années"?U.m:U.ans;
if(!en&&deux==='1'&&u==="Md d'années")return `hace ${p}${debut}mil millones de años`;
return en?`${p}${debut}${deux} ${unite}`:`hace ${p}${debut}${deux} ${unite}`};

/**
 * Bornes d'une période (dates françaises de evenements.json) dans la langue choisie : « ≈ 3150 à 30 av. J.-C. » quand l'unité est la même.
 * @param {string} d début @param {string} f fin
 */
export const datesPeriode=(d,f)=>{if(/aujourd/.test(f))return traduireDate(d+" à aujourd'hui");const u=/ (Md d'années|M d'années|ans|av\. J\.-C\.)$/,ud=d.match(u),uf=f.match(u);
if(ud&&uf&&ud[1]===uf[1])return traduireDate(d.slice(0,-ud[0].length)+' à '+f.replace(/^≈ /,''));
return traduireDate(d)+(langue==='fr'?' à ':'–')+traduireDate(f)};

// ---- données ------------------------------------------------------------------------------------
/** Date française d'origine de chaque événement (sert au calcul des années, anneesAvant). */
export const dateOrigine=new WeakMap();
/**
 * Traduit les époques et les événements en place, et renvoie les tables d'articles et d'images rangées sous les titres traduits.
 * @param {import('./donnees.js').Donnees} D @param {any} tr contenu de i18n/<langue>.json (null en français)
 * @returns {{articles:Record<string,string>, images:Record<string,import('./donnees.js').Image>}}
 */
export const traduireDonnees=(D,tr)=>{
/** @type {Record<string,import('./donnees.js').Image>} */
const images=D.images||{},wiki=D.wikipedia;
for(const r of D.epoques)for(const e of r.e)dateOrigine.set(e,e[0]);
if(!tr)return {articles:wiki,images};
/** @type {Record<string,string>} */
const articles={};
/** @type {Record<string,import('./donnees.js').Image>} */
const im={};
D.epoques.forEach((r,j)=>{const t=tr.epoques&&tr.epoques[j];if(t){r.n=t.n;r.p=t.p;r.x=t.x;if(t.nc)r.nc=t.nc}
for(const e of r.e){const fr=e[2],t=tr.evenements[fr];const a=wiki[fr]&&tr.wikipedia[wiki[fr]];e[0]=traduireDate(e[0]);if(t){e[2]=t[0];e[3]=t[1]}
if(a)articles[e[2]]=a;if(images[fr])im[e[2]]=images[fr]}});
for(const p of D.periodes||[]){const fr=p[3],t=tr.periodes&&tr.periodes[fr],a=wiki[fr]&&tr.wikipedia[wiki[fr]];if(t){p[3]=t[0];p[4]=t[1]}if(a)articles[p[3]]=a}
return {articles,images:im}};
