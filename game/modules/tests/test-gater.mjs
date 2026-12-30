import assert from 'node:assert/strict'
import * as T from 'three'
import {gater} from './gater.js'
import {placements} from './gater-parts.js'

const angle=.24,c=Math.cos(angle),s=Math.sin(angle)
const pt=(x,y,z)=>[43+x*c-z*s,y+.026,-24+x*s+z*c]
const model=gater({pt},T,new T.Group())
model.updateMatrixWorld(true)
for(const [x,y,z] of [[0,0,0],[1,0,0],[0,1,0],[0,0,1]]){
 const v=new T.Vector3(x,y,z).applyMatrix4(model.matrixWorld)
 assert(v.distanceTo(new T.Vector3(...pt(x,y,z)))<1e-5)
}
const iron=model.getObjectByName('Gater · cast iron')
const far=model.getObjectByName('Gater · aerial')
const steps=model.getObjectByName('Gater · terrace')
for(const o of [iron,steps]){
 const a=o.geometry.attributes
 for(const item of Object.values(a))assert(item.array.every(Number.isFinite))
 for(let i=0;i<a.normal.count;i++){
  const n=new T.Vector3().fromBufferAttribute(a.normal,i)
  assert(Math.abs(n.length()-1)<1e-4)
 }
 o.geometry.computeBoundingBox()
}
assert(Math.abs(steps.geometry.boundingBox.max.x-3.6)<1e-4,'lowest step is 7.2 m wide, fitted from Drone 419 s')
assert(Math.abs(steps.geometry.boundingBox.max.z-3.6)<1e-4)
assert(iron.geometry.boundingBox.min.y>1.2)
assert(iron.geometry.boundingBox.max.y>6)
assert.equal(iron.material.roughnessMap,iron.material.metalnessMap)
assert(iron.material.aoMap&&iron.material.map&&iron.material.normalMap)
assert(iron.geometry.attributes.position===far.geometry.attributes.position)
assert(far.geometry.drawRange.count<iron.geometry.attributes.position.count*.65)
const camera=new T.PerspectiveCamera()
for(const d of [10,90,11]){
 camera.position.set(43,2,-24+d);camera.updateMatrixWorld()
 iron.parent.update(camera)
 assert.equal(iron.visible,d<54)
 assert.equal(far.visible,!iron.visible)
}
const base=steps.geometry.attributes.position.count/3
console.log('PASS Gater',placements.length,'components,',base+iron.geometry.attributes.position.count/3,'near triangles,',base+far.geometry.drawRange.count/3,'far, two visible batches')
