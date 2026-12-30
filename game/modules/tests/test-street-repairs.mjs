import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {createCanvas} from '@napi-rs/canvas'
import * as T from 'three'
import {decodeTile} from './engine/format.js'
import {streetSeams} from './engine/street-seams.js'
import {streetRepairs} from './street-repairs.js'
import {refitMap} from './refit-lots.js'
import {building} from './street-building.js'
import {buildings} from './alije-1-data.js'
import * as street from './alije-data.js'
globalThis.document={createElement:()=>createCanvas(2,2)}
const D=JSON.parse(readFileSync('../Assets/Street/world.json'))
function ground(x,z){
 const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
 const at=r=>(1-a)*D.grid[r][i]+a*D.grid[r][i+1]
 return (1-b)*at(j)+b*at(j+1)
}
const scene=new T.Scene(),city={scene,D,ground,T,street,batchStreets:true,pbr:{get:()=>new T.MeshStandardMaterial()}}
const group=streetRepairs(city)
group.updateMatrixWorld(true)
const [house,shop,windows,block,flats]=group.children
const trace=(o,p,v)=>{
 if(o.isLOD)o=o.levels[0].object
 const a=o.localToWorld(new T.Vector3(...p)),b=new T.Vector3(...v).transformDirection(o.matrixWorld)
 return new T.Raycaster(a,b,0,10).intersectObject(o,true)[0]?.distance??Infinity
}
// Look straight through the two veranda returns and the gap in the roof.
for(const [y,z] of [[-.45,14],[3.5,13.6],[3.3,11.2]]){
 const d=trace(house,[16.72,y,z],[1,0,0])
 assert(d>1.8&&d<2,'veranda return')
}
for(const side of [-1,1])for(const t of [13.6,14.7]){
 const d=trace(house,[25.05+3.2*side,6.1,t],[-side,0,0])
 assert(d>1.15&&d<1.27,'dormer cheek')
}
assert(!group.getObjectByName('Sportska dvorana'),'the park paving must not have an overlay')
for(const [u,y] of [[.7,3.8],[3.91,4.1],[6.38,5.9],[4.2,8.45]]){
 const d=trace(shop,[u,y,3],[0,0,-1])
 assert(d>2.7&&d<3.1,'gable end')
}
for(const u of [14.9,19.38,23.92,27.53,33.4])assert(trace(windows,[u,1.15,-7],[0,0,-1])>2,'door clear')
for(const u of [22.92,26.53,30.4])assert(trace(windows,[u,.64,-7],[0,0,-1])<1.3,'display fitted')
assert(block.getObjectByName('Intermezzo')&&block.getObjectByName('Django'))
for(const u of [14.1,47.1])assert(trace(block,[u,3,4.9],[0,-1,0])===Infinity,'park path unobstructed')
let calls=0,tris=0
group.traverse(m=>{
 if(!m.isMesh)return
 if(m.parent.parent===flats)return
 calls++
 tris+=m.geometry.index.count*(m.count||1)/3
 assert(Number.isFinite(new T.Box3().setFromObject(m).min.x))
})
assert(calls<=10&&tris<16000)
console.log('Live geometry',calls,'draws,',tris,'triangles')
// Each close street shares its fittings in a single batch and releases
// it from the visible set when the camera leaves.
const camera=new T.PerspectiveCamera()
for(const lod of [windows,block,flats]){
 camera.position.copy(lod.position);camera.updateMatrixWorld()
 lod.update(camera)
 assert(lod.levels[0].object.visible)
 camera.position.x+=310;camera.updateMatrixWorld()
 lod.update(camera)
 assert(!lod.levels[0].object.visible)
}
const trim=flats.levels[0].object.children[0]
assert(trim.isInstancedMesh&&trim.count<2250)
console.log('Close apartment fittings',trim.count,'instances in one draw')
// A joinery triangle within the old street wall is over a metre from
// the new one. Only the neighbour to its left must survive the rebuild.
const id=238952409,lot=D.blocks.find(([,oid])=>oid===id),previous=lot[0].map(p=>p.slice())
refitMap(D);refitMap(D)
assert.deepEqual(lot.beforeRefit,previous)
assert.notDeepEqual(lot[0],previous)
const g=new T.BufferGeometry()
g.setAttribute('position',new T.Float32BufferAttribute([
 -52.22,7.71,-437.2,-52.22,7.71,-437.6,-52.37,8,-437.2,
 -42.2,7.71,-437.2,-42.2,7.71,-437.6,-42.4,8,-437.2
],3))
g.computeBoundingSphere()
const m=new T.Mesh(g,new T.MeshStandardMaterial()),v=g.attributes.position.array
assert(building({...city,chunks:[[m,g.boundingSphere]]},buildings.find(s=>s.id===id)))
assert.deepEqual(v.slice(0,3),v.slice(3,6))
assert.notDeepEqual(v.slice(9,12),v.slice(12,15))
// Test the real vertex/index layout when the local cook is present.
const path='../Assets/Cooked/city-7/'
if(existsSync(path))for(const level of [0,1])for(const i of [-1,0]){
 const raw=gunzipSync(readFileSync(path+level+'/'+i+'_-4.zt'))
 const d=decodeTile(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength))
 const a=new Uint16Array(d.vertex),ix=d.wide?new Uint32Array(d.index):new Uint16Array(d.index)
 const old=a.slice(),before=ix.slice()
 streetSeams(d)
 let moved=0,removed=0
 for(let j=0;j<a.length;j+=12)if(old[j]!==a[j]){
  const dx=(a[j]-old[j])*d.head.step,dz=(a[j+2]-old[j+2])*d.head.step
  assert(Math.abs(Math.hypot(dx,dz)-4.95)<.005&&a[j+1]===old[j+1]&&dx*dz<0)
  moved++
 }
 for(let j=0;j<ix.length;j+=3)if(ix[j+1]!==before[j+1]||ix[j+2]!==before[j+2]){
  assert(ix[j]===ix[j+1]&&ix[j]===ix[j+2])
  removed++
 }
 assert.equal(moved,i===0?[481,188][level]:0)
 assert.equal(removed,i===-1?[186,47][level]:0)
 const end=a.slice(),final=ix.slice()
 streetSeams(d)
 assert(a.every((x,j)=>x===end[j])&&ix.every((x,j)=>x===final[j]),'idempotent edits')
 console.log('Checked city-7',level,i,-4,moved,'relocated vertices,',removed,'removed triangles')
}
console.log('PASS street repairs')
