// Real street network and measured shop frame. No renderer or asset writes.
import assert from 'node:assert/strict'
import * as T from 'three'
import {town} from './traffic.mjs'
import {markanovaPoint as map,shopStreet} from './shop-street.js'
import {driveSheet} from './kerb-cars.js'
const {lanes,graph,D}=town()
const links=new Map()
for(const l of graph.lanes){
 if(!l.side)continue
 assert(l.one&&!l.back&&l.w>=6.2)
 assert(!l.from.ring&&!l.to.ring&&!l.dead)
 assert(l.into.length&&l.out.length,'a through lane must be usable')
 if(!links.has(l.link))links.set(l.link,[])
 links.get(l.link).push(l)
 for(const m of l.out){
  if(Math.abs(m.turn)<.62&&m.to.side)assert.equal(l.side,m.to.side,'weave at junction')
  if(Math.abs(m.turn)>=.62)assert.equal(Math.sign(m.turn),l.side,'turn across neighbour')
 }
}
for(const street of ['Maršala Tita','Alije Izetbegovića'])assert([...links.keys()].some(l=>l.name===street))
for(const [link,pair] of links){
 assert.equal(pair.length,2)
 const [a,b]=pair
 assert.equal(a.side,-b.side)
 for(const s of [.1,.5,.95]){
  const i=Math.round(a.n*s),j=Math.round(b.n*s)
  const gap=Math.hypot(a.x[i]-b.x[j],a.z[i]-b.z[j])
  assert(gap>2.65&&gap<link.w-2,'separate lanes within asphalt')
 }
}
const alije=graph.lanes.filter(l=>l.name==='Alije Izetbegovića')
assert(alije.length>=18)
for(const l of alije)assert(l.one&&!l.back&&links.get(l.link)?.length===2)
const west=graph.lanes.filter(l=>l.name==='Oslobođenja'&&l.ways.includes(70))
assert(west.length&&west.every(l=>l.one&&!l.back&&!l.dead&&l.into.length&&l.out.length))
assert(graph.lanes.some(l=>l.name==='Oslobođenja'&&l.ways.includes(13)&&l.back))
const scene=new T.Scene(),ground=(x,z)=>.007*x-.005*z
const s=shopStreet({T,D,scene,ground},lanes)
const root=scene.children[0]
assert(root.userData.live)
s.tick(-517,-824)
assert(root.visible)
const mesh=root.children[0],pos=mesh.geometry.attributes.position
assert(pos.array.every(Number.isFinite))
const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0))
function probe(u,v){
 const [x,z]=map(u,v)
 ray.ray.origin.set(x,ground(x,z)+5,z)
 const hits=ray.intersectObject(mesh)
 assert(hits.length,'gap in path at '+[u,v])
 assert(Math.abs(hits[0].point.y-ground(x,z)-s.height(x,z))<.008,'floor differs from mesh')
}
for(const v of [9.081,17.18,26.14,29.05,39.5]){
 for(let u=-6.8;u<-.25;u+=.18){
  probe(u,v)
  assert(s.walkable(...map(u,v)))
 }
}
for(let v=-2;v<52;v+=.35)probe(-4.2,v)
for(let u=-5;u<39;u+=.38)probe(u,-2.33)
for(const id of [210,878]){
 const [,,points]=lanes[id]
 for(let i=1;i<points.length;i++){
  const [x,z]=points[i-1],[a,b]=points[i]
  for(let t=0;t<1;t+=.01)assert(!s.paved(x+(a-x)*t,z+(b-z)*t),'apron in road')
 }
}
assert(s.cars.length>=3)
for(const [x,z,yaw] of s.cars){
 assert(!s.walkable(x,z))
 for(const side of [-1,1])for(const end of [-2.24,2.24]){
  assert(s.paved(x+end*Math.sin(yaw)+side*Math.cos(yaw),z-end*Math.cos(yaw)+side*Math.sin(yaw)),'parked over grass')
 }
}
const bosna=scene.children.find(q=>q.name.endsWith('Pekara Bosna'))
assert(bosna?.userData.live)
s.tick(-383,-490)
assert(bosna.visible)
for(let u=-14;u<19;u+=.5){
 const x=-382.86+u*Math.cos(2.13)+Math.sin(2.13),z=-490.46-u*Math.sin(2.13)+Math.cos(2.13)
 assert(s.walkable(x,z))
 ray.ray.origin.set(x,ground(x,z)+5,z)
 const [hit]=ray.intersectObject(bosna.children[0])
 assert(hit&&Math.abs(hit.point.y-ground(x,z)-s.height(x,z))<.008)
}
s.tick(500,200)
assert(!root.visible&&!bosna.visible)
const {position:p}=driveSheet([[0,0,1,0,1.36,true]],()=>0)
const xs=p.filter((_,i)=>i%3===0),zs=p.filter((_,i)=>i%3===2)
assert(Math.min(...xs)<-1.36&&Math.max(...xs)>1.1)
assert(Math.max(...zs)-Math.min(...zs)>5.3)
for(let i=0;i<p.length;i+=9){
 const [a,b,c]=[0,3,6].map(k=>new T.Vector3().fromArray(p,i+k))
 assert(b.sub(a).cross(c.sub(a)).y>0,'ground must face upwards')
}
console.log('PASS',links.size,'dual one-way links,',s.cars.length,'parked cars, walked shop fronts, heights and parking surfaces')
