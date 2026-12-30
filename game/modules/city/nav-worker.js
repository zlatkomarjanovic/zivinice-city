// The walking mesh in a thread of its own, so that no way ever costs a frame. nav.js starts it.
// It fetches the ground round the visitor, builds the nearest tiles first and answers in between.
//   in    {start:{wasm,areas}}  {at:[x,z]}  {ask:[id,'path',from,to,options]}  {ask:[id,'near',x,z,options]}  {obstacle:[id,what]}
//   out   {ready:true}  {ground:{tiles,areas}}  {answer:[id,result]}  {error}
import {navCore} from './nav-core.js'
import {unpack,SPAN,AREA_TILES,ORIGIN} from './nav-format.js'
const {max,hypot,floor}=Math
const SQUARE=SPAN*AREA_TILES,LOAD=210,DROP=430,MOST=700
let core=null,wasm=null,files={},x=0,z=0,placed=false,busy=false,failedAt=new Map()
const areas=new Map(),asks=[],things=new Map(),say=m=>postMessage(m)
// A server may already have removed the gzip layer (Content-Encoding).
async function bytes(url){
 const r=await fetch(url);if(!r.ok)throw Error('nav: '+url+' '+r.status)
 const b=new Uint8Array(await r.arrayBuffer());if(b[0]!==0x1f||b[1]!==0x8b)return b
 return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
}
const corner=name=>{const [i,j]=name.split('_').map(Number);return [ORIGIN[0]+i*SQUARE,ORIGIN[1]+j*SQUARE]}
const away=(name)=>{const [a,b]=corner(name);return hypot(max(0,a-x,x-a-SQUARE),max(0,b-z,z-b-SQUARE))}
const far=r=>hypot(ORIGIN[0]+(r.tx+.5)*SPAN-x,ORIGIN[1]+(r.ty+.5)*SPAN-z)
function answer(){
 while(asks.length){
  const [id,what,...rest]=asks.shift();let out=null
  try{out=what==='path'?core.path(...rest):core.near(...rest)}catch(e){say({error:String(e?.message||e)})}
  say({answer:[id,out]})
 }
}
// A turn of the queue, so that questions get in between two tiles.
const turn=(()=>{const c=new MessageChannel(),l=[];c.port1.onmessage=()=>l.shift()?.();return ()=>new Promise(r=>{l.push(r);c.port2.postMessage(0)})})()
async function work(){
 if(busy||!core||!placed)return
 busy=true
 try{
  for(let guard=0;guard<1e5;guard++){
   // Nothing can be taken out of the packed ground, so after a long journey all starts anew.
   if(core.full){core=await navCore({wasm});for(const a of areas.values())a.built.clear();for(const [id,o] of things)core.obstacle(id,o)}
   for(const [name,a] of areas)if(away(name)>DROP){core.leave(a.rows);areas.delete(name)}
   answer();core.settle(6)
   // The nearest tile that is missing.
   let best=null,least=1e9,built=0
   for(const a of areas.values()){built+=a.built.size;for(const r of a.rows)if(!a.built.has(r)){const d=far(r);if(d<least){least=d;best=[a,r]}}}
   const next=Object.keys(files).filter(n=>!areas.has(n)&&away(n)<LOAD&&!(failedAt.get(n)>performance.now()-2e4)).sort((p,q)=>away(p)-away(q))[0]
   if(next&&(!best||away(next)<least)){
    try{areas.set(next,{rows:unpack(await bytes(files[next])),built:new Set()})}catch(e){failedAt.set(next,performance.now());say({error:String(e?.message||e)})}
    continue
   }
   if(!best||built>=MOST*2||least>LOAD+SQUARE){say({ground:{tiles:core.tiles,areas:[...areas.keys()]}});break}
   const [a,r]=best,s=core.add(r,a.rows);a.built.add(r)
   if(s)say({error:'nav: tile '+r.tx+','+r.ty+' '+(s>>>0).toString(16)})
   else if(things.size){const p=ORIGIN[0]+r.tx*SPAN,q=ORIGIN[1]+r.ty*SPAN;core.again(p,q,p+SPAN,q+SPAN)}
   await turn()
  }
 }catch(e){say({error:String(e?.message||e)})}
 busy=false;answer();idle()
}
// Holes of obstacles are cut a few milliseconds at a time.
let timer=0
function idle(){if(timer||busy||!core||core.settle(8))return;timer=setTimeout(()=>{timer=0;idle()},4)}
onmessage=async({data:m})=>{
 try{
  if(m.start){files=m.start.areas;wasm=await bytes(m.start.wasm);core=await navCore({wasm});for(const [id,o] of things)core.obstacle(id,o);say({ready:true});work()}
  else if(m.at){[x,z]=m.at;placed=true;work()}
  else if(m.obstacle){const [id,o]=m.obstacle;if(o)things.set(id,o);else things.delete(id);if(core){core.obstacle(id,o);idle()}}
  else if(m.ask){asks.push(m.ask);if(!core)return;if(!busy)answer()}
 }catch(e){say({error:String(e?.message||e),dead:!core})}
}
