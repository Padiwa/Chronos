// @ts-check
// Point d'entrée : lit evenements.json (et la traduction, i18n/<langue>.json), construit la vue liste puis la vue 3D.
import {$} from './outils.js';
import {preparer} from './donnees.js';
import {initListe} from './liste.js';
import {brancherArticles} from './illustrations.js';
import {demarrerVue3D} from './vue3d.js';
import {T,langue,changerLangue,traduirePage,traduireDonnees} from './langue.js';

// langue : textes fixes de la page, sélecteur (la page se recharge dans la langue choisie)
traduirePage();{const s=/** @type {HTMLSelectElement} */($('lg'));s.value=langue;s.setAttribute('aria-label',T.langue);s.onchange=()=>changerLangue(s.value)}
/** @param {[import('./donnees.js').Donnees, any]} lus evenements.json et i18n/<langue>.json (null en français) */
const demarrer=([D,tr])=>{
const epoques=D.epoques,{articles,images}=traduireDonnees(D,tr);preparer(epoques);brancherArticles(articles,images);
/** @type {ReturnType<typeof demarrerVue3D>|null} */
let vue=null;
const periodes=D.periodes||[],lignesListe=initListe(epoques,periodes,(q,cadrer)=>vue?.surFiltre(q,cadrer));
const barre=document.querySelector('.bar'),corps=document.body;
/** @param {boolean} d vue 3D (sinon liste) */
const afficherVue=d=>{corps.classList.toggle('d3',d);$('tg').textContent=d?T.liste:T.vue3d;d?$('v3').append(barre):$('m').before(barre);scrollTo(0,0);vue?.activer(d)};
for(const t of['gesturestart','gesturechange'])document.addEventListener(t,e=>{if(corps.classList.contains('d3'))e.preventDefault()},{passive:false});
$('tg').onclick=()=>afficherVue(!corps.classList.contains('d3'));
try{if(!self.THREE)throw 0;vue=demarrerVue3D({epoques,periodes,lignesListe,quitter:()=>afficherVue(false)});afficherVue(true)}catch(e){console.warn(e);$('v3').remove();$('tg').remove();corps.classList.remove('d3')}
};
// échec (fichier ouvert sans serveur, réseau) : la vue liste s'ouvre avec un message
/** @param {string} u */
const lire=u=>fetch(u).then(r=>{if(!r.ok)throw Error(''+r.status);return r.json()});
// un fichier de langue manquant n'empêche pas d'afficher la frise (en français)
Promise.all([lire('evenements.json'),langue==='fr'?null:lire(`i18n/${langue}.json`).catch(e=>{console.warn(e);return null})]).then(demarrer,()=>{document.body.classList.remove('d3');const m=document.getElementById('nd');m.hidden=false})
