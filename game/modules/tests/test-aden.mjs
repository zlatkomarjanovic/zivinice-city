// Exercise the concept and the recorded frontage independently.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {walkEnd,adenCars} from './walk-end.js'

const world=readFileSync('../Assets/Street/world.json','utf8')
const pilotViews=[
 [3,176.20867,11.1164,112.70032,166.5049,9.29592,140.29596],
 [5,124.249287,18.55178,139.668867,126.63844,12.86625,150.28456]
]
function build(adenConcept){
 const scene=new T.Scene(),D=JSON.parse(world),printed=new Set()
 const ground=(x,z)=>{
  const a=x/20+210,b=z/20+210,i=Math.floor(a),j=Math.floor(b)
  const sample=row=>D.grid[row][i]*(1-a+i)+D.grid[row][i+1]*(a-i)
  return sample(j)*(1-b+j)+sample(j+1)*(b-j)
 }
 globalThis.document={createElement:()=>({getContext:()=>({
  fillText:s=>printed.add(s),fillRect(){},strokeRect(){}
 })})}
 const model=walkEnd({scene,D,T,ground,adenConcept})
 delete globalThis.document
 assert(printed.has('ADEN')&&printed.has('M E L I'))
 const groups=scene.children.filter(g=>g.name.includes('ADEN'))
 assert.equal(groups.length,2)
 scene.updateMatrixWorld(true)
 const bounds=new T.Box3()
 for(const g of groups){
  bounds.expandByObject(g)
  g.traverse(m=>{
   for(const p of Object.values(m.geometry?.attributes||{}))assert(p.array.every(Number.isFinite))
   if(m.instanceMatrix)assert(m.instanceMatrix.array.every(Number.isFinite))
  })
 }
 const hits=[]
 for(const [id,x,y,z,X,Y,Z] of pilotViews){
  const eye=new T.Vector3(x,y,z),target=new T.Vector3(X,Y,Z)
  const ray=new T.Raycaster(eye,target.clone().sub(eye).normalize())
  const hit=ray.intersectObjects(groups,true)[0]
  assert(hit&&hit.point.distanceTo(target)<1.65,'missing facade at note '+id)
  hits.push(hit.distance)
 }
 assert.equal(adenCars.length,9)
 for(const [i,[x,z,yaw]] of adenCars.entries()){
  assert.equal(model.height(x,z),.137)
  for(const [X,Z] of adenCars.slice(i+1))assert(Math.hypot(x-X,z-Z)>2.7)
  for(const [p,id] of D.blocks){
   if(!p.some(([a,b])=>Math.abs(a-x)<65&&Math.abs(b-z)<65))continue
   const inside=(u,v)=>p.reduce((k,[U,V],j)=>{
    const [a,b]=p[(j+1)%p.length]
    return k!==((V>v)!==(b>v)&&u<(a-U)*(v-V)/(b-V)+U)
   },false)
   for(const t of [-2.35,0,2.35])for(const l of [-1,0,1])
    assert(!inside(x+t*Math.sin(yaw)+l*Math.cos(yaw),z-t*Math.cos(yaw)+l*Math.sin(yaw)),String(id))
  }
 }
 model.tick(165,127)
 assert(groups.every(g=>g.visible))
 model.tick(-2001,1939)
 assert(groups.every(g=>!g.visible))
 return {height:bounds.max.y,hits}
}
const base=build(false),study=build()
assert(study.height-base.height>8)
assert.deepEqual(base.hits,study.hits)
console.log('PASS',adenCars.length,'parking spaces, both review rays, variant heights, culling',base.height,study.height)
