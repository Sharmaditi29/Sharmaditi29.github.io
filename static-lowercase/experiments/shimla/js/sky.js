// Physically based single-scattering sky, volumetric-looking cloud layer, stars, moon, and the weather state machine.
import{LITE}from'./lite.js';import * as THREE from 'three';
import{U}from'./fx.js';import{clamp,lerp,smooth}from'./util.js';
export const WEATHER={ // cover, density, dark, distance fog, valley fog, rain, snow, wind
  clear:{c:.18,d:.5,k:0,f:.00005,h:.0006,r:0,s:0,w:.35},cloudy:{c:.55,d:.8,k:.12,f:.0001,h:.0022,r:0,s:0,w:.6},overcast:{c:.96,d:1,k:.45,f:.0003,h:.005,r:0,s:0,w:.7},
  mist:{c:.85,d:.9,k:.3,f:.0021,h:.0145,r:0,s:0,w:.25},rain:{c:1,d:1,k:.62,f:.0011,h:.011,r:.75,s:0,w:.9},storm:{c:1,d:1,k:.82,f:.0016,h:.014,r:1,s:0,w:1.7},snow:{c:.97,d:1,k:.3,f:.0022,h:.01,r:0,s:1,w:.5}};
const frag=`varying vec3 vD;uniform vec3 uS,uM;uniform float uC,uDn,uK,uT,uStar,uHaze,uEnv,uFl;uniform sampler2D uHor;uniform vec3 uGround,uFogCol;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
vec2 sph(vec3 o,vec3 d,float r){float b=dot(o,d),c=dot(o,o)-r*r,h=b*b-c;return h<0.?vec2(1e9,-1e9):vec2(-b-sqrt(h),-b+sqrt(h));}
const vec3 bR=vec3(5.8e-6,13.5e-6,33.1e-6);const float bM=9e-6;
vec3 atm(vec3 d,vec3 s,float I){vec3 o=vec3(0.,6373400.,0.);float t=sph(o,d,6460000.).y;vec2 g=sph(o,d,6371000.);if(g.x>0.)t=min(t,g.x);float ds=t/10.;vec3 R=vec3(0.),M=vec3(0.);float oR=0.,oM=0.,mu=dot(d,s);
 for(int i=0;i<10;i++){vec3 p=o+d*(float(i)+.5)*ds;float h=length(p)-6371000.;float a=exp(-h/8000.)*ds,b=exp(-h/1300.)*ds*uHaze;oR+=a;oM+=b;float l=sph(p,s,6460000.).y/4.,lR=0.,lM=0.;bool bad=false;
  for(int j=0;j<4;j++){float e=length(p+s*(float(j)+.5)*l)-6371000.;if(e<0.){bad=true;break;}lR+=exp(-e/8000.)*l;lM+=exp(-e/1300.)*l*uHaze;}
  if(!bad){vec3 T=exp(-(bR*(oR+lR)+bM*1.1*(oM+lM)+vec3(.65e-6,1.88e-6,.085e-6)*(oR+lR)));R+=T*a;M+=T*b;}}
 float g1=.76;return I*(R*bR*.0597*(1.+mu*mu)+M*bM*.1194*((1.-g1*g1)*(1.+mu*mu))/((2.+g1*g1)*pow(1.+g1*g1-2.*g1*mu,1.5)));}
void main(){vec3 d=normalize(vD);vec3 a=vec3(d.x,max(d.y,.003),d.z);a=normalize(a);vec3 c=atm(a,uS,20.)+atm(a,uM,.035)+vec3(.0012,.0018,.0036);
 // civil twilight: blue overhead, afterglow above the sun
 {float tw=exp(-pow((uS.y+.055)/.065,2.))*(1.-uK*.7);c+=tw*(vec3(.045,.085,.21)*(.55+.45*a.y)+vec3(.52,.2,.07)*exp(-a.y*6.)*pow(max(dot(normalize(a.xz),normalize(uS.xz)),0.),2.));}
 float day=smoothstep(-.12,.12,uS.y);
 if(uEnv<.5){float cs=dot(d,uS);c+=vec3(1.,.82,.6)*smoothstep(.99994,.99997,cs)*60.*smoothstep(-.02,.02,uS.y)*exp(-vec3(.1,.3,.8)*.12/max(uS.y+.06,.02));
  if(uStar>.01&&d.y>0.){vec3 q=d*210.;vec3 i=floor(q);float r=h3(i);vec3 f=fract(q)-.5;float st=step(.9935,r)*smoothstep(.32,.0,length(f))*(.4+.6*sin(uT*3.*r+r*90.));vec3 q2=d*90.;float r2=h3(floor(q2)+5.);st+=step(.9975,r2)*smoothstep(.25,.0,length(fract(q2)-.5))*2.;c+=st*uStar*mix(vec3(1.,.85,.7),vec3(.75,.85,1.),r2)*.35*smoothstep(0.,.25,d.y);
   c+=uStar*vec3(.010,.011,.016)*pow(fb(d.xz*3.+4.),2.)*smoothstep(.45,.0,abs(d.x*.6+d.z*.5-.1))*1.6;}
  float mc=dot(d,uM);if(mc>.9998){vec3 x=normalize(cross(vec3(0.,1.,0.),uM)),y=cross(uM,x);vec2 p=vec2(dot(d,x),dot(d,y))/.0165;float r=length(p);if(r<1.){vec3 n=vec3(p,sqrt(1.-r*r));c+=vec3(.95,.93,.85)*(.55+.45*ns(p*3.+2.))*smoothstep(1.,.93,r)*max(dot(n,normalize(vec3(.5,.2,.8))),0.)*1.4*(1.-day*.85);}}c+=vec3(.35,.4,.5)*.05*pow(max(mc,0.),400.)*(1.-day);}
 // distant Himalaya, from real elevation profile
 float az=atan(d.x,-d.z)/6.2831853;vec2 hq=texture2D(uHor,vec2(fract(az),.5)).rg;float hz=hq.r;vec3 hc=vec3(0.);float hm=0.;float el=degrees(asin(clamp(d.y,-1.,1.)));
 if(uEnv<.5&&hz>.0&&el<hz){float sl=fb(vec2(az*900.,el*6.));vec3 snow=(vec3(1.,.95,.9)*max(uS.y+.12,0.)*1.1+c*.6)*(.55+.6*sl);float up=smoothstep(.05,.9,el/hz+sl*.4-.2);vec3 mt=mix(c*.8,snow,up*.75);hm=smoothstep(hz,hz-.05,el)*(1.-uK)*hq.g*smoothstep(-.35,.45,el);hc=mt;}
 if(d.y>.0){vec2 p=d.xz/(d.y+.09)*1.25+uT*vec2(.004,.0016);float w=fb(p*.9+vec2(3.,1.));float f=fb(p+w*.7);float th=mix(mix(.78,.16,uC),-.12,smoothstep(.82,1.,uC));float dn=smoothstep(th,th+.28,f);
  float f2=fb(p+w*.7+uS.xz*.12);float lit=clamp(.55+(f-f2)*3.2,.0,1.);
  vec3 sc=exp(-vec3(.12,.3,.75)*.16/max(uS.y+.09,.03))*smoothstep(-.10,.07,uS.y);
  vec3 cl=sc*(.35+lit*1.05)*(1.+.8*pow(max(dot(d,uS),0.),5.))+atm(vec3(0.,1.,0.),uS,20.)*1.1+vec3(.010,.012,.017)+vec3(.013,.009,.006)*(1.-day)*uC;cl*=mix(1.,.30,uK*(.55+.45*smoothstep(.4,.75,f)));
  cl+=uFl*vec3(.7,.8,1.)*(.3+f);
  c=mix(c,cl,dn*uDn*smoothstep(.0,.10,d.y));}
 if(d.y<0.){c=mix(c,uGround,smoothstep(0.,-.12,d.y));}
 c=mix(c,uFogCol,exp(-max(d.y,0.)*mix(13.,4.,clamp(uMist(),0.,1.)))*mix(.82,1.,clamp(uMist2(),0.,1.)));
 c=mix(c,hc,hm*.55*(1.-clamp(uFg*3.,0.,1.)));gl_FragColor=vec4(max(c,0.),1.);}`.replace('void main()','uniform float uFg;float uMist(){return uFg;}float uMist2(){return .25+uFg*.75;}\nvoid main()');
export class Sky{
  constructor(renderer,scene,horizon){this.r=renderer;this.scene=scene;this.now={...WEATHER.clear};this.target='clear';this.hour=15.5;this.wet=0;this.snow=0;this.flash=0;this.nextFlash=4;
    const hd=new Float32Array(720*4);horizon.forEach((v,i)=>{hd[i*4]=v;let k=0;while(k<24&&horizon[(i+k)%720]>0&&horizon[(i-k+720)%720]>0)k++;hd[i*4+1]=k/24});const ht=new THREE.DataTexture(hd,720,1,THREE.RGBAFormat,THREE.FloatType);ht.wrapS=THREE.RepeatWrapping;ht.minFilter=ht.magFilter=THREE.NearestFilter;ht.needsUpdate=true;
    this.u={uS:{value:new THREE.Vector3},uM:{value:new THREE.Vector3},uC:{value:0},uDn:{value:0},uK:{value:0},uT:U.uT,uStar:{value:0},uHaze:{value:1},uEnv:{value:0},uFl:U.uFlash,uHor:{value:ht},uGround:{value:new THREE.Color},uFogCol:U.uFogC,uFg:{value:0}};
    const mk=e=>new THREE.ShaderMaterial({uniforms:{...this.u,uEnv:{value:e}},side:THREE.BackSide,depthWrite:false,depthTest:e<.5,vertexShader:`varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,fragmentShader:frag,toneMapped:false});
    this.dome=new THREE.Mesh(new THREE.SphereGeometry(1,48,32),mk(0));this.dome.frustumCulled=false;this.dome.renderOrder=-10;this.dome.name='sky';scene.add(this.dome);
    this.es=new THREE.Scene;const m=new THREE.Mesh(new THREE.SphereGeometry(1,32,24),mk(1));m.frustumCulled=false;this.es.add(m);
    this.pm=new THREE.PMREMGenerator(renderer);this.key=null;this.sun=new THREE.DirectionalLight(0xffffff,1);this.sun.castShadow=true;const s=this.sun.shadow;const z=this.sz=LITE?LITE.shadow:4096;s.mapSize.set(z,z);const e=this.ext=LITE?LITE.ext:95;Object.assign(s.camera,{left:-e,right:e,top:e,bottom:-e,near:10,far:700});s.bias=-.00025;s.normalBias=.06;scene.add(this.sun,this.sun.target);this.hemi=new THREE.HemisphereLight(0xffffff,0xffffff,0);scene.add(this.hemi);this.dir=new THREE.Vector3(0,1,0)}
  sunDir(h,out){const lat=31.104*Math.PI/180,dec=-.409,H=(h-12.33)/24*Math.PI*2;const y=Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(H),e=-Math.cos(dec)*Math.sin(H),n=Math.cos(lat)*Math.sin(dec)-Math.sin(lat)*Math.cos(dec)*Math.cos(H);return out.set(e,y,-n).normalize()}
  update(dt,focus,force){const t=WEATHER[this.target],n=this.now,k=force?1:1-Math.exp(-dt*.5);for(const a in n)n[a]=lerp(n[a],t[a],k);
    this.wet=force?(n.r>.1?1:0):clamp(this.wet+dt*(n.r>.1?.09:-.014));this.snow=force?(n.s>.5?1:0):clamp(this.snow+dt*(n.s>.4?.06:n.r>.2?-.05:-.012));
    const S=this.sunDir(this.hour,this.u.uS.value),M=this.u.uM.value.set(-S.x*.8+.25,Math.max(-S.y*.9+.05,-.3),-S.z*.6-.55).normalize();
    this.flash*=Math.exp(-dt*9);if(this.target=='storm'&&(this.nextFlash-=dt)<0){this.flash=1.6;this.nextFlash=3+Math.random()*9;this.onThunder?.()}else if(this.flash>.3&&Math.random()<.06)this.flash=1.3;
    const el=S.y,night=1-smooth(-.17,.05,el),dark=clamp(night+n.k*.45*(1-smooth(.1,.5,el))+(n.k>.55?.2:0));this.night=night;U.uFlash.value=this.flash;U.uNight.value=smooth(.18,.8,dark);U.uWet.value=this.wet;U.uSnow.value=this.snow;U.uWind.value=n.w;U.uSun.value.copy(S);
    const u=this.u;u.uC.value=n.c;u.uDn.value=n.d;u.uK.value=n.k;u.uStar.value=night*night*(1-n.c*.9);u.uHaze.value=1+n.k*1.5;u.uFg.value=clamp(n.f*480);
    const am=1/Math.max(el+.05,.028),tr=[Math.exp(-.055*am),Math.exp(-.125*am),Math.exp(-.29*am)],cl=1-smooth(.35,.95,n.c)*.94,day=smooth(-.03,.05,el);
    const L=this.sun;let moon=night>.93;if(moon){this.dir.copy(M);L.color.setRGB(.62,.74,1);L.intensity=.2*smooth(.93,1,night)*cl*smooth(.02,.2,M.y)}else{this.dir.copy(S);if(this.dir.y<.04)this.dir.y=.04;this.dir.normalize();L.color.setRGB(tr[0],tr[1],tr[2]);L.intensity=6.2*day*cl}
    // light bounced from stone and earth, so shade is soft and warm rather than blue
    this.hemi.color.setRGB(1,.93,.84);this.hemi.groundColor.setRGB(1,.80,.60);this.hemi.intensity=(.62*day+.02)*(1-n.k*.85)*(1-this.snow*.75);
    // fog tint tracks horizon light
    const b=smooth(-.12,.3,el),w=smooth(.45,-.02,Math.abs(el))*(1-n.k),dk=1-n.k*.5;const fc=U.uFogC.value;fc.setRGB(lerp(.012,.50,b)+w*.16*day,lerp(.016,.585,b)+w*.05*day,lerp(.028,.72,b)-w*.12*day).multiplyScalar(dk*lerp(1,.86,n.c));
    if(night>.5){const g=n.f*30*night;fc.r+=.05*Math.min(1,g*4)*.6;fc.g+=.036*Math.min(1,g*4)*.6;fc.b+=.02*Math.min(1,g*4)*.6}
    U.uFogS.value.setRGB(tr[0]*.55,tr[1]*.42,tr[2]*.3).multiplyScalar(day*(1-n.k)*(1-n.c*.6));U.uFogD.value=n.f;U.uFogH.value=n.h*(1+.6*smooth(.35,0,Math.abs(el-.1)));
    const sn=this.snow;u.uGround.value.setRGB(lerp(.10,.55,sn),lerp(.105,.58,sn),lerp(.08,.64,sn)).multiplyScalar(lerp(.02,1,b)*dk);
    // shadow frustum follows the player, snapped to texels
    const tx=this.ext*2/this.sz,q=this._q||(this._q={x:new THREE.Vector3,y:new THREE.Vector3});q.x.set(0,1,0).cross(this.dir).normalize();q.y.copy(this.dir).cross(q.x);const px=Math.round(focus.dot(q.x)/tx)*tx,py=Math.round(focus.dot(q.y)/tx)*tx,pz=focus.dot(this.dir);
    L.target.position.set(0,0,0).addScaledVector(q.x,px).addScaledVector(q.y,py).addScaledVector(this.dir,pz);L.position.copy(L.target.position).addScaledVector(this.dir,330);
    const key=[el*70,S.x*40,n.c*20,n.k*20,sn*8].map(Math.round).join();if(key!==this.key){this.key=key;const o=this.rt;this.rt=this.pm.fromScene(this.es,0,.1,10);this.scene.environment=this.rt.texture;o?.dispose()}
    this.scene.environmentIntensity=lerp(4,1.9,b);this.exposure=lerp(1.5,.98,smooth(-.12,.35,el))*lerp(1,1.22,n.k)*lerp(1,.68,smooth(.64,.82,n.k))*lerp(1,.66,this.snow)}
}
