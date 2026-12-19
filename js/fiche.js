// @ts-check
// Fiche de la pièce choisie (#cd) : contenu (date, catégorie, titre, texte, image et crédit, introduction de l'article),
// bouton « − / + » qui la réduit (mémorisé), « ✕ » qui la ferme, tiroir au doigt sur téléphone, préchargement des voisines.
import {$} from './outils.js';
import {CATEGORIES} from './donnees.js';
import {T} from './langue.js';
import {cleIllustration,illustration,illustrationPrete} from './illustrations.js';
import {fumee,relancerFumee} from './fumee.js';

/** @typedef {import('./vue3d.js').Piece} Piece */

/** @param {string} t */
const echapper=t=>t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
/** Coupe un texte vers n caractères, à la fin d'une phrase si possible. @param {string} t @param {number} n */
const couper=(t,n)=>t.length>n?(t.slice(0,n).replace(/[^.!?]*$/,'')||t.slice(0,n)+'…'):t;

/**
 * @param {{pieces:Piece[], ordre:number[], rang:number[],
 *   etat:()=>{choix:number, telephone:boolean, tactile:boolean, grosPlan:number},
 *   choisir:(i:number)=>void, voisine:(g:number,keep:number)=>void, interrompre:()=>void}} o
 */
export const creerFiche=({pieces,ordre,rang,etat,choisir,voisine,interrompre})=>{const c=$('cd'),n=pieces.length;
let reduite=false;try{reduite=localStorage.getItem('frise-fiche')==='mini'}catch(_){}
let de=-1,nb=-1;
// image (avec son crédit) tout de suite ; extrait de l'article dès qu'il est là : court sur téléphone, introduction coupée vers 1 500 caractères sinon
const ajouterTexte=v=>{if(c.querySelector('.wk'))return;const src=etat().telephone?couper(v.x||'',320):couper(v.x2||v.x||'',1500);
if(src){const ps=src.split(/\n+/).filter(Boolean).map(p=>`<p>${echapper(p)}</p>`).join('');c.querySelector('.cx').insertAdjacentHTML('beforeend',`<div class="wk"><div class="wt">${ps}</div>${v.u?`<a href="${echapper(v.u)}" target="_blank" rel="noopener">${T.lireArticle}</a>`:''}</div>`);relancerFumee()}};
/** @param {any} v @param {number} i pièce de la fiche */
const ajouterImage=(v,i)=>{c.classList.add('im');c.querySelector('.cx').insertAdjacentHTML('afterbegin','<i class="ph"></i>');c.querySelector('.sm').insertAdjacentHTML('afterend',`<a class="cr" href="${echapper(v.cr.u)}" target="_blank" rel="noopener" title="${echapper(`${T.image}${v.cr.a}, ${v.cr.l}`)}">${T.image}${echapper(v.cr.a)}, ${echapper(v.cr.l)}</a>`);
fumee.v=v;relancerFumee();
v.textes.then(()=>{if(de===i&&etat().choix===i)ajouterTexte(v)})};
/** Réécrit la fiche pour la pièce choisie (seulement quand elle est invisible : pas de saut). */
const remplir=()=>{const {choix:i,telephone,tactile}=etat(),{e,cnt}=pieces[i];nb=cnt;c.classList.remove('im');c.classList.toggle('mi',reduite&&!telephone);fumee.v=null;c.querySelector('.cr')?.remove();
c.querySelector('.cx').innerHTML=`<button class="mb" type="button" aria-pressed="${reduite}" aria-label="${reduite?T.agrandir:T.reduire}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${reduite?'M6 12h12M12 6v12':'M6 12h12'}"/></svg></button><button class="xb" type="button" aria-label="${T.fermer}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button><div class="t"><span>${cnt?`<em title="${tactile?T.pileToucher:T.pileClic}">${T.ici(cnt)}</em> `:''}${rang[i]+1} / ${n}</span></div><b>${e[0]} <span>${CATEGORIES[e[1]]}</span></b><h2>${e[2]}</h2><p>${e[3]}</p><span class="mo">${T.lireSuite}</span>`;
de=i;if(!cleIllustration(e[2]))return;const v=illustrationPrete(e[2]);if(v)ajouterImage(v,i);else illustration(e[2]).then(v=>{if(v&&de===i&&etat().choix===i)ajouterImage(v,i)})};
c.addEventListener('click',e=>{if(e.target.closest('.xb')){e.stopPropagation();choisir(-1);$('cv').focus()}
else if(e.target.closest('.mb')){e.stopPropagation();reduite=!reduite;try{localStorage.setItem('frise-fiche',reduite?'mini':'')}catch(_){}c.classList.toggle('mi',reduite);const b=c.querySelector('.mb');b.setAttribute('aria-pressed',reduite);b.setAttribute('aria-label',reduite?T.agrandir:T.reduire);b.querySelector('path').setAttribute('d',reduite?'M6 12h12M12 6v12':'M6 12h12')}});
// tiroir (téléphone) : tirer vers le haut le déplie, vers le bas le replie, un balayage latéral passe à la voisine
{let d0=null;c.addEventListener('pointerdown',e=>{if(!etat().telephone)return;d0=[e.clientX,e.clientY];try{c.setPointerCapture(e.pointerId)}catch(_){}});
c.addEventListener('pointercancel',()=>{d0=null});
c.addEventListener('pointerup',e=>{if(!etat().telephone||!d0)return;if(e.target.closest('a,button')){d0=null;return}const dx=e.clientX-d0[0],dy=e.clientY-d0[1];d0=null;interrompre();
if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy))voisine(dx<0?1:-1,etat().grosPlan);else if(dy<-30)c.classList.add('x');else if(dy>30)c.classList.remove('x');else c.classList.toggle('x')});
c.addEventListener('pointercancel',()=>d0=null)}
// préchargement : une fois la fiche servie, les 2 pièces affichées de part et d'autre (ordre chronologique) sont préparées une à une, au repos du navigateur ;
// déjà dans IndexedDB, elles ne coûtent qu'une lecture locale. Pas de préchargement si l'utilisateur a demandé à économiser les données.
let prechargement=0;
/** @param {number} i */
const precharger=i=>{const num=++prechargement;if(/** @type {any} */(navigator).connection?.saveData)return;const k=rang[i],liste=[];for(const d of[1,-1,2,-2]){let m=k,cpt=0;while(cpt<Math.abs(d)){m+=Math.sign(d);if(m<0||m>=ordre.length)break;if(pieces[ordre[m]].ok)cpt++}if(cpt===Math.abs(d))liste.push(ordre[m])}
const suivante=()=>{if(num!==prechargement||!liste.length)return;const j=/** @type {number} */(liste.shift());const f=()=>illustration(pieces[j].e[2]).then(suivante);self.requestIdleCallback?requestIdleCallback(f,{timeout:1500}):setTimeout(f,300)};suivante()};
return {remplir,precharger,
/** la fiche montre déjà la pièce i (et la même pile) @param {number} i */ aJour:i=>de===i&&pieces[i].cnt===nb,
/** fiche réduite au titre et à une vignette */ reduite:()=>reduite}};
