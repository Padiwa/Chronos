// @ts-check
// Lumières de la vue 3D : halos (nœud choisi, événements majeurs) et lucioles qui filent le long du fil.
import {lineaire,COULEURS_EPOQUES,OR,EPOQUE_AGRICULTURE} from './couleurs.js';
import {borner} from './outils.js';

/** @typedef {import('./vue3d.js').Piece} Piece */

const T=THREE;
const texHalo=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.4,'rgba(255,255,255,.32)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,128,128);return new T.CanvasTexture(c)})();
// étincelle des lucioles : cœur, halo et aigrettes fines (deux longues, deux courtes en diagonale), dessinée en 256 px
const texEtincelle=(()=>{const S2=256,c=document.createElement('canvas');c.width=c.height=S2;const g=c.getContext('2d'),m=S2/2,r=g.createRadialGradient(m,m,0,m,m,m*.6);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.06,'rgba(255,255,255,.85)');r.addColorStop(.18,'rgba(255,255,255,.28)');r.addColorStop(.45,'rgba(255,255,255,.06)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,S2,S2);
for(const[a,L,wd,al]of[[0,.98,2.2,1],[Math.PI/2,.98,2.2,1],[Math.PI/4,.5,1.2,.35],[-Math.PI/4,.5,1.2,.35]]){g.save();g.translate(m,m);g.rotate(a);const lg=g.createLinearGradient(-m*L,0,m*L,0);lg.addColorStop(0,'rgba(255,255,255,0)');lg.addColorStop(.5,`rgba(255,255,255,${al})`);lg.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=lg;g.beginPath();g.moveTo(-m*L,0);g.quadraticCurveTo(0,-wd,m*L,0);g.quadraticCurveTo(0,wd,-m*L,0);g.fill();g.restore()}
const t=new T.CanvasTexture(c);t.anisotropy=4;return t})();
/** Sprite additif (halo ou étincelle), caché au départ. @param {any} scene @param {any} tex @param {string} c @param {number} o @param {number} [ordre] */
const sprite=(scene,tex,c,o,ordre=0)=>{const m=new T.Sprite(new T.SpriteMaterial({map:tex,color:lineaire(c),transparent:true,opacity:o,blending:T.AdditiveBlending,depthWrite:false}));m.visible=false;m.renderOrder=ordre;scene.add(m);return m};

/**
 * Halos : le nœud choisi (halo chaud et lueur bleutée qui pulsent) et chaque événement majeur.
 * @param {any} scene @param {Piece[]} pieces
 */
export const creerHalos=(scene,pieces)=>{const haloChoix=sprite(scene,texHalo,'#ffe2b0',.9),orbe=sprite(scene,texHalo,'#a9d2ff',.2),majeurs=pieces.map((o,i)=>o.e[4]?i:-1).filter(i=>i>=0),
halosMajeurs=majeurs.map(i=>sprite(scene,texHalo,pieces[i].j<EPOQUE_AGRICULTURE?COULEURS_EPOQUES[pieces[i].j]:OR,.4));
/** @param {{choix:number, posee:boolean, vAvant:any, sc:number, clS:number, calme:boolean, now:number}} p */
return {maj:({choix,posee,vAvant,sc,clS,calme,now})=>{const pu=calme?1:1+.1*Math.sin(now*.005);haloChoix.visible=orbe.visible=posee;
if(posee){const o=pieces[choix];haloChoix.position.copy(o.p).addScaledVector(vAvant,-1.2);haloChoix.scale.setScalar(2.4*sc*o.mj*pu);haloChoix.material.opacity=.42*o.a*o.v;orbe.position.copy(o.p).addScaledVector(vAvant,-1);orbe.scale.setScalar(4.2*sc*o.mj*(2-pu));orbe.material.opacity=.16*o.a*o.v}
majeurs.forEach((i,k)=>{const o=pieces[i],h=halosMajeurs[k];h.visible=i!==choix&&o.v>.05&&Math.abs(o.wx)<300&&clS<.9;if(h.visible){h.position.set(o.wx,0,0).addScaledVector(vAvant,-1);h.scale.setScalar(1.7*sc*o.mj);h.material.opacity=.22*o.v*(1-clS)}})}}};

/**
 * Lucioles : 9 étincelles à traînée. Elles filent le long du fil quand on défile ; à l'arrêt elles convergent vers le nœud choisi
 * et s'y posent, puis tournent doucement autour. Rien si « réduire les animations ».
 * @param {any} scene
 */
export const creerLucioles=(scene)=>{const a=[];let ptc=0,b=-1;const p=new T.Vector3();
for(let k=0;k<9;k++)a.push({x:(Math.random()-.5)*20,y:0,ph:Math.random()*6.283,w:.6+Math.random()*.8,r:.4+Math.random()*.8,o:0,m:sprite(scene,texEtincelle,k%3?'#ffd27a':'#fff3c4',.85,4),tr:[...Array(5)].map((_,j)=>sprite(scene,texEtincelle,'#ffd27a',.32*(1-j/5),4)),h:[]});
/**
 * @param {{mv:boolean, tCentre:number, s:number, largeurVue:number, sc:number, choix:number, np:any, poseDepuis:number, now:number, dt:number, calme:boolean}} q
 * mv : la vue bouge ; np : position du nœud choisi (ou null) ; poseDepuis : instant où la pièce choisie s'est posée (0 sinon)
 */
return {maj:({mv,tCentre,s,largeurVue,sc,choix,np,poseDepuis,now,dt,calme})=>{const dX=borner((tCentre-ptc)*s,-40,40),Rx=Math.max(6,largeurVue*.55),u=sc*.9;ptc=tCentre;if(mv)b=-1;
const k=choix>=0&&!mv&&poseDepuis?borner((now-poseDepuis)/180,0,1):0;
if(np&&k>=1&&b!==choix)b=choix;
a.forEach((f,j)=>{let vis=!calme&&(mv||choix>=0||j<4);if(!vis){f.m.visible=false;f.tr.forEach(m=>m.visible=false);f.h.length=0;return}
f.ph+=dt*(1.6+f.w*2.4)*(mv?2.2:1);let rr=f.r*u,to;
if(np&&!mv&&poseDepuis){if(b===choix){rr=u*(.5+.25*f.r);f.x+=(np.x-f.x)*Math.min(1,dt*6);f.y+=(np.y-f.y)*Math.min(1,dt*6);to=j<3?.35:0}
else{const e=k*k;f.x+=(np.x-f.x)*Math.min(1,dt*(8+24*e));f.y+=(np.y-f.y)*Math.min(1,dt*(8+24*e));rr*=1-.85*e;to=.95}}
else{f.x+=-dX*(.7+.6*f.w)+(mv?0:dt*.35*u*f.w);if(f.x>Rx)f.x-=2*Rx;if(f.x<-Rx)f.x+=2*Rx;f.y-=f.y*Math.min(1,dt*3);to=mv?.9:.3}
f.o+=(to-f.o)*Math.min(1,dt*5);p.set(f.x,f.y+Math.sin(f.ph)*rr,Math.cos(f.ph)*rr);f.m.position.copy(p);f.m.scale.setScalar(u*.5*(1+.2*Math.sin(now*.011+j)));f.m.material.opacity=.85*f.o;f.m.visible=f.o>.01;
f.h.unshift(p.clone());if(f.h.length>11)f.h.pop();f.tr.forEach((m,q)=>{const pp=f.h[q*2+2];m.visible=!!pp&&f.o>.01;if(pp){m.position.copy(pp);m.scale.setScalar(u*.28*(1-q/5));m.material.opacity=.32*(1-q/5)*f.o}})})}}};
