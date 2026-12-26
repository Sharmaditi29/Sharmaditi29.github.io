// One shading patch applied to every material: snow cover, wetness, lamp light map, height fog, window lights.
import * as THREE from 'three';
export const U={uT:{value:0},uWet:{value:0},uSnow:{value:0},uNight:{value:0},uLamp:{value:null},uLampD:{value:null},uLampE:{value:480},uFogC:{value:new THREE.Color()},uFogS:{value:new THREE.Color()},uFogD:{value:.0002},uFogH:{value:.004},uSun:{value:new THREE.Vector3(0,1,0)},uWind:{value:.4},uCity:{value:0},uFlash:{value:0}};
const NOISE=`float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`;
export const FOGF=`vec3 fxFog(vec3 c,vec3 w){vec3 r=w-cameraPosition;float d=length(r);vec3 v=r/max(d,.001);float k=.011;
 float a=uFogH*exp(-clamp((cameraPosition.y+40.)*k,-4.,8.));float t=v.y*k*d;float hf=a*d*(abs(t)>.001?(1.-exp(-clamp(t,-20.,20.)))/t:1.);
 float f=1.-exp(-(uFogD*d+hf));float s=pow(max(dot(v,uSun),0.),6.);return mix(c,uFogC+uFogS*s,clamp(f,0.,1.));}`;
export const FOGU='uniform vec3 uFogC,uFogS,uSun;uniform float uFogD,uFogH;';
export function fx(m,kind='std',extra={}){
  m.fog=false;m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,extra.uniforms||{});
    s.vertexShader='varying vec3 vW,vWN;uniform float uT,uWind,uNight;\n'+(extra.vhead||'')+s.vertexShader;
    if(extra.vnorm)s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n'+extra.vnorm);
    if(extra.vpos)s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+extra.vpos);
    if(kind=='foliage')s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      {float ph=0.;
      #ifdef USE_INSTANCING
      ph=instanceMatrix[3].x*.13+instanceMatrix[3].z*.17;
      #endif
      float sw=max(position.y-1.,0.)*.0022*uWind;transformed.x+=sin(uT*1.1+ph)*sw*position.y*.5+sin(uT*4.+position.y*2.+position.x*3.)*.035*uWind;transformed.z+=cos(uT*.9+ph)*sw*position.y*.4+sin(uT*3.3+position.x*4.)*.03*uWind;}`);
    s.vertexShader=s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      vec4 fxp=vec4(transformed,1.);vec3 fxn=objectNormal;
      #ifdef USE_INSTANCING
      fxp=instanceMatrix*fxp;fxn=mat3(instanceMatrix)*fxn;
      #endif
      vW=(modelMatrix*fxp).xyz;vWN=normalize(mat3(modelMatrix)*fxn);`);
    let f=s.fragmentShader;
    f=`varying vec3 vW,vWN;uniform float uT,uWet,uSnow,uNight,uLampE,uCity,uFlash;uniform sampler2D uLamp,uLampD;${FOGU}\n${NOISE}\n${FOGF}\n${extra.fhead||''}\n`+f;
    if(extra.fmap)f=f.replace('#include <map_fragment>',extra.fmap);
    if(extra.fcolor)f=f.replace('#include <color_fragment>','#include <color_fragment>\n'+extra.fcolor);
    if(extra.nocolor)f=f.replace('#include <color_fragment>','');
    if(kind=='facade')f=f.replace('#include <color_fragment>',`float wm=texture2D(roughnessMap,vRoughnessMapUv).b;diffuseColor.rgb*=mix(vColor,vec3(1.),wm);`);
    if(kind=='glass')f=f.replace('diffuseColor.rgb*=vColor','');
    let em='';
    if(kind=='facade')em=`vec2 cl=floor(vRoughnessMapUv);float hs=h21(cl+7.3);float on=step(1.-hs,uNight*.46);vec2 q=fract(vRoughnessMapUv);
      totalEmissiveRadiance+=wm*on*mix(vec3(1.,.55,.22),vec3(.75,.85,1.),step(.8,h21(cl+3.1)))*(.35+.65*smoothstep(.2,.75,q.y))*(.35+hs)*.8;`;
    if(kind=='glass')em=`float on=step(1.-vColor.r,uNight*.62);totalEmissiveRadiance+=on*gLit*(diffuseColor.rgb*2.2+.18)*mix(vec3(1.,.56,.22),vec3(.85,.86,.9),step(.86,vColor.g))*(.5+.9*vColor.b)*.95;`;
    if(kind=='lit')em=`totalEmissiveRadiance+=diffuseColor.rgb*(.12+uNight*${(extra.glow||1.6).toFixed(2)});`;
    if(kind=='lamp')em=`totalEmissiveRadiance+=vColor*uNight*${(extra.glow||9).toFixed(1)};`;
    f=f.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\n${em}\n${extra.fsurf||''}
      {float up=${kind=='foliage'?'vWN.y*.62+.16+.3*(n2(vW.xz*2.3+vW.y)-.5)':'vWN.y'};float ns=n2(vW.xz*1.7)*.35+n2(vW.xz*7.)*.18;
      float sn=${kind=='glass'?'0.':`smoothstep(.42-.1*uSnow,.78,up+ns-.42+uSnow*.32)*smoothstep(0.,.35,uSnow)`};sn*=${(extra.snow??1).toFixed(2)};
      ${kind=='road'?'float tr=n2(vec2(vW.x*.35,vW.z*.9))*.6+n2(vW.xz*3.)*.4;sn*=mix(1.,smoothstep(.35,.75,tr+uSnow*.35-.1),.75);':''}
      float wt=uWet*(1.-sn)*clamp(up*.8+.35,.25,1.);
      ${kind=='road'?'float pd=smoothstep(.52,.72,n2(vW.xz*.33)*.6+n2(vW.xz*1.3)*.35)*wt;roughnessFactor=mix(roughnessFactor,.05,pd*.9);normal=normalize(mix(normal,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz),pd*.93));':''}
      diffuseColor.rgb*=mix(1.,${kind=='foliage'?'.72':'.5'},wt);roughnessFactor=mix(roughnessFactor,min(roughnessFactor,${kind=='road'?'.3':'.42'}),wt);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.89,.95),clamp(sn,0.,1.)*${kind=='foliage'?'(.10+.72*smoothstep(.40,.66,n2(vW.xz*1.9+vW.y*2.7)*.6+n2(vW.xz*6.3-vW.y*5.)*.4))':'.96'});roughnessFactor=mix(roughnessFactor,.82,sn);}`);
    f=f.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      if(uNight>.01&&abs(vW.x)<uLampE&&abs(vW.z)<uLampE){vec2 lu=(vW.xz/uLampE)*.5+.5;vec4 L=texture2D(uLamp,lu);vec4 D=texture2D(uLampD,lu);float tw=max(L.a,.001);float ly=D.b/tw;vec3 dir=normalize(vec3(D.x/tw,max(ly+4.2-vW.y,-3.)*.8+.6,D.y/tw)+1e-4);
        vec3 wn=inverseTransformDirection(normal,viewMatrix);float nl=clamp(dot(wn,dir)*.75+.25,0.,1.);float vf=1./(1.+pow(max(abs(vW.y-ly-2.)-2.5,0.)/4.5,2.));
        reflectedLight.directDiffuse+=L.rgb*uNight*nl*vf*diffuseColor.rgb*.75;}
      reflectedLight.indirectDiffuse+=uFlash*diffuseColor.rgb*vec3(.7,.8,1.)*(.4+.6*max(vWN.y,0.));`);
    f=f.replace('#include <opaque_fragment>',`#include <opaque_fragment>\n if(any(isnan(gl_FragColor.rgb))||any(isinf(gl_FragColor.rgb)))gl_FragColor.rgb=vec3(.02);gl_FragColor.rgb=fxFog(min(gl_FragColor.rgb,vec3(60.)),vW);`);
    s.fragmentShader=f;m.userData.shader=s};
  m.customProgramCacheKey=()=>kind+(extra.key||'');return m}
