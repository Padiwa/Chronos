// @ts-check
// Nœuds : chaque événement est un point lumineux posé sur le fil (Points à shader additif, taille en unités 3D).
// Couleur de l'époque avant l'agriculture, de la catégorie ensuite, or pour les majeurs.
import {COULEURS_EPOQUES,COULEURS_CATEGORIES,OR,EPOQUE_AGRICULTURE} from './couleurs.js';
import {NOEUDS_VERTEX,NOEUDS_FRAGMENT} from './shaders.js';

/** @typedef {import('./vue3d.js').Piece} Piece */

/** @param {any} scene @param {Piece[]} pieces */
export const creerNoeuds=(scene,pieces)=>{const T=THREE,n=pieces.length,vTmp=new T.Vector3();
const posNoeuds=new Float32Array(n*3),couleurNoeuds=new Float32Array(n*3),tailleNoeuds=new Float32Array(n),eclatNoeuds=new Float32Array(n),geoNoeuds=new T.BufferGeometry();
pieces.forEach((o,i)=>{const c=new T.Color(o.e[4]?OR:o.j<EPOQUE_AGRICULTURE?COULEURS_EPOQUES[o.j]:COULEURS_CATEGORIES[o.e[1]]);couleurNoeuds[i*3]=c.r;couleurNoeuds[i*3+1]=c.g;couleurNoeuds[i*3+2]=c.b});
geoNoeuds.setAttribute('position',new T.BufferAttribute(posNoeuds,3));geoNoeuds.setAttribute('color',new T.BufferAttribute(couleurNoeuds,3));geoNoeuds.setAttribute('size',new T.BufferAttribute(tailleNoeuds,1));geoNoeuds.setAttribute('lum',new T.BufferAttribute(eclatNoeuds,1));
const uniformsNoeuds={uK:{value:500}},noeuds=new T.Points(geoNoeuds,new T.ShaderMaterial({uniforms:uniformsNoeuds,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
vertexShader:NOEUDS_VERTEX,
fragmentShader:NOEUDS_FRAGMENT}));
noeuds.frustumCulled=false;noeuds.renderOrder=2;scene.add(noeuds);
/**
 * Taille selon majeur, pile, survol et sélection ; éclat (o.lu) faible au repos, plus fort au survol, plein sur le nœud choisi : il s'allume vite et retombe doucement.
 * Garde les positions à l'écran pour le clic et le survol (o.sx, o.sy, o.rp).
 * @param {{hauteur:number, densite:number, camera:any, sc:number, choix:number, calme:boolean, now:number, dt:number, versEcran:(v:any)=>number[]}} p
 */
const maj=({hauteur,densite,camera,sc,choix,calme,now,dt,versEcran})=>{uniformsNoeuds.uK.value=hauteur*densite/(2*Math.tan(camera.fov*Math.PI/360));const pa=posNoeuds;
for(let i=0;i<n;i++){const o=pieces[i];if(Math.abs(o.wx)>300||o.v<.004){tailleNoeuds[i]=0;o.rp=0;continue}
const rr=.34*sc*o.mj*(1+.3*Math.min(1,Math.log2(1+o.cnt)/4))*(1+.4*o.hv)*(1+o.a*(1.3+(calme?0:.12*Math.sin(now*.005))))*o.v;tailleNoeuds[i]=rr*2;{const tl=.38+.12*o.hv+(i===choix?.62:0);o.lu=o.lu==null?tl:o.lu+(tl-o.lu)*Math.min(1,dt*(tl>o.lu?9:2.2));eclatNoeuds[i]=o.lu}pa[i*3]=o.wx;pa[i*3+1]=0;pa[i*3+2]=0;
const p=versEcran(vTmp.set(o.wx,0,0)),q=versEcran(vTmp.set(o.wx,rr,0));o.sx=p[0];o.sy=p[1];o.rp=p[2]>1?0:Math.max(5,Math.hypot(q[0]-p[0],q[1]-p[1]))}
geoNoeuds.attributes.position.needsUpdate=geoNoeuds.attributes.size.needsUpdate=geoNoeuds.attributes.lum.needsUpdate=true};
return {maj}};
