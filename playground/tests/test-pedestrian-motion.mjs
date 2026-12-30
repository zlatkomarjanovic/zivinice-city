import assert from 'node:assert/strict'
import {createMotion} from '../src/player/motion.mjs'
import {blocksStep,shoulderContact} from '../src/people/pedestrian-motion.js'
const {hypot}=Math
const key=(x,z)=>x*65536+z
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
