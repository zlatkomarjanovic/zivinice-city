import {parkSeats} from './fountain-beds.js'
import {lawn} from './civic-garden.js'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {civicWalk,prepareCivicWalk,pavingHeight} from './civic-walk.js'
import {boulevard} from './boulevard.js'
import {flagTile} from './court-paving.js'
import {courtFrame,courtOrigin} from './sebilj-site.js'
import {mosqueWing,haremCars} from './mosque-wing.js'
import {roundMonte} from './monte-plan.js'
import {fitBays,streetCars,bayHeight} from './civic-bays.js'
import {parkCafe,cafePoint} from './park-cafe.js'

const D=JSON.parse(readFileSync('../Assets/Street/world.json'))
const ground=(x,z)=>{
 const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
 const at=r=>(1-a)*D.grid[r][i]+a*D.grid[r][i+1]
 return (1-b)*at(j)+b*at(j+1)
}
globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>{}})})}
const scene=new T.Scene(),kit={has:()=>true,field:()=>({group:new T.Group()}),instanced:()=>new T.Group()}
const city={T,D,scene,ground,mats:{},kit}
const sheet=JSON.parse(readFileSync('../Assets/Street/walk.json'))
roundMonte(sheet)
fitBays(sheet)
const corner=sheet.curb.filter(([x,z])=>x>20.8&&x<28&&z< -242&&z> -248.2)
assert(corner.length>=10)
for(const [x,z] of corner){
 const a=.94798*(x-20.27)-.31835*(z+238.54)-9.9
 const b=-.31535*(x-20.27)-.94897*(z+238.54)-9.9
 assert(Math.abs(Math.hypot(a,b)-6.4)<.026,'continuous curb radius')
}
const insideSheet=(pts,x,z)=>{
 for(let j=0;j<pts.length;j+=3){
  const p=pts.slice(j,j+3)
  if(p.every(([u])=>u>x)||p.every(([u])=>u<x))continue
  const area=p.map(([a,b],i)=>{
   const [u,v]=p[(i+1)%3]
   return (x-a)*(z-v)-(z-b)*(x-u)
  })
  if(area.every(h=>h>1e-9)||area.every(h=>h< -1e-9))return p
 }
}
assert(!insideSheet(sheet.edge,23,-244)&&!insideSheet(sheet.tile,23,-244))
assert.equal(streetCars.length,11)
for(const [x,z,yaw] of streetCars){
 assert(!insideSheet(sheet.tile,x,z)&&insideSheet(sheet.edge,x,z)?.every(p=>p[2]===.144))
 for(const u of [-.87,.87])for(const v of [-1.48,1.18]){
  const a=x+u*Math.cos(yaw)+v*Math.sin(yaw),b=z+u*Math.sin(yaw)-v*Math.cos(yaw)
  assert.equal(bayHeight(a,b),.144)
 }
}
for(const [x,z] of parkSeats){
 const a=Math.atan2(44-x,-289-z)
 for(let i=-5;i<=5;i++)for(const v of [-.4,0,.65]){
  const u=i*.2
  assert(!lawn(x+u*Math.cos(a)+v*Math.sin(a),z-u*Math.sin(a)+v*Math.cos(a)),'clear bench and leg room')
 }
}
prepareCivicWalk(D)
const walk=civicWalk(city),wing=mosqueWing(city),bar=parkCafe(city)
const promenade=boulevard({...city,kit:null})
scene.updateMatrixWorld(true)
const hit=(x,z,node)=>new T.Raycaster(new T.Vector3(x,50,z),new T.Vector3(0,-1,0)).intersectObject(node,true)[0]?.point.y
for(const [x,z] of [[25.55,-248.73],[64.79,-271.27],[68.08,-292.55],[27.24,-313.78]]){
 const height=pavingHeight(x,z)
 assert(height>.13&&Math.abs(hit(x,z,walk.apron)-ground(x,z)-height)<.015,'paving '+x)
}
for(const [x,z] of [[28.17,-358.36],[52.57,-343.21],[42.62,-307.08],[49.75,-314.88]])
 assert.equal(hit(x,z,walk.apron),undefined,'clear lane '+x)
// The gate and Sebilj now continue the promenade's single slab grid.
const floor=scene.getObjectByName('Bulevar · ploče')
assert.equal(floor.material.name,'court-flag')
for(const name of ['Od fontane do kapije','Fontana / kružna staza']){
 const o=scene.getObjectByName(name)
 assert.equal(o.material,floor.material,'paving material '+name)
 const {position,uv}=o.geometry.attributes
 for(let i=0;i<position.count;i++){
  const [u,v]=courtFrame(position.getX(i),position.getZ(i))
  assert(Math.abs(uv.getX(i)-u/flagTile)<.0001&&Math.abs(uv.getY(i)-v/flagTile)<.0001,'joint alignment '+name)
 }
}
assert(!scene.getObjectByName('Bulevar · opeka dvorišta'))
assert(Math.abs(hit(...courtOrigin,floor)-ground(...courtOrigin)-.284)<.01,'Sebilj paving')
assert(!scene.getObjectByName('Harem · popločanje'),'No second slab on top of the walk')
for(const [x,z] of [[83.39,-315.85],[100.635,-333.135],[71.19,-302.70]]){
 const h=wing.height(x,z)
 assert(h>0&&h===promenade.height(x,z),'shared harem grade '+x)
 assert(Math.abs(hit(x,z,floor)-ground(x,z)-h)<.01,'paved underfoot '+x)
}
assert(Math.hypot(courtOrigin[0]-80.865,courtOrigin[1]+365.492)<.45,'Sebilj centered at pin 77')
assert(!D.circles.some(([x,z])=>Math.hypot(x-96.271,z+371.043)<3.5),'Former fountain clear')
const roofs=scene.getObjectByName('Krovovi harema')
for(const [x,z] of [[73.01,-333.09],[90.37,-288.74]])assert(hit(x,z,roofs)>13,'roof '+x)
for(const [x,z,yaw] of haremCars)for(const u of [-1,0,1])for(const v of [-2.55,0,2.55]){
 const a=x+u*Math.cos(yaw)+v*Math.sin(yaw),b=z+u*Math.sin(yaw)-v*Math.cos(yaw)
 const h=wing.height(a,b)
 assert(h>0&&Math.abs(hit(a,b,scene)-ground(a,b)-h)<.03,'harem car clearance '+a+','+b)
}
const gate=scene.getObjectByName('Kapija harema'),before=gate.position.z
const fence=scene.getObjectByName('Ograda harema')
for(const [v,x,z] of [[0,58.5,-309.44],[Math.hypot(7.85,21.94),66.35,-287.5]]){
 const p=fence.localToWorld(new T.Vector3(0,0,v))
 assert(Math.hypot(p.x-x,p.z-z)<.001)
}
wing.tick(71.18,-302.71)
assert.equal(gate.position.z,before)
scene.userData.gateWalkers=[{x:62.11,z:-299.34}]
wing.tick(50,-310)
assert(Math.abs(gate.position.z-before)>2)
scene.userData.gateWalkers=[]
wing.tick(62.11,-299.34)
assert(Math.abs(gate.position.z-before)>2)
wing.tick(51,-306)
assert.equal(gate.position.z,before)
assert.equal(D.monteSeats.length,4)
assert(bar.height(...cafePoint(0,3))>.12)
assert.equal(bar.height(...cafePoint(0,6)),null)
scene.traverse(o=>{
 if(o.geometry)assert(o.geometry.attributes.position.array.every(Number.isFinite))
 if(o.instanceMatrix)assert(o.instanceMatrix.array.every(Number.isFinite))
})
console.log('Civic paths, service lane, harem, roofs, gate and terrace passed')
import {parkVisit} from './park-visit.js'
import {basinAt} from './civic-garden.js'
for(let i=1;i<49;i++)for(let j=1;j<49;j++){
 const a=i*.25,b=j*.25,base=lawn(...basinAt(a,b))
 for(const u of [-a,a])for(const v of [-b,b])assert.equal(lawn(...basinAt(u,v)),base)
}
for(const [seatIndex,[x,z]] of parkSeats.entries()){
 const angle=Math.atan2(44-x,-289-z)
 for(const side of [-.42,.42]){
  const states=new Set()
  let prev
  for(let i=0;i<7500;i++){
   const q=parkVisit({seatIndex,side},i/60)
   states.add(q.walk>.5?'walk':q.action)
   const u=x+Math.cos(angle)*side+Math.sin(angle)*(.06+q.offset)
   const v=z-Math.sin(angle)*side+Math.cos(angle)*(.06+q.offset)
   assert(!lawn(u,v)&&Math.hypot(u-44,v+289)>5.2)
   if(prev)assert(Math.abs(q.offset-prev.offset)<.024)
   prev=q
  }
  for(const action of ['sit','walk','phone','look'])assert(states.has(action),action)
 }
}
console.log('PASS mirrored garden, 60000 bench route samples')
