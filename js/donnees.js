// @ts-check
// Données de la frise : lues dans evenements.json.
import {T,ecrireNombre,langue} from './langue.js';

/**
 * Un événement : [date affichée, catégorie, titre, texte, majeur ?, thèmes ?] (thèmes : codes de THEMES, par ex. "MI")
 * @typedef {[string, string, string, string, (number|boolean)?, string?]} Evenement
 */
/**
 * Une époque : nom, période, accroche, fond et texte (vue liste), SVG d'illustration, événements.
 * @typedef {{n:string, p:string, x:string, b:string, c:string, s:string, e:Evenement[], nc?:string}} Epoque (nc : nom court, pour la barre des époques)
 */
/**
 * Contenu de evenements.json.
 * @typedef {{epoques:Epoque[], periodes?:Periode[], wikipedia:Record<string,string>, images?:Record<string,Image>}} Donnees
 */
/**
 * Une période (bande sous le fil) : [début, fin, catégorie, titre, texte, thèmes ?] ; début et fin dans les formes de date d'un événement, sans intervalle (fin : « aujourd'hui » si elle dure encore).
 * @typedef {[string, string, string, string, string, string?]} Periode
 */
/**
 * Image libre d'un événement (produite par scripts/images.py).
 * @typedef {{fichier:string, auteur:string, licence:string, source:string, url_licence?:string}} Image
 */

/** Catégories : U Univers et Terre, V Vivant, H Humanité, T Histoire, S Science, C Construction. @type {Record<string,string>} */
export const CATEGORIES=T.categories;

/** Thèmes, transversaux aux catégories : M Médecine, A Espace (astronomie, conquête spatiale), R Aéronautique, O Automobile (marques et modèles), I Informatique, F Mode, N Musique, P Art, E Religions et pensée, L Alimentation. @type {Record<string,string>} */
export const THEMES=T.themes;

export const AGE_UNIVERS=13.8e9,AUJOURDHUI=2026;

/** Espaces insécables : entre milliers, et en français avant : ; ? ! » % et après «. @param {Epoque[]} epoques */
export const preparer=epoques=>{for(const r of epoques){const f=t=>langue!=='fr'?t:t.replace(/ ([:;?!»%])/g,'\u00a0$1').replace(/« /g,'«\u00a0');r.x=f(r.x);for(const e of r.e){e[3]=f(e[3]).replace(/(\d) (?=\d{3})/g,'$1\u00a0');e[0]=e[0].replace(/(\d) (?=\d{3})/g,'$1\u00a0')}}};

// date affichée -> années avant aujourd'hui (toute nouvelle forme de date doit être gérée ici)
/** @param {string} d @returns {number} */
export const anneesAvant=d=>{if(/^Première|minutes/.test(d))return AGE_UNIVERS;if(/aujourd/.test(d))return 0;
const m=d.match(/\d[\d\u00a0 ]*\d(?:,\d+)?|\d(?:,\d+)?/),v=m?parseFloat(m[0].replace(/[\u00a0 ]/g,'').replace(',','.')):0;
if(d[0]==='+')return AGE_UNIVERS-v;if(/Md d/.test(d))return v*1e9;if(/M d/.test(d))return v*1e6;if(/ ans$/.test(d))return v;
if(/^Ier/.test(d))return AUJOURDHUI+50;if(/^Xe/.test(d))return AUJOURDHUI-950;return /av\./.test(d)?AUJOURDHUI+v:AUJOURDHUI-v};

/** Durée lisible (« 3,2 M d'années », « 400 ans »). @param {number} y */
export const formatDuree=y=>{const D=T.duree,f=(v,u)=>(v<10?v.toFixed(1).replace('.',D.decimale):Math.round(v))+u;if(y>=1e9)return f(y/1e9,D.md);if(y>=1e6)return f(y/1e6,D.m);
if(y<1.5)return D.an;const p=10**Math.max(0,Math.floor(Math.log10(y))-1),v=Math.round(y/p)*p;return(v<1e4?''+v:ecrireNombre(v))+D.ans};
