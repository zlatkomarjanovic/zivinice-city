import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {W,CELL,SIDE,LAMPS,LANTERN} from './lamp-town.js'
import {nightDrive} from './night.js'
import {prepareSchools} from './schools.js'
const D=JSON.parse(readFileSync('../Assets/Street/world.json','utf8'))
const raw=readFileSync('../Assets/Street/mesh.bin')
const data=new Int32Array(raw.buffer,raw.byteOffset,raw.byteLength/4)
const scene=new T.Scene(),chunks=[],mats={}
const ground=(x,z)=>{
 const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
 const at=r=>(1-a)*D.grid[r][i]+a*D.grid[r][i+1]
 return (1-b)*at(j)+b*at(j+1)
}
for(const k of Object.keys(D.materials))mats[k]=new T.MeshBasicMaterial()
let cursor=0
for(const [k,n,type] of D.parts){
 if(!type&&['white','pink','ivory','blue','flat','tile','metal','wood','glass','vitrine','sand','districtSign','ivoryStone','skyglass','stone','silver','trim','charcoal','screen','pitch'].includes(k)){
  const xyz=new Float32Array(3*n)
  for(let j=0;j<n;j++)for(let i=0;i<3;i++)xyz[j*3+i]=data[(j+cursor)*4+i]*.001
  const g=new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(xyz,3))
  g.computeBoundingSphere()
  chunks.push([new T.Mesh(g,mats[k]),g.boundingSphere])
 }
 cursor+=n
}
import {parkLayout} from './park-layout.js'
import {culture,prepareCulture} from './culture.js'
const ctx=new Proxy({}, {get:(obj,key)=>obj[key]??(()=>{})})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
const ids=D.blocks.map(t=>t[1])
prepareSchools(D);prepareCulture(D)
const n=D.blocks.length
prepareCulture(D)
assert.equal(D.blocks.length,n)
assert.deepEqual(D.blocks.slice(0,ids.length).map(t=>t[1]),ids)
const center=culture({D,T,scene,chunks,ground,tex:{},mats})
// The apartment pair and the four shops opposite BKC share geometry
// chunks with unrelated addresses. Count the original shells and trims.
const removed=chunks.reduce((sum,[{geometry:g}])=>sum+(g.index?(g.attributes.position.count-g.index.count)/3:0),0)
const rowFaces=62+176+34+16+12+18+18+24+6+12
// The timber edges of the generic shop awnings, 1.30 m off the two blocks,
// used to stay behind as an orange strip.
const awnings=8+16
// The generic block over the low huts (way 185944) is cut as well.
const huts=144
// The playing field that the stage replaced, eight triangles in the lawn.
const field=8
assert.equal(removed,150+318+awnings+rowFaces+huts+field,'stale apartment or shop shell, or overbroad cut')
for(const [id,x,z,min,max] of [[942777932,-72,-733,24,28],[238952188,-88,-656,15,19]]){
 scene.updateMatrixWorld(true)
 const hit=new T.Raycaster(new T.Vector3(x,ground(x,z)+40,z),new T.Vector3(0,-1,0)).intersectObjects(scene.children)[0]
 assert(hit&&40-hit.distance>min&&40-hit.distance<max,'roof height '+id)
}
// The sculpture (kugla.js) is added first, so take the groups by name.
const [civic,details]=['BKC · Gradska dvorana · Ljetna scena','BKC · detalji'].map(name=>scene.getObjectByName(name))
// Check both entry panes from street level. Any retained wall or old
// shop-window batch would block the actual lobby right behind the glass.
for(const [o,q] of JSON.parse(readFileSync('../Assets/Civic/layout.json')).portals.filter((_,i)=>i!==1)){
 const right=new T.Vector3().fromArray(q).sub(new T.Vector3().fromArray(o))
 const fwd=new T.Vector3(-right.z,0,right.x)
 const eye=new T.Vector3().fromArray(o).addScaledVector(right,.38).addScaledVector(fwd,3.6)
 eye.y+=1.81
 const base=civic
 const ray=new T.Raycaster(base.localToWorld(eye),fwd.transformDirection(base.matrixWorld).negate(),0,12)
 const hits=ray.intersectObjects(scene.children)
 const pane=hits[0],wall=hits.find(h=>!h.object.material.transparent)
 assert.equal(pane.object.material.userData.cityFinish,'foyerGlass')
 assert(wall&&wall.distance-pane.distance>1,'foyer has no clear interior depth')
}
assert.equal(center.places.length,6)
const mural=scene.getObjectByName('Dženo · KUD Živinice')
assert(mural&&Math.hypot(mural.position.x-54.188,mural.position.z+44.676)<.01)
assert.equal(center.lanterns.length,6)
center.setDusk(1)
const glazed=civic.children.find(m=>!m.isInstancedMesh&&m.material?.userData?.cityFinish==='light')
assert(glazed&&glazed.material.emissiveIntensity>3)
center.setDusk(0)
assert.equal(glazed.material.emissiveIntensity,0)
// Check the same shared light array and atlas used for street reflections.
{
 const sky={material:{uniforms:{cover:{value:0},light:{value:new T.Vector3()},star:{value:new T.Vector3()},
  dusk:{},night:{},over:{},gold:{}}}}
 const lit=new T.Scene()
 lit.fog=new T.FogExp2(0)
 const sources=Array.from({length:4},()=>new T.Vector4())
 const energy={night:{value:0},pool:{},heads:{value:sources}}
 const gpu={light(t){const s=new Float32Array(19);s[1]=1;s[17]=t>1100?1:0;return s}}
 const sim=nightDrive({T,scene:lit,ground},{poles:[]},energy,new T.DirectionalLight(),new T.HemisphereLight(),
  sky,{color:new T.Color()},gpu,{shadowMap:{}},center)
 const emitters=lit.children.find(n=>n.isPoints)
 // Six courtyard lanterns and four fixtures along the sports hall passage.
 const passage=[-19,-7,5,17].map(u=>{
  const x=-144+Math.cos(.543)*u-Math.sin(.543)*12.836
  const z=-755+Math.sin(.543)*u+Math.cos(.543)*12.836
  return {x,z,y:ground(x,z)+4.35}
 })
 assert.equal(emitters.geometry.drawRange.count,10)
 for(const {x,y,z} of [...center.lanterns,...passage]){
  sim.setTime(1320,true)
  sim.tick(.1,x,z,0,false,0)
  assert(sources.some(p=>Math.hypot(x-p.x,y-p.y,z-p.z)<.01&&p.w>.99))
  const grid=energy.lamps.value.image.data
  const cell=((Math.floor(z/CELL)+SIDE/2)*SIDE+Math.floor(x/CELL)+SIDE/2)*4
  const ids=grid.subarray(grid[cell]*4,grid[cell]*4+grid[cell+1])
  assert(ids.some(id=>{
   const o=(LAMPS*W+id*3)*4
   return Math.floor(grid[o+7])===LANTERN&&Math.hypot(grid[o]-x,grid[o+1]-y,grid[o+2]-z)<.01&&grid[o+4]>0
  }),'the clustered list beneath this lantern must include its powered lens')
 }
 assert(emitters.visible&&glazed.material.emissiveIntensity>3)
 sim.rebuild()
 sim.setTime(600,true);sim.tick(.1,0,0,0,false,0)
 assert(!emitters.visible&&glazed.material.emissiveIntensity===0)
}
assert.equal(mural.rotation.y,Math.PI/2-.562)
const uv=mural.geometry.attributes.uv
assert(uv.getX(0)<uv.getX(24)&&uv.getY(0)>uv.getY(uv.count-1))
const facing=new T.Vector3(0,0,1).applyEuler(mural.rotation)
assert(facing.x>.83&&facing.z>.52)
assert(uv.array.every(v=>v>=0&&v<=1))
for(const site of ['Stari gater','Bosanski kulturni centar'])assert(center.places.some(([label])=>label===site))
let calls=0,instances=0
scene.traverse(m=>{
 if(!m.isMesh)return
 calls++
 for(const attr of Object.values(m.geometry.attributes))assert(attr.array.every(Number.isFinite))
 if(m.instanceMatrix){
  assert(m.instanceMatrix.array.every(Number.isFinite))
  instances+=m.count
 }
 if(m.instanceColor)assert(m.instanceColor.array.every(Number.isFinite))
})
// The district kit adds one batch per finish (wall coat, cast concrete, sheet
// metal, glass, wear and so on) for near and far parts, for the whole site.
// Every one of them is a single merged mesh with a shared material.
// The two moving flags cannot be merged.
// Boxes within reach have broken edges (soft-box.js): some sets more, all of them go into the tiles.
let flags=0,soft=0;scene.traverse(m=>{if(m.userData.soft)soft++});calls-=soft
assert(soft>30&&soft<=80,soft+' sets with broken edges')
scene.traverse(m=>{if(/· zastava$/.test(m.name))flags++})
assert.equal(flags,2);assert(calls-flags<=64,calls+' batches')
const kitCalls=civic.children.concat(details.children).filter(m=>/^BKC \w+( near)?$/.test(m.name))
assert(kitCalls.length>=14&&kitCalls.length<=28,kitCalls.length+' kit batches')
assert(new Set(kitCalls.map(m=>m.material)).size<=16,'kit finishes are not shared')
const retired=chunks.filter(([m])=>m.userData.replaced)
assert.equal(retired.length,22,'legacy BKC and sports hall chunks')
assert(retired.every(([m])=>!m.visible&&m.geometry.drawRange.count===0))
scene.updateMatrixWorld(true)
for(const [name,x,z,yaw,pitch] of center.places){
 assert(name&&[x,z,yaw,pitch].every(Number.isFinite))
 const level=center.height(x,z)
 const ray=new T.Raycaster(new T.Vector3(x,ground(x,z)+level+1.75,z),new T.Vector3(Math.sin(yaw),Math.tan(pitch),-Math.cos(yaw)).normalize())
 const target=ray.intersectObjects(scene.children)[0]
 assert(target&&target.distance>3&&target.distance<30,name+' destination misses its subject')
}
const test=(u,v)=>[-167.55+u*Math.cos(.585)-v*Math.sin(.585),-683.49+v*Math.cos(.585)+u*Math.sin(.585)]
const west=test(-48.72,-27.988)
assert(center.paved(...west)&&center.height(...west)>.16)
const publicView=center.places.find(([n])=>n==='Bosanski kulturni centar')
assert(Math.hypot(publicView[1]-west[0],publicView[2]-west[1])<17)
for(const [i,z] of [2.95,2.61,2.35,1.94].entries()){
 const pt=test(-8.35,-44.024-z)
 const y=ground(...pt)+center.height(...pt)-ground(...test(-8.35,-47.04))
 assert(Math.abs(y-(i+1)*.15)<.001,'Cinema step '+i)
}
const stage=test(41,-55.5),seats=test(56,-55.5),court=[-22.4,-631]
assert(!center.paved(...test(69,-55.5)))
for(const point of [[-51,-626],[-46.65,-592.5]])assert(center.paved(...point)&&center.height(...point)>.15)
assert(Math.abs(center.height(...test(39.25,-33.25))-.4835)<.001)
assert.equal(center.height(...test(16.3,13.35)),0)
for(const p of [[7.508,13.33],[4.94,-54],[31,-33.25]])assert(center.paved(...test(...p)))
const park=parkLayout({D,T,scene:new T.Scene(),ground})
for(const p of [[15.32,-65],[39.25,-41]])assert(park.paved(...test(...p))&&!center.paved(...test(...p)))
const rear=test(37+26.7*Math.cos(.562),-55.5+26.7*Math.sin(.562))
assert(center.places.some(([name,x,z])=>name.includes('Dženo')&&Math.hypot(x-rear[0],z-rear[1])<.01))
const muralEye=new T.Vector3(...[rear[0],ground(...rear)+center.height(...rear)+1.75,rear[1]])
const rayToMural=mural.localToWorld(new T.Vector3()).sub(muralEye).normalize()
assert.equal(new T.Raycaster(muralEye,rayToMural).intersectObjects(scene.children)[0]?.object.name,mural.name)
assert(center.height(...stage)>.81&&center.height(...stage)<.95)
assert(center.height(...seats)>2.5)
assert(center.paved(...court)&&center.height(...court)>.15)
assert.equal(center.height(0,0),0)
// The sculpture has its own distance rule in kugla.js, the shop names at ADEN
// stand 330 m away and have theirs in culture.js.
const names=scene.children.find(g=>g.name.includes('natpisi radnji'))
assert(names,'shop names beside ADEN')
center.tick(141,127);assert(names.visible)
center.tick(-127,-714);assert(!names.visible)
const site=scene.children.filter(g=>g.name!=='Živinička kugla'&&g!==names)
center.tick(-127,-714)
assert(site.every(g=>g.visible))
center.tick(-127,-714,340)
assert(site.filter(g=>g.visible).length===1)
center.tick(2000,-1780)
assert(site.every(g=>!g.visible))
console.log('PASS cultural complex,',center.places.length,'tour entries,',instances,'instances,',calls,'batches')
