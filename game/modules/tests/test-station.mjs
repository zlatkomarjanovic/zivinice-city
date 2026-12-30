import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {station,prepareStation} from './station.js'
import {bridges} from './bridges.js'
import {fuel} from './fuel.js'
import {TOWN} from './station-town.js'
import {MAIN,LOW,ARCADE} from './station-house.js'
import {wagonPoses,WAGON,YARD} from './station-yard.js'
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
 if(!type&&['white','pink','blue','flat','tile','metal','wood','glass','vitrine','sand','cream','apricot','ivory','hall','workshop','rail','road','path','stripe','districtSign','ivoryStone','skyglass','stone','silver','trim','charcoal','screen'].includes(k)){
  const xyz=new Float32Array(3*n)
  for(let j=0;j<n;j++)for(let i=0;i<3;i++)xyz[j*3+i]=data[(j+cursor)*4+i]*.001
  const g=new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(xyz,3))
  g.computeBoundingSphere()
  chunks.push([new T.Mesh(g,mats[k]),g.boundingSphere])
 }
 cursor+=n
}
globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){},strokeRect(){}})})}

const city={T,D,ground,mats,scene,chunks,tex:{}}
const ids=D.blocks.map(q=>q[1])
const corridorData=JSON.parse(readFileSync('../Assets/Street/corridor.json','utf8'))
prepareStation(D,{},corridorData)
prepareStation(D,{},corridorData)
assert.deepEqual(ids,D.blocks.map(q=>q[1]))
const span=bridges(city),trains=station(city,span)
assert(trains.length>7000)
assert.equal(trains.gateCount,6)
assert.equal(trains.places.length,4)
// The invented .39 m platform is gone: the yard lies .04 m above the terrain.
assert.equal(trains.height(-67.16,233.48),.04)
assert.equal(trains.height(-300,0),0)
const stationRow=corridorData.major.find(q=>q.osm==='way/944846880')
const fuelSet=fuel(city)
assert.equal(fuelSet.places.length,8)
assert(fuelSet.places[7][0].includes('OptiMax')&&fuelSet.paved(337,-305))
for(const [name,x,z,yaw] of [...trains.places,[stationRow.name,...stationRow.view],...fuelSet.places]){
 assert(name&&[x,z,yaw].every(Number.isFinite))
 for(const [coords,id] of D.blocks){
  let inPoly=false,near=100
  for(let i=0,j=coords.length-1;i<coords.length;j=i++){
   const [a,b]=coords[i],[c,d]=coords[j]
   const u=Math.min(1,Math.max(0,((x-a)*(c-a)+(z-b)*(d-b))/((c-a)**2+(d-b)**2||1)))
   near=Math.min(near,Math.hypot(x-a-u*(c-a),z-b-u*(d-b)))
   if((b>z)!=(d>z)&&x<(c-a)*(z-b)/(d-b)+a)inPoly=!inPoly
  }
  assert(!inPoly&&near>.51,name+' intersects '+id)
 }
 assert(Math.min(...D.circles.map(([a,b,r])=>Math.hypot(a-x,b-z)-r))>.51)
}
trains.tick(-67,232,1.67,12)
assert(trains.blocked(-76.41,240.31))
const locos=scene.children.filter(x=>x.name==='ŽFBH 661')
const loco=locos.find(m=>m.visible)
assert(loco&&locos.length>1)
assert(Math.hypot(loco.position.x+76.41,loco.position.z-240.31)<.1)
const previous=loco.position.clone()
trains.tick(-67,232,1.67,13)
assert(Math.abs(previous.distanceTo(loco.position)-11.84)<.12)
const crossing=trains.places.find(([name])=>name.includes('Oskova'))
trains.callTrain(...crossing.slice(1))
trains.tick(...crossing.slice(1,3),1.6,25)
assert(trains.blocked(-620.56,-654.14))
const approaching=[-595.1,-661.95,-1.87]
assert(trains.stopDistance(...approaching)>4&&trains.stopDistance(...approaching)<27)
assert.equal(trains.stopDistance(...approaching.slice(0,2),1.27),Infinity)
trains.tick(...crossing.slice(1,3),1.6,43)
assert(!trains.blocked(-620.56,-654.14))
assert.equal(trains.stopDistance(...approaching),Infinity)
for(let t=0;t<trains.perPass;t+=.327){
 trains.tick(-67,232,1.67,t)
 for(const loco of locos)assert(loco.position.toArray().every(Number.isFinite))
}
scene.traverse(m=>{
 if(!m.isMesh)return
 for(const attr of Object.values(m.geometry.attributes))assert(attr.array.every(Number.isFinite))
 if(m.instanceMatrix)assert(m.instanceMatrix.array.every(Number.isFinite))
})
console.log({route:trains.length,crossings:trains.gateCount,interval:trains.perPass,places:trains.places})

scene.updateMatrixWorld(true)
const stationBuilding=scene.getObjectByName('Željeznička stanica Živinice')
// The town side of Street View: a blank gable with one attic window, no name board, no
// clock, no canopy and no paved square. These were invented and must not come back.
stationBuilding.traverse(m=>assert(!/I V I N I C E|STANICA|T A X I|taksi|trg pred|Svjetlo pred|Sjena na trgu/.test(m.name),'invented town side is back: '+m.name))
{
 const angle=Math.atan2(-19.32,-21.38),c=Math.cos(angle),s=Math.sin(angle)
 const at=(u,v)=>[-66.15+c*u+s*v,231.94+s*u-c*v],H=stationBuilding.position.y
 // Rays towards the track meet nothing but the wall itself, 21.2 m from the origin.
 for(const u of [-13.2,-11.6,-10.2,-8.94,-7.4,-6,-4.6])for(const y of [1.4,2.4,3.6,5,6]){
  const [x,z]=at(u,-24),hit=new T.Raycaster(new T.Vector3(x,H+y,z),new T.Vector3(s,0,-c)).intersectObject(stationBuilding,true)[0]
  assert(hit&&Math.abs(hit.distance-2.8)<.09,'gable not blank at '+u+','+y+': '+hit?.distance+' '+hit?.object.name)
 }
 const attic=at(MAIN.u+.35+.12,-24),pane=new T.Raycaster(new T.Vector3(attic[0],H+9.5,attic[1]),new T.Vector3(s,0,-c)).intersectObject(stationBuilding,true)[0]
 assert(pane.distance>2.9,'attic window missing')
 // Cars stand on the gravel or the asphalt, clear of each other and of every solid thing.
 assert(trains.cars.length>=12)
 for(const [i,[x,z,yaw]] of trains.cars.entries()){
  assert(trains.height(x,z)>0,'car off the car park '+i)
  for(const [a,b] of trains.cars.slice(i+1))assert(Math.hypot(a-x,b-z)>2.2,'cars overlap '+i)
  for(const e of [-1.7,0,1.7])for(const [a,b,r] of D.circles)assert(Math.hypot(a-x-e*Math.sin(yaw),b-z+e*Math.cos(yaw))>r+.75,'car '+i+' in a post or shed')
 }
 for(const [p,h] of TOWN)assert(p.length>2&&h>0&&h<.1)
}
console.log('PASS blank town gable, car park and lane')

// ---- the building of the drone film ------------------------------------------------
{
 const angle=Math.atan2(-19.32,-21.38),c=Math.cos(angle),s=Math.sin(angle)
 const at=(u,v)=>[-66.15+c*u+s*v,231.94+s*u-c*v],H=stationBuilding.position.y
 // Walls and roof measured by rays, in metres above the origin of the plan.
 const cast=(p,d)=>new T.Raycaster(new T.Vector3(...p),new T.Vector3(...d).normalize()).intersectObject(stationBuilding,true)[0]
 const down=(u,v)=>{const [x,z]=at(u,v),hit=cast([x,H+30,z],[0,-1,0]);return hit?hit.point.y-H:null}
 const near=(a,b,e,t)=>assert(Math.abs(a-b)<e,t+' '+a+' instead of '+b)
 near(down(MAIN.u+.4,-9.5),MAIN.ridge-.4*(MAIN.ridge-MAIN.eave)/MAIN.half,.16,'main ridge')
 near(down(MAIN.u+MAIN.half-.25,-15),MAIN.eave+.3,.14,'main eave')
 near(down(4,LOW.v+.4),LOW.ridge-.53,.16,'low ridge')
 near(down(4,LOW.v+LOW.half-.2),LOW.eave+.25,.14,'low eave')
 const pitch=Math.atan((MAIN.ridge-MAIN.eave)/MAIN.half)*180/Math.PI,low=Math.atan((LOW.ridge-LOW.eave)/LOW.half)*180/Math.PI
 assert(pitch>47&&pitch<57&&low>47&&low<57)
 // Half hips: above the gable walls the roof falls towards the end as well.
 assert(down(MAIN.u,-.4)<MAIN.ridge-1&&down(MAIN.u,-21.2)<MAIN.ridge-.6&&down(LOW.end-.2,LOW.v)<LOW.ridge-1)
 // The arcade is open towards the track, between white pillars, and can be walked.
 for(const u of [1.9,4.4,6.9,9.3,11.8]){
  const [x,z]=at(u,-2.4)
  assert(trains.height(x,z)>0&&!trains.blocked(x,z,.35))
  const poly=D.blocks.find(q=>q[1]===944846880)[0]
  let hit=false
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [a,b]=poly[i],[d,e]=poly[j];if((b>z)!==(e>z)&&x<(d-a)*(z-b)/(e-b)+a)hit=!hit}
  assert(!hit,'arcade closed at '+u)
  const [ox,oz]=at(u,4),y=H+1.6,front=cast([ox,y,oz],[-s,0,c])
  assert(front&&front.distance>4-ARCADE.back-.3,'the arcade bay at '+u+' is filled')
 }
 // Nothing invented remains: no canopy, no platform, no blue steel on the track side.
 stationBuilding.traverse(m=>assert(!/perona|tiles|stucco/.test(m.name),m.name))
 let faces=0
 stationBuilding.traverse(m=>{
  if(!/^Staničn/.test(m.name)||!m.geometry)return
  const p=m.geometry.attributes.position,n=m.geometry.attributes.normal,i=m.geometry.index
  const a=new T.Vector3(),b=new T.Vector3(),d=new T.Vector3(),q=new T.Vector3()
  for(let k=0;k<i.count;k+=3){
   a.fromBufferAttribute(p,i.getX(k));b.fromBufferAttribute(p,i.getX(k+1));d.fromBufferAttribute(p,i.getX(k+2));q.fromBufferAttribute(n,i.getX(k))
   assert(b.sub(a).cross(d.sub(a)).dot(q)>=0,m.name+' is inside out')
   faces++
  }
 })
 console.log({stationTriangles:faces})
 assert(faces<130000)
 // Parked wagons: on their own track, clear of the running line and of every road.
 const wagons=wagonPoses(),line=D.roads.filter(q=>q[0]==='rail').map(q=>q[2])
 assert.equal(wagons.length,20)
 const parked=scene.children.filter(m=>m.name==='Parkirani teretni niz')
 assert.equal(parked.length,2)
 assert(!parked.some(m=>/vagon/.test(m.name)),'the cook would treat them as the moving train')
 for(const w of wagons)for(const e of [-WAGON/2,0,WAGON/2]){
  const [x,z]=at(w.u+e*Math.cos(w.r),w.v+e*Math.sin(w.r))
  assert(trains.blocked(x,z,.3))
  let own=1e9
  for(const p of line)for(let j=1;j<p.length;j++){
   const [a,b]=p[j-1],[d,q]=p[j],t=Math.max(0,Math.min(1,((x-a)*(d-a)+(z-b)*(q-b))/((d-a)**2+(q-b)**2)))
   own=Math.min(own,Math.hypot(x-a-t*(d-a),z-b-t*(q-b)))
  }
  assert(own<.25,'wagon off its track '+own)
  for(const [kind,width,p] of D.roads)if(kind!=='rail')for(let j=1;j<p.length;j++){
   const [a,b]=p[j-1],[d,q]=p[j],t=Math.max(0,Math.min(1,((x-a)*(d-a)+(z-b)*(q-b))/((d-a)**2+(q-b)**2)))
   assert(Math.hypot(x-a-t*(d-a),z-b-t*(q-b))>width/2+.3,'wagon on a road')
  }
 }
 for(let t=0;t<trains.perPass;t+=.9){
  trains.tick(-67,232,1.67,t)
  for(const m of scene.children)if(m.visible&&/vagon|ŽFBH/.test(m.name))for(const w of wagons){
   const [x,z]=at(w.u,w.v),dx=m.position.x-x,dz=m.position.z-z,f=angle-w.r
   const along=Math.abs(dx*Math.cos(f)+dz*Math.sin(f)),across=Math.abs(dz*Math.cos(f)-dx*Math.sin(f))
   assert(along>13.2||across>3.2,'train touches a parked wagon '+along+' '+across)
  }
 }
 assert(YARD.length>8)
 console.log('PASS measured roofs, open arcade, outward faces, 20 parked wagons clear of the running line')
}
