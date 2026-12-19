// @ts-check
// Rail : on avance de pièce en pièce dans l'ordre chronologique ; entre deux pièces, l'échelle s'adapte pour que le fil défile
// à vitesse constante à l'écran. Aussi utilisé par la barre des époques (#rl).

/** @typedef {import('./vue3d.js').Piece} Piece */
/** @typedef {{pieces:number[], zoom:number[], tables:Float64Array[], plancher:number[], index:Map<number,number>}} Rail */

export const PAS_RAIL=16;

/** Échelle (log) le long du rail entre la pièce k et la suivante, f de 0 à 1. @param {Rail} R @param {number} k @param {number} f */
export const profilZoom=(R,k,f)=>{const L=R.zoom[k]+(R.zoom[k+1]-R.zoom[k])*f;return L-Math.sin(Math.PI*f)*Math.max(0,L-R.plancher[k])};

/**
 * Construit le rail des pièces retenues, dans l'ordre chronologique.
 * @param {Piece[]} pieces @param {number[]} ordre @param {number} ecart @param {number} echelleMax
 * @returns {Rail}
 */
export const construireRail=(pieces,ordre,ecart,echelleMax)=>{const rp=ordre.filter(i=>pieces[i].ok),m=rp.length;
const lg=v=>Math.min(Math.log(echelleMax),Math.log(v>0&&isFinite(v)?v:1e-9)),HD=[];
const R0=rp.map((i,k)=>{const o=pieces[i],ds=[];let same=1e99;for(let j=Math.max(0,k-6);j<Math.min(m,k+7);j++)if(j!==k){const q=pieces[rp[j]],d=Math.abs(q.ya-o.ya);if(d>0)ds.push(d);same=Math.min(same,d)}
ds.sort((a,b)=>a-b);HD[k]=lg(1.05*ecart/same);return lg(Math.max(1.2*ecart/same,3/(ds[1]||ds[0]||1e9)))});
// lissage : moyenne sur les voisines (pas de « pompage » d'une pièce à l'autre), sans descendre sous l'échelle qui sépare les voisines
const zoom=R0.map((_,k)=>{let a=0,c=0,h=-99;for(let j=Math.max(0,k-4);j<=Math.min(m-1,k+4);j++){a+=R0[j];c++;if(Math.abs(j-k)<=2)h=Math.max(h,HD[j])}return Math.max(h,a/c)});
/** @type {Rail} */
const R={pieces:rp,zoom,tables:[],plancher:[],index:new Map(rp.map((i,k)=>[i,k]))};
for(let k=0;k<m-1;k++){const D=pieces[rp[k]].ya-pieces[rp[k+1]].ya;R.plancher[k]=D>0?Math.log(4/D):1e9;const T=new Float64Array(PAS_RAIL+1);let pv=Math.exp(-profilZoom(R,k,0));
for(let j=1;j<=PAS_RAIL;j++){const c=Math.exp(-profilZoom(R,k,j/PAS_RAIL));T[j]=T[j-1]+(pv+c)/2;pv=c}for(let j=1;j<=PAS_RAIL;j++)T[j]/=T[PAS_RAIL]||1;R.tables[k]=T}
return R};

/** Position sur le rail (fractionnaire) du temps déformé t. @param {Rail} R @param {Piece[]} pieces @param {number} t */
export const situer=(R,pieces,t)=>{const rp=R.pieces,m=rp.length;if(m<2||t>=pieces[rp[0]].ya)return 0;if(t<=pieces[rp[m-1]].ya)return m-1;let lo=0,hi=m-1;while(hi-lo>1){const md=lo+hi>>1;pieces[rp[md]].ya>=t?lo=md:hi=md}
const t0=pieces[rp[lo]].ya,D=t0-pieces[rp[hi]].ya;if(!(D>0))return lo;const T=R.tables[lo],u=(t0-t)/D;let j=0;while(j<PAS_RAIL-1&&T[j+1]<u)j++;return lo+(j+(u-T[j])/((T[j+1]-T[j])||1))/PAS_RAIL};
