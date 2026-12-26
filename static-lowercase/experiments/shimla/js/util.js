// Shared helpers: seeded random, tileable noise, procedural PBR textures, geometry builder.
import * as THREE from 'three';import{LITE}from'./lite.js';import{load,save,slices}from'./store.js';
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
export function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const H=new Float32Array(65536);{const r=rng(7);for(let i=0;i<65536;i++)H[i]=r()}
const hsh=(x,y)=>H[((y&255)<<8)|(x&255)];
// value noise, periodic in p
export function vn(x,y,p=256){const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);const m=a=>((a%p)+p)%p,a=m(i),b=m(i+1),c=m(j),d=m(j+1);
  return(hsh(a,c)*(1-u)+hsh(b,c)*u)*(1-v)+(hsh(a,d)*(1-u)+hsh(b,d)*u)*v}
export function fbm(x,y,o=4,p=256){let s=0,a=.5,t=0;for(let i=0;i<o;i++){s+=a*vn(x+i*17,y+i*31,p);t+=a;a*=.5;x*=2;y*=2;p*=2}return s/t}
export function data64(b){const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return new Uint16Array(u.buffer)}
const tex=(d,n,srgb)=>{const t=new THREE.DataTexture(d,n,n,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t};
// fn(u,v) -> [r,g,b (0..255), height 0..1, roughness 0..1, mask 0..1]
// pbr() hands back empty textures at once; paint() fills them, from the browser's store when it can
const jobs=[];
function*draw(n,fn,bump){const c=new Uint8Array(n*n*4),m=new Uint8Array(n*n*4),nr=new Uint8Array(n*n*4),h=new Float32Array(n*n);
  for(let y=0;y<n;y++){if(!(y&3))yield;for(let x=0;x<n;x++){const k=y*n+x,o=fn(x/n,y/n),q=k*4;c[q]=clamp(o[0],0,255);c[q+1]=clamp(o[1],0,255);c[q+2]=clamp(o[2],0,255);c[q+3]=255;h[k]=o[3];m[q]=o[3]*255;m[q+1]=o[4]*255;m[q+2]=(o[5]||0)*255;m[q+3]=255}}
  for(let y=0;y<n;y++){if(!(y&31))yield;for(let x=0;x<n;x++){const k=y*n+x,q=k*4,dx=(h[y*n+(x+1)%n]-h[y*n+(x+n-1)%n])*bump*n/128,dy=(h[((y+1)%n)*n+x]-h[((y+n-1)%n)*n+x])*bump*n/128,l=1/Math.hypot(dx,dy,1);nr[q]=(-dx*l*.5+.5)*255;nr[q+1]=(-dy*l*.5+.5)*255;nr[q+2]=(l*.5+.5)*255;nr[q+3]=255}}
  return[c,nr,m]}
export function pbr(n,fn,bump=2){if(LITE&&n>256)n>>=1;const t={map:tex(null,n,true),normalMap:tex(null,n),roughnessMap:tex(null,n)};jobs.push([n,fn,bump,t]);return t}
export async function paint(tell){const N=jobs.length;for(let i=0;i<N;i++){const[n,fn,b,t]=jobs[i],k='t'+i+'-'+n;let d=await load(k);if(!d){d=await slices(draw(n,fn,b));save(k,d)}[t.map,t.normalMap,t.roughnessMap].forEach((x,j)=>{x.image={data:d[j],width:n,height:n};x.needsUpdate=true});tell?.((i+1)/N)}jobs.length=0}
export function canvasTex(w,h,draw,o={}){const c=document.createElement('canvas'),k=LITE&&w*h>6e5?.5:1,g=(c.width=w*k,c.height=h*k,c.getContext('2d'));if(k<1)g.scale(k,k);draw(g,w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;if(o.repeat)t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}
const C=new THREE.Color(),V=()=>new THREE.Vector3(),va=V(),vb=V(),vc=V();
// growing typed list: a fraction of the memory of a plain array of numbers
class Buf{constructor(T,n=768){this.a=new T(n);this.length=0}
  push(){const m=arguments.length,L=this.length;if(L+m>this.a.length){const o=this.a;this.a=new o.constructor(Math.max(L+m,Math.ceil(o.length*1.6)));this.a.set(o)}const a=this.a;for(let i=0;i<m;i++)a[L+i]=arguments[i];return this.length=L+m}
  get done(){return this.a.slice(0,this.length)}}
const drop=function(){this.array=null},byte=(T,a)=>new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(a,4).onUpload(drop),3,0,true);
// phones: normals and colours in bytes, and no second copy kept once the graphics chip has it
export function slim(g){if(!LITE)return g;g.boundingSphere||g.computeBoundingSphere();for(const[k,T,m]of[['normal',Int8Array,127],['color',Uint8ClampedArray,255]]){const a=g.attributes[k];if(!a||a.isInterleavedBufferAttribute)continue;const n=a.count,o=new T(n*4);for(let i=0;i<n;i++)for(let j=0;j<3;j++)o[i*4+j]=Math.round(a.array[i*3+j]*m);g.setAttribute(k,byte(T,m==255?new Uint8Array(o.buffer):o))}for(const k in g.attributes){const a=g.attributes[k];if(!a.isInterleavedBufferAttribute&&!a.isInstancedBufferAttribute)a.onUpload(drop)}g.index?.onUpload(drop);return g}
// Accumulates triangles in world space; one Geo per material per chunk.
export class Geo{
  constructor(k=false){this.k=k;this.p=new Buf(Float32Array);this.n=new Buf(k?Int8Array:Float32Array);this.u=new Buf(Float32Array);this.c=new Buf(k?Uint8ClampedArray:Float32Array);this.i=new Buf(Uint32Array);this.m=new THREE.Matrix4();this.nm=new THREE.Matrix3();this.col=[1,1,1];this.s=1}
  at(x,y,z,ry=0){this.nb=false;this.m.makeRotationY(ry).setPosition(x,y,z);this.nm.setFromMatrix4(this.m);return this}
  color(h){if(Array.isArray(h))this.col=h;else{C.set(h);this.col=[C.r,C.g,C.b]}return this}
  v(p,n,u,v){va.fromArray(p).applyMatrix4(this.m);vb.fromArray(n).applyMatrix3(this.nm);this.p.push(va.x,va.y,va.z);this.u.push(u,v);const c=this.col;if(this.k){this.n.push(vb.x*127,vb.y*127,vb.z*127,0);this.c.push(c[0]*255,c[1]*255,c[2]*255,0)}else{this.n.push(vb.x,vb.y,vb.z);this.c.push(c[0],c[1],c[2])}return this.p.length/3-1}
  // corners counter-clockwise seen from outside: bottom-left, bottom-right, top-right, top-left
  quad(a,b,c,d,uv){va.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);vb.set(d[0]-a[0],d[1]-a[1],d[2]-a[2]);let L=va.length(),M=vb.length();if(M<1e-4){vb.set(c[0]-a[0],c[1]-a[1],c[2]-a[2]);M=vb.length()}
    const n=vc.crossVectors(va,vb).normalize().toArray(),s=this.s,t=uv||[0,0,L*s,M*s],k=this.v(a,n,t[0],t[1]);this.v(b,n,t[2],t[1]);this.v(c,n,t[2],t[3]);this.v(d,n,t[0],t[3]);this.i.push(k,k+1,k+2,k,k+2,k+3);return this}
  flat(){this.nb=true;return this} // following boxes sit against a wall: skip their back faces
  tri(a,b,c){va.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);vb.set(c[0]-a[0],c[1]-a[1],c[2]-a[2]);const n=vc.crossVectors(va,vb).normalize().toArray(),s=this.s,h=Math.hypot(n[0],n[2])>.5;const uv=q=>h?[(Math.abs(n[2])>Math.abs(n[0])?q[0]:q[2])*s,q[1]*s]:[q[0]*s,q[2]*s];const k=this.v(a,n,...uv(a));this.v(b,n,...uv(b));this.v(c,n,...uv(c));this.i.push(k,k+1,k+2);return this}
  // box: x,z centre, y bottom. t = top scale for tapering
  box(x,y,z,w,h,d,t=1,noBottom=true){const a=w/2,e=d/2,A=a*t,E=e*t,Y=y+h,q=[[x-a,y,z+e],[x+a,y,z+e],[x+a,y,z-e],[x-a,y,z-e]],r=[[x-A,Y,z+E],[x+A,Y,z+E],[x+A,Y,z-E],[x-A,Y,z-E]];
    for(let i=0;i<4;i++){if(i==2&&this.nb)continue;const j=(i+1)%4;this.quad(q[i],q[j],r[j],r[i])}if(t>0)this.quad(r[0],r[1],r[2],r[3]);if(!noBottom)this.quad(q[3],q[2],q[1],q[0]);return this}
  // lathe-style column from [radius,y] pairs
  turn(x,z,pr,n=10,ph=0){for(let k=0;k<pr.length-1;k++){const[r0,y0]=pr[k],[r1,y1]=pr[k+1];for(let i=0;i<n;i++){const a=ph+i/n*6.28318,b=ph+(i+1)/n*6.28318,P=(r,y,t)=>[x+Math.sin(t)*r,y,z+Math.cos(t)*r];const ny=(r0-r1),nh=(y1-y0),l=Math.hypot(ny,nh)||1,N=t=>n>6?[Math.sin(t)*nh/l,ny/l,Math.cos(t)*nh/l]:null;
      if(n>6){const q=[P(r0,y0,a),P(r0,y0,b),P(r1,y1,b),P(r1,y1,a)],s=this.s,o=this.v(q[0],N(a),a*r0*s,y0*s);this.v(q[1],N(b),b*r0*s,y0*s);this.v(q[2],N(b),b*r0*s,y1*s);this.v(q[3],N(a),a*r0*s,y1*s);this.i.push(o,o+1,o+2,o,o+2,o+3)}
      else this.quad(P(r0,y0,a),P(r0,y0,b),P(r1,y1,b),P(r1,y1,a))}}return this}
  // straight bar between two points
  bar(a,b,r=.03,n=5){const d=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize(),u=Math.abs(d.y)>.9?new THREE.Vector3(1,0,0):new THREE.Vector3(0,1,0),e=u.clone().cross(d).normalize(),f=d.clone().cross(e);
    const P=(c,t)=>{const x=Math.cos(t)*r,y=Math.sin(t)*r;return[c[0]+e.x*x+f.x*y,c[1]+e.y*x+f.y*y,c[2]+e.z*x+f.z*y]};for(let i=0;i<n;i++){const s=i/n*6.2832,t=(i+1)/n*6.2832;this.quad(P(a,s),P(a,t),P(b,t),P(b,s))}return this}
  // extrude an outline [[x,y],...] (ccw) lying in the local xy plane from z0 to z1
  slab(o,z0,z1,back=false){const f=THREE.ShapeUtils.triangulateShape(o.map(q=>new THREE.Vector2(q[0],q[1])),[]);for(const t of f){this.tri(...t.map(i=>[o[i][0],o[i][1],z1]));if(back)this.tri(...t.map(i=>[o[i][0],o[i][1],z0]).reverse())}
    for(let i=0;i<o.length;i++){const a=o[i],b=o[(i+1)%o.length];this.quad([a[0],a[1],z0],[b[0],b[1],z0],[b[0],b[1],z1],[a[0],a[1],z1])}return this}
  get empty(){return!this.i.length}
  build(){const g=new THREE.BufferGeometry();const A=THREE.BufferAttribute;g.setAttribute('position',new A(this.p.done,3));g.setAttribute('normal',this.k?byte(Int8Array,this.n.done):new A(this.n.done,3));g.setAttribute('uv',new A(this.u.done,2));g.setAttribute('color',this.k?byte(Uint8Array,new Uint8Array(this.c.done.buffer)):new A(this.c.done,3));g.setIndex(new A(this.i.done,1));g.computeBoundingSphere();return this.k?slim(g):g}
}
// takes the same orders and draws nothing
export class NoGeo extends Geo{v(){return 0}quad(){return this}tri(){return this}box(){return this}turn(){return this}bar(){return this}slab(){return this}}
export const lancetPts=(w,h,n=6)=>{const o=[[-w/2,0],[w/2,0]],s=h-w*.9;for(let i=0;i<=n;i++){const a=i/n*1.12;o.push([w/2-w*(1-Math.cos(a)),s+w*Math.sin(a)])}o[o.length-1][0]=0;for(let i=n-1;i>=0;i--){const q=o[2+i];o.push([-q[0],q[1]])}return o};
export const archPts=(w,h,n=8)=>{const o=[[-w/2,0],[w/2,0]],r=w/2;for(let i=0;i<=n;i++){const a=i/n*Math.PI;o.push([Math.cos(a)*r,h-r+Math.sin(a)*r])}return o};
