// @ts-check
// Images des pièces : une image sous licence libre, hébergée par le site (assets/illustrations/, table `images` : fichier, auteur, licence, source ;
// produites par scripts/images.py), et les extraits de l'article de Wikipédia de l'événement (table `wikipedia`).
// À la première sélection, l'image puis les extraits sont rangés dans IndexedDB (base « frise », magasin « illus ») et réaffichés ensuite sans réseau.
/** titre de l'événement -> article de Wikipédia */
export let articles={};
/** titre de l'événement -> image libre et ses crédits */
/** @type {Record<string,import('./donnees.js').Image>} */
export let images={};
/** @param {Record<string,string>} a @param {Record<string,import('./donnees.js').Image>} [im] */
export const brancherArticles=(a,im={})=>{articles=a;images=im};
const chargements=new Map();
/** illustrations déjà prêtes, par article */
export const illustrationsPretes=new Map();
let baseOuverte=null;
const ouvrirBase=()=>baseOuverte||(baseOuverte=new Promise(r=>{try{const q=indexedDB.open('frise',1);q.onupgradeneeded=()=>q.result.createObjectStore('illus');q.onsuccess=()=>r(q.result);q.onerror=()=>r(null)}catch(_){r(null)}}));
const lireBase=async k=>{const d=await ouvrirBase();if(!d)return;return new Promise(r=>{try{const q=d.transaction('illus').objectStore('illus').get(k);q.onsuccess=()=>r(q.result);q.onerror=()=>r()}catch(_){r()}})};
const ecrireBase=async(k,v)=>{const d=await ouvrirBase();if(d)try{d.transaction('illus','readwrite').objectStore('illus').put(v,k)}catch(_){}};
/** Ce qui est rangé dans IndexedDB : l'image et les textes (sans les objets de dessin). */
const aRanger=v=>{const r={b:v.b,src:v.src,x:v.x,u:v.u,at:v.at};if('x2' in v)r.x2=v.x2;return r};
/** Textes de l'article : résumé (x) et introduction (x2 ; absente si la requête a échoué, réessayée à la prochaine ouverture). @param {string} a */
const chargerTextes=async a=>{let x='',x2;try{const r=await fetch('https://fr.wikipedia.org/api/rest_v1/page/summary/'+encodeURIComponent(a.replace(/ /g,'_')));if(r.ok)x=(await r.json()).extract||''}catch(_){}
try{const q=await fetch('https://fr.wikipedia.org/w/api.php?action=query&prop=extracts&exintro=1&explaintext=1&redirects=1&format=json&formatversion=2&origin=*&titles='+encodeURIComponent(a));if(q.ok){const d=await q.json();x2=(d.query&&d.query.pages&&d.query.pages[0].extract)||''}}catch(_){}
return {x,x2}};
/**
 * Image libre de l'événement `t` (fichier du site, crédits de la table `images`) ; null sans image ou si le fichier est injoignable.
 * La promesse se résout dès que l'image est prête ; les textes de l'article, s'ils ne sont pas déjà en cache, arrivent ensuite :
 * `v.textes` se résout quand ils sont là (v.x, v.x2 complétés).
 */
export const illustration=t=>{const a=articles[t],im=images[t];if(!a||!im)return Promise.resolve(null);if(!chargements.has(a))chargements.set(a,(async()=>{let v=await lireBase(a);
if(!v||v.src!==im.fichier){let b=null;try{const q=await fetch(im.fichier);if(q.ok)b=await q.blob()}catch(_){}if(!b){chargements.delete(a);return null}
v={b,src:im.fichier,x:v&&v.x||'',u:'https://fr.wikipedia.org/wiki/'+encodeURIComponent(a.replace(/ /g,'_')),at:Date.now()};ecrireBase(a,aRanger(v))}
v.cr={a:im.auteur,l:im.licence,u:im.source};
try{v.bm=await createImageBitmap(v.b)}catch(_){return null}v.ou=URL.createObjectURL(v.b);
const k=document.createElement('canvas');k.width=k.height=8;const x=k.getContext('2d');x.drawImage(v.bm,0,0,8,8);const d=x.getImageData(0,0,8,8).data;v.bl=document.createElement('canvas');{const g=v.bl.getContext('2d'),f='filter'in g,bw=f?96:32;v.bl.width=bw;v.bl.height=Math.max(2,Math.round(bw*v.bm.height/v.bm.width));if(f)g.filter='blur(3px)';g.drawImage(v.bm,0,0,v.bl.width,v.bl.height)}v.pal=[];for(let i=0;i<64;i++)v.pal.push(`rgb(${d[i*4]},${d[i*4+1]},${d[i*4+2]})`);
// textes : déjà en cache, ou chargés à part (l'image n'attend pas Wikipédia)
v.textes='x2' in v?Promise.resolve(v):chargerTextes(a).then(({x,x2})=>{if(x)v.x=x;if(x2!==undefined)v.x2=x2;ecrireBase(a,aRanger(v));return v});
illustrationsPretes.set(a,v);return v})());return chargements.get(a)};
