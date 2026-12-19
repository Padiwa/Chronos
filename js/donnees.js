// @ts-check
// Données de la frise : lues dans evenements.json.

/**
 * Un événement : [date affichée, catégorie, titre, texte, majeur ?, thèmes ?] (thèmes : codes de THEMES, par ex. "EM")
 * @typedef {[string, string, string, string, (number|boolean)?, string?]} Evenement
 */
/**
 * Une époque : nom, période, accroche, fond et texte (vue liste), SVG d'illustration, événements.
 * @typedef {{n:string, p:string, x:string, b:string, c:string, s:string, e:Evenement[]}} Epoque
 */
/**
 * Contenu de evenements.json.
 * @typedef {{epoques:Epoque[], especes:string[], wikipedia:Record<string,string>, images?:Record<string,Image>}} Donnees
 */
/**
 * Image libre d'un événement (produite par scripts/images.py).
 * @typedef {{fichier:string, auteur:string, licence:string, source:string, url_licence?:string}} Image
 */

/** Catégories : U Univers et Terre, V Vivant, H Humanité, T Histoire, S Science, C Construction. @type {Record<string,string>} */
export const CATEGORIES={U:'Univers et Terre',V:'Vivant',H:'Humanité',T:'Histoire',S:'Science',C:'Construction'};

/** Thèmes, transversaux aux catégories : E Espèces (apparition des groupes du vivant), M Médecine, A Espace (astronomie, conquête spatiale), R Aéronautique, O Automobile (marques et modèles), I Informatique, F Mode. @type {Record<string,string>} */
export const THEMES={E:'Espèces',M:'Médecine',A:'Espace',R:'Aéronautique',O:'Automobile',I:'Informatique',F:'Mode'};

export const AGE_UNIVERS=13.8e9,AUJOURDHUI=2026;

/** Espaces insécables de la typographie française (avant : ; ? ! » %, après «, entre milliers). @param {Epoque[]} epoques */
export const preparer=epoques=>{for(const r of epoques){const f=t=>t.replace(/ ([:;?!»%])/g,'\u00a0$1').replace(/« /g,'«\u00a0');r.x=f(r.x);for(const e of r.e){e[3]=f(e[3]).replace(/(\d) (?=\d{3})/g,'$1\u00a0');e[0]=e[0].replace(/(\d) (?=\d{3})/g,'$1\u00a0')}}};

// date affichée -> années avant aujourd'hui (toute nouvelle forme de date doit être gérée ici)
/** @param {string} d @returns {number} */
export const anneesAvant=d=>{if(/^Première|minutes/.test(d))return AGE_UNIVERS;if(/aujourd/.test(d))return 0;
const m=d.match(/\d[\d\u00a0 ]*\d(?:,\d+)?|\d(?:,\d+)?/),v=m?parseFloat(m[0].replace(/[\u00a0 ]/g,'').replace(',','.')):0;
if(d[0]==='+')return AGE_UNIVERS-v;if(/Md d/.test(d))return v*1e9;if(/M d/.test(d))return v*1e6;if(/ ans$/.test(d))return v;
if(/^Ier/.test(d))return AUJOURDHUI+50;if(/^Xe/.test(d))return AUJOURDHUI-950;return /av\./.test(d)?AUJOURDHUI+v:AUJOURDHUI-v};

/** Durée lisible (« 3,2 M d'années », « 400 ans »). @param {number} y */
export const formatDuree=y=>{const f=(v,u)=>(v<10?v.toFixed(1).replace('.',','):Math.round(v))+u;if(y>=1e9)return f(y/1e9," Md d'années");if(y>=1e6)return f(y/1e6," M d'années");
if(y<1.5)return'1 an';const p=10**Math.max(0,Math.floor(Math.log10(y))-1);return(Math.round(y/p)*p).toLocaleString('fr-FR')+' ans'};
