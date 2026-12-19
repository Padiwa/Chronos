// @ts-check
// Vue 3D : scène three.js (global THREE, r128), navigation, gestes, fiche et boucle d'animation.
import {$,borner,lisser} from './outils.js';
import {CATEGORIES,AGE_UNIVERS,anneesAvant,formatDuree} from './donnees.js';
import {articles,illustration,illustrationsPretes} from './illustrations.js';
import {fumee,relancerFumee} from './fumee.js';
import {CIEL_VERTEX,CIEL_FRAGMENT,ETOILES_VERTEX,ETOILES_FRAGMENT,NOEUDS_VERTEX,NOEUDS_FRAGMENT,AMBIANCE_VERTEX,AMBIANCE_FRAGMENT} from './shaders.js';

/**
 * Une pièce (un événement) dans la vue 3D.
 * @typedef {object} Piece
 * @property {number} j indice de l'époque
 * @property {import('./donnees.js').Evenement} e l'événement
 * @property {number} yr années réelles avant aujourd'hui
 * @property {number} ya coordonnée de temps déformée (selon l'échelle)
 * @property {number} y hauteur sur le fil (0 : un seul fil)
 * @property {number} l fil (toujours 0)
 * @property {boolean} sp ancien fil « Espèces » (toujours faux)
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
 * @param {{epoques:import('./donnees.js').Epoque[], lignesListe:[HTMLElement,string][], quitter:()=>void}} options
 * @returns {{surFiltre:(q:string,cadrer?:boolean)=>void, activer:(d:boolean)=>void}}
 */
export const demarrerVue3D=({epoques,lignesListe,quitter})=>{
const T=THREE,canevas=$('cv'),rendu=new T.WebGLRenderer({canvas:canevas,antialias:true,powerPreference:'high-performance'});
rendu.outputEncoding=T.sRGBEncoding;rendu.setClearColor(0);
const calme=matchMedia('(prefers-reduced-motion:reduce)').matches;fumee.calme=calme;
const OCTAVES=matchMedia('(pointer:coarse)').matches?3:5;
const COULEURS_EPOQUES=['#9d8df0','#ea5133','#22b5c2','#5cc974','#f2ad34','#f3c6a6','#d160ad','#4c86f5','#d3dce2','#ff7f4a'];
// couleur par catégorie (nœuds, fils)
const COULEURS_CATEGORIES={U:'#7da7ff',V:'#5fcf7e',H:'#f0a93c',T:'#ef5a45',S:'#3fd0e0',C:'#c58cff'};
const ECART=.62,EPOQUE_AGRICULTURE=5,ECHELLE_MAX=5,RECUL_MAX=Math.log(2);let portrait=false,distProche=13,distLoin=34;
/** @type {Piece[]} */
const pieces=[];epoques.forEach((r,j)=>r.e.forEach(e=>pieces.push({j,e,yr:0,rv:0,y:0,ya:anneesAvant(e[0]),sp:false,l:0,mj:e[4]?1.22:1,a:0,v:0,cnt:0,vis:false,ok:true,wx:1e9,rep:-1,p:new T.Vector3()})));
const nbPieces=pieces.length;$('nb').textContent=nbPieces;
const ordre=pieces.map((_,i)=>i).sort((a,b)=>pieces[b].ya-pieces[a].ya||pieces[b].l-pieces[a].l||a-b),rang=[];
{const last={};for(const i of ordre){const o=pieces[i];const g=o.ya>12e3&&o.ya<13e9?Math.max(.4,o.ya*.003):.4;if(last[o.l]!=null&&o.ya>last[o.l]-g)o.ya=last[o.l]-g;last[o.l]=o.ya}}
// échelle du temps : réelle (p=1), atténuée (0<p<1) ou logarithmique (p=0) ; près d'aujourd'hui, 1 an reste 1 an
const Y_PIVOT=500;
/** modes d'échelle : [puissance de la déformation, nom] @type {[number,string][]} */
const MODES_ECHELLE=[[.25,'atténuée'],[0,'logarithmique'],[1,'réelle']];let modeEchelle=0;try{modeEchelle=+localStorage.getItem('frise-echelle')||0}catch(_){}modeEchelle=modeEchelle%3;
let puissance=MODES_ECHELLE[modeEchelle][0],tBigBang=AGE_UNIVERS,tEpoques=[];pieces.forEach(o=>o.yr=o.ya);
const deformer=y=>puissance>=1?y:puissance<=0?Y_PIVOT*Math.log1p(y/Y_PIVOT):(Math.pow(1+y/Y_PIVOT,puissance)-1)*Y_PIVOT/puissance,restaurer=u=>puissance>=1?u:puissance<=0?Y_PIVOT*Math.expm1(u/Y_PIVOT):Y_PIVOT*(Math.pow(1+puissance*u/Y_PIVOT,1/puissance)-1);
const deformerTout=()=>{pieces.forEach(o=>o.ya=deformer(o.yr));const last={};for(const i of ordre){const o=pieces[i];if(last[o.l]!=null&&o.ya>last[o.l]-.4)o.ya=last[o.l]-.4;last[o.l]=o.ya}
tBigBang=deformer(AGE_UNIVERS);tEpoques=epoques.map((r,j)=>pieces.find(o=>o.j===j).ya)};deformerTout();
ordre.sort((a,b)=>pieces[b].ya-pieces[a].ya||pieces[b].l-pieces[a].l||a-b);ordre.forEach((i,k)=>rang[i]=k);
const OR='#f0c05a';
const priorite=pieces.map((_,i)=>i).sort((a,b)=>(pieces[b].e[4]?1:0)-(pieces[a].e[4]?1:0)||a-b);
const lineaire=h=>new T.Color(h).convertSRGBToLinear();
const scene=new T.Scene(),camera=new T.PerspectiveCamera(40,1,.5,900);
{const s=new T.Scene(),g=new T.BoxGeometry(1,1,1);s.background=new T.Color(0x14121f);
for(const[c,px,py,pz,sx,sy,sz]of[[6,0,9,2,9,.2,6],[4,-9,2,5,.2,7,5],[2,9,-1,4,.2,5,4],[1.5,0,0,10,10,2,.2]]){const m=new T.Mesh(g,new T.MeshBasicMaterial({color:new T.Color(c,c*.96,c*.9)}));m.position.set(px,py,pz);m.scale.set(sx,sy,sz);s.add(m)}
const pm=new T.PMREMGenerator(rendu);scene.environment=pm.fromScene(s,.03).texture;pm.dispose()}
const soleil=new T.DirectionalLight(0xfff0dd,.95);soleil.position.set(-6,8,9);scene.add(soleil,new T.AmbientLight(0xffffff,.25));
// ---------- décor : ciel propre à chaque époque (fondu en avançant), étoiles en parallaxe, brouillard ----------
// [haut, horizon, bas, nébuleuse, intensité de la nébuleuse, étoiles]
const PALETTES=[['#04020c','#1a0b3a','#020108','#7b3fe4',.6,1],['#0b0306','#4a140a','#140403','#ff5a1f',.45,.45],['#020a14','#0b3350','#01060c','#1fa3b8',.35,.3],
['#03100a','#0f4029','#020805','#3ccf6e',.3,.25],['#120a03','#4a3110','#0a0602','#f2a93b',.3,.25],['#120806','#5a3220','#0b0504','#f3b07a',.32,.3],
['#0d0612','#3c1a3e','#07040a','#d160ad',.3,.35],['#050a1a','#1b2f66','#03050d','#4c86f5',.32,.4],['#0b0b0e','#3a3d45','#050506','#c9d3da',.25,.25],
['#120507','#4a1a14','#060203','#ff7f4a',.3,.5]].map(a=>({t:lineaire(a[0]),h:lineaire(a[1]),b:lineaire(a[2]),n:lineaire(a[3]),k:+a[4],st:+a[5]}));
const teinteCiel={t:PALETTES[0].t.clone(),h:PALETTES[0].h.clone(),b:PALETTES[0].b.clone(),n:PALETTES[0].n.clone()};
scene.fog=new T.Fog(teinteCiel.h.clone(),60,400);
const uniformsCiel={uT:{value:teinteCiel.t},uH:{value:teinteCiel.h},uB:{value:teinteCiel.b},uN:{value:teinteCiel.n},uK:{value:PALETTES[0].k},uS:{value:0}};
const ciel=new T.Mesh(new T.SphereGeometry(800,32,16),new T.ShaderMaterial({uniforms:uniformsCiel,side:T.BackSide,depthWrite:false,depthTest:false,
vertexShader:CIEL_VERTEX,
fragmentShader:CIEL_FRAGMENT(OCTAVES)}));
ciel.renderOrder=-10;ciel.frustumCulled=false;scene.add(ciel);
// étoiles en profondeur : x et y en fraction du champ visible à leur distance (le shader les étale), z de -30 à -780, plus nombreuses au loin ; k = éclat propre, l'éclat apparent baisse avec la distance
const NB_ETOILES=matchMedia('(pointer:coarse)').matches?1200:2600,posEtoiles=new Float32Array(NB_ETOILES*3),eclatEtoiles=new Float32Array(NB_ETOILES);
for(let i=0;i<NB_ETOILES;i++){posEtoiles[i*3]=Math.random()*2-1;posEtoiles[i*3+1]=Math.random()*2-1;posEtoiles[i*3+2]=-30-750*Math.pow(Math.random(),.6);eclatEtoiles[i]=.3+Math.random()*Math.random()*1.7}
const geoEtoiles=new T.BufferGeometry();geoEtoiles.setAttribute('position',new T.BufferAttribute(posEtoiles,3));geoEtoiles.setAttribute('k',new T.BufferAttribute(eclatEtoiles,1));
const uniformsEtoiles={uSh:{value:0},uO:{value:1},uPR:{value:1},uT:{value:0},uP:{value:0}};
const etoiles=new T.Points(geoEtoiles,new T.ShaderMaterial({uniforms:uniformsEtoiles,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
vertexShader:ETOILES_VERTEX,
fragmentShader:ETOILES_FRAGMENT}));
etoiles.frustumCulled=false;etoiles.renderOrder=-9;scene.add(etoiles);
// décor et ambiance de l'ère en cours, en fondu : un paysage plein écran remplace la galaxie (sauf pour le cosmos et en vue d'ensemble), et des particules animées s'y ajoutent (sortie prémultipliée : décor couvrant + ajout lumineux)
const poidsAmbiance=new Array(10).fill(0),uniformsAmbiance={uT:uniformsEtoiles.uT,uSh:uniformsEtoiles.uSh,uO:{value:matchMedia('(pointer:coarse)').matches?.8:1},uR:{value:new T.Vector2(1,1)},uW:{value:poidsAmbiance}};
const ambiance=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:uniformsAmbiance,transparent:true,depthTest:false,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
vertexShader:AMBIANCE_VERTEX,
fragmentShader:AMBIANCE_FRAGMENT}));
ambiance.frustumCulled=false;ambiance.renderOrder=-9.5;scene.add(ambiance);
// étoiles proches du fil : de 1,5 à 8,5 unités derrière lui, resserrées autour (y au cube), défilent avec lui
const NB_PROCHES=matchMedia('(pointer:coarse)').matches?700:1600,posProches=new Float32Array(NB_PROCHES*3),eclatProches=new Float32Array(NB_PROCHES);
for(let i=0;i<NB_PROCHES;i++){const r=Math.random()*2-1;posProches[i*3]=Math.random()*2-1;posProches[i*3+1]=r*r*r*.22;posProches[i*3+2]=-1.5-7*Math.random();eclatProches[i]=.4+Math.pow(Math.random(),3)*1.3}
const geoProches=new T.BufferGeometry();geoProches.setAttribute('position',new T.BufferAttribute(posProches,3));geoProches.setAttribute('k',new T.BufferAttribute(eclatProches,1));
const etoilesProches=new T.Points(geoProches,new T.ShaderMaterial({uniforms:{...uniformsEtoiles,uP:{value:1}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
vertexShader:ETOILES_VERTEX,
fragmentShader:ETOILES_FRAGMENT}));
etoilesProches.frustumCulled=false;etoilesProches.renderOrder=-8;scene.add(etoilesProches);
// halos : nœud sélectionné et événements majeurs
const texHalo=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.4,'rgba(255,255,255,.32)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,128,128);return new T.CanvasTexture(c)})();
const lueur=(c,o)=>{const m=new T.Sprite(new T.SpriteMaterial({map:texHalo,color:lineaire(c),transparent:true,opacity:o,blending:T.AdditiveBlending,depthWrite:false}));m.visible=false;scene.add(m);return m};
const texEtincelle=(()=>{const S2=256,c=document.createElement('canvas');c.width=c.height=S2;const g=c.getContext('2d'),m=S2/2,r=g.createRadialGradient(m,m,0,m,m,m*.6);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.06,'rgba(255,255,255,.85)');r.addColorStop(.18,'rgba(255,255,255,.28)');r.addColorStop(.45,'rgba(255,255,255,.06)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,S2,S2);
// aigrettes fines : deux longues, deux courtes en diagonale
for(const[a,L,wd,al]of[[0,.98,2.2,1],[Math.PI/2,.98,2.2,1],[Math.PI/4,.5,1.2,.35],[-Math.PI/4,.5,1.2,.35]]){g.save();g.translate(m,m);g.rotate(a);const lg=g.createLinearGradient(-m*L,0,m*L,0);lg.addColorStop(0,'rgba(255,255,255,0)');lg.addColorStop(.5,`rgba(255,255,255,${al})`);lg.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=lg;g.beginPath();g.moveTo(-m*L,0);g.quadraticCurveTo(0,-wd,m*L,0);g.quadraticCurveTo(0,wd,-m*L,0);g.fill();g.restore()}
const t=new T.CanvasTexture(c);t.anisotropy=4;return t})();
const etincelle=(c,o)=>{const m=new T.Sprite(new T.SpriteMaterial({map:texEtincelle,color:lineaire(c),transparent:true,opacity:o,blending:T.AdditiveBlending,depthWrite:false}));m.visible=false;m.renderOrder=4;scene.add(m);return m};
const haloChoix=lueur('#ffe2b0',.9),orbe=lueur('#a9d2ff',.2),majeurs=pieces.map((o,i)=>o.e[4]?i:-1).filter(i=>i>=0),halosMajeurs=majeurs.map(i=>lueur(pieces[i].j<EPOQUE_AGRICULTURE?COULEURS_EPOQUES[pieces[i].j]:OR,.4));
// chaque événement est un nœud lumineux posé sur le fil (Points, taille en unités 3D)
const posNoeuds=new Float32Array(nbPieces*3),couleurNoeuds=new Float32Array(nbPieces*3),tailleNoeuds=new Float32Array(nbPieces),geoNoeuds=new T.BufferGeometry();
pieces.forEach((o,i)=>{const c=new T.Color(o.e[4]?OR:o.j<EPOQUE_AGRICULTURE?COULEURS_EPOQUES[o.j]:COULEURS_CATEGORIES[o.e[1]]);couleurNoeuds[i*3]=c.r;couleurNoeuds[i*3+1]=c.g;couleurNoeuds[i*3+2]=c.b});
geoNoeuds.setAttribute('position',new T.BufferAttribute(posNoeuds,3));geoNoeuds.setAttribute('color',new T.BufferAttribute(couleurNoeuds,3));geoNoeuds.setAttribute('size',new T.BufferAttribute(tailleNoeuds,1));const eclatNoeuds=new Float32Array(nbPieces);geoNoeuds.setAttribute('lum',new T.BufferAttribute(eclatNoeuds,1));
const uniformsNoeuds={uK:{value:500}},noeuds=new T.Points(geoNoeuds,new T.ShaderMaterial({uniforms:uniformsNoeuds,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
vertexShader:NOEUDS_VERTEX,
fragmentShader:NOEUDS_FRAGMENT}));
noeuds.frustumCulled=false;noeuds.renderOrder=2;scene.add(noeuds);
// lucioles : l'étoile de la pièce, en plusieurs exemplaires, qui parcourent le fil pendant le défilement
const lucioles={a:[],ptc:0,b:-1,p:new T.Vector3()};for(let k=0;k<9;k++)lucioles.a.push({x:(Math.random()-.5)*20,y:0,ph:Math.random()*6.283,w:.6+Math.random()*.8,r:.4+Math.random()*.8,o:0,m:etincelle(k%3?'#ffd27a':'#fff3c4',.85),tr:[...Array(5)].map((_,j)=>etincelle('#ffd27a',.32*(1-j/5))),h:[]});
const matFil=(c,a)=>new T.MeshBasicMaterial({color:lineaire(c),transparent:true,opacity:a,depthWrite:false}),geoFil=new T.CylinderGeometry(1,1,1,8);
// un seul fil : tous les événements y sont reliés
const fils=[matFil('#ffe2bd',.3)].map(wm=>{const m=new T.Mesh(geoFil,wm);m.frustumCulled=false;scene.add(m);return m});
const poserFil=(m,x1,y1,x2,y2,r)=>{m.visible=x2>x1;m.position.set((x1+x2)/2,(y1+y2)/2,0);m.rotation.z=Math.atan2(y2-y1,x2-x1)-Math.PI/2;m.scale.set(r,Math.hypot(x2-x1,y2-y1)||1,r)};
let choix=-1;
// état : temps au centre (années avant aujourd'hui), échelle (unités par an, en log), gros plan
let demiChamp=.4,largeur=1,hauteur=1,telephone=false,distGrosPlan=4.5,roulis=0,tanDemiFov=.36,echelleMin=1e-9,zLog=-99,zLogCible=-99,zLogEmpile=1,tCentre=tBigBang/2,tCible=tBigBang/2,grosPlan=0,grosPlanCible=0,distBase=distLoin,distCam=distLoin,recul=1,cadreY=0,elan=0,ancre=null,aEmpiler=true,enVol=false,ficheNb=-1;
let tactile=matchMedia('(pointer:coarse)').matches,aideVue=false,zonesCliquables=[],souris=null,apresMolette=false;
const redimensionner=()=>{const w=innerWidth,h=innerHeight;if(!w||!h)return;const all=zLogCible<=Math.log(echelleMin)+.01;largeur=w;hauteur=h;telephone=largeur<700;fumee.tel=telephone;rendu.setSize(largeur,hauteur,false);camera.aspect=largeur/hauteur;
roulis=largeur<hauteur?Math.atan(hauteur/largeur)*.82:.16;tanDemiFov=Math.tan(camera.fov*Math.PI/360);portrait=largeur<hauteur&&largeur<700;distProche=portrait?borner(3.75/(tanDemiFov*camera.aspect),13,26):13;distLoin=distProche*(portrait?1.6:2.6);const half=portrait?tanDemiFov:Math.min(tanDemiFov*camera.aspect/Math.cos(roulis),tanDemiFov/Math.sin(roulis));
demiChamp=half;echelleMin=2*distLoin*half/(portrait?1.25:1.5)/tBigBang;distGrosPlan=Math.max(telephone?5:4.5,1.35/(tanDemiFov*Math.min(1,camera.aspect)));
zLogCible=all?Math.log(echelleMin):borner(zLogCible,Math.log(echelleMin)-RECUL_MAX,Math.log(ECHELLE_MAX));if(all)zLog=zLogCible;
telephone?camera.setViewOffset(largeur,hauteur,0,hauteur*.11,largeur,hauteur):camera.clearViewOffset();camera.updateProjectionMatrix()};
let densite=Math.min(devicePixelRatio||1,2);rendu.setPixelRatio(densite);
const bornerTemps=(t,s)=>{const a=tanDemiFov*camera.aspect,m=(.4+.45*recul)*distBase*(portrait?tanDemiFov:a+(demiChamp-a)*recul)/s;return borner(t,Math.min(tBigBang/2,m),Math.max(tBigBang/2,tBigBang-m))};
// piles stables : chaque pièce a un seuil d'échelle fixe (o.rv, calculé dans build) ; zoomer ne fait qu'ajouter des pièces, dézoomer les retire dans l'ordre inverse
const memeFil=(a,b)=>a.l===b.l&&a.sp===b.sp;
const empiler=s=>{const V=[];for(const o of pieces){o.cnt=0;o.rep=-1;o.vis=o.ok&&s>=o.rv}if(choix>=0&&pieces[choix].ok)pieces[choix].vis=true;for(let i=0;i<nbPieces;i++)if(pieces[i].vis)V.push(i);
for(let i=0;i<nbPieces;i++){const o=pieces[i];if(!o.ok||o.vis)continue;let b=-1,m=1e99;for(const k of V)if(memeFil(pieces[k],o)){const d=Math.abs(pieces[k].ya-o.ya);if(d<m){m=d;b=k}}if(b>=0){pieces[b].cnt++;o.rep=b}}};
// survol à la souris : la pièce s'éclaire et son titre s'affiche, sans changer la sélection
let survol=-1,minuterieApercu=0,apercuX=0,apercuY=0;const apercu=(h,x,y)=>{const t=$('tt');if(h>=0&&zoneFiche&&x>=zoneFiche[0]&&x<=zoneFiche[2]&&y>=zoneFiche[1]&&y<=zoneFiche[3])h=-1;if(h<0){survol=-1;clearTimeout(minuterieApercu);t.hidden=true;return}
if(h!==survol){survol=h;const o=pieces[h],a=articles[o.e[2]],v=a&&illustrationsPretes.get(a);t.classList.toggle('im',!!v);t.innerHTML=(v?`<img alt="" src="${v.ou}">`:'')+`<span><i>${o.e[0]}</i> ${o.e[2]}`+(o.cnt?` <b>+ ${o.cnt}</b>`:'')+(v?`<em>${o.e[3]}</em>`:'')+'</span>';t.hidden=false;clearTimeout(minuterieApercu);
// image pas encore en cache : on la demande si le survol dure un peu (évite de solliciter Wikipédia à chaque pièce frôlée)
if(a&&!v)minuterieApercu=setTimeout(()=>illustration(o.e[2]).then(v=>{if(v&&survol===h){survol=-2;apercu(h,apercuX,apercuY)}}),250)}
apercuX=x;apercuY=y;const w=t.offsetWidth,hh=t.offsetHeight;
// aperçu illustré : rangé à gauche de la pièce survolée, c'est-à-dire du pointeur (à droite s'il n'y a pas la place), centré sur elle
if(t.classList.contains('im')){let l=x-56-w;if(l<8)l=x+56;t.style.transform=`translate(${borner(l,8,largeur-w-8)|0}px,${borner(y-hh/2,72,hauteur-hauteurDock-hh-8)|0}px)`;return}
let ty=y-hh-16;if(ty<8)ty=y+24;t.style.transform=`translate(${borner(x+14,8,largeur-w-8)|0}px,${borner(ty,8,hauteur-hh-8)|0}px)`};
const echapper=t=>t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const ajouterImage=v=>{const c=$('cd');c.classList.add('im');c.querySelector('.cx').insertAdjacentHTML('afterbegin','<i class="ph"></i>');c.querySelector('.sm').insertAdjacentHTML('afterend',`<a class="cr" href="${echapper(v.cr.u)}" target="_blank" rel="noopener" title="${echapper(`Image : ${v.cr.a}, ${v.cr.l}`)}">Image : ${echapper(v.cr.a)}, ${echapper(v.cr.l)}</a>`);{const es=t=>t.replace(/&/g,'&amp;').replace(/</g,'&lt;'),cut=(t,n)=>t.length>n?(t.slice(0,n).replace(/[^.!?]*$/,'')||t.slice(0,n)+'…'):t,src=telephone?cut(v.x||'',320):cut(v.x2||v.x||'',1500);
if(src){const ps=src.split(/\n+/).filter(Boolean).map(p=>`<p>${es(p)}</p>`).join('');c.querySelector('.cx').insertAdjacentHTML('beforeend',`<div class="wk"><div class="wt">${ps}</div>${v.u?`<a href="${es(v.u)}" target="_blank" rel="noopener">Lire l'article sur Wikipédia</a>`:''}</div>`)}}fumee.v=v;relancerFumee()};
const remplirFiche=()=>{const i=choix,{e,cnt}=pieces[i];ficheNb=cnt;const c=$('cd');c.classList.remove('im');c.classList.toggle('mi',ficheReduite&&!telephone);fumee.v=null;c.querySelector('.cr')?.remove();c.querySelector('.cx').innerHTML=`<button class="mb" type="button" aria-pressed="${ficheReduite}" aria-label="${ficheReduite?'Agrandir':'Réduire'} la fiche"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ficheReduite?'M6 12h12M12 6v12':'M6 12h12'}"/></svg></button><button class="xb" type="button" aria-label="Fermer la fiche (Échap)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button><div class="t"><span>${cnt?`<em title="${tactile?'Touchez':'Cliquez'} la pièce pour ouvrir la pile">+ ${cnt} ici</em> `:''}${rang[i]+1} / ${nbPieces}</span></div><b>${e[0]} <span>${CATEGORIES[e[1]]}</span></b><h2>${e[2]}</h2><p>${e[3]}</p><span class="mo">Lire la suite</span>`;ficheDe=i;const a=articles[e[2]];if(!a)return;const v=illustrationsPretes.get(a);if(v)ajouterImage(v);else illustration(e[2]).then(v=>{if(v&&ficheDe===i&&choix===i)ajouterImage(v)})};
const choisir=i=>{if(i===choix)return;choix=i;aEmpiler=true;if(i<0){$('cd').hidden=true;$('cd').classList.remove('on','ev','sp');fumee.st='off';fumee.o=null;grosPlanCible=0;return}$('cd').hidden=false;illustration(pieces[i].e[2]).then(()=>prechargerVoisines(i));};
// préchargement : une fois la fiche servie, les 2 pièces affichées de part et d'autre (ordre chronologique) sont préparées une à une, au repos du navigateur ;
// déjà dans IndexedDB, elles ne coûtent qu'une lecture locale. Pas de préchargement si l'utilisateur a demandé à économiser les données.
let prechargement=0;const prechargerVoisines=i=>{const n=++prechargement;if(/** @type {any} */(navigator).connection?.saveData)return;const k=rang[i],liste=[];for(const d of[1,-1,2,-2]){let m=k,c=0;while(c<Math.abs(d)){m+=Math.sign(d);if(m<0||m>=ordre.length)break;if(pieces[ordre[m]].ok)c++}if(c===Math.abs(d))liste.push(ordre[m])}
const suivante=()=>{if(n!==prechargement||!liste.length)return;const j=/** @type {number} */(liste.shift());const f=()=>illustration(pieces[j].e[2]).then(suivante);self.requestIdleCallback?requestIdleCallback(f,{timeout:1500}):setTimeout(f,300)};suivante()};
const interrompre=()=>{vol=null;if(!aideVue){aideVue=true;$('hn').hidden=true}};
// vol vers (u1 : temps déformé, z1 : log de l'échelle) le long du chemin « optimal » de van Wijk & Nuij (2003) :
// pour aller loin, on dézoome puis on rezoome, au lieu de faire défiler la scène à toute vitesse. VW = largeur visible (unités 3D)
let vol=null,largeurVue=30;const cheminOptimal=(u1,z1)=>{vol=null;const u0=tCentre,w0=largeurVue/Math.exp(zLog),w1=largeurVue/Math.exp(z1),d=Math.abs(u1-u0),Rh=1.4,R2=Rh*Rh;let S,uf,wf;
if(d<1e-6*Math.max(w0,w1)){const k=w1<w0?-1:1;S=Math.abs(Math.log(w1/w0))/Rh;uf=()=>u0;wf=v=>w0*Math.exp(k*Rh*v)}
else{const b=(wi,g)=>(w1*w1-w0*w0+g*R2*R2*d*d)/(2*wi*R2*d),r0=-Math.asinh(b(w0,1)),r1=-Math.asinh(b(w1,-1)),sg=Math.sign(u1-u0),c0=Math.cosh(r0),s0=Math.sinh(r0);
S=(r1-r0)/Rh;uf=v=>u0+sg*(w0/R2)*(c0*Math.tanh(Rh*v+r0)-s0);wf=v=>w0*c0/Math.cosh(Rh*v+r0)}
if(calme||!(S>.05)||!isFinite(S)){tCible=u1;zLogCible=z1;return}vol={t0:performance.now(),t:0,dur:borner(.18+S*.22,.25,1.6),S,uf,wf,u1,z1}};
const plusProcheVisible=()=>{let b=-1,m=1e99;for(let i=0;i<nbPieces;i++)if(pieces[i].vis){const d=Math.abs(pieces[i].wx)+(choix>=0&&!memeFil(pieces[i],pieces[choix])?3:0);if(d<m){m=d;b=i}}return b};
// rail : on avance de pièce en pièce ; entre deux pièces, l'échelle s'adapte pour que le fil défile à vitesse constante à l'écran
const PAS_RAIL=16,rail={on:false,p:0,t:null,v:0,hold:0};let railPieces=[],railZoom=[],railTables=[],railPlancher=[],indexRail=new Map(),decalZoom=0;
const profilZoom=(k,f)=>{const L=railZoom[k]+(railZoom[k+1]-railZoom[k])*f;return L-Math.sin(Math.PI*f)*Math.max(0,L-railPlancher[k])};
const construire=()=>{{const sn=[];for(const i of priorite){const o=pieces[i];if(!o.ok){o.rv=1e9;continue}let m=1e99;for(const k of sn)if(memeFil(pieces[k],o))m=Math.min(m,Math.abs(pieces[k].ya-o.ya));o.rv=m>=1e99?0:ECART/Math.max(m,1e-9);sn.push(i)}}
railPieces=ordre.filter(i=>pieces[i].ok);const m=railPieces.length;indexRail=new Map(railPieces.map((i,k)=>[i,k]));rail.on=false;
const lg=v=>Math.min(Math.log(ECHELLE_MAX),Math.log(v>0&&isFinite(v)?v:1e-9)),HD=[];
const R0=railPieces.map((i,k)=>{const o=pieces[i],ds=[];let same=1e99;for(let j=Math.max(0,k-6);j<Math.min(m,k+7);j++)if(j!==k){const q=pieces[railPieces[j]],d=Math.abs(q.ya-o.ya);if(d>0)ds.push(d);if(q.l===o.l)same=Math.min(same,d)}
ds.sort((a,b)=>a-b);HD[k]=lg(1.05*ECART/same);return lg(Math.max(1.2*ECART/same,3/(ds[1]||ds[0]||1e9)))});
// lissage : moyenne sur les voisines (pas de « pompage » d'une pièce à l'autre), sans descendre sous l'échelle qui sépare les voisines d'un même fil
railZoom=R0.map((_,k)=>{let a=0,c=0,h=-99;for(let j=Math.max(0,k-4);j<=Math.min(m-1,k+4);j++){a+=R0[j];c++;if(Math.abs(j-k)<=2)h=Math.max(h,HD[j])}return Math.max(h,a/c)});
railPlancher=[];railTables=[];for(let k=0;k<m-1;k++){const D=pieces[railPieces[k]].ya-pieces[railPieces[k+1]].ya;railPlancher[k]=D>0?Math.log(4/D):1e9;const T=new Float64Array(PAS_RAIL+1);let pv=Math.exp(-profilZoom(k,0));
for(let j=1;j<=PAS_RAIL;j++){const c=Math.exp(-profilZoom(k,j/PAS_RAIL));T[j]=T[j-1]+(pv+c)/2;pv=c}for(let j=1;j<=PAS_RAIL;j++)T[j]/=T[PAS_RAIL]||1;railTables[k]=T}
$('rl').innerHTML=epoques.map((r,j)=>`<i style="flex:${railPieces.filter(i=>pieces[i].j===j).length} 0 0;background:${COULEURS_EPOQUES[j]}"></i>`).join('')+'<u></u><b></b>'};
const situer=t=>{const m=railPieces.length;if(m<2||t>=pieces[railPieces[0]].ya)return 0;if(t<=pieces[railPieces[m-1]].ya)return m-1;let lo=0,hi=m-1;while(hi-lo>1){const md=lo+hi>>1;pieces[railPieces[md]].ya>=t?lo=md:hi=md}
const t0=pieces[railPieces[lo]].ya,D=t0-pieces[railPieces[hi]].ya;if(!(D>0))return lo;const T=railTables[lo],u=(t0-t)/D;let j=0;while(j<PAS_RAIL-1&&T[j+1]<u)j++;return lo+(j+(u-T[j])/((T[j+1]-T[j])||1))/PAS_RAIL};
const appliquerRail=()=>{const m=railPieces.length;if(!m)return;rail.p=borner(rail.p,0,m-1);const k=Math.min(Math.floor(rail.p),m-2),f=rail.p-k;
if(k<0){tCible=tCentre=pieces[railPieces[0]].ya;zLogCible=railZoom[0]+decalZoom}else{const t0=pieces[railPieces[k]].ya,D=t0-pieces[railPieces[k+1]].ya,T=railTables[k],x=f*PAS_RAIL,j=Math.min(PAS_RAIL-1,Math.floor(x));tCible=tCentre=t0-D*(T[j]+(T[j+1]-T[j])*(x-j));zLogCible=profilZoom(k,f)+decalZoom}
zLogCible=borner(zLogCible,Math.log(echelleMin),Math.log(ECHELLE_MAX));ancre=null;enVol=false;choisir(railPieces[Math.round(rail.p)])};
const lancerRail=()=>{const m=railPieces.length;if(!m)return false;if(rail.on)return true;const ix=choix>=0?indexRail.get(choix):null;
const p=ix!=null&&Math.abs(pieces[choix].ya-tCentre)*Math.exp(zLog)<1?ix:situer(tCentre),k=Math.min(Math.floor(p),m-2);
rail.p=p;rail.v=0;rail.t=null;rail.on=true;decalZoom=recul>.5||k<0?0:zLogCible-profilZoom(k,p-k);return true};
// aller à une pièce : l'échelle s'ajuste pour que ses voisines soient à quelques pièces de distance
// fly(i, près) : vol jusqu'à la pièce i ; avec près, on ne dézoome pas si l'on est déjà plus proche que nécessaire
const volerVers=(i,near)=>{if(i<0)return;interrompre();ancre=null;rail.on=false;decalZoom=0;elan=0;const k=indexRail.get(i);let z=borner(k!=null?railZoom[k]:0,Math.log(echelleMin),Math.log(ECHELLE_MAX));if(near)z=Math.max(z,zLogCible);cheminOptimal(pieces[i].ya,z);enVol=true;choisir(i)};
// changer de fil (↑ ↓) ou avancer dans le même fil (Maj + ← →)
// le fil visé doit exister à cette date : trois fils après l'agriculture, fil « Espèces » entre la première et la dernière espèce
// ← → : pièce suivante du même fil (keep : rester en gros plan)
const voisine=(g,keep)=>{interrompre();if(choix<0){const i=plusProcheVisible();if(i>=0)volerVers(i);return}const o=pieces[choix],k=rang[choix];for(let j=k+g;j>=0&&j<nbPieces;j+=g){const i=ordre[j];if(pieces[i].ok&&memeFil(pieces[i],o)){if(!keep)grosPlanCible=0;volerVers(i);return}}};
const pasChrono=g=>{interrompre();const on=rail.on;if(!lancerRail())return;rail.t=borner(Math.round(on&&rail.t!=null?rail.t:rail.p)+(choix<0?0:g),0,railPieces.length-1);rail.v=0};
const vTmp=new T.Vector3(),vTmp2=new T.Vector3(),versEcran=v=>(vTmp.copy(v).project(camera),[(vTmp.x+1)*largeur/2,(1-vTmp.y)*hauteur/2,vTmp.z]);
const rayon=new T.Raycaster(),ndc=new T.Vector2();
const abscisseSous=(px,py)=>{ndc.set(px/largeur*2-1,1-py/hauteur*2);rayon.setFromCamera(ndc,camera);const o=rayon.ray.origin,d=rayon.ray.direction,t=-o.z/d.z;return t>0&&isFinite(t)?o.x+d.x*t:null};
const pieceSous=(px,py,tol)=>{if(choix>=0&&pieces[choix].rp&&Math.hypot(pieces[choix].sx-px,pieces[choix].sy-py)<pieces[choix].rp+8)return choix;if(grosPlanCible)return-1;
let b=-1,m=1e9;for(let i=0;i<nbPieces;i++){const q=pieces[i];if(!q.vis||!q.rp)continue;const dd=Math.hypot(q.sx-px,q.sy-py)-q.rp;if(dd<Math.max(6,tol*.6)&&dd<m){m=dd;b=i}}return b};
const zoomer=(k,px,py)=>{interrompre();rail.on=false;elan=0;enVol=false;if(grosPlanCible){if(k>1)grosPlanCible=0;return}
const lo=Math.log(echelleMin)-RECUL_MAX,hi=Math.log(ECHELLE_MAX);if(k<1&&zLogCible>=hi-1e-6){const i=choix>=0&&pieces[choix].vis?choix:plusProcheVisible();if(i>=0){choisir(i);tCible=pieces[i].ya;grosPlanCible=1;ancre=null}return}
zLogCible=borner(zLogCible-Math.log(k),lo,hi);if(px==null&&choix>=0)tCible=pieces[choix].ya;const xw=px==null?null:abscisseSous(px,py);ancre=xw==null?null:{t:tCentre-xw/Math.exp(zLog),px,py}};
const ouvrirPile=h=>{let lo=pieces[h].ya,hi=lo,rv=0;for(const o of pieces)if(o.rep===h){lo=Math.min(lo,o.ya);hi=Math.max(hi,o.ya);rv=Math.max(rv,o.rv)}
tCible=(lo+hi)/2;zLogCible=borner(Math.max(zLogCible+.7,Math.log(rv*1.05),Math.log((portrait?.8*distProche*tanDemiFov:13*tanDemiFov*camera.aspect)/Math.max(hi-lo,.4))),Math.log(echelleMin),Math.log(ECHELLE_MAX));ancre=null;elan=0;interrompre();choisir(h)};
// gestes
const pointeurs=new Map();let deplace=0,pincement=0,dernierMvt=0,geste=null;
// au doigt : un geste le long du fil fait défiler le temps (bref et net = une pièce du même fil) ; un geste en travers change de fil
const axesEcran=()=>{const a=versEcran(vTmp2.set(-.5,0,0)),b=versEcran(vTmp2.set(.5,0,0)),c=versEcran(vTmp2.set(0,-.5,0)),d=versEcran(vTmp2.set(0,.5,0)),u=[b[0]-a[0],b[1]-a[1]],v=[d[0]-c[0],d[1]-c[1]],lu=Math.hypot(...u)||1,lv=Math.hypot(...v)||1;return[u[0]/lu,u[1]/lu,v[0]/lv,v[1]/lv]};
const defiler=(dx,dy)=>{rail.on=false;const a=versEcran(vTmp2.set(-.5,0,0)),b=versEcran(vTmp2.set(.5,0,0)),ux=b[0]-a[0],uy=b[1]-a[1],l=Math.max(ux*ux+uy*uy,30),d=-(dx*ux+dy*uy)/l,s=Math.exp(zLog);tCentre=tCible=bornerTemps(tCentre-d/s,s);ancre=null;enVol=false;return d};
// gros plan : glisser d'environ 100 px passe à la pièce voisine du même fil
let cumulGrosPlan=0;const glisserGrosPlan=(dx,dy)=>{const a=versEcran(vTmp2.set(-.5,0,0)),b=versEcran(vTmp2.set(.5,0,0)),ux=b[0]-a[0],uy=b[1]-a[1];cumulGrosPlan+=-(dx*ux+dy*uy)/(Math.hypot(ux,uy)||1)/(telephone?95:120);if(Math.abs(cumulGrosPlan)>=1){const g=Math.sign(cumulGrosPlan);cumulGrosPlan=0;voisine(g,1)}};
canevas.addEventListener('pointerdown',e=>{apercu(-1);vol=null;try{canevas.setPointerCapture(e.pointerId)}catch(_){}tactile=e.pointerType!=='mouse';if(!pointeurs.size){deplace=0;cumulGrosPlan=0;geste=tactile?{t:performance.now(),a:0,p:0,d:0,m:null,ax:axesEcran()}:null}apercu(-1);pointeurs.set(e.pointerId,[e.clientX,e.clientY]);rail.v=0;elan=0;if(pointeurs.size===2){const[a,b]=[...pointeurs.values()];pincement=Math.hypot(a[0]-b[0],a[1]-b[1]);deplace=99;geste=null}canevas.classList.add('g')});
canevas.addEventListener('pointermove',e=>{const p=pointeurs.get(e.pointerId);
if(!p){if(e.pointerType==='mouse'){tactile=false;souris=[e.clientX,e.clientY];apresMolette=false;const h=pieceSous(e.clientX,e.clientY,14);canevas.classList.toggle('p',h>=0);apercu(grosPlanCible||h===choix?-1:h,e.clientX,e.clientY)}return}
const dx=e.clientX-p[0],dy=e.clientY-p[1];pointeurs.set(e.pointerId,[e.clientX,e.clientY]);
if(pointeurs.size===2){const[a,b]=[...pointeurs.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pincement>0&&d>0)zoomer(pincement/d,(a[0]+b[0])/2,(a[1]+b[1])/2);pincement=d;return}
deplace+=Math.hypot(dx,dy);if(geste&&!grosPlanCible){const x=geste.ax;geste.a+=dx*x[0]+dy*x[1];geste.p+=dx*x[2]+dy*x[3];if(!geste.m&&deplace>10)geste.m='t'}
if(deplace>6){interrompre();const t=performance.now();if(grosPlanCible)glisserGrosPlan(dx,dy);else{const d=defiler(dx,dy);if(geste)geste.d+=d;elan=d/Math.max(8,t-dernierMvt)*16;aimanter=1}dernierMvt=t}});
const relacher=e=>{const was=pointeurs.delete(e.pointerId);if(!pointeurs.size)canevas.classList.remove('g');if(!was||e.type==='pointercancel')return;
if(geste&&!grosPlanCible&&deplace>6){const g=geste;geste=null;if(g.m==='t'&&performance.now()-g.t<300&&Math.abs(g.a)>24&&Math.abs(g.a)<240&&choix>=0){elan=0;aimanter=0;voisine(Math.sign(g.d)||1,0);return}}geste=null;
if(deplace<=6){const lb=zonesCliquables.find(q=>e.clientX>q[0]&&e.clientX<q[2]&&e.clientY>q[1]-8&&e.clientY<q[3]+8);if(lb){lb[4].click();return}
const h=pieceSous(e.clientX,e.clientY,tactile?34:14);
if(h<0){if(grosPlanCible)grosPlanCible=0;else choisir(-1)}else if(grosPlanCible&&h===choix)grosPlanCible=0;else if(pieces[h].cnt&&h===choix)ouvrirPile(h);else if(h!==choix||Math.abs(pieces[h].wx)>1.5){grosPlanCible=0;volerVers(h,true)}else{interrompre();grosPlanCible=1;rail.on=false;tCible=pieces[h].ya;ancre=null}}
else if(performance.now()-dernierMvt>60){rail.v=0;elan=0}};
canevas.addEventListener('pointerup',relacher);canevas.addEventListener('pointercancel',relacher);
// molette : avancer dans le temps (vers le bas = vers aujourd'hui) : un cran de souris = une pièce, pavé tactile = défilement continu
// Ctrl + molette, pincement du pavé tactile, ou molette en vue d'ensemble (rien à faire défiler) : zoom
let cumulMolette=0,derniereMolette=0;canevas.addEventListener('wheel',e=>{e.preventDefault();const u=e.deltaMode===1?18:e.deltaMode===2?300:1;
if(e.ctrlKey||e.metaKey||recul>.9&&!grosPlanCible){apresMolette=true;const y=e.deltaY*u;zoomer(Math.exp(borner(y,-240,240)*(e.ctrlKey&&Math.abs(y)<40?.012:.0035)),e.clientX,e.clientY);return}
interrompre();const d=(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*u;
apercu(-1);if(e.deltaMode||Math.abs(d)>=40){voisine(Math.sign(d),grosPlanCible);return}
if(grosPlanCible){const t=performance.now();if(t-derniereMolette>400)cumulMolette=0;derniereMolette=t;cumulMolette+=d;if(Math.abs(cumulMolette)>=60){voisine(Math.sign(cumulMolette),1);cumulMolette=0}return}
rail.on=false;ancre=null;aimanter=1;tCible=bornerTemps(tCible-d*distCam*.0025/Math.exp(zLog),Math.exp(zLog))},{passive:false});
{const el=$('rl'),go=e=>{const q=el.getBoundingClientRect();if(!railPieces.length)return;interrompre();grosPlanCible=0;decalZoom=0;rail.on=true;rail.t=null;rail.v=0;rail.hold=performance.now()+250;rail.p=borner((e.clientX-q.left)/q.width,0,1)*(railPieces.length-1);appliquerRail()};
el.addEventListener('pointerdown',e=>{try{el.setPointerCapture(e.pointerId)}catch(_){}el.dataset.d=1;go(e)});el.addEventListener('pointermove',e=>{if(el.dataset.d)go(e)});
for(const t of['pointerup','pointercancel'])el.addEventListener(t,()=>{delete el.dataset.d;rail.hold=0})}
canevas.addEventListener('pointerleave',()=>{souris=null;apresMolette=false;apercu(-1)});
// la souris passe sur un autre élément de la page, ou sort de la fenêtre : l'aperçu se ferme
addEventListener('pointermove',e=>{if(e.target!==canevas&&survol!==-1){souris=null;apercu(-1)}},{passive:true});document.documentElement.addEventListener('mouseleave',()=>{souris=null;apercu(-1)});addEventListener('blur',()=>{souris=null;apercu(-1)});
const toutVoir=()=>{vol=null;zLogCible=Math.log(echelleMin);grosPlanCible=0;ancre=null;rail.on=false;enVol=false};
addEventListener('keydown',e=>{if(!document.body.classList.contains('d3')||/INPUT/.test(/** @type {HTMLElement} */(e.target).tagName)||e.metaKey||e.ctrlKey)return;const sh=e.shiftKey,a={ArrowRight:()=>sh?pasChrono(1):voisine(1,grosPlanCible),ArrowLeft:()=>sh?pasChrono(-1):voisine(-1,grosPlanCible),'+':()=>zoomer(.4),'=':()=>zoomer(.4),'-':()=>zoomer(2.5),Escape:()=>grosPlanCible?grosPlanCible=0:choix>=0?choisir(-1):toutVoir(),Home:()=>volerVers(ordre[0]),PageDown:()=>allerEpoque((epoqueCourante<0?0:epoqueCourante)+1),PageUp:()=>allerEpoque((epoqueCourante<0?0:epoqueCourante)-1),End:()=>volerVers(ordre[nbPieces-1])}[e.key];if(a){e.preventDefault();a()}});
$('cd').addEventListener('click',e=>{if(e.target.closest('.xb')){e.stopPropagation();choisir(-1);canevas.focus()}
else if(e.target.closest('.mb')){e.stopPropagation();ficheReduite=!ficheReduite;try{localStorage.setItem('frise-fiche',ficheReduite?'mini':'')}catch(_){}$('cd').classList.toggle('mi',ficheReduite);const b=$('cd').querySelector('.mb');b.setAttribute('aria-pressed',ficheReduite);b.setAttribute('aria-label',(ficheReduite?'Agrandir':'Réduire')+' la fiche');b.querySelector('path').setAttribute('d',ficheReduite?'M6 12h12M12 6v12':'M6 12h12')}});
{const c=$('cd');let d0=null;c.addEventListener('pointerdown',e=>{if(!telephone)return;d0=[e.clientX,e.clientY];try{c.setPointerCapture(e.pointerId)}catch(_){}});
c.addEventListener('pointerup',e=>{if(!telephone||!d0)return;if(e.target.closest('a,button')){d0=null;return}const dx=e.clientX-d0[0],dy=e.clientY-d0[1];d0=null;interrompre();
if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy))voisine(dx<0?1:-1,grosPlanCible);else if(dy<-30)c.classList.add('x');else if(dy>30)c.classList.remove('x');else c.classList.toggle('x')});
c.addEventListener('pointercancel',()=>d0=null)}setTimeout(interrompre,12000);
$('pv').onclick=()=>voisine(-1,grosPlanCible);$('nx').onclick=()=>voisine(1,grosPlanCible);$('zi').onclick=()=>zoomer(.25);$('zo').onclick=()=>zoomer(4);$('al').onclick=toutVoir;
$('hn').textContent=tactile?'Glissez le long du fil pour parcourir le temps, d\'un coup sec pour passer à la pièce suivante. Pincez pour zoomer. Tirez la fiche vers le haut pour la lire.':'Glissez ou tournez la molette pour avancer, Ctrl + molette pour zoomer, ← → ou ‹ › passent à la pièce voisine, Maj + ← → suivent l\'ordre chronologique, Page préc. / suiv. sautent d\'une époque à l\'autre.';
// filtre cliqué (catégorie ou thème) : vol jusqu'au cadrage qui montre toutes les pièces retenues ; recherche : vol vers la première trouvée
/** @param {string} q @param {boolean} [cadrer] */
const surFiltre=(q,cadrer)=>{pieces.forEach((o,i)=>o.ok=!lignesListe[i][0].hidden);construire();aEmpiler=true;if(choix>=0&&!pieces[choix].ok)choisir(-1);if(q){const i=ordre.find(i=>pieces[i].ok);if(i!=null){grosPlanCible=0;volerVers(i)}}else if(cadrer&&enCours)cadrerFiltre()};
const cadrerFiltre=()=>{const r=pieces.filter(o=>o.ok);if(!r.length)return;let A=-Infinity,Z=Infinity;for(const o of r){A=Math.max(A,o.ya);Z=Math.min(Z,o.ya)}
if(r.length===1)return volerVers(pieces.indexOf(r[0]));interrompre();grosPlanCible=0;ancre=null;rail.on=false;enVol=false;elan=0;choisir(-1);
cheminOptimal((A+Z)/2,borner(Math.log((portrait?1.5*distProche*tanDemiFov:1.5*13*tanDemiFov*camera.aspect)/((A-Z)*1.25)),Math.log(echelleMin),Math.log(ECHELLE_MAX)))};
$('eras').innerHTML=epoques.map((r,j)=>`<button style="--k:${COULEURS_EPOQUES[j]}">${r.n.replace(' et Antiquité','')}</button>`).join('');
const etiquettesEpoques=[...$('eras').children].map((b,j)=>{const o={b,j,A:tEpoques[j],Z:j<9?tEpoques[j+1]:-1,w:b.offsetWidth||120};b.onclick=()=>allerEpoque(j);return o});
// aller à une époque : vol vers son milieu, à l'échelle qui la montre en entier
const allerEpoque=j=>{if(j<0||j>9)return;const o=etiquettesEpoques[j];interrompre();grosPlanCible=0;ancre=null;rail.on=false;enVol=false;elan=0;choisir(-1);cheminOptimal((o.A+o.Z)/2,borner(Math.log((portrait?1.5*distProche*tanDemiFov:1.5*13*tanDemiFov*camera.aspect)/(o.A-o.Z)),Math.log(echelleMin),Math.log(ECHELLE_MAX)))};
const majBoutonEchelle=()=>$('sc').textContent='Échelle : '+MODES_ECHELLE[modeEchelle][1];majBoutonEchelle();
$('sc').onclick=()=>{interrompre();const k=choix;modeEchelle=(modeEchelle+1)%3;puissance=MODES_ECHELLE[modeEchelle][0];try{localStorage.setItem('frise-echelle',''+modeEchelle)}catch(_){}const keep=restaurer(borner(tCentre,0,tBigBang));deformerTout();etiquettesEpoques.forEach(o=>{o.A=tEpoques[o.j];o.Z=o.j<9?tEpoques[o.j+1]:-1});construire();aEmpiler=true;rail.on=false;elan=0;ancre=null;redimensionner();
if(k>=0){grosPlanCible=0;volerVers(k);tCentre=tCible;zLog=zLogCible}else{const wasFar=recul>.9;zLogCible=zLog=wasFar?Math.log(echelleMin):borner(zLog,Math.log(echelleMin),Math.log(ECHELLE_MAX));tCentre=tCible=wasFar?tBigBang/2:bornerTemps(deformer(keep),Math.exp(zLog))}majBoutonEchelle()};
construire();const repereRail=()=>$('rl').lastChild;
$('bd').innerHTML='<span></span>'.repeat(14);const pastilles=[...$('bd').children];
$('tl').innerHTML='<span></span>'.repeat(9);const titres=[...$('tl').children];
// boucle
const vHaut=new T.Vector3(),vAvant=new T.Vector3(),vVersCamera=new T.Vector3(),vCible=new T.Vector3(),vDroite=new T.Vector3();
let verifSurvol=0,decalVue=0,ficheReduite=localStorage.getItem('frise-fiche')==='mini',cleDock='',hauteurDock=112,zoneFiche=null,poseDepuis=0,ficheDe=-1,aimanter=0,derniereImage=0,cumulLent=0,nbImages=0,texteEtendue='',decalPortrait=.04,epoqueCourante=-1,epoqueTitree=-1,tPrecedent=0;const CL=$('cl');
let enCours=false;
const boucle=now=>{if(!enCours)return;requestAnimationFrame(boucle);const dt=borner((now-derniereImage)/1000||.016,.001,.05),raw=now-derniereImage;derniereImage=now;
if(!document.hidden&&raw<500){cumulLent+=raw;if(++nbImages===50){if(cumulLent/50>30&&densite>1){densite=Math.max(1,densite-.5);rendu.setPixelRatio(densite);redimensionner()}cumulLent=nbImages=0}}
const ez=calme?1:1-Math.exp(-dt*9);
if(rail.on&&!pointeurs.size&&!$('rl').dataset.d&&now>rail.hold){const m=railPieces.length-1;if(rail.t==null){if(Math.abs(rail.v)>.012&&rail.p>0&&rail.p<m){rail.p+=rail.v*dt*60;rail.v*=Math.exp(-dt*3.5)}else rail.t=borner(Math.round(rail.p),0,m)}
if(rail.t!=null){rail.p+=(rail.t-rail.p)*(calme?1:1-Math.exp(-dt*10));if(Math.abs(rail.t-rail.p)<.004){rail.p=rail.t;appliquerRail();rail.on=false}}if(rail.on)appliquerRail()}
if(!pointeurs.size&&!rail.on){if(Math.abs(elan)>.002){tCentre=tCible=bornerTemps(tCentre-elan/Math.exp(zLog),Math.exp(zLog));elan*=Math.exp(-dt*4);if(tactile&&!grosPlanCible)choisir(plusProcheVisible())}
else if(aimanter&&Math.abs(tCible-tCentre)*Math.exp(zLog)<.05){aimanter=0;elan=0;const i=plusProcheVisible();if(i>=0&&Math.abs(pieces[i].wx)<5){tCible=pieces[i].ya;choisir(i)}}}
{const k=rail.on?rail.p:choix>=0?indexRail.get(choix):situer(tCentre);if(k!=null&&railPieces.length>1)repereRail().style.left=(k/(railPieces.length-1)*100).toFixed(2)+'%'}
if(vol){vol.t=(performance.now()-vol.t0)/1e3;// horloge réelle : même durée sur un appareil lent
const v=lisser(vol.t/vol.dur)*vol.S;if(vol.t>=vol.dur){tCentre=tCible=vol.u1;zLog=zLogCible=vol.z1;vol=null}else{tCentre=tCible=vol.uf(v);zLog=zLogCible=Math.max(Math.log(echelleMin)-RECUL_MAX,Math.log(largeurVue/vol.wf(v)))}}
zLog+=(zLogCible-zLog)*ez;if(Math.abs(zLogCible-zLog)<2e-4){zLog=zLogCible;enVol=false}grosPlan+=(grosPlanCible-grosPlan)*ez;
const sR=Math.exp(zLog),s=Math.max(sR,echelleMin);distBase=borner(distLoin*echelleMin/sR,distProche,distLoin*2);recul=lisser((Math.min(distBase,distLoin)-distProche)/(distLoin-distProche));
const clS=choix>=0?lisser(grosPlan):0;distCam=distBase+(distGrosPlan-distBase)*clS;
tCible=bornerTemps(tCible,s);tCentre+=(tCible-tCentre)*ez;
{const d=borner((tCentre-tPrecedent)*s,-3,3);tPrecedent=tCentre;uniformsEtoiles.uSh.value+=d;uniformsCiel.uS.value=uniformsEtoiles.uSh.value*.002;uniformsEtoiles.uPR.value=densite;if(!calme)uniformsEtoiles.uT.value=now/1000}
decalVue+=((choix>=0&&!telephone?(ficheReduite?-.1:-.24)*(1-recul):0)-decalVue)*ez;if(!telephone&&!portrait)camera.setViewOffset(largeur,hauteur,largeur*(decalVue+(largeur<1100?.19*clS:0)),0,largeur,hauteur);
if(portrait){decalPortrait+=((choix>=0?.17:.07)-decalPortrait)*ez;camera.setViewOffset(largeur,hauteur,0,hauteur*decalPortrait,largeur,hauteur)}
portrait?vVersCamera.set(-.8,0,1).normalize():vVersCamera.set(-.95+.6*recul,.34-.06*recul,1).normalize();
const sc=1+Math.max(0,distCam-distProche+1)*.034;
// cadrage fixe : milieu des fils présents à cette date (ne suit plus le fil de la pièce choisie)
cadreY+=(0-cadreY)*ez;vCible.set(0,portrait?cadreY*(1-recul):((choix>=0?cadreY+(pieces[choix].y-cadreY)*.85:cadreY)+(choix>=0&&telephone?2:0))*(1-recul),0);
if(choix>=0)vCible.lerp(pieces[choix].p,clS*lisser(pieces[choix].a));
camera.position.copy(vCible).addScaledVector(vVersCamera,distCam);camera.up.set(0,1,0);camera.lookAt(vCible);camera.rotateZ(portrait?Math.PI/2:-roulis*recul);camera.updateMatrixWorld();
if(ancre){const xw=abscisseSous(ancre.px,ancre.py);if(xw!=null&&!pointeurs.size||xw!=null&&pointeurs.size===2)tCentre=tCible=bornerTemps(ancre.t+xw/s,s);if(zLog===zLogCible)ancre=null}
vHaut.set(0,1,0).applyQuaternion(camera.quaternion);vAvant.set(0,0,1).applyQuaternion(camera.quaternion);vDroite.set(1,0,0).applyQuaternion(camera.quaternion);
if(apresMolette&&souris&&!pointeurs.size&&!grosPlanCible&&zLog===zLogCible){apercu(pieceSous(souris[0],souris[1],14),souris[0],souris[1]);apresMolette=false}
// aperçu ouvert : on revérifie régulièrement la pièce sous le pointeur ; si la scène a bougé (vol, glisser, élan) et qu'elle n'y est plus, ou si elle est devenue la pièce choisie, l'aperçu se ferme (il ne se rouvre qu'en bougeant la souris)
else if(survol!==-1&&now-verifSurvol>120){verifSurvol=now;const h=souris&&!pointeurs.size&&!vol?pieceSous(souris[0],souris[1],14):-1;if(grosPlanCible||h===choix||h!==survol)apercu(-1)}
if(aEmpiler||zLog!==zLogEmpile){empiler(s);zLogEmpile=zLog;aEmpiler=false;if(choix>=0&&!pieces[choix].vis&&!enVol){const r=pieces[choix].rep;grosPlanCible=0;choisir(r>=0?r:-1)}}
const ea=calme?1:1-Math.exp(-dt*11);
for(let i=0;i<nbPieces;i++){const o=pieces[i];o.wx=(tCentre-o.ya)*s;o.hv=(o.hv||0)+((i===survol&&i!==choix?1:0)-(o.hv||0))*ez;o.a+=((i===choix?1:0)-o.a)*ea;o.v+=((o.vis?1:0)-o.v)*ez}
if(choix>=0){const o=pieces[choix];o.p.set(borner(o.wx,-300,300),o.y,0)}
const piecePosee=choix>=0&&pieces[choix].v>.01&&Math.abs(pieces[choix].wx)<300;
const pu=calme?1:1+.1*Math.sin(now*.005);haloChoix.visible=orbe.visible=piecePosee;if(haloChoix.visible){const o=pieces[choix];haloChoix.position.copy(o.p).addScaledVector(vAvant,-1.2);haloChoix.scale.setScalar(2.4*sc*o.mj*pu);haloChoix.material.opacity=.42*o.a*o.v;orbe.position.copy(o.p).addScaledVector(vAvant,-1);orbe.scale.setScalar(4.2*sc*o.mj*(2-pu));orbe.material.opacity=.16*o.a*o.v}
majeurs.forEach((i,k)=>{const o=pieces[i],h=halosMajeurs[k];h.visible=i!==choix&&o.v>.05&&Math.abs(o.wx)<300&&clS<.9;if(h.visible){h.position.set(o.wx,o.y,0).addScaledVector(vAvant,-1);h.scale.setScalar(1.7*sc*o.mj);h.material.opacity=.22*o.v*(1-clS)}});
// nœuds : taille selon majeur, pile, survol et sélection ; positions écran gardées pour le clic et le survol (o.sx, o.sy, o.rp)
uniformsNoeuds.uK.value=hauteur*densite/(2*Math.tan(camera.fov*Math.PI/360));{const pa=geoNoeuds.attributes.position.array;for(let i=0;i<nbPieces;i++){const o=pieces[i];if(Math.abs(o.wx)>300||o.v<.004){tailleNoeuds[i]=0;o.rp=0;continue}
const rr=.34*sc*o.mj*(1+.3*Math.min(1,Math.log2(1+o.cnt)/4))*(1+.4*o.hv)*(1+o.a*(1.3+(calme?0:.12*Math.sin(now*.005))))*o.v;tailleNoeuds[i]=rr*2;{const tl=.38+.12*o.hv+(i===choix?.62:0);o.lu=o.lu==null?tl:o.lu+(tl-o.lu)*Math.min(1,dt*(tl>o.lu?9:2.2));eclatNoeuds[i]=o.lu}pa[i*3]=o.wx;pa[i*3+1]=o.y;pa[i*3+2]=0;
const p=versEcran(vTmp2.set(o.wx,o.y,0)),q=versEcran(vTmp2.set(o.wx,o.y+rr,0));o.sx=p[0];o.sy=p[1];o.rp=p[2]>1?0:Math.max(5,Math.hypot(q[0]-p[0],q[1]-p[1]))}
geoNoeuds.attributes.position.needsUpdate=geoNoeuds.attributes.size.needsUpdate=geoNoeuds.attributes.lum.needsUpdate=true}
// lucioles : filent le long du fil quand on défile ; à l'arrêt elles convergent vers le nœud choisi et s'y posent, puis tournent doucement autour
{const mv=!!(vol||pointeurs.size||rail.on||Math.abs(elan)>.05||Math.abs(tCible-tCentre)*s>.4),dX=borner((tCentre-lucioles.ptc)*s,-40,40),Rx=Math.max(6,largeurVue*.55),u=sc*.9;lucioles.ptc=tCentre;if(mv)lucioles.b=-1;
const ty=choix>=0?pieces[choix].y:cadreY,k=choix>=0&&!mv&&poseDepuis?borner((now-poseDepuis)/180,0,1):0,np=choix>=0?pieces[choix].p:null;
if(np&&k>=1&&lucioles.b!==choix)lucioles.b=choix;
lucioles.a.forEach((f,j)=>{let vis=!calme&&(mv||choix>=0||j<4);if(!vis){f.m.visible=false;f.tr.forEach(m=>m.visible=false);f.h.length=0;return}
f.ph+=dt*(1.6+f.w*2.4)*(mv?2.2:1);let rr=f.r*u,to;
if(np&&!mv&&poseDepuis){if(lucioles.b===choix){rr=u*(.5+.25*f.r);f.x+=(np.x-f.x)*Math.min(1,dt*6);f.y+=(np.y-f.y)*Math.min(1,dt*6);to=j<3?.35:0}
else{const e=k*k;f.x+=(np.x-f.x)*Math.min(1,dt*(8+24*e));f.y+=(np.y-f.y)*Math.min(1,dt*(8+24*e));rr*=1-.85*e;to=.95}}
else{f.x+=-dX*(.7+.6*f.w)+(mv?0:dt*.35*u*f.w);if(f.x>Rx)f.x-=2*Rx;if(f.x<-Rx)f.x+=2*Rx;f.y+=(ty-f.y)*Math.min(1,dt*3);to=mv?.9:.3}
f.o+=(to-f.o)*Math.min(1,dt*5);lucioles.p.set(f.x,f.y+Math.sin(f.ph)*rr,Math.cos(f.ph)*rr);f.m.position.copy(lucioles.p);f.m.scale.setScalar(u*.5*(1+.2*Math.sin(now*.011+j)));f.m.material.opacity=.85*f.o;f.m.visible=f.o>.01;
f.h.unshift(lucioles.p.clone());if(f.h.length>11)f.h.pop();f.tr.forEach((m,q)=>{const p=f.h[q*2+2];m.visible=!!p&&f.o>.01;if(p){m.position.copy(p);m.scale.setScalar(u*.28*(1-q/5));m.material.opacity=.32*(1-q/5)*f.o}})})}
// fils : principal, puis trois fils à partir de l'agriculture
const r=.022+distCam*.0009,c4=x=>borner(x,-400,400),xB=c4((tCentre-tBigBang)*s-3),xN=c4(tCentre*s+3);
poserFil(fils[0],xB,0,xN,0,r);
ciel.position.copy(camera.position);rendu.render(scene,camera);
$('ti').style.opacity=recul>.85&&!(telephone&&hauteur<600)&&!$('cd').matches('.on,.ev')?1:0;
// largeur de temps visible
const xs=[abscisseSous(0,hauteur/2),abscisseSous(largeur,hauteur/2),abscisseSous(largeur/2,70),abscisseSous(largeur/2,hauteur-90)].filter(v=>v!=null),xL=Math.min(...xs),xR=Math.max(...xs);
if(xs.length>1&&xR>xL)largeurVue=xR-xL;
// barre des époques : cadre de la portion de temps visible à l'écran (vue d'ensemble + détail)
{const u=$('rl').children[epoques.length],m=railPieces.length-1;if(m>0&&xs.length>1){const a=situer(tCentre-xL/s)/m,b=situer(tCentre-xR/s)/m,l=Math.min(a,b),w=Math.abs(b-a);u.style.visibility=w<.97?'visible':'hidden';u.style.left=(l*100).toFixed(2)+'%';u.style.width=(w*100).toFixed(2)+'%'}}
if(xs.length>1){const t='À l\'écran : environ '+formatDuree(Math.min(AGE_UNIVERS,Math.abs(restaurer(borner(tCentre-xL/s,0,tBigBang))-restaurer(borner(tCentre-xR/s,0,tBigBang)))));if(t!==texteEtendue)$('sw').textContent=texteEtendue=t}
const used=[];if(zoneFiche&&choix>=0)used.push(zoneFiche);if(choix>=0){const p=versEcran(pieces[choix].p),z=(pieces[choix].rp||8)+6;used.push([p[0]-z,p[1]-z,p[0]+z,p[1]+z])}
// emprise des pièces à l'écran : les noms d'époque ne s'y posent pas
const coins=[];if(clS<.3)for(let i=0;i<nbPieces;i++){const o=pieces[i];if(!o.vis||o.v<.5||i===choix||o.wx<xL-3||o.wx>xR+3)continue;const p=versEcran(vTmp2.set(o.wx,o.y,0));if(p[2]>1)continue;const q=versEcran(vTmp2.set(o.wx,o.y+o.mj,0)),r=Math.hypot(q[0]-p[0],q[1]-p[1])*.85;coins.push([p[0]-r,p[1]-r,p[0]+r,p[1]+r])}
// pastilles « + N » sur les piles
const cls=[];if(clS<.3)for(let i=0;i<nbPieces;i++){const o=pieces[i];if(o.vis&&o.cnt&&i!==choix&&o.wx>xL-2&&o.wx<xR+2)cls.push(o)}cls.sort((a,b)=>b.cnt-a.cnt);
pastilles.forEach((b,k)=>{const o=cls[k];let ok=false;if(o){const p=versEcran(vTmp2.set(o.wx,o.y,0).addScaledVector(portrait?vDroite:vHaut,portrait?(o.l>0?-.7:.7)*sc*o.mj:.62*sc*o.mj)),t='+ '+o.cnt,w=14+t.length*7,q=portrait?(o.l>0?[p[0]-w,p[1]-11,p[0],p[1]+11]:[p[0],p[1]-11,p[0]+w,p[1]+11]):[p[0]-w/2,p[1]-22,p[0]+w/2,p[1]];
ok=p[2]<1&&q[1]>60&&q[3]<hauteur-hauteurDock-8&&!used.some(u=>q[0]<u[2]&&q[2]>u[0]&&q[1]<u[3]&&q[3]>u[1]);if(ok){used.push(q);if(b.textContent!==t)b.textContent=t;b.style.transform=`translate(${q[0]|0}px,${q[1]|0}px)`}}b.style.visibility=ok?'visible':'hidden'});
zonesCliquables=[];const steep=portrait||roulis*recul>.5,off=1.5+distCam*.02;
const top=recul<.85?112:66;
for(const o of etiquettesEpoques){let ok=false;const x1=Math.max((tCentre-o.A)*s,xL),x2=Math.min((tCentre-o.Z)*s,xR);
if(x2>x1&&clS<.3){const m=(x1+x2)/2,e=0,pa=versEcran(vTmp2.set(x1,0,0)),pb=versEcran(vTmp2.set(x2,0,0));
if(Math.hypot(pb[0]-pa[0],pb[1]-pa[1])>(steep?30:o.w*.5))for(const side of[-1,1]){const p0=versEcran(vTmp2.set(m,0,0)),p=versEcran(vTmp2.set(m,side*e,0).addScaledVector(vHaut,steep?0:side*off));if(p[2]>1)break;
const dr=e?(p[0]>=p0[0]?1:-1):-side,bx=steep?(dr>0?p[0]+16:p[0]-o.w-16):p[0]-o.w/2,by=p[1]-(steep?13:side<0?4:24),q=[bx,by,bx+o.w,by+26,o.b];
ok=bx>2&&bx+o.w<largeur-2&&by>(steep&&side>0?130:top)&&by<hauteur-128&&!used.some(u=>q[0]<u[2]&&q[2]>u[0]&&q[1]<u[3]&&q[3]>u[1])&&!coins.some(u=>q[0]+8<u[2]&&q[2]-8>u[0]&&q[1]+8<u[3]&&q[3]-8>u[1]);if(ok){used.push(q);zonesCliquables.push(q);o.b.style.transform=`translate(${bx|0}px,${by-9|0}px)`;break}}}
o.b.style.visibility=ok?'visible':'hidden'}
// zoom sémantique : le titre s'affiche sous les pièces visibles proches du centre, s'il y a la place
{let k=0;if(recul<.4&&clS<.3){const cand=[];for(let i=0;i<nbPieces;i++){const o=pieces[i];if(o.vis&&o.v>.6&&i!==choix&&o.wx>xL&&o.wx<xR)cand.push(i)}cand.sort((a,b)=>Math.abs(pieces[a].wx)-Math.abs(pieces[b].wx));
for(const i of cand){if(k>=titres.length)break;const o=pieces[i],p=versEcran(vTmp2.set(o.wx,o.y,0));if(p[2]>1)continue;const q=versEcran(vTmp2.set(o.wx,o.y+o.mj,0)),r=Math.hypot(q[0]-p[0],q[1]-p[1]),el=titres[k];
const t=o.e[2].length>26?o.e[2].slice(0,25)+'…':o.e[2];if(el.dataset.i!==''+i){el.dataset.i=i;el.innerHTML=`<i>${o.e[0]}</i>${t}`;el.classList.toggle('mj',!!o.e[4])}const w=el.offsetWidth,eh=el.offsetHeight,bx=p[0]-w/2,by=p[1]+(o.rp||r*.4)+6,qq=[bx,by,bx+w,by+eh];
if(bx<4||bx+w>largeur-4||by<top||by+eh>hauteur-hauteurDock-18||used.some(u=>qq[0]<u[2]&&qq[2]>u[0]&&qq[1]<u[3]&&qq[3]>u[1])||coins.some(u=>qq[0]<u[2]&&qq[2]>u[0]&&qq[1]<u[3]&&qq[3]>u[1]&&!(Math.abs((u[0]+u[2])/2-p[0])<2&&Math.abs((u[1]+u[3])/2-p[1])<2)))continue;
used.push(qq);el.style.transform=`translate(${bx|0}px,${by|0}px)`;el.style.visibility='visible';k++}}for(;k<titres.length;k++)titres[k].style.visibility='hidden'}
// hauteur du dock (téléphone)
{const key=telephone?'1':'';if(key!==cleDock){cleDock=key;const h=hauteur-$('dk').getBoundingClientRect().top;if(h>0&&h<hauteur/2){hauteurDock=h;$('v3').style.setProperty('--dock',Math.round(h)+'px')}}}
// époque en cours, en haut à gauche dès qu'on n'est plus en vue d'ensemble
{let ej=0;if(choix>=0)ej=pieces[choix].j;else while(ej<9&&tCentre<tEpoques[ej+1])ej++;if(ej!==epoqueCourante){epoqueCourante=ej;$('ep').innerHTML=`<span style="color:${COULEURS_EPOQUES[ej]}">${epoques[ej].n}</span><i>${epoques[ej].p}</i>`}$('ep').style.opacity=recul<.85?1:0;
// titre d'époque façon cinéma en entrant dans une époque
if(recul<.8&&ej!==epoqueTitree){epoqueTitree=ej;const t=$('et');t.style.color=COULEURS_EPOQUES[ej];t.firstChild.textContent=epoques[ej].n;t.lastChild.textContent=epoques[ej].p;t.classList.remove('on');void t.offsetWidth;t.classList.add('on')}if(recul>.95)epoqueTitree=-1;
// ciel : fondu vers la palette de l'époque (le cosmos en vue d'ensemble)
const P=PALETTES[recul>.85?0:ej],kk=calme?1:1-Math.exp(-dt*1.6);{const a=recul>.85?0:ej;const kd=calme?1:1-Math.exp(-dt*3);for(let k=0;k<10;k++)poidsAmbiance[k]+=((k===a?1:0)-poidsAmbiance[k])*kd;rendu.getDrawingBufferSize(uniformsAmbiance.uR.value)}teinteCiel.t.lerp(P.t,kk);teinteCiel.h.lerp(P.h,kk);teinteCiel.b.lerp(P.b,kk);teinteCiel.n.lerp(P.n,kk);uniformsCiel.uK.value+=(P.k-uniformsCiel.uK.value)*kk;{const fond=poidsAmbiance.reduce((a,w,k)=>a+(k===0?0:k===7?w*.25:w),0);uniformsEtoiles.uO.value+=(P.st*(1-.8*fond)-uniformsEtoiles.uO.value)*kk}
scene.fog.color.copy(teinteCiel.h).multiplyScalar(.7);scene.fog.near=distCam*(2.4+3*recul);scene.fog.far=distCam*(10+10*recul)}
// fiche : rangée sur le bord droit, reliée à la pièce par un trait (bascule à gauche si la pièce est trop à droite)
// fiche : visible seulement quand la pièce choisie est posée à l'écran (ni vol, ni glisser, ni élan) ; sinon elle s'efface en fondu.
// Contenu et position changent pendant qu'elle est invisible : pas de saut ni de long trait vers une pièce qui défile.
let lv=false;{let ok=choix>=0&&!vol&&!pointeurs.size&&!rail.on&&Math.abs(elan)<.05&&Math.abs(tCible-tCentre)*s<.4&&Math.abs(zLogCible-zLog)<.08&&piecePosee;
if(ok){const q=versEcran(pieces[choix].p);ok=q[2]<1&&q[0]>0&&q[0]<largeur&&q[1]>60&&q[1]<hauteur-hauteurDock+12}poseDepuis=ok?poseDepuis||now:0;const on=ok&&now-poseDepuis>(calme?100:220);
if(on&&(ficheDe!==choix||pieces[choix].cnt!==ficheNb))remplirFiche();{const c=$('cd'),was=c.classList.contains('on');if(on!==was){if(on){c.classList.remove('ev');fumee.pop=true;fumee.st='in'}else{c.classList.add('ev');fumee.st=fumee.st==='off'?'off':'out';if(fumee.st==='off')c.classList.remove('ev')}fumee.ts=performance.now();relancerFumee()}c.classList.toggle('on',on)}if(!on)zoneFiche=null}
// fiche rangée sur la moitié gauche ; la caméra décale la scène (VXO) pour poser la pièce choisie au tiers droit, ses voisines visibles autour
if(choix>=0&&!telephone&&$('cd').classList.contains('on')){const c=$('cd'),w=c.offsetWidth||460,h=c.offsetHeight,l=Math.round(Math.max(32,largeur*.07)),t=borner((hauteur-hauteurDock-h)/2+24,204,Math.max(204,hauteur-hauteurDock-h-16));c.style.transform=`translate(${l|0}px,${t|0}px)`;zoneFiche=[l-6,t-6,l+w+6,t+h+6]}
// la fiche jaillit de la pièce et grandit jusqu'à sa place, au premier plan ; elle laisse passer les clics (sauf ses liens)
if(fumee.pop){fumee.pop=false;const c=$('cd');if(!calme&&choix>=0){const r=c.getBoundingClientRect(),q=versEcran(pieces[choix].p),P=parseFloat(getComputedStyle(c).getPropertyValue('--smoke-pad'))||36;fumee.o=[q[0]-r.left+P,q[1]-r.top+P];fumee.ts=performance.now();c.classList.add('sp');clearTimeout(fumee.spT);fumee.spT=setTimeout(()=>c.classList.remove('sp'),200)}}
CL.style.visibility=lv?'visible':'hidden'};
addEventListener('resize',redimensionner);redimensionner();zLog=zLogCible=Math.log(echelleMin);
canevas.addEventListener('webglcontextlost',e=>{e.preventDefault();quitter()});
self.dbg=()=>({sel: choix,cy: cadreY,s:Math.exp(zLog),far: recul,tcl: grosPlanCible,tc: tCentre,vis:pieces.filter(o=>o.vis).length,bad:ordre.map(i=>pieces[i]).filter((o,k,a)=>k&&o.ya>a[k-1].ya).length,ya:pieces.map(o=>Math.round(o.ya))});
// activer(true) relance la boucle d'animation, activer(false) la suspend (vue liste)
return {surFiltre,activer:d=>{if(d&&!enCours){enCours=true;requestAnimationFrame(boucle)}if(!d)enCours=false}}};
