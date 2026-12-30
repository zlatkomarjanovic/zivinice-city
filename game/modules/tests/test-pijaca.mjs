// Node-only checks against the actual Blender export.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {preparePijaca,pijaca} from './pijaca.js'
const asset=name=>readFileSync('../Assets/Street/'+name)
const load=name=>JSON.parse(asset(name+'.json'))
const D=load('world'),homes=load('homes-graded'),corridor=load('corridor-graded')
const raw=asset('mesh.bin'),scene=new T.Scene(),mats={},chunks=[]
function ground(x,z){
 const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v)
 const row=r=>D.grid[r][i]*(1-u+i)+D.grid[r][i+1]*(u-i)
 return row(j)*(1-v+j)+row(j+1)*(v-j)
}
let cursor=0
const saved=[]
for(const [key,n,type] of D.parts){
 const start=cursor;cursor+=n
 if(type||(!key.startsWith('stucco')&&!['blue','pink','ivory','white','cream','apricot','flat','metal','silver','vitrine','sand','wood','charcoal','tile','rust','workshop','trim','glass','road','path','stone','orangeTile','joinery','firedBrick','bark','canopy','foliage'].includes(key)))continue
 const g=new T.BufferGeometry(),pos=new Float32Array(n*3)
 for(let j=0;j<n;j++)for(let m=0;m<3;m++)pos[j*3+m]=raw.readInt32LE((start+j)*16+m*4)/1000
 g.setAttribute('position',new T.BufferAttribute(pos,3))
 g.computeBoundingSphere()
 const s=g.boundingSphere
 if(s.center.x-s.radius>215||s.center.x+s.radius<63||s.center.z-s.radius>135||s.center.z+s.radius<15)continue
 mats[key]??=new T.MeshBasicMaterial()
 const m=new T.Mesh(g,mats[key])
 chunks.push([m,s])
 if(['road','path','millYellow','kiln'].includes(key))saved.push([pos,pos.slice()])
}



globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){},strokeRect(){}})})}
const ids=D.blocks.map(q=>q[1]),first=D.circles.length
const old=preparePijaca(D,homes,corridor)
assert.equal(old.indices.size,4)
assert.equal(old,preparePijaca(D,homes,corridor))
assert.deepEqual(ids,D.blocks.map(q=>q[1]))
const t=performance.now(),city={T,D,scene,chunks,mats,tex:{},ground}
const api=pijaca(city),ms=performance.now()-t
assert.equal(api,pijaca(city))
assert.equal(api.stalls.length,40)
assert(api.hidden>80)
for(const [pos,before] of saved)assert.deepEqual(pos,before)
const centre=[116.905,90.55],a=Math.atan2(-23.99,48.44),C=Math.cos(a),S=Math.sin(a)
const grid=(u,v)=>[centre[0]+C*u-S*v,centre[1]+S*u+C*v]
const buildings=D.blocks.filter(([points])=>points.some(([x,z])=>Math.hypot(x-centre[0],z-centre[1])<70))
let clearance=Infinity
function clear(x,z){
 let dist=Infinity
 for(const [a,b,r] of D.circles)dist=Math.min(dist,Math.hypot(a-x,b-z)-r)
 for(const [points] of buildings){
  let inside=false
  for(let i=0,j=points.length-1;i<points.length;j=i++){
   const [a,b]=points[i],[u,v]=points[j],dx=u-a,dz=v-b
   const t=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
   dist=Math.min(dist,Math.hypot(x-a-t*dx,z-b-t*dz))
   if((b>z)!==(v>z)&&x<a+(u-a)*(z-b)/(v-b))inside=!inside
  }
  assert(!inside)
 }
 clearance=Math.min(clearance,dist)
 assert(dist>.515,x+','+z+' clearance '+dist)
 assert.equal(api.height(x,z),.208)
}
for(const [name,x,z,yaw] of [D.places[5],...api.places]){
 assert(name&&[x,z,yaw].every(Number.isFinite))
 clear(x,z)
}
for(let i=-210;i<=210;i++){
 for(const v of [-10,0,10])clear(...grid(i*.1,v))
 if(Math.abs(i)<=200)for(const u of [-21,0,21])clear(...grid(u,i*.1))
}
for(const p of api.stalls)clear(...p)
let count=0,tri=0
const root=scene.children.at(-1)
for(const m of root.children){
 const n=m.count||1
 count+=n
 tri+=n*(m.geometry.index?.count||m.geometry.attributes.position.count)/3
 for(const attr of Object.values(m.geometry.attributes))assert(attr.array.every(Number.isFinite))
 if(m.instanceMatrix)assert(m.instanceMatrix.array.every(Number.isFinite))
}
api.tick(...centre,1.7)
assert(root.visible)
api.tick(710,820,1.7)
assert(!root.visible)
console.log({ms,clearance,hidden:api.hidden,instances:count,tri,colliders:D.circles.length-first,draws:root.children.length,places:[D.places[5],...api.places]})
