import {strict as assert} from 'node:assert'
import {course,arrival,threatens,refuge} from './pedestrian-risk.js'
import {streetActs} from './street-acts.js'
import {dressWheel} from './wheel-details.js'
import {fleetParts,fleetModels,carLook,useFleet} from './fleet.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {readFileSync} from 'node:fs'
const fast={x:0,z:84,yaw:0,speed:27},cross={x:0,z:0}
assert(threatens(fast,cross,8),'a long wait cannot justify entering the path of a fast vehicle')
assert(!threatens({...fast,speed:-27},cross),'moving away')
assert(!threatens({...fast,x:12},cross),'parallel lane across the median')
assert(!threatens({...fast,level:4},cross),'overpass')
assert(threatens({...fast,yaw:Math.PI,speed:-27},cross),'reverse approach')
assert.equal(arrival(course({...fast,vx:19,vz:0}),0,0),Infinity,'drift travels along velocity')
assert.equal(arrival(course({...fast,x:-10,z:0,vx:19,vz:0}),0,0)<.52,true)
const lane=(x,z)=>Math.abs(x)<3
assert.equal(refuge({x:3.1,z:4},0,-1,()=>false,lane).sign,1)
assert.equal(refuge({x:3.1,z:4},0,-1,x=>x>3.45,lane),null)
const q=refuge({x:3.2,z:4},0,1,()=>false,lane,x=>x<4.9)
assert(q.x<=4.9&&q.x>4.5)
const acts=streetActs({wall:()=>false,lane,floor:()=>0}),walker={x:3.12,z:4,y:0,turn:-Math.PI/2,id:7,speed:1.25}
acts.aside(walker,{x:2,z:14,yaw:0})
for(let i=0;i<36;i++){acts.tick(1/60,[walker]);assert(!lane(walker.x,walker.z),'turning walker stepped off kerb')}
assert(walker.x>3.6)
const b=readFileSync('../Assets/Kit/car_fleet.glb'),{scene}=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'')
useFleet({has:n=>n==='car_fleet',get:()=>scene})
let complete=0,total=0,maxTris=0
for(const model of fleetModels()){
 const parts=fleetParts(model,0x666666,carLook(17,model))
 let added=0
 for(const {mesh,x,y} of parts.wheels){
  const g=mesh.geometry,n=g.attributes.position.count,old=g.index.count,k=g.groups.length
  dressWheel(g,x,y,model);total++
  if(!g.userData.fasteners)continue
  complete++
  assert.equal(g.groups.length,k)
  assert(g.index.array.every(u=>u<g.attributes.position.count))
  assert.equal(g.groups.reduce((n,a)=>n+a.count,0),g.index.count)
  for(let i=n;i<g.attributes.position.count;i++){
   const p=g.attributes.position
   assert(Math.hypot(p.getY(i),p.getZ(i))<y)
   assert.equal(g.attributes.hub.getW(i),3)
   assert(g.attributes.tone.getX(i)>.2)
  }
  added+=(g.index.count-old)/3
 }
 maxTris=Math.max(maxTris,added)
 assert(added>0&&added<1000)
}
assert(total>0&&complete===total)
console.log('PASS prediction, crossings, kerb safety;',complete,'of',total,'wheels, peak added triangles',maxTris)
