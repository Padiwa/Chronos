// @ts-check
// Vue liste : sections d'époque, filtres cumulables, recherche, spirale du temps.
import {$,sansAccents} from './outils.js';
import {CATEGORIES,THEMES} from './donnees.js';

/**
 * Construit la vue liste et branche les filtres. `surFiltre(q, cadrer)` est appelé après chaque changement (q : recherche normalisée ; cadrer : vrai quand un filtre a été cliqué).
 * Renvoie les lignes de la liste, dans l'ordre des événements : [élément, texte normalisé].
 * @param {import('./donnees.js').Epoque[]} epoques
 * @param {(q:string,cadrer?:boolean)=>void} surFiltre
 * @returns {[HTMLElement,string][]}
 */
export const initListe=(epoques,surFiltre)=>{
$('m').innerHTML=epoques.map(r=>`<section class="era" style="--b:${r.b};--c:${r.c}"><div class="in"><div class="hd"><div><h2>${r.n}</h2><p>${r.p}</p><p class="x">${r.x}</p><svg viewBox="0 -6 320 168" aria-hidden="true">${r.s}</svg></div></div><ol class="ev">${r.e.map(e=>`<li class="${e[1]}${e[4]?' k':''}" data-t="${e[5]||''}"><span class="d">${e[0]} <i>· ${CATEGORIES[e[1]]}</i></span><h3>${e[2]}</h3><p>${e[3]}</p></li>`).join('')}</ol></div></section>`).join('');
const filtres=new Set(),themes=new Set();
/** @type {[HTMLElement,string][]} */
const lignesListe=[.../** @type {NodeListOf<HTMLElement>} */(document.querySelectorAll('.ev li'))].map(l=>[l,sansAccents(l.textContent)]);
$('fl').innerHTML=Object.entries({'':'Tout',...CATEGORIES,C:'Constructions'}).map(([k,v])=>`<button data-k="${k}" aria-pressed="${!k}">${v}</button>`).join('');
$('th').innerHTML='<span>Thèmes</span>'+Object.entries(THEMES).map(([k,v])=>`<button data-k="${k}" aria-pressed="false">${v}</button>`).join('');
/** @param {boolean} [cadrer] */
const appliquerFiltres=(cadrer=false)=>{const q=sansAccents($('q').value.trim());let n=0;for(const[l,t]of lignesListe){const lt=l.dataset.t||'',ok=(!filtres.size&&!themes.size||filtres.has(l.classList[0])||[...themes].some(k=>lt.includes(k)))&&t.includes(q);l.hidden=!ok;n+=+ok}
for(const s of /** @type {NodeListOf<HTMLElement>} */(document.querySelectorAll('.era')))s.hidden=!s.querySelector('li:not([hidden])');$('no').hidden=n>0;
surFiltre(q,cadrer);
if(!document.body.classList.contains('d3')&&$('m').getBoundingClientRect().top<0)$('m').scrollIntoView()};
// filtres cumulables : chaque catégorie s'ajoute ou se retire ; « Tout » (ou toutes cochées) remet tout
$('fl').onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.k;if(!k){filtres.clear();themes.clear();for(const x of $('th').querySelectorAll('button'))x.setAttribute('aria-pressed','false')}else{filtres.has(k)?filtres.delete(k):filtres.add(k);if(filtres.size===Object.keys(CATEGORIES).length)filtres.clear()}majTout();appliquerFiltres(true)};
// thèmes cumulables comme les catégories : tout s'additionne, un événement passe s'il est dans l'une des catégories cochées ou porte l'un des thèmes cochés
$('th').onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.k||'';themes.has(k)?themes.delete(k):themes.add(k);b.setAttribute('aria-pressed',''+themes.has(k));majTout();appliquerFiltres(true)};
// « Tout » n'est allumé que si rien n'est coché, ni catégorie ni thème
const majTout=()=>{for(const x of $('fl').children)x.setAttribute('aria-pressed',''+(/** @type {HTMLElement} */(x).dataset.k?filtres.has(/** @type {HTMLElement} */(x).dataset.k||''):!filtres.size&&!themes.size))};
$('q').oninput=()=>appliquerFiltres();
// spirale : longueur d'arc proportionnelle au temps
const spirale=[];let longueurSpirale=0;for(let i=0;i<=3000;i++){const a=i/3000*Math.PI*5.5,r=20+a*9,x=205+r*Math.cos(a),y=200+r*Math.sin(a);if(i){const p=spirale[i-1];longueurSpirale+=Math.hypot(x-p[0],y-p[1])}spirale.push([x,y,longueurSpirale])}
const pointSpirale=g=>spirale.findIndex(p=>p[2]>=longueurSpirale*(1-g/13.8)-1e-6);
const arcSpirale=(a,b,c)=>`<polyline fill="none" stroke="${c}" stroke-width="26" points="${spirale.slice(pointSpirale(a),pointSpirale(b)+1).map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ')}"/>`;
const repereSpirale=(g,t,dx,dy,an='middle')=>{const p=spirale[pointSpirale(g)];return`<circle cx="${p[0]}" cy="${p[1]}" r="5" fill="#fff6ea"/><text x="${p[0]+dx}" y="${p[1]+dy}" text-anchor="${an}">${t}</text>`};
$('sp').innerHTML=arcSpirale(13.8,4.54,'#5a4a94')+arcSpirale(4.54,.539,'#d8452a')+arcSpirale(.539,.252,'#19a0ad')+arcSpirale(.252,.066,'#4cb364')+arcSpirale(.066,0,'#f0a92e')+repereSpirale(13.8,'Big Bang',4,-12)+repereSpirale(9,'9 Md d\'années',0,-12)+repereSpirale(4.54,'Terre',0,-12)+repereSpirale(2.4,'Oxygène',0,-12)+repereSpirale(.539,'Animaux',-12,-8,'end')+repereSpirale(0,'Nous',12,5,'start');
return lignesListe};
