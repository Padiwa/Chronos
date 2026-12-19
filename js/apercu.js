// @ts-check
// Aperçu au survol (#tt) : la pièce s'éclaire et son titre s'affiche, sans changer la sélection. Avec une image déjà prête,
// l'aperçu devient illustré (image, date, titre, texte) et se range à gauche du pointeur.
import {$,borner} from './outils.js';
import {cleIllustration,illustration,illustrationPrete} from './illustrations.js';

/** @typedef {import('./vue3d.js').Piece} Piece */

/**
 * @param {Piece[]} pieces
 * @param {()=>{zoneFiche:number[]|null, largeur:number, hauteur:number, hauteurDock:number}} cadre dimensions courantes de la vue
 */
export const creerApercu=(pieces,cadre)=>{let survol=-1,minuterie=0,px=0,py=0;
/** Montre l'aperçu de la pièce h au point (x, y) ; h < 0 le ferme. Rien sur la fiche. @param {number} h @param {number} [x] @param {number} [y] */
const apercu=(h,x=0,y=0)=>{const t=$('tt'),{zoneFiche,largeur,hauteur,hauteurDock}=cadre();if(h>=0&&zoneFiche&&x>=zoneFiche[0]&&x<=zoneFiche[2]&&y>=zoneFiche[1]&&y<=zoneFiche[3])h=-1;if(h<0){survol=-1;clearTimeout(minuterie);t.hidden=true;return}
if(h!==survol){survol=h;const o=pieces[h],a=cleIllustration(o.e[2]),v=illustrationPrete(o.e[2]);t.classList.toggle('im',!!v);t.innerHTML=(v?`<img alt="" src="${v.ou}">`:'')+`<span><i>${o.e[0]}</i> ${o.e[2]}`+(o.cnt?` <b>+ ${o.cnt}</b>`:'')+(v?`<em>${o.e[3]}</em>`:'')+'</span>';t.hidden=false;clearTimeout(minuterie);
// image pas encore en cache : on la demande si le survol dure un peu (évite de solliciter Wikipédia à chaque pièce frôlée)
if(a&&!v)minuterie=setTimeout(()=>illustration(o.e[2]).then(v=>{if(v&&survol===h){survol=-2;apercu(h,px,py)}}),250)}
px=x;py=y;const w=t.offsetWidth,hh=t.offsetHeight;
// aperçu illustré : rangé à gauche de la pièce survolée, c'est-à-dire du pointeur (à droite s'il n'y a pas la place), centré sur elle
if(t.classList.contains('im')){let l=x-56-w;if(l<8)l=x+56;t.style.transform=`translate(${borner(l,8,largeur-w-8)|0}px,${borner(y-hh/2,72,hauteur-hauteurDock-hh-8)|0}px)`;return}
let ty=y-hh-16;if(ty<8)ty=y+24;t.style.transform=`translate(${borner(x+14,8,largeur-w-8)|0}px,${borner(ty,8,hauteur-hh-8)|0}px)`};
return {apercu,/** pièce survolée (-1 : aucune) */ survol:()=>survol}};
