// Guards the details an audit found missing on 24 December 2026: beds with blossoms, flags of moving
// cloth, hedges of leaves, the ambulances, and one set of windows on the block at the east side.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {flowerGeometry,flowerBeds,flowerKinds} from './flower-beds.js'
import {flag} from './flags.js'
import {ambulances,north,healthCars,westWing,streetWing,healthPaved,lane} from './health-centre.js'
import {ambulanceFittings,ambulanceLook} from './ambulance.js'
import {inside,place} from './school-kit.js'
const text=f=>readFileSync(new URL(f,import.meta.url),'utf8')
// 1. Flowers.
let most=0
for(const k of flowerKinds){
 const g=flowerGeometry(T,k);g.computeBoundingBox();const {min,max}=g.boundingBox,p=g.attributes.position.array
 assert(p.every(Number.isFinite)&&g.attributes.normal.array.every(Number.isFinite)&&g.attributes.color.array.every(v=>v>=0&&v<=1),k)
 assert(min.y>=-.01&&max.y>.14&&max.y<.42,k+' height '+max.y);assert(max.x-min.x<.5&&max.x-min.x>.25,k+' width')
 most=Math.max(most,g.index.count/3)
}
assert(most<520,'triangles per plant '+most)
{
 const s=new T.Scene(),beds=flowerBeds({T,scene:s},[[0,0,0,'pelargonija',1,0],[1,0,0,'petunija',1,0],[2,0,0,'pelargonija',1,0]],'x')
 assert.equal(beds.length,2);assert.equal(beds[0].count,2);assert(beds.every(m=>m.isInstancedMesh&&!m.material.onBeforeCompile.toString().includes('uniform')))
}
for(const [f,least] of [['fountain-paths.js',4],['konjuh-square.js',4],['council.js',4]]){const t=text(f);assert(flowerKinds.filter(k=>t.includes("'"+k+"'")).length>=least,'kinds of flowers in '+f)}
// 2. Flags move with the wind of the trees and stay with the running game.
{
 const s=new T.Scene();s.userData.surfaceTime={value:3}
 const o=flag({T,scene:s},s,{at:[1,2,3],yaw:.4,w:1.5,h:1}),shader={uniforms:{},vertexShader:'#include <beginnormal_vertex>\n#include <begin_vertex>',fragmentShader:''}
 assert(o.geometry.isInstancedBufferGeometry,'the cook would freeze this flag');o.material.onBeforeCompile(shader)
 assert.equal(shader.uniforms.flagTime,s.userData.surfaceTime);assert(shader.uniforms.zvWindy);assert(!/#include/.test(shader.vertexShader));assert(/zvGust/.test(shader.vertexShader))
 assert(!/region2?\('flag'\)/.test(text('civic-bkc.js')+text('civic-hall.js')),'still a painted flag')
 for(const f of ['council.js','culture.js'])assert(/from '.\/flags.js'/.test(text(f)),f)
}
// 3. Hedges.
for(const f of ['alije-1.js','alije-3.js','alije-4.js','alije-5.js','konjuh-gate.js'])assert(/hedgeLine\(city,/.test(text(f)),'stretched hedge in '+f)
// 4. Ambulances: on paving, clear of walls, slab, lane of the map and of the parked cars.
assert.equal(ambulances.length,2)
for(const [x,z,yaw] of ambulances){
 const s=Math.sin(yaw),c=Math.cos(yaw)
 for(const [a,b] of [[-1.05,-2.6],[1.05,-2.6],[1.05,2.6],[-1.05,2.6]]){
  const X=x+c*a-s*b,Z=z+s*a+c*b;assert(!inside(westWing,X,Z)&&!inside(streetWing,X,Z),'ambulance in a wall');assert(healthPaved(X,Z),'ambulance beside the paving '+[X,Z])
  const O=place(north,0,0),A=place(north,1,0),u=(X-O[0])*(A[0]-O[0])+(Z-O[1])*(A[1]-O[1]);assert(u>37.2&&u<north.l+7.3,'ambulance before the entrance or in the lane '+u)
 }
 // Lamp post of the street at the corner.
 {const dx=-3.207-x,dz=-99.432-z,a=dx*c+dz*s;assert(Math.abs(a)>1.3,'lamp post in the ambulance '+a)}
 for(const [p,q] of healthCars)assert(Math.hypot(p-x,q-z)>4)
}
assert(Math.hypot(ambulances[0][0]-ambulances[1][0],ambulances[0][1]-ambulances[1][1])>2.6)
assert(ambulanceFittings(T).length>=4&&ambulanceLook(0).model==='van')
assert(!/const van=/.test(text('health-centre.js')),'box vans')
// 5. One set of windows on the east block.
assert(/const exclude=new Set\(\[[^\]]*835820096/.test(text('homes-dress.js')),'two sets of windows on 835820096')
// 6. In the finished town every bed stands on its soil, neither buried nor in the air.
{
 globalThis.breathe??=async()=>{}
 const town=await (await import('./geo-state.mjs')).full(),q=new T.Vector3(),M=new T.Matrix4(),places=new Set();town.scene.updateMatrixWorld(true)
 town.scene.traverse(o=>{
  if(!o.isInstancedMesh||!/ cvijeće · /.test(o.name))return
  places.add(o.name.replace(/ (·|\/) cvijeće.*/,''))
  for(let i=0;i<o.count;i++){o.getMatrixAt(i,M);q.setFromMatrixPosition(M).applyMatrix4(o.matrixWorld);const h=q.y-town.ground(q.x,q.z);assert(h>.1&&h<1.3,o.name+' stands '+h.toFixed(2)+' m over the ground')}
 })
 assert.equal(places.size,3,[...places].join())
}
console.log(`PASS ${flowerKinds.length} kinds of flowers up to ${most} triangles, moving flags, leafy hedges, 2 ambulances beside the entrance, one set of windows`)
