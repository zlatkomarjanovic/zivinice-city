// Fronts, lamps, benches and shop names of the district (rows 8.1 to 8.5).
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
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
import {culture,prepareCulture,stageSeats} from './culture.js'
import {shopSigns} from './district-shops.js'
const ctx=new Proxy({}, {get:(obj,key)=>obj[key]??(()=>{})})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
const ids=D.blocks.map(t=>t[1])
prepareSchools(D);prepareCulture(D)
prepareCulture(D)
const center=culture({D,T,scene,chunks,ground,tex:{},mats})
scene.updateMatrixWorld(true)
const park=parkLayout({D,T,scene,ground,tex:{}})
const A=.585,at=(u,v)=>[-167.55+Math.cos(A)*u-Math.sin(A)*v,-683.49+Math.sin(A)*u+Math.cos(A)*v]
const near=(u,v,r)=>(scene.userData.fixtures||[]).filter(l=>{const [x,z]=at(u,v);return Math.hypot(l.x-x,l.z-z)<r&&l.y>ground(x,z)+2})
// 8.2: both fronts were black at 21:30.
assert(near(14,-66,9).length>=4,'lobby of the hall has no lamps '+near(14,-66,9).length)
assert(near(6,-80,10).length>=2,'gable of the hall has no floodlight')
assert(near(-49,-28,9).length>=5,'library entrance has no lamps')
assert(near(0,0,8).length>=3,'shop front on II ulica has no lamps')
// 8.2: no round repair on the walls of BKC and the hall.
for(const f of ['civic-bkc.js','civic-hall.js'])assert(!/mark\('patch1'/.test(readFileSync(f,'utf8')),'round patch in '+f)
// 8.4: benches stand on paving, clear of the machine, of posts and of each other.
assert(stageSeats.length>=8)
for(const [i,[u,v,turn]] of stageSeats.entries()){
 const c=Math.cos(turn),s=Math.sin(turn)
 for(const [x,z] of [[0,0],[-.9,.4],[.9,.4],[0,1.1]])assert(park.paved(...at(u+c*x-s*z,v+s*x+c*z))||center.paved(...at(u+c*x-s*z,v+s*x+c*z)),'bench off the paving '+[i,x,z])
 assert(Math.hypot(u-39.25,v+33.25)>3.4,'bench in the saw')
 for(const [U,V] of stageSeats.slice(i+1))assert(Math.hypot(u-U,v-V)>3)
}
// 8.4: the portrait lies on the wall, one print without a frame, at the left end seen from behind.
const mural=[];scene.traverse(o=>{if(o.name.startsWith('Dženo'))mural.push(o)})
assert.equal(mural.length,1,'portrait has a second part')
// 8.5: the shops beside ADEN carry the names of the film.
const text=shopSigns.map(s=>s[6].join(' ')).join('|')
for(const n of ['iNOVINE','Couture','MJENJAČNICA','Zlatar Begić','SATOVI Begić'])assert(text.includes(n),n)
console.log('PASS fronts, '+scene.userData.fixtures.length+' lamps, '+stageSeats.length+' benches, '+shopSigns.length+' shop names')
