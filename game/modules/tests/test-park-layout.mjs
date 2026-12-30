import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {preparePark,parkLayout} from './park-layout.js'
import {parkFields,prepareCulture} from './culture.js'
const D=JSON.parse(readFileSync('../Assets/Street/world.json','utf8'))
const ground=(x,z)=>{
 const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
 const at=r=>(1-a)*D.grid[r][i]+a*D.grid[r][i+1]
 return (1-b)*at(j)+b*at(j+1)
}
prepareCulture(D)
const old=D.blocks.length
preparePark(D)
const n=D.blocks.length
assert.equal(n-old,12)
const scene=new T.Scene(),park=parkLayout({D,T,scene,ground})
assert.equal(n,D.blocks.length)
const {gym,tennis,football,basket}=parkFields
const fields=[gym,tennis,football,basket]
assert(Math.hypot(basket.x-31,basket.z+666)<12.5)
assert(Math.hypot(...basket.at(basket.w,basket.d*.45).map((x,i)=>x-[31,-666][i]))<6)
assert(park.paved(-121,-775))
// Includes nine occupied ADEN forecourt bays and six facing M-18.
assert.equal(park.cars.length,34)
const gate=(u,v)=>[-167.55+Math.cos(.585)*u-Math.sin(.585)*v,-683.49+Math.sin(.585)*u+Math.cos(.585)*v]
for(const p of [[-46.99,-16],[-46,-42],[-51,-29],[16,-22.6],[22,-6.5],[15.55,-65.41],[22,-65.41],[29,-95],[42,-85],[62,-82.7],[71.1,-27]])assert(park.paved(...gate(...p)),'missing approach '+p)
assert(park.paved(-111.66,-740.13),'path from car park stops before hall walkway')
// Front row is along the narrow elevation facing the sports hall.
// The full vehicle must sit on asphalt, including the two end bays.
for(const [x,z,yaw] of park.cars.slice(0,4)){
 const dir=.585+Math.atan2(17.1,-2.12)
 assert(Math.abs(Math.cos(yaw-dir))>.999)
 for(const u of [-1,1])for(const v of [-2.21,2.21]){
  const X=x+u*Math.cos(yaw)-v*Math.sin(yaw),Z=z+u*Math.sin(yaw)+v*Math.cos(yaw)
  assert(park.paved(X,Z)&&!park.turf(X,Z),'parked over grass')
 }
}
assert(park.turf(...gate(42,-80))>0,'old parking row still occupies the garden')
for(const [x,z] of park.cars){
 assert(park.paved(x,z))
 for(const [kind,w,path] of D.roads)if(kind==='road')for(let i=1;i<path.length;i++){
  const [a,b]=path[i-1],[u,v]=path[i],dx=u-a,dz=v-b
  const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
  assert(Math.hypot(a+t*dx-x,b+t*dz-z)>w/2+2.4,'parked vehicle intrudes into road '+[x,z])
 }
}
for(const f of fields){
 for(const [x,z] of D.trees)assert(!f.inside(x,z))
 for(const [kind,w,p] of D.roads){
  for(let i=1;i<p.length;i++){
   const [x,z]=p[i-1],[u,v]=p[i]
   if(Math.min(x,u)>62||Math.max(x,u)<-90||Math.min(z,v)>-550||Math.max(z,v)<-695)continue
   for(let j=0;j<=100;j++)assert(!f.inside(x+(u-x)*j/100,z+(v-z)*j/100,w/2),kind+' intersects pitch at '+f.x)
  }
 }
 for(const p of D.blocks.slice(0,old).map(([p])=>p)){
  for(const [x,z] of p)assert(!f.inside(x,z,.25))
 }
 for(const o of fields.filter(o=>o!==f))for(const i of [-1,1])for(const j of [-1,1])assert(!o.inside(...f.at(i*f.w,j*f.d),.5))
}
for(const pos of [[-58,-667],[-38,-621],[-27.3,-601.74],[-25.03,-565.21],tennis.at(9.86,-9),football.at(8.01,8.8)]){
 const [x,z]=pos
 assert(park.paved(x,z),'gap '+pos)
 scene.updateMatrixWorld(true)
 const hit=new T.Raycaster(new T.Vector3(x,ground(x,z)+1,z),new T.Vector3(0,-1,0)).intersectObject(scene.children[0].children[0])[0]
 assert(hit&&Math.abs(hit.point.y-ground(x,z)-park.height(x,z))<.015,'walk surface mismatch '+pos)
}
assert.equal(park.height(0,0),0)
assert(!D.trees.some(([x,z])=>park.paved(x,z)))
for(const [f,v] of [[tennis,-9],[football,8.8]]){
 const [x,z]=f.at(f.w-1,v)
 const test=new T.Raycaster(new T.Vector3(x,ground(x,z)+1,z),new T.Vector3(Math.cos(f.a),0,Math.sin(f.a)),0,2)
 assert.equal(test.intersectObjects(scene.children).length,0,'gate obstructed')
}
// The district kit adds one batch per finish for near and far parts.
let calls=0,works=0
scene.traverse(m=>{
 if(!m.isMesh)return
 if(m.name.startsWith('Park '))works++
 else calls++
 for(const a of Object.values(m.geometry.attributes))assert(a.array.every(Number.isFinite))
 if(m.instanceMatrix)assert(m.instanceMatrix.array.every(Number.isFinite))
})
assert(calls<=3)
assert(works>=6&&works<=16,works+' ground finish batches')
park.tick(-30,-610,300)
assert(scene.children[0].visible&&!scene.children[1].visible)
park.tick(2000,2000)
assert(!scene.children.some(o=>o.visible))
console.log('PASS park, 4 clear courts,',calls,'batches, 2 open gates and',n-old,'solid fence spans')
