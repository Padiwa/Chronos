// @ts-check
// Images des pièces : une image sous licence libre, hébergée par le site (assets/illustrations/, table `images` : fichier, auteur, licence, source ;
// produites par scripts/images.py), et les extraits de l'article de Wikipédia de l'événement (table `wikipedia`).
// À la première sélection, l'image et les extraits sont rangés dans IndexedDB (base « frise », magasin « illus ») et réaffichés ensuite sans réseau.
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
/** Image libre de l'événement `t` (fichier du site, crédits de la table `images`) et extraits de son article (null sans image ou si le fichier est injoignable). */
export const illustration=t=>{const a=articles[t],im=images[t];if(!a||!im)return Promise.resolve(null);if(!chargements.has(a))chargements.set(a,(async()=>{let v=await lireBase(a);
if(!v||v.src!==im.fichier||!('x2' in v)){let b=v&&v.src===im.fichier?v.b:null;if(!b){try{const q=await fetch(im.fichier);if(q.ok)b=await q.blob()}catch(_){}}if(!b){chargements.delete(a);return null}
// textes : résumé et introduction de l'article (réessayés à la prochaine ouverture s'ils manquent)
let x=v&&v.x||'',x2;try{const r=await fetch('https://fr.wikipedia.org/api/rest_v1/page/summary/'+encodeURIComponent(a.replace(/ /g,'_')));if(r.ok)x=(await r.json()).extract||x}catch(_){}
try{const q=await fetch('https://fr.wikipedia.org/w/api.php?action=query&prop=extracts&exintro=1&explaintext=1&redirects=1&format=json&formatversion=2&origin=*&titles='+encodeURIComponent(a));if(q.ok){const d=await q.json();x2=(d.query&&d.query.pages&&d.query.pages[0].extract)||''}}catch(_){}
v={b,src:im.fichier,x,u:'https://fr.wikipedia.org/wiki/'+encodeURIComponent(a.replace(/ /g,'_')),at:Date.now()};if(x2!==undefined)v.x2=x2;ecrireBase(a,v)}
v.cr={a:im.auteur,l:im.licence,u:im.source};
try{v.bm=await createImageBitmap(v.b)}catch(_){return null}v.ou=URL.createObjectURL(v.b);
const k=document.createElement('canvas');k.width=k.height=8;const x=k.getContext('2d');x.drawImage(v.bm,0,0,8,8);const d=x.getImageData(0,0,8,8).data;v.bl=document.createElement('canvas');{const g=v.bl.getContext('2d'),f='filter'in g,bw=f?96:32;v.bl.width=bw;v.bl.height=Math.max(2,Math.round(bw*v.bm.height/v.bm.width));if(f)g.filter='blur(3px)';g.drawImage(v.bm,0,0,v.bl.width,v.bl.height)}v.pal=[];for(let i=0;i<64;i++)v.pal.push(`rgb(${d[i*4]},${d[i*4+1]},${d[i*4+2]})`);
illustrationsPretes.set(a,v);return v})());return chargements.get(a)};
