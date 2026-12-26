// Characters. Each figure is sculpted from blended solids (signed distance fields), turned into a smooth mesh, and posed on the GPU.
import * as THREE from 'three';import{vn,slim}from'./util.js';import{LITE}from'./lite.js';import{load,save,slices}from'./store.js';
const{abs,min,max,sqrt,sin,cos,hypot,atan2,PI,floor,exp}=Math,cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t;
// ---- solids
const ell=(cx,cy,cz,a,b,c)=>(x,y,z)=>{x-=cx;y-=cy;z-=cz;const p=x/a,q=y/b,r=z/c,k=sqrt(p*p+q*q+r*r);if(k<1e-5)return-min(a,b,c);const u=p/a,v=q/b,w=r/c;return k*(k-1)/sqrt(u*u+v*v+w*w)};
const sph=(a,b,c,r)=>(x,y,z)=>sqrt((x-a)**2+(y-b)**2+(z-c)**2)-r;
const cap=(A,B,r0,r1=r0)=>{const[a,b,c]=A,d=B[0]-a,e=B[1]-b,f=B[2]-c,L=d*d+e*e+f*f;return(x,y,z)=>{x-=a;y-=b;z-=c;const t=cl((x*d+y*e+z*f)/L);return sqrt((x-d*t)**2+(y-e*t)**2+(z-f*t)**2)-r0-(r1-r0)*t}};
const box=(a,b,c,w,h,d,r)=>(x,y,z)=>{const p=abs(x-a)-w+r,q=abs(y-b)-h+r,s=abs(z-c)-d+r;return hypot(max(p,0),max(q,0),max(s,0))+min(max(p,q,s),0)-r};
const smin=(a,b,k)=>{const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k*.25},smax=(a,b,k)=>-smin(-a,-b,k);
const U=(k,...f)=>(x,y,z)=>{let d=f[0](x,y,z);for(let i=1;i<f.length;i++)d=smin(d,f[i](x,y,z),k);return d};
const cut=(f,g,k=.01)=>(x,y,z)=>smax(f(x,y,z),-g(x,y,z),k);
const both=f=>(x,y,z)=>f(abs(x),y,z);
// body of revolution with an oval section that changes with height: rings [y, cz, rx, rz]
const tube=(R,k=.018)=>{const n=R.length,y0=R[0][0],y1=R[n-1][0];return(x,y,z)=>{const Y=cl(y,y0,y1);let i=0;while(i<n-2&&Y>R[i+1][0])i++;const A=R[max(i-1,0)],B=R[i],C=R[i+1],D=R[min(i+2,n-1)],t=(Y-B[0])/(C[0]-B[0]),t2=t*t,t3=t2*t,g=j=>.5*(2*B[j]+(C[j]-A[j])*t+(2*A[j]-5*B[j]+4*C[j]-D[j])*t2+(3*B[j]-A[j]-3*C[j]+D[j])*t3);const a=max(g(2),.01),b=max(g(3),.01),q=z-g(1),p=x/a,r=q/b,m=sqrt(p*p+r*r);const d=m<1e-4?-min(a,b):m*(m-1)/sqrt((p/a)**2+(r/b)**2);return smax(d,max(y0-y,y-y1),k)}};
// ---- mesher: surface nets, with each vertex pulled on to the true surface
function net(f,B,h){const[x0,y0,z0,x1,y1,z1]=B,nx=Math.ceil((x1-x0)/h)+2,ny=Math.ceil((y1-y0)/h)+2,nz=Math.ceil((z1-z0)/h)+2,V=new Float32Array(nx*ny*nz),I=(i,j,k)=>i+nx*(j+ny*k),S=4,R=S*h*.87*1.7+.012;
  for(let k=0;k<nz;k+=S)for(let j=0;j<ny;j+=S)for(let i=0;i<nx;i+=S){const m=(S-1)/2,d=f(x0+(i+m)*h,y0+(j+m)*h,z0+(k+m)*h),far=abs(d)>R;for(let c=k;c<min(k+S,nz);c++)for(let b=j;b<min(j+S,ny);b++)for(let a=i;a<min(i+S,nx);a++)V[I(a,b,c)]=far?d:f(x0+a*h,y0+b*h,z0+c*h)}
  const id=new Int32Array(nx*ny*nz).fill(-1),P=[],N=[],T=[],e=.0011,g=(x,y,z)=>[f(x+e,y,z)-f(x-e,y,z),f(x,y+e,z)-f(x,y-e,z),f(x,y,z+e)-f(x,y,z-e)];const c=new Float32Array(8);
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){let s=0;for(let q=0;q<8;q++){c[q]=V[I(i+(q&1),j+(q>>1&1),k+(q>>2))];if(c[q]<0)s++}if(!s||s==8)continue;let n=0,X=0,Y=0,Z=0;for(let q=0;q<8;q++)for(let b=1;b<8;b<<=1){const r=q|b;if(r==q||(c[q]<0)==(c[r]<0))continue;const t=c[q]/(c[q]-c[r]);X+=(q&1)+(b==1?t:0);Y+=(q>>1&1)+(b==2?t:0);Z+=(q>>2)+(b==4?t:0);n++}
    let x=x0+(i+X/n)*h,y=y0+(j+Y/n)*h,z=z0+(k+Z/n)*h,G;for(let q=0;q<2;q++){const d=f(x,y,z);G=g(x,y,z);const l=(G[0]**2+G[1]**2+G[2]**2)/(4*e*e)||1,m=cl(d/l,-h*.6,h*.6)/(2*e);x-=G[0]*m;y-=G[1]*m;z-=G[2]*m}G=g(x,y,z);const l=hypot(...G)||1;id[I(i,j,k)]=P.length/3;P.push(x,y,z);N.push(G[0]/l,G[1]/l,G[2]/l)}
  for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const a=V[I(i,j,k)]<0;const Q=(b,p,q,r,s)=>{if(a==b)return;const A=id[p],B=id[q],C=id[r],D=id[s];if(A<0||B<0||C<0||D<0)return;a?T.push(A,B,C,A,C,D):T.push(A,C,B,A,D,C)};
    Q(V[I(i+1,j,k)]<0,I(i,j-1,k-1),I(i,j,k-1),I(i,j,k),I(i,j-1,k));Q(V[I(i,j+1,k)]<0,I(i-1,j,k-1),I(i-1,j,k),I(i,j,k),I(i,j,k-1));Q(V[I(i,j,k+1)]<0,I(i-1,j-1,k),I(i,j-1,k),I(i,j,k),I(i-1,j,k))}
  return{P,N,T}}
// ---- anatomy. Arms are modelled a little away from the body so sleeves and sides stay separate, then lowered by the rig
const AN=.35,SX=.162,SY=1.375,SZ=-.008,sa=sin(AN),ca=cos(AN),arm=(s,t,z=0,o=0)=>[s*(SX+sa*t+ca*o),SY-ca*t+sa*o,SZ+z],UP=.262,LO=.242;
const wr=(x,y,z)=>vn(x*23+40,y*23+z*17+40)-.5;
const G={garment:0,head:1,hand:2,held:3,leg:4,skirt:6,body:7,fixed:8,hang:9,cape:10};
const TM=[[.84,-.005,.158,.112],[.95,-.004,.16,.116],[1.08,0,.15,.108],[1.22,.002,.168,.12],[1.32,-.002,.172,.12],[1.385,-.008,.138,.099],[1.44,-.01,.084,.074],[1.485,-.008,.06,.06]],TF=[[.84,-.006,.164,.118],[.95,-.006,.16,.116],[1.08,.002,.127,.097],[1.2,.012,.146,.119],[1.3,.006,.15,.114],[1.375,-.006,.122,.093],[1.435,-.01,.076,.069],[1.482,-.008,.055,.057]];
// Everyone has storybook proportions: big head, big eyes, button nose, short legs (CQ in the rig). o.real keeps the statues lifelike.
const MEM=new Map,key=(o,q)=>'p'+(LITE?LITE.tier:0)+q+JSON.stringify(o),geo=([P,N,R,I])=>{const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('aR',new THREE.BufferAttribute(R,4));g.setIndex(new THREE.BufferAttribute(I,1));return slim(g)};
export function sculpt(o,q=1){const k=key(o,q);let d=MEM.get(k);if(d)MEM.delete(k);else{const g=form(o,q);let s;while(!(s=g.next()).done);d=s.value}return d.map(geo)}
export async function presculpt(o,q=1){const k=key(o,q);if(MEM.has(k))return;let d=await load(k);if(!d){d=await slices(form(o,q));save(k,d)}MEM.set(k,d)}
// walking food: an apple and a momo, with a face, short limbs and their own wardrobe. Parts: 11 body, 12 arms, 13 legs
function fruit(o,add){const ap=o.fruit=='apple',w=o.wx??1,s1=x=>x<0?-1:1,ey=ap?.8:.68,ez=ap?.338:.352,H=ap?1.05:.95,rh=ap?.31:.27;
  const mt=tube([[.26,0,.3,.3],[.38,0,.44,.43],[.6,0,.49,.47],[.84,0,.385,.37],[.99,0,.2,.2],[1.09,0,.095,.095],[1.16,0,.125,.125],[1.2,0,.07,.07]],.03);
  const bd=ap?(x,y,z)=>{const Y=y-.74,k=1+max(-Y,0)*.3,a=atan2(x,z);return smax(hypot(x*k,Y*1.03,z*k)-.45-.014*cos(a*5)*ss(.62,.34,y)-.01*cos(a*5+1)*ss(.98,1.12,y),-sph(0,1.29,0,.13)(x,y,z),.16)}:(x,y,z)=>{const d=mt(x,y,z)+.034*abs(sin(atan2(x,z)*6+y*5))*ss(.74,.95,y)-.006;return w>1?smax(d,y-1.03,.03):d};
  const B=[-.54,.22,-.54,.54,1.26,.54];add(bd,11,ap?30:33,.0145,B);
  const hat=w>1;if(ap){if(!hat||w==4){}if(!hat)add(cap([0,1.1,0],[.045,1.33,-.02],.019,.027),11,12,.0095,[-.05,1.05,-.07,.1,1.38,.05]);const lx=hat?.3:.17,ly=hat?1.2:1.27;add((x,y,z)=>{const u=(x-lx)*.93+(y-ly)*.37,v=(y-ly)*.93-(x-lx)*.37+u*u*1.6;return ell(0,0,0,.135,.014,.062*(1-.0*u))(u,v,z+.01)},11,31,.0085,[lx-.17,ly-.13,-.09,lx+.17,ly+.11,.08])}
  for(const s of[-1,1])add(sph(s*.15,ey,ez,.1),11,15,.0125,[s*.15-.11,ey-.11,ez-.11,s*.15+.11,ey+.11,ez+.11]);
  // clothes
  const shell=(t,k)=>(x,y,z)=>smax(abs(bd(x,y,z)-k)-.013-.004*sin(atan2(x,z)*18),max(y-t-.03*sin(atan2(x,z)*2+1.57),.3-y),.012);
  if(w==0){const ln=both(ell(.152,ey,ez+.085,.122,.103,.034));add((x,y,z)=>min(ln(x,y,z),cap([-.06,ey+.035,ez+.105],[.06,ey+.035,ez+.105],.014)(x,y,z),both(cap([.26,ey+.03,ez+.07],[ap?.4:.45,ey+.03,.16],.014))(x,y,z)),11,34,.0115,[-.47,ey-.12,.06,.47,ey+.12,ez+.14])}
  if(w==1||w==4){const y0=ap?.5:.43;add((x,y,z)=>smin(smax(abs(bd(x,y,z)-.022)-.03,abs(y-y0+z*.05)-.052,.03),smax(abs(bd(x,y,z)-.05)-.02,max(abs(x-.19)-.05,y-y0,y0-.2-y),.02),.012),11,36,.0135,[-.55,y0-.24,-.55,.55,y0+.1,.58])}
  if(w==2)add(shell(ap?.56:.48,.03),11,37,.0145,[-.56,.24,-.56,.56,.66,.56]);
  if(w==3)add(shell(ap?.54:.46,.032),11,38,.0145,[-.56,.24,-.56,.56,.64,.56]);
  if(w==2){const t=tube([[H-.03,0,rh,rh],[H+.03,0,rh+.004,rh+.004],[H+.17,0,rh-.02,rh-.02],[H+.2,0,rh-.05,rh-.05]],.02);add((x,y,z)=>t(x,y+z*.12,z),11,37,.0135,[-.36,H-.12,-.36,.36,H+.28,.36])}
  if(w==3)add((x,y,z)=>{const Y=y+z*.1,r=hypot(x,z);return smin(smax(ell(0,H,0,rh,.23,rh)(x,Y,z),H-Y,.02),hypot(max(abs(r-rh*.8)-rh*.62,0),Y-H+.03+max(r-rh,0)*.35)-.016,.03)},11,38,.0135,[-.48,H-.2,-.48,.48,H+.28,.48]);
  if(w==4){add((x,y,z)=>{const Y=y+z*.12,a=atan2(x,z),r=hypot(x,z);return smin(smax(ell(0,H,0,rh,.27,rh)(x,Y,z),H-Y,.02)-.004*cos(a*30),hypot(max(abs(r-rh+.02)-.012,0),max(abs(Y-H-.01)-.03,0))-.03-.004*cos(a*26),.01)},11,36,.0135,[-.4,H-.14,-.4,.4,H+.34,.4]);add((x,y,z)=>sph(0,H+.31,-.03,.078)(x,y,z)-.016*(vn(x*70+50,y*70+z*50+50)-.4),11,8,.013,[-.11,H+.2,-.14,.11,H+.42,.08])}
  // arms, white gloves or mittens, legs and shoes
  add(both(U(.02,cap([.38,.7,.02],[.53,.6,.05],.042,.038),cap([.53,.6,.05],[.6,.49,.09],.038,.036))),12,2,.0115,[-.66,.43,-.04,.66,.76,.15],s1);
  add(both(U(.02,ell(.625,.44,.1,.062,.078,.066),cap([.6,.46,.12],[.575,.44,.185],.026,.024))),12,w==4?3:8,.0115,[-.71,.34,.01,.71,.53,.23],s1);
  add(both(cap([.15,.36,0],[.155,.09,0],.05,.046)),13,2,.0115,[-.22,.03,-.07,.22,.42,.07],s1);
  const bt=w>2||o.skates;add(both((x,y,z)=>{let d=ell(.16,.062,.045,.086,.074,.142)(x,y,z);if(bt)d=smin(d,smax(cap([.156,.08,0],[.156,.2,0],.07,.078)(x,y,z),y-.2,.012),.03);return smax(d,.008-y,.01)}),13,o.skates||w==3?35:w==4?3:5,.0115,[-.26,-.01,-.12,.26,.22,.21],s1);
  if(o.skates){const wh=[-.05,.02,.09,.16].map(q=>(x,y,z)=>{const r=hypot(y+.068,z-q);return hypot(max(r-.022,0),max(abs(x-.16)-.012,0))-.0125});add(both(box(.16,-.02,.055,.022,.026,.13,.008)),13,19,.0095,[-.2,-.06,-.1,.2,.02,.21],s1);add(both((x,y,z)=>min(...wh.map(f=>f(x,y,z)))),13,20,.0075,[-.2,-.11,-.1,.2,-.02,.21],s1)}}
function*form(o,q){const L=[],f=o.f,kid=o.kid,real=o.real,hs=min((o.hs||1.1)-1+(real?0:kid?.32:.4),.62),add=(fn,part,slot,h,B,w,lo)=>L.push({f:fn,p:part,s:slot,h,B,w,lo,fine:lo===.012,big:slot==15?.017:part>=G.head&&part<2||part>=9?.026:part==G.leg&&h<.01?.03:0});const b=(o.bulk||0)+(real?0:.005),skin=kid?17:f?16:0,hd=G.head+hs,hg=G.hang+hs;
  if(o.fruit)fruit(o,add);else{
  // --- head
  const soft=!real,jw=soft?(kid?.083:f?.079:.085):f?.0715:.08,eR=soft?(kid?.0345:f?.0335:.0315):f?.0272:.025,ey=soft?1.607:1.612,ex=soft?.0462:.042,ez=soft?.0705:.079;
  const face=(()=>{const cr=ell(0,1.64,-.012,.108,.112,.12),jaw=soft?ell(0,1.56,.014,jw,.074,.084):ell(0,1.553,.014,jw,.08,.083),ck=soft?sph(.05,1.562,.052,.043):sph(.045,1.566,.058,.036),chin=sph(0,soft?1.503:f?1.494:1.488,.056,f||kid?.019:soft?.023:.026),brow=cap([.02,1.655,.088],[.062,1.655,.07],.013,.01),sock=ell(ex,ey,.121,eR*1.13,eR*.93,.023),n1=soft?cap([0,1.602,.1],[0,1.578,.1165],.005,f||kid?.0112:.0132):cap([0,1.622,.098],[0,1.581,f?.12:.125],.008,f?.0125:.0152),n2=sph(.0105,1.573,.107,soft?.006:f?.0075:.0095),up=cap([0,1.5365,.0945],[.017,1.534,.0885],.0075,.004),dn=cap([0,1.523,.0935],[.015,1.525,.088],f?.0092:.0082,.005),ear=cut(ell(.107,1.6,-.014,.012,.031,.021),ell(.121,1.602,-.008,.009,.021,.013),.006),neck=cap([0,1.36,-.014],[0,1.53,-.014],f?.044:.053,f?.041:.049);
    return(x,y,z)=>{const X=abs(x);let d=smin(cr(x,y,z),jaw(x,y,z),.055);d=smin(d,ck(X,y,z),.035);d=smin(d,chin(x,y,z),.04);if(!f&&real)d=smin(d,brow(X,y,z),.022);d=smax(d,-sock(X,y,z),.02);d=smin(d,n1(x,y,z),.018);d=smin(d,n2(X,y,z),.011);d=smin(d,smin(up(X,y,z),dn(X,y,z),.002),.009);d=smin(d,ear(X,y,z),.008);return smin(d,neck(x,y,z),.024)}})();
  add(face,hd,skin,.0054,[-.13,1.38,-.15,.13,1.77,.155]);
  for(const s of[-1,1])add(sph(s*ex,ey,ez,eR),hd,15,.0062,[s*ex-.03,ey-.03,ez-.03,s*ex+.03,ey+.03,ez+.03],0,.011);
  const hat=o.beanie||o.topi||o.beret||o.turban||o.load||o.rain,gro=(x,y,z,a=46)=>{const t=atan2(x,z+.03);return.0032*sin(t*a*.5+3*vn(t*4+9,y*14+3))+.004*(vn(t*9+30,y*7)-.5)};
  if(!o.dhatu&&!o.turban){const fh=f?ell(0,1.578,.118,.079,.092,.075):ell(0,1.572,.112,.1,.103,.085),long=o.long||o.braid||o.braids;
    const sh=U(.03,ell(0,1.645,-.018,.119,.122,.127),ell(f?0:.02,1.7,.012,.102,.072,.112)),nape=long?1.46:1.535;
    let hr=(x,y,z)=>{let d=sh(x,y,z)-gro(x,y,z)+(f?max(0,.012-abs(x))*.5*(y>1.69?1:0):0);d=smax(d,-fh(x,y,z),.014);if(!long)d=smax(d,-ell(.116,1.592,.0,.03,.036,.034)(abs(x),y,z),.01);d=smax(d,nape-y,.02);return hat?smax(d,y-1.7,.01):d};
    if(!f&&!hat){const h0=hr,q1=cap([-.045,1.735,.07],[.055,1.75,.075],.03,.026),q2=cap([.0,1.742,.03],[.05,1.765,.03],.034,.03);hr=(x,y,z)=>smin(smin(h0(x,y,z),q1(x,y,z)-gro(x*2,y,z),.03),q2(x,y,z)-gro(x*2,y,z),.03)}
    add(hr,hd,4,.0068,[-.145,1.45,-.17,.145,hat?1.715:1.81,.13]);
    if(o.long){const bk=tube([[1.24,-.115,.035,.022],[1.3,-.12,.075,.03],[1.42,-.112,.092,.04],[1.54,-.078,.1,.062],[1.64,-.05,.1,.075]],.02),lk=both(cap([.1,1.63,.012],[.098,1.4,.062],.026,.017));add((x,y,z)=>smin(bk(x,y,z),lk(x,y,z),.02)-gro(x,y,z,60)*1.3,hg,4,.0085,[-.15,1.22,-.18,.15,1.69,.12])}
    if(o.braids||o.braid){const bs=[];for(const s of o.braids?[-1,1]:[1])for(let i=0;i<9;i++){const t=i/8,x=o.braids?s*(.096-.012*t):.035,z=o.braids?mix(.035,.108,ss(0,.5,t)):mix(-.1,-.135,t);bs.push(ell(x+(i%2?.0075:-.0075),1.56-t*.29,z,.02-.005*t,.026,.0195-.004*t))}const fn=(x,y,z)=>{let d=9;for(const c of bs)d=smin(d,c(x,y,z),.009);return d-gro(x*3,y,z,40)*.5};add(fn,hg,4,.0072,[-.14,1.22,-.17,.14,1.6,.15]);const tie=both(ell(o.braids?.084:.035,1.262,o.braids?.108:-.135,.014,.009,.014));add(o.braids?tie:ell(.035,1.262,-.135,.014,.009,.014),hg,3,.0075,[-.11,1.24,-.16,.11,1.285,.13])}
    if(o.bun)add((x,y,z)=>sph(0,1.66,-.145,.045)(x,y,z)-gro(x*2,y,z),hd,4,.008,[-.06,1.6,-.21,.06,1.72,-.08])}
  if(o.mask){const eh=both(sph(ex,ey,ez+.022,eR*1.13));add((x,y,z)=>smax(smax(face(x,y,z)-.0042,abs(y-1.61-abs(x)*.12)-.043+abs(x)*.06,.006),-eh(x,y,z),.004),hd,3,.0052,[-.125,1.56,.0,.125,1.68,.15])}
  if(o.must)add(both((x,y,z)=>U(.006,cap([.003,1.5478,.1075],[.03,1.5415,.0975],.0066,.0062),cap([.03,1.5415,.0975],[.047,1.547,.082],.0058,.0022))(x,y,z)),hd,4,.0052,[-.056,1.525,.06,.056,1.565,.125],0,.012);
  // --- headwear, worn slightly up at the front
  const tl=(y,z)=>y-z*.2;
  if(o.beanie){const dm=ell(0,1.672,-.014,.128,.128,.139),cf=ell(0,1.69,-.012,.134,.034,.146);add((x,y,z)=>{const t=atan2(x,z+.012);let d=smax(dm(x,y,z),1.675-tl(y,z),.01)-.0016*cos(t*44);const e=smax(cf(x,tl(y,z),z),abs(tl(y,z)-1.69)-.022,.016)-.0022*cos(t*36);return smin(d,e,.005)},hd,3,.0074,[-.15,1.61,-.17,.15,1.82,.16]);if(o.pom)add((x,y,z)=>sph(0,1.822,-.018,.036)(x,y,z)-.007*(vn(x*130+50,y*130+z*90+50)-.4),hd,8,.0072,[-.05,1.77,-.07,.05,1.875,.04])}
  if(o.topi){const t=tube([[1.668,-.012,.12,.133],[1.7,-.012,.122,.135],[1.765,-.012,.116,.129],[1.788,-.012,.108,.12]],.012);add((x,y,z)=>t(x,tl(y,z),z)-.004*ss(1.7,1.69,tl(y,z)),hd,6,.0082,[-.145,1.61,-.17,.145,1.83,.15])}
  if(o.beret)add((x,y,z)=>U(.02,ell(-.018,1.742,-.02,.142,.03,.148),ell(0,1.71,-.012,.118,.03,.13))(x,tl(y,z),z),hd,3,.009,[-.18,1.63,-.19,.15,1.81,.16]);
  if(o.turban)add((x,y,z)=>{const Y=tl(y,z);return smax(ell(0,1.728,-.02,.15,.085,.158)(x,Y,z),1.665-Y,.02)-.007*abs(sin((Y+abs(x)*.55)*75))},hd,3,.0085,[-.175,1.61,-.2,.175,1.86,.17]);
  if(o.dhatu){const sc=U(.03,ell(0,1.645,-.02,.124,.128,.134),ell(0,1.545,-.055,.085,.06,.075)),op=ell(0,1.575,.128,.083,.104,.1),kn=U(.012,ell(0,1.535,-.135,.03,.02,.02),cap([.012,1.53,-.137],[.05,1.36,-.15],.016,.026),cap([-.012,1.53,-.137],[-.04,1.38,-.148],.016,.024));add((x,y,z)=>{let d=sc(x,y,z)-.003*sin((y+z*.8)*95)*ss(.06,-.02,z);d=smax(d,-op(x,y,z),.008);return smin(d,kn(x,y,z),.015)},hd,13,.0078,[-.145,1.33,-.185,.145,1.79,.125])}
  if(o.load)add((x,y,z)=>abs(ell(0,1.67,-.012,.124,.12,.136)(x,y,z))-.004+max(0,abs(tl(y,z)-1.685)-.016),hd,12,.0075,[-.14,1.63,-.17,.14,1.74,.15]);
  if(o.rain){const sh=U(.05,ell(0,1.655,-.02,.152,.158,.163),ell(0,1.52,-.035,.118,.09,.11)),op=ell(0,1.592,.15,.1,.108,.12);add((x,y,z)=>smin(smax(sh(x,y,z)-.0*x,-op(x,y,z),.014),smax(abs(op(x,y,z))-.011,max(abs(sh(x,y,z))-.03,1.6-y),.01),.012),hd,29,.0088,[-.19,1.4,-.21,.19,1.85,.19])}
  if(o.shades){const ln=both(ell(ex+.001,ey-.001,ez+.034,.041,.036,.0125));add((x,y,z)=>min(ln(x,y,z),cap([-.02,ey+.012,ez+.041],[.02,ey+.012,ez+.041],.0052)(x,y,z),both(cap([ex+.036,ey+.01,ez+.028],[.118,ey+.012,-.01],.005))(x,y,z)),hd,34,.0056,[-.135,ey-.045,-.03,.135,ey+.045,.13])}
  // --- top: torso and sleeves in one piece so shoulders are smooth
  const T=(f?TF:TM).map(r=>[r[0],r[1],r[2]+b*(r[0]<1.42?1:.35),r[3]+b*(r[0]<1.42?1.15:.4)]);if(o.coat){const w=f?.2:.195;T.splice(0,1,[o.coat,-.004,w+b*.8+(.84-o.coat)*.1,.15+b+(.84-o.coat)*.08],[mix(o.coat,.92,.55),-.004,w-.012+b*.8,.138+b])}
  const tor=tube(T,.02),sl=both(U(.02,cap(arm(1,.022,0,-.006),arm(1,UP),(f?.045:.052)+b*.55,(f?.044:.05)+b*.7),cap(arm(1,UP),arm(1,UP+LO),(f?.044:.05)+b*.7,(f?.036:.04)+b*.7))),puf=o.puffer,held=o.held,GP=held?G.held:G.garment;
  const fold=(x,y,z)=>{const X=abs(x),t=(X-SX)*sa+(SY-y)*ca,on=X>.2?1:0;return on?.003*sin(t*80+sin(z*40+X*20)*1.8)*exp(-(((t-UP)/.07)**2))+.0018*sin(t*95+z*30)*ss(.42,.5,t):.0038*sin(y*70+X*26+z*9)*exp(-(((y-1.07)/.075)**2))+.0025*wr(x,y,z)};
  const qu=(x,y,z)=>{const X=abs(x),t=X>.205+b?(X-SX)*sa+(SY-y)*ca:SY-y+.4;return.0085*sqrt(abs(sin(t*PI/.074)))-.006};
  const hem=(x,y,z)=>o.coat&&y<.95?.0075*sin(atan2(x,z)*(f?7:5)+1)*ss(.95,o.coat,y):0;
  const top=(x,y,z)=>smin(tor(x,y,z),sl(x,y,z),.05)-(puf?qu(x,y,z):fold(x,y,z))-hem(x,y,z);const hood=o.hood&&U(.03,cap([-.06,1.468,-.075],[.06,1.468,-.075],.034),ell(0,1.42,-.125,.085,.075,.036)),col=(x,y,z)=>max(abs(tube([[1.425,-.01,.079,.078],[1.47,-.006,.073,.077],[1.515,.0,.077,.083]],.004)(x,y,z))-.0075,1.43-y,y-1.512+z*.12);
  const wA=(x,y,z)=>{const d=tor(x,y,z)-sl(x,y,z);return ss(-.022,.045,d)*(x<0?-1:1)},GB=[-.42,(o.coat||.84)-.03,-.22,.42,1.54,.21];
  add(o.collar===0?top:(x,y,z)=>{let d=smin(top(x,y,z),col(x,y,z),.006);return hood?smin(d,hood(x,y,z),.012):d},GP,o.top??1,.0098,GB,wA);
  if(o.cuff)add(both(cap(arm(1,UP+LO-.022),arm(1,UP+LO+.012),.041+b*.7,.037+b*.6)),held?G.held:G.hand,o.cuff,.0085,[-.42,.84,-.08,.42,.98,.07],x=>x<0?-1:1);
  if(o.sadri){const v=tube([[.86,-.004,.172,.127],[1.06,-.002,.163,.12],[1.24,0,.181,.131],[1.34,-.004,.181,.128],[1.41,-.012,.135,.1],[1.462,-.014,.085,.08]],.012);add((x,y,z)=>{let d=v(x,y,z)-.002*wr(x,y,z);d=smax(d,-both(cap(arm(1,-.03),arm(1,.13),.066,.062))(x,y,z),.012);const n=abs(x)-.045*ss(1.24,1.46,y);return z>0?smax(d,-max(n,1.24-y),.008):d},G.body,7,.0098,[-.21,.83,-.17,.21,1.49,.16])}
  if(o.belt){const bt=tube(T,.02);add((x,y,z)=>smax(bt(x,y,z)-.015,abs(y-.985)-.03,.008),G.body,27,.0095,[-.24,.94,-.2,.24,1.03,.2])}
  if(o.cape){const cp=tube([[.3,-.05,.3,.25],[.7,-.035,.262,.205],[1.1,-.012,.222,.172],[1.33,-.006,.2,.142],[1.42,-.012,.135,.112],[1.47,-.012,.096,.096]],.012);add((x,y,z)=>{const a=atan2(x,-z);return smax(abs(cp(x,y,z)-.012*sin(a*9)*ss(1.4,.7,y))-.0095,z+.03-ss(1.34,1.44,y)*.12,.01)},G.cape,28,.0125,[-.35,.26,-.36,.35,1.5,.13])}
  if(o.shawl){const s1=tube([[.78,.012,.225,.185],[.95,.012,.238,.178],[1.15,.006,.24,.168],[1.31,-.002,.212,.142],[1.41,-.01,.138,.105],[1.475,-.01,.08,.08]],.014),op=ell(.02,.86,.2,.062,.24,.12);add((x,y,z)=>{const a=atan2(x,z);return smax(s1(x,y,z)-.0085*sin(a*8+y*5)*ss(1.4,1.0,y)-.007*max(0,sin((y+abs(x)*.6)*46))*ss(1.18,1.36,y),-op(x,y,z),.014)},G.body,10,.0115,[-.28,.75,-.21,.28,1.5,.23])}
  if(o.stole){const dr=both(U(.02,cap([.075,1.45,-.02],[.09,1.4,.09],.03,.032),cap([.09,1.4,.09],[.085,.95,.118],.032,.036)));add((x,y,z)=>max(dr(x,y,z)*.8+.004*sin(x*170),-tor(x,y,z)-.004),G.body,3,.0095,[-.15,.88,-.08,.15,1.5,.18])}
  if(o.scarf){const s=(x,y,z)=>{const r=hypot(x,(z+.004)*.93);return hypot(r-.083,(y-1.462-z*-.12)*.8)-.03-.004*sin(atan2(x,z)*3+y*70)},e=U(.012,cap([.035,1.44,.092],[.05,1.2,.128+b],.026,.03),cap([.02,1.43,.095],[-.012,1.26,.13+b],.024,.027));add((x,y,z)=>min(s(x,y,z),e(x,y,z)-.0015*cos(x*330)),G.body,3,.0082,[-.13,1.15,-.13,.13,1.53,.19])}
  if(o.pack){const pk=U(.012,box(0,1.2,-.2-b,.125,.185,.066,.045),box(0,1.11,-.262-b,.088,.075,.028,.022)),st=(x,y,z)=>max(abs(top(x,y,z)-.004)-.0085,abs(abs(x)-.09-(1.44-y)*.06-1.3*max(0,1.3-y)**2)-.017,1.07-y,-.13-z,y-1.5);add((x,y,z)=>min(pk(x,y,z),st(x,y,z)),G.body,18,.0105,[-.17,.99,-.32-b,.17,1.47,.16+b])}
  if(o.load){add((x,y,z)=>box(0,1.21,-.34,.27,.25,.17,.05)(x,y,z)-.006*sin(y*60),G.body,12,.022,[-.31,.93,-.55,.31,1.49,-.13]);add((x,y,z)=>ell(.02,1.6,-.34,.22,.17,.16)(x,y,z)-.01*wr(x*2,y*2,z),G.body,3,.022,[-.25,1.4,-.53,.27,1.8,-.15]);add(both(cap([.12,1.43,-.18],[.1,1.7,-.03],.009)),G.body,12,.011,[-.14,1.4,-.2,.14,1.72,0])}
  // --- hands with separate fingers; mittens in the distance
  const hb=[-.45,.72,-.075,.45,.94,.085],hw=x=>x<0?-1:1,HT=UP+LO,hand=both((()=>{const pl=(()=>{const c=arm(1,HT+.036,.002,0);return ell(c[0],c[1],c[2],.017,.042,.034)})(),wrst=cap(arm(1,HT-.03),arm(1,HT+.015),.024,.021),fg=[0,1,2,3].map(i=>{const z=(i-1.5)*.0168,l=[.1,.112,.107,.09][3-i];return U(.006,cap(arm(1,HT+.058,z,0),arm(1,HT+.058+l*.42,z*1.05,-.005),.0098,.0092),cap(arm(1,HT+.058+l*.42,z*1.05,-.005),arm(1,HT+.05+l*.86,z*1.02,-.022),.0092,.0074))}),th=U(.008,cap(arm(1,HT+.012,.022,-.004),arm(1,HT+.046,.043,-.012),.0125,.0108),cap(arm(1,HT+.046,.043,-.012),arm(1,HT+.077,.045,-.018),.0108,.0082));return(x,y,z)=>{let d=smin(pl(x,y,z),wrst(x,y,z),.02),e=9;for(const g of fg)e=min(e,g(x,y,z));d=smin(d,e,.01);return smin(d,th(x,y,z),.014)}})()),mit=both(U(.02,(()=>{const c=arm(1,HT+.068,.002,-.004);return ell(c[0],c[1],c[2],.026,.07,.038)})(),cap(arm(1,HT+.012,.024),arm(1,HT+.07,.048,-.01),.016,.014),cap(arm(1,HT-.03),arm(1,HT+.02),.026,.025)));
  const HP=held?G.held:G.hand;L.push({f:o.mitten?mit:hand,f2:mit,p:HP,s:o.mitten||o.glove?3:skin,h:o.mitten?.0075:.0052,B:hb,w:hw,big:.026});
  // --- legs
  const lx=.082;if(!o.skirt){const w=o.salwar?.012:o.slim?-.006:.006,leg=both(U(.03,cap([lx,.92,-.002],[lx+.004,.5,.008],.07+w*.3,.062+w),cap([lx+.004,.5,.008],[lx+.004,.13,-.006],.06+w,(o.salwar?.046:.05)+(o.slim?-.004:.003)))),pv=ell(0,.915,-.006,f?.146:.142,.1,.097);add((x,y,z)=>{const X=abs(x);return smax(smin(leg(x,y,z),pv(x,y,z),.03)-(o.salwar?.006*sin(atan2(X-lx,z)*6+y*8)*ss(.8,.3,y)+.005*sin(y*120)*ss(.24,.12,y):.0042*sin(y*92+X*40+z*20)*(exp(-(((y-.5)/.06)**2))+ss(.24,.13,y))+.003*wr(x,y,z)),.092+(o.boot&&!o.skates||o.skates?.115:0)-y,.008)},G.leg,o.bot??2,.0112,[-.22,.07,-.14,.22,1.02,.14],(x,y)=>ss(1.0,.82,y)*ss(0,.045,abs(x))*(x<0?-1:1))}
  else{const k=tube([[.1,0,.222,.21],[.35,0,.208,.19],[.65,0,.188,.16],[.88,0,.165,.128],[1.0,0,.14,.105]],.012);add((x,y,z)=>k(x,y,z)-.011*sin(atan2(x,z)*11+sin(y*6))*ss(.98,.3,y),G.skirt,o.bot??2,.0125,[-.27,.06,-.26,.27,1.03,.26])}
  const X=lx+.004;if(!o.skates){const u=U(.03,cap([X,.05,-.035],[X+.006,.043,.12],.043,.04),ell(X,.095,-.02,.044,.05,.056)),bt=o.boot&&cap([X,.09,-.008],[X,.225,-.004],.052,.064);add(both((x,y,z)=>{let d=u(x,y,z);if(bt)d=smin(d,smax(bt(x,y,z),y-.225,.012),.02);return smax(d,.02-y,.004)-.0012*sin(z*150)*(z>.02&&z<.09&&y>.06?1:0)}),G.leg,o.shoe??5,.0085,[-.16,0,-.11,.16,.27,.19],x=>x<0?-1:1);add(both((x,y,z)=>{const a=ell(X+.003,.018,.042,.05,.06,.13)(x,.018,z);return smax(a,abs(y-.016)-.013,.008)-.002}),G.leg,o.shoe==5||o.shoe==null?8:11,.0068,[-.16,-.012,-.11,.16,.045,.2],x=>x<0?-1:1)}
  else{const u=U(.03,cap([X,.045,-.03],[X+.004,.036,.12],.047,.043),cap([X,.08,-.012],[X,.245,-.016],.054,.06)),s1=x=>x<0?-1:1;add(both((x,y,z)=>smax(smax(u(x,y,z),y-.25+z*.25,.01),-.004-y,.006)-.002*sin(y*120)*(z>.02&&y>.07?1:0)),G.leg,3,.0082,[-.17,-.02,-.12,.17,.28,.19],s1);add(both(U(.004,box(X,.128,.036,.05,.012,.055,.008),box(X,.2,.02,.058,.011,.052,.008),box(X,.052,.08,.05,.01,.045,.007))),G.leg,8,.0078,[-.16,.03,-.05,.16,.22,.15],s1);add(both(box(X,-.03,.04,.02,.028,.13,.008)),G.leg,19,.0085,[-.12,-.07,-.12,.12,.01,.2],s1);
    const wh=[-.066,.004,.076,.146].map(z=>(x,y,q)=>{const r=hypot(y+.068,q-z);return hypot(max(r-.022,0),max(abs(x-X)-.006,0))-.0105});add(both((x,y,z)=>min(...wh.map(w=>w(x,y,z)))),G.leg,20,.0062,[-.12,-.11,-.11,.12,-.02,.19],s1)}
  if(o.staff)add(cap([-.3,0,.38],[-.3,1.35,.33],.014),G.fixed,12,.012,[-.33,-.02,.3,-.27,1.38,.41]);
  }
  const out=[];for(let[lod,k]of(o.lods||[1.35,3,5.2]).entries()){k*=q*(LITE&&lod<2?LITE.body:1);const P=[],N=[],R=[],I=[];const occ=(x,y,z)=>{let d=1;for(const l of L){const B=l.B;if(x<B[0]-.05||x>B[3]+.05||y<B[1]-.05||y>B[4]+.05||z<B[2]-.05||z>B[5]+.05)continue;d=min(d,l.f(x,y,z))}return d};
    for(const l of L){yield;if(lod==2&&l.fine)continue;const h=lod?max(l.lo||0,min(l.h*k,l.big||.043)):l.h*k,B=l.B.map((v,i)=>v+(i<3?-h:h)),m=net(lod&&l.f2||l.f,B,h),n=P.length/3,H=[];for(let i=0;i<m.P.length;i+=3){const x=m.P[i],y=m.P[i+1],z=m.P[i+2],a=m.N[i],b=m.N[i+1],c=m.N[i+2];const o1=occ(x+a*.02,y+b*.02,z+c*.02),o2=occ(x+a*.06,y+b*.06,z+c*.06),ao=cl(.5*max(o1,0)/.02+.5*max(o2,0)/.06,.12,1);H.push(o1<-.004&&o2<0?1:0);P.push(x,y,z);N.push(a,b,c);R.push(l.p,l.w?l.w(x,y,z):0,l.s,ao)}for(let i=0;i<m.T.length;i+=3){const a=m.T[i],b=m.T[i+1],c=m.T[i+2];if(!(H[a]&&H[b]&&H[c]))I.push(n+a,n+b,n+c)}}
    out.push([new Float32Array(P),new Float32Array(N),new Float32Array(R),P.length/3>65535?new Uint32Array(I):new Uint16Array(I)])}return out}
// ---- rig: aA = step phase, amount of movement, pose, personal seed. Poses: 0 walk, 1 sit, 2 umbrella, 3 talk, 4 statue, 5 skate, 6.x wave
export const RIG2=`
#ifndef CQ
#define CQ .28
#endif
attribute vec4 aR;attribute vec4 aA;
vec3 qX(vec3 p,float y,float z,float a){float c=cos(a),s=sin(a);p.y-=y;p.z-=z;return vec3(p.x,c*p.y-s*p.z+y,s*p.y+c*p.z+z);}vec3 qN(vec3 n,float a){float c=cos(a),s=sin(a);return vec3(n.x,c*n.y-s*n.z,s*n.y+c*n.z);}
vec3 qZ(vec3 p,float x,float y,float a){float c=cos(a),s=sin(a);p.x-=x;p.y-=y;return vec3(c*p.x-s*p.y+x,s*p.x+c*p.y+y,p.z);}vec3 qM(vec3 n,float a){float c=cos(a),s=sin(a);return vec3(c*n.x-s*n.y,s*n.x+c*n.y,n.z);}
void rig(inout vec3 p,inout vec3 n){float t=aA.x,A=aA.y,P=floor(aA.z+.001),fr=aA.z-P,k=floor(aR.x+.001),hs=1.+fract(aR.x+.0005),w=abs(aR.y),sd=aR.y<0.?-1.:1.,S=aA.w;float th=t+(sd>0.?0.:3.14159);
 bool sit=P==1.,sk=P==5.,wv=P==6.;float still=1.-min(A,1.);
 if(k>10.5){float q=uT*7.6,hop=abs(sin(t))*.07*A,sq=.045*A*cos(2.*t)+.014*sin(uT*2.2+S*9.)*still,wd=.1*A*sin(t);if(P==9.){hop=.1*abs(sin(q*.5));wd=.2*sin(q*.5);sq=.05*cos(q);}if(sk){hop=0.;wd=.12*sin(t)*A;}
  if(k==12.){float up=0.,sh=-.75*A*sin(th);if(P==2.&&sd<0.)up=1.9;if(P==3.){up=.5+.45*sin(uT*3.1+sd*2.+S*9.);}if(wv&&sd<0.)up=fr*(2.1+.35*sin(uT*8.5));if(P==9.){up=1.55+.55*sin(q+sd);sh=0.;}if(sk){up=.55;}if(sit){sh=-.6;}if(P==7.)up=fr*1.3;if(P==8.){up=-.35;sh=0.;}p=qX(p,.7,.02,sh);n=qN(n,sh);p=qZ(p,sd*.4,.7,sd*up);n=qM(n,sd*up);}
  if(k==13.){float hp=-.75*A*sin(th),kn=max(cos(th),0.)*.07*A;if(P==9.){hp=0.;kn=.09*max(sin(q*.5)*sd,0.);}if(sit){hp=-1.4;kn=0.;}if(sk){hp=.55*max(sin(th),0.)*A;}if(P==8.){hp=0.;kn=.2;}p=qX(p,.36,0.,hp);n=qN(n,hp);p.y+=kn;}
  if(P==8.){p.y-=.7;float c=cos(t),s=sin(t);p=vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);n=qN(n,t);p.y+=.47;return;}
  p=qZ(p,0.,.1,wd);n=qM(n,wd);p.y*=1.+sq;p.xz*=1.-sq*.55;p.y+=hop;p.z+=p.y*.07*A;if(sit)p.y+=.12;if(sk)p.y-=.0;return;}
 {float b=smoothstep(.55,.95,p.y)*(1.-smoothstep(1.3,1.47,p.y)),g=fract(S*13.7)-.35;p.x*=1.+b*g*.15;p.z*=1.+b*g*.24;float h=smoothstep(1.47,1.55,p.y);p.x*=1.+h*(fract(S*31.3)-.5)*.09;p.y+=h*(p.y-1.5)*(fract(S*17.9)-.5)*.10;}
 bool head=k==1.||k==9.;if(head){float h=smoothstep(1.43,1.52,p.y);vec3 c=vec3(0.,1.46,-.012);p=c+(p-c)*mix(1.,hs,k==9.?1.:h);p.y-=.026*(k==9.?1.:h);}
 if((k==0.||k==2.||k==3.)&&w>0.){
  float sh=.46*A*sin(th),el=-.16-.38*min(A,1.)-.14*A*sin(th),ou=.13,ez=0.;
  if(k==3.){sh=-.2+.03*sin(t)*A;el=-1.5;ou=-.03;}
  if(P==2.&&sd<0.){sh=-.55;el=-1.85;}
  if(P==3.){float g=sin(uT*2.1+S*20.+sd),q=sin(uT*3.3+S*9.);sh=-.25-.2*max(g,0.);el=-.9-.7*max(g,0.)*(sd>0.?1.:.4);ez=.25*q*max(g,0.);}
  if(sit){sh=-.42;el=-.85;}if(P==4.&&sd<0.){sh=-.6;el=-1.;}
  if(sk){sh=.15-.62*sin(th)*max(A,.25);el=-.75-.3*sin(th)*A;ou=.38;}
  if(P==9.){float q=sin(uT*7.6);sh=.08*q;el=-.12;ou=1.3+.3*q*sd;ez=.75+.45*q*sd;}
  if(P==7.){sh=mix(sh,-2.9,fr);el=mix(el,-.08,fr);ou=mix(ou,.04,fr);}
  if(wv&&sd<0.){sh=mix(sh,-.25,fr);el=mix(el,-.25,fr);ou=mix(ou,1.02,fr);ez=fr*(1.75+.3*sin(uT*8.5));}
  float s0=sd*.35*w;p=qZ(p,sd*.162,1.375,-s0);n=qM(n,-s0);float e=w*smoothstep(1.175,1.05,p.y);p=qX(p,1.113,-.008,el*e);n=qN(n,el*e);p=qZ(p,sd*.162,1.113,sd*ez*e);n=qM(n,sd*ez*e);
  p=qX(p,1.375,-.008,sh*w);n=qN(n,sh*w);p=qZ(p,sd*.162,1.375,sd*ou*w);n=qM(n,sd*ou*w);}
 if(k==4.&&w>0.){float hp=-.44*A*sin(th)-.03*A,kn=.1*A+.95*A*pow(max(cos(th),0.),1.6),an=-.28*A*max(sin(th-1.),0.)+.32*A*max(-sin(th+.35),0.);if(sit){hp=-1.5;kn=1.5;an=0.;}
  if(sk){float ps=max(sin(th),0.)*A;hp=-.5+.62*ps-.12*A*max(-sin(th),0.);kn=.82-.3*ps;an=-(hp+kn);p.x+=sd*ps*.26*clamp((.92-p.y)/.9,0.,1.)*w;}
  float a=an*(sk?smoothstep(.3,.2,p.y):smoothstep(.15,.08,p.y));p=qX(p,sk?.22:.1,-.01,a);n=qN(n,a);float e=kn*smoothstep(.57,.42,p.y);p=qX(p,.49,.004,e);n=qN(n,e);p=qX(p,.92,0.,hp*w);n=qN(n,hp*w);}
 if(k==6.||((k==0.||k==3.||k==7.)&&p.y<.99&&w<.5)){float q=clamp((.98-p.y)/.6,0.,1.);if(sit){if(k==6.){float e=1.42*smoothstep(.6,.4,p.y);p=qX(p,.5,-.03,e);n=qN(n,e);}float a=-1.38*smoothstep(0.,.16,q);p=qX(p,.95,0.,a);n=qN(n,a);}else{float s=smoothstep(-.12,.12,p.x)*2.-1.,f=smoothstep(-.09,.09,p.z);p.z+=sin(t)*s*.3*A*q*(k==6.?.75:1.);p.z*=1.+.3*q*min(A,1.);p.x*=1.+.05*q*sin(t*2.)*A;p.z+=.012*sin(uT*2.+S*30.+p.x*9.)*q*(1.+uWind);if(sk){p.z=p.z*(1.+.4*q)+.09*q;}}}
 if(head||k==0.||k==3.||k==7.){p.y+=sin(uT*1.6+S*9.)*.004*smoothstep(1.,1.4,p.y);p.z+=max(p.y-.9,0.)*.055*A;}
 if(head){float h=k==9.?1.:smoothstep(1.42,1.52,p.y),a=(sin(uT*.5+S*30.)*.32+sin(uT*.23+S*70.)*.2)*still*(P==4.||wv?0.:1.)*h,c=cos(a),s=sin(a);p.xz=mat2(c,-s,s,c)*p.xz;n.xz=mat2(c,-s,s,c)*n.xz;float d=(P==3.?.05*sin(uT*2.7+S*11.):.02*sin(uT*.8+S*5.))*h;p=qX(p,1.46,-.01,d);n=qN(n,d);if(wv){float r=.1*fr*h;p=qZ(p,0.,1.46,r);n=qM(n,r);}
  if(k==9.){float q=clamp((1.6-p.y)*2.6,0.,1.);p.x+=q*(.012*sin(uT*1.7+S*20.)+.02*sin(t)*A);p.z-=q*q*.05*A;}}
 if(k==10.){float q=clamp((1.38-p.y)/1.05,0.,1.),sw=min(A,1.5)+(P==7.?fr*.5:0.);p.z-=q*q*(.04+.34*sw+.05*uWind)+q*.03*(1.+sw)*sin(uT*(3.+4.*sw)+p.y*7.+p.x*5.);p.y+=q*q*.14*sw;p.x+=q*.02*sin(uT*2.3+p.y*5.);}
 if(k!=4.&&k!=6.&&k!=8.){float q=max(p.y-.92,0.);if(sk)p.z+=q*.3;p.x+=q*still*.022*sin(uT*.55+S*40.);}
 float tw=.1*A*sin(t)*smoothstep(1.,1.35,p.y)-.05*A*sin(t)*smoothstep(1.1,.9,p.y);if(k!=4.&&k!=8.){float c=cos(tw),s=sin(tw);p.xz=mat2(c,s,-s,c)*p.xz;p.x+=sin(t)*.014*A;}
 p.y+=.024*A*cos(2.*t)-.014*A;p.y-=clamp(p.y-.92,0.,.5)*CQ*.8;if(sit){p.y-=.44;p.z-=.02;}else{float lg=clamp(p.y,0.,.92);p.y-=lg*CQ;}if(sk)p.y-=.06;}\n`;
export const FR2=`varying float vSl,vSeed,vAO,vPz;varying vec3 vA,vB,vC,vK,vL,vNb;uniform float uPick;float kH,kR,kS;float sq(float x){return x*x;}\n`;
// colours, painted faces and cloth. kH = surface relief in metres, kR = roughness, kS = soft edge light
export const COL2=`{float s=floor(vSl+.5);vec3 L=vL;float ax=abs(L.x),an=atan(L.x,L.z+.01);kH=0.;kR=.88;kS=.35;vec3 c=vA;bool skin=s==0.||s==16.||s==17.;float male=s==0.?1.:0.;
 vec3 hair=mix(vec3(.014,.010,.008),vec3(.05,.024,.013),fract(vSeed*7.));if(vSeed>.86&&male+1.>0.)hair=vec3(.33,.32,.31);
 if(skin){c=vK;kR=.5;kS=.3;if(L.y>1.45&&L.z>.0){float q;
   q=exp(-(sq((ax-.062)/.024)+sq((L.y-1.562)/.017)));c=mix(c,min(vK*vec3(1.35,.62,.6),vec3(1.)),q*(male>.5?.55:.85));
   q=exp(-(sq(L.x/.014)+sq((L.y-1.578)/.012)))*smoothstep(.1,.118,L.z);c=mix(c,vK*vec3(1.1,.66,.6),q*.5);
   q=exp(-(sq((ax-.0455)/.036)+sq((L.y-1.609)/.03)));c=mix(c,vK*vec3(.82,.66,.64),q*.3);
   if(male>.5&&fract(vSeed*5.3)>.72){float bd=smoothstep(1.565,1.535,L.y+smoothstep(.03,.075,ax)*-.045)*smoothstep(1.455,1.48,L.y);bd=max(bd,exp(-sq((L.y-1.546)/.006))*step(ax,.036));float full=step(.7,fract(vSeed*5.3));c=mix(c,mix(vK*.62,hair*1.5,full),bd*(.45+.45*full)*(.75+.4*n2(L.xy*420.)));if(full>.5){kH+=bd*.0012*n2(L.xy*380.);kR=mix(kR,.85,bd);}}
   float mw=.026+.004*(1.-male),mx=ax/mw,ly=1.528+.0098*mx*mx,op=vPz>2.5&&vPz<3.5?max(0.,sin(uT*9.+vSeed*40.)*.6+sin(uT*5.3+vSeed*17.)*.5)*.011:0.;
   if(ax<mw&&L.z>.05){float e=sqrt(max(1.-mx*mx,0.));vec3 lip=mix(vK*vec3(.9,.52,.47),vec3(.62,.1,.12),s==16.?.42:.0);float up=smoothstep(.0085*e*(.75+.35*smoothstep(0.,.3,mx)),0.,L.y-ly)*step(ly,L.y),dn=smoothstep(.0108*e,.003*e,ly-L.y)*step(L.y,ly);c=mix(c,lip,clamp(up+dn,0.,1.)*(s==16.?.7:.4));kR=mix(kR,.32,clamp(up+dn,0.,1.));}
   q=smoothstep(.0014,.0005,abs(L.y-ly+op*.0)-op*sqrt(max(1.-mx*mx,0.)))*smoothstep(1.12,.95,mx);if(op>.002&&abs(L.y-ly)<op*.8&&L.y>ly+op*.15)c=mix(c,vec3(.75,.72,.68),q);else c=mix(c,vec3(.10,.022,.02),q*.9);
   float bx=(ax-.018)/.05,by=1.6615+.0105*sin(clamp(bx,0.,1.)*2.5)-(male>.5?.002:-.002);q=step(0.,bx)*step(bx,1.)*smoothstep((male>.5?.0068:s==17.?.0062:.0048)*(1.05-bx*.75),.001,abs(L.y-by));c=mix(c,hair,q*.9*(.65+.5*n2(vec2(L.x*900.+L.y*500.,L.y*120.))));
   q=exp(-sq((L.y-1.571)/.0032)-sq((ax-.0068)/.0036))*smoothstep(.1,.115,L.z);c=mix(c,vK*.22,q*.7);}
   if(ax>.1&&L.y>1.55)c*=vec3(1.05,.78,.74);if(L.y<1.0)c=mix(c,vK*vec3(1.06,.74,.68),.35);c*=.95+.1*n2(L.xy*90.+L.z*70.);}
 else if(s==15.){kR=.08;kS=0.;vec3 e=normalize(vNb);float bl=fract(uT*.27+vSeed*7.3),b=smoothstep(.0,.018,bl)*smoothstep(.05,.03,bl);vec3 g=normalize(vec3(.07*sin(uT*.6+vSeed*50.),.02+.03*sin(uT*.37+vSeed*20.),1.));float d=acos(clamp(dot(e,g),-1.,1.));vec3 ic=mix(vec3(.10,.04,.015),vec3(.42,.2,.06),smoothstep(-.5,.75,-e.y)*smoothstep(.3,.7,d))*(.8+.45*n2(vec2(atan(e.x,e.y)*9.,d*6.)));
   c=vec3(.86,.85,.82);c=mix(c,vec3(.75,.5,.46),smoothstep(.5,.9,abs(e.x))*.35);c=mix(c,ic,smoothstep(.84,.80,d));c*=1.-.8*smoothstep(.07,.0,abs(d-.81));c=mix(c,vec3(.004),smoothstep(.48,.42,d));c+=vec3(1.7)*smoothstep(.24,.19,length(e.xy-vec2(-.24,.30)))+vec3(.8)*smoothstep(.12,.08,length(e.xy-vec2(.26,-.24)));
   float ld=mix(.70-.24*e.x*e.x,-.75,b),lo=-.78+.14*e.x*e.x;c*=mix(.6,1.,smoothstep(ld+.02,ld-.28,e.y));if(e.y>ld){c=vK*vec3(.93,.78,.74);kR=.55;c=mix(c,vec3(.012,.008,.007),smoothstep(ld+.24,ld+.18,e.y));}if(e.y<lo){c=vK*vec3(.95,.74,.7);kR=.5;c=mix(c,vK*.4,smoothstep(lo-.05,lo,e.y));}}
 else if(s==4.){float st=n2(vec2(an*46.,L.y*9.))*.6+n2(vec2(an*120.+L.x*80.,L.y*20.))*.4;c=hair*(.6+.95*st);kH=st*.0022;kR=.42;kS=.55;}
 else if(s==5.){float k=fract(vSeed*7.);c=k>.72?vec3(.5,.49,.47):k>.4?vec3(.09,.045,.022):vec3(.03,.028,.028);kR=.5;if(L.z>.02&&L.z<.1&&abs(ax-.088)<.018&&L.y>.066)c=mix(c,vec3(.75),step(.55,fract(L.z*70.)));}
 else if(s==6.){float Y=L.y-L.z*.2,f=smoothstep(-.12,-.02,L.z);c=mix(vec3(.17,.165,.155),vec3(.24,.075,.03),step(.6,fract(vSeed*3.)));if(Y<1.757&&Y>1.681&&f>.5){float y=(Y-1.681)/.076,z=abs(fract(an*3.2)-.5)*2.,d=abs(y-.5)*2.;vec3 a=vec3(.52,.012,.05),m=vec3(.88,.42,.02),g=vec3(.01,.24,.12);c=a;c=mix(c,m,step(d,.72)*step(abs(d-z*.7),.13));c=mix(c,g,step(d+z,.62));c=mix(c,vec3(.85),step(d+z,.24));c=mix(c,m,step(.8,d)*step(d,.9));kH=.0006*sin(L.y*2600.);}kH+=.0008*n2(L.xy*500.);kR=.95;kS=.6;}
 else if(s==7.){c=mix(vec3(.17,.165,.155),vC,step(.55,vSeed));if(L.z>0.&&abs(L.x-.012)<.006&&fract(L.y*13.)<.16&&L.y<1.26)c=vec3(.55,.42,.2);if(L.z>0.&&abs(L.x)<.0016)c*=.35;kH=.0007*n2(L.xy*430.+L.z*300.);kR=.95;kS=.6;if(L.z>0.&&abs(L.y-1.02)<.002&&ax>.05&&ax<.12)c*=.4;}
 else if(s==8.){c=vec3(.80,.78,.73);kH=.0004*sin(L.y*900.);}
 else if(s==9.){float u=L.x*17.+L.z*5.,y=L.y*17.;vec2 q=abs(fract(vec2(u,y))-.5);c=vA;c=mix(c,vA*.33,step(.27,q.x)*.55);c=mix(c,vA*.33,step(.27,q.y)*.55);c=mix(c,vec3(.8,.74,.6),max(step(q.x,.028),step(q.y,.028))*.7);if(L.z>0.&&abs(L.x)<.012){c=vA*.7;if(fract(L.y*11.)<.13&&abs(L.x)<.006)c=vec3(.85);}kH=.0004*sin(L.x*2200.)*sin(L.y*2200.);kS=.5;}
 else if(s==10.){float y=fract(L.y*2.3+L.x*.42),z=abs(fract(an*4.5)-.5)*2.;c=vA*(.82+.3*step(.5,fract(L.y*36.)));if(y<.3){float r=y/.3,d=abs(r-.5)*2.;c=vC;c=mix(c,vec3(.82,.55,.08),step(abs(d-z),.2)*step(d,.8));c=mix(c,vec3(.02,.25,.16),step(d+z,.55));c=mix(c,vec3(.85,.8,.7),step(d+z,.2));c=mix(c,vec3(.5,.02,.06),step(.86,d));}kH=.0009*sin(L.y*900.)*sin(an*200.);kR=.96;kS=.7;}
 else if(s==11.)c=vec3(.018);
 else if(s==12.){c=vec3(.27,.17,.09)*(.75+.5*n2(vec2(L.x*40.,L.y*160.)));kH=.001*sin(L.y*500.);}
 else if(s==13.){vec2 q=fract(vec2(an*5.5,L.y*26.))-.5;float r=length(q);c=mix(vC,vec3(.86,.62,.28),smoothstep(.2,.16,r));c=mix(c,vec3(.6,.03,.07),smoothstep(.09,.06,r));if(L.y<1.42)c=mix(c,vec3(.8,.5,.1),step(.6,fract(L.y*30.)));kH=.0004*sin(L.y*1400.);kS=.6;}
 else if(s==14.){kR=.42;kS=.45;if(L.z>0.&&abs(L.x)<.0085){c=vA*.4;if(abs(L.x)<.003)c=vec3(.6)*(.5+.6*step(.5,fract(L.y*150.)));kR=.4;}if(L.z>.05&&abs(L.y-1.035+ax*.35)<.0022&&ax>.055&&ax<.125)c*=.35;c*=.93+.14*n2(L.xy*55.);kH=.0012*n2(L.xy*70.+L.z*40.);}
 else if(s==18.){c=vC;kR=.6;if(L.z<-.27)c*=.8;if(L.z<-.1&&abs(L.y-1.29)<.004)c=vec3(.6,.6,.58);if(L.z<-.24&&abs(L.y-1.165)<.003)c=vec3(.6,.6,.58);kH=.0005*sin(L.x*1500.)*sin(L.y*1500.);}
 else if(s==19.){c=vec3(.5,.52,.55);kR=.25;}
 else if(s==20.){c=vC*1.3+.12;kR=.35;}
 else if(s==21.){float r=L.y*120.+sin(an*60.)*.7;kH=.0016*sin(r*3.14)*.5;c=vA*(.86+.2*sin(r*3.14));if(L.y>1.16&&L.y<1.30){float y=(L.y-1.16)/.14,z=abs(fract(an*3.5)-.5)*2.,d=abs(y-.5)*2.;c=mix(c,vec3(.86,.82,.74),step(abs(d-z),.18));c=mix(c,vC,step(.86,d));}kR=.95;kS=.75;}
 else if(s==22.){c=mix(vec3(dot(vB,vec3(.3,.6,.1))),vB,.62)*(.75+.5*n2(vec2(L.x*260.,L.y*60.)));c=mix(c,vB*1.7,.35*smoothstep(.12,.0,abs(L.y-.55))*smoothstep(.0,.06,L.z)+.2*smoothstep(.8,.7,L.y)*smoothstep(.02,.07,L.z));if(abs(ax-.165)<.004)c*=.7;kH=.0004*sin((L.x+L.y)*1700.);}
 else if(s==2.){c=vB;kH=.0005*sin(L.y*1200.)*sin(an*300.);}
 else if(s==3.){c=vC;kH=.0011*sin(an*70.)*(.6+.4*sin(L.y*700.));kR=.95;kS=.75;if(L.y<1.42&&L.y>1.15&&L.z>.08)c=mix(c,vec3(.88,.84,.76),step(.62,fract(L.y*17.)));}
 else if(s>22.5&&s<26.5){vec3 gd=vec3(.86,.5,.08);kR=.62;kS=.6;kH=.0004*sin(L.x*1900.)*sin(L.y*1900.);if(ax>.115&&ax<.2)c*=.55;if(L.y>1.375&&ax<.22)c=vC;
   if(L.z>0.&&ax<.2){float v=L.y-1.10-ax*1.05,z=abs(fract(ax*26.)-.5)*2.,d=abs(v)/.021;if(d<1.){c=vec3(.5,.012,.05);c=mix(c,gd,step(abs(d-z),.24));c=mix(c,vec3(.9),step(d+z,.3));}if(d>1.&&d<1.18)c=gd;
    vec2 q=vec2(L.x,L.y-1.268)/.056;float r=length(q),m=0.;if(r<1.12){c=r>.97?gd:vC*.92;
     if(s==23.){float a=mod(atan(q.x,q.y)+.5236,1.0472)-.5236;m=step(abs(sin(a))*r,.11)*step(r,.82);m=max(m,step(abs(abs(sin(a))*r-(cos(a)*r-.42)*.8),.07)*step(.42,cos(a)*r)*step(r,.75));}
     else if(s==24.){float u=q.x-q.y*.42+(q.y>0.?.2:-.2);m=step(abs(u),.23)*step(abs(q.y),.82);}
     else if(s==25.){float X=abs(q.x);m=step(abs(q.y-.55*X+.12),.24*(1.-X*.8))*step(X,.92);m=max(m,step(X,.13)*step(-.62,q.y)*step(q.y,.42));}
     else{float h=.8-q.y;m=step(abs(q.x),h*.2+fract(h*2.1)*.28)*step(-.5,q.y)*step(0.,h);m=max(m,step(abs(q.x),.08)*step(-.8,q.y)*step(q.y,-.4));}
     c=mix(c,vA*.55,m);kH=0.;}}}
 else if(s==27.){float y=(L.y-.985)/.032,z=abs(fract(an*4.)-.5)*2.,d=abs(y);c=vec3(.5,.012,.05);c=mix(c,vec3(.88,.42,.02),step(abs(d-z),.2));c=mix(c,vec3(.01,.24,.12),step(d+z,.5));c=mix(c,vec3(.88,.42,.02),step(.84,d));if(L.z>.05&&ax<.034){c=vec3(.9,.6,.15);kR=.3;}kH=.0005*sin(L.y*2600.);}
 else if(s==28.){c=vC*(.82+.2*sin(an*18.));if(L.y<.5){float y=(L.y-.36)/.1,z=abs(fract(an*3.6)-.5)*2.,d=abs(y-.5)*2.;if(d<1.){c=vA*.8;c=mix(c,vec3(.88,.5,.05),step(abs(d-z),.2));c=mix(c,vec3(.9),step(d+z,.3));}}kH=.0005*sin(L.y*900.);kR=.8;kS=.8;}
 else if(s==29.){c=vA*(.93+.12*n2(L.xy*14.));kR=.24;kS=.6;if(L.z>.03&&abs(L.x)<.002&&L.y<1.44)c*=.55;if(L.z>.05&&abs(L.x)<.03&&fract(L.y*7.)<.13&&L.y<1.4&&L.y>.7)c=vC;if(L.y>.66&&L.y<.7)c=vec3(.82,.84,.86);}
 else if(s==30.||s==33.){bool ap=s==30.;float fy=ap?.8:.68;kR=ap?.24:.62;kS=ap?.35:.5;c=vA;
  if(ap){float st=n2(vec2(an*22.,L.y*4.));c=mix(c,vec3(.72,.33,.03),smoothstep(.93,1.16,L.y+.13*st)*.75);c=mix(c,vA*vec3(1.25,1.6,1.2),smoothstep(.55,.9,st)*.22);vec2 g=vec2(an*17.,L.y*26.);vec2 f=fract(g)-.5;c=mix(c,vec3(.85,.62,.32),smoothstep(.09,.05,length(f+.25*(n2(floor(g)*7.)-.5)))*.4*step(.45,n2(floor(g)*3.1)));c*=mix(.62,1.,smoothstep(.0,.13,length(L.xz)-.02+max(1.05-L.y,0.)));}
  else{c=mix(c,vA*vec3(.82,.62,.42),(1.-smoothstep(.0,.5,abs(sin(atan(L.x,L.z)*6.+L.y*5.))))*smoothstep(.76,.92,L.y));c=mix(c,vA*vec3(.95,.78,.55),smoothstep(.45,.26,L.y)*.7);c*=.95+.08*n2(L.xy*30.+L.z*22.);}
  if(L.z>.1){float q=exp(-(sq((ax-.265)/.06)+sq((L.y-fy+.125)/.042)));c=mix(c,ap?vec3(1.,.36,.26):vec3(.95,.26,.24),q*(ap?.62:.8));
   float mx=ax/.085,op=vPz>2.5&&vPz<3.5?max(0.,sin(uT*9.+vSeed*40.)*.6+sin(uT*5.3+vSeed*17.)*.5)*.05:vPz>8.5?.035:0.,e=sqrt(max(1.-mx*mx,0.)),ly=fy-.165+.032*mx*mx;if(mx<1.12){float up=L.y-ly,m=max(smoothstep(.011,.006,abs(up)),step(up,0.)*step(-up,op*e));c=mix(c,vec3(.09,.012,.015),m*.95);if(-up>op*e*.5&&-up<op*e)c=mix(c,vec3(.75,.12,.14),step(.01,op));}
   float bx=(ax-.09)/.13;if(bx>0.&&bx<1.){float by=fy+.142+.022*sin(bx*3.14);c=mix(c,ap?vec3(.10,.02,.012):vec3(.12,.05,.025),smoothstep(.012,.007,abs(L.y-by)));}}}
 else if(s==31.){c=mix(vec3(.05,.30,.04),vec3(.14,.48,.06),n2(L.xz*30.));kR=.45;if(abs(L.z+.01)<.004)c*=1.5;}
 else if(s==34.){c=mix(vec3(.012,.012,.02),vec3(.10,.03,.14),smoothstep(-.05,.05,sin(L.y*40.)));kR=.06;kS=.25;}
 else if(s==35.){c=vC;kR=.25;kS=.4;}
 else if(s==36.){float k=step(.5,fract(atan(L.x,L.z)*3.5));c=mix(vC,vec3(.92,.88,.8),k);kH=.0022*sin(L.y*260.)*sin(an*90.);kR=.95;kS=.75;}
 else if(s==37.){float y=fract(L.y*7.7),z=abs(fract(atan(L.x,L.z)*3.183)-.5)*2.,d=abs(y-.5)*2.;c=vC;c=mix(c,vec3(.95,.62,.08),step(abs(d-z*.8),.16));c=mix(c,vec3(.02,.36,.22),step(d+z,.62));c=mix(c,vec3(.95),step(d+z,.26));c=mix(c,vec3(.8,.03,.08),step(.86,d));kH=.0012*sin(L.y*420.);kR=.95;kS=.7;}
 else if(s==38.){c=vC;kR=.2;kS=.6;}
 else {kH=.0007*n2(L.xy*460.+L.z*350.);kS=.55;if(L.z>.03&&abs(L.x)<.0016&&L.y<1.44)c*=.45;if(L.z>.05&&abs(L.x-.02)<.0085&&length(vec2(L.x-.02,(fract(L.y*8.)-.5)/8.))<.0085)c=vec3(.03);}
 float a=vAO;c*=skin?mix(vec3(.62,.36,.3),vec3(1.),a):mix(vec3(.38),vec3(1.),a);diffuseColor.rgb=c;}`;
export const SURF2=`{roughnessFactor=kR;vec3 vp=-vViewPosition;float nr=smoothstep(9.,3.,length(vp));if(nr>0.&&kH!=0.){vec3 dx=dFdx(vp),dy=dFdy(vp);float hx=dFdx(kH),hy=dFdy(kH);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float d=dot(dx,r1);normal=normalize(abs(d)*normal-sign(d)*(hx*r1+hy*r2)*nr);}
 vec3 V=normalize(vViewPosition);float nv=clamp(dot(normal,V),0.,1.);float am=(1.-uNight*.88);totalEmissiveRadiance+=diffuseColor.rgb*vAO*(kS*pow(1.-nv,2.5)*.55+.05)*am;totalEmissiveRadiance+=diffuseColor.rgb*vAO*uPick*(.34*nv+.1)*vec3(1.05,1.,.94);}`;
export const VPOS2='transformed=rp;vSl=aR.z;vAO=aR.w;vPz=aA.z;vSeed=aA.w;vA=cA;vB=cB;vC=cC;vK=cK;vL=position;vNb=normal;';
