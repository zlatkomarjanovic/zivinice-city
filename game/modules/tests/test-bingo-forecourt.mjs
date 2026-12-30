// No renderer required. Run with node test-bingo-forecourt.mjs
import assert from 'node:assert/strict'
import * as T from 'three'
import {bingoForecourt} from './bingo-forecourt.js'
import {sites} from './fuel.js'
globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:(o,k)=>o[k]??(()=>{})})})}
// Distinct heights catch accidentally using the same datum at both sites.
const D={circles:[]},scene=new T.Scene()
const {groups,tick}=bingoForecourt({T,D,scene,ground:()=>-7},()=>18)
assert.equal(groups.length,2)
let triangles=0
for(const g of groups){
 const hp=g.root.name.startsWith('HIFA')
 const [,,X,Z,angle]=sites.find(a=>a[0]===(hp?3718769978:4786179738))
 const c=Math.cos(angle),s=Math.sin(angle)
 const door=hp?-27.45:14.46,front=hp?33.6:-1.58
 const pad=hp?-7:18
 tick(g.x,g.z,0)
 assert(g.root.visible&&g.root.userData.live)
 assert.equal(groups.filter(q=>q.root.visible).length,1)
 assert(g.root.children.length<=8)
 const signs=g.root.children.find(o=>o.material.name==='centre-sign')
 assert(signs.material.map.image.width===512&&signs.material.map.image.height===256)
 assert.equal(signs.geometry.index.count/6,hp?16:10,'missing sign')
 const local=(x,z)=>[(x-X)*c+(z-Z)*s,(z-Z)*c-(x-X)*s]
 for(const [x,z,r] of D.circles){
  const [u,v]=local(x,z)
  if(Math.abs(u)>100)continue
  assert(Math.abs(door-u)>1+r&&Math.abs(v-front)<1)
 }
 const p=new T.Vector3()
 let low=Infinity,high=-Infinity
 for(const mesh of g.root.children){
  triangles+=mesh.geometry.index.count/3
  const pos=mesh.geometry.attributes.position
  for(let i=0;i<pos.count;i++){
   p.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld)
   const [u,v]=local(p.x,p.z),h=p.y-pad
   high=Math.max(high,h);low=Math.min(low,h)
   assert(Number.isFinite(u+v+h))
   assert(Math.abs(u-door)>1||Math.abs(v-front)>2||h>3,'door obstructed')
   if(h<2.5&&(!hp||u> -40))assert(Math.abs(v-front)<1.2,'object in traffic')
  }
 }
 assert(low>-.1&&low<.32&&high>5&&high<6.1,'wrong station datum')
 tick(g.x,g.z,151);assert(!g.root.visible)
}
assert(triangles>1500&&triangles<16000)
console.log('PASS both forecourts, mapped orientation and height, shop and pump access, near-only detail:',triangles,'triangles')
