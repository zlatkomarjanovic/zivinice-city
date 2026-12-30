import {readFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {schools,prepareSchools} from './schools.js'
import {prepareWalkSchool} from './walk-school.js'
import {place,inside} from './school-kit.js'
import {frame} from './school-block.js'
import {oskova} from './mobility.js'
import {streetCut} from './highway.js'
import {unpack} from './engine/tile-worker.js'
import {forTile,editTile} from './engine/edit-tile.js'
import {districtEdits} from './engine/district-edits.js'
const D=JSON.parse(readFileSync('../Assets/Street/world.json'))
const ground=(x,z)=>{
 const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
 const row=k=>(1-a)*D.grid[k][i]+a*D.grid[k][i+1]
 return (1-b)*row(j)+b*row(j+1)+oskova(x,z)+streetCut(x,z)
}
const at=(s,t)=>place(frame,s,t)
globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){},strokeRect(){},clearRect(){}})})}
prepareSchools(D);prepareWalkSchool(D)
const scene=new T.Scene(),campus=schools({D,T,scene,ground,chunks:[],tex:{},mats:{}})
scene.updateMatrixWorld(true)
const local=D.blocks.filter(([p,id])=>!D.openSites.includes(id)&&p.some(([x,z])=>x>-510&&x<-334&&z>-796&&z<-678))
const circle=D.circles.filter(([x,z])=>x>-510&&x<-334&&z>-796&&z<-678)
const line=[
 [[19.4,33.56],[19.4,10.2],[6.84,10.2],[6.84,4.7],[5.99,3.8],[5.99,-3.8]],
 [[72.8,11.72],[89.1,11.72]],
 [[-23.7,-4.95],[-23.7,-15.2],[-16,-15.2]],
 [[23.2,-23.4],[23.2,-18.3]]
]
let samples=0
for(const path of line){
 let prev
 for(let i=1;i<path.length;i++){
  const [a,b]=path[i-1],[c,d]=path[i],steps=Math.ceil(Math.hypot(c-a,d-b)*10)
  for(let j=0;j<=steps;j++){
   const s=a+(c-a)*j/steps,t=b+(d-b)*j/steps,[x,z]=at(s,t),h=campus.height(x,z)
   assert(h>0,'missing paving at '+[s,t])
   const y=ground(x,z)+h
   if(prev!==undefined)assert(Math.abs(y-prev)<.18,'step over 18 cm at '+[s,t])
   prev=y
   for(const [p,id] of local){
    assert(!inside(p,x,z),'inside '+id+' at '+[s,t])
    for(let k=0;k<p.length;k++){
     const [a,b]=p[k],[c,d]=p[(k+1)%p.length],u=c-a,v=d-b,r=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)))
     assert((x-a-r*u)**2+(z-b-r*v)**2>=.23,'too close to '+id+' at '+[s,t])
    }
   }
   for(const [a,b,r] of circle)assert(Math.hypot(x-a,z-b)>r+.48,'post at '+[s,t])
   samples++
  }
 }
}
const root=scene.getObjectByName('Prva · prilazi i predvorje')
assert(root.userData.live)
const lamp=root.getObjectByName('Prva ulazi · lamp'),wash=root.getObjectByName('Prva ulazi · wash')
campus.tick(-454,-744,0,0);assert(!wash.visible&&lamp.material.emissiveIntensity===0)
campus.tick(-454,-744,0,1);assert(wash.visible&&lamp.material.emissiveIntensity>1)
const cast=(a,b,h)=>{
 const v=q=>{const [x,z]=at(...q);return new T.Vector3(x,ground(x,z)+campus.height(x,z)+h,z)}
 const A=v(a),B=v(b)
 return new T.Raycaster(A,B.clone().sub(A).normalize(),.01,A.distanceTo(B))
}
const portal=cast([5.99,2],[5.99,-3.4],1.5),gate=cast([74.8,11.78],[84,11.78],.8)
for(const r of [portal,gate])assert.equal(r.intersectObjects(scene.children,true)[0]?.object.name,undefined)
assert(cast([25,-21],[25,-16.8],1.25).intersectObject(root,true).some(q=>q.object.name.endsWith('glass')))
// Crossing the old lot cut must not expose the terrain under the lane.
for(let d=2.2;d<=6.8;d+=.24)for(const side of [-2,-1,0,1,2]){
 const x=-346.08+.53735*d+.84336*side,z=-777.71-.84336*d+.53735*side
 const ray=new T.Raycaster(new T.Vector3(x,9,z),new T.Vector3(0,-1,0))
 assert(ray.intersectObject(root,true).some(q=>q.object.name.endsWith('asphalt')&&Math.abs(q.point.y-ground(x,z)-.156)<.013))
}
// Independent positions along the front face of the yellow fence, including
// the former wedge where the final gate bend outran the old concrete apron.
const slab=root.getObjectByName('Prva ulazi · slab')
let flareChecks=0
for(const [s,start,end] of [[-6,29.48,34.98],[4.1,29.5,33.78],[16.3,29.5,33.2],[19.3,29.5,33.48],
 [24.6,31.16,34.24],[25.35,32.46,34.42],[25.8,33.25,34.53],[26.35,34.04,34.66],
 [26.8,34.32,34.76],[27.4,34.63,34.88],[27.65,34.76,34.96],[59.5,49.86,51.14]]){
 for(let i=0;i<=10;i++){
  const t=start+(end-start)*i/10,[x,z]=at(s,t)
  const ray=new T.Raycaster(new T.Vector3(x,ground(x,z)+.46,z),new T.Vector3(0,-1,0))
  const hit=ray.intersectObject(slab)[0]
  assert(hit&&campus.paved(x,z),'open verge at '+[s,t])
  assert(Math.abs(hit.point.y-ground(x,z)-campus.height(x,z))<.012,'height discontinuity at '+[s,t])
  flareChecks++
 }
}
console.log('Covered school verge, slab and walk checks',flareChecks)
const dir='../Assets/Cooked/city/'
if(existsSync(dir+'city.json')&&JSON.parse(readFileSync(dir+'city.json')).source.hash===districtEdits.cook){
 for(const [i,r] of [[-4,portal],[-3,gate]]){
  const tile=await unpack(readFileSync(dir+'0/'+i+'_-6.zt'))
  const p=new Uint16Array(tile.vertex),ix=tile.wide?new Uint32Array(tile.index):new Uint16Array(tile.index)
  const geo=new T.BufferGeometry(),pts=new Float32Array(p.length/4)
  for(let j=0;j<p.length;j+=12)for(let k=0;k<3;k++)pts[j/4+k]=tile.base[k]+p[j+k]*(k===1?tile.stepY:tile.step)
  geo.setAttribute('position',new T.BufferAttribute(pts,3));geo.setIndex(new T.BufferAttribute(ix,1))
  const obj=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide}))
  assert(r.intersectObject(obj).length,'baseline obstruction absent in tile '+i)
  editTile(tile,forTile(districtEdits,tile))
  assert.equal(r.intersectObject(obj).length,0,'cooked geometry blocking passage in tile '+i)
  // At these samples the old lawn ends and the original sidewalk begins.
  // Walk geometry must overlap actual paving at both sides of the flare.
  if(i===-4)for(const [s,t] of [[-8,36.28],[4.1,33.94],[17.3,33.5],[19.4,33.69],[22,34],[24,34.36],[25.9,34.65],[26.6,34.81],[27.69,35.06],[59.5,51.32]]){
   const [x,z]=at(s,t)
   const ray=new T.Raycaster(new T.Vector3(x,7.5,z),new T.Vector3(0,-1,0))
   const original=ray.intersectObject(obj)[0]
   assert.equal(p[original.face.a*12+3],445,'expected original sidewalk at '+[s,t])
   assert(ray.intersectObject(root,true).some(h=>h.object.name.endsWith('slab')&&Math.abs(h.point.y-original.point.y)<.02),'seam with sidewalk at '+[s,t])
  }
 }
 console.log('Checked actual production entrance tiles with and without cuts')
}
console.log('PASS',samples,'walking samples, portal, passage, staff glass and lighting')
