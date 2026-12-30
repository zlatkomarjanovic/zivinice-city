import * as T from 'three'
import assert from 'node:assert/strict'
import {courtyardWater} from './history-sebilj.js'
import {historicalBuild} from './history-build.js'
import {historySites} from './history-sites.js'
import {court} from './centre-build.js'
import {peach} from './merak.js'
import {wing,pavilion,turrets} from './mosque-rows.js'
import {haremHeight} from './sebilj-site.js'

const scene=new T.Scene(),ground=()=>7.78436
scene.userData.surfaceTime={value:3}
const water=courtyardWater(T,scene,ground)
assert.equal(water,courtyardWater(T,scene,ground))
assert.equal(scene.children.length,1)
const {x,y,z}=water.position
assert(Math.hypot(x-85.175734,z+318.026002,y-8.06836)<.001)
assert.equal(haremHeight(x,z),.284)
const {position,jet}=water.geometry.attributes
assert(position.array.every(Number.isFinite))
assert(water.geometry.attributes.normal.array.every(Number.isFinite))
const centers=new Set()
for(let i=0;i<position.count;i++){
 const r=Math.hypot(position.getX(i),position.getZ(i))
 if(jet.getX(i)===0)assert(Math.abs(position.getY(i)-.668)<1e-5&&r<.901)
 if(jet.getX(i)===2){
  const a=Math.atan2(position.getX(i),position.getZ(i))
  centers.add(Math.round(a/Math.PI*4-.5+8)%8)
  assert(r>=1.156&&r<1.35)
 }
}
assert.equal(centers.size,8)
water.updateMatrixWorld()
for(let i=0;i<16;i++){
 const angle=i*Math.PI/8,r=i%2?.086:1.07
 const ray=new T.Raycaster(new T.Vector3(x+r*Math.cos(angle),y+2,z+r*Math.sin(angle)),new T.Vector3(0,1,0))
 assert.ok(ray.intersectObject(water,false).some(h=>h.distance>.8&&h.distance<1.4),'missing ceiling lining')
}
const shader={...T.ShaderLib.standard,uniforms:{}}
water.material.onBeforeCompile(shader)
assert.equal(shader.uniforms.jetTime,scene.userData.surfaceTime)
assert(shader.vertexShader.includes('basin=vec4(position,jet)'))
assert(shader.fragmentShader.includes('float froth='))
const site=historySites.find(s=>s.id==='dzamija')
const b=historicalBuild({T,scene,site,ground})
const at=t=>b.set(b.span[0]+(b.span[1]-b.span[0])*t)
const c=Math.cos(.354),s=Math.sin(.354),W=(u,v)=>[site.x+c*u+s*v,site.z-s*u+c*v]
function masked([X,Z]){
 return b.bounds.some(([a,d,w,h,yaw])=>Math.abs((X-a)*Math.cos(yaw)-(Z-d)*Math.sin(yaw))<=w&&
   Math.abs((X-a)*Math.sin(yaw)+(Z-d)*Math.cos(yaw))<=h)
}
for(let j=0;j<8;j++){
 const a=(j+.5)*Math.PI/4
 assert(masked(W(pavilion.u+3.45*Math.sin(a),pavilion.v+3.45*Math.cos(a))))
}
for(const u of [wing.west+.01,wing.east,wing.end])assert(masked(W(u,-.63)))
for(const v of [0,4,8,14])assert(!masked(W(wing.west-.011,v)))
const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0))
function roof(X,Z){
 ray.ray.origin.set(X,20,Z)
 return ray.intersectObjects(b.root.children.filter(m=>m.visible),false)[0]?.point.y
}
assert.equal(b.bounds.length,5)
for(const v of [-13.9,-28.5])for(const s of [peach.s0,peach.s1])assert(masked(court(s,v)))
assert(!masked(court(87.95,-22)))
assert(!masked(court(114,-9)))
at(-.05)
assert(roof(...court(109,-21.4))<y+.15)
assert(!water.visible&&roof(x,z)<y+.04)
at(.609)
assert(!water.visible&&Math.abs(roof(x,z)-y-1.5)<.01)
at(.89)
// The aperture at the centre is still open before the brass finial.
assert(!water.visible&&roof(x+.15,z)>y+5.0&&Math.abs(roof(x,z)-y-3.64)<.01)
at(.93)
assert(water.visible&&Math.abs(roof(x,z)-y-6.006)<.006)
const apex=W(wing.apex[0],wing.apex[1])
assert(roof(...apex)>ground()+9.6)
for(const p of turrets)assert(roof(...W(...p))>ground()+9.1)
for(const eave of [-14.05,-28.35])for(let i=0;i<9;i++){
 const t=i%2?.62:.36
 const pt=court(95.5+2.45*i,eave+(-21.4-eave)*t)
 assert(masked(pt))
 const glazed=roof(...pt)
 assert(Math.abs(glazed-(y+7.04+2.68*t+.08))<.015)
}
assert(roof(...court(109,-21.4))>y+9.68)
at(1)
assert(!b.root.visible&&water.visible)
at(.32)
assert(b.root.visible&&!water.visible)
b.dispose()
assert.equal(scene.children.length,1)
assert(water.visible)
console.log('Surveyed 8-sided basin, animated jets, phased roof, wing, bank clearance, reverse and teardown OK')
