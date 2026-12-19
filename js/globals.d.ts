// three.js r128 est chargé en script classique (global THREE), sans ses types.
declare const THREE: any;
interface Window { THREE?: any; dbg?: () => object }
