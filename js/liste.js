// @ts-check
// Vue liste : sections d'époque, filtres cumulables, recherche, spirale du temps.
import {$,sansAccents} from './outils.js';
import {CATEGORIES,THEMES,anneesAvant,formatDuree} from './donnees.js';
import {T,datesPeriode,dateOrigine} from './langue.js';

/**
 * Construit la vue liste et branche les filtres. `surFiltre(q, cadrer)` est appelé après chaque changement (q : recherche normalisée ; cadrer : vrai quand un filtre a été cliqué).
 * Les périodes s'insèrent à leur date de début, dans l'époque où elles commencent.
 * Renvoie les lignes de la liste : [élément, texte normalisé], celles des événements dans leur ordre, puis celles des périodes dans le leur.
 * @param {import('./donnees.js').Epoque[]} epoques
 * @param {import('./donnees.js').Periode[]} periodes
 * @param {(q:string,cadrer?:boolean)=>void} surFiltre
 * @returns {[HTMLElement,string][]}
 */
export const initListe=(epoques,periodes,surFiltre)=>{
const ligne=e=>`<li class="${e[1]}${e[4]?' k':''}" data-t="${e[5]||''}"><span class="d">${e[0]} <i>· ${CATEGORIES[e[1]]}</i></span><h3>${e[2]}</h3><p>${e[3]}</p></li>`;
const debuts=epoques.map(r=>anneesAvant(dateOrigine.get(r.e[0])??r.e[0])),parEpoque=epoques.map(()=>/** @type {[number,string][]} */([]));
periodes.forEach((p,i)=>{const y=anneesAvant(p[0]);let j=0;while(j<9&&debuts[j+1]>=y)j++;
parEpoque[j].push([y,`<li class="${p[2]} pe" data-t="${p[5]||''}" data-p="${i}"><span class="d">${datesPeriode(p[0],p[1])} <i>· ${formatDuree(Math.max(1,y-(/aujourd/.test(p[1])?0:anneesAvant(p[1]))))}</i></span><h3>${p[3]}</h3><p>${p[4]}</p></li>`])});
/** événements et périodes d'une époque, dans l'ordre du temps @param {import('./donnees.js').Epoque} r @param {number} j */
const lignes=(r,j)=>{const pe=parEpoque[j];let k=0,h='';for(const e of r.e){const y=anneesAvant(dateOrigine.get(e)??e[0]);while(k<pe.length&&pe[k][0]>=y)h+=pe[k++][1];h+=ligne(e)}while(k<pe.length)h+=pe[k++][1];return h};
$('m').innerHTML=epoques.map((r,j)=>`<section class="era" style="--b:${r.b};--c:${r.c}"><div class="in"><div class="hd"><div><h2>${r.n}</h2><p>${r.p}</p><p class="x">${r.x}</p><svg viewBox="0 -6 320 168" aria-hidden="true">${r.s}</svg></div></div><ol class="ev">${lignes(r,j)}</ol></div></section>`).join('');
const filtres=new Set(),themes=new Set();
/** @type {[HTMLElement,string][]} */
const lignesListe=[.../** @type {NodeListOf<HTMLElement>} */(document.querySelectorAll('.ev li:not(.pe)')),...[.../** @type {NodeListOf<HTMLElement>} */(document.querySelectorAll('.ev li.pe'))].sort((a,b)=>+(a.dataset.p||0)-+(b.dataset.p||0))].map(l=>[l,sansAccents(l.textContent)]);
// une seule barre : « Tout », les catégories, puis les thèmes (séparés d'un filet) ; tout s'additionne
const bouton=([k,v])=>`<button data-k="${k}" aria-pressed="${!k}">${v}</button>`;
$('fl').innerHTML=Object.entries({'':T.tout,...CATEGORIES,...T.categoriesFiltre}).map(bouton).join('')+'<span class="sep" aria-hidden="true"></span>'+Object.entries(THEMES).map(bouton).join('');
/** @param {boolean} [cadrer] */
const appliquerFiltres=(cadrer=false)=>{const q=sansAccents($('q').value.trim());let n=0;for(const[l,t]of lignesListe){const lt=l.dataset.t||'',ok=(!filtres.size&&!themes.size||filtres.has(l.classList[0])||[...themes].some(k=>lt.includes(k)))&&t.includes(q);l.hidden=!ok;n+=+ok}
for(const s of /** @type {NodeListOf<HTMLElement>} */(document.querySelectorAll('.era')))s.hidden=!s.querySelector('li:not([hidden])');$('no').hidden=n>0;
surFiltre(q,cadrer);
if(!document.body.classList.contains('d3')&&$('m').getBoundingClientRect().top<0)$('m').scrollIntoView()};
// filtres cumulables : un événement passe s'il est dans l'une des catégories cochées ou porte l'un des thèmes cochés ; « Tout » efface tout
$('fl').onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.k;
if(!k){filtres.clear();themes.clear()}else{const g=k in THEMES?themes:filtres;g.has(k)?g.delete(k):g.add(k)}
for(const x of /** @type {NodeListOf<HTMLElement>} */($('fl').querySelectorAll('button'))){const c=x.dataset.k||'';x.setAttribute('aria-pressed',''+(c?filtres.has(c)||themes.has(c):!filtres.size&&!themes.size))}
appliquerFiltres(true)};
// la molette fait défiler la barre horizontalement quand elle déborde
$('fl').addEventListener('wheel',e=>{const f=$('fl');if(f.scrollWidth>f.clientWidth&&Math.abs(e.deltaY)>Math.abs(e.deltaX)){f.scrollLeft+=e.deltaY;e.preventDefault()}},{passive:false});
$('q').oninput=()=>appliquerFiltres();
// spirale : longueur d'arc proportionnelle au temps
const spirale=[];let longueurSpirale=0;for(let i=0;i<=3000;i++){const a=i/3000*Math.PI*5.5,r=20+a*9,x=205+r*Math.cos(a),y=200+r*Math.sin(a);if(i){const p=spirale[i-1];longueurSpirale+=Math.hypot(x-p[0],y-p[1])}spirale.push([x,y,longueurSpirale])}
const pointSpirale=g=>spirale.findIndex(p=>p[2]>=longueurSpirale*(1-g/13.8)-1e-6);
const arcSpirale=(a,b,c)=>`<polyline fill="none" stroke="${c}" stroke-width="26" points="${spirale.slice(pointSpirale(a),pointSpirale(b)+1).map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ')}"/>`;
const repereSpirale=(g,t,dx,dy,an='middle')=>{const p=spirale[pointSpirale(g)];return`<circle cx="${p[0]}" cy="${p[1]}" r="5" fill="#fff6ea"/><text x="${p[0]+dx}" y="${p[1]+dy}" text-anchor="${an}">${t}</text>`};
$('sp').innerHTML=arcSpirale(13.8,4.54,'#5a4a94')+arcSpirale(4.54,.539,'#d8452a')+arcSpirale(.539,.252,'#19a0ad')+arcSpirale(.252,.066,'#4cb364')+arcSpirale(.066,0,'#f0a92e')+repereSpirale(13.8,T.spirale.bigbang,4,-12)+repereSpirale(9,T.spirale.neuf,0,-12)+repereSpirale(4.54,T.spirale.terre,0,-12)+repereSpirale(2.4,T.spirale.oxygene,0,-12)+repereSpirale(.539,T.spirale.animaux,-12,-8,'end')+repereSpirale(0,T.spirale.nous,12,5,'start');
return lignesListe};
