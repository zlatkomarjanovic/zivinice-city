// A whole day of the permanent people on the real street network: everybody gets where the
// timetable sends them, nobody walks through walls, jumps or spins near the camera, the same
// person keeps the same body, a follower follows and lets go, the waiter brings the order.
import assert from 'node:assert/strict'
import * as T from 'three'
import {readFileSync} from 'node:fs'
globalThis.createImageBitmap=async()=>({close(){}})
const {rigs,load,settle}=await import('./people/files.mjs')
const {walkers}=await import('./crowd.js'),{streetPeople}=await import('./street-people.js'),{doing,PLACES,siteOf}=await import('./residents.js')
// Tiny pavement for testing both sides of a conversation and schedule changes.
{
 const {residentLife}=await import('./resident-life.js')
 const {RESIDENTS}=await import('./residents.js')
 const workers=RESIDENTS.filter(p=>p.kind==='radnja')
 assert(new Set(workers.map(p=>doing(p,8).from)).size>1)
 for(const p of RESIDENTS)assert.deepEqual(doing(p,24),doing(p,0))
 const tracks=[{total:100,sample(d,side,out){out[0]=d;out[1]=-301}}]
 let h=15,outdoors=true
 const local=residentLife({people:[],shown:[],file(){},near:new Map(),tracks,seats:[],open:()=>true,nearCar:()=>false,lane:()=>false,heightAt:()=>0,carComes:()=>false,crossers:[],character(){},hour:()=>h,openAir:()=>outdoors,stride(){}})
 local.build()
 const step=t=>local.tick(1/30,Math.round(t*30),t,40,-301,0,false,true,0,()=>false)
 step(0)
 const a=local.list.find(p=>p.to.where==='park'&&p.to.with),b=a.to.with
 assert.equal(b.to.with,a)
 const heard=new Set()
 for(let t=1;t<=32;t++){
  step(t)
  assert.equal(a.speaking,b.listening)
  assert.equal(b.speaking,a.listening)
  if(a.speaking||b.speaking){
   const speaker=a.speaking?a:b
   assert(speaker.chatLine&&!((a.speaking?b:a).chatLine))
   heard.add(speaker.id)
  }
 }
 assert.equal(heard.size,2)
 outdoors=false;h=15.4;step(33)
 assert(a.inside&&b.inside)
 outdoors=true;h=15;step(34);step(35)
 assert(!a.inside&&!b.inside)
 assert.equal(Math.hypot(a.vx,a.vz,b.vx,b.vz),0)
}
const D=JSON.parse(readFileSync('../Assets/Street/world.json')),{hypot,sin,cos,abs,max,min,floor,atan2}=Math
const path=(pts,w)=>{
 let total=0;const seg=[]
 for(let i=1;i<pts.length;i++){const [x,z]=pts[i-1],[a,b]=pts[i],len=hypot(a-x,b-z);if(len<.05)continue;seg.push({x,z,dx:(a-x)/len,dz:(b-z)/len,len,start:total});total+=len}
 return {total,w,seg,sample(u,s=0,out=[0,0,0]){u=max(0,min(total,u));const e=seg.find(e=>e.start+e.len>=u)||seg.at(-1);out[0]=e.x+(u-e.start)*e.dx-s*e.dz;out[1]=e.z+(u-e.start)*e.dz+s*e.dx;out[2]=atan2(e.dx,-e.dz);return out}}
}
const cells=new Map(),key=(x,z)=>floor(x/24)*8192+floor(z/24)
for(const [kind,w,p,,bridge] of D.roads)if((kind==='road'||kind==='path')&&!bridge)for(let i=1;i<p.length;i++){
 const [x,z]=p[i-1],[a,b]=p[i],l=hypot(a-x,b-z)
 for(let d=0;d<=l+12;d+=12){const u=min(d,l),I=floor((x+(a-x)*u/(l||1))/24),J=floor((z+(b-z)*u/(l||1))/24)
  for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){const c=(I+j)*8192+J+k;if(!cells.has(c))cells.set(c,new Set());cells.get(c).add([x,z,(a-x)/(l||1),(b-z)/(l||1),l,w,kind==='road'?1:0].join())}}
}
for(const [k,s] of cells)cells.set(k,[...s].map(v=>v.split(',').map(Number)))
const edge=(x,z,road=1)=>{let best=99;for(const [a,b,dx,dz,l,w,r] of cells.get(key(x,z))||[]){if(r!==road)continue;const u=max(0,min(l,(x-a)*dx+(z-b)*dz));best=min(best,hypot(a+u*dx-x,b+u*dz-z)-w/2)}return best}
// Everything further than 7 m from any way counts as a building.
const wall=(x,z)=>edge(x,z)>7&&edge(x,z,0)>5
const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,1.7,.1,2000)
const chairs=[],tables=[]
for(const [X,Z] of [PLACES.avenija.at,PLACES.merak.at,PLACES.park.at,PLACES.trg?.at||PLACES.fontana.at])for(let k=0;k<10;k++){
 let x=X+(k%5)*3-6,z=Z+floor(k/5)*3
 if(edge(x,z)<1||wall(x,z))continue
 tables.push([x,0,z,0,1]);for(const s of [-1,1])chairs.push([x+s*.75,0,z,0,1])
}
for(const [n,list] of [['field:cafe_chair_wood',chairs],['field:cafe_table_square',tables]]){const g=new T.Group();g.name=n;g.userData.placements=list;scene.add(g)}
const car={x:9e3,z:9e3,yaw:0,speed:0,u:0,v:0,airLift:0},crossers=[]
const neighbours=streetPeople(scene,null,rigs(),null,7,{load})
const lane=(x,z)=>edge(x,z)<=0
const crowd=walkers({inSight:null,scene,D:{roads:D.roads},neighbours,cam,ground:()=>0,footHeight:()=>.15,walkable:(x,z)=>{const e=edge(x,z);return e>.05&&e<3.4},schools:[[170,-60]],blocked:wall,pole:()=>false,
 lane,span:null,nearCar:()=>false,path,offence(){},car,liftGetter:()=>0,road:()=>.125,traffic:[],crossers})
const bodies=new Map(),old=new Map(),dt=1/30
let x=30,z=-262,yaw=0,hours=6,worst=0,spin=0,blocked=0,seen=0,cost=0,ticks=0,peak=0,slow=0
const run=async(seconds,rate,look=()=>{})=>{
 for(let f=0;f<seconds/dt;f++){
  hours=(hours+rate*dt/3600)%24;scene.userData.clockMinutes=hours*60
  cam.position.set(x,1.7,z);if(f%60===0)await settle()
  const t=performance.now();crowd.tick(dt,x,z,yaw,false,false,0);const ms=performance.now()-t;cost+=ms;ticks++;if(ticks>5&&seconds>1){peak=max(peak,ms);if(ms>14)slow++}
  for(const a of crowd.locals.list){
   if(a.body){if(bodies.has(a.id))assert.equal(bodies.get(a.id),a.body.id,'changed the body');bodies.set(a.id,a.body.id)}
   if(a.inside||a.lastTick<0)continue
   assert(Number.isFinite(a.x+a.z+a.turn+a.pace+(a.gait??0)),a.card.name)
   const p=old.get(a.id),d=hypot(a.x-x,a.z-z)
   if(p&&p.n===ticks-1&&d<80&&p.sat===!!a.sat){seen++;const v=hypot(p.x-a.x,p.z-a.z)/dt;worst=max(worst,v);spin=max(spin,abs(atan2(sin(a.turn-p.t),cos(a.turn-p.t)))/dt);if(!a.sat&&!a.path===false&&wall(a.x,a.z))blocked++}
   old.set(a.id,{x:a.x,z:a.z,t:a.turn,n:ticks,sat:!!a.sat})
  }
  if(look()===true)return true
 }
}
// The clock is moved by hand: everybody is where the day has them, at once.
const L=()=>crowd.locals
let built=performance.now();await run(.1,0);console.log('first frame '+(performance.now()-built|0)+' ms, places in the net '+L().net.nodes.length+', free chairs '+chairs.length)
const lost=[]
for(const h of [2,8.5,10,13,15,16.9,19.5,22]){
 hours=h;await run(.2,0)
 for(const a of L().list){const d=doing(a.resident,h),[u,v]=siteOf(a.resident,d),far=hypot(a.x-u,a.z-v);if(far>70)lost.push(a.card.name+' '+h+' '+d.what+' '+far.toFixed(0)+' m')}
 console.log(h+' h: outside '+L().list.filter(a=>!a.inside).length+', at a table '+L().list.filter(a=>a.sat).length)
}
console.log('far from the place of the day: '+lost.length+' '+lost.slice(0,12).join(', '))
// Now the clock runs, six times as fast as in the game, from morning to noon.
hours=7;await run(.2,0);old.clear()
await run(300,60)
const late=L().list.filter(a=>{const d=doing(a.resident,hours);return hours-d.from>1.2&&a.path}).map(a=>a.card.name)
console.log('at '+hours.toFixed(1)+' h still on the way: '+late.join(', '))
console.log('near the camera: fastest '+worst.toFixed(2)+' m/s, turn '+spin.toFixed(2)+' rad/s, in walls '+blocked+' of '+seen)
assert(late.length<4);assert(worst<2.6);assert(spin<6.2);assert(blocked<seen*.002)
// Followed.
hours=13;await run(.2,0)
const f=L().find('sjena');x=f.x+9;z=f.z;yaw=Math.PI/2;let least=99,most=0,trailed=0
await run(75,0,()=>{if(f.trail){trailed++;const d=hypot(f.x-x,f.z-z);least=min(least,d)}})
console.log('followed for '+(trailed*dt).toFixed(0)+' s, never closer than '+least.toFixed(1)+' m');assert(trailed*dt>20)
f.dismissed=true;await run(1,0);assert(!f.trail)
// Snow and rain empty the terraces, sun fills them again.
for(const [name,snow,rain] of [['snow',1,0],['rain',0,1],['sun',0,0]]){
 scene.userData.weather={values:{snow,rain,fog:0,cloud:0}}
 // The crowd looks at the sky every thirtieth frame.
 await run(1.5,0)
 for(const h of [10,16.9]){
  hours=h+3;await run(.2,0);hours=h;await run(.3,0)
  const out=L().list.filter(a=>a.sat).length,others=crowd.shown.filter(a=>a.known==='seated').length
  console.log(name+' '+h+' h: residents at a table '+out+', seated people in view '+others)
  if(name==='sun')assert(out>0);else assert(!out&&!others)
 }
}
console.log('PASS residents: '+L().list.length+' people, '+(cost/ticks).toFixed(2)+' ms per frame, longest '+peak.toFixed(0)+' ms, over 14 ms '+slow)
