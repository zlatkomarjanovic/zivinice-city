import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {prepareCulture,lobby,hallPoint} from './culture.js'
import {parkLayout} from './park-layout.js'

const D=JSON.parse(readFileSync('../Assets/Street/world.json','utf8'))
const scene=new T.Scene()
const ground=(x,z)=>{
 const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
 const at=r=>(1-a)*D.grid[r][i]+a*D.grid[r][i+1]
 return (1-b)*at(j)+b*at(j+1)
}
prepareCulture(D)
const city={D,T,scene,chunks:[],ground,tex:{},mats:{}}

const park=parkLayout(city)
const court=(u,v)=>[-167.55+Math.cos(.585)*u-Math.sin(.585)*v,-683.49+Math.sin(.585)*u+Math.cos(.585)*v]
scene.updateMatrixWorld(true)

// Test the visible surface, not only the painter's footprints.
const bed=scene.children[0].children[0]
const occ=bed.material[0].aoMap
assert(occ?.channel===1&&bed.material.every(m=>m.aoMap===occ),'shared ground AO')
assert.equal(occ.image.data.length,414*528)
const sky=(u,v)=>occ.image.data[Math.floor((u+56)*3)+414*Math.floor((v+111)*3)]
// Locate the backing, mat and canopy from the actual storefront plane.
const atDoor=d=>sky(...lobby(0,d))
assert(atDoor(.35)<120&&atDoor(1.42)>atDoor(.35)&&atDoor(1.42)<atDoor(3.1),'porch contact gradient')
assert(sky(25.87,-60.82)<210&&sky(27,-65.5)>245,'occlusion at bench / open lawn')
const ring=D.blocks.find(p=>p[1]===238953628)[0]
for(const [i,x] of [[4,5.972],[5,-5.972]]){
 const [a,b]=court(...lobby(x,.481))
 assert(Math.hypot(a-ring[i][0],b-ring[i][1])<.012,'entrance reveal misses footprint')
}
const uv=bed.geometry.getAttribute('uv1'),pos=bed.geometry.getAttribute('position')
for(let i=0;i<uv.count;i+=37){
 const [x,z]=court(uv.getX(i)*138-56,uv.getY(i)*176-111)
 assert(Math.hypot(x-pos.getX(i),z-pos.getZ(i))<.0002,'park map projection')
}
// Check the actual material group and geometry at the previously split
// slabs, the planted bends, and both sides of the vehicle access.
for(const [kind,sites] of Object.entries({
 grass:[[22.07,16.8],[17.89,-89.12],[29.42,-66.42],[32.57,-14.48],[28.04,-41.03]],
 road:[[23.42,12.88],[19.32,17.11],[14.6,16.32],[11.34,12.67]],
 paved:[[15.77,-65.5],[28.11,-55.8],[29.1,-33.25],[7.05,13.82],[11.04,-51.59],[39.05,-40.11],[20.1,-70.1],[23,-55.3],[8.23,-75.1]]
})){
 for(const [u,v] of sites){
  const [x,z]=court(u,v),g=ground(x,z)
  const hits=new T.Raycaster(new T.Vector3(x,g+.6,z),new T.Vector3(0,-1,0),0,.62).intersectObject(bed)
  assert.equal(hits.length,1,'overlapping ground or void at '+[u,v])
  assert.equal(bed.material[hits[0].face.materialIndex].userData.cityFinish,kind,'ground material at '+[u,v])
  assert(Math.abs(hits[0].point.y-g-park.height(x,z))<.015,'grounding at '+[u,v])
 }
}
// Sweep from the long red wall to the original pavers and around the annex.
for(let u=-27.4;u<=32.45;u+=.372)for(let v=12.3;v<16.14;v+=.131){
 const [x,z]=court(...hallPoint(u,v)),g=ground(x,z)
 const hits=new T.Raycaster(new T.Vector3(x,g+.6,z),new T.Vector3(0,-1,0),0,.62).intersectObject(bed)
 assert.equal(hits.length,1,'gap or overlap at hall '+[u,v])
 const hit=hits[0]
 assert.equal(bed.material[hit.face.materialIndex].userData.cityFinish,'paved','hall '+[u,v])
 assert(Math.abs(hit.point.y-g-.184)<.015,'step at hall '+[u,v])
 const [px,pz]=hallPoint(u,v)
 assert(Math.abs(hit.uv.x*2.85-px)<.001&&Math.abs(hit.uv.y*2.85-pz)<.001,'paver seam '+[u,v])
}
for(const [x,z,yaw] of park.cars)for(const u of [-1,0,1])for(const v of [-2.21,2.21]){
 const X=x+u*Math.cos(yaw)-v*Math.sin(yaw),Z=z+u*Math.sin(yaw)+v*Math.cos(yaw)
 assert(!park.turf(X,Z),'parking over a planted divider at '+[X,Z])
}
const sample=(x,z)=>new T.Raycaster(new T.Vector3(x,ground(x,z)+.35,z),new T.Vector3(0,-1,0),0,.45)
 .intersectObject(bed)[0]?.point.y-ground(x,z)
let n=0
for(const id of [256,257,258]){
 const P=D.roads[id][2]
 for(let i=1;i<P.length;i++){
  const [x,z]=P[i-1],[u,v]=P[i],len=Math.hypot(u-x,v-z)
  for(let j=.5;j<len;j+=4.5)for(const k of [-1.69,0,1.69]){
   const X=x+((u-x)*j-(v-z)*k)/len,Z=z+((v-z)*j+(u-x)*k)/len,h=sample(X,Z)
   if(id===256&&(X< -192||Z< -795))continue
   assert(h>.075&&h<.132,'road subgrade covered or missing '+[id,X,Z,h])
   n++
  }
 }
}
for(const [u,v] of [[39.25,-47.76],[39.25,-43],[39.25,-39],[35.25,-33.25],[43.25,-33.25],[38.25,-29.4],[39.25,-36.25],[26.4,-42.3],[28.6,-55.5]]){
 const point=court(u,v),h=sample(...point)
 assert((v===-47.76?Math.abs(h-park.height(...point))<.003&&h>.1:h>.144)&&park.paved(...point),'missing saw walk '+[u,v,h])
}
// Sweep both sides of the hall access from the northern bend to
// the intersection, including the tapered landing at the crossing.
const [a,b]=D.roads[256][2].slice(8,10),len=Math.hypot(b[0]-a[0],b[1]-a[1])
const dx=(b[0]-a[0])/len,dz=(b[1]-a[1])/len
let checks=0
for(const d of [-2.63,-1.96,1.96,2.63])for(let i=.25;i<len-2;i+=.25){
 const x=a[0]+dx*i-dz*d,z=a[1]+dz*i+dx*d
 const h=sample(x,z)
 assert(h>.129&&h<.19&&park.paved(x,z)&&park.turf(x,z)===0,'sidewalk discontinuity '+[d,i,h])
 assert(Math.abs(h-park.height(x,z))<.014,'sidewalk collision '+[d,i,h,park.height(x,z)])
 checks++
}
for(const p of [[13.48,-39.37],[29.42,-66.42],[36.62,-16.14]]){
 const w=court(...p)
 assert(park.turf(...w)>.11&&Math.abs(park.turf(...w)-sample(...w))<.004,'raised grass '+p)
}
assert.equal(park.turf(...court(36.87,-10.84)),0,'grass through footpath')
// A single top face should remain at each join, even on sloping ground.
let joints=0
for(const [[a,b],[u,v]] of [
 [[13.96,-65.629],[23.22,-66.008]],
 [[29.67,-87.31],[32.14,-103.74]],
 [[33.6,-86.54],[70.87,-81.94]],
 [[37.48,-71.54],[41.63,-73.86]],
 [[70.49,-35.04],[73.13,-10.76]],
 [[39.21,-47.76],[39.23,-33.2]],
 [[24.42,-55.49],[31.11,-55.48]],
 [[22.93,-49.68],[23.61,-41.19]]
]){
 for(let j=0;j<34;j++){
  const t=(j+.37)/34,[x,z]=court(a+(u-a)*t,b+(v-b)*t),g=ground(x,z)
  const hits=new T.Raycaster(new T.Vector3(x,g+.54,z),new T.Vector3(0,-1,0),0,.52)
   .intersectObject(bed).filter(hit=>hit.point.y-g>.1&&Math.abs(hit.face.normal.y)>.8)
  assert.equal(hits.length,1,'gap or overlapping top surface '+[a,b,j])
  assert(park.paved(x,z)&&!park.turf(x,z),'incorrect land use '+[a,b,j])
  assert(Math.abs(hits[0].point.y-g-park.height(x,z))<.033,'incorrect support '+[a,b,j])
  joints++
 }
}
console.log('PASS',joints,'single-surface joints')
console.log('PASS',checks,'hall sidewalk probes')
console.log('PASS',n,'clear lane samples, 9 paved approach probes and',bed.geometry.attributes.position.count/3,'triangles')
