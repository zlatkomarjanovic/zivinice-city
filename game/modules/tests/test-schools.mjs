import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {schools,prepareSchools} from './schools.js'
const D=JSON.parse(readFileSync('../Assets/Street/world.json','utf8'))
const raw=readFileSync('../Assets/Street/mesh.bin')
const data=new Int32Array(raw.buffer,raw.byteOffset,raw.byteLength/4)
const scene=new T.Scene(),chunks=[],mats={}
const ground=(x,z)=>{
 const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
 const at=r=>(1-a)*D.grid[r][i]+a*D.grid[r][i+1]
 return (1-b)*at(j)+b*at(j+1)
}
for(const k of Object.keys(D.materials))mats[k]=new T.MeshBasicMaterial()
let cursor=0
for(const [k,n,type] of D.parts){
 if(!type&&['white','pink','blue','flat','tile','metal','wood','glass','vitrine','sand','districtSign','ivoryStone','skyglass','stone','silver','trim','charcoal','screen'].includes(k)){
  const xyz=new Float32Array(3*n)
  for(let j=0;j<n;j++)for(let i=0;i<3;i++)xyz[j*3+i]=data[(j+cursor)*4+i]*.001
  const g=new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(xyz,3))
  g.computeBoundingSphere()
  chunks.push([new T.Mesh(g,mats[k]),g.boundingSphere])
 }
 cursor+=n
}
globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){},strokeRect(){}})})}
const ids=D.blocks.map(t=>t[1])
prepareSchools(D);prepareSchools(D)
assert.deepEqual(D.blocks.slice(0,ids.length).map(t=>t[1]),ids)
for(const id of [198669882,198669884,198669880,238691771])assert.equal(D.blocks.filter(t=>t[1]===id).length,1)
assert.equal(D.blocks.find(t=>t[1]===198669880)[0].length,16)
const campus=schools({D,T,scene,chunks,ground,tex:{},mats})
assert.equal(campus.places.length,8)
for(const [name,...location] of campus.places)assert(name&&location.every(Number.isFinite))
assert(campus.paved(-496.4,-689.35)&&campus.paved(147,-52)&&campus.paved(-423,-723))
assert.equal(campus.paved(99,18),false)
let boxes=0,petals=0,calls=0
scene.traverse(m=>{
 if(!m.isMesh)return
 calls++
 for(const attr of Object.values(m.geometry.attributes))assert(attr.array.every(Number.isFinite))
 if(m.instanceMatrix){
  assert(m.instanceMatrix.array.every(Number.isFinite))
  if(m.geometry.type==='ExtrudeGeometry')petals+=m.count
  boxes+=m.count
 }
 if(m.instanceColor)assert(m.instanceColor.array.every(Number.isFinite))
})
assert.equal(petals,11)
const changed=chunks.filter(([m])=>m.geometry.attributes.position.version>0)
assert(changed.length>=10)
scene.updateMatrixWorld(true)
for(const [name,x,z,yaw,pitch] of campus.places){
 const ray=new T.Raycaster(new T.Vector3(x,ground(x,z)+1.947,z),new T.Vector3(Math.sin(yaw),Math.tan(pitch),-Math.cos(yaw)).normalize())
 const target=ray.intersectObjects([...scene.children,...chunks.map(([m])=>m)])[0]
 assert(target&&target.distance>4&&target.distance<50,name+' destination misses its landmark')
}
campus.tick(-400,-713)
assert(scene.children.find(g=>g.name==='Prva osnovna škola · detalji').visible)
campus.tick(220,-78)
assert(!scene.children.find(g=>g.name==='Prva osnovna škola · detalji').visible)
campus.tick(220,-78,300)
assert(scene.children.every(g=>!g.name.endsWith('detalji')||!g.visible))
console.log('PASS',campus.places.length,'destinations,',boxes,'instances,',calls,'mesh batches,',changed.length,'existing chunks updated')
