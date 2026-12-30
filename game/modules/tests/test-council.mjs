import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {landmarkSites} from './landmark-sites.js'
import {landmarkKit} from './landmark-kit.js'

import {legacyCouncilDetail} from './council.js'
const retired=JSON.parse(readFileSync('../Assets/Street/details.json')).filter(legacyCouncilDetail)
assert.equal(retired.length,387)
assert.deepEqual(retired.filter(row=>row.length===7).map(row=>row[6]),['ASA Banka','GRAD ŽIVINICE','GRADSKA','UPRAVA','28'])
assert(!legacyCouncilDetail([-4,-335,9,1,1,1,0,0]))
const D=JSON.parse(readFileSync('../Assets/Street/world.json'))
const ground=(x,z)=>{
 const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
 const at=r=>(1-a)*D.grid[r][i]+a*D.grid[r][i+1]
 return (1-b)*at(j)+b*at(j+1)
}
globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>{}})})}
const id='landmark_gradska_uprava',entry={id},scene=new T.Scene()
const city={D,T,scene,ground,chunks:[],kit:{has:s=>s===id,entries:[entry]}}
const lm=landmarkKit(city)
landmarkSites(city,lm)
const root=scene.getObjectByName('Gradska uprava')
root.updateMatrixWorld(true)
let triangles=0
for(const mesh of root.children){
 const g=mesh.geometry
 for(const attr of Object.values(g.attributes))assert(attr.array.every(Number.isFinite))
 for(let i=0;i<g.attributes.normal.count;i++)assert(Math.abs(new T.Vector3().fromBufferAttribute(g.attributes.normal,i).length()-1)<.001)
 if(!/zastava|cvijeće/.test(mesh.name))triangles+=g.index.count/3
}
// Three moving flags and four kinds of bedding plants are meshes of their own on purpose.
const own=root.children.filter(m=>/zastava|cvijeće/.test(m.name)).length
assert(own===7&&root.children.length-own<=12&&triangles<50000)
function cast(origin,vector){
 return new T.Raycaster(origin,vector.normalize()).intersectObject(root,true).find(hit=>hit.object.visible)
}
for(const [eye,pin,layer] of [
 [[-12.1256,14.39564,-336.60],[-3.915,13.207,-334.44],'metal'], // Horizontal transom
 [[-12.1256,14.39564,-336.60],[-3.915,13.407,-334.44],'curtain'],
 [[-17.31438,31.85247,-309.10746],[-3.64793,18.82315,-333.12585],'metal'],
 [[48.3352,49.99,-302.59],[19.12,18.258,-314.25],'roof'],
 [[27.235,50,-313.78],[27.235,7.8,-313.78],'roof']
]){
 const shift=new T.Vector3(7*Math.cos(1.24),root.position.y-ground(-2.18,-335.3),7*Math.sin(1.24))
 const from=new T.Vector3(...eye).add(shift),hit=cast(from,new T.Vector3(...pin).add(shift).sub(from))
 assert(hit?.object.name.endsWith(layer),JSON.stringify([pin,hit?.object.name]))
}
for(const [u,v] of [...Array.from({length:5},(_,i)=>[-3.6,1.876+i*.303]),...[1.2,1.8,2.6,3.2].map(v=>[-.25,v]),[25.27,.615],[25.27,1.119]]){
 const from=root.localToWorld(new T.Vector3(u,2,v)),{x,z}=from
 const hit=cast(from,new T.Vector3(0,-1,0))
 assert(Math.abs(hit.point.y-ground(x,z)-D.council.height(x,z))<.001,'Stoop '+u+' '+v)
}
// The film shows no ramp in front of the north wing: the pavement is clear up to
// the wall there (until 23 December 2026 a ramp of 7.6 m lay on it).
for(const u of [-7.2,-9,-10.3,-12.6]){
 const from=root.localToWorld(new T.Vector3(u,1.1,.5))
 assert.equal(D.council.height(from.x,from.z),null)
 assert(!cast(from,new T.Vector3(0,-1,0)),'Ramp at '+u)
}
// Ground floor windows stand 13 cm deep in the wall, and the foils and boards
// of the picture use its cells while plain colour uses one white spot.
for(const u of [-7.4,-14.4,13.6,28.4]){
 const from=root.localToWorld(new T.Vector3(u,1.7,4)),dir=root.localToWorld(new T.Vector3(u,1.7,0)).sub(from).normalize()
 const hit=new T.Raycaster(from,dir).intersectObject(root,true).find(h=>h.object.visible&&!h.object.name.endsWith(' / fine'))
 assert(Math.abs(hit.distance-4.12)<.06,u+' '+hit.distance+hit.object.name)
}
// Transparent panes need real separation from the furniture and back walls. The
// doors carry a printed foil right behind the pane, as in the film.
for(const [u,y,clear] of [[3.04,5.01,1],[19,7.505,1.2],[.52,3.15,.1],[-7.515,4.2,.68],[10.95,4.2,.68]]){
 const from=root.localToWorld(new T.Vector3(u,y,7))
 const dir=root.localToWorld(new T.Vector3(u,y,0)).sub(from).normalize()
 const hits=new T.Raycaster(from,dir).intersectObject(root,true).filter(h=>h.object.visible)
 assert(hits[0].object.name.endsWith(' / curtain'))
 assert(hits[0].object.material.transparent&&!hits[0].object.material.depthWrite)
 assert(hits[1].distance-hits[0].distance>clear)
}
// Each rear bay must expose glass first, then a recessed office.
for(const u of [-3.05,.52,3.05])for(const y of [4.49,7.57,10.65]){
 const from=root.localToWorld(new T.Vector3(u,y,-16))
 const dir=root.localToWorld(new T.Vector3(u,y,0)).sub(from).normalize()
 const hits=new T.Raycaster(from,dir).intersectObject(root,true).filter(h=>h.object.visible)
 assert(hits[0].object.name.endsWith(' / curtain'),hits[0].object.name)
 assert(hits[1].distance-hits[0].distance>.6)
}
// Sample the pedestrian space from the end of the flight to the kerb.
for(let i=-28;i<=28;i++)for(const v of [3.35,3.9,4.45,5]){
 const from=root.localToWorld(new T.Vector3(i*.5,2.3,v))
 assert.equal(D.council.height(from.x,from.z),null)
 assert(!cast(from,new T.Vector3(0,-1,0)))
}
const wing=D.blocks.find(([,id])=>id===198669886)[0]
for(const [x,z] of wing)assert((z+335.3)*Math.cos(1.24)-(x+2.18)*Math.sin(1.24)<.2)
// South wall must leave a narrow walk beside the 3.6 m service road.
const side=D.blocks.find(([,id])=>id===198669873)[0]
for(const [x,z] of side.slice(1,3)){
 const clearance=Math.abs((x-1.7)*13.24+(z+293.84)*40.92)/Math.hypot(13.24,40.92)-1.8
 assert(clearance>1.1&&clearance<2)
}
const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader}
root.getObjectByName('Gradska uprava / curtain').material.onBeforeCompile(shader)
assert(shader.vertexShader.includes('civicEye=')&&shader.fragmentShader.includes('outgoingLight=mix'))
scene.userData.lightState=[]
scene.userData.lightState[17]=1
lm.tick(0,-335)
assert.equal(shader.uniforms.civicNight.value,1)
scene.userData.lightState[17]=0
lm.tick(0,-335)
assert.equal(shader.uniforms.civicNight.value,0)
lm.tick(0,900)
assert(!root.visible)
const far=o=>o.name.endsWith(' / far')
const model=entry.build()
assert(model.children.every(o=>o.visible&&!far(o)))
lm.tick(0,-30)
assert(root.visible&&root.children.find(far).visible&&!root.children.find(o=>o.name.endsWith(' / metal')).visible)
lm.tick(0,-335)
assert(root.visible&&root.children.every(o=>o.visible!==far(o)))
console.log('PASS Gradska uprava, 4 mapped rays, lobby and office depth, reflection hooks, sidewalk, treads, ramp, stoop, LOD, library,',root.children.length,'batches,',triangles,'triangles')
