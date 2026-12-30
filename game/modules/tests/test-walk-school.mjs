import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {prepareWalkSchool,walkSchool} from './walk-school.js'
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
globalThis.document={createElement:()=>({getContext:()=>({fillText(){},fillRect(){},strokeRect(){}})})}
const ids=D.blocks.map(t=>t[1]),corridor=JSON.parse(readFileSync('../Assets/Street/corridor.json','utf8'))
prepareWalkSchool(D,{},corridor)
const trees=D.trees.length
prepareWalkSchool(D,{},corridor)
assert.equal(D.trees.length,trees)
// Fences of the two houses are appended, every older index keeps its building.
assert.deepEqual(D.blocks.slice(0,ids.length).map(t=>t[1]),ids)
const rows=D.blocks.length
prepareWalkSchool(D,{},corridor)
assert.equal(D.blocks.length,rows)
assert(D.openSites.includes(238691543))
for(const id of [238965764,238965762,238691546,238691549])assert.equal(D.blocks.filter(t=>t[1]===id).length,1)
const walk=walkSchool({T,D,scene,ground,chunks,mats})
assert.deepEqual(D.blocks.slice(0,ids.length).map(t=>t[1]),ids)
assert(chunks.some(([m])=>m.geometry.attributes.position.version>0))
let calls=0,instances=0
scene.traverse(m=>{
 if(!m.isMesh)return
 calls++
 for(const attr of Object.values(m.geometry.attributes))assert(attr.array.every(Number.isFinite))
 if(m.instanceMatrix){
  assert(m.instanceMatrix.array.every(Number.isFinite))
  instances+=m.count
 }
})
// The forecourt is 5.2 m wide in the photograph, 3.64 m until December 2026.
assert(walk.paved(-492.126,-754.321)&&!walk.paved(-492.126,-755.4))
assert(walk.paved(-492.126,-752.631))
// The red ramp of the pink house, the garden beside it, the parking space of its neighbour.
assert(walk.paved(-441.7,-703.1)&&!walk.paved(-448,-697)&&walk.paved(-454.3,-692.5))
assert(!walk.paved(-510,-744))
assert(!D.trees.some(([x,z])=>walk.paved(x,z)))
assert.equal(D.trees.filter(([x,z,,k])=>k==='thuja'&&x>-505&&x<-490&&z>-757&&z<-748).length,18)
scene.updateMatrixWorld(true)
const ray=new T.Raycaster(new T.Vector3(-486.763,45.214,-699.478),new T.Vector3(45.626,-35.805,-.786).normalize())
const hits=ray.intersectObjects(scene.children.filter(g=>g.name.includes('Školska')),true)
assert(hits.length>0&&hits[0].distance<62)
walk.tick(-492,-754)
assert(scene.children.every(g=>g.visible))
walk.tick(2352,-3521)
assert(scene.children.every(g=>!g.visible))
console.log('PASS',calls,'batches,',instances,'instances, chapel path, sightline and culling')
