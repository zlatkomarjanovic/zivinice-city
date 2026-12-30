// The rigid bodies in a thread of their own. The page (jolt.js) sends the time that has passed, what
// has changed and the cars; the answer is what moved. One question at a time, so nothing piles up.
// Bundled by jolt-build.cjs. The wasm lies beside it as a packed file of its own.
import Jolt from 'jolt-physics/wasm'
import {joltWorld,FIELDS} from './jolt-world.js'
import {PROTOCOL,ROWS} from './jolt-protocol.js'
let world=null
// What the page may ask for.
const DO={area:'area',drop:'drop',spawn:'spawn',remove:'remove',push:'push',set:'set',doll:'doll',undoll:'undoll',muscle:'muscle',kick:'kick',speedUp:'speedUp',clear:'clear'}
async function start({wasm,budget}){
 const r=await fetch(wasm);if(!r.ok)throw Error('wasm '+r.status)
 let bytes=await r.arrayBuffer();const head=new Uint8Array(bytes,0,2)
 // Packed, unless the server has unpacked it on the way.
 if(head[0]===0x1f&&head[1]===0x8b)bytes=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 // A broken wasm must say so: the hook of the library has no way to report it.
 const module=await WebAssembly.compile(bytes)
 const J=await new Promise((done,failed)=>{
  Jolt({onAbort:e=>{const error=Error('aborted '+e);failed(error);if(world){world=null;postMessage({t:'error',message:error.message})}},
   instantiateWasm(imports,ready){WebAssembly.instantiate(module,imports).then(i=>ready(i,module),failed);return {}}}).then(done,failed)
 })
 world=joltWorld(J,{budget})
 postMessage({t:'ready',protocol:PROTOCOL})
}
function tick({dt,todo,cars,rows}){
 const began=performance.now(),odd=[]
 for(const [name,...args] of todo){
  if(!DO[name])continue
  try{world[DO[name]](...args)}catch(e){if(e instanceof WebAssembly.RuntimeError)throw e;odd.push([name,name==='area'||name==='drop'?null:args[0],String(e?.message||e)])}
 }
 // A car that is not in the list any more has gone, also when nothing was asked for a while.
 for(const id of [...world.cars.keys()])if(!cars.some(c=>c.id===id))world.uncar(id)
 for(const c of cars)world.car(c.id,c)
 const steps=world.step(dt),out=rows?.length?rows:new Float32Array(ROWS*FIELDS),n=world.read(out),lost=world.lost.splice(0)
 postMessage({t:'moved',rows:out,n,steps,contacts:steps?world.contacts.slice():[],losses:steps?world.losses.slice():[],people:world.people(),lost,odd,active:Math.max(0,world.active-world.cars.size),size:world.size,ms:performance.now()-began},[out.buffer])
}
onmessage=async({data})=>{
 try{if(data.t==='start')await start(data);else if(data.t==='tick'&&world)tick(data)}
 catch(e){world=null;postMessage({t:'error',message:String(e?.message||e)})}
}
