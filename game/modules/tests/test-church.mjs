import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createCanvas} from '@napi-rs/canvas'
import {readParish} from './parish-assets.mjs'
import {church,prepareChurch} from './church.js'
import {shell} from './church-parts.js'
import {covers} from './parish-garage.js'
import {nearPlanes} from './parish-near-planes.mjs'
import {ceilingAt,steps,deck,mound,bell,cross,glazing} from './church-shell.js'
import {seats,standing} from './congregation.js'
import {fences,inLot} from './garden.js'
import {schools,prepareSchools} from './schools.js'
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
 if(!type&&['white','pink','blue','flat','tile','metal','wood','glass','vitrine','sand','stone','trim','bronze','greenRoof','patina','ivoryStone','cream','olderTile','charcoal','stucco1','joinery','silver','firedBrick'].includes(k)){
  const xyz=new Float32Array(3*n)
  for(let j=0;j<n;j++)for(let i=0;i<3;i++)xyz[j*3+i]=data[(j+cursor)*4+i]*.001
  const g=new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(xyz,3))
  g.computeBoundingSphere()
  chunks.push([new T.Mesh(g,mats[k]),g.boundingSphere])
 }
 cursor+=n
}
// School signs still use a canvas in this combined scene.
globalThis.document={createElement:()=>createCanvas(1,1)}
const ids=D.blocks.map(t=>t[1])
prepareSchools(D);prepareSchools(D)
assert.deepEqual(D.blocks.slice(0,ids.length).map(t=>t[1]),ids)
for(const id of [198669882,198669884,198669880,238691771])assert.equal(D.blocks.filter(t=>t[1]===id).length,1)
assert.equal(D.blocks.find(t=>t[1]===198669880)[0].length,16)
const read=k=>JSON.parse(readFileSync('../Assets/Street/'+k+'-graded.json','utf8'))
const homes=read('homes'),corridor=read('corridor')
prepareChurch(D,homes,corridor)
const n=D.blocks.length
prepareChurch(D,homes,corridor)
assert.equal(D.blocks.length,n)
assert(D.openSites.includes(198670558))
assert.deepEqual(D.blocks.slice(0,ids.length).map(t=>t[1]),ids)
assert(!corridor.facades.some(([i])=>i===60))
assert(!homes.links.some(([i])=>i===5812))
const city={T,parishAssets:await readParish(T),D,scene,chunks,ground,mats,tex:{}}
const parish=church(city),campus=schools(city)
assert(scene.getObjectByName('Krštenje na Jordanu'))
assert(scene.getObjectByName('Bočni vitraž'))
// Eight kinds of people, one instanced set each, and the hymn books.
const crowd=scene.getObjectByName('Vjernici').children
assert.equal(crowd.filter(o=>o.name.startsWith('Vjernik')).reduce((n,o)=>n+o.count,0),seats.length+standing.length)
assert(crowd.find(o=>o.name==='Pjesmarice').count>8)
for(let r=0;r<8;r++){const t=seats.filter(s=>s[2]===r).map(s=>s[0]);assert.equal(new Set(t).size,t.length,'copies in one bench')}
const portraits=['Bogorodica s Djetetom','Krštenje · mala slika'].map(name=>scene.getObjectByName(name))
assert.equal(portraits[0].material.map,portraits[1].material.map)
for(let j=0;j<4;j++){
 assert(portraits[0].geometry.attributes.uv.getX(j)<.5)
 assert(portraits[1].geometry.attributes.uv.getX(j)>.5)
}
assert.equal(scene.getObjectByName('Božić').children.length,2)
const x=-722.44,z=-1272.56,a=-.327
const at=(u,v)=>[x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a)]
for(const [i,v] of [-3.51,-3.75,-4.06,-4.4].entries()){
 const p=at(.5,v)
 const h=parish.height(...p)+ground(...p)-ground(x,z)-1.61
 assert(Math.abs(h-i*.15)<.0001)
}
assert(campus.paved(-482,-723))
// The drone film shows lawn where a drive ran along the west side until December 2026.
assert(!parish.paved(...at(-19,-14))&&!parish.paved(...at(-17,16)))
assert(!parish.paved(...at(-42,-24)))
// The pin on the south lawn was separated by a fence. Check both branches
// up to the mapped street, including the join at the road end.
const street=at(26.922,70.218)
assert(D.roads.some(([,w,path])=>w===5&&path.some(([x,z])=>Math.hypot(x-street[0],z-street[1])<.02)))
for(const path of [[[0,17],[-.2,32],[1.2,42],[2.4,50],[4.6,56],[9,60.5],[15,63.5],[24,67.4],[26.922,70.21]],[[4,20.4],[12,20.5],[30,20.9],[34,23.9],[34.9,30],[33.6,38],[32.3,44],[32,58],[29,65],[26.922,70.21]]]){
 for(let j=1;j<path.length;j++)for(let i=0;i<101;i++){
  const pt=path[j].map((x,t)=>x+(path[j-1][t]-x)*i/100)
  assert(parish.paved(...at(...pt)),JSON.stringify(pt))
 }
}
const residence=D.blocks.find(t=>t[1]===-64407)[0]
assert(residence.every(([u,v])=>(u-x)*Math.cos(a)+(v-z)*Math.sin(a)>15.9))
// Four equal wings: every gable ridge climbs from the pyramid to its tip, by the amount the
// owner asked to see, and all four tips stand level.
const roof=scene.getObjectByName('copper').geometry.attributes.position
const tips=new Set();let peak=0
for(let i=0;i<roof.count;i++){
 const [u,h,v]=[roof.getX(i),roof.getY(i),roof.getZ(i)]
 peak=Math.max(peak,h)
 if(Math.max(Math.abs(u),Math.abs(v))>shell.nose-1e-4){tips.add([u,v].map(q=>Math.round(q)).join());assert(Math.abs(h-shell.ridge)<1e-3&&Math.min(Math.abs(u),Math.abs(v))<1e-3)}
}
assert.equal(tips.size,4);assert(Math.abs(peak-shell.apex)<1e-4)
// Skin of the copper: the pans differ in tone, the normals of the hammered sheet stay within
// a few degrees of the plane, and no picture carries the tone, so nothing repeats from the air.
{
 const g=scene.getObjectByName('copper').geometry,c=g.attributes.color,n=g.attributes.normal,p=g.attributes.position,A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3(),N=new T.Vector3(),tones=new Set()
 let bent=0,count=0
 for(let i=0;i<p.count;i+=3){
  A.fromBufferAttribute(p,i);B.fromBufferAttribute(p,i+1).sub(A);C.fromBufferAttribute(p,i+2).sub(A)
  const face=B.cross(C);if(face.length()<1e-5)continue
  face.normalize();N.fromBufferAttribute(n,i);count++
  const turn=face.dot(N);assert(turn>.93,'copper normal '+turn)
  if(turn<.9999)bent++
  tones.add(Math.round(c.getY(i)*200))
 }
 assert(bent>count*.5&&tones.size>25&&count<60000,[bent,count,tones.size].join())
 console.log({copperTriangles:count})
}
// The house, the garage and the yard: no two faces within 24 mm of each other. That is what
// flickered beside the church (63 places in the house, two roofs inside each other on the garage).
{
 const house=scene.getObjectByName('Župni dvor'),parts=house.children.filter(m=>m.isMesh&&!m.isInstancedMesh)
 const close=nearPlanes(parts,T)
 assert.equal(close.length,0,JSON.stringify(close.slice(0,4)))
 assert(D.openSites.includes(198926090))
 // From outside the first face hit shows its front, so nothing can be looked through.
 house.updateMatrixWorld(true)
 const look=new T.Raycaster(),from=new T.Vector3(),to=new T.Vector3(),kept=parts.map(m=>m.material),plain=new T.MeshBasicMaterial({side:T.DoubleSide}),bad=[]
 for(const m of parts)m.material=plain
 const seen=(cu,cv,ru,rv,top,n)=>{
  for(let i=0;i<n;i++){
   const t=i*2.39996,h=.8+(i*.618%1)*3.5,r=26,a=.2+(i*.7548%1)*top,p=(i*.5698%1)*2-1
   from.set(cu+Math.cos(t)*r,h,cv+Math.sin(t)*r);to.set(cu-Math.sin(t)*p*ru,a,cv+Math.cos(t)*p*rv)
   from.applyMatrix4(house.matrixWorld);to.applyMatrix4(house.matrixWorld);look.set(from,to.sub(from).normalize())
   const hit=look.intersectObjects(parts,false)[0]
   if(hit&&hit.face.normal.dot(look.ray.direction)>.02)bad.push([house.worldToLocal(hit.point.clone()).toArray().map(q=>+q.toFixed(2)),hit.object.name].join())
  }
 }
 seen(24.4,9.5,5,5,10,1400);seen(29.5,-18.5,5,3,4.5,700)
 parts.forEach((m,i)=>{m.material=kept[i]})
 assert(bad.length<8,'faces seen from behind '+bad.length+' '+bad.slice(0,12).join(' | '))
 const X=-722.44,Z=-1272.56
 for(const [m] of chunks){
  if(['grass','path','road','stripe','park','yard','plaza','square','forest','pitch','water','field'].some(k=>mats[k]===m.material))continue
  const p=m.geometry.attributes.position
  for(let i=0;i<p.count;i+=3){
   const ax=p.getX(i),az=p.getZ(i),bx=p.getX(i+1),bz=p.getZ(i+1),cx=p.getX(i+2),cz=p.getZ(i+2)
   if(Math.abs((bx-ax)*(cz-az)-(cx-ax)*(bz-az))+Math.abs(p.getY(i)-p.getY(i+1))+Math.abs(p.getY(i)-p.getY(i+2))<1e-6)continue
   const x=(ax+bx+cx)/3-X,z=(az+bz+cz)/3-Z
   if(Math.abs(x)>45||Math.abs(z)>60)continue
   assert(!covers(x*Math.cos(a)+z*Math.sin(a),z*Math.cos(a)-x*Math.sin(a),.3),'old garage is still drawn')
  }
 }
}
assert(shell.ridge-shell.inner>.3&&shell.ridge-shell.inner<.6,'visible rise of the ridge')
// Nothing hangs through the roof or stands outside the walls.
assert(ceilingAt(0,0)>17&&ceilingAt(8.9,8.9)<2)
const near=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])
assert(near([bell.u,bell.v],[-12.95,12.83])<.01&&near([cross.u,cross.v],[-6.65,17.42])<.01)
assert.equal(deck(0,12),1.61);assert(Math.abs(deck(0,16.6)-steps.foot-steps.rise)<1e-9)
// Lawn beside the paving lies just below it and reaches the terrain within nine metres.
assert(Math.abs(mound(-12,0)-1.09)<.05&&mound(-20,0)===0&&mound(16.1,8)<.02)
assert(glazing.side.length===4&&glazing.south.length===6)
for(const [u,v,p,q] of fences)assert(Number.isFinite(u+v+p+q))
assert(inLot(-20,20)&&!inLot(-20,-18)&&inLot(30,0))
assert(scene.getObjectByName('Božić').children.length)
assert(scene.getObjectByName('Vjernici').children.length)
// The shafts belong to the sun, not to the clock: gone at night, there again by day.
const sky=new Array(32).fill(0);Object.assign(sky,[0,0,0,.5,.6,.6]);sky[21]=0;scene.userData.lightState=sky
parish.tick(...at(0,2),1.78,1,100)
assert.equal(scene.getObjectByName('Dnevna svjetlost').visible,false)
sky[21]=1
parish.tick(...at(0,2),1.78,0,116)
assert.equal(scene.getObjectByName('Dnevna svjetlost').visible,true)
let prev=0
const walls=D.blocks.slice(ids.length+2).map(([p])=>p)
for(let i=0;i<=91;i++){
 const [u,v]=at(0,18-.24*i),h=parish.height(u,v)+ground(u,v)
 assert(h+.007>=prev&&(!prev||h-prev<.25))
 prev=h
 for(const polygon of walls)for(let j=0;j<4;j++){
  const [x,z]=polygon[j],[a,b]=polygon[(j+1)%4],p=a-x,q=b-z
  const t=Math.min(1,Math.max(0,((u-x)*p+(v-z)*q)/(p*p+q*q)))
  assert(Math.hypot(u-x-t*p,v-z-t*q)>.48,'aisle blocked')
 }
}
const doors=[]
let instances=0
scene.traverse(o=>{
 if(o.material?.customProgramCacheKey().startsWith('parishInterior6')){
  const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader}
  o.material.onBeforeCompile(shader)
  assert(shader.fragmentShader.includes('texture2D(parishContact'))
  assert.equal(shader.uniforms.parishContact.value.image.data.length,256*256)
  if(o.material.customProgramCacheKey().endsWith('floor'))assert(shader.fragmentShader.includes('naveColour('))
  if(o.material.customProgramCacheKey().endsWith('oak'))assert(shader.fragmentShader.includes('texture2D(parishWood'))
 }
 if(o.material?.customProgramCacheKey()==='naveVisitors2'){
  const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader}
  o.material.onBeforeCompile(shader)
  assert.equal(o.geometry.attributes.coat.count,o.count)
  assert(shader.fragmentShader.includes('diffuseColor.rgb*=vCoat')&&shader.vertexShader.includes('upPosition'))
 }
 if(o.name==='Vrata')doors.push(o)
 if(!o.geometry)return
 for(const a of Object.values(o.geometry.attributes))assert(a.array.every(Number.isFinite))
 if(o.instanceMatrix){
  instances+=o.count;assert(o.instanceMatrix.array.every(Number.isFinite))
 }
})
assert.equal(doors.length,2)
assert.equal(scene.getObjectByName('Božić').visible,false)
const pose=new T.Matrix4(),place=new T.Vector3()
for(const o of crowd.filter(o=>o.name.startsWith('Vjernik'))){
 const {position,upPosition}=o.geometry.attributes
 const range=p=>{let a=9,b=0;for(let i=0;i<p.count;i++){a=Math.min(a,p.getY(i));b=Math.max(b,p.getY(i))}return [a,b]}
 const sit=range(position),up=range(upPosition)
 assert(sit[0]>=-.003&&sit[1]>1.16&&sit[1]<1.68&&Math.abs(up[0])<.003&&up[1]>1.5&&up[1]<1.95)
 for(let i=0;i<o.count;i++){o.getMatrixAt(i,pose);place.setFromMatrixPosition(pose);assert(Math.abs(place.x)>1.65)}
}
// The benches rise and sit down again within one round.
const risen=()=>{let n=0;for(const o of crowd)if(o.geometry.attributes.beat)for(let i=0;i<o.count;i++)n+=o.geometry.attributes.beat.getY(i)>.5;return n}
parish.tick(...at(0,2),1.78,0,20e3);assert.equal(risen(),standing.length)
parish.tick(...at(0,2),1.78,0,125e3);assert(risen()>standing.length+20&&risen()<seats.length+standing.length)
parish.tick(...at(0,2),1.78,0,175e3);assert.equal(risen(),standing.length)
parish.tick(...at(0,11),1.78,0,175200)
for(const d of doors)assert(Math.abs(d.rotation.y)>.34)
scene.updateMatrixWorld(true)
const ray=new T.Raycaster(new T.Vector3(...[x,ground(x,z)+1.61+1.71,z]),new T.Vector3(Math.sin(a),0,-Math.cos(a)))
const front=ray.intersectObjects([...scene.children,...chunks.map(([m])=>m)])
assert(front.length>0&&front[0].distance>4&&front[0].distance<10,'altar view was obstructed')
const [sx,sz]=at(0,10)
const towardAltar=new T.Raycaster(new T.Vector3(sx,ground(x,z)+1.61+1.71,sz),new T.Vector3(Math.sin(a),0,-Math.cos(a)))
const entry=towardAltar.intersectObjects([...scene.children,...chunks.map(([m])=>m)])
assert(entry.length&&entry[0].distance>12,'entrance sightline obstructed after door swing')
assert(parish.places.length===7)
const yard=scene.getObjectByName('Župno dvorište')
assert(yard.getObjectByName('Travnjak').material.map.image.width>=1024)
assert(yard.getObjectByName('Šimšir').count>=30)
const rows=yard.children.filter(o=>o.name==='Lipa · krošnja')
assert(rows.length===4&&rows.every(o=>o.geometry.index.count>7000))
const plots=yard.children.filter(o=>o.name==='Trava')
parish.tick(...at(-2.95,28.62),1.7,0,222)
assert(plots.some(o=>o.visible)&&plots.some(o=>!o.visible))
const matrix=new T.Matrix4()
for(const plot of plots)for(let j=0;j<plot.count;j++){
 plot.getMatrixAt(j,matrix)
 const [u,,v]=matrix.elements.slice(12)
 assert(!parish.paved(...at(u,v)),'Grass on a path')
}
parish.tick(...at(0,0),1.7,0,238)
assert(!plots.some(o=>o.visible))
assert.equal(yard.getObjectByName('Djetelina').visible,false)
console.log('PASS church entrance, steps, aisle, sightline, annex and park, finite geometry,',instances,'instances')
