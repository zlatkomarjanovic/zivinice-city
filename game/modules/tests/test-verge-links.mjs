import assert from 'node:assert/strict'
import {base} from './geo-state.mjs'
import {ties} from './walk-ties.js'
import {sidewalks} from './sidewalks.js'
import {driveSheet} from './kerb-cars.js'
import {grassMask} from './nature.js'
const {T,D,ground,walkData,plan}=await base()
const scene=new T.Scene(),walk=sidewalks({D,T,scene,ground,mats:{},tex:{},chunks:[]},{},plan,walkData)
const meshes=scene.children.filter(o=>o.name==='Spojevi pločnika')
assert(meshes.length===1&&meshes.every(o=>o.userData.live))
let area=0,covered=0,drives=0
for(const m of meshes){
 const g=m.geometry.attributes.position
 assert(g.array.every(Number.isFinite))
 for(let j=0;j<g.count;j+=3){
  const [a,b,c]=[0,1,2].map(i=>new T.Vector3().fromBufferAttribute(g,j+i))
  const u=a.clone().add(b).add(c).divideScalar(3)
  const normal=b.sub(a).cross(c.sub(a))
  assert(normal.y>0)
  area+=normal.y/2
  assert(walk.paved(u.x,u.z))
  covered++
 }
}
for(const t of ties)if(t[2]===133)drives++
assert.equal(covered,2*ties.length)
const sheet=driveSheet([[0,0,1,0,1.36,true],[60,50,0,1,4.2,false]],(x,z)=>.02*x+.04*z)
const material={},geometry=new T.BufferGeometry()
geometry.setAttribute('position',new T.Float32BufferAttribute(sheet.position,3))
const mask=grassMask([[{geometry,material}]],{paved:material})
for(const [x,z] of [[0,0],[1.1,-2.55],[-1.35,2.7],[60,46.1],[60.8,52.65]]){
 assert(!mask(x,z))
 const y=.02*x+.04*z
 assert(Math.abs(mask.surface(x,z,y)-y-.078)<.001)
}
for(const [x,z] of [[0,-3],[2.2,0],[60,44],[64,48]])assert(mask(x,z))
console.log({covered,drives,area,batches:meshes.length})
