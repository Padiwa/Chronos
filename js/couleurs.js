// @ts-check
// Couleurs de données de la vue 3D : époques, catégories, événements majeurs.

/** Une couleur par époque (étiquettes, barre des époques, nœuds avant l'agriculture). */
export const COULEURS_EPOQUES=['#9d8df0','#ea5133','#22b5c2','#5cc974','#f2ad34','#f3c6a6','#d160ad','#4c86f5','#d3dce2','#ff7f4a'];
/** Une couleur par catégorie (nœuds à partir de l'agriculture). @type {Record<string,string>} */
export const COULEURS_CATEGORIES={U:'#7da7ff',V:'#5fcf7e',H:'#f0a93c',T:'#ef5a45',S:'#3fd0e0',C:'#c58cff'};
/** Or des événements majeurs. */
export const OR='#f0c05a';
/** Indice de l'époque de l'agriculture : avant elle, un nœud prend la couleur de son époque. */
export const EPOQUE_AGRICULTURE=5;
/** Couleur three.js en espace linéaire (le rendu sort en sRGB). @param {string} h */
export const lineaire=h=>new THREE.Color(h).convertSRGBToLinear();
