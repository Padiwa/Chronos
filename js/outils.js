// @ts-check
// Petits outils partagés.

/** Élément de la page par son id (on suppose qu'il existe). @param {string} id @returns {any} */
export const $=id=>document.getElementById(id);
/** @param {number} v @param {number} a @param {number} b */
export const borner=(v,a,b)=>Math.min(b,Math.max(a,v));
/** Lissage « smoothstep » sur [0, 1]. @param {number} t */
export const lisser=t=>(t=borner(t,0,1),t*t*(3-2*t));
/** Minuscules sans accents, pour la recherche. @param {string} s */
export const sansAccents=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
