// Exercise the live third-person player and its skinned GLB, including the
// actual overlay order in player.tick. A controller-only test will pass even
// if the visible character simply runs through the obstacle.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {createMotion} from './motion.mjs'
import {createParkour} from './parkour-walk.js'
import {yard} from './parkour-scene.mjs'
import {player} from './player.js'

const bytes=readFileSync('../Assets/Street/player.glb'),loader=new GLTFLoader()
loader.register(()=>({name:'EXT_texture_webp',loadTexture(){return Promise.resolve(new T.Texture())}}))
const {scene:model,animations}=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
const actor=await player(new T.Scene(),{model,animations})
const camera=new T.PerspectiveCamera(54,16/9,.1,1000)
const at=name=>model.getObjectByName(name).getWorldPosition(new T.Vector3())

const Y=yard()
function play(hz,x,z,input,duration){
 const motion=createMotion(),events=[],dt=1/hz
 const route=createParkour({motion,...Y,event:e=>events.push(e.kind)})
 const s={x,z,yaw:Math.PI,pitch:0,alt:1.78,air:false}
 const sole=(u,v)=>route.top(u,v,motion.feet+.5)
 const frames=[]
 actor.hide()
 for(let i=0;i<duration*hz;i++){
  route.step(dt,s,{singleJump:true,...input(i*dt,s)},Y.blocked,Y.base)
  const p=route.now
  actor.tick(dt,camera,{...s,y:motion.stand,vx:motion.vx,vz:motion.vz,jump:motion.jump,
   launch:motion.launch,dip:motion.dip,landed:motion.landed,parkour:p,view:motion.high?motion.view:null},
   Y.blocked,Y.base,sole)
  const hip=at('Hips'),hand=at('LeftHand'),other=at('RightHand'),foot=at('LeftFoot'),second=at('RightFoot')
  for(const point of [hip,hand,other,foot,second,camera.position]){
   assert(Number.isFinite(point.x+point.y+point.z),'invalid pose during '+p.kind)
  }
  frames.push({kind:p.kind,t:p.t,contact:p.contact,edge:p.edge,z:s.z,y:motion.feet,v:motion.vz,
   grounded:motion.grounded,hip,hand,other,foot,second})
 }
 return {events,frames}
}

for(const hz of [24,60,144]){
 for(const run of [false,true]){
  let takeoff=null
  const {frames,events}=play(hz,15,run?4.4:7,(t,s)=>{
   if(takeoff===null&&(run?s.z>=6.4:t>=.25))takeoff=t
   return {forward:run||t>=.25?1:0,run,jump:takeoff!==null&&t<takeoff+.14}
  },1.4)
  assert.equal(events.filter(e=>e==='vault').length,1)
  assert(!events.includes('jump'),'vault must consume the Space press')
  const crossing=frames.filter(p=>p.kind==='vault')
  assert(crossing.length>5&&crossing.every(p=>p.contact>0&&p.contact<1))
  const hit=crossing.reduce((a,b)=>Math.abs(a.t-a.contact)<Math.abs(b.t-b.contact)?a:b)
  assert(Math.abs(hit.hand.y-hit.edge.y)<.1&&hit.hand.z>7.95&&hit.hand.z<8.32,
   'supporting wrist missed the top of the wall at '+hz)
  assert(Math.min(hit.foot.y,hit.second.y)>hit.edge.y+.1,'feet did not tuck clear of the wall')
  for(let i=1;i<frames.length;i++)if(frames[i].kind==='land'){
   for(const shoe of ['foot','second'])assert(frames[i][shoe].distanceTo(frames[i-1][shoe])*hz<18,
    'foot snapped on landing at '+hz)
  }
  const exit=frames.find(p=>p.kind==='land')
  assert(exit&&exit.grounded&&exit.z>8.58&&Math.abs(exit.y)<.02,'unsafe landing at '+hz)
  assert(run?exit.v>4:exit.v<3,'lost approach speed or forced a sprint on landing')
  assert(frames.at(-1).z>exit.z+.45,'player stuck after exit')
 }
 // Pull up from a window sill, transfer hands to the next edge, then mantle the eave.
 const climb=play(hz,25,18.5,t=>({forward:1,jump:t>=.25&&t<.39}),4.5)
 assert(['catch','grip','mantle'].every(k=>climb.events.includes(k)),'missing roof traversal')
 const grip=climb.frames.find(p=>p.kind==='hang')
 assert(grip&&Math.abs(grip.hand.y-grip.edge.y)<.16&&Math.abs(grip.other.y-grip.edge.y)<.16,
  'both hands should hold the ledge at '+hz)
 for(let i=1;i<climb.frames.length;i++)if(climb.frames[i].kind==='mantle'){
  for(const wrist of ['hand','other'])assert(climb.frames[i][wrist].distanceTo(climb.frames[i-1][wrist])*hz<18,
   'wrist snapped to next ledge at '+hz)
 }
 const roof=climb.frames.at(-1)
 assert(roof.grounded&&roof.y>8&&roof.hip.y>8.7,'character did not reach the roof')
 const jump=play(hz,0,0,t=>({jump:t>.13&&t<.21||t>.34&&t<.42}),1.3)
 assert.equal(jump.events.filter(e=>e==='jump').length,1,'singleJump must prevent mid-air relaunch')
 assert(jump.frames.at(-1).grounded)

 // At full speed the trailing heel must not jump to a neutral standing
 // position. Keep the lead shoe planted until the body passes over it.
 for(const obstacle of [true,false]){
  let takeoff=null
  const {frames}=play(hz,obstacle?15:0,obstacle?-7:0,(t,s)=>{
   if(takeoff===null&&(obstacle?s.z>=6.4:t>2.45))takeoff=t
   return {forward:1,run:true,jump:takeoff!==null&&t<takeoff+.14}
  },3.8)
  const i=frames.findIndex(p=>p.kind==='land')
  assert(i>0&&frames[i-1].kind===(obstacle?'vault':'air'),'expected a running touchdown')
  const hit=frames[i]
  assert(hit.foot.y<.16&&hit.second.y>.33,'lost running split on contact at '+hz)
  const loaded=frames[i+Math.max(1,Math.round(hz*.04))]
  assert(Math.abs(loaded.foot.z-hit.foot.z)<.035,'shoe slides during weight transfer at '+hz)
  for(let j=i;j<=i+Math.ceil(.23*hz);j++){
   const p=frames[j],prev=frames[j-1]
   for(const limb of ['foot','second','hand','other'])assert(p[limb].distanceTo(prev[limb])*hz<19,
    limb+' snaps returning to sprint at '+hz)
  }
 }
}

// An impact can turn a shoulder, but never teleport a planted foot.
function brace(side){
 actor.hide()
 for(let i=0;i<15;i++)actor.tick(1/60,camera,{x:0,y:0,z:0,yaw:0,pitch:0,jump:0,
  bump:{strength:side?1:0,side}},Y.blocked,Y.base,Y.base)
 return {foot:at('LeftFoot'),second:at('RightFoot'),chest:at('Spine2'),hand:at('LeftHand')}
}
const neutral=brace(0),right=brace(1),left=brace(-1)
for(const hit of [right,left]){
 assert(hit.hand.distanceTo(neutral.hand)>.04)
 // The idle clip continues across hide/show, so allow half a millimetre.
 assert(hit.foot.distanceTo(neutral.foot)<.0005&&hit.second.distanceTo(neutral.second)<.0005)
}
assert(right.chest.x>left.chest.x+.015,'reaction follows contact direction')
console.log('PASS planted impact recoil, sprint takeoff and touchdown continuity at 24/60/144 Hz')

// A low wall with no room to land behind it must not start a vault.
Y.ground.update(15,6.4)
const obstacle={x:15,z:6.4,y:0,dx:0,dz:1,speed:5.4}
for(const closed of [false,true]){
 const route=createParkour({...Y,motion:createMotion(),indoors:(x,z)=>closed&&z>8.38})
 assert.equal(route.decide(obstacle)?.kind==='vault',!closed,'landing clearance')
}
console.log('PASS player.glb hand support, knee tuck, exit speed, single jump and landing clearance at 24/60/144 Hz')
