import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {monteBuilding} from './monte.js'
import {monteWalk,cafeGuests,cafeTalk,castTransform} from './court-walk.js'

const D=JSON.parse(readFileSync('../Assets/Street/world.json'))
const ground=(x,z)=>{
 const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
 const at=r=>(1-a)*D.grid[r][i]+a*D.grid[r][i+1]
 return (1-b)*at(j)+b*at(j+1)
}
// No canvas rasterisation is needed to raycast the assembled building.
globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>({addColorStop(){}})})})}
let entry
const {root,tick}=monteBuilding({T,D,ground,scene:new T.Scene(),kit:{register:e=>entry=e}})
root.updateMatrixWorld(true)
const plan=D.montePlan,guests=[]
cafeGuests(D.monteSeats,a=>guests.push(a))
assert(guests.length>=4&&guests.length%2===0)
const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,1)
const layers=new Map([['paving',[/^Monte \/ paving/]],['seat',[/^Monte \/ plain$/]],['deck',[/^Monte \/ cast$/]],['all',[/^Monte/]]])
function below(layer,x,y,z){
 const found=[];root.traverse(o=>{if(o.isMesh&&layers.get(layer)[0].test(o.name))found.push(o)})
 ray.ray.origin.set(x,y,z)
 return ray.intersectObjects(found,false)[0]?.point.y
}
const {poseLibrary,jointMatrix}=await import('./people-pose.js'),lib=poseLibrary(JSON.parse(readFileSync('../Assets/Street/rigs.json'))[0])
const cast=JSON.parse(readFileSync('../Assets/Street/rigs.json'))[0].people
for(const [i,a] of guests.entries()){
 const [x,z,yaw]=a.r.sample(),[u,v]=guests[i^1].r.sample()
 assert(a.paired&&Math.cos(yaw-Math.atan2(u-x,z-v))>.995,'Guest orientation')
 assert(Math.abs(a.fixedY-plan.base-plan.deck)<.001)
 const contact=below('seat',x,a.fixedY+.7,z)
 assert(Math.abs(contact-a.fixedY-a.seatHeight)<.025,'Seat not under guest '+i)
 const body=new T.Object3D()
 castTransform(body,{...a,x,y:a.fixedY,z,turn:yaw},cast[(i*7)%cast.length],1)
 // The hips are on the seat, both ankles in front of it on the side of the table.
 body.updateMatrix()
 assert(Math.hypot(body.position.x-x,body.position.z-z)<.02,'Hips beside the seat')
 const rig=lib.rigs[cast[(i*7)%cast.length].set]
 for(const j of [28,32]){const f=new T.Vector3().fromArray(rig.bind[j],4).applyMatrix4(jointMatrix(rig,rig.clips.Table.start,j,new T.Matrix4())).applyMatrix4(body.matrix);assert(Math.hypot(f.x-u,f.z-v)<Math.hypot(x-u,z-v)-.2,'Feet behind chair')}
}
for(let t=0;t<23;t+=.1){
 for(const a of guests)cafeTalk(a,t)
 for(let j=0;j<guests.length;j+=2){
  assert.equal(guests[j].speaking,guests[j+1].listening)
  assert(!(guests[j].speaking&&guests[j+1].speaking))
 }
}
const points=monteWalk(plan)
let samples=0
for(let j=1;j<points.length;j++){
 const [x,z]=points[j-1],[u,v]=points[j],length=Math.hypot(u-x,v-z)
 for(let s=0;s<length;s+=.25){
  const a=x+(u-x)*s/length,b=z+(v-z)*s/length,q=plan.band(a,b)
  assert(q&&q.v<q.f.depth(q.u)-.31,'Path outside kerb')
  assert(!plan.posts.some(([px,pz,r])=>Math.hypot(px-a,pz-b)<r+.4),'Path inside post')
  const foot=ground(a,b)+plan.height(a,b,0)
  // Exactly on the seam of two areas a ray may slip through, 5 mm on it may not.
  const seen=below('paving',a,foot+.25,b)??below('paving',a+.005,foot+.25,b+.005)
  assert(Math.abs(seen-foot)<.025,'Foot above paving at '+[a,b,seen-foot])
  samples++
 }
}
// From the pavement up the stair, over the landing around the opening, along the
// terrace and both galleries, and the same way back.
const west=plan.edges[7],{stair,deck,front,A,B}=plan
let route=[]
const leg=(from,to)=>{const n=Math.ceil(Math.hypot(to[0]-from[0],to[1]-from[1])/.06);for(let i=0;i<n;i++)route.push([from[0]+(to[0]-from[0])*i/n,from[1]+(to[1]-from[1])*i/n])}
const mid=(stair.u0+stair.u1)/2
const nodes=[west.at(mid,2),west.at(mid,-7.45),west.at(23.95,-7.45),west.at(24.15,-6.9),west.at(24.35,-3.6),west.at(24.1,-2.2)]
nodes.push(west.at(27.8,-2),west.at(29,-1.7),west.at(30.6,-1.7))
for(let s=A-.3;s<B-.8;s+=.3)nodes.push(front.at(s,-1.72))
for(let i=1;i<nodes.length;i++)leg(nodes[i-1],nodes[i])
for(let s=B+.4;s<front.L-.6;s+=.07)route.push(front.at(s,s<B+1?-1.05:-.75))
route=route.concat([...route].reverse())
let prev=0,prior=route[0],last=ground(...prior)+plan.height(...prior,0),steps=0
const ceiling=new T.Raycaster(new T.Vector3(),new T.Vector3(0,1,0),0,1.84)
for(const p of route){
 const h=plan.height(...p,prev),floor=h+ground(...p)
 assert(h!==null&&!plan.stop(...prior,...p,prev),'Barrier on the stairs or gallery '+[p,front.where(...p),prev])
 if(Math.abs(floor-last)>.104)steps++
 assert(Math.abs(floor-last)<.22,'Vertical jump '+[p,last,floor])
 if(h>1)assert(Math.abs(below('deck',p[0],floor+.118,p[1])-floor)<.03,'Missing tread '+p)
 ceiling.ray.origin.set(p[0],floor+.215,p[1])
 const hit=ceiling.intersectObject(root,true)[0]
 assert(!hit,'Low headroom '+[p,front.where(...p),hit?.object.name,hit?.distance])
 last=floor;prior=p;prev=h
}
assert.equal(steps,50)
// Off the side of the stair, over the railing and into the opening is not possible.
assert(plan.stop(...west.at(23.2,-4),...west.at(23.6,-4),2.2))
assert(plan.stop(...west.at(10,-.4),...west.at(10,-.2),4.2))
assert(plan.stop(...west.at(23.8,-5),...west.at(23.4,-5),4.2))
assert(plan.stop(...west.at(23.8,-5),...west.at(23.4,-5),0))
assert(plan.height(...west.at(10,-1),0)<1)
assert(plan.height(...west.at(10,-1),4.3)>4)
// The street line is one smooth curve: no joint turns by more than 4.1 degrees.
{
 const path=front.path(0,front.L);let most=0,seg=0
 for(let i=2;i<path.length;i++){const a=Math.atan2(path[i-1][1]-path[i-2][1],path[i-1][0]-path[i-2][0]),b=Math.atan2(path[i][1]-path[i-1][1],path[i][0]-path[i-1][0]);most=Math.max(most,Math.abs(a-b));if(Math.abs(a-b)>.001)seg++}
 assert(most<.072&&seg>=16,'Bow '+[most,seg])
}
// The solid outline keeps clear of every floor a visitor can stand on.
const solid=D.blocks.find(b=>b[1]===944704830)[0]
const within=(x,z)=>{let c=false;for(let i=0,j=solid.length-1;i<solid.length;j=i++){const [a,b]=solid[i],[u,v]=solid[j];if((b>z)!==(v>z)&&x<(u-a)*(z-b)/(v-b)+a)c=!c}return c}
for(const p of route)assert(!within(...p),'Solid on the way '+p)
let triangles=0,meshes=0
root.traverse(m=>{
 if(!m.isMesh)return
 for(const a of Object.values(m.geometry.attributes))assert(a.array.every(Number.isFinite),m.name)
 triangles+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3*(m.count||1);meshes++
 if(m.material.name==='glass'||m.name.includes('pane'))assert.equal(m.material.metalness,0)
})
tick(21,-260,1.7)
assert(root.children.every(o=>o.visible))
tick(462,90,1.7)
assert(!root.getObjectByName('Monte / sitno').visible)
assert(!entry.build().getObjectByName('Monte / tlo'))
assert(triangles<90000)
console.log('PASS 25 risers each way, terrace, both galleries, bow, library,',meshes,'meshes,',Math.round(triangles),'triangles')
console.log('PASS Monte',guests.length,'seated guests, dialogue timing and',samples,'paving contacts')
