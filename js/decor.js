// @ts-check
// Décor de la vue 3D : sphère de ciel (palette par époque, fondue en avançant), étoiles en profondeur avec parallaxe,
// étoiles proches du fil, fond abstrait propre à chaque ère, brouillard.
import {lineaire} from './couleurs.js';
import {CIEL_VERTEX,CIEL_FRAGMENT,ETOILES_VERTEX,ETOILES_FRAGMENT,AMBIANCE_VERTEX,AMBIANCE_FRAGMENT} from './shaders.js';

/**
 * Crée le décor dans la scène.
 * @param {any} scene scène three.js
 * @param {boolean} tactile écran tactile : moins d'étoiles, ciel plus simple, traits atténués
 */
export const creerDecor=(scene,tactile)=>{const T=THREE;
// [haut, horizon, bas, nébuleuse, intensité de la nébuleuse, étoiles]
const PALETTES=[['#04020c','#1a0b3a','#020108','#7b3fe4',.6,1],['#0b0306','#4a140a','#140403','#ff5a1f',.45,.45],['#020a14','#0b3350','#01060c','#1fa3b8',.35,.3],
['#03100a','#0f4029','#020805','#3ccf6e',.3,.25],['#120a03','#4a3110','#0a0602','#f2a93b',.3,.25],['#120806','#5a3220','#0b0504','#f3b07a',.32,.3],
['#0d0612','#3c1a3e','#07040a','#d160ad',.3,.35],['#050a1a','#1b2f66','#03050d','#4c86f5',.32,.4],['#0b0b0e','#3a3d45','#050506','#c9d3da',.25,.25],
['#120507','#4a1a14','#060203','#ff7f4a',.3,.5]].map(a=>({t:lineaire(''+a[0]),h:lineaire(''+a[1]),b:lineaire(''+a[2]),n:lineaire(''+a[3]),k:+a[4],st:+a[5]}));
const teinteCiel={t:PALETTES[0].t.clone(),h:PALETTES[0].h.clone(),b:PALETTES[0].b.clone(),n:PALETTES[0].n.clone()};
scene.fog=new T.Fog(teinteCiel.h.clone(),60,400);
const uniformsCiel={uT:{value:teinteCiel.t},uH:{value:teinteCiel.h},uB:{value:teinteCiel.b},uN:{value:teinteCiel.n},uK:{value:PALETTES[0].k},uS:{value:0}};
const ciel=new T.Mesh(new T.SphereGeometry(800,32,16),new T.ShaderMaterial({uniforms:uniformsCiel,side:T.BackSide,depthWrite:false,depthTest:false,
vertexShader:CIEL_VERTEX,
fragmentShader:CIEL_FRAGMENT(tactile?3:5)}));
ciel.renderOrder=-10;ciel.frustumCulled=false;scene.add(ciel);
// étoiles en profondeur : x et y en fraction du champ visible à leur distance (le shader les étale), z de -30 à -780, plus nombreuses au loin ; k = éclat propre, l'éclat apparent baisse avec la distance
const NB_ETOILES=tactile?1200:2600,posEtoiles=new Float32Array(NB_ETOILES*3),eclatEtoiles=new Float32Array(NB_ETOILES);
for(let i=0;i<NB_ETOILES;i++){posEtoiles[i*3]=Math.random()*2-1;posEtoiles[i*3+1]=Math.random()*2-1;posEtoiles[i*3+2]=-30-750*Math.pow(Math.random(),.6);eclatEtoiles[i]=.3+Math.random()*Math.random()*1.7}
const geoEtoiles=new T.BufferGeometry();geoEtoiles.setAttribute('position',new T.BufferAttribute(posEtoiles,3));geoEtoiles.setAttribute('k',new T.BufferAttribute(eclatEtoiles,1));
const uniformsEtoiles={uSh:{value:0},uO:{value:1},uPR:{value:1},uT:{value:0},uP:{value:0}};
const etoiles=new T.Points(geoEtoiles,new T.ShaderMaterial({uniforms:uniformsEtoiles,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
vertexShader:ETOILES_VERTEX,
fragmentShader:ETOILES_FRAGMENT}));
etoiles.frustumCulled=false;etoiles.renderOrder=-9;scene.add(etoiles);
// fond de l'ère en cours, en fondu : un motif abstrait de traits remplace la galaxie (sauf pour le cosmos et en vue d'ensemble) ; sortie prémultipliée (fond couvrant + traits ajoutés)
const poidsAmbiance=new Array(10).fill(0),uniformsAmbiance={uT:uniformsEtoiles.uT,uSh:uniformsEtoiles.uSh,uO:{value:tactile?.8:1},uR:{value:new T.Vector2(1,1)},uW:{value:poidsAmbiance}};
const ambiance=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:uniformsAmbiance,transparent:true,depthTest:false,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
extensions:{derivatives:true},
vertexShader:AMBIANCE_VERTEX,
fragmentShader:AMBIANCE_FRAGMENT}));
ambiance.frustumCulled=false;ambiance.renderOrder=-9.5;scene.add(ambiance);
// étoiles proches du fil : de 1,5 à 8,5 unités derrière lui, resserrées autour (y au cube), défilent avec lui
const NB_PROCHES=tactile?700:1600,posProches=new Float32Array(NB_PROCHES*3),eclatProches=new Float32Array(NB_PROCHES);
for(let i=0;i<NB_PROCHES;i++){const r=Math.random()*2-1;posProches[i*3]=Math.random()*2-1;posProches[i*3+1]=r*r*r*.22;posProches[i*3+2]=-1.5-7*Math.random();eclatProches[i]=.4+Math.pow(Math.random(),3)*1.3}
const geoProches=new T.BufferGeometry();geoProches.setAttribute('position',new T.BufferAttribute(posProches,3));geoProches.setAttribute('k',new T.BufferAttribute(eclatProches,1));
const etoilesProches=new T.Points(geoProches,new T.ShaderMaterial({uniforms:{...uniformsEtoiles,uP:{value:1}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
vertexShader:ETOILES_VERTEX,
fragmentShader:ETOILES_FRAGMENT}));
etoilesProches.frustumCulled=false;etoilesProches.renderOrder=-8;scene.add(etoilesProches);
return {
/** Le temps défile de d unités à l'écran : parallaxe des étoiles et du ciel ; horloge du scintillement (figée si calme). @param {number} d @param {number} densite @param {number} now @param {boolean} calme */
defiler:(d,densite,now,calme)=>{uniformsEtoiles.uSh.value+=d;uniformsCiel.uS.value=uniformsEtoiles.uSh.value*.002;uniformsEtoiles.uPR.value=densite;if(!calme)uniformsEtoiles.uT.value=now/1000},
/**
 * Fondu vers l'ère a (0 : le cosmos, aussi en vue d'ensemble) : palette du ciel, fond de l'ère, éclat des étoiles (estompées sous un fond, sauf l'ère 7) ; brouillard selon la caméra.
 * @param {number} a @param {number} dt @param {boolean} calme @param {any} rendu @param {number} distCam @param {number} recul
 */
fondre:(a,dt,calme,rendu,distCam,recul)=>{const P=PALETTES[a],kk=calme?1:1-Math.exp(-dt*1.6),kd=calme?1:1-Math.exp(-dt*3);
for(let k=0;k<10;k++)poidsAmbiance[k]+=((k===a?1:0)-poidsAmbiance[k])*kd;rendu.getDrawingBufferSize(uniformsAmbiance.uR.value);
teinteCiel.t.lerp(P.t,kk);teinteCiel.h.lerp(P.h,kk);teinteCiel.b.lerp(P.b,kk);teinteCiel.n.lerp(P.n,kk);uniformsCiel.uK.value+=(P.k-uniformsCiel.uK.value)*kk;
const fond=poidsAmbiance.reduce((s,w,k)=>s+(k===0?0:k===7?w*.25:w),0);uniformsEtoiles.uO.value+=(P.st*(1-.8*fond)-uniformsEtoiles.uO.value)*kk;
scene.fog.color.copy(teinteCiel.h).multiplyScalar(.7);scene.fog.near=distCam*(2.4+3*recul);scene.fog.far=distCam*(10+10*recul)},
/** La sphère de ciel suit la caméra. @param {any} camera */
suivre:camera=>ciel.position.copy(camera.position)}};
