import assert from 'node:assert/strict'
import {createMotion} from './motion.mjs'
import {streetActs} from './street-acts.js'
import {blendStep,blocksStep,pathRate,tickPath,turnAlong,shoulderContact} from './pedestrian-motion.js'
const {abs,hypot,PI}=Math
const key=(x,z)=>x*65536+z
for(const rate of [20,30,60,90,144,240]){
 const dt=1/rate
 // Walk and sprint into a person, retreat, then pass them on a different floor.
 for(const run of [false,true]){
  const motion=createMotion(),s={x:.03,z:2,yaw:0,pitch:0,alt:1.78},p={x:.03,z:-.01,y:0}
  const grid=new Map([[key(0,-1),[p]]])
  const stop=(x,z,y)=>blocksStep(grid,key,s.x,s.z,x,z,y)
  const move=forward=>motion.step(dt,s,{forward,run},stop,()=>0)
  for(let i=0;i<rate*2;i++)move(1)
  assert(s.z>.5&&s.z<.68)
  assert.equal(motion.vz,0)
  for(let i=0;i<rate;i++)move(-1)
  assert(s.z>1.7)
  p.y=3
  for(let i=0;i<rate*5;i++)move(1)
  assert(s.z<0)
  p.y=0;s.z=.15
  assert(!stop(.03,.19,0)&&stop(.03,.12,0))
 }
 const a={speed:1.32,pace:0,turn:0,delay:0,gait:0}
 for(let i=0;i<2*rate;i++){
  const old=a.turn
  pathRate(a,1,PI,dt,true)
  turnAlong(a,PI,dt,true)
  assert(abs(a.turn-old)<=3.85*dt+1e-6)
  if(a.turn<1.32)assert.equal(a.pace,0,'slipping backwards')
 }
 assert(abs(a.turn-PI)<.01&&a.pace>.98)
 const acts=streetActs({wall:()=>false,lane:()=>false,floor:()=>0})
 const act=acts.spawn({x:0,z:0}),npc=act.a
 act.goal={x:0,z:-9,v:3.8,stop:.45}
 let peak=0
 for(let i=0;i<rate*5;i++){
  const z=npc.z
  acts.tick(dt,[npc])
  const v=(z-npc.z)/dt
  assert(v>=-1e-7&&v<=3.81)
  peak=Math.max(peak,v)
  if(v>3)assert(npc.gait>.84)
 }
 assert(peak>3.7&&npc.gait<.01&&abs(npc.z+8.55)<.01)
}
let t=0
const a={delay:0,pace:0,gait:1,speed:1.5}
for(let i=0;i<90;i++){
 const dt=[.06,.008,.019,.001,0][i%5]
 t+=dt
 tickPath(a,dt)
 blendStep(a,dt,0,dt,true)
 assert(abs(t-a.delay)<1e-9)
}
assert(a.gait<.001)
console.log('PASS foot contacts, level separation, pivots, sprint and braking at 20 to 240 Hz, paused and irregular steps')
for(const rate of [20,30,60,90,144,240]){
 const dt=1/rate
 const resolve=(side,ground=0,run=true)=>{
  const motion=createMotion(),s={x:0,z:4,yaw:0,pitch:0,alt:1.78},p={x:side,z:0,y:ground}
  const grid=new Map([[key(Math.floor(side/2.4),0),[p]]])
  const stop=(x,z,y)=>blocksStep(grid,key,s.x,s.z,x,z,y)
  const shoulder=shoulderContact(grid,key)
  let peak=0,min=100,hit=null
  for(let i=0;i<rate*(run?2.1:5);i++){
   const input={forward:1,run}
   hit=shoulder.step(dt,s,input,motion,0,i*dt)
   motion.step(dt,s,input,stop,()=>0)
   peak=Math.max(peak,hit?.strength||0)
   min=Math.min(min,hypot(s.x-side,s.z))
  }
  return {x:s.x,z:s.z,peak,min,contact:p.braced,hit}
 }
 const head=resolve(0),left=resolve(.23),right=resolve(-.23),brush=resolve(.47),walk=resolve(0,0,false),bridge=resolve(0,3)
 assert(head.peak>.75&&head.contact>.75&&head.peak>brush.peak&&brush.peak>walk.peak,'speed and angle affect recoil')
 assert(left.x<-.25&&right.x>.25&&head.x>.5,'choose the open shoulder')
 assert.equal(bridge.peak,0)
 assert.equal(bridge.x,0)
 for(const p of [head,left,right,brush,walk]){
  assert(p.min>=.525&&p.z< -2,'clear without clipping or getting stuck at '+rate)
  assert.equal(p.hit,null,'release the brace after contact')
 }
}
console.log('PASS body contact, glancing slide, recoil and recovery on both sides at 20 to 240 Hz')
