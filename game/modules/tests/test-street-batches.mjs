import assert from 'node:assert/strict'
import * as T from 'three'
import {createCanvas} from '@napi-rs/canvas'
import {readFileSync} from 'node:fs'
import {building,consolidate} from './street-building.js'
import {buildings} from './alije-2-data.js'
import * as street from './alije-data.js'
import {arrival,centreStart,oldCentre,streetArrival} from './arrival.js'
globalThis.document={createElement:()=>createCanvas(2,2)}
const D=JSON.parse(readFileSync('../Assets/Street/world.json'))
const scene=new T.Scene(),city={T,street,D,scene,batchStreets:true,ground:()=>0,pbr:{get:()=>new T.MeshStandardMaterial()}}
for(const spec of buildings)assert.ok(building(city,spec),spec.name)
const bounds=()=>{
 scene.updateMatrixWorld(true)
 return [0,1].map(level=>{
  const box=new T.Box3()
  scene.traverse(o=>{if(o.isLOD)box.expandByObject(o.levels[level].object,true)})
  assert.ok(!box.isEmpty())
  return box
 })
}
const pavement=(x,z)=>Math.abs(x)>=4&&Math.abs(x)<=5.5
const [footX]=streetArrival(0,0,0,pavement,x=>x>0)
assert(footX<=-4.32&&footX>=-5.18)
const before=bounds()
const report=consolidate(city)
assert(report.buildings>1)
const after=bounds()
before.forEach((box,i)=>{
 assert(box.min.distanceTo(after[i].min)<.001)
 assert(box.max.distanceTo(after[i].max)<.001)
})
for(const [x,z] of [[152,-285],centreStart]){
 const ray=new T.Raycaster(new T.Vector3(x,80,z),new T.Vector3(0,-1,0),0,80)
 const hits=[]
 scene.traverse(o=>{if(o.isMesh)o.raycast(ray,hits)})
 assert.equal(hits.length,0,'street mesh crosses Islamic Center approach')
}
const [x,z]=centreStart
const road=D.roads.find(r=>r[3]==='Oslobođenja'&&r[2].some(([a,b])=>Math.hypot(a-x,b-z)<16))
assert(road)
for(let i=1;i<road[2].length;i++){
 const [a,b]=road[2][i-1],[c,d]=road[2][i]
 const t=T.MathUtils.clamp(((x-a)*(c-a)+(z-b)*(d-b))/((c-a)**2+(d-b)**2),0,1)
 assert(Math.hypot(x-a-t*(c-a),z-b-t*(d-b))>road[1]/2+1)
}
assert(oldCentre(...D.places[0].slice(1)))
const blocked=(a,b)=>Math.hypot(a-100,b+100)<9
assert(!blocked(...arrival(100,-100,blocked)))
assert.deepEqual(arrival(x,z,blocked),[x,z])
console.log('PASS street batch bounds at both detail levels, spawn clearance, destination recovery')
