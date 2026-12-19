// @ts-check
// Shaders GLSL de la vue 3D (three.js r128, ShaderMaterial).

/** Ciel : sommet. */
export const CIEL_VERTEX='varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';

/**
 * Ciel : dégradé haut / horizon / bas et nébuleuse filamenteuse (bruit déformé `fb`, fibres `rg`, bandes de poussière, aucune brume).
 * @param {number} octaves couches de bruit (3 sur téléphone, 5 sinon)
 */
export const CIEL_FRAGMENT=octaves=>`#define OC ${octaves}
uniform vec3 uT,uH,uB,uN;uniform float uK,uS;varying vec3 vD;
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){float a=0.,w=.5;for(int i=0;i<OC;i++){a+=w*n3(p);p=p*2.03+vec3(1.7,9.2,3.1);w*=.5;}return a;}
float rg(vec3 p){float a=0.,w=.55;for(int i=0;i<4;i++){float v=1.-abs(2.*n3(p)-1.);a+=w*v*v*v;p=p*2.1+vec3(4.,1.,7.);w*=.5;}return a;}
void main(){vec3 d=normalize(vD);float y=d.y;vec3 c=y>0.?mix(uH,uT,smoothstep(0.,.7,y)):mix(uH,uB,smoothstep(0.,.5,-y));
// nébuleuse filamenteuse désaturée (couleur de l'époque mélangée à du gris de même luminosité)
vec3 q=d*2.4+vec3(uS,0.,uS*.3);vec3 wq=q+vec3(fb(q*1.2),fb(q*1.2+5.2),fb(q*1.2+9.1))*1.3;
// pas de brume : seulement des fibres lumineuses fines (deux échelles) dans une enveloppe, sur fond sombre
float body=smoothstep(.42,.74,fb(wq)),f1=rg(wq*2.6),f2=rg(wq*6.1+3.),fil=pow(f1,3.2)*1.5+pow(f2,4.)*.7,dust=smoothstep(.55,.8,fb(wq*3.3+2.));
float n=body*fil;n*=1.-.7*dust;
float l=(uN.r+uN.g+uN.b)/3.;vec3 nc=mix(vec3(l),uN,.45),hc=mix(nc,vec3(l*1.6,l*1.5,l*1.45),.5);
c+=mix(nc,hc,min(1.,fil)*.6)*n*uK*1.3*(.55+.45*(1.-abs(y)));c*=1.-.35*dust*body*(1.-fil);gl_FragColor=linearToOutputTexel(vec4(c,1.));}`;

/** Étoiles : sommet (parallaxe `uSh`, taille et teinte selon `k` et la distance ; `uP` = 1 pour la couche proche du fil, accrochée au monde). */
export const ETOILES_VERTEX='attribute float k;uniform float uSh,uPR,uT,uP;varying float vA,vB,vF;varying vec3 vC;void main(){float d=-position.z,w=d*.95+50.,hy=d*.6+30.;vec3 p=vec3((fract(position.x*.5+.5+uSh*(uP>.5?1.:40./d)/(2.*w))*2.-1.)*w,position.y*hy,position.z);float a=uP>.5?k:k*pow(230./d,.85),h=fract(k*91.7+position.x*13.1);vB=smoothstep(1.4,2.3,a);vF=uP>.5?0.:1.-smoothstep(32.,58.,d);vA=min(1.,a)*(1.+.2*sin(uT*(1.1+h*2.3)+h*40.)*smoothstep(.15,.6,a))*(1.-vF*.55);vC=h<.3?vec3(.72,.83,1.):h>.85?vec3(1.,.8,.64):vec3(1.,.97,.92);vC=mix(vC,vec3(.68,.77,1.),smoothstep(250.,750.,d)*.45);gl_PointSize=(2.8+min(a,2.2)*4.8+vB*12.+vF*18.)*uPR;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}';

/** Étoiles du fond : cœur net, halo, aigrettes pour les plus brillantes ; les toutes proches sont floues (`vF`). */
export const ETOILES_FRAGMENT='uniform float uO;varying float vA,vB,vF;varying vec3 vC;void main(){vec2 v=gl_PointCoord-.5;float r2=dot(v,v)*4.,s=exp(-r2*55.)+exp(-r2*9.)*.13+vB*.55*(exp(-abs(v.x)*90.)*exp(-abs(v.y)*7.)+exp(-abs(v.y)*90.)*exp(-abs(v.x)*7.)),b=(1.-smoothstep(.7,1.,r2))*.2+exp(-r2*3.)*.16,a=mix(s,b,vF);gl_FragColor=vec4(vC,min(1.,a*vA*uO*1.8));}';

/** Nœuds : sommet (taille en unités 3D, éclat `lum`). */
export const NOEUDS_VERTEX='uniform float uK;attribute float size,lum;attribute vec3 color;varying vec3 vC;varying float vL;void main(){vC=color;vL=lum;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=size>0.?max(9.,size*uK/-mv.z*1.7):0.;}';

/** Nœuds : cœur blanc, halo coloré, petites aigrettes. */
export const NOEUDS_FRAGMENT='varying vec3 vC;varying float vL;void main(){vec2 v=(gl_PointCoord-.5)*2.;float r=length(v);if(r>1.)discard;float r2=r*r,core=exp(-r2*90.),mid=exp(-r2*16.),g=pow(1.-r,3.)*.5,sp=(exp(-abs(v.x)*40.)+exp(-abs(v.y)*40.))*pow(1.-r,2.)*.18;gl_FragColor=vec4((vC*(mid*.9+g+sp)+vec3(1.,.97,.9)*core)*vL,1.);}';
