// Node-only checks against the actual Blender export.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {prepareEast,east} from './east.js'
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
 if(type||!['blue','pink','ivory','white','cream','apricot','flat','metal','silver','vitrine','sand','wood','charcoal','tile','rust','workshop','trim','glass','road','path','millYellow','kiln'].includes(key))continue
 const g=new T.BufferGeometry(),pos=new Float32Array(n*3)
 for(let j=0;j<n;j++)for(let m=0;m<3;m++)pos[j*3+m]=raw.readInt32LE((start+j)*16+m*4)/1000
 g.setAttribute('position',new T.BufferAttribute(pos,3))
 g.computeBoundingSphere()
 const s=g.boundingSphere
 if(s.center.x-s.radius>70||s.center.x+s.radius< -620||s.center.z-s.radius> -145||s.center.z+s.radius< -588)continue
 mats[key]??=new T.MeshBasicMaterial()
 const m=new T.Mesh(g,mats[key])
 chunks.push([m,s])
 if(['road','path','millYellow','kiln'].includes(key))saved.push([pos,pos.slice()])
}

const previous=D.blocks.length
const entry=prepareEast(D,homes,corridor)
assert.equal(prepareEast(D,homes,corridor),entry)
assert.equal(entry.i,648)
assert.equal(D.blocks.length,previous)
const city={T,D,chunks,ground,mats,scene}
const site=east(city)
assert.equal(east(city),site)
assert(site.hidden>=46&&site.hidden<70)
for(const [a,b] of saved)assert.deepEqual(a,b)
const c=Math.cos(-.354),s=Math.sin(-.354)
for(const [x,z] of D.blocks[648][0]){
 const u=(x-203)*c+(z+332)*s
 assert(u>25,'clear of the construction site')
}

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
const eye=new T.Vector3(x,ground(x,z)+1.7,z)
const dir=new T.Vector3(Math.sin(yaw),Math.tan(tilt),-Math.cos(yaw)).normalize()
assert(new T.Raycaster(eye,dir,0,60).intersectObject(scene.children[0],true).length)
assert.equal(site.cars.length,3)
for(const [X,Z,r] of site.cars)for(const a of [-1,1])for(const b of [-1,1]){
 const px=X+.99*a*Math.cos(r)+2.4*b*Math.sin(r),pz=Z+.99*a*Math.sin(r)-2.4*b*Math.cos(r)
 assert.equal(nearBlock(px,pz),null)
 assert.equal(site.height(px,pz),.166)
 assert(site.paved(px,pz))
}
site.tick(-600,-300,0)
assert(scene.children.every(o=>!o.visible))
console.log('PASS east facade, construction clearance, forecourt, three free parking positions, spawn and culling',parts,'instances,',site.hidden,'removed triangles')
