import assert from 'node:assert/strict'
import * as T from 'three'
import {streetPrimer} from './street-primer.js'

const scene=new T.Scene()
const a=new T.MeshPhysicalMaterial({name:'street car 0'}),b=new T.MeshStandardMaterial({name:'street car 0g'})
const source=new T.BoxGeometry()
source.setAttribute('carState',new T.InstancedBufferAttribute(new Uint8Array(128),4,true))
const cars=new T.InstancedMesh(source,[a,b],32)
cars.count=0;cars.visible=false;scene.add(cars,cars.clone())
const lawn=new T.InstancedBufferGeometry()
lawn.setAttribute('position',source.attributes.position)
lawn.instanceCount=0
scene.add(new T.Mesh(lawn,new T.MeshLambertMaterial({name:'lawn_near'})))
const marks=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({name:'Tyre marks'}))
marks.geometry.setDrawRange(0,0);marks.visible=false
scene.add(marks,new T.Mesh(source,new T.MeshBasicMaterial()))
let disposed=0
for(const q of [a,b,source,lawn,marks.geometry])q.addEventListener('dispose',()=>assert.fail('disposed a live asset'))
const release=streetPrimer(scene),group=scene.children.at(-1)
assert.equal(group.children.length,4)
for(const mesh of group.children){
 const geo=mesh.geometry,p=geo.attributes.position
 geo.addEventListener('dispose',()=>disposed++)
 assert.equal(p.count,3)
 for(let i=1;i<3;i++)assert.deepEqual(p.array.slice(0,3),p.array.slice(i*3,i*3+3))
 if(mesh.isInstancedMesh){
  assert.equal(mesh.count,1)
  assert.equal(geo.attributes.carState.normalized,true)
  assert.equal(geo.attributes.carState.count,1)
 }
 if(geo.isInstancedBufferGeometry)assert.equal(geo.instanceCount,1)
}
release();release()
assert.equal(disposed,4)
assert.equal(scene.children.length,5)
assert.equal(lawn.instanceCount,0)
assert.equal(cars.count,0)
assert.equal(marks.geometry.drawRange.count,0)
assert.equal(marks.visible,false)
const actors=new T.Scene()
const rig=new T.SkinnedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({name:'street person'}))
const pose=new T.Skeleton([new T.Bone()])
rig.bind(pose,new T.Matrix4())
const tree=new T.Mesh(new T.PlaneGeometry(),new T.MeshLambertMaterial({name:'treecards'}))
actors.add(rig,tree)
const finished=[]
const free=streetPrimer(actors,o=>finished.push(o))
assert.deepEqual(finished,[tree])
const warm=actors.children.at(-1).children[0]
assert.equal(warm.isSkinnedMesh,true)
assert.equal(warm.skeleton,pose)
assert.notEqual(warm.geometry,rig.geometry)
free()
assert.equal(rig.skeleton,pose)
assert.equal(actors.children.length,2)
console.log('First draw, zero area, shared materials and release OK')
