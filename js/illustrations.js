// @ts-check
// Images des pièces : l'image et l'extrait de l'article de Wikipédia de chaque événement.
// W_ : titre de l'événement -> article de Wikipédia en français (vérifiés : article existant et illustré ; trois pièces sans image). L'image de l'article est téléchargée à la sélection,
// rangée dans IndexedDB (base « frise », magasin « illus ») et réaffichée sans réseau ensuite. Sans réseau ni cache : pas d'image.
/** titre de l'événement -> article de Wikipédia */
export let articles={};
/** @param {Record<string,string>} a */
export const brancherArticles=a=>{articles=a};
const chargements=new Map();
/** illustrations déjà prêtes, par article */
export const illustrationsPretes=new Map();
let baseOuverte=null;
const ouvrirBase=()=>baseOuverte||(baseOuverte=new Promise(r=>{try{const q=indexedDB.open('frise',1);q.onupgradeneeded=()=>q.result.createObjectStore('illus');q.onsuccess=()=>r(q.result);q.onerror=()=>r(null)}catch(_){r(null)}}));
const lireBase=async k=>{const d=await ouvrirBase();if(!d)return;return new Promise(r=>{try{const q=d.transaction('illus').objectStore('illus').get(k);q.onsuccess=()=>r(q.result);q.onerror=()=>r()}catch(_){r()}})};
const ecrireBase=async(k,v)=>{const d=await ouvrirBase();if(d)try{d.transaction('illus','readwrite').objectStore('illus').put(v,k)}catch(_){}};
/** Image et extrait de l'article de l'événement `t` (null sans article, sans image ou sans réseau). */
export const illustration=t=>{const a=articles[t];if(!a)return Promise.resolve(null);if(!chargements.has(a))chargements.set(a,(async()=>{let v=await lireBase(a);
if(!v||v.none&&Date.now()-v.at>6048e5||!v.none&&!('x2' in v)){try{const r=await fetch('https://fr.wikipedia.org/api/rest_v1/page/summary/'+encodeURIComponent(a.replace(/ /g,'_')));if(!r.ok)throw 0;
const j=await r.json(),th=j.thumbnail&&j.thumbnail.source;if(!th)v={none:1,at:Date.now()};else{let b=null;for(const u of[th.replace(/\/\d+px-/,'/500px-'),th]){try{const q=await fetch(u);if(q.ok){b=await q.blob();break}}catch(_){}}
if(!b)throw 0;const o=(j.originalimage||j.thumbnail).source.split('?')[0];let x2='';try{const q=await fetch('https://fr.wikipedia.org/w/api.php?action=query&prop=extracts&exintro=1&explaintext=1&redirects=1&format=json&formatversion=2&origin=*&titles='+encodeURIComponent(a));if(q.ok){const d=await q.json();x2=(d.query&&d.query.pages&&d.query.pages[0].extract)||''}}catch(_){}
v={b,f:decodeURIComponent(o.slice(o.lastIndexOf('/')+1)),x:j.extract||'',x2,u:j.content_urls&&j.content_urls.desktop&&j.content_urls.desktop.page||'',at:Date.now()}}ecrireBase(a,v)}catch(_){chargements.delete(a);return null}}
if(v.none)return null;try{v.bm=await createImageBitmap(v.b)}catch(_){return null}v.ou=URL.createObjectURL(v.b);
const k=document.createElement('canvas');k.width=k.height=8;const x=k.getContext('2d');x.drawImage(v.bm,0,0,8,8);const d=x.getImageData(0,0,8,8).data;v.bl=document.createElement('canvas');{const g=v.bl.getContext('2d'),f='filter'in g,bw=f?96:32;v.bl.width=bw;v.bl.height=Math.max(2,Math.round(bw*v.bm.height/v.bm.width));if(f)g.filter='blur(3px)';g.drawImage(v.bm,0,0,v.bl.width,v.bl.height)}v.pal=[];for(let i=0;i<64;i++)v.pal.push(`rgb(${d[i*4]},${d[i*4+1]},${d[i*4+2]})`);
illustrationsPretes.set(a,v);return v})());return chargements.get(a)};
