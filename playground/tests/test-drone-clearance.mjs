import assert from 'node:assert/strict'
import {droneClearance} from '../src/flight/drone-clearance.js'
import {createFPV} from '../src/flight/fpv.mjs'

const roof=[[40,60],[52,60],[52,75],[40,75]]
const open=[[70,70],[74,70],[74,74],[70,74]]
const retired=[[80,70],[84,70],[84,74],[80,74]]
const pylon=[[250,40,0,1]],wires=[[250,40,250,140,1]]
const tree=[127,125,14]
const ground=(x,z)=>x*.01+z*.003
const opts={D:{blocks:[[roof,1],[open,2],[retired,3]],openSites:[2],retired:new Set([3]),trees:[tree]},
 houseHeight:()=>12,ground,lamps:{poles:[{x:108,z:91,modern:true}]},network:{towers:pylon,wires}}
const solids=new Map([[1,[roof]],[10001,[roof,open]],[20001,[retired]]])
const groveCells=new Map([[2049,[tree]]])
for(const bundle of [opts,{...opts,solids,groveCells}]){
 const clear=await droneClearance(bundle),floor=clear.floor
 assert.equal(floor(0,0),2.5)
 assert.equal(floor(45,70),17)
 assert.equal(floor(39.2,68),17)
 assert.equal(floor(71,71),2.5)
 assert.equal(floor(82,72),2.5)
 const protectedFlight=await droneClearance({...bundle,shells:[[open,19]],houses:{addresses:{a:{sites:[
  {x:95,z:70,y:ground(95,70),c:0,s:1,w:8,d:16,model:{top:10}}
 ]}}}})
 assert.equal(protectedFlight.floor(71,71),19)
 assert.equal(protectedFlight.floor(75.7,71),19)
 assert.equal(protectedFlight.floor(95,79),15)
 assert.equal(protectedFlight.floor(95,81),2.5)
 assert.equal(protectedFlight.floor(102,70),2.5)
 assert.equal(floor(108,91),10)
 assert.equal(floor(250,40),33)
 assert.equal(floor(250,97),33)
 assert.equal(floor(129,127),15.6)
 assert.ok(floor(-411.37,-452.67)>=40)
 assert.ok(floor(-366.17,-322.22)>=64)
 assert.ok(floor(115.63+.4182*15.55,-305.72-.90845*15.55)>=53)
 const s={x:61,z:70,alt:5}
 assert.equal(clear(s,37,70,.25),true)
 assert.ok(s.alt>16)
 assert.equal(clear(s,61,70,.016),false)
 s.x=47;s.alt=2.5
 assert.equal(clear(s,47,70,.03),true)
 assert.equal(s.alt,17)
 s.alt=204
 assert.equal(clear(s,40,72,.01),false)
 assert.equal(s.alt,204)
 for(const dt of [1/30,1/60,1/144]){
  const fpv=createFPV(),drone={x:0,z:66,air:true,yaw:Math.PI/2,pitch:0,alt:3}
  let early=false,over=false,peak=0
  for(let i=0;i<Math.ceil(2.4/dt);i++){
   const {x,z,alt}=drone
   fpv.step(dt,drone,{forward:1,run:true},ground)
   clear(drone,x,z,dt)
   if(drone.x<37&&drone.alt>6)early=true
   if(drone.x>40&&drone.x<52)over=true
   peak=Math.max(peak,(drone.alt-alt)/dt)
   assert.ok(drone.alt>=floor(drone.x,drone.z))
  }
  assert.ok(early&&over)
  assert.ok(peak<100,'unbounded rise '+peak)
 }
}
console.log('Drone roof, tree, lamp, pylon, wire, landmark, boost and hover checks passed with shared and fallback grids.')
