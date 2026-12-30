// Reads the house in front of a fast car ahead of the hit, in a worker and from the files of the
// town. Nothing is read from the graphics card and nothing is made there before the hit.
//   ahead(x,z,y)          keeps the surroundings of this place ready, two places at most
//   mind(x,z,vx,vz)       lets go of places the car has turned away from
//   cover(box)            the number of a place that holds this box, or 0
//   inspect(box)          promise of notes for survey(), null when nothing is ready
//   cut(place,cuts,first) promise of the records of scars.js
//   raise(place,cuts,q)   the same for a wall: ruin, furniture and records in one answer
// Off unless the address says ?mason=1: seen working once on 26 December 2026, not finished.
const ON=typeof location!=='undefined'&&new URLSearchParams(location.search).get('mason')==='1'
const MOST=2,BYTES=40e6,R=24
export function createMason({hire,load,tileAt,changes,rows}){
 let worker=null,dead=!ON,told=false,serial=0
 const places=[],waiting=new Map(),stats={read:0,ms:0,size:0,cuts:0,last:0}
 function start(){
  if(worker||dead)return worker
  worker=hire()?.w||null;if(!worker){dead=true;return null}
  worker.onmessage=e=>{const m=e.data,q=waiting.get(m.mason);waiting.delete(m.mason);if(m.error)console.warn('[mason] '+m.error);q?.(m.error?null:m)}
  // Without the worker everything goes the old way: read from the card at the hit.
  worker.onerror=e=>{e.preventDefault?.();console.warn('[mason] '+e.message);dead=true;worker?.terminate();worker=null;places.length=0;for(const q of waiting.values())q(null);waiting.clear()}
  return worker
 }
 const ask=(id,m,move=[])=>new Promise(done=>{if(!start())return done(null);waiting.set(id,done);worker.postMessage(m,move)})
 function forget(p){const k=places.indexOf(p);if(k<0)return;places.splice(k,1);p.gone=true;if(p.sent)worker?.postMessage({forget:p.id})}
 const plain=b=>ArrayBuffer.isView(b)?b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength):b
 async function ahead(x,z,y){
  if(dead)return
  for(const p of places)if(Math.hypot(p.x-x,p.z-z)<7){p.t=performance.now();return}
  if(places.some(p=>!p.ready&&!p.gone)&&places.length>=MOST)return
  while(places.length>=MOST)forget(places.reduce((a,b)=>a.t<b.t?a:b))
  const p={id:'h'+ ++serial,x,z,t:performance.now(),box:[x-R,y-6,z-R,x+R,y+100,z+R],ready:false,gone:false,sent:false,size:0};places.push(p)
  try{
   const list=[];for(const level of [0,1])for(let i=Math.floor((x-R)/128);i<=Math.floor((x+R)/128);i++)for(let j=Math.floor((z-R)/128);j<=Math.floor((z+R)/128);j++){const t=tileAt(level,i,j);if(t)list.push(t)}
   const tiles=await Promise.all(list.map(async t=>{const b=plain(await load(t.file,'low'));return {bytes:t.from<0?b.slice(0):b.slice(t.from,t.from+t.bytes),edits:changes(t)}}))
   if(p.gone||dead)return
   p.sent=true;const names=told?null:rows();if(names)told=true
   const m=await ask(p.id,{house:p.id,box:p.box,tiles,rows:names},tiles.map(t=>t.bytes))
   if(!m){forget(p);return}
   p.size=m.size;p.ready=true;stats.read++;stats.ms=m.ms;stats.size=m.size
   let all=0;for(const q of places)all+=q.size
   if(all>BYTES){for(const q of [...places])if(q!==p&&all>BYTES){all-=q.size;forget(q)}if(all>BYTES)forget(p)}
  }catch(error){console.warn('[mason] '+(error?.message||error));forget(p)}
 }
 function mind(x,z,vx,vz){
  const v=Math.hypot(vx,vz)
  for(const p of [...places]){const dx=p.x-x,dz=p.z-z,d=Math.hypot(dx,dz);if(d>R+6&&(v>2&&(dx*vx+dz*vz)/(v*d)<.35||performance.now()-p.t>9000))forget(p)}
 }
 const cover=b=>{for(const p of places){const B=p.box;if(p.ready&&b[0]>=B[0]&&b[1]>=B[1]&&b[2]>=B[2]&&b[3]<=B[3]&&b[4]<=B[4]&&b[5]<=B[5])return p.id}return 0}
 const live=id=>places.some(p=>p.id===id&&p.ready)
 const send=async(id,m)=>{if(!live(id))return null;const n=++serial,a=await ask(n,{cut:n,house:id,...m});if(a){stats.cuts++;stats.last=a.ms}return a}
 return {ahead,mind,cover,stats,places,
  inspect(box){const id=cover(box),n=++serial;return id?ask(n,{inspect:n,house:id,box}).then(m=>m?.notes||null):null},
  cut:(id,cuts,first)=>send(id,{cuts,first}),raise:(id,cuts,raise)=>send(id,{cuts,raise}),
  dispose(){dead=true;worker?.terminate();worker=null;places.length=0;for(const q of waiting.values())q(null);waiting.clear()}}
}
