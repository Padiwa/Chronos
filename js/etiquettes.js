// @ts-check
// Étiquettes posées sur la scène, sans se chevaucher : pastilles « + N » des piles, noms d'époque, titres sous les nœuds (zoom sémantique).
import {$} from './outils.js';

/** @typedef {import('./vue3d.js').Piece} Piece */
/** Étiquette d'époque : bouton, indice, bornes de temps déformées (A le plus ancien), largeur. @typedef {{b:HTMLElement, j:number, A:number, Z:number, w:number}} EtiquetteEpoque */

/** Deux rectangles [x1, y1, x2, y2, …] se chevauchent-ils ? @param {any[]} q @param {any[][]} liste */
const touche=(q,liste)=>liste.some(u=>q[0]<u[2]&&q[2]>u[0]&&q[1]<u[3]&&q[3]>u[1]);

/** @param {Piece[]} pieces */
export const creerEtiquettes=pieces=>{const T=THREE,vTmp=new T.Vector3();
$('bd').innerHTML='<span></span>'.repeat(14);const pastilles=/** @type {HTMLElement[]} */([...$('bd').children]);
$('tl').innerHTML='<span></span>'.repeat(9)+'<span class="ch"></span>';const titres=/** @type {HTMLElement[]} */([...$('tl').children]),dateChoix=/** @type {HTMLElement} */(titres.pop());
/**
 * Place les étiquettes pour l'image en cours ; renvoie les zones cliquables (noms d'époque) : [x1, y1, x2, y2, bouton].
 * @param {{occupes:number[][], choix:number, zoneFiche:number[]|null, epoques:EtiquetteEpoque[], versEcran:(v:any)=>number[], vHaut:any,
 *   largeur:number, hauteur:number, hauteurDock:number, roulis:number, recul:number, distCam:number, clS:number, sc:number,
 *   tCentre:number, s:number, xL:number, xR:number}} p
 * @returns {any[][]}
 */
const placer=({occupes,choix,zoneFiche,epoques,versEcran,vHaut,largeur,hauteur,hauteurDock,roulis,recul,distCam,clS,sc,tCentre,s,xL,xR})=>{
const n=pieces.length,ep=$('ep'),top=recul<.85?Math.max(112,ep.offsetTop+ep.offsetHeight+6):66;// rien au-dessus du bas du titre de l'époque en cours (#ep), affiché en vue rapprochée
/** @type {any[][]} */const used=[...occupes];if(zoneFiche&&choix>=0)used.push(zoneFiche);let dateVue=false;if(choix>=0){const p=versEcran(pieces[choix].p),z=(pieces[choix].rp||8)+6;used.push([p[0]-z,p[1]-z,p[0]+z,p[1]+z]);
// date de la pièce choisie, sous son étoile (au-dessus si la fiche est dessous)
const d=pieces[choix].e[0];if(dateChoix.dataset.d!==d){dateChoix.dataset.d=d;dateChoix.innerHTML=`<i>${d}</i>`}const w=dateChoix.offsetWidth,eh=dateChoix.offsetHeight,bx=p[0]-w/2;
const g=Math.max(14,z*.6);for(const by of[p[1]+g,p[1]-g-eh]){const q=[bx,by,bx+w,by+eh];if(p[2]<1&&bx>4&&bx+w<largeur-4&&by>Math.max(60,top)&&by+eh<hauteur-hauteurDock-8&&!(zoneFiche&&touche(q,[zoneFiche]))){used.push(q);dateChoix.style.transform=`translate(${bx|0}px,${by|0}px)`;dateVue=true;break}}}
dateChoix.style.visibility=dateVue?'visible':'hidden';
// emprise des pièces à l'écran : les noms d'époque ne s'y posent pas
const coins=[];if(clS<.3)for(let i=0;i<n;i++){const o=pieces[i];if(!o.vis||o.v<.5||i===choix||o.wx<xL-3||o.wx>xR+3)continue;const p=versEcran(vTmp.set(o.wx,0,0));if(p[2]>1)continue;const q=versEcran(vTmp.set(o.wx,o.mj,0)),r=Math.hypot(q[0]-p[0],q[1]-p[1])*.85;coins.push([p[0]-r,p[1]-r,p[0]+r,p[1]+r])}
// pastilles « + N » sur les piles
const cls=[];if(clS<.3)for(let i=0;i<n;i++){const o=pieces[i];if(o.vis&&o.cnt&&i!==choix&&o.wx>xL-2&&o.wx<xR+2)cls.push(o)}cls.sort((a,b)=>b.cnt-a.cnt);
pastilles.forEach((b,k)=>{const o=cls[k];let ok=false;if(o){const p=versEcran(vTmp.set(o.wx,0,0).addScaledVector(vHaut,.62*sc*o.mj)),t='+ '+o.cnt,w=14+t.length*7,q=[p[0]-w/2,p[1]-22,p[0]+w/2,p[1]];
ok=p[2]<1&&q[1]>60&&q[3]<hauteur-hauteurDock-8&&!touche(q,used);if(ok){used.push(q);if(b.textContent!==t)b.textContent=t;b.style.transform=`translate(${q[0]|0}px,${q[1]|0}px)`}}b.style.visibility=ok?'visible':'hidden'});
// noms d'époque, de part et d'autre du fil
/** @type {any[][]} */const zones=[];const steep=roulis*recul>.5,off=1.5+distCam*.02;
for(const o of epoques){let ok=false;const x1=Math.max((tCentre-o.A)*s,xL),x2=Math.min((tCentre-o.Z)*s,xR);
if(x2>x1&&clS<.3){const m=(x1+x2)/2,pa=versEcran(vTmp.set(x1,0,0)),pb=versEcran(vTmp.set(x2,0,0));
if(Math.hypot(pb[0]-pa[0],pb[1]-pa[1])>(steep?30:o.w*.5))for(const side of[-1,1]){const p=versEcran(vTmp.set(m,0,0).addScaledVector(vHaut,steep?0:side*off));if(p[2]>1)break;
const bx=steep?(-side>0?p[0]+16:p[0]-o.w-16):p[0]-o.w/2,by=p[1]-(steep?13:side<0?4:24),q=/** @type {any[]} */([bx,by,bx+o.w,by+26,o.b]);
ok=bx>2&&bx+o.w<largeur-2&&by>(steep&&side>0?130:top)&&by<hauteur-128&&!touche(q,used)&&!coins.some(u=>q[0]+8<u[2]&&q[2]-8>u[0]&&q[1]+8<u[3]&&q[3]-8>u[1]);if(ok){used.push(q);zones.push(q);o.b.style.transform=`translate(${bx|0}px,${by-9|0}px)`;break}}}
o.b.style.visibility=ok?'visible':'hidden'}
// zoom sémantique : le titre s'affiche sous les pièces visibles proches du centre, s'il y a la place
let k=0;if(recul<.4&&clS<.3){const cand=[];for(let i=0;i<n;i++){const o=pieces[i];if(o.vis&&o.v>.6&&i!==choix&&o.wx>xL&&o.wx<xR)cand.push(i)}cand.sort((a,b)=>Math.abs(pieces[a].wx)-Math.abs(pieces[b].wx));
for(const i of cand){if(k>=titres.length)break;const o=pieces[i],p=versEcran(vTmp.set(o.wx,0,0));if(p[2]>1)continue;const q=versEcran(vTmp.set(o.wx,o.mj,0)),r=Math.hypot(q[0]-p[0],q[1]-p[1]),el=titres[k];
const t=o.e[2].length>26?o.e[2].slice(0,25)+'…':o.e[2];if(el.dataset.i!==''+i){el.dataset.i=''+i;el.innerHTML=`<i>${o.e[0]}</i>${t}`;el.classList.toggle('mj',!!o.e[4])}const w=el.offsetWidth,eh=el.offsetHeight,bx=p[0]-w/2,by=p[1]+(o.rp||r*.4)+6,qq=[bx,by,bx+w,by+eh];
if(bx<4||bx+w>largeur-4||by<top||by+eh>hauteur-hauteurDock-18||touche(qq,used)||coins.some(u=>qq[0]<u[2]&&qq[2]>u[0]&&qq[1]<u[3]&&qq[3]>u[1]&&!(Math.abs((u[0]+u[2])/2-p[0])<2&&Math.abs((u[1]+u[3])/2-p[1])<2)))continue;
used.push(qq);el.style.transform=`translate(${bx|0}px,${by|0}px)`;el.style.visibility='visible';k++}}for(;k<titres.length;k++)titres[k].style.visibility='hidden';
return zones};
return {placer}};
