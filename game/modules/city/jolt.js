// Rigid bodies with Jolt Physics for the page: jolt.js here, jolt-worker.js in its own thread,
// jolt-world.js the world itself. The switch is JOLT below and ?jolt=1 or ?jolt=0 in the address.
//   const jolt=await joltClient(WORLD.jolt)
//   const b=jolt.spawn({shape:{box:[.3,.2,.1]},mass:12,pose:[x,y,z, x,y,z,w],velocity,spin,kind:'brick'})
//     shape  box [half x,y,z] · sphere r · capsule [r,half] · cylinder [r,half] · hull [x,y,z,..] ·
//            compound [{..shape,at,turn}]   kind  a name of KINDS in jolt-world.js
//     foot   {at,force,torque,stay,bent}  a joint at the foot of a pole that breaks
//   b.x b.y b.z  b.a b.b b.c b.w (turn)  b.vx..  b.still  b.gone  b.moved (true until somebody took it)
//   jolt.step(dt,cars)  jolt.pose(b,out)  jolt.push(b,impulse,at)  jolt.set(b,{pose,velocity,spin})
//   jolt.remove(b)  jolt.onContact(f)  f({a,b,x,y,z,nx,ny,nz,speed,impulse,kind,car})  a,b bodies or null
//   jolt.failed     somebody has to go on without it, jolt.onFail(f) says when
// The ground must be there first: jolt-ground.js.
import {FIELDS,STILL,GONE,FREE} from './jolt-world.js'
import {PROTOCOL} from './jolt-protocol.js'
export const JOLT=false,JOLT_PEOPLE=false,BUDGET=200
const asked=(name,own)=>{try{const v=new URLSearchParams(location.search).get(name);return v===null?own:v!=='0'}catch{return own}}
export const joltWanted=()=>asked('jolt',JOLT)
export const joltPeople=()=>joltWanted()&&asked('joltpeople',JOLT_PEOPLE)
const {min,hypot}=Math
const unpacked=async r=>{
 const raw=await r.arrayBuffer(),h=new Uint8Array(raw,0,2)
 return h[0]===0x1f&&h[1]===0x8b?new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():raw
}
export async function joltClient(files,{budget=BUDGET,patience=30e3}={}){
 if(!files?.worker||!files.wasm)throw Error('not in this build')
 // The public build has rewritten the names to the file host already. A name that was not is meant for it.
 const at=u=>new URL(/^https?:/.test(u)?u:(globalThis.ZV_HOST||'')+u,location.href).href
 const r=await fetch(at(files.worker));if(!r.ok)throw Error('worker '+r.status)
 // A worker may not come from another host, a text of it may.
 const url=URL.createObjectURL(new Blob([await unpacked(r)],{type:'text/javascript'})),worker=new Worker(url)
 const bodies=new Map(),dolls=new Map(),ears=new Set(),falls=new Set(),onLost=new Set(),stats={ms:0,active:0,size:0,answers:0}
 let todo=[],busy=false,waiting=0,since=0,spare=null,serial=0,awake=false,failed=false,losses=[]
 function fail(why){
  if(failed)return
  failed=true;console.warn('[jolt] the game goes on with its own physics:',why);try{worker.terminate()}catch{}
  for(const d of dolls.values())d.asleep=true
  for(const f of falls)try{f(why)}catch(e){console.error('[jolt]',e)}
  todo.length=0
 }
 try{
  await new Promise((done,no)=>{
   const late=setTimeout(()=>no(Error('no answer')),patience)
   worker.onerror=e=>{clearTimeout(late);no(Error(e.message||'worker'))}
   worker.onmessage=({data})=>{clearTimeout(late);data.t==='ready'?data.protocol===PROTOCOL?done():no(Error('worker of another version')):no(Error(data.message))}
   worker.postMessage({t:'start',wasm:at(files.wasm),budget})
  })
 }catch(e){worker.terminate();throw e}finally{URL.revokeObjectURL(url)}
 worker.onerror=e=>fail(e.message||'worker')
 worker.onmessage=({data})=>{
  if(failed)return
  if(data.t==='error')return fail(data.message)
  if(data.t!=='moved')return
  busy=false;since=0;spare=data.rows;stats.ms=data.ms;stats.active=data.active;stats.size=data.size;stats.answers++
  const R=data.rows
  for(let k=0;k<data.n;k++){
   const o=k*FIELDS,b=bodies.get(R[o]);if(!b)continue
   const f=R[o+14]
   if(f&GONE){b.gone=b.still=b.moved=true;bodies.delete(b.id);continue}
   b.x=R[o+1];b.y=R[o+2];b.z=R[o+3];b.a=R[o+4];b.b=R[o+5];b.c=R[o+6];b.w=R[o+7];b.vx=R[o+8];b.vy=R[o+9];b.vz=R[o+10];b.wx=R[o+11];b.wy=R[o+12];b.wz=R[o+13]
   b.still=!!(f&STILL);b.free=!!(f&FREE);b.moved=true
  }
  awake=data.active>0
  for(const p of data.people)dolls.get(p.id)?.heard(p)
  for(const l of data.losses)losses.push(l)
  if(data.lost.length)for(const f of onLost)f(data.lost)
  for(const [name,id,why] of data.odd){console.warn('[jolt]',name,why);if(name==='spawn'){const b=bodies.get(id);if(b){b.gone=b.still=b.moved=true;bodies.delete(id)}}else if(name==='doll')dolls.get(id)?.lost?.()}
  for(const c of data.contacts){const e={...c,a:bodies.get(c.a)||null,b:bodies.get(c.b)||null};for(const f of ears)try{f(e)}catch(q){console.error('[jolt] contact',q)}}
 }
 const tell=(...a)=>{if(!failed)todo.push(a)}
 function spawn(o){
  const p=o.pose,v=o.velocity||[0,0,0],s=o.spin||[0,0,0],id=++serial
  const b={id,kind:o.kind||'other',x:p[0],y:p[1],z:p[2],a:p[3]||0,b:p[4]||0,c:p[5]||0,w:p[6]??1,vx:v[0],vy:v[1],vz:v[2],wx:s[0],wy:s[1],wz:s[2],still:failed,free:false,gone:failed,moved:false}
  if(failed)return b
  const {shape,mass,kind,foot,small,drag,keep}=o
  bodies.set(id,b);tell('spawn',id,{shape,mass,pose:p,velocity:v,spin:s,kind,foot,small,drag,keep});return b
 }
 function remove(b){if(b&&bodies.delete(b.id)){b.gone=true;tell('remove',b.id)}}
 // Would a car wake anything? A look at the bodies that lie still, a few numbers each.
 function reached(cars){
  for(const c of cars){if(hypot(c.vx,c.vz)<.4)continue;const r=c.hl+2.5+hypot(c.vx,c.vz)*.12;for(const b of bodies.values())if(Math.abs(b.x-c.x)<r+4&&Math.abs(b.z-c.z)<r+4)return true}
  return false
 }
 // cars: {id,x,y,z,yaw,vx,vz,turn,hl,hw,tall,mass}. Costs nothing while everything lies still.
 function step(dt,cars=[]){
  if(failed)return
  waiting=min(.1,waiting+dt)
  if(busy){since+=dt;if(since>6)fail('no answer');return}
  if(!todo.length&&!awake&&!(bodies.size&&reached(cars))){waiting=0;return}
  const rows=spare;spare=null;busy=true
  try{worker.postMessage({t:'tick',dt:waiting,todo,cars,rows},rows?[rows.buffer]:[])}catch(e){return fail(e.message)}
  // The first step after a spawn has to come although nothing is awake yet.
  if(todo.some(q=>q[0]==='spawn'||q[0]==='doll'||q[0]==='push'))awake=true
  todo=[];waiting=0
 }
 return {spawn,remove,step,tell,bodies,dolls,stats,
  push(b,impulse,at){if(b&&!b.gone)tell('push',b.id,impulse,at)},
  set(b,o){if(b&&!b.gone)tell('set',b.id,o)},
  pose(b,out=[]){out[0]=b.x;out[1]=b.y;out[2]=b.z;out[3]=b.a;out[4]=b.b;out[5]=b.c;out[6]=b.w;return out},
  onContact(f){ears.add(f);return ()=>ears.delete(f)},onFail(f){falls.add(f)},onLost(f){onLost.add(f)},
  nextId:()=>++serial,takeLosses(){const l=losses;losses=[];return l},
  clear(){for(const b of bodies.values())b.gone=b.still=true;bodies.clear();for(const d of dolls.values())d.asleep=true;dolls.clear();todo=todo.filter(q=>q[0]==='area'||q[0]==='drop');tell('clear')},
  stop(){fail('stopped')},get failed(){return failed},get awake(){return awake}}
}
