import assert from 'node:assert/strict'
import {createMotion} from '../src/player/motion.mjs'
import {followRig} from '../src/player/player.js'

const free=()=>false,flat=()=>0
function simulation(hz,block=free){
 const m=createMotion(),s={x:0,z:0,yaw:0,pitch:0,air:false,alt:1.78}
 function frames(n,input={}){
  let peak=0
  for(let j=0;j<n;j++){
   m.step(1/hz,s,{singleJump:true,...input},block,flat)
   peak=Math.max(peak,m.jump)
  }
  return peak
 }
 return {s,m,frames}
}
const sprint={forward:1,run:true}
for(const hz of [20,24,30,60,90,120,144,240]){
 const {s,m,frames}=simulation(hz)
 const dash=simulation(hz)
 dash.frames(Math.floor(hz*.3),sprint)
 assert(dash.m.launch>.98&&-dash.m.vz>3.8)
 dash.frames(hz*2,sprint)
 assert(dash.m.launch===0&&Math.abs(dash.m.vz+7.236)<.001,'full speed after run-up')
 dash.frames(Math.ceil(hz*.4),{...sprint,side:.52})
 assert(Math.hypot(dash.m.vx,dash.m.vz)>7.1,'maintain pace while steering')
 dash.frames(1)
 dash.frames(1,sprint)
 assert.equal(dash.m.launch,0,'no second launch while already at speed')
 dash.frames(hz)
 assert(Math.hypot(dash.m.vx,dash.m.vz)===0,'stop after a sprint')
 dash.frames(1,sprint)
 assert.equal(dash.m.launch,1)
 dash.m.reset()
 assert.equal(dash.m.launch,0)
 frames(hz,sprint)
 assert(Math.abs(s.z+4.42)<.01)
 frames(hz,{side:1,run:true})
 assert(s.x>4.6&&s.z> -5.4&&s.z< -5.2)
 const z=s.z
 frames(hz,{side:-1,run:true})
 assert(Math.abs(s.z-z)<.01&&s.x>1.98&&s.x<2.12,'plant before reversing')
 const x=s.x
 frames(hz)
 assert(Math.abs(s.x-x+.77)<.015&&Math.hypot(m.vx,m.vz)<.001)
 const jump={jump:true}
 const full=frames(2*hz,jump)
 assert(full>.97&&full<1.01&&m.grounded&&m.leaps===1)
 frames(2)
 frames(1,jump)
 const tap=frames(hz)
 assert(tap>.7&&tap<.8&&m.grounded&&m.leaps===2)
 frames(Math.round(hz*.25),jump)
 frames(2)
 frames(hz,jump)
 assert.equal(m.leaps,3,'no midair boost')
 frames(1)
 frames(Math.round(hz*.66),jump)
 frames(1)
 frames(hz,jump)
 assert.equal(m.leaps,5,'buffered landing')
 m.reset()
 assert(m.grounded&&m.jump===0&&!m.high&&m.vx===0)
 const rig=followRig(),camera={x:0,z:0,y:0,yaw:0,pitch:0,speed:5.4,vx:5.4}
 let pose
 for(let i=0;i<hz;i++)pose=rig.update(1/hz,camera,free,flat)
 assert(pose.x>.54&&pose.x<.56&&pose.fov===58)
 rig.reset()
 pose=rig.update(1/hz,{...camera,calm:true},free,flat)
 assert.equal(pose.x,.37)
 assert.equal(pose.fov,54)

 // The same key sequence should trace the same curve on low and high refresh screens.
 const arc=simulation(hz)
 arc.frames(hz,{...sprint,turn:1})
 assert(Math.abs(arc.s.yaw-2.2*(1-(1-Math.exp(-12))/12))<1e-9)
 assert(Math.hypot(arc.s.x-3.19,arc.s.z+2.13)<.02)
 let closed=true
 const wall=simulation(hz,(x,z)=>closed&&z< -1)
 wall.frames(2*hz,{...sprint,side:1})
 const contact=wall.s.x
 assert(contact>6&&wall.s.z>=-1)
 wall.frames(hz,sprint)
 assert(wall.s.x-contact<.5&&Math.hypot(wall.m.vx,wall.m.vz)===0,'must not slide forever when facing a wall')
 closed=false
 wall.frames(hz,sprint)
 assert(wall.s.z< -5,'resume when contact disappears')
 wall.frames(1,{...sprint,jump:true})
 wall.m.stop()
 const stopZ=wall.s.z
 wall.frames(hz)
 assert(wall.s.z===stopZ&&wall.m.leaps===0,'conversation clears velocity and pending jump')
 wall.m.put(3.2)
 wall.m.stop()
 assert(wall.m.feet===3.2&&wall.m.perched,'interaction preserves elevated floor')
}
console.log('PASS sprint, turn, reversal, stop, jump, camera, wall contact and interactions at 20 to 240 Hz')
