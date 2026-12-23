// @ts-check
// Périodes : ce qui dure (empires, glaciations, règnes…), en bandes parallèles au fil, sous lui.
// Les bandes sont posées en HTML (#pd) d'après la projection du fil : elles suivent le zoom, l'inclinaison et la déformation du temps.
// Les lignes sont attribuées à chaque image entre les bandes à l'écran (les plus longues à l'écran d'abord, 4 lignes au plus) et glissent en douceur.
// Sur téléphone, la fiche recouvrirait les bandes : les périodes en cours au centre de la vue sont des boutons, dans une rangée (#pr) sous la barre des ères.
import {$,borner} from './outils.js';
import {anneesAvant,formatDuree} from './donnees.js';
import {T,langue,datesPeriode} from './langue.js';
import {articles} from './illustrations.js';
import {COULEURS_CATEGORIES} from './couleurs.js';

/** @typedef {import('./donnees.js').Periode} Periode */
/**
 * Bande : période, années avant aujourd'hui (A début, Z fin), coordonnées déformées (a, z), filtre, ligne lissée, élément, étiquette,
 * segment à l'écran pour l'image en cours : origine (x, y), direction (ux, uy), longueur l.
 * @typedef {{p:Periode, A:number, Z:number, a:number, z:number, ok:boolean, ln:number, vu:boolean, el:HTMLElement, lb:HTMLElement, lw:number, x:number, y:number, ux:number, uy:number, l:number}} Bande
 */

const EPAIS=18,PAS=23,DEBUT=62;

/** @param {Periode[]} liste @param {(k:number)=>void} cadrer appelé au toucher d'une période de la rangée */
export const creerPeriodes=(liste,cadrer)=>{const T3=THREE,v=new T3.Vector3(),pd=$('pd'),bulle=$('pt'),rangee=$('pr');
/** @type {Bande[]} */
const bandes=liste.map(p=>{const el=document.createElement('div'),lb=document.createElement('b');el.className='pb';el.style.setProperty('--k',COULEURS_CATEGORIES[p[2]]||'#d3dce2');lb.textContent=p[3];el.append(lb);pd.append(el);
return {p,A:anneesAvant(p[0]),Z:/aujourd/.test(p[1])?0:anneesAvant(p[1]),a:0,z:0,ok:true,ln:-1,vu:false,el,lb,lw:0,x:0,y:0,ux:1,uy:0,l:0}});
// la plus ancienne d'abord (ordre de la liste et des bulles)
bandes.sort((b1,b2)=>b2.A-b1.A||b1.Z-b2.Z);
let survolee=-1,epinglee=-1,cleRangee='';
rangee.addEventListener('click',e=>{const el=/** @type {HTMLElement} */(e.target).closest('button');if(el)cadrer(+(el.dataset.k||0))});

/** Rangée du téléphone : les périodes qui contiennent le temps au centre de la vue (et l'épinglée), de la plus ancienne à la plus récente. @param {number} tCentre */
const majRangee=tCentre=>{const ks=[];bandes.forEach((b,k)=>{if(b.ok&&(k===epinglee||b.a>=tCentre&&b.z<=tCentre))ks.push(k)});
const cle=ks.join()+'|'+epinglee;if(cle===cleRangee)return;cleRangee=cle;
if(!ks.length){rangee.innerHTML=`<span>${T.aucunePeriode}</span>`;return}
rangee.innerHTML=ks.map(k=>`<button type="button" data-k="${k}"${k===epinglee?' class="on" aria-pressed="true"':''} style="--k:${COULEURS_CATEGORIES[bandes[k].p[2]]||'#d3dce2'}">${bandes[k].p[3]}</button>`).join('');const on=/** @type {HTMLElement|null} */(rangee.querySelector('.on'));if(on)rangee.scrollLeft=Math.max(0,on.offsetLeft-rangee.clientWidth/2+on.offsetWidth/2)};

/** Coordonnées déformées des bornes (après un changement d'échelle). @param {(y:number)=>number} versYa */
const positionner=versYa=>{for(const b of bandes){b.a=versYa(b.A);b.z=versYa(b.Z)}};

/** Filtre : la même règle que les événements (catégorie cochée ou thème coché). @param {(i:number)=>boolean} passe indice dans la liste d'origine */
const filtrer=passe=>{for(const b of bandes)b.ok=passe(liste.indexOf(b.p));if(epinglee>=0&&!bandes[epinglee].ok)epingler(-1)};

/** Texte de la bulle. @param {Bande} b @param {boolean} lien */
const remplirBulle=(b,lien)=>{const art=articles[b.p[3]];
bulle.innerHTML=`<i>${datesPeriode(b.p[0],b.p[1])}</i><strong>${b.p[3]}</strong><span>${b.p[4]}</span><small>${T.duree2}${formatDuree(Math.max(1,b.A-b.Z))}</small>`+(lien&&art?`<a href="https://${langue}.wikipedia.org/wiki/${encodeURIComponent(art.replace(/ /g,'_'))}" target="_blank" rel="noopener">${T.lireArticle}</a>`:'');
bulle.style.setProperty('--k',COULEURS_CATEGORIES[b.p[2]]||'#d3dce2')};

/** Bulle au survol, près du pointeur (-1 : fermée, sauf si une bande est épinglée). @param {number} k @param {number} [px] @param {number} [py] */
const survoler=(k,px=0,py=0)=>{if(epinglee>=0)return;if(k!==survolee){if(survolee>=0)bandes[survolee].el.classList.remove('hv');survolee=k;if(k>=0){bandes[k].el.classList.add('hv');remplirBulle(bandes[k],false)}bulle.classList.remove('ep');bulle.hidden=k<0}
if(k>=0){const w=bulle.offsetWidth,h=bulle.offsetHeight;bulle.style.transform=`translate(${borner(px-w/2,8,innerWidth-w-8)|0}px,${(py+h+40>innerHeight?py-h-18:py+22)|0}px)`}};

/** Épingle la bulle d'une bande (après un clic), avec le lien vers l'article ; -1 la ferme. @param {number} k */
const epingler=k=>{if(k===epinglee)return;if(epinglee>=0)bandes[epinglee].el.classList.remove('hv');epinglee=k;
if(k>=0){if(survolee>=0&&survolee!==k)bandes[survolee].el.classList.remove('hv');survolee=-1;bandes[k].el.classList.add('hv');remplirBulle(bandes[k],true);bulle.classList.add('ep');bulle.style.visibility='hidden';bulle.hidden=false}
else{bulle.hidden=true;bulle.classList.remove('ep')}};

/**
 * Pose les bandes pour l'image en cours ; renvoie les rectangles des étiquettes (que les autres étiquettes évitent).
 * @param {{tCentre:number, s:number, xL:number, xR:number, versEcran:(v:any)=>number[], largeur:number, hauteur:number, hauteurDock:number, zoneFiche:number[]|null, dt:number, calme:boolean, recul:number}} q
 * @returns {number[][]}
 */
const maj=({tCentre,s,xL,xR,versEcran,largeur,hauteur,hauteurDock,zoneFiche,dt,calme,recul})=>{
/** @type {number[][]} */const rects=[];
if(largeur<700){majRangee(tCentre);for(const b of bandes){b.vu=false;b.ln=-1;b.el.style.visibility='hidden'}
// bulle épinglée : au-dessus du dock
if(epinglee>=0){const w=bulle.offsetWidth,h=bulle.offsetHeight;bulle.style.transform=`translate(${(largeur-w)/2|0}px,${Math.max(64,hauteur-hauteurDock-h-10)|0}px)`;bulle.style.visibility='visible'}
return rects}
if(cleRangee){cleRangee='';rangee.textContent=''}
const m=(xR-xL)*.6,bas=hauteur-hauteurDock-10,ea=calme?1:1-Math.exp(-dt*9),maxL=4,ecart=.015*(xR-xL);
// le fil à l'écran : origine, direction, normale vers le bas de l'écran
const o=versEcran(v.set(0,0,0)),e=versEcran(v.set(1,0,0));let ux=e[0]-o[0],uy=e[1]-o[1];const pu=Math.hypot(ux,uy)||1;ux/=pu;uy/=pu;let nx=-uy,ny=ux;if(ny<0){nx=-nx;ny=-ny}
// candidates (aucune en vue d'ensemble) : à l'écran sur 10 px au moins ; l'épinglée, puis les plus longues (pas la survolée : elle changerait de ligne sous le pointeur) à l'écran d'abord
/** @type {{b:Bande, x1:number, x2:number, w:number}[]} */const cand=[];
for(const b of bandes){b.vu=false;const x1=(tCentre-b.a)*s,x2=(tCentre-b.z)*s;if(!b.ok||x2<xL-2||x1>xR+2||o[2]>1||recul>.85)continue;
const c1=versEcran(v.set(Math.max(x1,xL),0,0)),c2=versEcran(v.set(Math.min(x2,xR),0,0)),w=Math.hypot(c2[0]-c1[0],c2[1]-c1[1]);if(w>=10)cand.push({b,x1,x2,w})}
const k0=epinglee>=0?bandes[epinglee]:null;cand.sort((c,d)=>+(d.b===k0)-+(c.b===k0)||d.w-c.w);
// lignes : la plus haute où la bande ne touche aucune autre ; au-delà de maxL, la bande n'est pas montrée
/** @type {number[][][]} */const occ=[];
for(const{b,x1,x2}of cand){let n=0;while(n<maxL&&(occ[n]||[]).some(q=>x1<q[1]+ecart&&x2>q[0]-ecart))n++;if(n>=maxL)continue;(occ[n]=occ[n]||[]).push([x1,x2]);
const ln=b.ln<0||calme?n:b.ln+(n-b.ln)*ea;b.ln=ln;
const p1=versEcran(v.set(borner(x1,xL-m,xR+m),0,0)),p2=versEcran(v.set(borner(x2,xL-m,xR+m),0,0)),dd=DEBUT+ln*PAS,l=Math.hypot(p2[0]-p1[0],p2[1]-p1[1])-2;
b.x=p1[0]+nx*dd+ux;b.y=p1[1]+ny*dd+uy;b.ux=ux;b.uy=uy;b.l=Math.max(2,l);
// sous la fiche du téléphone (tiroir en bas) ou sous le dock : cachée
const yb=Math.max(b.y,b.y+uy*b.l);b.vu=yb-EPAIS/2>60&&Math.min(b.y,b.y+uy*b.l)+EPAIS/2<bas&&!(zoneFiche&&zoneFiche[2]-zoneFiche[0]>largeur*.8&&yb+EPAIS/2>zoneFiche[1]);
if(!b.vu)continue;
b.el.style.width=b.l.toFixed(1)+'px';b.el.style.transform=`translate(${b.x.toFixed(1)}px,${(b.y-EPAIS/2).toFixed(1)}px) rotate(${Math.atan2(uy,ux).toFixed(4)}rad)`;
// étiquette collée au bord gauche visible de la bande (et à droite de la fiche de l'ordinateur)
if(!b.lw)b.lw=b.lb.offsetWidth;const g=zoneFiche&&b.y>zoneFiche[1]&&b.y<zoneFiche[3]?zoneFiche[2]+8:8,t=borner((g-b.x)/(ux||1),0,b.l-b.lw),dl=b.l>=b.lw+4;
b.lb.style.visibility=dl?'inherit':'hidden';b.lb.style.transform=`translateX(${t.toFixed(1)}px)`;
if(dl){const lx=b.x+ux*t,ly=b.y+uy*t;rects.push([lx,ly-EPAIS/2-2,lx+b.lw,ly+EPAIS/2+2])}}
for(const b of bandes){if(!b.vu)b.ln=-1;b.el.style.visibility=b.vu?'visible':'hidden'}
// bulle épinglée : sous le milieu visible de sa bande
if(epinglee>=0){const b=bandes[epinglee];if(!b.vu)bulle.style.visibility='hidden';else{const t0=borner((8-b.x)/(b.ux||1),0,b.l),t1=borner((largeur-8-b.x)/(b.ux||1),0,b.l),t=(t0+t1)/2,cx=b.x+b.ux*t,cy=b.y+b.uy*t,w=bulle.offsetWidth,h=bulle.offsetHeight,y=cy+EPAIS/2+h+8<hauteur-hauteurDock?cy+EPAIS/2+6:cy-EPAIS/2-h-6;
bulle.style.transform=`translate(${borner(cx-w/2,8,largeur-w-8)|0}px,${Math.max(64,y)|0}px)`;bulle.style.visibility='visible'}}
return rects};

/** Bande sous un point de l'écran (indice, -1 si aucune). @param {number} px @param {number} py */
const sous=(px,py)=>{for(let k=bandes.length-1;k>=0;k--){const b=bandes[k];if(!b.vu)continue;const dx=px-b.x,dy=py-b.y,t=dx*b.ux+dy*b.uy,d=Math.abs(-dx*b.uy+dy*b.ux);if(t>=-3&&t<=b.l+3&&d<=EPAIS/2+3)return k}return -1};

/** Bornes déformées d'une bande, pour la cadrer. @param {number} k @returns {[number,number]} */
const bornes=k=>[bandes[k].a,bandes[k].z];

/** La bulle épinglée contient-elle ce point ? (ses liens restent cliquables) @param {EventTarget|null} t */
const dansBulle=t=>t instanceof Node&&bulle.contains(t);

return {positionner,filtrer,maj,sous,survoler,epingler,bornes,dansBulle,get epinglee(){return epinglee}}};
