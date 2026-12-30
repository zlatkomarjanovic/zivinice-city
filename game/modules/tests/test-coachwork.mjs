// Production kit. No renderer or remote services required.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import * as T from 'three'
import {useKit} from './car-kit.js'
import {streetFleet,useFleet,fleetModels,fleetParts,fleetCar} from './fleet.js'
import {streetCar,e46} from './player-car.js'
import {m4} from './m4.js'
import {sections} from './coachwork-profiles.js'
import {finishBody} from './coachwork.js'

const models=new Map()
for(const name of ['car_fleet','car_e46','car_m4','car_wheel_m4f','car_wheel_m4r']){
 const b=readFileSync('../Assets/Kit/'+name+'.glb'),{scene}=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'')
 scene.updateMatrixWorld(true);models.set(name,{scene})
}
const kit={models,has:n=>models.has(n),get:n=>{const s=models.get(n).scene;return n==='car_fleet'?s:(s.getObjectByName('LOD0')||s).clone()}}
useKit(kit);useFleet(kit)
let low=Infinity,high=0,count=0,added=0
const normal=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
function audit(g,id){
 const n=g.userData.coachwork
 assert(n>0,id+' lost coachwork')
 const p=g.attributes.position,N=g.attributes.normal,ix=g.index.array,first=(g.groups[0]?.count??ix.length)-n*3
 let worst=0
 for(let i=first;i<first+3*n;i+=3){
  const j=ix[i]
  a.fromBufferAttribute(p,j);b.fromBufferAttribute(p,ix[i+1]);c.fromBufferAttribute(p,ix[i+2])
  for(const v of [a,b,c])assert(Number.isFinite(v.x+v.y+v.z)&&v.y>.04,id+' below grade or nonfinite')
  normal.fromBufferAttribute(N,j)
  assert(Math.abs(normal.length()-1)<.01,id+' normal')
  worst=Math.max(worst,b.distanceTo(a),a.distanceTo(c),b.distanceTo(c))
  assert(b.sub(a).cross(c.sub(a)).length()>1e-9,id+' zero area')
  if(g.attributes.hub)assert.equal(g.attributes.hub.getY(j),0,id+' trim assigned to wheel')
 }
 assert(worst<.37,id+' overlong triangle '+worst)
 return n
}
for(const id of fleetModels()){
 const key=id==='police'?'superb':id
 assert(sections[key]?.length>=4,id+' profiles')
 const body=fleetParts(id,0x877970).body.geometry
 const before=body.attributes.position.count,opaque=body.groups[0].count
 const glass=body.index.array.slice(opaque),groups=body.groups.length
 body.computeBoundingBox();const bounds=body.boundingBox.clone().expandByScalar(.035)
 finishBody(body,id)
 body.computeBoundingBox()
 assert(bounds.containsBox(body.boundingBox),id+' outside shell')
 const tris=audit(body,id)
 assert.deepEqual(body.index.array.slice(body.groups[0].count),glass,id+' windows changed')
 assert.equal(body.groups.length,groups)
 assert.equal(body.groups[0].count,opaque+tris*3)
 assert(body.attributes.position.count>before)
 const driven=streetCar(id,id,'',0x877970)
 const g=driven.root.children[0].children[0].geometry
 assert.equal(g.userData.coachwork,tris)
 assert.equal(fleetCar(id,0x233344).geometry.userData.coachwork,undefined)
 low=Math.min(low,tris);high=Math.max(high,tris);count++;added+=tris
}
for(const [id,make] of [['e46',e46],['m4',m4]]){
 const {root}=make()
 let tris=0
 root.traverse(o=>{if(o.geometry?.userData.coachwork)tris+=audit(o.geometry,id)})
 assert(tris>700,id+' missing trim')
}
const street=new T.Scene()
streetFleet(street)
const near=street.children.filter(m=>m.name==='City traffic'&&m.geometry.groups.length===2)
assert(near.length>=30)
for(const [i,mesh] of near.entries()){
 const g=mesh.geometry
 assert(g.attributes.tone.count===g.attributes.position.count)
 assert(g.groups[0].count===g.groups[1].start)
 assert(g.index.count===g.groups[1].count+g.groups[1].start)
 assert(g.boundingSphere.radius>1&&Number.isFinite(g.boundingSphere.radius))
}
const coupe=m4(),lights=coupe.root.getObjectByName('G82 brake light guides')
assert(lights)
coupe.pose({braking:true});assert(lights.material.emissiveIntensity>3)
coupe.pose({braking:false});assert(lights.material.emissiveIntensity<1)
assert(low>500&&high<3400)
console.log({count,low,high,mean:Math.round(added/count)})
