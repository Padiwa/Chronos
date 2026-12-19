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

/** Ambiance des ères : quad plein écran, additif, entre le ciel et les étoiles. `uW[j]` = poids de l'ère j (fondu), `uT` = temps. */
export const AMBIANCE_VERTEX='void main(){gl_Position=vec4(position.xy,0.,1.);}';

/** Une ambiance par ère : 0 rien (la galaxie seule), 1 braises et lave, 2 eau (reflets, plancton), 3 pollen et brume, 4 lucioles, 5 sable,
 * 6 rayons de vitrail, 7 constellations et cercles célestes, 8 fumée et étincelles, 9 réseau numérique. */
export const AMBIANCE_FRAGMENT=`precision highp float;
uniform float uT,uSh,uO;uniform vec2 uR;uniform float uW[10];
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h22(vec2 p){float n=h21(p);return vec2(n,h21(p+n));}
float bruit(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*bruit(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
// particules : au plus une par cellule, qui dérive selon v et oscille ; part = proportion de cellules occupées
float particules(vec2 p,vec2 v,float t,float dens,float taille,float part,float g){
vec2 q=p*dens-v*t,id=floor(q),f=fract(q);float h=h21(id+g);if(h>part)return 0.;
vec2 c=.25+.5*h22(id+g*1.7)+.12*vec2(sin(t*1.3+h*40.),cos(t*1.1+h*30.));float d=length(f-c),s=taille*(.6+.8*fract(h*13.));
return (smoothstep(s,0.,d)+.3*smoothstep(s*4.,0.,d))*(.55+.45*sin(t*(2.+h*3.)+h*20.));}
float caustique(vec2 p,float t){vec2 q=p*4.;for(int i=0;i<3;i++){float k=float(i);q+=vec2(sin(q.y+t*.5+k*1.7),cos(q.x-t*.4+k*2.3))*.6;}return smoothstep(.35,0.,abs(sin(q.x)+sin(q.y)));}
float seg(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;float k=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*k);}
vec2 noeud(vec2 id,float t,float m){vec2 h=h22(id);return .5+.38*sin(h*6.2831+t*m*(.4+h));}
// lien entre deux nœuds (ids absolus ia, ib ; positions a, b dans le repère de la cellule) : trait, et impulsion qui le parcourt si m > 0
void lien(vec2 f,vec2 a,vec2 b,vec2 ia,vec2 ib,float t,float m,float part,inout float L,inout float P){
float hp=h21(min(ia,ib)*7.13+max(ia,ib)*3.71);if(hp>part)return;float len=length(b-a);if(len>1.45)return;
float l=smoothstep(.02,0.,seg(f,a,b))*smoothstep(1.45,.5,len);L+=l;
vec2 pa=f-a,ba=b-a;float k=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);P+=l*smoothstep(.07,0.,abs(fract(t*.3+hp*7.)-k))*m;}
vec3 reseau(vec2 p,float t,float m,float part,float g){
vec2 id=floor(p)+g,f=fract(p),c=noeud(id,t,m);float L=0.,N=0.,P=0.;
for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 o=vec2(float(i),float(j)),q=o+noeud(id+o,t,m),dq=f-q;N+=smoothstep(.045,0.,length(dq))+.25*smoothstep(.16,0.,length(dq));
if(i!=0||j!=0)lien(f,c,q,id,id+o,t,m,part,L,P);}
vec2 e=vec2(1.,0.),n=vec2(0.,1.),qe=e+noeud(id+e,t,m),qn=n+noeud(id+n,t,m),qw=-e+noeud(id-e,t,m),qs=-n+noeud(id-n,t,m);
lien(f,qe,qn,id+e,id+n,t,m,part,L,P);lien(f,qn,qw,id+n,id-e,t,m,part,L,P);lien(f,qw,qs,id-e,id-n,t,m,part,L,P);lien(f,qs,qe,id-n,id+e,t,m,part,L,P);
return vec3(L,N,P);}
void main(){vec2 uv=gl_FragCoord.xy/uR,p=(gl_FragCoord.xy-.5*uR)/uR.y;p.x-=uSh*.0025;float t=uT;vec3 c=vec3(0.);
if(uW[1]>.003){float e=particules(p,vec2(.05,.35),t,7.,.06,.35,1.)+particules(p,vec2(-.03,.22),t,12.,.05,.3,2.),lave=pow(1.-uv.y,3.)*(.55+.45*fbm(vec2(p.x*2.,t*.3)));
c+=uW[1]*(vec3(1.,.45,.12)*e*.8+vec3(.9,.25,.05)*lave*.3);}
if(uW[2]>.003){float k=caustique(p*1.2,t)*smoothstep(.1,1.,uv.y),ra=pow(bruit(vec2((p.x+p.y*.35)*7.,t*.1)),3.)*smoothstep(-.1,1.,uv.y),pl=particules(p,vec2(.02,.06),t,10.,.035,.45,3.);
c+=uW[2]*(vec3(.3,.85,.95)*(k*.22+ra*.3)+vec3(.6,.95,1.)*pl*.6);}
if(uW[3]>.003){float po=particules(p,vec2(.12,.05),t,8.,.04,.4,4.),br=fbm(p*1.5+vec2(t*.04,0.))*smoothstep(.7,0.,uv.y);
c+=uW[3]*(vec3(1.,.85,.4)*po*.7+vec3(.35,.6,.3)*br*.22);}
if(uW[4]>.003){float lu=particules(p,vec2(.03,.02),t*.6,6.,.035,.3,5.);
c+=uW[4]*(vec3(.85,1.,.45)*lu*.75+vec3(1.,.6,.25)*pow(1.-uv.y,4.)*.16);}
if(uW[5]>.003){float s=smoothstep(.55,.85,fbm(vec2(p.x*1.2-t*.25,p.y*6.))),gr=particules(p,vec2(.5,.03),t,14.,.03,.4,6.);
c+=uW[5]*(vec3(1.,.78,.5)*s*.32+vec3(1.,.85,.6)*gr*.6);}
if(uW[6]>.003){float a=p.x*.85+p.y*.55,r=pow(bruit(vec2(a*7.,t*.08)),3.)*smoothstep(-.6,.6,p.y-p.x*.3),mo=particules(p,vec2(.02,-.03),t,11.,.03,.35,7.);
vec3 vit=.5+.5*cos(6.2831*(vec3(0.,.33,.67)+floor(a*5.)*.27));c+=uW[6]*(vit*r*.2+vec3(1.,.9,.7)*mo*r*.9);}
if(uW[7]>.003){float an=t*.01;vec2 q=mat2(cos(an),-sin(an),sin(an),cos(an))*p;vec3 rs=reseau(q*4.,0.,0.,.4,8.);float rr=length(q),ag=atan(q.y,q.x),
cer=smoothstep(.0025,0.,abs(fract(rr*3.+.5)-.5)/3.),mer=smoothstep(.0025,0.,abs(fract(ag/6.2831*12.+.5)-.5)*6.2831/12.*rr);
c+=uW[7]*(vec3(.95,.85,.55)*(rs.x*.3+rs.y*.55)+vec3(.7,.75,.9)*(cer+mer)*.07);}
if(uW[8]>.003){float f=fbm(p*1.8+vec2(0.,-t*.12)+fbm(p*.9-t*.05)),fu=smoothstep(.45,.95,f)*smoothstep(.95,-.1,uv.y),et=particules(p,vec2(.04,.3),t,9.,.035,.2,9.);
c+=uW[8]*(vec3(.75,.7,.65)*fu*.38+vec3(1.,.55,.2)*et*.8);}
if(uW[9]>.003){vec3 rs=reseau(p*3.5,t,1.,.55,10.);c+=uW[9]*(vec3(.35,.75,1.)*(rs.x*.28+rs.y*.45)+vec3(.7,.95,1.)*rs.z*.8);}
gl_FragColor=vec4(c*uO,1.);}`;
