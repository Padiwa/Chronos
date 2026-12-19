// @ts-check
// Chemin « optimal » de van Wijk & Nuij (2003) pour aller d'une vue à une autre : pour aller loin, on dézoome puis on rezoome,
// au lieu de faire défiler la scène à toute vitesse.

/**
 * De (u0, largeur visible w0) à (u1, w1). Renvoie la longueur S du chemin et, pour v de 0 à S, le centre uf(v) et la largeur wf(v).
 * @param {number} u0 @param {number} w0 @param {number} u1 @param {number} w1 @param {number} [Rh] rapport entre zoom et défilement
 * @returns {{S:number, uf:(v:number)=>number, wf:(v:number)=>number}}
 */
export const cheminVanWijk=(u0,w0,u1,w1,Rh=1.4)=>{const d=Math.abs(u1-u0),R2=Rh*Rh;
if(d<1e-6*Math.max(w0,w1)){const k=w1<w0?-1:1;return {S:Math.abs(Math.log(w1/w0))/Rh,uf:()=>u0,wf:v=>w0*Math.exp(k*Rh*v)}}
const b=(wi,g)=>(w1*w1-w0*w0+g*R2*R2*d*d)/(2*wi*R2*d),r0=-Math.asinh(b(w0,1)),r1=-Math.asinh(b(w1,-1)),sg=Math.sign(u1-u0),c0=Math.cosh(r0),s0=Math.sinh(r0);
return {S:(r1-r0)/Rh,uf:v=>u0+sg*(w0/R2)*(c0*Math.tanh(Rh*v+r0)-s0),wf:v=>w0*c0/Math.cosh(Rh*v+r0)}};
