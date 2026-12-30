import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {parking} from './parking.js'
import {parkedLOD} from './parked-lod.js'
import {motorPool} from './meet.js'
import {connections} from './mobility.js'

const D=JSON.parse(readFileSync('../Assets/Street/world.json','utf8'))
const network=JSON.parse(readFileSync('../Assets/Street/network.json','utf8'))
const lanes=connections(D,network)
const city={T,scene:new T.Scene(),ground:(x,z)=>6+.008*x-.002*z,D,tex:{}}
let trees=[]
const kit={has:name=>name==='tree_linden_b',field(name,rows){
 trees=rows
 return {group:new T.Group()}
}}
const p=parking({...city,kit}),garage=motorPool(city,lanes,network,p)
const lot=p.municipal
const index=lanes.findIndex(lot.service)
assert(index>=0)
assert.equal(garage.lanes.length,lanes.length)
assert.equal(garage.lanes[index][0],'parking')
assert.equal(lanes[index][0],'road')
assert.equal(garage.lanes.filter((row,j)=>lanes[j]!==row).length,1)
assert(p.paved(28.17,-358.36))
assert(!p.paved(27,-314))
// Previous barriers crossed public approaches. They must not collide there any more.
for(const [x,z] of [[52.567,-343.212],[-8.249,-368.623]])assert(!p.gateBlocked(x,z))
// Independently sampled at the two new lanes. Test the parking wrapper as well as its model.
for(const [x,z] of [[1.006,-371.362],[52.121,-349.733]]){
 assert(lot.paved(x,z),'barrier on unpaved ground')
 assert(p.gateBlocked(x,z))
 garage.tick(.1,x,z,1.65,0,false)
 assert(p.gateBlocked(x,z))
 for(let i=0;i<60;i++)garage.tick(1/60,x,z,1.65,0,true)
 assert(!p.gateBlocked(x,z))
 garage.tick(.5,x+80,z,1.65,0,true)
 assert(!p.gateBlocked(x,z))
 for(let i=0;i<180;i++)garage.tick(1/60,x+80,z,1.65,0,true)
 assert(p.gateBlocked(x,z))
}
const lotMesh=city.scene.getObjectByName('Monte / parking')
let count=0
lotMesh.traverse(o=>{
 if(!o.isMesh)return
 count++
 for(const a of Object.values(o.geometry.attributes))assert(a.array.every(Number.isFinite))
})
assert.equal(count,7)
assert.equal(lot.cars.length,56)
assert.equal(trees.length,12)
for(const [i,[x,,z]] of trees.entries())for(const [a,,b] of trees.slice(i+1))
 assert(Math.hypot(x-a,z-b)>4.4,"Keep the crowns separated at parking approaches")
assert.equal(lot.cars.filter(([x,z])=>x>42&&x<47&&z> -342&&z< -339).length,2)
for(const [x,,z] of trees){
 assert(p.level(x,z)>lot.level+.10)
 assert(D.circles.some(([u,v])=>x===u&&z===v))
}
assert.equal(new Set(lot.cars.map(row=>row[3])).size,13)
for(const [i,[x,z,a]] of lot.cars.entries()){
 assert.equal(p.level(x,z),lot.level)
 assert(!p.gateBlocked(x,z))
 for(const [u,v] of lot.cars.slice(i+1)){
  const side=Math.abs((u-x)*Math.cos(a)+(v-z)*Math.sin(a))
  const fore=Math.abs((u-x)*Math.sin(a)-(v-z)*Math.cos(a))
  assert(side>2.26||fore>5.1)
 }
 for(const [u,v] of [...D.trees,...trees.map(([a,,b])=>[a,b])]){
  const side=Math.abs((u-x)*Math.cos(a)+(v-z)*Math.sin(a))
  const fore=Math.abs((u-x)*Math.sin(a)-(v-z)*Math.cos(a))
  assert(side>1.36||fore>2.8)
 }
}
// Comment #78 was recorded from this FPV position. Every vehicle in the
// lot should be in the same detailed instanced tier across the frame.
const cam=new T.PerspectiveCamera(),viewScene=new T.Scene()
cam.position.set(37.197,68.196,-356.868)
const owners=lot.cars.map(([x,z,yaw,id])=>{
 const node=garage.cars[id].clone()
 node.userData.civicLot=true
 node.position.set(x,city.ground(x,z)+p.level(x,z),z)
 node.rotation.y=-yaw
 return {node}
})
const update=parkedLOD(viewScene,owners,garage.cars,garage.farCars,cam,{vehicle:()=>true})
update()
assert.equal(viewScene.children.filter(m=>m.name==='Parked municipal').reduce((n,m)=>n+m.count,0),owners.length)
cam.position.copy(owners[0].node.position)
update()
assert(owners[0].node.visible)
console.log('PASS municipal parking, both barrier cycles, service lane, '+lot.cars.length+' parked vehicles, clearances and geometry')