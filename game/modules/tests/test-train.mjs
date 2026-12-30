// Guards the train, the track and the level crossings: files of the kit, wheels on the rail
// head all along the line, levels of detail, trainAt, crossing furniture, budgets.
import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
import * as T from 'three'
import {full} from './geo-state.mjs'
import {railDetail} from './rail.js'
import {CONSIST,railHead,RAIL_HEAD,ROAD_HEAD,DECK_HEAD,showLevel} from './train-model.js'

// ---- the files --------------------------------------------------------------------------
function glb(name){
 const f='../Assets/Kit/'+name+'.glb',b=readFileSync(f),json=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString())
 const levels=[0,1,2].map(i=>{
  let tris=0;const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9]
  const walk=n=>{
   const node=json.nodes[n]
   for(const p of node.mesh===undefined?[]:json.meshes[node.mesh].primitives){
    const a=json.accessors[p.attributes.POSITION]
    tris+=json.accessors[p.indices].count/3
    a.min.forEach((v,k)=>{lo[k]=Math.min(lo[k],v);hi[k]=Math.max(hi[k],a.max[k])})
   }
   ;(node.children||[]).forEach(walk)
  }
  const root=json.nodes.findIndex(n=>n.name==='LOD'+i)
  assert(root>=0,name+' has no LOD'+i);walk(root)
  return {tris,lo,hi}
 })
 return {levels,size:statSync(f).size,materials:json.materials.map(m=>m.name)}
}
const limits={train_661:[60000,18500,3500,9.235,5e6],train_wagon_a:[22000,9000,2800,7.02,2.2e6],train_wagon_b:[17000,7500,2200,5,1.8e6]}
for(const [name,[a,b,c,half,size]] of Object.entries(limits)){
 const g=glb(name)
 g.levels.forEach((l,i)=>{
  assert(l.tris>200&&l.tris<=[a,b,c][i],name+' LOD'+i+' '+l.tris)
  assert(Math.abs(l.hi[0]-half)<.03&&Math.abs(l.lo[0]+half)<.03,name+' LOD'+i+' length '+l.lo[0]+' '+l.hi[0])
  assert(l.lo[1]>-.04&&l.lo[1]<.02,name+' LOD'+i+' does not stand on the rail: '+l.lo[1])
  assert(l.hi[2]<1.6&&l.lo[2]>-1.6&&l.hi[1]<4.8,name+' is too wide or too high')
 })
 assert(g.size<size,name+' '+g.size)
}
for(const name of ['train_crossing_post','train_crossing_house'])assert(glb(name).levels[0].tris<2500)

// ---- the town ---------------------------------------------------------------------------
const {scene,railway:R,ground,span,D,city}=await full()
// The replay stops before the track; app.js lays it with the same call.
const before=new Set(scene.children)
railDetail(city,span)
assert(scene.children.some(o=>!before.has(o)))
assert.equal(CONSIST.length,8)
assert(city.kit.has('train_661'))
const spots=[[-76,240],...R.gates.map(g=>[g.x,g.z]),[440,910],[540,1060],[1800,880]]
scene.updateMatrixWorld(true)
const rails=[]
scene.traverse(o=>{if(o.name==='Rail profiles')rails.push(o)})
assert(rails.length>20)
const ray=new T.Raycaster()
let checked=0,worst=0,deck=0,far=0
const seen=new Set()
for(const [x,z] of spots)for(let t=0;t<R.perPass;t+=2.9){
 R.tick(x,z,0,t)
 for(const train of R.trains)for(const car of train.cars){
  if(!car.active)continue
  const key=Math.round(car.x/6)+','+Math.round(car.z/6)
  if(seen.has(key))continue
  seen.add(key)
  const lift=span.height(car.x,car.z)
  if(lift>.15)deck++
  if(lift>.01)continue
  // Highest rail under the left wheel.
  ray.set(new T.Vector3(car.x-car.dz*.72,car.y+3,car.z+car.dx*.72),new T.Vector3(0,-1,0));ray.far=6
  const hit=rails.filter(m=>m.boundingSphere.center.distanceTo(ray.ray.origin)<m.boundingSphere.radius+3).flatMap(m=>ray.intersectObject(m,false)).sort((a,b)=>b.point.y-a.point.y)[0]
  if(!hit)continue // inside a road: steel strips of the crossing
  checked++
  const off=Math.abs(hit.point.y-car.y)
  if(off>worst)worst=off
  if(off>.09)far++
 }
}
console.log({checked,worst:+worst.toFixed(3),over9cm:far,deck})
assert(checked>600&&deck>20)
// A stiff car spans a hollow of the terrain near (-1689,-2314), far outside the town.
assert(far<=6&&worst<.5,far+' places where the wheels leave the rail, by up to '+worst)
assert.equal(railHead(0),RAIL_HEAD);assert.equal(railHead(5),DECK_HEAD);assert(Math.abs(railHead(0,1)-ROAD_HEAD)<1e-9)

// ---- one train --------------------------------------------------------------------------
R.callTrain(-76.41,240.31);R.tick(-76.41,240.31,0,12)
const train=R.trains.find(t=>t.cars[0].active&&Math.hypot(t.cars[0].x+76.41,t.cars[0].z-240.31)<20)
assert(train&&train.cars.length===8)
for(let i=1;i<8;i++){
 const a=train.cars[i-1],b=train.cars[i],gap=b.gap-a.gap-a.half-b.half
 assert(Math.abs(gap)<.02,'buffers of '+i+' are '+gap+' m apart')
}
const loco=train.cars[0]
assert.equal(R.trainAt(loco.x,loco.z),loco)
assert.equal(R.trainAt(loco.x-loco.dz*4,loco.z+loco.dx*4),null)
assert(R.blocked(loco.x,loco.z)&&loco.mesh.name==='ŽFBH 661')
for(const c of train.cars)assert.equal(c.mesh.children.filter(p=>p.visible).length,1)
const level=m=>m.children.findIndex(p=>p.visible)
assert.equal(level(loco.mesh),0)
showLevel(loco.mesh,80);assert.equal(level(loco.mesh),1)
showLevel(loco.mesh,500);assert.equal(level(loco.mesh),2)
showLevel(loco.mesh,5);assert.equal(level(loco.mesh),0)

// ---- crossings --------------------------------------------------------------------------
let cabinets=0
for(const g of R.gates){
 assert.equal(g.arms.length,2);assert.equal(g.lights.length,4)
 assert(g.models.length>=2,'crossing without masts')
 if(!g.cabinet)continue
 cabinets++
 for(const [kind,w,p] of D.roads)for(let j=1;j<p.length;j++){
  const [a,b]=p[j-1],[c,d]=p[j],l=(c-a)**2+(d-b)**2||1,t=Math.max(0,Math.min(1,((g.cabinet[0]-a)*(c-a)+(g.cabinet[1]-b)*(d-b))/l))
  assert(Math.hypot(g.cabinet[0]-a-t*(c-a),g.cabinet[1]-b-t*(d-b))>w/2+.7,'cabinet on '+kind)
 }
}
assert(cabinets>=5,'relay cabinets: '+cabinets)

// ---- shapes and budget of the track -------------------------------------------------------
const total={}
const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
scene.traverse(o=>{
 if(!['Sleepers','Rail profiles','Rail fastenings','Loose ballast','Rub tucanika'].includes(o.name))return
 const p=o.geometry.attributes.position,n=o.geometry.index?.count||p.count
 total[o.name]=(total[o.name]||0)+n/3*(o.count||1)
 assert(p.array.every(Number.isFinite))
 if(o.name==='Rub tucanika')for(let i=0;i<p.count;i+=3){
  a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1).sub(a);c.fromBufferAttribute(p,i+2).sub(a)
  assert(b.cross(c).y>=0,'the ballast shoulder is inside out')
 }
})
// A closed skin seen from outside: every face of the rail looks away from its axis.
{
 const p=rails[0].geometry.attributes.position,mid=new T.Vector3()
 let wrong=0
 for(let i=0;i<p.count;i+=3){
  a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1);c.fromBufferAttribute(p,i+2)
  mid.copy(a).add(b).add(c).divideScalar(3)
  const n=b.sub(a).cross(c.sub(a)),z=Math.abs(n.z)>1e-9
  if(z?n.z*mid.z<0:n.x*mid.x<-1e-9)wrong++
 }
 assert.equal(wrong,0,'faces of the rail are inside out')
}
console.log(total)
assert(total.Sleepers<250000&&total['Rail profiles']<250000&&total['Rail fastenings']<200000&&total['Loose ballast']<120000&&total['Rub tucanika']<60000)
// View points for pictures: name, x, z, yaw, pitch. Call the train, look 12 s later.
console.log(R.places.map(p=>[p[0],...p.slice(1).map(v=>+v.toFixed(3))].join(' ')).join('\n'))
console.log('PASS train on the rail head, levels, trainAt, crossings, track budget')
