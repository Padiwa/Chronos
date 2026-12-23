// @ts-check
// Vue 3D : état de la navigation, caméra, vols, gestes et boucle d'animation (three.js r128, global THREE).
// Le décor, les lumières, les nœuds, les étiquettes, l'aperçu et la fiche vivent dans leurs modules.
import {$,borner,lisser} from './outils.js';
import {AGE_UNIVERS,anneesAvant,formatDuree} from './donnees.js';
import {T as textes,dateOrigine} from './langue.js';
import {illustration} from './illustrations.js';
import {fumee,relancerFumee} from './fumee.js';
import {COULEURS_EPOQUES,lineaire} from './couleurs.js';
import {MODES_ECHELLE,deformer as deformerP,restaurer as restaurerP} from './echelle.js';
import {cheminVanWijk} from './chemin.js';
import {calculerSeuils,empiler} from './piles.js';
import {construireRail,profilZoom,situer as situerRail,PAS_RAIL} from './rail.js';
import {creerDecor} from './decor.js';
import {creerHalos,creerLucioles} from './lumieres.js';
import {creerNoeuds} from './noeuds.js';
import {creerEtiquettes} from './etiquettes.js';
import {creerPeriodes} from './periodes.js';
import {creerApercu} from './apercu.js';
import {creerFiche} from './fiche.js';

/**
 * Une pièce (un événement) dans la vue 3D.
 * @typedef {object} Piece
 * @property {number} j indice de l'époque
 * @property {import('./donnees.js').Evenement} e l'événement
 * @property {number} yr années réelles avant aujourd'hui
 * @property {number} ya coordonnée de temps déformée (selon l'échelle)
 * @property {number} mj taille relative (1,22 pour un majeur)
 * @property {number} a sélection, animée de 0 à 1
 * @property {number} v visibilité, animée de 0 à 1
 * @property {number} [hv] survol, animé de 0 à 1
 * @property {number} [lu] éclat du nœud
 * @property {boolean} vis visible à l'échelle courante (sinon rangée dans une pile)
 * @property {boolean} ok retenue par les filtres
 * @property {number} rv seuil d'échelle à partir duquel la pièce sort de sa pile
 * @property {number} rep pièce visible qui la représente (-1 si visible)
 * @property {number} cnt nombre de pièces empilées sous elle
 * @property {number} wx abscisse 3D (par rapport au centre de la vue)
 * @property {number} [sx] abscisse à l'écran
 * @property {number} [sy] ordonnée à l'écran
 * @property {number} [rp] rayon à l'écran (0 : hors écran)
 * @property {any} p position 3D (THREE.Vector3)
 */

/**
 * Démarre la vue 3D.
 * @param {{epoques:import('./donnees.js').Epoque[], periodes?:import('./donnees.js').Periode[], lignesListe:[HTMLElement,string][], quitter:()=>void}} options (lignesListe : celles des événements, puis celles des périodes)
 * @returns {{surFiltre:(q:string,cadrer?:boolean)=>void, activer:(d:boolean)=>void}}
 */
export const demarrerVue3D=({epoques,periodes=[],lignesListe,quitter})=>{
const T=THREE,canevas=$('cv'),rendu=new T.WebGLRenderer({canvas:canevas,antialias:true,powerPreference:'high-performance'});
rendu.outputEncoding=T.sRGBEncoding;rendu.setClearColor(0);
const calme=matchMedia('(prefers-reduced-motion:reduce)').matches;fumee.calme=calme;
const ECART=.62,ECHELLE_MAX=5,RECUL_MAX=Math.log(2);let distProche=13,distLoin=34;
/** @type {Piece[]} */
const pieces=[];epoques.forEach((r,j)=>r.e.forEach(e=>pieces.push({j,e,yr:0,rv:0,ya:anneesAvant(dateOrigine.get(e)??e[0]),mj:e[4]?1.22:1,a:0,v:0,cnt:0,vis:false,ok:true,wx:1e9,rep:-1,p:new T.Vector3()})));
const nbPieces=pieces.length;$('nb').textContent=nbPieces;
const ordre=pieces.map((_,i)=>i).sort((a,b)=>pieces[b].ya-pieces[a].ya||a-b),rang=[];
{let last=null;for(const i of ordre){const o=pieces[i];const g=o.ya>12e3&&o.ya<13e9?Math.max(.4,o.ya*.003):.4;if(last!=null&&o.ya>last-g)o.ya=last-g;last=o.ya}}
// échelle du temps (echelle.js) : mode mémorisé
let modeEchelle=0;try{modeEchelle=+localStorage.getItem('frise-echelle')||0}catch(_){}modeEchelle=modeEchelle%3;
let puissance=MODES_ECHELLE[modeEchelle],tBigBang=AGE_UNIVERS,tEpoques=[];pieces.forEach(o=>o.yr=o.ya);
const deformer=y=>deformerP(y,puissance),restaurer=u=>restaurerP(u,puissance);
const deformerTout=()=>{pieces.forEach(o=>o.ya=deformer(o.yr));let last=null;for(const i of ordre){const o=pieces[i];if(last!=null&&o.ya>last-.4)o.ya=last-.4;last=o.ya}
tBigBang=deformer(AGE_UNIVERS);tEpoques=epoques.map((_,j)=>pieces.find(o=>o.j===j).ya)};deformerTout();
ordre.sort((a,b)=>pieces[b].ya-pieces[a].ya||a-b);ordre.forEach((i,k)=>rang[i]=k);
const priorite=pieces.map((_,i)=>i).sort((a,b)=>(pieces[b].e[4]?1:0)-(pieces[a].e[4]?1:0)||a-b);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(40,1,.5,900);
{const s=new T.Scene(),g=new T.BoxGeometry(1,1,1);s.background=new T.Color(0x14121f);
for(const[c,px,py,pz,sx,sy,sz]of[[6,0,9,2,9,.2,6],[4,-9,2,5,.2,7,5],[2,9,-1,4,.2,5,4],[1.5,0,0,10,10,2,.2]]){const m=new T.Mesh(g,new T.MeshBasicMaterial({color:new T.Color(c,c*.96,c*.9)}));m.position.set(px,py,pz);m.scale.set(sx,sy,sz);s.add(m)}
const pm=new T.PMREMGenerator(rendu);scene.environment=pm.fromScene(s,.03).texture;pm.dispose()}
const soleil=new T.DirectionalLight(0xfff0dd,.95);soleil.position.set(-6,8,9);scene.add(soleil,new T.AmbientLight(0xffffff,.25));
const decor=creerDecor(scene,matchMedia('(pointer:coarse)').matches);
const halos=creerHalos(scene,pieces),lucioles=creerLucioles(scene),noeuds=creerNoeuds(scene,pieces);
const matFil=(c,a)=>new T.MeshBasicMaterial({color:lineaire(c),transparent:true,opacity:a,depthWrite:false}),geoFil=new T.CylinderGeometry(1,1,1,8);
// un seul fil : tous les événements y sont reliés
const fil=new T.Mesh(geoFil,matFil('#ffe2bd',.3));fil.frustumCulled=false;scene.add(fil);
const poserFil=(m,x1,y1,x2,y2,r)=>{m.visible=x2>x1;m.position.set((x1+x2)/2,(y1+y2)/2,0);m.rotation.z=Math.atan2(y2-y1,x2-x1)-Math.PI/2;m.scale.set(r,Math.hypot(x2-x1,y2-y1)||1,r)};
let choix=-1;
// état : temps au centre (années avant aujourd'hui), échelle (unités par an, en log), gros plan
let demiChamp=.4,largeur=1,hauteur=1,telephone=false,distGrosPlan=4.5,roulis=0,tanDemiFov=.36,echelleMin=1e-9,zLog=-99,zLogCible=-99,zLogEmpile=1,tCentre=tBigBang/2,tCible=tBigBang/2,grosPlan=0,grosPlanCible=0,distBase=distLoin,distCam=distLoin,recul=1,elan=0,ancre=null,aEmpiler=true,enVol=false;
let tactile=matchMedia('(pointer:coarse)').matches,aideVue=false,zonesCliquables=[],souris=null,apresMolette=false;
const redimensionner=()=>{const w=innerWidth,h=innerHeight;if(!w||!h)return;const all=zLogCible<=Math.log(echelleMin)+.01;largeur=w;hauteur=h;telephone=largeur<700;fumee.tel=telephone;rendu.setSize(largeur,hauteur,false);camera.aspect=largeur/hauteur;
roulis=largeur<hauteur?Math.min(.5,Math.atan(hauteur/largeur)*.82):.16;tanDemiFov=Math.tan(camera.fov*Math.PI/360);// écran haut (téléphone) : le fil reste horizontal, la caméra recule un peu pour montrer assez de pièces de part et d'autre
distProche=camera.aspect<1?borner(3.6/(tanDemiFov*camera.aspect),13,24):13;distLoin=distProche*2.6;const half=Math.min(tanDemiFov*camera.aspect/Math.cos(roulis),tanDemiFov/Math.sin(roulis));
demiChamp=half;echelleMin=2*distLoin*half/1.5/tBigBang;distGrosPlan=Math.max(telephone?5:4.5,1.35/(tanDemiFov*Math.min(1,camera.aspect)));
zLogCible=all?Math.log(echelleMin):borner(zLogCible,Math.log(echelleMin)-RECUL_MAX,Math.log(ECHELLE_MAX));if(all)zLog=zLogCible;
telephone?camera.setViewOffset(largeur,hauteur,0,hauteur*.11,largeur,hauteur):camera.clearViewOffset();camera.updateProjectionMatrix()};
let densite=Math.min(devicePixelRatio||1,2);rendu.setPixelRatio(densite);
const bornerTemps=(t,s)=>{const a=tanDemiFov*camera.aspect,m=(.4+.45*recul)*distBase*(a+(demiChamp-a)*recul)/s;return borner(t,Math.min(tBigBang/2,m),Math.max(tBigBang/2,tBigBang-m))};
// survol à la souris (apercu.js)
const {apercu,survol}=creerApercu(pieces,()=>({zoneFiche,largeur,hauteur,hauteurDock}));
const choisir=i=>{if(i===choix)return;choix=i;if(i>=0)bandes.epingler(-1);aEmpiler=true;if(i<0){$('cd').hidden=true;$('cd').classList.remove('on','vap','sp');fumee.st='off';fumee.o=null;grosPlanCible=0;return}$('cd').hidden=false;illustration(pieces[i].e[2]).then(()=>fiche.precharger(i))};
const interrompre=()=>{vol=null;if(!aideVue){aideVue=true;$('hn').hidden=true}};
// vol vers (u1 : temps déformé, z1 : log de l'échelle) le long du chemin « optimal » de van Wijk & Nuij (2003) :
// pour aller loin, on dézoome puis on rezoome, au lieu de faire défiler la scène à toute vitesse. VW = largeur visible (unités 3D)
let vol=null,largeurVue=30;const cheminOptimal=(u1,z1)=>{vol=null;const {S,uf,wf}=cheminVanWijk(tCentre,largeurVue/Math.exp(zLog),u1,largeurVue/Math.exp(z1));
if(calme||!(S>.05)||!isFinite(S)){tCible=u1;zLogCible=z1;return}vol={t0:performance.now(),t:0,dur:borner(.18+S*.22,.25,1.6),S,uf,wf,u1,z1}};
const plusProcheVisible=()=>{let b=-1,m=1e99;for(let i=0;i<nbPieces;i++)if(pieces[i].vis){const d=Math.abs(pieces[i].wx);if(d<m){m=d;b=i}}return b};
// rail (rail.js) : on avance de pièce en pièce dans l'ordre chronologique
const rail={on:false,p:0,t:null,v:0,hold:0};let R=construireRail(pieces,[],ECART,ECHELLE_MAX),decalZoom=0;
const situer=t=>situerRail(R,pieces,t);
// après un changement de filtre ou d'échelle : seuils des piles, rail, barre des époques
const construire=()=>{calculerSeuils(pieces,priorite,ECART);R=construireRail(pieces,ordre,ECART,ECHELLE_MAX);rail.on=false;
$('rl').innerHTML=epoques.map((_,j)=>`<i style="flex:${R.pieces.filter(i=>pieces[i].j===j).length} 0 0;background:${COULEURS_EPOQUES[j]}"></i>`).join('')+'<u></u><b></b>'};
const appliquerRail=()=>{const m=R.pieces.length;if(!m)return;rail.p=borner(rail.p,0,m-1);const k=Math.min(Math.floor(rail.p),m-2),f=rail.p-k;
if(k<0){tCible=tCentre=pieces[R.pieces[0]].ya;zLogCible=R.zoom[0]+decalZoom}else{const t0=pieces[R.pieces[k]].ya,D=t0-pieces[R.pieces[k+1]].ya,T=R.tables[k],x=f*PAS_RAIL,j=Math.min(PAS_RAIL-1,Math.floor(x));tCible=tCentre=t0-D*(T[j]+(T[j+1]-T[j])*(x-j));zLogCible=profilZoom(R,k,f)+decalZoom}
zLogCible=borner(zLogCible,Math.log(echelleMin),Math.log(ECHELLE_MAX));ancre=null;enVol=false;choisir(R.pieces[Math.round(rail.p)])};
const lancerRail=()=>{const m=R.pieces.length;if(!m)return false;if(rail.on)return true;const ix=choix>=0?R.index.get(choix):null;
const p=ix!=null&&Math.abs(pieces[choix].ya-tCentre)*Math.exp(zLog)<1?ix:situer(tCentre),k=Math.min(Math.floor(p),m-2);
rail.p=p;rail.v=0;rail.t=null;rail.on=true;decalZoom=recul>.5||k<0?0:zLogCible-profilZoom(R,k,p-k);return true};
// aller à une pièce : l'échelle s'ajuste pour que ses voisines soient à quelques pièces de distance
// fly(i, près) : vol jusqu'à la pièce i ; avec près, on ne dézoome pas si l'on est déjà plus proche que nécessaire
const volerVers=(i,near)=>{if(i<0)return;interrompre();ancre=null;rail.on=false;decalZoom=0;elan=0;const k=R.index.get(i);let z=borner(k!=null?R.zoom[k]:0,Math.log(echelleMin),Math.log(ECHELLE_MAX));if(near)z=Math.max(z,zLogCible);cheminOptimal(pieces[i].ya,z);enVol=true;choisir(i)};
// ← → : pièce affichée suivante ou précédente (keep : rester en gros plan)
const voisine=(g,keep)=>{interrompre();if(choix<0){const i=plusProcheVisible();if(i>=0)volerVers(i);return}const k=rang[choix];for(let j=k+g;j>=0&&j<nbPieces;j+=g){const i=ordre[j];if(pieces[i].ok){if(!keep)grosPlanCible=0;volerVers(i);return}}};
const pasChrono=g=>{interrompre();const on=rail.on;if(!lancerRail())return;rail.t=borner(Math.round(on&&rail.t!=null?rail.t:rail.p)+(choix<0?0:g),0,R.pieces.length-1);rail.v=0};
const vTmp=new T.Vector3(),vTmp2=new T.Vector3(),versEcran=v=>(vTmp.copy(v).project(camera),[(vTmp.x+1)*largeur/2,(1-vTmp.y)*hauteur/2,vTmp.z]);
const rayon=new T.Raycaster(),ndc=new T.Vector2();
const abscisseSous=(px,py)=>{ndc.set(px/largeur*2-1,1-py/hauteur*2);rayon.setFromCamera(ndc,camera);const o=rayon.ray.origin,d=rayon.ray.direction,t=-o.z/d.z;return t>0&&isFinite(t)?o.x+d.x*t:null};
// la bande d'une période passe avant la pièce choisie, dont la zone (sa boule d'énergie) est large, sauf sur le cœur de son étoile
const bandeSous=(h,px,py)=>{if(grosPlanCible||h>=0&&(h!==choix||Math.hypot(pieces[h].sx-px,pieces[h].sy-py)<Math.min(pieces[h].rp,22)))return -1;return bandes.sous(px,py)};
const pieceSous=(px,py,tol)=>{if(choix>=0&&pieces[choix].rp&&Math.hypot(pieces[choix].sx-px,pieces[choix].sy-py)<pieces[choix].rp+8)return choix;if(grosPlanCible)return-1;
let b=-1,m=1e9;for(let i=0;i<nbPieces;i++){const q=pieces[i];if(!q.vis||!q.rp)continue;const dd=Math.hypot(q.sx-px,q.sy-py)-q.rp;if(dd<Math.max(6,tol*.6)&&dd<m){m=dd;b=i}}return b};
const zoomer=(k,px,py)=>{interrompre();rail.on=false;elan=0;enVol=false;if(grosPlanCible){if(k>1)grosPlanCible=0;return}
const lo=Math.log(echelleMin)-RECUL_MAX,hi=Math.log(ECHELLE_MAX);if(k<1&&zLogCible>=hi-1e-6){const i=choix>=0&&pieces[choix].vis?choix:plusProcheVisible();if(i>=0){choisir(i);tCible=pieces[i].ya;grosPlanCible=1;ancre=null}return}
zLogCible=borner(zLogCible-Math.log(k),lo,hi);if(px==null&&choix>=0)tCible=pieces[choix].ya;const xw=px==null?null:abscisseSous(px,py);ancre=xw==null?null:{t:tCentre-xw/Math.exp(zLog),px,py}};
const ouvrirPile=h=>{let lo=pieces[h].ya,hi=lo,rv=0;for(const o of pieces)if(o.rep===h){lo=Math.min(lo,o.ya);hi=Math.max(hi,o.ya);rv=Math.max(rv,o.rv)}
tCible=(lo+hi)/2;zLogCible=borner(Math.max(zLogCible+.7,Math.log(rv*1.05),Math.log(distProche*tanDemiFov*camera.aspect/Math.max(hi-lo,.4))),Math.log(echelleMin),Math.log(ECHELLE_MAX));ancre=null;elan=0;interrompre();choisir(h)};
// gestes
const pointeurs=new Map();let deplace=0,pincement=0,dernierMvt=0,geste=null;
// au doigt : un geste le long du fil fait défiler le temps ; bref (< 350 ms) et d'au moins 12 px le long du fil = la pièce voisine, plutôt qu'un toucher
const axeEcran=()=>{const a=versEcran(vTmp2.set(-.5,0,0)),b=versEcran(vTmp2.set(.5,0,0)),u=[b[0]-a[0],b[1]-a[1]],l=Math.hypot(...u)||1;return[u[0]/l,u[1]/l]};
const defiler=(dx,dy)=>{rail.on=false;const a=versEcran(vTmp2.set(-.5,0,0)),b=versEcran(vTmp2.set(.5,0,0)),ux=b[0]-a[0],uy=b[1]-a[1],l=Math.max(ux*ux+uy*uy,30),d=-(dx*ux+dy*uy)/l,s=Math.exp(zLog);tCentre=tCible=bornerTemps(tCentre-d/s,s);ancre=null;enVol=false;return d};
// gros plan : glisser d'environ 100 px passe à la pièce voisine
let cumulGrosPlan=0;const glisserGrosPlan=(dx,dy)=>{const a=versEcran(vTmp2.set(-.5,0,0)),b=versEcran(vTmp2.set(.5,0,0)),ux=b[0]-a[0],uy=b[1]-a[1];cumulGrosPlan+=-(dx*ux+dy*uy)/(Math.hypot(ux,uy)||1)/(telephone?95:120);if(Math.abs(cumulGrosPlan)>=1){const g=Math.sign(cumulGrosPlan);cumulGrosPlan=0;voisine(g,1)}};
canevas.addEventListener('pointerdown',e=>{apercu(-1);bandes.survoler(-1);bandes.epingler(-1);vol=null;try{canevas.setPointerCapture(e.pointerId)}catch(_){}tactile=e.pointerType!=='mouse';if(!pointeurs.size){deplace=0;cumulGrosPlan=0;geste=tactile?{t:performance.now(),a:0,d:0,m:null,ax:axeEcran()}:null}apercu(-1);pointeurs.set(e.pointerId,[e.clientX,e.clientY]);rail.v=0;elan=0;if(pointeurs.size===2){const[a,b]=[...pointeurs.values()];pincement=Math.hypot(a[0]-b[0],a[1]-b[1]);deplace=99;geste=null}canevas.classList.add('g')});
canevas.addEventListener('pointermove',e=>{const p=pointeurs.get(e.pointerId);
if(!p){if(e.pointerType==='mouse'){tactile=false;souris=[e.clientX,e.clientY];apresMolette=false;const h=pieceSous(e.clientX,e.clientY,14),k=bandeSous(h,e.clientX,e.clientY);canevas.classList.toggle('p',h>=0||k>=0);apercu(grosPlanCible||h===choix?-1:h,e.clientX,e.clientY);bandes.survoler(k,e.clientX,e.clientY)}return}
const dx=e.clientX-p[0],dy=e.clientY-p[1];pointeurs.set(e.pointerId,[e.clientX,e.clientY]);
if(pointeurs.size===2){const[a,b]=[...pointeurs.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pincement>0&&d>0)zoomer(pincement/d,(a[0]+b[0])/2,(a[1]+b[1])/2);pincement=d;return}
deplace+=Math.hypot(dx,dy);if(geste&&!grosPlanCible){const x=geste.ax;geste.a+=dx*x[0]+dy*x[1];if(!geste.m&&deplace>6)geste.m='t'}
if(deplace>6){interrompre();const t=performance.now();if(grosPlanCible)glisserGrosPlan(dx,dy);else{const d=defiler(dx,dy);if(geste)geste.d+=d;elan=d/Math.max(8,t-dernierMvt)*16;aimanter=1}dernierMvt=t}});
const relacher=e=>{const was=pointeurs.delete(e.pointerId);if(!pointeurs.size)canevas.classList.remove('g');if(!was||e.type==='pointercancel')return;
if(geste&&!grosPlanCible&&deplace>6){const g=geste;geste=null;if(g.m==='t'&&performance.now()-g.t<350&&Math.abs(g.a)>12&&Math.abs(g.a)<260&&choix>=0){elan=0;aimanter=0;voisine(Math.sign(g.d)||1,0);return}}geste=null;
if(deplace<=6){const lb=zonesCliquables.find(q=>e.clientX>q[0]&&e.clientX<q[2]&&e.clientY>q[1]-8&&e.clientY<q[3]+8);if(lb){lb[4].click();return}
const h=pieceSous(e.clientX,e.clientY,tactile?34:14);{const k=bandeSous(h,e.clientX,e.clientY);if(k>=0){cadrerPeriode(k);return}}
if(h<0){if(grosPlanCible)grosPlanCible=0;else choisir(-1)}else if(grosPlanCible&&h===choix)grosPlanCible=0;else if(pieces[h].cnt&&h===choix)ouvrirPile(h);else if(h!==choix||Math.abs(pieces[h].wx)>1.5){grosPlanCible=0;volerVers(h,true)}else{interrompre();grosPlanCible=1;rail.on=false;tCible=pieces[h].ya;ancre=null}}
else if(performance.now()-dernierMvt>60){rail.v=0;elan=0}};
canevas.addEventListener('pointerup',relacher);canevas.addEventListener('pointercancel',relacher);
// molette : avancer dans le temps (vers le bas = vers aujourd'hui) : un cran de souris = une pièce, pavé tactile = défilement continu
// Ctrl + molette, pincement du pavé tactile, ou molette en vue d'ensemble (rien à faire défiler) : zoom
// rappel « Ctrl + molette » : quand la molette seule passe d'une pièce à l'autre, quelques secondes, pas plus d'une fois toutes les 15 s, plus du tout une fois le zoom à la molette utilisé
let rappelZoomVu=0,rappelZoomFin=0,zoomMoletteConnu=false;const rappelZoom=()=>{const t=performance.now();if(zoomMoletteConnu||tactile||t-rappelZoomVu<15000)return;rappelZoomVu=t;const h=$('hz');h.classList.add('on');clearTimeout(rappelZoomFin);rappelZoomFin=setTimeout(()=>h.classList.remove('on'),2600)};
let cumulMolette=0,derniereMolette=0;canevas.addEventListener('wheel',e=>{e.preventDefault();const u=e.deltaMode===1?18:e.deltaMode===2?300:1;
if(e.ctrlKey||e.metaKey||recul>.9&&!grosPlanCible){apresMolette=true;if(e.ctrlKey||e.metaKey){zoomMoletteConnu=true;$('hz').classList.remove('on')}const y=e.deltaY*u;zoomer(Math.exp(borner(y,-240,240)*(e.ctrlKey&&Math.abs(y)<40?.012:.0035)),e.clientX,e.clientY);return}
interrompre();const d=(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*u;
apercu(-1);rappelZoom();if(e.deltaMode||Math.abs(d)>=40){voisine(Math.sign(d),grosPlanCible);return}
if(grosPlanCible){const t=performance.now();if(t-derniereMolette>400)cumulMolette=0;derniereMolette=t;cumulMolette+=d;if(Math.abs(cumulMolette)>=60){voisine(Math.sign(cumulMolette),1);cumulMolette=0}return}
rail.on=false;ancre=null;aimanter=1;tCible=bornerTemps(tCible-d*distCam*.0025/Math.exp(zLog),Math.exp(zLog))},{passive:false});
{const el=$('rl'),go=e=>{const q=el.getBoundingClientRect();if(!R.pieces.length)return;interrompre();grosPlanCible=0;decalZoom=0;rail.on=true;rail.t=null;rail.v=0;rail.hold=performance.now()+250;rail.p=borner((e.clientX-q.left)/q.width,0,1)*(R.pieces.length-1);appliquerRail()};
el.addEventListener('pointerdown',e=>{try{el.setPointerCapture(e.pointerId)}catch(_){}el.dataset.d=1;go(e)});el.addEventListener('pointermove',e=>{if(el.dataset.d)go(e)});
for(const t of['pointerup','pointercancel'])el.addEventListener(t,()=>{delete el.dataset.d;rail.hold=0})}
canevas.addEventListener('pointerleave',()=>{souris=null;apresMolette=false;apercu(-1);bandes.survoler(-1)});
// la souris passe sur un autre élément de la page, ou sort de la fenêtre : l'aperçu se ferme
addEventListener('pointermove',e=>{if(e.target!==canevas&&survol()!==-1){souris=null;apercu(-1)}},{passive:true});document.documentElement.addEventListener('mouseleave',()=>{souris=null;apercu(-1)});addEventListener('blur',()=>{souris=null;apercu(-1)});
const toutVoir=()=>{vol=null;zLogCible=Math.log(echelleMin);grosPlanCible=0;ancre=null;rail.on=false;enVol=false};
addEventListener('keydown',e=>{if(!document.body.classList.contains('d3')||/INPUT/.test(/** @type {HTMLElement} */(e.target).tagName)||e.metaKey||e.ctrlKey)return;const sh=e.shiftKey,a={ArrowRight:()=>sh?pasChrono(1):voisine(1,grosPlanCible),ArrowLeft:()=>sh?pasChrono(-1):voisine(-1,grosPlanCible),'+':()=>zoomer(.4),'=':()=>zoomer(.4),'-':()=>zoomer(2.5),Escape:()=>bandes.epinglee>=0?bandes.epingler(-1):grosPlanCible?grosPlanCible=0:choix>=0?choisir(-1):toutVoir(),Home:()=>volerVers(ordre[0]),PageDown:()=>allerEpoque((epoqueCourante<0?0:epoqueCourante)+1),PageUp:()=>allerEpoque((epoqueCourante<0?0:epoqueCourante)-1),End:()=>volerVers(ordre[nbPieces-1])}[e.key];if(a){e.preventDefault();a()}});
// fiche (fiche.js)
const fiche=creerFiche({pieces,ordre,rang,etat:()=>({choix,telephone,tactile,grosPlan:grosPlanCible}),choisir,voisine,interrompre});
setTimeout(interrompre,12000);
$('pv').onclick=()=>voisine(-1,grosPlanCible);$('nx').onclick=()=>voisine(1,grosPlanCible);$('zi').onclick=()=>zoomer(.25);$('zo').onclick=()=>zoomer(4);$('al').onclick=toutVoir;
$('hn').textContent=tactile?textes.aideTactile:textes.aideSouris;
// filtre cliqué (catégorie ou thème) : vol jusqu'au cadrage qui montre toutes les pièces retenues ; recherche : vol vers la première trouvée
/** @param {string} q @param {boolean} [cadrer] */
const surFiltre=(q,cadrer)=>{pieces.forEach((o,i)=>o.ok=!lignesListe[i][0].hidden);bandes.filtrer(i=>!lignesListe[nbPieces+i]?.[0].hidden);construire();aEmpiler=true;if(choix>=0&&!pieces[choix].ok)choisir(-1);if(q){const i=ordre.find(i=>pieces[i].ok);if(i!=null){grosPlanCible=0;volerVers(i)}}else if(cadrer&&enCours)cadrerFiltre()};
const cadrerFiltre=()=>{const r=pieces.filter(o=>o.ok);if(!r.length)return;let A=-Infinity,Z=Infinity;for(const o of r){A=Math.max(A,o.ya);Z=Math.min(Z,o.ya)}
if(r.length===1)return volerVers(pieces.indexOf(r[0]));interrompre();grosPlanCible=0;ancre=null;rail.on=false;enVol=false;elan=0;choisir(-1);
cheminOptimal((A+Z)/2,borner(Math.log(1.5*distProche*tanDemiFov*camera.aspect/((A-Z)*1.25)),Math.log(echelleMin),Math.log(ECHELLE_MAX)))};
$('eras').innerHTML=epoques.map((r,j)=>`<button style="--k:${COULEURS_EPOQUES[j]}">${r.nc||r.n.replace(' et Antiquité','')}</button>`).join('');
const etiquettesEpoques=[...$('eras').children].map((b,j)=>{const o={b,j,A:tEpoques[j],Z:j<9?tEpoques[j+1]:-1,w:b.offsetWidth||120};b.onclick=()=>allerEpoque(j);return o});
// aller à une époque : vol vers son milieu, à l'échelle qui la montre en entier
// cadrer une période (clic sur sa bande) : vol jusqu'à elle, sa bulle épinglée
/** @param {number} k */
const cadrerPeriode=k=>{const[A,Z]=bandes.bornes(k);interrompre();grosPlanCible=0;ancre=null;rail.on=false;enVol=false;elan=0;choisir(-1);bandes.epingler(k);
cheminOptimal((A+Z)/2,borner(Math.log(1.5*distProche*tanDemiFov*camera.aspect/(Math.max(A-Z,.5)*1.25)),Math.log(echelleMin),Math.log(ECHELLE_MAX)))};
const allerEpoque=j=>{if(j<0||j>9)return;const o=etiquettesEpoques[j];interrompre();grosPlanCible=0;ancre=null;rail.on=false;enVol=false;elan=0;choisir(-1);cheminOptimal((o.A+o.Z)/2,borner(Math.log(1.5*distProche*tanDemiFov*camera.aspect/(o.A-o.Z)),Math.log(echelleMin),Math.log(ECHELLE_MAX)))};
const majBoutonEchelle=()=>$('sc').textContent=textes.echelle+textes.modes[modeEchelle];majBoutonEchelle();
$('sc').onclick=()=>{interrompre();const k=choix;modeEchelle=(modeEchelle+1)%3;puissance=MODES_ECHELLE[modeEchelle];try{localStorage.setItem('frise-echelle',''+modeEchelle)}catch(_){}const keep=restaurer(borner(tCentre,0,tBigBang));deformerTout();bandes.positionner(versYa);etiquettesEpoques.forEach(o=>{o.A=tEpoques[o.j];o.Z=o.j<9?tEpoques[o.j+1]:-1});construire();aEmpiler=true;rail.on=false;elan=0;ancre=null;redimensionner();
if(k>=0){grosPlanCible=0;volerVers(k);tCentre=tCible;zLog=zLogCible}else{const wasFar=recul>.9;zLogCible=zLog=wasFar?Math.log(echelleMin):borner(zLog,Math.log(echelleMin),Math.log(ECHELLE_MAX));tCentre=tCible=wasFar?tBigBang/2:bornerTemps(deformer(keep),Math.exp(zLog))}majBoutonEchelle()};
construire();const repereRail=()=>$('rl').lastChild;
const etiquettes=creerEtiquettes(pieces);
// périodes (periodes.js) : années avant aujourd'hui -> coordonnée déformée, par interpolation entre les pièces voisines (qui gardent leur écart minimal)
/** @param {number} y */
const versYa=y=>{const n=ordre.length,yr=k=>pieces[ordre[k]].yr,ya=k=>pieces[ordre[k]].ya;if(y>=yr(0))return ya(0)+deformer(y)-deformer(yr(0));if(y<=yr(n-1))return ya(n-1)-(deformer(yr(n-1))-deformer(y));
let lo=0,hi=n-1;while(hi-lo>1){const m=(lo+hi)>>1;if(yr(m)>=y)lo=m;else hi=m}const d0=deformer(yr(lo)),d1=deformer(yr(hi)),f=d0>d1?(d0-deformer(y))/(d0-d1):0;return ya(lo)+(ya(hi)-ya(lo))*f};
const bandes=creerPeriodes(periodes,k=>cadrerPeriode(k));bandes.positionner(versYa);
// boucle
const vHaut=new T.Vector3(),vAvant=new T.Vector3(),vVersCamera=new T.Vector3(),vCible=new T.Vector3();
let verifSurvol=0,decalVue=0,decalTel=0,cleDock='',hauteurDock=112,zoneFiche=null,poseDepuis=0,aimanter=0,derniereImage=0,cumulLent=0,nbImages=0,texteEtendue='',epoqueCourante=-1,epoqueTitree=-1,tPrecedent=0;$('cl').style.visibility='hidden';
let enCours=false;
const boucle=now=>{if(!enCours)return;requestAnimationFrame(boucle);const dt=borner((now-derniereImage)/1000||.016,.001,.05),raw=now-derniereImage;derniereImage=now;
if(!document.hidden&&raw<500){cumulLent+=raw;if(++nbImages===50){if(cumulLent/50>30&&densite>1){densite=Math.max(1,densite-.5);rendu.setPixelRatio(densite);redimensionner()}cumulLent=nbImages=0}}
const ez=calme?1:1-Math.exp(-dt*9);
if(rail.on&&!pointeurs.size&&!$('rl').dataset.d&&now>rail.hold){const m=R.pieces.length-1;if(rail.t==null){if(Math.abs(rail.v)>.012&&rail.p>0&&rail.p<m){rail.p+=rail.v*dt*60;rail.v*=Math.exp(-dt*3.5)}else rail.t=borner(Math.round(rail.p),0,m)}
if(rail.t!=null){rail.p+=(rail.t-rail.p)*(calme?1:1-Math.exp(-dt*10));if(Math.abs(rail.t-rail.p)<.004){rail.p=rail.t;appliquerRail();rail.on=false}}if(rail.on)appliquerRail()}
if(!pointeurs.size&&!rail.on){if(Math.abs(elan)>.002){tCentre=tCible=bornerTemps(tCentre-elan/Math.exp(zLog),Math.exp(zLog));elan*=Math.exp(-dt*4);if(tactile&&!grosPlanCible)choisir(plusProcheVisible())}
else if(aimanter&&Math.abs(tCible-tCentre)*Math.exp(zLog)<.05){aimanter=0;elan=0;const i=plusProcheVisible();if(i>=0&&Math.abs(pieces[i].wx)<5){tCible=pieces[i].ya;choisir(i)}}}
{const k=rail.on?rail.p:choix>=0?R.index.get(choix):situer(tCentre);if(k!=null&&R.pieces.length>1)repereRail().style.left=(k/(R.pieces.length-1)*100).toFixed(2)+'%'}
if(vol){vol.t=(performance.now()-vol.t0)/1e3;// horloge réelle : même durée sur un appareil lent
const v=lisser(vol.t/vol.dur)*vol.S;if(vol.t>=vol.dur){tCentre=tCible=vol.u1;zLog=zLogCible=vol.z1;vol=null}else{tCentre=tCible=vol.uf(v);zLog=zLogCible=Math.max(Math.log(echelleMin)-RECUL_MAX,Math.log(largeurVue/vol.wf(v)))}}
zLog+=(zLogCible-zLog)*ez;if(Math.abs(zLogCible-zLog)<2e-4){zLog=zLogCible;enVol=false}grosPlan+=(grosPlanCible-grosPlan)*ez;
const sR=Math.exp(zLog),s=Math.max(sR,echelleMin);distBase=borner(distLoin*echelleMin/sR,distProche,distLoin*2);recul=lisser((Math.min(distBase,distLoin)-distProche)/(distLoin-distProche));
const clS=choix>=0?lisser(grosPlan):0;distCam=distBase+(distGrosPlan-distBase)*clS;
// borne du temps : la cible n'est rognée qu'une fois le zoom posé (pendant un zoom, la borne d'une vue encore éloignée la bloquerait loin de la pièce choisie)
{const tB=bornerTemps(tCible,s);if(Math.abs(zLogCible-zLog)<.08)tCible=tB;tCentre+=(tB-tCentre)*ez}
{const d=borner((tCentre-tPrecedent)*s,-3,3);tPrecedent=tCentre;decor.defiler(d,densite,now,calme)}
decalVue+=((choix>=0&&!telephone?(fiche.reduite()?-.1:-.24)*(1-recul):0)-decalVue)*ez;if(!telephone)camera.setViewOffset(largeur,hauteur,largeur*(decalVue+(largeur<1100?.19*clS:0)),0,largeur,hauteur);
// téléphone : la pièce choisie remonte au-dessus du tiroir de la fiche (vers le tiers haut de l'écran)
else{decalTel+=((choix>=0?.2*(1-recul):0)-decalTel)*ez;camera.setViewOffset(largeur,hauteur,0,hauteur*decalTel,largeur,hauteur)}
vVersCamera.set(-.95+.6*recul,.34-.06*recul,1).normalize();
const sc=1+Math.max(0,distCam-distProche+1)*.034;
// cadrage fixe sur le fil
vCible.set(0,0,0);
if(choix>=0)vCible.lerp(pieces[choix].p,clS*lisser(pieces[choix].a));
camera.position.copy(vCible).addScaledVector(vVersCamera,distCam);camera.up.set(0,1,0);camera.lookAt(vCible);camera.rotateZ(-roulis*recul);camera.updateMatrixWorld();
if(ancre){const xw=abscisseSous(ancre.px,ancre.py);if(xw!=null&&!pointeurs.size||xw!=null&&pointeurs.size===2)tCentre=tCible=bornerTemps(ancre.t+xw/s,s);if(zLog===zLogCible)ancre=null}
vHaut.set(0,1,0).applyQuaternion(camera.quaternion);vAvant.set(0,0,1).applyQuaternion(camera.quaternion);
if(apresMolette&&souris&&!pointeurs.size&&!grosPlanCible&&zLog===zLogCible){apercu(pieceSous(souris[0],souris[1],14),souris[0],souris[1]);apresMolette=false}
// aperçu ouvert : on revérifie régulièrement la pièce sous le pointeur ; si la scène a bougé (vol, glisser, élan) et qu'elle n'y est plus, ou si elle est devenue la pièce choisie, l'aperçu se ferme (il ne se rouvre qu'en bougeant la souris)
else if(survol()!==-1&&now-verifSurvol>120){verifSurvol=now;const h=souris&&!pointeurs.size&&!vol?pieceSous(souris[0],souris[1],14):-1;if(grosPlanCible||h===choix||h!==survol())apercu(-1)}
if(aEmpiler||zLog!==zLogEmpile){empiler(pieces,s,choix);zLogEmpile=zLog;aEmpiler=false;if(choix>=0&&!pieces[choix].vis&&!enVol){const r=pieces[choix].rep;grosPlanCible=0;choisir(r>=0?r:-1)}}
const ea=calme?1:1-Math.exp(-dt*11),sv=survol();
for(let i=0;i<nbPieces;i++){const o=pieces[i];o.wx=(tCentre-o.ya)*s;o.hv=(o.hv||0)+((i===sv&&i!==choix?1:0)-(o.hv||0))*ez;o.a+=((i===choix?1:0)-o.a)*ea;o.v+=((o.vis?1:0)-o.v)*ez}
if(choix>=0){const o=pieces[choix];o.p.set(borner(o.wx,-300,300),0,0)}
const piecePosee=choix>=0&&pieces[choix].v>.01&&Math.abs(pieces[choix].wx)<300;
halos.maj({choix,posee:piecePosee,vAvant,sc,clS,calme,now});
noeuds.maj({hauteur,densite,camera,sc,choix,calme,now,dt,versEcran});
// lucioles : filent le long du fil quand on défile ; à l'arrêt elles convergent vers le nœud choisi
{const mv=!!(vol||pointeurs.size||rail.on||Math.abs(elan)>.05||Math.abs(tCible-tCentre)*s>.4);lucioles.maj({mv,tCentre,s,largeurVue,sc,choix,np:choix>=0?pieces[choix].p:null,poseDepuis,now,dt,calme})}
// le fil, du Big Bang à aujourd'hui (borné autour de la vue)
const r=.022+distCam*.0009,c4=x=>borner(x,-400,400),xB=c4((tCentre-tBigBang)*s-3),xN=c4(tCentre*s+3);
poserFil(fil,xB,0,xN,0,r);
decor.suivre(camera);rendu.render(scene,camera);
$('ti').style.opacity=recul>.85&&!(telephone&&hauteur<600)&&!$('cd').matches('.on,.vap')?1:0;
// largeur de temps visible
const xs=[abscisseSous(0,hauteur/2),abscisseSous(largeur,hauteur/2),abscisseSous(largeur/2,70),abscisseSous(largeur/2,hauteur-90)].filter(v=>v!=null),xL=Math.min(...xs),xR=Math.max(...xs);
if(xs.length>1&&xR>xL)largeurVue=xR-xL;
// barre des époques : cadre de la portion de temps visible à l'écran (vue d'ensemble + détail)
{const u=$('rl').children[epoques.length],m=R.pieces.length-1;if(m>0&&xs.length>1){const a=situer(tCentre-xL/s)/m,b=situer(tCentre-xR/s)/m,l=Math.min(a,b),w=Math.abs(b-a);u.style.visibility=w<.97?'visible':'hidden';u.style.left=(l*100).toFixed(2)+'%';u.style.width=(w*100).toFixed(2)+'%'}}
if(xs.length>1){const t=textes.aLEcran+formatDuree(Math.min(AGE_UNIVERS,Math.abs(restaurer(borner(tCentre-xL/s,0,tBigBang))-restaurer(borner(tCentre-xR/s,0,tBigBang)))));if(t!==texteEtendue)$('sw').textContent=texteEtendue=t}
// pastilles des piles, noms d'époque, titres (etiquettes.js)
const occupes=bandes.maj({tCentre,s,xL,xR,versEcran,largeur,hauteur,hauteurDock,zoneFiche,dt,calme,recul});
zonesCliquables=etiquettes.placer({occupes,choix,zoneFiche,epoques:etiquettesEpoques,versEcran,vHaut,largeur,hauteur,hauteurDock,roulis,recul,distCam,clS,sc,tCentre,s,xL,xR});
// hauteur du dock (téléphone)
{const key=telephone?'1':'';if(key!==cleDock){cleDock=key;const h=hauteur-$('dk').getBoundingClientRect().top;if(h>0&&h<hauteur/2){hauteurDock=h;$('v3').style.setProperty('--dock',Math.round(h)+'px')}}}
// époque en cours, en haut à gauche dès qu'on n'est plus en vue d'ensemble
{let ej=0;if(choix>=0)ej=pieces[choix].j;else while(ej<9&&tCentre<tEpoques[ej+1])ej++;if(ej!==epoqueCourante){epoqueCourante=ej;$('ep').innerHTML=`<span style="color:${COULEURS_EPOQUES[ej]}">${epoques[ej].n}</span><i>${epoques[ej].p}</i>`}$('ep').style.opacity=recul<.85?1:0;
// titre d'époque façon cinéma en entrant dans une époque
if(recul<.8&&ej!==epoqueTitree){epoqueTitree=ej;const t=$('et');t.style.color=COULEURS_EPOQUES[ej];t.firstChild.textContent=epoques[ej].n;t.lastChild.textContent=epoques[ej].p;t.classList.remove('on');void t.offsetWidth;t.classList.add('on')}if(recul>.95)epoqueTitree=-1;
// décor : fondu vers l'époque (le cosmos en vue d'ensemble), brouillard
decor.fondre(recul>.85?0:ej,dt,calme,rendu,distCam,recul)}
// fiche : visible seulement quand la pièce choisie est posée à l'écran (ni vol, ni glisser, ni élan) ; sinon elle s'efface en fondu.
// Contenu et position changent pendant qu'elle est invisible : pas de saut ni de long trait vers une pièce qui défile.
{let ok=choix>=0&&!vol&&!pointeurs.size&&!rail.on&&Math.abs(elan)<.05&&Math.abs(tCible-tCentre)*s<.4&&Math.abs(zLogCible-zLog)<.08&&piecePosee;
if(ok){const q=versEcran(pieces[choix].p);ok=q[2]<1&&q[0]>0&&q[0]<largeur&&q[1]>60&&q[1]<hauteur-hauteurDock+12}poseDepuis=ok?poseDepuis||now:0;const on=ok&&now-poseDepuis>(calme?100:220);
if(on&&!fiche.aJour(choix))fiche.remplir();{const c=$('cd'),was=c.classList.contains('on');if(on!==was){if(on){c.classList.remove('vap');fumee.pop=true;fumee.st='in'}else{c.classList.add('vap');fumee.st=fumee.st==='off'?'off':'out';if(fumee.st==='off')c.classList.remove('vap')}fumee.ts=performance.now();relancerFumee()}c.classList.toggle('on',on)}if(!on)zoneFiche=null}
// fiche rangée sur la moitié gauche ; la caméra décale la scène (VXO) pour poser la pièce choisie au tiers droit, ses voisines visibles autour
if(choix>=0&&!telephone&&$('cd').classList.contains('on')){const c=$('cd'),w=c.offsetWidth||460,h=c.offsetHeight,l=Math.round(Math.max(32,largeur*.07)),t=borner((hauteur-hauteurDock-h)/2+24,212,Math.max(212,hauteur-hauteurDock-h-16));c.style.transform=`translate(${l|0}px,${t|0}px)`;zoneFiche=[l-6,t-6,l+w+6,t+h+6]}
// téléphone : le tiroir (et la fumée qui déborde au-dessus de l'image), que les étiquettes évitent
else if(choix>=0&&telephone&&$('cd').classList.contains('on')){const r=$('cd').getBoundingClientRect();zoneFiche=[0,r.top-14,largeur,hauteur]}
// la fiche jaillit de la pièce et grandit jusqu'à sa place, au premier plan ; elle laisse passer les clics (sauf ses liens)
if(fumee.pop){fumee.pop=false;const c=$('cd');if(!calme&&choix>=0){const r=c.getBoundingClientRect(),q=versEcran(pieces[choix].p),P=parseFloat(getComputedStyle(c).getPropertyValue('--smoke-pad'))||36;fumee.o=[q[0]-r.left+P,q[1]-r.top+P];fumee.ts=performance.now();c.classList.add('sp');clearTimeout(fumee.spT);fumee.spT=setTimeout(()=>c.classList.remove('sp'),200)}}};
addEventListener('resize',redimensionner);redimensionner();zLog=zLogCible=Math.log(echelleMin);
canevas.addEventListener('webglcontextlost',e=>{e.preventDefault();quitter()});
self.dbg=()=>({sel: choix,s:Math.exp(zLog),far: recul,tcl: grosPlanCible,tc: tCentre,vis:pieces.filter(o=>o.vis).length,bad:ordre.map(i=>pieces[i]).filter((o,k,a)=>k&&o.ya>a[k-1].ya).length,ya:pieces.map(o=>Math.round(o.ya))});
// activer(true) relance la boucle d'animation, activer(false) la suspend (vue liste)
return {surFiltre,activer:d=>{if(d&&!enCours){enCours=true;requestAnimationFrame(boucle)}if(!d)enCours=false}}};
