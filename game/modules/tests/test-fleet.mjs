// The cooked car fleet: five levels per model within budget, every kind of
// surface present, light occlusion in range, the same size at each level and
// wheels that stand on the ground.
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import * as T from 'three'
import {carLook,useFleet,streetFleet,streetModel,fleetGeometry,fleetParts} from './fleet.js'
import {SHARE} from './traffic.js'
const raw=readFileSync('../Assets/Kit/car_fleet.glb'),{scene}=await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'')
const parts=new Map();scene.traverse(o=>{if(o.isMesh)parts.set(o.name,o)})
const models=[...new Set([...parts.keys()].map(n=>n.replace(/_\d$/,'')))],LIMIT=[24600,5976,1500,450,130],WIDE=[38000,9000,3010,530,130],total=[0,0,0,0,0]
assert(models.length>=29,'models '+models.length)
// Cars prepared from openly licensed models. Each needs its own wheel and a
// line with source, author and licence in CREDITS.md.
useFleet({has:n=>n==='car_fleet',get:()=>scene})
// Cached topology must not leak damage, steering or paint to the next driver.
for(const name of models){
 const a=fleetParts(name,0x888888),b=fleetParts(name,0x112233)
 assert.notEqual(a.material[0],b.material[0])
 assert.equal(a.wheels.length,b.wheels.length)
 const meshes=p=>[p.body,...p.wheels.map(w=>w.mesh)]
 const next=meshes(b)
 for(const [i,m] of meshes(a).entries()){
  const g=m.geometry,h=next[i].geometry
  assert.notEqual(g.index.array.buffer,h.index.array.buffer)
  assert.notEqual(g.attributes.position.array.buffer,h.attributes.position.array.buffer)
  assert.deepEqual(g.index.array,h.index.array)
  assert.deepEqual(g.attributes.position.array,h.attributes.position.array)
  assert.equal(g.groups.reduce((s,row)=>s+row.count,0),g.index.count)
 }
}
const OPEN='golf2 golf4 passat tiguan merc astra van truck bus a3 bmw4 e34 e46 q7 duster tucson superb felicia zastava punto fiat126 jetta scania'.split(' ')
{
 const credits=readFileSync('CREDITS.md','utf8')
 for(const m of OPEN){
  const data=readFileSync('../Assets/Kit/car_'+m+'.glb'),meta=JSON.parse(data.subarray(20,20+data.readUInt32LE(12)))
  assert(meta.nodes.some(n=>n.name==='WHEEL'),m+' has no wheel of its own')
  assert(credits.split('\n').some(l=>l.startsWith('| '+m+' |')&&/sketchfab\.com\/3d-models\/[0-9a-f]{32}/.test(l)&&/CC BY 4\.0/.test(l)),m+' is not credited')
 }
 // In the streets every car is one of them.
 for(const m of Object.keys(SHARE))for(let i=0;i<60;i++){
  const n=streetModel(m,i*2.71+13);assert(OPEN.includes(n),m+' drives as '+n)
  assert.equal(streetModel(n,i*2.71+13),n,'a replaced car is replaced again')
 }
}
const have=readdirSync('../Assets/Kit').filter(f=>/^car_.*\.glb$/.test(f)&&f!=='car_fleet.glb').length
for(const m of models){
 let size
 for(let l=0;l<5;l++){
  const part=parts.get(m+'_'+l);assert(part,m+' level '+l);const g=fleetGeometry(part),limit=OPEN.includes(m)?WIDE:LIMIT
  const n=g.index.count/3;total[l]+=n;assert(n<=limit[l]+(m==='truck'&&l===4?60:1),m+' level '+l+' has '+n)
  const tone=g.attributes.tone,hub=g.attributes.hub,kinds=new Set();let shade=0,dark=0
  for(let i=0;i<tone.count;i++){const a=tone.getW(i)*(tone.normalized?1:1/255);shade+=a;if(a<.02)dark++;kinds.add(Math.round(hub.getW(i)*(hub.normalized?32767:1))%10)}
  assert(shade/tone.count>.45&&dark/tone.count<.05,m+' level '+l+' occlusion '+(shade/tone.count).toFixed(2)+', black corners '+dark)
  // The far levels leave the mirrors away: 0.47 m on the van.
  // The rear lamps of the bus are smaller than a hand and leave with level 1.
  for(const k of l<3?(m==='bus'&&l?[0,1,4,6]:[0,1,4,5,6]):[0,1])assert(kinds.has(k),m+' level '+l+' without kind '+k)
  g.computeBoundingBox();const s=g.boundingBox.getSize(new T.Vector3())
  if(!l)size=s;else assert(Math.abs(s.x-size.x)<(l<3?.3:.48)&&Math.abs(s.y-size.y)<.14&&Math.abs(s.z-size.z)<(l<4?.2:.25),m+' level '+l+' size '+s.toArray().map(v=>v.toFixed(2))+' of '+size.toArray().map(v=>v.toFixed(2)))
  assert(Math.abs(g.boundingBox.min.y)<.06,m+' level '+l+' stands at '+g.boundingBox.min.y)
 }
}
// Head lamps look forward and rear lamps back, on both sides of every open car.
// The Golf II once had one yellow rear lamp, the lenses of four cars were dark glass.
for(const m of OPEN)for(let l=0;l<3;l++){
 const g=fleetGeometry(parts.get(m+'_'+l)),P=g.attributes.position,hub=g.attributes.hub,ix=g.index.array,area={}
 for(let i=0;i<ix.length;i+=3){
  const k=Math.round(hub.getW(ix[i])*(hub.normalized?32767:1))%10;if(k!==4&&k!==5)continue
  const [a,b,c]=[0,1,2].map(q=>new T.Vector3().fromBufferAttribute(P,ix[i+q])),s=b.clone().sub(a).cross(c.clone().sub(a)).length()/2
  if((k===4)===(a.z<0))area[k+(a.x<0?'l':'r')]=(area[k+(a.x<0?'l':'r')]||0)+s
 }
 if(m==='bus'&&l)continue
 for(const k of ['4l','4r','5l','5r'])assert(area[k]>.002,m+' level '+l+' lamp '+k+' '+area[k])
 for(const k of [4,5]){const q=area[k+'l']/area[k+'r'];assert(q>.5&&q<2,m+' level '+l+' uneven lamps '+k+' '+q.toFixed(2))}
}
const paints=new Set(),plates=new Set();for(let i=0;i<300;i++){const a=carLook(i*3.7,'golf4');paints.add(JSON.stringify(a.tone??a.paint??a));plates.add(JSON.stringify(a.plate??a))}
// The page compiles only what it sees before the first frame. Every shader of
// the fleet has to be visible then, even with no car in view, and gone later:
// otherwise the first car of a level stops the drive while it compiles.
{
 const town=new T.Scene(),fleet=streetFleet(town)
 const seen=()=>{const m=new Set(),one=new Set();town.traverseVisible(o=>{if(/^(City|Mid|Distant) traffic$|^Fleet shader$/.test(o.name))for(const q of [].concat(o.material))(o.isInstancedMesh?m:one).add(q.name)});return [[...m].sort().join(),[...one].sort().join()]}
 const pass=()=>{fleet.moving.begin();fleet.moving.end()}
 const cam=new T.PerspectiveCamera(60,1,.1,800),view={vehicle:()=>true}
 for(const x of [1,2,1101]){
  const look=carLook(10,'golf4')
  fleet.park({x,z:0,model:look.model,look,matrix:new T.Matrix4().makeTranslation(x,0,0)})
 }
 const draw=()=>{fleet.draw(cam,view);return town.children.filter(m=>m.name==='Parked cars'&&m.count)}
 const [bay]=draw();assert.equal(bay.count,2)
 // GLSL cannot reference a varying above its declaration. This broke
 // only LOD zero, making the car vanish while its depth pass survived.
 for(const material of bay.material){
  const shader={...T.ShaderLib.physical,uniforms:{}}
  material.onBeforeCompile(shader)
  const src=shader.fragmentShader.replace(/\/\/.*$/gm,'')
  const declaration=src.indexOf('varying vec3 vViewPosition')
  assert(declaration>=0)
  assert(!src.slice(0,declaration).includes('vViewPosition'))
  assert.match(src,/normal=carRelief\(normal,faceDirection,vViewPosition\)/)
 }
 const shadows=town.children.filter(m=>m.name==='Parked casters')
 assert.equal(shadows.length,2)
 const vertex=new T.Vector3()
 for(const {geometry:g} of shadows){
  const attr=g.attributes.position,index=g.index
  const pos=attr.array,ix=index.array
  assert.equal(pos.length,attr.count*3)
  assert.equal(ix.length,index.count)
  for(let i=0;i<pos.length;i+=3){
   vertex.fromArray(pos,i)
   assert(g.boundingBox.containsPoint(vertex))
   assert(g.boundingSphere.containsPoint(vertex))
  }
  attr.onUploadCallback();index.onUploadCallback()
  assert.deepEqual(attr.array,pos)
  assert.deepEqual(index.array,ix)
 }
 const cell=shadows[fleet.rows[0].cast].geometry,index=cell.index,initial=index.array
 const half=initial.length/2
 fleet.show(fleet.rows[0],false)
 assert(index.array.subarray(0,half).every(i=>i===0))
 assert.deepEqual(index.array.subarray(half),initial.subarray(half))
 fleet.show(fleet.rows[0],true)
 assert.deepEqual(index.array,initial)
 const version=bay.instanceMatrix.version
 assert.equal(draw()[0].instanceMatrix.version,version)
 fleet.rows[0].disabled=true;draw();assert.equal(bay.count,1);assert.equal(bay.instanceMatrix.array[12],2)
 fleet.rows[0].disabled=false;draw();assert.equal(bay.count,2)
 fleet.rows[1].lit={value:.75};draw();assert.equal(bay.geometry.attributes.carState.array[6],.75)
 cam.position.x=1100;assert.equal(draw()[0].instanceMatrix.array[12],1101)
 pass();assert.deepEqual(seen(),['street car 0,street car 0g,street car 1,street car 2,street car 3,street car 4','street car 0,street car 0g'],'shaders missing before the first frame')
 pass()
 pass();assert.deepEqual(seen(),['',''],'empty batches stay in the draw list')
 const traffic=()=>town.children.filter(m=>m.visible&&/^(City|Mid|Distant) traffic$/.test(m.name))
 const drive=d2=>{
  const {moving}=fleet
  moving.begin()
  moving.add(moving.pose,d2,fleet.rows[0].look,false,0,0,0,0)
  moving.end()
  assert.equal(traffic().length,1)
  return traffic()[0]
 }
 const near=drive(1)
 assert.equal(near.count,1)
 assert.equal(near.name,'City traffic')
 const distant=drive(300**2)
 assert.equal(distant.name,'Distant traffic')
 assert.equal(near.count,0);assert(!near.visible)
 pass()
 assert.equal(distant.count,0);assert(!distant.visible)
 assert.equal(traffic().length,0)
}
console.log('PASS '+models.length+' of '+have+' source models in five levels, mean triangles '+total.map(v=>Math.round(v/models.length)).join(' / ')+', '+(raw.length/1048576).toFixed(1)+' MB, '+plates.size+' different cars of 300')
