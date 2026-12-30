import {stays} from './engine/live-rules.js'
import * as T from 'three'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {shopFloor,boulevardFinish} from './boulevard-finish.js'
import {at,inRow,floorAt,waiters,inSouth} from './boulevard-terraces.js'
import {courtFrame} from './sebilj-site.js'
import {roomKinds,word} from './room-kinds.js'
import {courtAt as formerHostPoint} from './sebilj-site.js'
import {municipalParking,gates} from './monte-parking.js'
import {YARDS} from './traffic-visits.js'
const D=JSON.parse(readFileSync('../Assets/Street/world.json','utf8'))
const ground=(x,z)=>{
 const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,at=r=>(1-a)*D.grid[r][i]+a*D.grid[r][i+1]
 return (1-b)*at(j)+b*at(j+1)
}
globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:(o,k)=>o[k]??(()=>{})})})}
const scene=new T.Scene(),city={scene,T,D,ground}
D.circles??=[]
const {groups,tick}=boulevardFinish(city)
assert.equal(groups.length,6)
const phones=groups.find(g=>g.root.name.includes('Mobiteli')).root
const bearing=Math.atan2(60.66,39.8),axis=new T.Vector3(-Math.cos(bearing),0,-Math.sin(bearing))
const probe=new T.Vector3()
let checked=0
phones.updateMatrixWorld(true)
for(const m of phones.children){
 const p=m.geometry.attributes.position
 for(let i=0;i<p.count;i++){
  probe.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld)
  const u=probe.sub(new T.Vector3(183.49,0,106.1)).dot(axis)
  assert(u>12.71&&u<13.406||u>17.101&&u<17.88||u>28.882&&u<31.882,'display crosses a shop door '+u)
  checked++
 }
}
assert(checked>100)
const display=groups.find(g=>g.root.name.includes('Elvisa')).root
const warm=display.children.find(m=>m.material.name==='lit_warm')
assert(warm)
scene.userData.lightState=new Float32Array(18)
warm.onBeforeRender();assert.equal(warm.material.emissiveIntensity,0)
scene.userData.lightState[17]=1
warm.onBeforeRender();assert(warm.material.emissiveIntensity>.5)
const testPoint=new T.Vector3()
for(const m of display.children){
 const p=m.geometry.attributes.position
 for(let i=0;i<p.count;i++){
  const {x,z}=testPoint.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld)
  const v=(z+1082.1)*Math.cos(-.214)-(x+552.7)*Math.sin(-.214)
  assert(v< -9||v> -7.47,'display covers Elvisa door')
 }
}
let triangles=0
for(const {root} of groups){
 // Static finishes must attach to the scene and be eligible for the tile cook.
 assert.equal(root.parent,scene)
 assert(root.children.length>0)
 assert.equal(stays(root),'')
 root.traverse(o=>{if(!o.geometry)return
  triangles+=o.geometry.index.count/3
  for(const v of Object.values(o.geometry.attributes))assert(v.array.every(Number.isFinite),o.name)
 })
}
assert(triangles>1500&&triangles<25000)
tick(0,0,0);assert(groups.every(g=>!g.root.visible))
tick(...at(4,11));assert(groups.find(g=>g.root.name.includes('New Snack')).root.visible)
assert.equal(floorAt(...at(120,-1.5)),null)
assert(waiters.every(p=>!inSouth(...courtFrame(...p))))
const anchor=formerHostPoint(34.5,4.98)
assert(!inRow(...courtFrame(...anchor),.9))
for(const s of [117.3,121.6,126.8,131,145]){
 const heights=[7.1,7.32,7.62,8].map(v=>shopFloor(s,v,ground))
 assert(Math.abs(heights[1]-heights[0]-.074)<.0001)
 assert(Math.abs(heights[2]-heights[1]-.074)<.0001)
 assert.equal(heights[2],heights[3])
}
const rooms=roomKinds({blocks:D.blocks})
for(const [id,x,z] of [[238965718,108.66,-438.23],[238961851,131.11,4.57]]){
 const poly=rooms.byId.get(id);assert(poly)
 assert.equal(rooms.of(poly,{x,z}).kind,'restaurant')
 assert.notEqual(rooms.of(poly,{x:x+7,z,shop:true}).kind,'restaurant')
}
assert.equal(word('Baščaršija'),'restaurant')
const lot=municipalParking(city)
assert.deepEqual(YARDS.find(y=>y.name==='square').gate,gates[0].slice(0,2))
for(const [x,z,dx,dz,w] of gates){
 assert(lot.gateBlocked(x,z))
 assert(!lot.gateBlocked(x+(w+1)*dx,z+(w+1)*dz))
 assert(!lot.cars.some(([a,b])=>Math.hypot(a-x,b-z)<3))
 for(let i=0;i<90;i++)lot.tick(.016,x,z,true)
 assert(!lot.gateBlocked(x,z))
 for(let i=0;i<220;i++)lot.tick(.016,100,100,false)
 assert(lot.gateBlocked(x,z))
}
console.log('PASS walkable thresholds, 2 entry lanes, 2 mixed use restaurant fronts, open crossing, actor clearance and detail culling.',triangles,'triangles')
