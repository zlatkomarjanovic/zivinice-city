import assert from 'node:assert/strict'
import * as T from 'three'
import * as Fast from './street-geometry.js'

for(const n of [3,128,512,9456]){
 const coords=Array.from({length:3*n},(_,i)=>Math.sin(i*.2)*(i%3?333:999))
 for(const morph of [true,false]){
  const geometries=[T,Fast].map(api=>{
   const g=new api.BufferGeometry()
   g.setAttribute('position',new api.Float32BufferAttribute(coords,3))
   if(morph)g.morphAttributes.position=[new api.Float32BufferAttribute(coords.map(x=>x*2),3)]
   g.computeBoundingSphere()
   return g
  })
  const [a,b]=geometries
  assert.deepEqual(a.attributes.position.array,b.attributes.position.array)
  assert.deepEqual(a.boundingSphere,b.boundingSphere)
  if(n%3===0){
   for(let pass=0;pass<2;pass++){
    a.computeVertexNormals();b.computeVertexNormals()
    assert.deepEqual(a.attributes.normal.array,b.attributes.normal.array)
   }
  }
  for(const last of [65534,65535,65536]){
   const list=Array.from({length:n},(_,i)=>i===n-1?last:i)
   a.setIndex(list);b.setIndex(list)
   assert.deepEqual(a.index.array,b.index.array)
  }
 }
}
console.log('PASS street geometry, bounds, morphs and index width')

for(const Type of [Uint16Array,Uint32Array]){
 const points=Float32Array.from({length:3072},(_,i)=>Math.cos(i*.73)*(i%5+1))
 const indices=Type.from({length:6000},(_,i)=>i%7===0?0:i%1024)
 const normals=[T,Fast].map(api=>{
  const g=new api.BufferGeometry().setAttribute('position',new api.Float32BufferAttribute(points,3))
  g.setIndex(new T.BufferAttribute(indices,1))
  g.computeVertexNormals()
  g.computeVertexNormals()
  return g.attributes.normal.array
 })
 assert.deepEqual(...normals)
}
console.log('PASS shared and degenerate triangle normals')
