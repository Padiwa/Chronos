// @ts-check
// Échelle du temps : déformation de Box-Cox autour de Y_PIVOT années. Puissance 1 : temps réel ; 0 : logarithmique ;
// entre les deux : atténuée. Près d'aujourd'hui, 1 an reste 1 an.

export const Y_PIVOT=500;
/** Modes d'échelle : puissance de la déformation (atténuée, logarithmique, réelle ; leurs noms sont dans langue.js, T.modes). @type {number[]} */
export const MODES_ECHELLE=[.25,0,1];
/** Années avant aujourd'hui → coordonnée déformée. @param {number} y @param {number} p puissance */
export const deformer=(y,p)=>p>=1?y:p<=0?Y_PIVOT*Math.log1p(y/Y_PIVOT):(Math.pow(1+y/Y_PIVOT,p)-1)*Y_PIVOT/p;
/** Inverse de `deformer`. @param {number} u @param {number} p puissance */
export const restaurer=(u,p)=>p>=1?u:p<=0?Y_PIVOT*Math.expm1(u/Y_PIVOT):Y_PIVOT*(Math.pow(1+p*u/Y_PIVOT,1/p)-1);
