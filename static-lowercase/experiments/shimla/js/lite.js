// Phones and tablets stop a page that uses too much memory, so they get a lighter Shimla:
// smaller textures, less carving far away, fewer people. Computers get everything.
const get=()=>{try{return+localStorage.shimlaBoot||0}catch{return 0}},put=v=>{try{localStorage.shimlaBoot=v}catch{}};
const q=new URLSearchParams(location.search),touch=matchMedia('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)<=1100,fails=get();
put(fails+1); // set back to 0 once the game has run for a while; still counting means the last load died
let t=q.has('full')?0:q.has('lite')?+q.get('lite')||1:touch?(fails?2:1):0;
export const LITE=t?{tier:t,fine:t>1?70:130,far:t>1?190:250,people:t>1?90:180,shoppers:t>1?4:2.2,shadow:t>1?1024:1536,ext:t>1?46:60,trees:t>1?3500:6500,treeR:t>1?16:26,detail:t>1?32:45,body:t>1?1.9:1.5,ql:t>1?0:1}:null;
let lost=false;
export const booted=()=>put(0),retry=()=>{lost=true;put(fails+1)};
// leaving the page normally is not a crash; a killed page never gets to say goodbye
addEventListener('pagehide',()=>{if(!lost)put(fails)});
