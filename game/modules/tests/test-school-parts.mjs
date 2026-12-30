// Checks of the rebuilt school grounds without a graphics card: counts from the film, contact
// with the ground, closed triangles, trees and solids clear of the paved ways.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {schools,prepareSchools} from './schools.js'
import {walkSchool,prepareWalkSchool} from './walk-school.js'
import {plan,place,inside} from './school-kit.js'
import {frame,size} from './school-block.js'
import {oskova} from './mobility.js'
import {streetCut} from './highway.js'
import {outline as houses} from './school-houses.js'
import {at as chapelFrame} from './school-chapel.js'
const D=JSON.parse(readFileSync('../Assets/Street/world.json','utf8'))
// The ground of the game: survey grid, the raised banks of the Oskova and the street cut.
const ground=(x,z)=>oskova(x,z)+streetCut(x,z)+grid(x,z),grid=(x,z)=>{
 const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
 const at=r=>(1-a)*D.grid[r][i]+a*D.grid[r][i+1]
 return (1-b)*at(j)+b*at(j+1)
}
globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){},strokeRect(){},clearRect(){}})})}
prepareSchools(D);prepareWalkSchool(D)
const scene=new T.Scene(),city={D,T,scene,chunks:[],ground,tex:{},mats:{}}
const campus=schools(city),walk=walkSchool(city)
scene.updateMatrixWorld(true)
const names=['Prva osnovna škola','Kapelica sv. Ante Padovanskoga','Park kod Prve osnovne','Školska · kuća na zavoju']
const budget={},key=m=>m.name.split(' · ').at(-1)
let bad=0
for(const g of scene.children){
 const own=names.find(n=>g.name===n||g.name===n+' · detalji')
 if(!own)continue
 const far=!g.name.endsWith('detalji')
 g.traverse(m=>{
  if(!m.isMesh||m.isInstancedMesh||m.rotation.y)return
  const p=m.geometry.attributes.position,n=m.geometry.attributes.normal,b=budget[own]??={far:0,near:0,calls:0}
  b[far?'far':'near']+=p.count/3;b.calls++
  for(let i=0;i<p.count;i+=3){
   const v=k=>new T.Vector3().fromBufferAttribute(p,i+k),a=v(0),e=v(1).sub(a),f=v(2).sub(a),c=e.cross(f)
   // Winding and normal must agree, or a face is black or missing in the game.
   if(c.length()>1e-7&&n&&c.dot(new T.Vector3().fromBufferAttribute(n,i))<0)bad++
  }
 })
}
assert.equal(bad,0,'faces with the wrong side out')
console.log(budget)
for(const b of Object.values(budget))assert(b.far+b.near<60000)
// No triangle group hangs in the air: walls and posts reach below the ground.
const solidKeys=['peach','peachLow','gym','gymLow','plinth','stoneWall','maroon','brown','yellowWall']
for(const own of names)for(const k of solidKeys){
 let low=Infinity
 scene.children.filter(g=>g.name.startsWith(own)).forEach(g=>g.traverse(m=>{
  if(!m.isMesh||key(m)!==k)return
  const p=m.geometry.attributes.position
  for(let i=0;i<p.count;i++)low=Math.min(low,p.getY(i)-ground(p.getX(i),p.getZ(i)))
 }))
 if(low<Infinity)assert(low<.2,own+' '+k+' floats '+low.toFixed(2))
}
// Trees stand beside the paving and outside the walls.
const solids=D.blocks.filter(([,id])=>!D.openSites.includes(id)),local=D.trees.filter(([x,z])=>{const [s,t]=plan(frame,x,z);return s>-50&&s<85&&t>-45&&t<60})
for(const [x,z] of local){
 assert(!campus.paved(x,z)&&!walk.paved(x,z),'tree on paving '+plan(frame,x,z).map(v=>v.toFixed(1)))
 const hit=solids.find(([p])=>inside(p,x,z))
 assert(!hit,'tree inside '+hit?.[1]+' '+plan(frame,x,z).map(v=>v.toFixed(1)))
}
// Entrance: from the gate across the yard to the canopy steps without a solid in the way.
const free=(s,t)=>{const [x,z]=place(frame,s,t);return !solids.some(([p])=>inside(p,x,z))&&!D.circles.some(([a,b,r])=>Math.hypot(a-x,b-z)<r+.25)}
for(const line of [[[20,29],[20,10],[7.6,10],[7.6,4.2]],[[-44,-2],[-14,-2]],[[-24,2],[-23.8,8],[-20.6,12],[-19.6,19],[-11.4,33]],[[60,20],[40,20],[22.5,19]]])
 for(let j=1;j<line.length;j++)for(let i=0;i<=40;i++){
  const p=line[j].map((v,k)=>line[j-1][k]+(v-line[j-1][k])*i/40)
  assert(free(...p),'way blocked at '+p.map(v=>v.toFixed(1)))
  const [x,z]=place(frame,...p);assert(campus.paved(x,z),'way not paved at '+p.map(v=>v.toFixed(1)))
 }
// Inside the main wing nobody walks, the old full court and the fountain are gone.
assert(!free(30,-7)&&!free(8,24))
assert(!D.circles.some(([x,z])=>Math.hypot(x+483.54,z+725.32)<.5))
// 17 bays on three floors: count window heads along the main facade by rays.
const ray=(o,d,far)=>new T.Raycaster(new T.Vector3(...o),new T.Vector3(...d),0,far).intersectObjects(scene.children,true)
const glassAt=(s,y)=>{const [x,z]=place(frame,s,2.4),[u,v]=place(frame,s,-3),l=Math.hypot(u-x,v-z);return ray([x,y,z],[(u-x)/l,0,(v-z)/l],4).some(h=>key(h.object)==='glass')}
const lift=ground(...place(frame,10,0))-grid(...place(frame,10,0))
for(const y of [9.3+lift,12.6+lift]){
 let n=0,on=false
 for(let s=.05;s<size.main.s[1];s+=.05){const g=glassAt(s,y);if(g&&!on)n++;on=g}
 assert.equal(n,size.bays,'windows on the main facade at '+y)
}
// Every wall meets the ground: a ray just above the paving hits masonry on all sides.
const foot=(name,p)=>{
 let area=0
 p.forEach(([a,b],i)=>{const [c,d]=p[(i+1)%p.length];area+=a*d-c*b})
 p.forEach(([a,b],i)=>{
  const [c,d]=p[(i+1)%p.length],l=Math.hypot(c-a,d-b),w=area>0?1:-1,nx=(d-b)/l*w,nz=(a-c)/l*w
  for(let u=.6;u<l-.5;u+=1.1){
   const x=a+(c-a)*u/l+nx,z=b+(d-b)*u/l+nz,h=ray([x,ground(x,z)+.25,z],[-nx,0,-nz],4)
   // North side: the open corner of the hall and the lean-to stand on posts in the film too.
   if(!h.length&&plan(frame,x,z)[1]> -20)gaps.push(name+' '+plan(frame,x,z).map(v=>v.toFixed(1)))
  }
 })
}
const gaps=[]
for(const id of [198669882,238691546,238691549])foot(id,D.blocks.find(q=>q[1]===id)[0])
for(const [k,p] of Object.entries(houses))foot(k,p)
if(gaps.length)console.log(gaps.join('\n'))
assert.equal(gaps.length,0,'walls that do not reach the ground')
const [cx,cz]=place(chapelFrame,.05,8),[dx,dz]=place(chapelFrame,.05,0),l=Math.hypot(dx-cx,dz-cz)
const door=ray([cx,ground(cx,cz)+1,cz],[(dx-cx)/l,0,(dz-cz)/l],12)[0]
assert(Math.abs(door.distance-(8-2.72+.32))<.12,'chapel door depth '+door.distance)
console.log('PASS',local.length,'trees,',D.blocks.filter(([,id])=>typeof id==='string'&&id.startsWith('school-')).length,'fences and planters')
