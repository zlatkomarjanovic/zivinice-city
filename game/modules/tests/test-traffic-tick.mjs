// Standalone simulation, no town data or CDN required.
import assert from 'node:assert/strict'
import * as T from 'three'
import {drivers} from './traffic-sim.js'
import {strip} from './traffic-graph.js'
import {trafficFlow} from './traffic.js'

const road={...strip([[0,0],[0,-300]]),kind:'lane',w:5,out:[],beside:new Set()}
const plan={lanes:[road],rings:[],moves:[],junctions:[]}
const sim=drivers(plan,{seen:()=>false})
const env={x:0,z:-100,flow:0,obstacles:[]}
sim.step(1/30,env)
// Stale drivers removed during the move pass must not skip successors.
for(const at of [24,36]){
 const stuck=sim.make(road,at,0)
 stuck.rest=100;stuck.still=25
}
const active=sim.make(road,128,4)
sim.step(1/30,env)
assert.equal(sim.stats.freed,2)
assert.equal(sim.cars.length,1)
assert(active.u>128&&active.u<128.15)

let lifts=0,lights=0,sizes=0
const drawn=[],moving={pose:new T.Object3D(),begin(){drawn.length=0},end(){},add(o,d,paint,brake,night){drawn.push([o.position.z,night])}}
const fleet=trafficFlow({plan,street:{moving},cars:[{name:'golf4',geometry:new T.BoxGeometry(1.9,1.5,4.4)}],
 align(o,x,z){o.position.set(x,0,z)},night(){lights++;return .25},liftGetter(){lifts++;return 0},
 size(){sizes++;return {width:1,length:2.3}},flow:()=>0,blocked:()=>false,obstacles:[],traffic:[]})
fleet.tick(1/30,0,-100,0,false,true)
for(const at of [65,110,135])fleet.sim.make(road,at,4)
for(const [drive,air] of [[false,true],[true,false],[false,false]]){
 lifts=lights=sizes=0
 fleet.tick(1/60,0,-100,0,drive,air)
 assert.equal(lifts,1);assert.equal(lights,1);assert.equal(sizes,drive?1:0)
 assert.equal(drawn.length,3)
 assert.deepEqual(drawn,fleet.view.map(c=>[c.z,.25]))
}
console.log('PASS traffic tick, consecutive removals and shared frame state')
