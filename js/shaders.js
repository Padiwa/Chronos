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

/** Fond des ères : quad plein écran entre le ciel et les étoiles, sortie prémultipliée (fond couvrant + traits ajoutés). `uW[j]` = poids de l'ère j (fondu), `uT` = temps, `uSh` = défilement. */
export const AMBIANCE_VERTEX='void main(){gl_Position=vec4(position.xy,0.,1.);}';

/** Un motif abstrait de traits par ère : 1 lignes de niveau en fusion, 2 houle de lignes, 3 cellules qui se divisent, 4 rayons et arcs,
 * 5 triangles imbriqués en torsion, 6 rosace d'interférences, 7 orbites, 8 lignes rythmées (machines), 9 grille et flux de données.
 * Traits d'épaisseur constante en pixels (`fwidth`), avec un halo doux. 0 (le cosmos) garde la galaxie. */
export const AMBIANCE_FRAGMENT=`precision highp float;
uniform float uT,uSh,uO;uniform vec2 uR;uniform float uW[10];
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h22(vec2 p){float n=h21(p);return vec2(n,h21(p+n));}
float bruit(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*bruit(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
mat2 rot(float a){return mat2(cos(a),-sin(a),sin(a),cos(a));}
// trait sur les niveaux entiers de v (épaisseur w en pixels) + halo
float niv(float v,float w){float d=abs(fract(v-.5)-.5)/max(fwidth(v),1e-4);return 1.-smoothstep(0.,w,d);}
float trait(float v){return niv(v,1.1)+.22*niv(v,7.);}
// trait sur le zéro d'une distance d
float bord(float d){float k=abs(d)/max(fwidth(d),1e-4);return 1.-smoothstep(0.,1.1,k)+.22*(1.-smoothstep(0.,7.,k));}
vec2 cellule(vec2 i,float t){vec2 h=h22(i);return .5+.38*sin(h*6.2831+t*(.3+.4*h));}
float voro(vec2 p,float t){vec2 i=floor(p),f=fract(p);float d1=8.,d2=8.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(float(x),float(y)),r=o+cellule(i+o,t)-f;float d=dot(r,r);if(d<d1){d2=d1;d1=d;}else if(d<d2)d2=d;}return sqrt(d2)-sqrt(d1);}
float triangle(vec2 p){const float k=1.7320508;p.x=abs(p.x)-1.;p.y=p.y+1./k;if(p.x+k*p.y>0.)p=vec2(p.x-k*p.y,-k*p.x-p.y)/2.;p.x-=clamp(p.x,-2.,0.);return -length(p)*sign(p.y);}
vec4 motif(int j,vec2 p,vec2 uv,float t){
float r=length(p),a=atan(p.y,p.x);vec3 l;vec3 f;
if(j==1){float v=fbm(p*1.4+vec2(t*.02,-t*.05))*1.6+p.y*.5;float L=trait(v*14.),G=trait(v*14./5.);
l=mix(vec3(1.,.25,.06),vec3(1.,.75,.3),smoothstep(.4,1.2,v))*(L*.45+G*.5)*(.5+.6*smoothstep(1.,0.,uv.y));f=mix(vec3(.05,.01,.01),vec3(.16,.035,.015),1.-uv.y);}
else if(j==2){float k=floor(p.y*16.),v=p.y*16.+.9*sin(p.x*2.6+t*.55+k*.35)+1.6*fbm(vec2(p.x*1.1-t*.08,p.y*1.5+t*.03));
float L=trait(v),cr=.5+.5*sin(p.x*3.-t*.9+k*.6);l=mix(vec3(.1,.55,.7),vec3(.55,1.,.95),cr*cr)*L*(.25+.45*cr);f=mix(vec3(.0,.03,.06),vec3(.02,.1,.14),uv.y);}
else if(j==3){vec2 q=p*3.2+vec2(t*.03,0.);float d=voro(q,t),d2=voro(q*2.3+7.,t*1.3);float L=bord(d-.02),S=bord(d2-.02),N=1.-smoothstep(.0,.08,length(fract(q)-cellule(floor(q),t)));
l=vec3(.45,.95,.5)*L*.3*(.6+.4*sin(t*.6+q.x+q.y))+vec3(.3,.7,.45)*S*.12;f=mix(vec3(.01,.04,.02),vec3(.03,.1,.06),uv.y);}
else if(j==4){vec2 c=p-vec2(.25,-.35);float rr=length(c),aa=atan(c.y,c.x)/6.2831;float R=trait(aa*96.+.06*sin(rr*7.-t*.8))*smoothstep(1.6,.1,rr)*(.4+.6*smoothstep(.3,.9,bruit(vec2(aa*40.,t*.15)))),
C=trait(rr*9.-t*.15)*step(.45,fract(aa*24.+rr*2.-t*.05));l=vec3(1.,.66,.28)*(R*.32+C*.35);f=mix(vec3(.07,.035,.01),vec3(.02,.012,.02),uv.y);}
else if(j==5){vec3 s=vec3(0.);for(int k=0;k<16;k++){float fk=float(k),sc=.06+fk*.075;vec2 q=rot(t*.03*(fk-7.5)+fk*.26)*p/sc;s+=mix(vec3(1.,.78,.35),vec3(1.,.55,.3),fract(fk*.37))*bord(triangle(q)*sc)*(.5-fk*.018);}
l=s*.6;f=mix(vec3(.06,.04,.015),vec3(.03,.02,.03),uv.y);}
else if(j==6){float v1=r*9.+.7*cos(a*8.+t*.12),v2=r*9.+.7*cos(a*8.-t*.12+.3927),pe=r*4.-.35*abs(cos(a*6.));
l=vec3(.85,.35,.9)*trait(v1)*.32+vec3(.45,.5,1.)*trait(v2)*.32+vec3(1.,.8,.4)*trait(pe)*.28*smoothstep(1.3,.2,r);f=mix(vec3(.04,.01,.06),vec3(.07,.02,.09),uv.y);}
else if(j==7){vec2 q=rot(-.35)*p;vec3 s=vec3(0.);for(int k=1;k<9;k++){float fk=float(k),R=.11*fk,e=length(vec2(q.x,q.y/.42))-R;s+=vec3(.55,.7,1.)*bord(e)*.32;
float an=t*.35/pow(fk,1.5)+fk*2.1;vec2 pl=vec2(cos(an)*R,sin(an)*R*.42);s+=vec3(.95,.95,1.)*(1.-smoothstep(.004,.012,length(q-pl)))*1.2;}
float g=trait(a*24./6.2831)*.05+trait(r*14.)*.04;l=s+vec3(.5,.6,.9)*g;f=mix(vec3(.0,.01,.04),vec3(.02,.03,.1),uv.y);}
else if(j==8){float k=floor(p.y*20.),ph=sin(p.x*5.-t*1.8+k*.9),sq=ph/sqrt(ph*ph+.02),v=p.y*20.+.35*sq*(.5+.5*sin(k*1.3));
float L=trait(v),hi=step(.75,h21(vec2(k,3.)));l=mix(vec3(.75,.5,.32),vec3(1.,.6,.25),hi)*L*(.22+.4*hi);f=mix(vec3(.05,.04,.035),vec3(.1,.075,.06),uv.y);}
else{float hz=.42;vec3 s=vec3(0.);if(uv.y<hz){float z=1./max(hz-uv.y,.004)*.18;float gx=p.x*z*4.,gz=z*3.+t*.9;s+=vec3(.25,.7,1.)*(trait(gx)+trait(gz))*.7*smoothstep(0.,.25,hz-uv.y);}
else{float k=floor(p.y*40.),sp=.3+h21(vec2(k,1.))*1.4,on=step(.35,h21(vec2(k,2.)));float fr=fract(p.x*(2.+4.*h21(vec2(k,4.)))-t*sp),da=smoothstep(.55,.97,fr)*step(fr,.985);
s+=mix(vec3(.3,.8,1.),vec3(.9,.4,1.),h21(vec2(k,5.)))*(niv(p.y*40.,1.3)+.3*niv(p.y*40.,6.))*on*da*1.8*smoothstep(hz,hz+.25,uv.y);}
l=s;f=mix(vec3(.01,.01,.04),vec3(.04,.01,.07),uv.y);}
return vec4(f*.94+l*uO,1.);}
void main(){vec2 uv=gl_FragCoord.xy/uR,p=(gl_FragCoord.xy-.5*uR)/uR.y;p.x-=uSh*.0025;float t=uT;vec3 c=vec3(0.);float A=0.;
for(int j=1;j<10;j++){float w=uW[j];if(w>.003){c+=w*motif(j,p,uv,t).rgb;A+=w;}}
A=min(A,1.)*.94;gl_FragColor=vec4(c,A);}`;
