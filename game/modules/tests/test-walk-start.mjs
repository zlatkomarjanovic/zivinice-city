// Node-only checks against the actual Blender export.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {prepareWalkStart,walkStart} from './walk-start.js'
const asset=name=>readFileSync(new URL('../Assets/Street/'+name,import.meta.url))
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
 if(s.center.x-s.radius>215||s.center.x+s.radius<115||s.center.z-s.radius>135||s.center.z+s.radius<15)continue
 mats[key]??=new T.MeshBasicMaterial()
 const m=new T.Mesh(g,mats[key])
 chunks.push([m,s])
 if(['road','path','millYellow','kiln'].includes(key))saved.push([pos,pos.slice()])
}


const previous=D.blocks.length
const entry=prepareWalkStart(D,homes,corridor)
assert.equal(prepareWalkStart(D,homes,corridor),entry)
assert.equal(entry.records.length,7)
for(const index of entry.index)for(const [x,z] of D.blocks[index][0]){
 for(const i of [21,22,82,1025]){
  const [,w,p]=D.roads[i]
  for(let j=1;j<p.length;j++){
   const [x0,z0]=p[j-1],dx=p[j][0]-x0,dz=p[j][1]-z0
   const t=Math.min(1,Math.max(0,((x-x0)*dx+(z-z0)*dz)/(dx*dx+dz*dz||1)))
   assert(Math.hypot(x-x0-dx*t,z-z0-dz*t)>w*.5+.35,'Road '+i+' at block '+index)
  }
 }
}
assert.equal(D.blocks.length,previous)
for(const row of homes.links)assert(!entry.index.has(row[0]))
const city={T,D,chunks,ground,mats,scene}
const text=[]
globalThis.document={createElement:()=>({getContext:()=>({
 fillText:(s)=>text.push(s),translate(){},scale(){},save(){},restore(){},fillRect(){}
})})}
const site=walkStart(city)
assert(site.paved(120.998,26.357),'shop forecourt at 01:36')
assert(!site.paved(124.91,14.59),'road centre stays clear')
delete globalThis.document
assert.equal(walkStart(city),site)
console.log({hidden:site.hidden,count:site.count,boards:text.length})
assert(site.hidden>100)
assert(text.includes('TEHNO SHOP')&&text.includes('ASA BANKA')&&text.includes('SKYTEC'))
for(const [a,b] of saved)assert.deepEqual(a,b)
function nearBlock(x,z){
 for(const [poly,id] of D.blocks){
  if(D.openSites.includes(id))continue
  let inside=false
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
   const [a,b]=poly[i],[u,v]=poly[j],dx=u-a,dz=v-b
   const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
   if((x-a-t*dx)**2+(z-b-t*dz)**2<.48**2)return id
   if((b>z)!==(v>z)&&x<(u-a)*(z-b)/(v-b)+a)inside=!inside
  }
  if(inside)return id
 }
 return null
}

const [[name,x,z,yaw,tilt]]=site.places
assert.equal(nearBlock(x,z),null)
site.tick(x,z,0)
scene.updateMatrixWorld(true)
let parts=0
scene.traverse(o=>{
 if(o.geometry)for(const a of Object.values(o.geometry.attributes))assert(a.array.every(Number.isFinite))
 if(o.instanceMatrix){
  assert(o.instanceMatrix.array.every(Number.isFinite))
  parts+=o.count
 }
})

assert(site.paved(x,z))
const eye=new T.Vector3(x,ground(x,z)+site.height(x,z)+1.67,z)
const root=scene.getObjectByName('Paše Gogića · Alije Izetbegovića')
const ray=new T.Raycaster(eye,new T.Vector3(Math.sin(yaw),Math.tan(tilt),-Math.cos(yaw)).normalize())
const hits=ray.intersectObject(root,true)
assert(hits[0].distance>9&&hits[0].distance<21,hits[0].distance)
for(const [x,z] of [[174.65,101.25],[174.4,101],[167.3,90.5],[152.5,68],[141.5,51.3],[125.9,27.8]]){
 assert.equal(nearBlock(x,z),null,[x,z].join(','))
}
const signs=scene.getObjectByName('Izlozi · natpisi')
for(const name of ['TEHNO SHOP','VOĆE   POVRĆE']){
 const position=text.indexOf(name)
 const ctr=new T.Vector3()
 for(let j=0;j<6;j++)ctr.add(new T.Vector3().fromBufferAttribute(signs.geometry.attributes.position,position*6+j))
 const target=ctr.divideScalar(6)
 ray.set(eye,target.sub(eye).normalize())
 const hits=ray.intersectObject(root,true)
 assert.equal(hits[0].object.name,signs.name,name)
}
assert.equal(parts,site.count)
site.tick(0,-700,0)
assert.equal(root.visible,false)
console.log('PASS',name)
