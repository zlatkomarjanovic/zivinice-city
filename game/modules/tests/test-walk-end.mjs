import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {point as roadPoint} from './alije-data.js'
import {prepareWalkEnd,walkEnd} from './walk-end.js'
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
prepareWalkEnd(D,{},corridor)
const trees=D.trees.length
prepareWalkEnd(D,{},corridor)
assert.equal(D.trees.length,trees)
assert.deepEqual(D.blocks.map(t=>t[1]),ids)
const walk=walkEnd({T,D,scene,ground,chunks,mats})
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
const X=83.39,Z=173.85,a=Math.atan2(-67.75,100.1)
const point=(u,v)=>[X+u*Math.cos(a)-v*Math.sin(a),Z+u*Math.sin(a)+v*Math.cos(a)]
assert(walk.paved(...point(56,-3.6)))
assert(!walk.paved(...point(56,0)))
assert(!walk.paved(0,0))
scene.updateMatrixWorld(true)
// Turf on either side of an open entrance, never the old parking apron.
const aden=scene.children.filter(g=>g.name.includes('ADEN'))
for(const [u,v,finish] of [[103.3,6.6,'grass'],[111.5,12.1,'grass'],[106.98,4.1,'paved']]){
 const [x,z]=point(u,v),y=ground(x,z)
 const hit=new T.Raycaster(new T.Vector3(x,y+.85,z),new T.Vector3(0,-1,0)).intersectObjects(aden,true)[0]
 assert.ok(hit,'missing ground at '+[u,v])
 assert.equal(hit.object.material.userData.cityFinish,finish)
 assert.ok(Math.abs(hit.point.y-y-walk.height(x,z))<.01)
}
for(let k=0;k<3;k++){
 const p=roadPoint(637+k*1.4,6.4)
 assert(Math.abs(walk.height(p.x,p.z)-.263)<.005,'recycling bay must be paved outside the cemetery')
}
const [x,z]=point(107,3.818)
assert(!D.blocks.slice(ids.length).some(([ring])=>ring.some(([a,b])=>Math.hypot(a-x,b-z)<.49)),'fence blocks cemetery gate')
// Review #6. The camera picked bare ground in the courtyard behind the
// parasols. Check the marked point, its contiguous apron and the removed tree.
const pick=[120.21802804771417,164.83115201180428]
assert(walk.paved(...pick)&&walk.height(...pick)>.19)
for(let v=4;v<=27;v++)for(let u=31;u<39;u++)
 assert(walk.paved(...point(u,v)),'uncovered terrace cell '+[u,v])
const stray=point(32.39,20.57)
assert(D.trees.every(([x,z])=>Math.hypot(x-stray[0],z-stray[1])>1.1))
const groundRay=new T.Raycaster(new T.Vector3(pick[0],ground(...pick)+1.8,pick[1]),new T.Vector3(0,-1,0))
const hardscape=groundRay.intersectObjects(scene.children.filter(g=>g.name.includes('Izbor')),true)[0]
assert(hardscape&&Math.abs(hardscape.point.y-ground(...pick)-walk.height(...pick))<.02)
// Review #7. At the exact recorded angle the DAFIS frontage should be
// present ahead of the viewer, distinct from the terrace farther along.
const eye=new T.Vector3(114.97638,13.165489,156.23071)
const gaze=new T.Vector3(111.29121,11.10885,149.5791).sub(eye).normalize()
const shops=scene.children.filter(g=>g.name.includes('Rafaelo'))
const shopHit=new T.Raycaster(eye,gaze).intersectObjects(shops,true)[0]
assert(shopHit&&shopHit.distance>5&&shopHit.distance<10,'missing shop at review 7')
// the IN VIVO station has its own module now, see test-roadside.mjs
for(const [u,v,U,V,name] of [[-7.1,-392,4.61,-384,'apoteke'],[6,-8,12,14,'Izbor'],[46,-3.1,53,-7,'Rafaelo'],[69,-2,76,19,'ADEN']]){
 const [x,z]=point(u,v),[tx,tz]=point(U,V)
 const ray=new T.Raycaster(new T.Vector3(x,ground(x,z)+1.828,z),new T.Vector3(tx-x,1.663,tz-z).normalize())
 const hits=ray.intersectObjects(scene.children.filter(g=>g.name.includes(name)),true)
 assert(hits.length>0&&hits[0].distance<46,'missing '+name)
}
walk.tick(...point(49,-3))
assert(scene.children.some(g=>g.name.includes('Rafaelo')&&g.visible))
walk.tick(1701,-2210)
assert(scene.children.every(g=>!g.visible))
console.log('PASS',calls,'batches,',instances,'instances, 5 viewpoints, height queries, original IDs, culling')
