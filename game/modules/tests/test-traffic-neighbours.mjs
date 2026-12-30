import assert from 'node:assert/strict'
import * as T from 'three'
import {neighbours} from './traffic-neighbours.js'
import {trafficFlow} from './traffic.js'
import {strip} from './traffic-graph.js'
import {town,places} from './traffic.mjs'
import {random} from './traffic-sim.js'

const rng=random(62),idx=neighbours()
for(const n of [32,1,71,128,19,200,5]){
 const cars=Array.from({length:n},(_,i)=>({i,x:rng()*480-240,z:rng()*480-240,length:1.9+rng()*4,on:0,path:[i%13,(i+5)%13,i%13]}))
 idx.build(cars)
 for(const c of cars){
  const extra=2+50*rng()
  const inRange=o=>Math.hypot(c.x-o.x,c.z-o.z)<=c.length+o.length+extra
  assert.deepEqual(idx.near(c,extra).filter(inRange),cars.filter(inRange))
  assert.deepEqual(idx.along(c,1),cars.filter(o=>c.path.includes(o.path[0],1)))
 }
 for(const c of cars){
  const old=idx.cell(c);c.x-=64;idx.moved(c,old)
  assert(idx.near(c,2).includes(c))
  c.gone=true;idx.moved(c,idx.cell(c));assert(!idx.near(c,2).includes(c))
 }
}
const {graph}=town(),[x,z]=places.bingo
const poses=[],traffic=[],moving={pose:new T.Object3D(),begin(){poses.length=0},end(){},add(o){poses.push([o.position.x,o.position.z])}}
const fleet=trafficFlow({plan:graph,street:{moving},scene:new T.Scene(),
 cars:[{name:'golf4',geometry:new T.BoxGeometry(1.9,1.5,4.4)}],align(o,x,z,yaw){o.position.set(x,.15,z);o.rotation.y=-yaw},
 night:()=>.4,blocked:()=>false,obstacles:[],liftGetter:()=>0,traffic})
let interpolated=0
for(const dt of [1/60,1/144,.026,.072,1/120]){
 const driving=dt===.072
 for(let i=0;i<60;i++){
  fleet.tick(dt,x,z,0,driving,false)
  assert.equal(poses.length,fleet.view.length)
  for(let k=0;k<poses.length;k++){
   const c=fleet.view[k]
   assert(Math.hypot(c.x-poses[k][0],c.z-poses[k][1])<1e-7)
   if(c.between&&Math.abs(c.x-c.simX)>.001)interpolated++
   if(driving)assert(!c.between)
  }
  for(const c of traffic)assert(fleet.view.includes(c))
 }
}
assert(interpolated>0)
fleet.reset();assert.equal(fleet.view.length,0)
// Feed the same incursion through the scene adapter. The callback that
// protects the footway must survive the trip from trafficFlow to drivers.
for(const occupied of [false,true]){
 const s={...strip([[0,0],[0,-300]]),kind:'lane',w:5,out:[],beside:new Set()}
 let checks=0
 const road=trafficFlow({plan:{lanes:[s],rings:[],moves:[],junctions:[]},street:{moving},scene:new T.Scene(),
  cars:[{name:'golf4',geometry:new T.BoxGeometry(1.9,1.5,4.4)}],align(){},night:()=>0,flow:()=>0,
  blocked:()=>false,shoulderBlocked(x){checks++;return occupied&&x>=1.25},obstacles:[],liftGetter:()=>0,traffic:[]})
 road.tick(1/30,-1.4,-100,Math.PI,true,false)
 const c=road.sim.make(s,50,10)
 let displacement=0
 for(let i=1;i<=80;i++){
  road.tick(1/30,-1.4,-100+i*.6,Math.PI,true,false)
  displacement=Math.max(displacement,c.x)
 }
 assert.ok(checks>0,'the scene clearance callback is used')
 if(occupied)assert.ok(displacement<=1.25-c.width,'stay off the footway')
 else assert.ok(displacement>.56,'use an unoccupied shoulder')
 road.reset()
}
console.log('PASS grid order and moves, crossings, fixed-step poses shared by rendered cars and collisions, shoulder clearance')
