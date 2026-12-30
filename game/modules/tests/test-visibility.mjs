import * as T from 'three'
import {nearView} from './near-view.js'
import assert from 'node:assert/strict'
const c=new T.PerspectiveCamera(62,1.45,.08,1500),s=new T.Scene()
c.position.set(7,1.6,0)
c.updateMatrixWorld()
const v=nearView(c,s)
const point=(x,z)=>({x:x+7,y:0,z,detailed:true})
v.update()
assert(v.person(point(2,-4)))
assert(!v.person(point(2,8)))
assert(v.vehicle(point(0,-12)))
assert(!v.vehicle(point(-21,-5)))
s.userData.sunDirection=new T.Vector3(1,.1,0).normalize()
v.update()
assert(v.person(point(12,-4)),'offscreen caster shadow reaches street')
assert(!v.person(point(-12,-4)),'shadow heads away')
const samples=Array.from({length:144},(_,k)=>point(56*Math.sin(k*Math.PI/72),56*Math.cos(k*Math.PI/72)))
for(let i=0;i<144;i++){
 c.rotation.y=i*Math.PI/72;c.updateMatrixWorld();v.update()
 let pedestrians=0,vehicles=0
 for(const p of samples){
  const visible=new T.Vector3(p.x,.94,p.z).project(c)
  const car=v.vehicle(p),person=v.person(p)
  if(Math.max(Math.abs(visible.x),Math.abs(visible.y),Math.abs(visible.z))<=1)assert(person&&car,'visible actor rejected')
  pedestrians+=+person;vehicles+=+car
 }
 assert(pedestrians<62&&vehicles<45)
}
console.log('PASS 144 yaw angles, 20,736 projections, offscreen shadows and conservative culling')
