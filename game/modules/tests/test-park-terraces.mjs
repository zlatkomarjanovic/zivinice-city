import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {civicBake} from './civic-bake.js'
import {culture,prepareCulture,stageSeats} from './culture.js'
import {parkLayout} from './park-layout.js'

const D=JSON.parse(readFileSync('../Assets/Street/world.json','utf8'))
const scene=new T.Scene()
const ground=(x,z)=>{
 const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
 const at=r=>(1-a)*D.grid[r][i]+a*D.grid[r][i+1]
 return (1-b)*at(j)+b*at(j+1)
}
const ctx=new Proxy({}, {get:(obj,key)=>obj[key]??(()=>{})})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
prepareCulture(D)
const city={D,T,scene,chunks:[],ground,tex:{},mats:{}}
const scans=new Map()
const pbr={get(){return new T.MeshStandardMaterial()},maps(name){
 if(!scans.has(name))scans.set(name,{col:new T.Texture(),nor:new T.Texture(),arm:new T.Texture()})
 return scans.get(name)
}}
const center=culture({...city,pbr})
const park=parkLayout({...city,pbr})
const court=(u,v)=>[-167.55+Math.cos(.585)*u-Math.sin(.585)*v,-683.49+Math.sin(.585)*u+Math.cos(.585)*v]
scene.updateMatrixWorld(true)
// Exercise the same material and AO lookup as the shipped tour.
let bakedVertices=0
const raw=new T.Scene()
culture({...city,scene:raw,captureCivic({panels}){
 for(const p of panels.values()){
  const data=civicBake.panels[p.signature]
  assert(data,'missing or stale Blender bake for '+p.signature)
  const vis=Buffer.from(data,'base64')
  assert.equal(vis.length,p.verts.length/3)
  const mesh=scene.getObjectByName(p.near?'BKC · detalji':'BKC · Gradska dvorana · Ljetna scena').children.find(m=>m.isMesh&&!m.isInstancedMesh&&m.geometry.attributes.color?.count===vis.length&&m.geometry.attributes.position.getX(0)===Math.fround(p.verts[0]))
  assert(mesh,'unmatched civic material '+p.signature)
  const colors=mesh.geometry.attributes.color
  for(let i=0;i<vis.length;i++){
   assert(Math.abs(colors.getX(i)-p.colors[3*i]*vis[i]/255)<1e-5,'unapplied contact shading')
  }
  bakedVertices+=vis.length
  if(p.k===10){
   const scan=pbr.maps('roof_tile_red')
   assert.equal(mesh.material.map,scan.col)
   assert.equal(mesh.material.normalMap,scan.nor)
   assert.equal(mesh.material.roughnessMap,scan.arm)
   continue
  }
  if(p.k===3){
   const scan=pbr.maps('paver_grey')
   assert.equal(mesh.material.map,scan.col)
   assert.equal(mesh.material.normalMap,scan.nor)
   assert.equal(mesh.material.roughnessMap,scan.arm)
  }
  if(p.k<6)continue
  const map=pbr.maps(['concrete_weathered','metal_galvanized','plaster_white','metal_painted'][p.k-6])
  assert.equal(mesh.material.normalMap,map.nor)
  assert.equal(mesh.material.roughnessMap,map.arm)
  if(p.k!==7){
   const shader={...T.ShaderLib.standard}
   mesh.material.onBeforeCompile(shader)
   assert(shader.vertexShader.includes('civicElevation='))
   assert(shader.fragmentShader.includes('float weather='))
  }
  if(p.k===6){
   assert.equal(mesh.material.map,map.col)
   const s={fragmentShader:T.ShaderLib.standard.fragmentShader}
   mesh.material.onBeforeCompile(s)
   assert(s.fragmentShader.includes('castGain'))
  }else if(p.k===7)assert(mesh.material.metalness>.5)
  else{
   assert(mesh.geometry.index.count>1200)
   if(p.k===8)assert.equal(mesh.material.map,map.col)
   if(p.k===9){
    const s={fragmentShader:T.ShaderLib.standard.fragmentShader}
    mesh.material.onBeforeCompile(s)
    assert(s.fragmentShader.includes('roughnessFactor=.36'))
    assert(!s.fragmentShader.includes('\\n'))
   }
   const normal=mesh.geometry.attributes.normal
   for(let i=0;i<normal.count;i++)assert(Math.abs(Math.hypot(normal.getX(i),normal.getY(i),normal.getZ(i))-1)<.002)
  }
 }
}})
console.log('PASS',bakedVertices,'baked panel vertices, concrete, plaster, painted metal and zinc maps')
// Probe the treads and seating surfaces from 8 cm above each level.
// Probe all three stair aisles independently of the seat-height formula.
let probes=0
for(let row=0;row<7;row++)for(const a of [-.65,-.33,0,.33,.65]){
 // Drone 414.6 s: the last row bridges the centre aisle with a full bench.
 const count=Math.abs(a)===.33||row===6&&a===0?1:3
 for(let i=0;i<count;i++){
  const r=11.75+(row+(i+.5)/count)*1.18
  const [x,z]=court(37+r*Math.cos(a),-55.5+r*Math.sin(a))
  const top=ground(...court(37,-55.5))+.183+.394*(row+(i+1)/count)
  const ray=new T.Raycaster(new T.Vector3(x,top+.08,z),new T.Vector3(0,-1,0),0,.14)
  const hit=ray.intersectObjects(scene.children)[0]
  assert(hit&&Math.abs(hit.point.y-top)<.002,'missing tread '+[row,i,a])
  assert(Math.abs(ground(x,z)+center.height(x,z)-top)<.002)
  probes++
 }
}
// Check both boards across each of the 14 seat arcs, clear of the aisles.
for(let row=0;row<7;row++)for(const side of [-1,1])for(const offset of [.147,.299]){
 const r=11.75+row*1.18+offset,a=side*.362
 const [x,z]=court(37+r*Math.cos(a),-55.5+r*Math.sin(a))
 const y=ground(...court(37,-55.5))+.183+.394*(row+1)+.031
 const hit=new T.Raycaster(new T.Vector3(x,y+.05,z),new T.Vector3(0,-1,0),0,.09).intersectObjects(scene.children)[0]
 assert(hit&&Math.abs(hit.point.y-y)<.002,'missing seating board')
 assert(Math.abs(ground(x,z)+center.height(x,z)-y)<.002,'seating support')
}
// Four corners under each bowl plinth stay within the slanted landing.
const libraryAngle=Math.atan2(14.63836,.84357),co=Math.cos(libraryAngle),si=Math.sin(libraryAngle)
for(const offset of [-6.818,-3.156,-1.551,1.519,3.65,5.889]){
 for(const x of [offset-.31,offset+.31])for(const z of [2.176,2.796]){
  const [X,Z]=court(-47.57602+x*co-z*si,-27.98754+x*si+z*co)
  assert(center.paved(X,Z))
  const y=ground(X,Z)+center.height(X,Z)
  const probe=new T.Raycaster(new T.Vector3(X,y+.05,Z),new T.Vector3(0,-1,0),0,.08)
  const hit=probe.intersectObjects(scene.children)[0]
  assert(hit&&Math.abs(hit.point.y-y)<.004,'floating library planter corner')
 }
}
for(const [u,v] of stageSeats){
 assert(park.paved(...court(u,v)))
 assert(!center.paved(...court(u,v)))
}
for(const p of [[60.9,-55],[44,-65],[56,-39]])assert(park.turf(...court(...p))>0,'missing lawn '+p)
console.log('PASS',probes,'terrace elevations, two bench pads and rear garden')
for(const side of [-1,1]){
 let height
 for(const j of [-1,0,1,2,3]){
  const r=7.442+.334*(j+.5),a=side*.733
  const [x,z]=court(37+r*Math.cos(a),-55.5+r*Math.sin(a))
  const y=ground(x,z)+center.height(x,z)
  const hit=new T.Raycaster(new T.Vector3(x,y+.25,z),new T.Vector3(0,-1,0),0,.52).intersectObjects(scene.children)[0]
  assert(hit&&Math.abs(hit.point.y-y)<.007,'step and floor mismatch '+[side,j,hit?.point.y,y])
  if(j>=0)assert(Math.abs(height-y-.17675)<.001,'unequal riser')
  height=y
 }
}
for(const [u,v,U,V] of [[-1,8.1,2,19.91],[15.32,-65.49,22,-65.49],[19,-22.74,24,-22.74],
 [22,-6.83,30.1,-6.83],[15.32,-51.59,24,-51.59],[24,-33.25,32,-33.25],[32,-33.25,39.25,-33.25]]){
 for(let i=0;i<=60;i++){
  const [x,z]=court(u+(U-u)*i/60,v+(V-v)*i/60)
  assert(park.paved(x,z)||center.paved(x,z),'missing paving at '+[u,v,U,V,i])
 }
}
assert(park.height(...court(13.48,-39.37))>.31)
console.log('PASS 10 stage/deck raycasts, 8 equal risers, 427 connected path samples and one planted bank')

// Finished approach in the cut visible in the earlier construction footage.
// Check the actual walking surface along all three tracks to the pedestal.
// The lowest step of the pedestal starts at v = -37.14 on the left track since
// the podium has its surveyed width of 7.2 m.
let lastY
for(const u of [38.49,39.25,40.01])for(let i=0;i<=107;i++){
 const v=-48.9+i*.109,[x,z]=court(u,v)
 const elev=ground(x,z)
 const ray=new T.Raycaster(new T.Vector3(x,elev+.26,z),new T.Vector3(0,-1,0),0,.18)
 const hit=ray.intersectObjects(scene.children)[0]
 assert(hit&&hit.point.y-elev>.10,'broken path from Ljetna scena to Gater at '+[u,v,hit?.point.y-elev])
 if(i)assert(Math.abs(hit.point.y-lastY)<.03,'step at '+[u,v,hit.point.y-lastY])
 lastY=hit.point.y
}
assert(!center.paved(...court(35,-45)),'rectangular apron restored across grass')
assert(center.paved(...court(37,-51.3)))
assert(center.paved(...court(58.5,-55.5)))
console.log('PASS 333 surface samples from the stage to the Gater and tapered apron')
