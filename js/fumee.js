// @ts-check
import {$} from './outils.js';

// fumée : la fiche entière (fond et image) est un masque basse résolution, rectangle arrondi aux bords rongés par un bruit qui monte.
// EV.st : 'in' (la fumée se forme), 'on', 'out' (elle s'évapore en montant, quand la fiche s'efface), 'off'. L'image reste nette, un peu transparente.
const bruit=(()=>{const p=new Uint8Array(512);for(let i=0;i<256;i++)p[i]=i;for(let i=255;i>0;i--){const j=Math.random()*(i+1)|0,t=p[i];p[i]=p[j];p[j]=t}for(let i=0;i<256;i++)p[i+256]=p[i];
const g=(x,y)=>p[(p[x&255]+y)&255]/255,sm=t=>t*t*(3-2*t);return(x,y)=>{const xi=Math.floor(x),yi=Math.floor(y),xf=sm(x-xi),yf=sm(y-yi),a=g(xi,yi),b=g(xi+1,yi),c=g(xi,yi+1),d=g(xi+1,yi+1);return a+(b-a)*xf+(c-a)*yf+(a-b-c+d)*xf*yf}})();
const fbm=(x,y)=>bruit(x,y)*.55+bruit(x*2.1+7,y*2.1)*.3+bruit(x*4.3+3,y*4.3)*.15;
const GRILLE=80,masqueFumee={},masqueImage={},calqueImage=document.createElement('canvas'),calqueFumee=document.createElement('canvas'),lisse01=q=>q<=0?0:q>=1?1:q*q*(3-2*q);
const distRectArrondi=(px,py,x0,y0,x1,y1,ra)=>{const dx=Math.abs(px-(x0+x1)/2)-((x1-x0)/2-ra),dy=Math.abs(py-(y0+y1)/2)-((y1-y0)/2-ra);return Math.hypot(Math.max(dx,0),Math.max(dy,0))+Math.min(Math.max(dx,dy),0)-ra};
/**
 * État de la fumée de la fiche. `st` : 'in', 'on', 'out' ou 'off' ; `v` : illustration affichée ; `o` : point d'où naît la fumée ;
 * `pop` : nouvelle apparition ; `tel` et `calme` : réglages fournis par la vue 3D.
 * @type {any}
 */
export const fumee={tel:false,calme:false,c:null,v:null,st:'off',ts:0,raf:0,col:null,o:null};
/** Redessine la fumée à la prochaine image. */
export const relancerFumee=()=>{if(!fumee.raf)fumee.raf=requestAnimationFrame(dessinerFumee)};
const dessinerFumee=()=>{fumee.raf=0;const now=performance.now(),cd=$('cd'),c=fumee.c||(fumee.c=cd.querySelector('.sm'));if(fumee.st==='off'||cd.hidden)return;
const P=parseFloat(getComputedStyle(cd).getPropertyValue('--smoke-pad'))||36,w=cd.offsetWidth+2*P,h=cd.offsetHeight+2*P,r=Math.min(devicePixelRatio||1,1.5),cw=Math.round(w*r),ch=Math.round(h*r);
if(!fumee.col){const g=getComputedStyle(document.documentElement);fumee.col=[g.getPropertyValue('--color-paper-3').trim(),g.getPropertyValue('--color-paper-2').trim()]}
if(c.width!==cw||c.height!==ch){c.width=calqueImage.width=calqueFumee.width=cw;c.height=calqueImage.height=calqueFumee.height=ch}
const el=now-fumee.ts,t=fumee.calme?0:now/1000;let K=6,up=0;
// passage : tk va de 0 (rien) à 1 (fumée formée) ; des volutes naissent dans un bruit turbulent, côté étoile d'abord, et s'épaississent ;
// en sortie, la fumée se troue, s'étire et monte en filaments (wa : force de la turbulence, up : montée)
let O=null,tk=1,wa=0;if(fumee.st==='in'){const k=fumee.calme?1:Math.min(1,el/520);tk=k;O=fumee.o;if(k>=1){fumee.st='on';fumee.o=null}}
else if(fumee.st==='out'){const k=fumee.calme?1:Math.min(1,el/420);tk=1-k;wa=k;up=70*k*k;if(k>=1){fumee.st='off';cd.classList.remove('vap');c.getContext('2d').clearRect(0,0,cw,ch);return}}
// grille plus fine pendant les passages, pour des volutes sans marches
const gw=tk<1&&!fumee.calme?GRILLE*2:GRILLE,GH=Math.max(16,Math.min(gw*1.1,Math.round(gw*h/w)));for(const M of[masqueFumee,masqueImage])if(M.h!==GH||M.w!==gw){M.c=document.createElement('canvas');M.c.width=gw;M.c.height=GH;M.x=M.c.getContext('2d');M.d=M.x.createImageData(gw,GH);M.h=GH;M.w=gw}
const DM=O?Math.hypot(Math.max(O[0],w-O[0]),Math.max(O[1],h-O[1])):1;
// rectangle de l'image : à gauche sur ordinateur, bande du haut (repère .ph) dans le tiroir du téléphone
let im=null;if(fumee.v){if(!fumee.tel)im=[P,P,P+(parseFloat(getComputedStyle(cd).paddingLeft)||264)-12,h-P];else{const q=cd.querySelector('.ph');if(q&&q.offsetHeight){const a=q.getBoundingClientRect(),b=cd.getBoundingClientRect();im=[a.left-b.left+P,a.top-b.top+P,a.right-b.left+P,a.bottom-b.top+P]}}}
const fz=Math.min(1,Math.min(w,h)/(260+2*P)),A=masqueFumee.d.data,B=masqueImage.d.data,sx=w/gw,sy=h/GH;for(let j=0;j<GH;j++)for(let i=0;i<gw;i++){const px=(i+.5)*sx,py=(j+.5)*sy,o=(j*gw+i)*4,qy=py+up+t*14,
n=fbm(px/62,qy/62),pu=py+up;let m=1,mi=1;if(tk<1){const s2=90*(1+2.2*wa),ux=px+(fbm(px/110+t*.3,qy/110)-.5)*s2,uy=qy+(fbm(px/110-4,qy/110+t*.3)-.5)*s2*(1+wa),n3=fbm(ux/72,uy/72-t*.7),b=O?Math.min(1,Math.hypot(px-O[0],py-O[1])/DM):wa?1-pu/h:.5;
m=lisse01((tk*1.8-n3-b*.45-.05)/.3)*(1-.55*wa);mi=lisse01((tk*1.8-n3-b*.45-.3)/.3)}
const d=distRectArrondi(px,pu,P,P,w-P,h-P,20);A[o+3]=255*m*lisse01((-d+(n-.5)*56*fz+K)/(6+32*fz))*(.96+.04*fbm(px/120+5,qy/120));
if(im){const di=distRectArrondi(px,pu,im[0],im[1],im[2],im[3],16),fw=(fumee.tel?.3:.18)*(fumee.tel?im[3]-im[1]:im[2]-im[0]),fd=fumee.tel?1-lisse01((py-(im[3]-fw))/fw):1-lisse01((px-(im[2]-fw))/fw);B[o+3]=255*mi*lisse01((-di+(n-.5)*26+K*.6)/14)*fd}else B[o+3]=0}
masqueFumee.x.putImageData(masqueFumee.d,0,0);masqueImage.x.putImageData(masqueImage.d,0,0);
const x=c.getContext('2d'),a=calqueImage.getContext('2d'),q=calqueFumee.getContext('2d');for(const g of[a,q,x]){g.globalCompositeOperation='source-over';g.globalAlpha=1;g.clearRect(0,0,cw,ch);g.imageSmoothingEnabled=true}
const gr=q.createLinearGradient(0,0,0,ch);gr.addColorStop(0,fumee.col[0]);gr.addColorStop(1,fumee.col[1]);q.fillStyle=gr;q.fillRect(0,0,cw,ch);q.globalCompositeOperation='destination-in';q.drawImage(masqueFumee.c,0,0,cw,ch);
x.globalAlpha=1;x.drawImage(calqueFumee,0,0);
// image : couvre son cadre sur ordinateur ; sur téléphone (bande basse), dézoomée pour en montrer l'essentiel, sur un fond de la même image floutée
if(im){const b=fumee.v.bm,iw0=(im[2]-im[0])*r,ih0=(im[3]-im[1])*r,x0=im[0]*r,y0=im[1]*r-up*r,sv=Math.max(iw0/b.width,ih0/b.height),s=fumee.tel?Math.max(Math.min(iw0/b.width,ih0/b.height),sv*.6):sv,iw=b.width*s,ih=b.height*s;
if(fumee.tel&&fumee.v.bl)a.drawImage(fumee.v.bl,x0+(iw0-b.width*sv)/2,y0+(ih0-b.height*sv)/2,b.width*sv,b.height*sv);
a.drawImage(b,x0+(iw0-iw)/2,y0+(ih0-ih)/2,iw,ih);a.globalCompositeOperation='destination-in';a.drawImage(masqueImage.c,0,0,cw,ch);x.globalAlpha=.8;x.drawImage(calqueImage,0,0)}
x.globalAlpha=1;relancerFumee()};
