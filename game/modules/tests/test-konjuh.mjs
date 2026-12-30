// Node-only checks against the actual Blender export.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {prepareKonjuh,konjuhSite} from './konjuh.js'
const asset=name=>readFileSync(new URL('../Assets/Street/'+name,import.meta.url))
const load=name=>JSON.parse(asset(name+'.json'))
const D=load('world'),homes=load('homes-graded'),corridor=load('corridor-graded')
const raw=asset('mesh.bin'),scene=new T.Scene(),mats={},chunks=[]
function ground(x,z){
 const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v)
 const row=r=>D.grid[r][i]*(1-u+i)+D.grid[r][i+1]*(u-i)
 return row(j)*(1-v+j)+row(j+1)*(v-j)
}
let cursor=0
const saved=[]
for(const [key,n,type] of D.parts){
 const start=cursor;cursor+=n
 if(type||!['blue','pink','ivory','white','cream','apricot','flat','metal','silver','vitrine','sand','wood','charcoal','tile','rust','workshop','trim','glass','road','path','millYellow','millOrange','millGreen','kiln'].includes(key))continue
 const g=new T.BufferGeometry(),pos=new Float32Array(n*3)
 for(let j=0;j<n;j++)for(let m=0;m<3;m++)pos[j*3+m]=raw.readInt32LE((start+j)*16+m*4)/1000
 g.setAttribute('position',new T.BufferAttribute(pos,3))
 g.computeBoundingSphere()
 const s=g.boundingSphere
 if(s.center.x-s.radius>70||s.center.x+s.radius< -620||s.center.z-s.radius> -145||s.center.z+s.radius< -588)continue
 mats[key]??=new T.MeshBasicMaterial()
 const m=new T.Mesh(g,mats[key])
 chunks.push([m,s])
 if(['road','path','kiln'].includes(key))saved.push([pos,pos.slice()])
}
import {FORMER,GATE,barrier,letters} from './konjuh-gate.js'
const portal=chunks.filter(([m])=>['millYellow','millOrange','millGreen'].some(k=>mats[k]===m.material))
const inPortal=()=>{let n=0;for(const [m] of portal){const q=m.geometry.attributes.position.array;for(let i=0;i<q.length;i+=9)if(Math.hypot(q[i]-FORMER.gate[0],q[i+2]-FORMER.gate[1])<20&&(q[i]!==q[i+3]||q[i+1]!==q[i+4]||q[i+2]!==q[i+5]))n++}return n}
assert(inPortal()>400,'the baked portal is in the base mesh')
const count=D.blocks.length
const apartments=structuredClone(D.blocks.find(([,id])=>id===238952695))
const details=load('details')
assert.equal(details.filter(q=>q?.[6]==='KONJUH').length,1,'the old name board is in the survey')
const state=prepareKonjuh(D,homes,corridor,details)
assert(!details.some(q=>q&&(q.includes('KONJUH')||Math.hypot(q[0]-FORMER.gate[0],q[1]-FORMER.gate[1])<30)),'fence or name board left at the former gate')
assert.equal(details.filter(q=>q===null).length,99,'only the portal parts are taken out')
assert.equal(state,prepareKonjuh(D,homes,corridor))
// Two outlines without a number keep hut and salon solid. The hut at the former gate is open ground.
assert.equal(D.blocks.length,count+2)
assert(D.openSites.includes(-136348)&&nearBlock(...FORMER.gate)===null)
for(const id of [-165598,944706657]){assert(D.openSites.includes(id));const p=D.blocks.find(b=>b[1]===id)[0];assert(D.blocks.slice(count).some(b=>b[1]===0&&b[0]===p))}
assert.deepEqual(D.blocks[162],apartments)
const hotel=D.blocks.find(([,id])=>id===238952186)[0]
assert(hotel.every(([x,z])=>z< -530&&z> -595))
assert(!D.openSites.includes(238952186))
for(const i of [106,1074,286,289])for(const [x,z] of D.roads[i][2])assert.notEqual(nearBlock(x,z),238952186,'road or park path overlaps hotel')
assert(Math.abs(Math.hypot(20.5+22,-552+587)-50)<6)
const city={T,D,chunks,ground,mats,scene}
const site=konjuhSite(city)
assert.equal(konjuhSite(city),site)
assert.equal(site.places.length,6)
assert.equal(site.places[0][0],'Hotel Konjuh · nedovršeni objekat')
assert.equal(scene.children[0].name,site.places[0][0])
const historicScene=new T.Scene()
const historic=konjuhSite({...city,D:load('world'),scene:historicScene,chunks:[],historicHotel:true})
assert.equal(historic.places[0][0],'Hotel Konjuh · historijski izgled')
assert.equal(historicScene.children[0].name,'Hotel Konjuh · nekadašnji objekat')
assert.deepEqual(historic.places.map(p=>p.slice(1)),site.places.map(p=>p.slice(1)))
assert.notEqual(historic.stats.parts,site.stats.parts)
assert(site.stats.hidden>=198)
for(const [a,b] of saved)assert.deepEqual(a,b)
// The gate moved on purpose to its real footprint in I ulica 57, 145 m further north.
assert.equal(inPortal(),0,'nothing is left of the portal at its former place')
assert(Math.abs(Math.hypot(GATE[0]-FORMER.gate[0],GATE[1]-FORMER.gate[1])-148)<3)
{
 const at=(u,v)=>[GATE[0]+Math.cos(GATE[2])*u-Math.sin(GATE[2])*v,GATE[1]+Math.sin(GATE[2])*u+Math.cos(GATE[2])*v]
 // The street side of the hut is the street side of the mapped footprint.
 const p=load('world').blocks.find(([,id])=>id===-165598)[0]
 for(const q of p){const u=(q[0]-GATE[0])*Math.cos(GATE[2])+(q[1]-GATE[1])*Math.sin(GATE[2]),v=(q[1]-GATE[1])*Math.cos(GATE[2])-(q[0]-GATE[0])*Math.sin(GATE[2]);assert(u>-9.6&&u<1.3&&v>-5.9&&v<.2)}
 // The chimney has to appear behind the letters U and H, seen from second 1850.
 const eye=[-279.45,-340.67],b=(x,z)=>Math.atan2(x-eye[0],eye[1]-z),chimney=b(-366.17,-322.22)
 assert(chimney>b(...at(4.8,-.2))&&chimney<b(...at(6.4,-.2)))
 // Closed leaves stop the walker, the open right leaf lets him in.
 const free=(u,v)=>{const [x,z]=at(u,v);return D.circles.every(([a,c,r])=>Math.hypot(a-x,c-z)>r+.42)&&nearBlock(x,z)===null}
 assert(!free(2,0)&&!free(-1,.1));for(let v=8;v>-30;v-=.4)assert(free(5.35,v),'way in blocked at '+v)
 const g=letters(T);g.computeBoundingBox();assert(Math.abs(g.boundingBox.max.y-5.41)<.03&&Math.abs(g.boundingBox.min.x-.34)<.02&&g.boundingBox.max.x<6.4)
 assert.equal(barrier.length,13)
}
function nearBlock(x,z){
 for(const [poly,id] of D.blocks){
  if(D.openSites.includes(id))continue
  let inside=false
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
   const [a,b]=poly[i],[u,v]=poly[j],dx=u-a,dz=v-b
   const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
   if((x-a-t*dx)**2+(z-b-t*dz)**2<.48**2)return id
   if((b>z)!==(v>z)&&x<(u-a)*(z-b)/(v-b)+a)inside=!inside
  }
  if(inside)return id
 }
 return null
}
site.tick(0,-455,0)
scene.updateMatrixWorld(true)
const exhibition=scene.getObjectByName('25. novembar · izložba uz park')
assert.ok(exhibition)
// Inspect the gallery roof in its actual street coordinates. Even the
// corners of a pitched panel must stay inside the half-metre eaves.
const axis=Math.atan2(-18.08,18.89)
let roofPanels=0
exhibition.traverse(o=>{
 if(!o.isInstancedMesh)return
 const m=new T.Matrix4()
 for(let i=0;i<o.count;i++){
  o.getMatrixAt(i,m)
  const scale=new T.Vector3().setFromMatrixScale(m)
  if(scale.x<25.85||scale.z<.5)continue
  for(const side of [-1,1])for(const edge of [-1,1]){
   const q=new T.Vector3(side*.5,0,edge*.5).applyMatrix4(m)
   assert.ok(Math.abs((q.z+551)*Math.cos(axis)-(q.x-49.5)*Math.sin(axis))<.51,'roof crosses the street')
  }
  roofPanels++
 }
})
assert.equal(roofPanels,2)
scene.traverse(m=>{
 if(m.geometry)for(const a of Object.values(m.geometry.attributes))assert(a.array.every(Number.isFinite))
 if(m.instanceMatrix)assert(m.instanceMatrix.array.every(Number.isFinite))
})
for(const [name,x,z,a,y] of site.places){
 assert([x,z,a,y].every(Number.isFinite))
 assert.equal(nearBlock(x,z),null,name+' obstructed')
 for(const [X,Z,r] of D.circles)assert(Math.hypot(x-X,z-Z)>r+.5)
 site.tick(x,z,0)
 assert(scene.children.some(o=>o.visible))
 if(name.startsWith('Hotel')){
  const origin=new T.Vector3(x,ground(x,z)+1.7,z)
  const direction=new T.Vector3(Math.sin(a),Math.tan(y),-Math.cos(a)).normalize()
  const hits=new T.Raycaster(origin,direction,0,68).intersectObject(scene.children[0],true)
  assert(hits.length>0,name+' outside view')
 }
}
site.tick(1600,900,0)
assert(scene.children.every(o=>!o.visible))
console.log('PASS Konjuh hotel, halls, chimney, portico, culling and original road geometry',site.stats)
