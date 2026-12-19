// @ts-check
// Piles stables : chaque pièce a un seuil d'échelle fixe (o.rv) ; zoomer ne fait qu'ajouter des pièces, dézoomer les retire dans l'ordre inverse.

/** @typedef {import('./vue3d.js').Piece} Piece */

/**
 * Seuils de sortie de pile : o.rv = ecart / distance à la plus proche pièce plus prioritaire (majeurs d'abord) ; une pièce écartée par les filtres ne sort jamais.
 * @param {Piece[]} pieces @param {number[]} priorite indices, les plus prioritaires d'abord @param {number} ecart
 */
export const calculerSeuils=(pieces,priorite,ecart)=>{const sn=[];for(const i of priorite){const o=pieces[i];if(!o.ok){o.rv=1e9;continue}let m=1e99;for(const k of sn)m=Math.min(m,Math.abs(pieces[k].ya-o.ya));o.rv=m>=1e99?0:ecart/Math.max(m,1e-9);sn.push(i)}};

/**
 * À l'échelle s : visibles = pièces retenues telles que s >= o.rv (plus la pièce choisie) ; les autres sont rattachées à la plus proche visible (o.rep, o.cnt).
 * @param {Piece[]} pieces @param {number} s @param {number} choix
 */
export const empiler=(pieces,s,choix)=>{const V=[];for(const o of pieces){o.cnt=0;o.rep=-1;o.vis=o.ok&&s>=o.rv}if(choix>=0&&pieces[choix].ok)pieces[choix].vis=true;for(let i=0;i<pieces.length;i++)if(pieces[i].vis)V.push(i);
for(let i=0;i<pieces.length;i++){const o=pieces[i];if(!o.ok||o.vis)continue;let b=-1,m=1e99;for(const k of V){const d=Math.abs(pieces[k].ya-o.ya);if(d<m){m=d;b=k}}if(b>=0){pieces[b].cnt++;o.rep=b}}};
