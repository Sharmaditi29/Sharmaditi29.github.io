// Finished surfaces and people are kept in the browser, so later visits skip making them.
// Raise V whenever pbr(), the mats.js recipes or people.js shapes change.
const V='2',NAME='shimla-parts';
let db=null;const open=()=>new Promise(r=>{try{const q=indexedDB.open(NAME,1),t=setTimeout(()=>r(null),1500),end=v=>{clearTimeout(t);r(v)};q.onupgradeneeded=()=>q.result.createObjectStore('p');q.onsuccess=()=>end(q.result);q.onerror=q.onblocked=()=>end(null)}catch{r(null)}});
const ready=open().then(d=>{db=d;if(d)try{const s=d.transaction('p','readwrite').objectStore('p'),q=s.getAllKeys();q.onsuccess=()=>{for(const k of q.result)if(!String(k).startsWith(V+'|'))s.delete(k)}}catch{}});
export const load=async k=>{await ready;if(!db)return null;return new Promise(r=>{try{const q=db.transaction('p').objectStore('p').get(V+'|'+k);q.onsuccess=()=>r(q.result||null);q.onerror=()=>r(null)}catch{r(null)}})};
export const save=(k,v)=>new Promise(r=>{if(!db)return r();try{const t=db.transaction('p','readwrite');t.objectStore('p').put(v,V+'|'+k);t.oncomplete=t.onerror=t.onabort=()=>r()}catch{r()}});
// hand the browser a moment to draw and to answer taps
const ch=new MessageChannel,wait=[];ch.port1.onmessage=()=>wait.shift()?.();
export const breathe=()=>new Promise(r=>{wait.push(r);ch.port2.postMessage(0)});
// run a generator in slices of about 20 ms
export async function slices(g){let t=performance.now(),s;while(!(s=g.next()).done)if(performance.now()-t>20){await breathe();t=performance.now()}return s.value}
