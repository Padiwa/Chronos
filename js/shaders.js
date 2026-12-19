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

/** Décor et ambiance des ères : quad plein écran entre le ciel et les étoiles, sortie prémultipliée (décor couvrant + particules ajoutées). `uW[j]` = poids de l'ère j (fondu), `uT` = temps, `uSh` = défilement (parallaxe des plans). */
export const AMBIANCE_VERTEX='void main(){gl_Position=vec4(position.xy,0.,1.);}';

/** Particules par ère (le décor est dans `decor`) : 0 rien (la galaxie seule), 1 braises et lave, 2 eau (reflets, plancton), 3 pollen et brume, 4 lucioles, 5 sable,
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

// ---- décors : un paysage par ère (y = hauteur à l'écran, 0 en bas ; x en unités de hauteur, décalé par le défilement) ----
float sil(float y,float h){return smoothstep(h+.004,h-.004,y);}
float relief(float x,float f,float g){return .5*bruit(vec2(x*f,g))+.3*bruit(vec2(x*f*2.3,g+3.))+.2*bruit(vec2(x*f*5.1,g+7.));}
vec3 degrade(vec3 a,vec3 b,float y,float h){return mix(b,a,smoothstep(h,1.,y));}
float voro(vec2 p){vec2 i=floor(p),f=fract(p);float d1=8.,d2=8.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(float(x),float(y)),r=o+h22(i+o)-f;float d=dot(r,r);if(d<d1){d2=d1;d1=d;}else if(d<d2)d2=d;}return sqrt(d2)-sqrt(d1);}
vec3 decor(int j,vec2 p,vec2 uv,float t,float sh){
float y=uv.y,x0=p.x+sh*.0015,x1=p.x+sh*.003,x2=p.x+sh*.006;vec3 c;
if(j==1){c=degrade(vec3(.06,.015,.02),vec3(.55,.13,.03),y,.3);float v=max(0.,.3-abs(x0-.35)*.9),h=.3+.08*relief(x0,2.,1.)+v;
float fu=smoothstep(.45,.9,fbm(vec2(x0*3.-.9,y*2.-t*.25)))*smoothstep(.3,.9,y)*smoothstep(.5,.0,abs(x0-.35-(y-.6)*.3));c=mix(c,vec3(.12,.06,.05),fu*.8);
c=mix(c,vec3(.035,.012,.01),sil(y,h));float cr=smoothstep(.06,.0,voro(vec2(x2*8.,y*14.)))*sil(y,h-.01)*(.6+.4*sin(t*1.5+x2*9.));c+=vec3(1.,.35,.05)*cr*.8*smoothstep(h,0.,y);
c+=vec3(1.,.45,.1)*smoothstep(.06,0.,abs(x0-.35))*smoothstep(.02,0.,abs(y-h+.005))*.8;}
else if(j==2){c=degrade(vec3(.08,.42,.5),vec3(.0,.03,.08),y,.05);c+=vec3(.2,.5,.55)*pow(y,6.)*(.6+.4*caustique(vec2(p.x*.6,y),t*.8));
float h=.27+.07*relief(x1,3.,2.);c=mix(c,vec3(.01,.05,.06),sil(y,h));
float cel=x2*9.,id=floor(cel),hs=h21(vec2(id,4.)),al=h+.12+.22*hs,ax=fract(cel)-.5+.12*sin(y*14.+t*1.3+hs*9.)*y;
c=mix(c,vec3(.02,.16,.11),smoothstep(.07,.035,abs(ax))*step(hs,.7)*smoothstep(al,al-.02,y));}
else if(j==3){c=degrade(vec3(.1,.2,.2),vec3(.42,.5,.36),y,.25);for(int k=0;k<3;k++){float fk=float(k),h=.48-fk*.1+.1*relief(x0*(1.+fk*.6)+fk*4.,2.+fk,fk);c=mix(c,mix(vec3(.25,.36,.3),vec3(.03,.08,.05),fk/2.),sil(y,h)*(.6+fk*.2));}
float ca=.28+.12*relief(x2,6.,9.)+.05*sin(x2*40.)*bruit(vec2(x2*20.,1.));c=mix(c,vec3(.01,.03,.02),sil(y,ca));
c+=vec3(.5,.6,.4)*smoothstep(.65,.95,fbm(vec2(p.x*2.+t*.05,y*3.)))*.15*smoothstep(.6,.2,y);}
else if(j==4){c=degrade(vec3(.05,.04,.14),vec3(.85,.42,.15),y,.25);float so=length(vec2(p.x-.35,y-.36));c+=vec3(1.,.7,.35)*(smoothstep(.07,.065,so)*.8+.25*smoothstep(.4,0.,so));
float h=.28+.03*relief(x0,2.,3.);c=mix(c,vec3(.05,.03,.03),sil(y,h));
for(int k=0;k<3;k++){float fk=float(k),cx=fract(x1*.35+fk*.37)*2.86-1.43,ht=h+.13+.03*fk;
float tr=step(abs(cx),.008)*step(y,ht)*step(h-.01,y),cp=smoothstep(1.,.9,length(vec2(cx/.16,(y-ht)/.03)));c=mix(c,vec3(.04,.025,.02),max(tr,cp));}}
else if(j==5){c=degrade(vec3(.18,.12,.24),vec3(1.,.62,.3),y,.3);float so=length(vec2(p.x+.3,y-.55));c+=vec3(1.,.85,.5)*(smoothstep(.09,.085,so)*.7+.3*smoothstep(.5,0.,so));
float hp=.32+.02*relief(x0,1.,5.);for(int k=0;k<3;k++){float fk=float(k),cx=x0-(-.2+fk*.28),w=.16-fk*.04;hp=max(hp,.32+w-abs(cx)*1.05);}
c=mix(c,vec3(.45,.24,.14),sil(y,hp));float d1=.26+.04*sin(x1*4.+1.)+.02*sin(x1*9.);c=mix(c,vec3(.6,.36,.2),sil(y,d1));
float d2=.17+.05*sin(x2*3.+2.)+.02*sin(x2*11.);c=mix(c,vec3(.32,.17,.09),sil(y,d2));}
else if(j==6){c=vec3(.035,.02,.05)+vec3(.06,.03,.08)*y;float cel=x1*2.2,lx=(fract(cel)-.5)/2.2,id=floor(cel);
float inw=step(abs(lx),.07)*step(.4,y)*step(y,.72);inw=max(inw,step(.72,y)*step(length(vec2(lx+.07,y-.72)),.14)*step(length(vec2(lx-.07,y-.72)),.14));
vec2 g=vec2(lx*32.,y*22.);float pl=max(smoothstep(.85,.95,abs(fract(g.x)-.5)*2.),smoothstep(.85,.95,abs(fract(g.y)-.5)*2.));
float hv=h21(floor(g)+id);vec3 vit=hv<.45?vec3(.12,.25,.75):hv<.75?vec3(.7,.1,.12):hv<.92?vec3(.85,.6,.15):vec3(.2,.5,.3);vit*=.75+.25*sin(t*.7+hv*6.);
c=mix(c,vit*.6*(1.-pl*.9),inw);c+=vec3(.5,.3,.6)*.12*smoothstep(.25,0.,abs(lx))*smoothstep(.3,.6,y);
c=mix(c,vec3(.01),step(y,.2));}
else if(j==7){c=degrade(vec3(.01,.02,.07),vec3(.08,.1,.22),y,.2);float h=.22+.015*relief(x1,8.,6.)+.04*step(.5,fract(x1*3.))*step(fract(x1*3.),.65);
h=max(h,.27+sqrt(max(0.,.0036-pow(x1-.6,2.))));c=mix(c,vec3(.015,.015,.03),sil(y,h));}
else if(j==8){c=degrade(vec3(.15,.13,.12),vec3(.55,.36,.2),y,.25);float sm=fbm(vec2(p.x*1.5-t*.04,y*2.));c=mix(c,vec3(.3,.26,.22),smoothstep(.4,.8,sm)*.6);
float cel=x1*5.,id=floor(cel),f=fract(cel),hb=.24+.08*h21(vec2(id,8.)),hc=step(abs(f-.3),.04)*step(.4,h21(vec2(id,2.)))*(.18);
float h=hb+hc;c=mix(c,vec3(.06,.05,.05),sil(y,h));float ch=step(abs(f-.3),.04)*step(.4,h21(vec2(id,2.)));
c+=vec3(1.,.55,.2)*step(fract(f*6.),.45)*step(abs(y-hb+.06),.012)*step(.5,h21(vec2(id,5.)))*.6;}
else{c=degrade(vec3(.01,.015,.05),vec3(.16,.07,.22),y,.25);float cel=x1*9.,id=floor(cel),f=fract(cel),h=.22+.18*pow(h21(vec2(id,9.)),2.);
float bat=sil(y,h)*step(.08,f)*step(f,.92);c=mix(c,vec3(.015,.02,.04),max(bat,sil(y,.2)));
vec2 w=vec2(f*8.,y*70.);float fe=step(.35,fract(w.x))*step(.4,fract(w.y))*step(.62,h21(floor(w)+id+floor(t*.3+h21(floor(w))*9.)*.01));
c+=vec3(1.,.8,.45)*fe*bat*step(y,h-.01)*.7;c+=vec3(.6,.2,.8)*.15*smoothstep(.3,.2,y)*smoothstep(.1,.2,y);}
return c;}
void main(){vec2 uv=gl_FragCoord.xy/uR,p=(gl_FragCoord.xy-.5*uR)/uR.y;p.x-=uSh*.0025;float t=uT;vec3 c=vec3(0.);
if(uW[1]>.003){float e=particules(p,vec2(.06,.55),t,5.,.07,.45,1.)+particules(p,vec2(-.04,.38),t,9.,.06,.4,2.)+.6*particules(p,vec2(.02,.25),t,15.,.05,.35,11.),
lave=pow(1.-uv.y,2.2)*(.4+.6*fbm(vec2(p.x*2.5,t*.6))),fl=smoothstep(.55,.9,fbm(vec2(p.x*3.,p.y*2.-t*.5)))*pow(1.-uv.y,1.5);
c+=uW[1]*(vec3(1.,.5,.15)*e*1.5+vec3(1.,.3,.06)*lave*.6+vec3(1.,.4,.1)*fl*.35);}
if(uW[2]>.003){float k=caustique(p*1.2,t*1.6)*smoothstep(0.,1.,uv.y),ra=pow(bruit(vec2((p.x+p.y*.35)*6.,t*.25)),2.5)*smoothstep(-.2,1.,uv.y),
pl=particules(p,vec2(.03,.1),t,8.,.045,.5,3.)+particules(p,vec2(-.02,.16),t,14.,.03,.4,12.),bu=particules(p,vec2(.0,.3),t,6.,.03,.12,13.);
c+=uW[2]*(vec3(.3,.85,.95)*(k*.45+ra*.6)+vec3(.6,.95,1.)*pl*1.+vec3(.8,1.,1.)*bu*1.2);}
if(uW[3]>.003){float po=particules(p,vec2(.2,.08),t,6.,.05,.5,4.)+particules(p,vec2(.14,-.04),t,11.,.035,.45,14.),br=fbm(p*1.5+vec2(t*.1,0.))*smoothstep(.8,0.,uv.y),
fe=smoothstep(.6,.85,fbm(p*2.2+vec2(t*.06,-t*.03)));
c+=uW[3]*(vec3(1.,.85,.4)*po*1.3+vec3(.35,.65,.3)*br*.45+vec3(.5,.8,.35)*fe*.25);}
if(uW[4]>.003){float lu=particules(p,vec2(.05,.04),t*.8,5.,.045,.45,5.)+particules(p,vec2(-.04,.03),t*.7,9.,.035,.4,15.);
float feu=pow(1.-uv.y,2.5)*(.6+.4*sin(t*7.+fbm(p*4.)*6.));
c+=uW[4]*(vec3(.85,1.,.45)*lu*1.5+vec3(1.,.55,.2)*feu*.45);}
if(uW[5]>.003){float s=smoothstep(.45,.8,fbm(vec2(p.x*1.2-t*.5,p.y*5.))),gr=particules(p,vec2(.8,.05),t,10.,.035,.5,6.)+particules(p,vec2(1.2,.02),t,18.,.025,.45,16.),
so=pow(smoothstep(.0,1.,uv.y),2.)*smoothstep(.9,.0,length(p-vec2(.55,.35)));
c+=uW[5]*(vec3(1.,.78,.5)*s*.6+vec3(1.,.85,.6)*gr*1.1+vec3(1.,.8,.45)*so*.35);}
if(uW[6]>.003){float a=p.x*.85+p.y*.55,r=pow(bruit(vec2(a*6.,t*.2)),2.)*smoothstep(-.7,.6,p.y-p.x*.3),mo=particules(p,vec2(.03,-.05),t,9.,.04,.45,7.);
vec3 vit=.5+.5*cos(6.2831*(vec3(0.,.33,.67)+a*1.4));c+=uW[6]*(vit*r*.4+vec3(1.,.9,.7)*mo*(.4+r)*1.3);}
if(uW[7]>.003){float an=t*.03;vec2 q=mat2(cos(an),-sin(an),sin(an),cos(an))*p;vec3 rs=reseau(q*4.,t*.3,.3,.45,8.);float rr=length(q),ag=atan(q.y,q.x),
cer=smoothstep(.004,0.,abs(fract(rr*3.+.5)-.5)/3.),mer=smoothstep(.004,0.,abs(fract(ag/6.2831*12.+.5)-.5)*6.2831/12.*rr),
fi=particules(p,vec2(.0,0.),t,12.,.02,.5,17.);
c+=uW[7]*(vec3(.95,.85,.55)*(rs.x*.55+rs.y*.9)+vec3(.7,.75,.9)*(cer+mer)*.16+vec3(.9,.9,1.)*fi*.6);}
if(uW[8]>.003){float f=fbm(p*1.8+vec2(0.,-t*.25)+fbm(p*.9-t*.1)),fu=smoothstep(.4,.9,f)*smoothstep(1.,-.1,uv.y),et=particules(p,vec2(.06,.5),t,7.,.045,.35,9.)+particules(p,vec2(-.05,.7),t,12.,.03,.3,18.);
c+=uW[8]*(vec3(.75,.7,.65)*fu*.65+vec3(1.,.55,.2)*et*1.5+vec3(1.,.45,.15)*pow(1.-uv.y,3.)*.3);}
if(uW[9]>.003){vec3 rs=reseau(p*3.5,t*1.5,1.,.65,10.),r2=reseau(p*7.+3.,t*2.,1.,.5,19.);
c+=uW[9]*(vec3(.35,.75,1.)*(rs.x*.5+rs.y*.8+r2.x*.18)+vec3(.7,.95,1.)*(rs.z*1.6+r2.z*.8))*smoothstep(.3,.5,uv.y);}
vec3 bg=vec3(0.);float A=0.;for(int j=1;j<10;j++){float w=uW[j];if(w>.003){bg+=w*decor(j,p,uv,t,uSh);A+=w;}}
A=min(A,1.)*.96;gl_FragColor=vec4(bg*.96+c*uO,A);}`;
