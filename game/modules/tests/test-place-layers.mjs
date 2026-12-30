import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {stays} from './engine/live-rules.js'
import {placeLayers} from './place-layers.js'
import {pathMesh,sites} from './place-layout.js'
import {parkFields} from './culture.js'
import './konjuh-park.js'

const D=JSON.parse(readFileSync('../Assets/Street/world.json'))
const ground=(x,z)=>{
 const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v)
 const r=k=>D.grid[k][i]*(1-u+i)+D.grid[k][i+1]*(u-i)
 return r(j)*(1-v+j)+r(j+1)*(v-j)
}
const scene=new T.Scene(),city={T,scene,D,ground}
const root=placeLayers(city)
assert.equal(root,placeLayers(city))
assert.equal(scene.children.length,2)
const school=scene.children.find(q=>q.name.startsWith('Druga osnovna škola'))
assert.ok(school)
assert.equal(root.children.filter(o=>o.name.startsWith('Ciljuge · hala ')).length,sites.length)
assert.equal(sites.length,11)
const read=prefix=>root.children.find(q=>q.name.startsWith(prefix))
for(const name of ['Hotel Konjuh','Markanova stanica','Media Sky','Trg veterana policije','BM Centar','Park Konjuh','Ciljuge · servisna'])assert.ok(read(name),name)
let instances=0,calls=0
scene.updateMatrixWorld(true)
const mat=new T.Matrix4()
scene.traverse(o=>{
 if(!o.isMesh)return
 assert.ok(stays(o),'must survive the late lighting sweep: '+o.name)
 calls++
 for(const a of Object.values(o.geometry.attributes))assert.ok(a.array.every(Number.isFinite),o.name)
 if(o.isInstancedMesh){
  instances+=o.count
  for(let i=0;i<o.count;i++){
   o.getMatrixAt(i,mat)
   assert.ok(mat.elements.every(Number.isFinite)&&mat.determinant()>0,o.name+' '+i)
  }
 }
})
assert.ok(calls<50 && instances<5500,'bound static geometry cost')
// All path triangles are walkable, consistently wound and connected by edges.
const {coords,faces,rings}=pathMesh,owners=new Map(),adj=[]
const p=coords.map(([x,z])=>[x/100,z/100-600])
for(let i=0;i<faces.length;i+=3){
 const t=faces.slice(i,i+3),[[x,z],[u,v],[a,b]]=t.map(j=>p[j])
 assert.ok((u-x)*(b-z)-(v-z)*(a-x)<0,'flipped or degenerate path triangle')
 const X=(x+u+a)/3,Z=(z+v+b)/3
 for(const {x,z,w,d,a} of Object.values(parkFields)){
  const du=(X-x)*Math.cos(a)+(Z-z)*Math.sin(a),dv=(Z-z)*Math.cos(a)-(X-x)*Math.sin(a)
  assert.ok(Math.abs(du)>w||Math.abs(dv)>d,'path overlaps sports surface')
 }
 const j=adj.length;adj.push([])
 for(let k=0;k<3;k++){
  const A=t[k],B=t[(k+1)%3],key=Math.min(A,B)*65536+Math.max(A,B)
  if(owners.has(key)){const q=owners.get(key);adj[q].push(j);adj[j].push(q)}
  else owners.set(key,j)
 }
}
const seen=new Set([0])
for(const i of seen)for(const j of adj[i])seen.add(j)
assert.equal(seen.size,faces.length/3,'isolated path')
assert.ok(rings.every(r=>r[0]===r.at(-1)),'gap in path edging')
// Rays from the roadside through the former open gable at BM.
const az=Math.atan2(13.5,5.9),C=Math.cos(az),S=Math.sin(az)
for(const level of [.42,2.6,5.8])for(const u of [.51,1.85,5,10,20,28.88]){
 const pt=new T.Vector3(475.1+C*u+S*21,ground(475,-120)+level,-120.4+S*u-C*21)
 const ray=new T.Raycaster(pt,new T.Vector3(S,0,-C),0,2.5)
 assert.ok(ray.intersectObject(read('BM Centar'),true).length,'unsealed gable '+u+','+level)
}
const alt=placeLayers({...city,scene:new T.Scene(),historicHotel:true})
assert.ok(!alt.children.some(o=>o.name.startsWith('Hotel Konjuh')),'modern construction on historic hotel')
console.log({instances,calls,connectedPathTriangles:seen.size,industrialSites:sites.length})
