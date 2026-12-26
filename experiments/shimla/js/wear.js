// What everybody wears. 0 sunny day, 1 cold morning or evening (the everyday look), 2 night, 3 rain, 4 snow.
import{AV}from'./heroes.js';
export const BOY={kid:1,hs:1.26,bulk:.014,puffer:1,hood:1,top:14,bot:22,pack:1,scarf:1,cuff:3,boot:1},GIRL={f:1,hs:1.27,braids:1,beanie:1,pom:1,scarf:1,coat:.74,bulk:.01,top:21,collar:0,bot:22,slim:1,mitten:1,boot:1};
const b={kid:1,hs:1.26},g={f:1,hs:1.27};
const VISIT=[[
 [{...b,shades:1,bulk:.006,top:21,bot:22,pack:1,boot:1},'#2f8fc4','#3a5078','#ffc83d'],null,
 [{...b,topi:1,shawl:1,held:1,bulk:.01,bot:22,boot:1},'#35568c','#2f3d58','#e9a92c'],
 [{...b,rain:1,top:29,coat:.56,collar:0,bot:22,boot:1,shoe:35,bulk:.01},'#ffc414','#2f4670','#e0323f'],
 [{...BOY,pack:0,beanie:1,pom:1,mitten:1,coat:.72},'#d02c40','#2c3e60','#3fa7d6']],[
 [{...g,shades:1,braids:1,coat:.62,stole:1,salwar:1,collar:0,shoe:5},'#f0567f','#fff0d8','#ffc83d'],null,
 [{...g,dhatu:1,shawl:1,held:1,coat:.5,salwar:1,shoe:5},'#8a2f66','#f0dcc0','#e9a92c'],
 [{...g,rain:1,top:29,coat:.56,collar:0,bot:22,slim:1,boot:1,shoe:35,bulk:.01},'#ff6f9c','#2c4470','#ffc414'],
 [{...GIRL,puffer:1,hood:1,top:14,coat:.6,cuff:3},'#4aa9dc','#2c4470','#ff5f8f']]];
const FRUIT=['#ffc83d','#2f9e8f','#7a4fb0','#ffc414','#3a9fdc'];
export const FIT=['Sunny day! Sunglasses on.','It’s getting cold. Warm jacket on.','Night has come. Cosy shawl on.','It’s raining! Raincoat on.','Snow! Bobble hat and mittens on.'],FITF=['Sunny day! Sunglasses on.','It’s getting cold. Warm scarf on.','Night has come. Topi and shawl on.','It’s raining! Rain hat and boots on.','Snow! Bobble hat and mittens on.'];
// sculpting options and colours for one player character
export function wear(av,w,sk){const h=AV[av];let g,A,B,C,q=.8;
  if(av<2){q=.75;const v=VISIT[av][w];if(v)[g,A,B,C]=v;else{g=av?GIRL:BOY;[A,B,C]=av?['#c8283f','#2c4470','#e9b23c']:['#e07a1f','#2f4670','#1f6f72']}}
  else if(h.g.fruit){g={...h.g,wx:w};({A,B}=h);C=FRUIT[w]}
  else{({A,B,C}=h);const G=h.g,bare=!G.topi&&!G.dhatu;g=[{...G,shades:1},G,{...G,cape:0,belt:0,shawl:1,held:1,collar:1,braid:0,...(bare?G.f?{dhatu:1}:{topi:1}:{})},{...G,rain:1,topi:0,dhatu:0,braid:0,cape:0,top:29,coat:.58,shoe:35},{...G,scarf:1,mitten:1,...(bare?{beanie:1,pom:1}:{})}][w]}
  return{g:sk?{...g,skates:1,boot:0}:g,q,A,B,C}}
export const outfit=(h,n)=>n.s>.3?4:n.r>.25?3:h>=17.8||h<6?2:h>=9&&h<16&&n.k<.7?0:1;
// extra clothes for the crowd: share is how many of everybody may need one at once
export const CROWD={rainM:{share:.3,g:{kid:1,rain:1,top:29,coat:.56,collar:0,bot:22,boot:1,shoe:35},A:['#ffc414','#e8473f','#2f8fc4','#3f9e6a'],B:['#2f3d58'],C:['#2f3d58','#e0323f','#1f6f72']},
 rainF:{share:.26,g:{f:1,rain:1,top:29,coat:.5,collar:0,bot:22,boot:1,shoe:35},A:['#ff7fa5','#ffc414','#7fc6e8','#b08ae0'],B:['#2c3e60'],C:['#ffc414','#e0323f','#3a6fb0']},
 snowM:{share:.36,g:{beanie:1,pom:1,puffer:1,hood:1,scarf:1,mitten:1,top:14,coat:.72,bulk:.018,bot:22,boot:1},A:['#c8323c','#2f6fb0','#2f8a63','#e08a24','#5a4a86'],B:['#33405c','#4a4640'],C:['#ffd34a','#f2eadb','#e8566c']},
 snowF:{share:.32,g:{f:1,long:1,beanie:1,pom:1,scarf:1,mitten:1,coat:.58,bulk:.014,top:21,collar:0,bot:22,slim:1,boot:1},A:['#e0567c','#5a8fd0','#f0e4d0','#8a4a9a','#2f9a8a'],B:['#2c3e60','#33363c'],C:['#ffd34a','#c8323c','#ffffff']},
 shawlM:{share:.3,g:{topi:1,shawl:1,held:1,must:1,bot:2,shoe:5},A:['#6b5a48','#4a5568','#7a4a3a','#54634a'],B:['#4a4a4e','#6b6152'],C:['#c22f38','#e0a030','#2f7a54']}};
export const crowdWear=(a,w,f)=>{if([6,7].includes(a.k)||a.mode=='chase'||a.gave===true&&a.who)return null;const q=a.seed*7.31%1;if(w==3)return a.umb?null:f?'rainF':'rainM';if(w==4)return q<.6?f?'snowF':'snowM':null;if(w==2)return q<.5?f?(a.k==2?null:'snowF'):a.k==8?'snowM':'shawlM':null;return null};
// the nati, the circle dance of Himachal: start it and everybody nearby joins in
export class Nati{
  constructor(o){Object.assign(this,o);this.t=0;this.cool=0;this.btn.onclick=()=>{this.go();this.btn.blur()}}
  go(){const S=this.S,m=this.me;if(this.t>0||S.pick||S.ride||S.fly||S.mode==2||S.tour||this.talk.now||m.roll||m.air||document.body.classList.contains('cine'))return;this.t=9;this.k=0;this.bt=0;this.in=new Set;S.vx=S.vz=0;m.dance=9;this.talk.say(m,'Come, let’s dance the nati!¦आओ, नाटी डालें!',2200)}
  stop(){for(const a of this.in)a.dance=0;this.me.dance=0;const n=this.in.size;this.t=0;if(!n)return;if(this.cool<=0&&this.qs.on){this.cool=25;this.qs.add(Math.min(15,2+n),n==1?'1 friend danced':n+' friends danced')}else this.qs.pop(n+' danced');const a=[...this.in][0];this.talk.say(a,this.S.av>5?'I danced with '+(this.S.av==6?'an apple':'a momo')+'!¦मैंने '+(this.S.av==6?'सेब':'मोमो')+' के साथ डांस किया!':'What a dance! Wah wah!¦क्या नाटी थी! वाह वाह!',2600)}
  update(dt){if(this.cool>0)this.cool-=dt;if(!(this.t>0))return;const m=this.me,L=this.L;this.t-=dt;if(this.t<=0||Math.hypot(L.pvx||0,L.pvz||0)>1.1||this.S.ride||m.air)return this.stop();m.dance=this.t;const age=9-this.t;
    for(const a of L.agents)if(a.vis&&a.mode!='sit'&&a.mode!='chase'&&!a.keeper&&!a.chat&&!this.in.has(a)&&this.in.size<24){const d=Math.hypot(a.x-m.x,a.z-m.z);if(d<11&&d<1.5+age*3&&Math.abs(a.y-m.y)<2){this.in.add(a);a.dance=this.t;if(a.ry0==null)a.ry0=a.ry}}
    if((this.bt-=dt)<0){this.bt+=.21;const k=this.k++%16,s=this.snd;if([0,3,6,8,11,14].includes(k))s.burst?.(k%8?210:120,.16,.5,'lowpass');if(k%2)s.burst?.(2400,.05,.08);if(s.on&&k%2==0)s.hit([587,698,784,880,784,698,587,523][k/2],.32,.07,'triangle',0);if(k%4==0)this.pw.spark(8,m.x,m.y+.5,m.z,2.2,2.6,.9,[[2.4,.5,1.2],[2.4,1.7,.3],[.4,1.8,2.2]][k/4%3])}}
}
