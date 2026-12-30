import assert from 'node:assert/strict'
import * as T from 'three'
import {loadKit} from './kit.js'
const kit=await loadKit(T,{},null,null,{tileFields:true})
const rows=[[0,1,2,0,2],[3,4,5],[128,1,2]]
const f=kit.field('prop_bench',rows)
const [a,b]=[...f.cells.values()]
assert(Object.getOwnPropertyDescriptor(a,'matrices').get)
f.hide(x=>x===3)
assert.equal(a.matrices[0].elements[0],2)
assert.equal(a.matrices[1].elements[0],0)
assert.equal(a.matrices,a.matrices)
assert(Object.getOwnPropertyDescriptor(b,'matrices').get)
assert.equal(b.matrices[0].elements[12],128)
assert(Array.isArray([...kit.field('tree_maple',rows).cells.values()][0].matrices))
import {baseNormals,baseColour,baseSphere} from './engine/base-visuals.js'
for(const n of [0,9,333,36000]){
 const raw=Float32Array.from({length:n},(_,i)=>i<9?0:Math.sin(i*.5)*742)
 const reference=new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(raw,3))
 const actual=reference.clone()
 reference.computeBoundingSphere()
 reference.computeVertexNormals()
 baseSphere(T,actual)
 baseNormals(T,actual,false)
 assert.deepEqual(actual.boundingSphere,reference.boundingSphere)
 assert.deepEqual(actual.attributes.normal.array,reference.attributes.normal.array)
}
import {identity} from './engine/identity.js'
for(const neutral of [false,true]){
 let calls=0
 function build(lazy){
  const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([0,0,0,2,0,0,2,1,2,2,1,2,3,2,1,4,3,3],3))
  baseNormals(T,g,lazy)
  g.setIndex([3,4,5])
  baseColour(T,g,{vertexColors:true,aoMap:neutral},()=>{calls++;return 0},lazy)
  return g
 }
 const lazy=build(true),id=identity(new T.Mesh(lazy))
 assert.equal(calls,0)
 assert(Object.getOwnPropertyDescriptor(lazy.attributes,'normal').get)
 const classic=build(false)
 assert.equal(id,identity(new T.Mesh(classic)))
 for(const name of Object.keys(classic.attributes))assert.deepEqual(lazy.attributes[name].array,classic.attributes[name].array)
 assert.equal(calls,neutral?0:12)
 const changed=build(true)
 changed.computeVertexNormals()
 assert.equal(changed.attributes.normal.getY(0),0)
 const replacement=new T.BufferAttribute(new Float32Array(18),3)
 changed.setAttribute('color',replacement)
 assert.equal(changed.attributes.color,replacement)
}
console.log('lazy fields preserve transforms, claim edits and tree access')
