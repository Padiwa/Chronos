// @ts-check
// Point d'entrée : lit evenements.json, construit la vue liste puis la vue 3D.
import {$} from './outils.js';
import {preparer} from './donnees.js';
import {initListe} from './liste.js';
import {brancherArticles} from './illustrations.js';
import {demarrerVue3D} from './vue3d.js';

/** @param {import('./donnees.js').Donnees} D */
const demarrer=D=>{
const epoques=D.epoques;preparer(epoques);brancherArticles(D.wikipedia,D.images);
/** @type {ReturnType<typeof demarrerVue3D>|null} */
let vue=null;
const lignesListe=initListe(epoques,(q,cadrer)=>vue?.surFiltre(q,cadrer));
const barre=document.querySelector('.bar'),corps=document.body;
/** @param {boolean} d vue 3D (sinon liste) */
const afficherVue=d=>{corps.classList.toggle('d3',d);$('tg').textContent=d?'Liste':'Vue 3D';d?$('v3').append(barre):$('m').before(barre);scrollTo(0,0);vue?.activer(d)};
for(const t of['gesturestart','gesturechange'])document.addEventListener(t,e=>{if(corps.classList.contains('d3'))e.preventDefault()},{passive:false});
$('tg').onclick=()=>afficherVue(!corps.classList.contains('d3'));
try{if(!self.THREE)throw 0;vue=demarrerVue3D({epoques,lignesListe,quitter:()=>afficherVue(false)});afficherVue(true)}catch(e){console.warn(e);$('v3').remove();$('tg').remove();corps.classList.remove('d3')}
};
// échec (fichier ouvert sans serveur, réseau) : la vue liste s'ouvre avec un message
fetch('evenements.json').then(r=>{if(!r.ok)throw Error(''+r.status);return r.json()}).then(demarrer,()=>{document.body.classList.remove('d3');const m=document.getElementById('nd');m.hidden=false})
