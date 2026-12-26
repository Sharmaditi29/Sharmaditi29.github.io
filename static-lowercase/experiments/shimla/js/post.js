// HDR pipeline: MSAA scene -> depth AO + wet-street screen reflections -> bloom -> filmic grade.
import * as THREE from 'three';
import{FullScreenQuad}from'three/addons/postprocessing/Pass.js';
import{UnrealBloomPass}from'three/addons/postprocessing/UnrealBloomPass.js';
import{U}from'./fx.js';import{LITE}from'./lite.js';
const vs='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const COM=`varying vec2 v;uniform sampler2D tC,tD;uniform mat4 uPI,uP,uVI;uniform vec2 uR;
vec3 pos(vec2 u){u=(floor(u*uR+.25)+.5)/uR;float z=texture2D(tD,u).r;vec4 p=uPI*vec4(vec3(u,z)*2.-1.,1.);return p.xyz/p.w;}
float hs(vec2 p){p=mod(floor(p),4.);return fract((p.x+p.y*4.)*.61803399+.03);}
vec3 nrm(vec3 p,vec2 u){vec2 e=1./uR;vec3 a=pos(u+vec2(e.x,0.))-p,b=p-pos(u-vec2(e.x,0.)),c=pos(u+vec2(0.,e.y))-p,d=p-pos(u-vec2(0.,e.y));return normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));}`;
export class Post{
  constructor(r){this.r=r;const mk=(f,u)=>new THREE.ShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader:f,depthTest:false,depthWrite:false,toneMapped:false});
    const cam=()=>({tC:{value:null},tD:{value:null},uPI:{value:new THREE.Matrix4},uP:{value:new THREE.Matrix4},uVI:{value:new THREE.Matrix4},uR:{value:new THREE.Vector2}});
    this.ao=mk(COM+`void main(){float z=texture2D(tD,v).r;if(z>=.99999){gl_FragColor=vec4(1.);return;}vec3 p=pos(v),n=nrm(p,v);float r=1.1,a=0.,rot=hs(gl_FragCoord.xy)*6.283;float sr=min(r*uP[1][1]*.5/-p.z,.16);
      for(int i=0;i<14;i++){float t=(float(i)+.5)/14.;float an=rot+float(i)*2.39996;vec2 o=vec2(cos(an),sin(an))*sr*sqrt(t);o.x*=uR.y/uR.x;if(any(lessThan(v+o,vec2(0.)))||any(greaterThan(v+o,vec2(1.))))continue;vec3 q=pos(v+o)-p;float d=length(q);a+=max(dot(q/d,n)-.17,0.)*smoothstep(r*1.6,0.,d);}
      gl_FragColor=vec4(clamp(1.-a/14.*2.6,0.,1.),0.,0.,1.);}`,cam());
    this.comp=mk(COM+`uniform sampler2D tA;uniform float uWet,uT,uFogD,uFogH;uniform vec2 uAR;
      float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
       #define H(q) fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453)
       return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+vec2(1,1)),f.x),f.y);}
      void main(){vec4 c=texture2D(tC,v);float z=texture2D(tD,v).r;if(z<.99999){vec3 p=pos(v);float a=0.,w=0.;for(int x=-2;x<=1;x++)for(int y=-2;y<=1;y++){vec2 u=(floor(v*uAR)+vec2(x,y)+1.)/uAR;float k=abs(pos(u).z-p.z)<.12-p.z*.05?1.:.02;a+=texture2D(tA,u).r*k;w+=k;}a/=w;
        c.rgb*=mix(1.,a,smoothstep(220.,40.,-p.z)*.85*exp(p.z*(uFogD+uFogH*.7)));
        if(uWet>.05&&-p.z<70.){vec3 n=nrm(p,v);vec3 wn=mat3(uVI)*n;vec3 wp=(uVI*vec4(p,1.)).xyz;if(wn.y>.93){
          float pd=.35+.65*smoothstep(.4,.66,n1(wp.xz*.33)*.6+n1(wp.xz*1.3)*.4);vec3 rp=vec3(n1(wp.xz*9.+uT*2.5)-.5,0.,n1(wp.zx*9.-uT*2.2)-.5)*.045;vec3 nn=normalize(mat3(inverse(uVI))*(normalize(vec3(rp.x,1.,rp.z))));
          vec3 rd=reflect(normalize(p),nn);float st=.25+.35*hs(gl_FragCoord.xy);vec3 q=p;vec3 col=vec3(0.);float hit=0.;
          for(int i=0;i<26;i++){q+=rd*st;st*=1.17;vec4 s=uP*vec4(q,1.);vec2 u=s.xy/s.w*.5+.5;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.||s.w<0.)break;float dz=pos(u).z-q.z;if(dz>0.&&dz<st*1.6+.3){hit=smoothstep(0.,.12,min(min(u.x,1.-u.x),1.-u.y));col=texture2D(tC,u).rgb;break;}}
          float fr=.04+.96*pow(1.-max(dot(-normalize(p),nn),0.),5.);c.rgb+=min(col,vec3(6.))*hit*clamp(fr*1.5+.05,0.,.85)*pd*uWet*smoothstep(70.,35.,-p.z);}}}
        if(any(isnan(c.rgb)))c.rgb=vec3(0.);gl_FragColor=vec4(clamp(c.rgb,0.,60.),1.);}`,{...cam(),tA:{value:null},uWet:U.uWet,uT:U.uT,uFogD:U.uFogD,uFogH:U.uFogH,uAR:{value:new THREE.Vector2}});
    this.out=mk(`varying vec2 v;uniform sampler2D tC,tD;uniform float uE,uT,uV,uSat,uF,uB,uNr,uFr;uniform vec2 uR;
      vec3 aces(vec3 x){const mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=a*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(b*x,0.,1.);}
      float ld(vec2 u){float z=texture2D(tD,u).r*2.-1.;return 2.*uNr*uFr/(uFr+uNr-z*(uFr-uNr));}float coc(float d){return clamp((d-uF*1.25)/d*1.5,0.,1.)*uB+clamp((uF*.55-d)/uF*2.,0.,1.)*uB*.8;}
      void main(){vec2 q=v-.5;vec3 c;if(uB>.01){float c0=coc(ld(v));vec3 s=texture2D(tC,v).rgb;float w=1.,R=uR.y*.0105*uB;for(int i=1;i<40;i++){float r=sqrt(float(i)/40.),a=float(i)*2.39996;vec2 o=vec2(cos(a),sin(a))*r*R/uR;float k=smoothstep(r-.12,r+.12,min(coc(ld(v+o)),max(c0,.0)+.0)/uB);vec3 t=texture2D(tC,v+o).rgb;s+=min(t,vec3(9.))*k;w+=k;}c=s/w;}else c=texture2D(tC,v).rgb;
        c*=uE*(1.-dot(q,q)*uV);c=aces(c*1.6);float l=dot(c,vec3(.2126,.7152,.0722));float st=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));c=mix(vec3(l),c,uSat+.12*(1.-st));
        c=pow(max(c,0.),vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.10);l=dot(c,vec3(.3,.59,.11));c+=mix(vec3(.010,.004,.0),vec3(.012,.004,-.012),l)*(1.-l*.4);c=c*.985+.012;
        c+=(fract(sin(dot(gl_FragCoord.xy+fract(uT)*91.,vec2(12.9898,78.233)))*43758.5)-.5)*.010;gl_FragColor=vec4(c,1.);}`,{tC:{value:null},tD:{value:null},uE:{value:1},uT:U.uT,uV:{value:.3},uSat:{value:1.16},uF:{value:4},uB:{value:0},uNr:{value:.12},uFr:{value:30000},uR:{value:new THREE.Vector2}});
    this.q=new FullScreenQuad(this.ao);this.bloom=new UnrealBloomPass(new THREE.Vector2(256,256),.24,.8,1.05);this.useAO=true}
  size(w,h,samples=4){w&=~1;h&=~1;for(const k of['rt','a','b'])this[k]?.dispose();const H={type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter};const d=new THREE.DepthTexture(w,h,THREE.UnsignedIntType);
    this.rt=new THREE.WebGLRenderTarget(w,h,{...H,samples,depthTexture:d});this.a=new THREE.WebGLRenderTarget(w>>1,h>>1,{});this.b=new THREE.WebGLRenderTarget(w,h,{...H,depthBuffer:false});LITE?this.bloom.setSize(w>>1,h>>1):this.bloom.setSize(w,h);this.w=w;this.h=h}
  run(m,t){this.q.material=m;this.r.setRenderTarget(t);this.q.render(this.r)}
  render(scene,cam,exp){const r=this.r;r.setRenderTarget(this.rt);r.clear();r.render(scene,cam);
    for(const m of[this.ao,this.comp]){const u=m.uniforms;u.tC.value=this.rt.texture;u.tD.value=this.rt.depthTexture;u.uPI.value.copy(cam.projectionMatrixInverse);u.uP.value.copy(cam.projectionMatrix);u.uVI.value.copy(cam.matrixWorld);u.uR.value.set(this.w,this.h)}
    if(this.useAO)this.run(this.ao,this.a);else{r.setRenderTarget(this.a);r.setClearColor(0xffffff,1);r.clear();r.setClearColor(0,1)}
    this.comp.uniforms.tA.value=this.a.texture;this.comp.uniforms.uAR.value.set(this.w>>1,this.h>>1);this.run(this.comp,this.b);this.bloom.render(r,null,this.b,0,false);this.out.uniforms.tC.value=this.b.texture;const o=this.out.uniforms;o.uE.value=exp;o.tD.value=this.rt.depthTexture;o.uR.value.set(this.w,this.h);o.uNr.value=cam.near;o.uFr.value=cam.far;o.uB.value+=((this.blur||0)-o.uB.value)*.12;if(!this.blur&&o.uB.value<.02)o.uB.value=0;o.uF.value=this.focus||4;this.run(this.out,null)}
}
