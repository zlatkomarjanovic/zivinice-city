import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {createFPV} from './fpv.mjs'
import {fields} from './fields.js'
import {m4} from './m4.js'
import {W,LIVE,LAMPS,BEAM} from './lamp-town.js'
import {nightDrive} from './night.js'
import {signals} from './signals.js'
import {roadEdges} from './roadedges.js'
import {fuel} from './fuel.js'
import {boulevard} from './boulevard.js'
const data=n=>JSON.parse(readFileSync('../Assets/Street/'+n+'.json'))
const D=data('world'),scene=new T.Scene(),ground=(x,z)=>0
const lamps=Object.assign(()=>{},{poles:[{x:6,z:2,M:new T.Matrix4().makeTranslation(6,0,2)}],invalidate(){}})
const city={scene,T,ground,chunks:[],D,mats:{},tex:{}}
const {root,pose}=m4()
assert(root.getObjectByName('bodyKit'))
pose({})
const size=new T.Box3().setFromObject(root,true).getSize(new T.Vector3())
console.log('PASS M4 envelope in metres',size.toArray().map(v=>v.toFixed(3)))
import {createGPU} from './lens.js'
import {makeSky} from './atmosphere.js'
import build from './build-render.cjs'
const gpu=await createGPU(build())
const sky=makeSky(),energy={night:{value:0},pool:{},heads:{value:Array.from({length:8},()=>new T.Vector4())}},green=new T.MeshBasicMaterial()
scene.fog=new T.FogExp2()
const light=nightDrive(city,lamps,energy,new T.DirectionalLight(),new T.HemisphereLight(),sky,green,gpu,{shadowMap:{}})
for(const v of [1,0]){
 light.set(v)
 for(let j=0;j<150;j++)light.tick(1/60,0,0,0,true,0)
 assert.equal(energy.night.value,v);assert.equal(sky.material.uniforms.dusk.value,v)
 const g=energy.lamps.value.image.data,at=((LIVE+2)*W+3)*4
 assert.equal(g[at+4]>0,!!v)
 if(v){
  assert.equal(g[at+7],BEAM)
  assert(g[at+9]<-.99&&g[at+2]<0,'headlights face the road ahead')
  assert(g.subarray(LIVE*W*4,(LIVE+1)*W*4).some(q=>(q&127)===1))
 }
}
assert(energy.lamps.value.image.data[(LAMPS*W+3)*4+4]>0,'street lamp has a positive radiance')
console.log('PASS lamp atlas, headlights and return to daylight')
function fly(hz){
 const fpv=createFPV(),s={x:3333,z:2,alt:14,pitch:.19,yaw:.11,bank:0}
 for(let j=0;j<hz;j++)fpv.step(1/hz,s,{forward:1,side:1},ground)
 assert(s.bank>.29&&s.bank<.3&&s.alt>15&&s.x>3333&&s.z<0)
 for(let j=0;j<hz*4;j++)fpv.step(1/hz,s,{},ground)
 assert(s.speed===0&&s.bank===0)
 const z=s.z
 for(let j=0;j<hz;j++)fpv.step(1/hz,s,{lift:-1,run:true},ground)
 assert(s.z===z&&s.alt>=2.5)
 return s
}
const a=fly(30),b=fly(144)
assert(Math.hypot(a.x-b.x,a.z-b.z)<.4)
console.log('PASS FPV bank, altitude, inertia and hover at 30 and 144 Hz')
const overlay=data('roadedges'),bytes=readFileSync('../Assets/Street/mesh.bin')
let start=0,n=0
for(const [key,count] of D.parts){
 if(overlay[start]){
  assert(['road','stripe','path'].includes(key))
  const g=new T.BufferGeometry(),v=new Float32Array(count*3)
  for(let j=0;j<count;j++)for(let k=0;k<3;k++)v[j*3+k]=bytes.readInt32LE((start+j)*16+k*4)*.001
  g.setAttribute('position',new T.BufferAttribute(v,3));g.computeVertexNormals()
  roadEdges(T,g,overlay[start])
  assert(g.attributes.position.array.every(Number.isFinite))
  assert.equal(g.attributes.normal.count,g.attributes.position.count)
  n+=overlay[start].length
 }
 start+=count
}
assert(n>1600)
console.log('PASS',n,'stationary road-edge cuts')
const farm=fields(city,data('landscape'))
farm.tick(1440,-720,2)
const crop=scene.children.find(o=>o.isGroup&&o.children.length===50)
const visible=crop.children.filter(m=>m.visible&&m.geometry.instanceCount)
assert(visible.length>=20)
const central=visible.filter(m=>Math.hypot(m.geometry.boundingSphere.center.x-1440,m.geometry.boundingSphere.center.z+720)<10)
assert.equal(central.length,4)
assert(central.every(m=>m.geometry.instanceCount>=1050))
const relief=scene.getObjectByName('Copernicus | outer terrain')
const streetGeometry=relief.geometry
assert(streetGeometry.index.count>100000)
farm.tick(1440,-720,320)
assert(relief.geometry.index.count>streetGeometry.index.count*3)
assert.equal(relief.geometry.attributes.position,streetGeometry.attributes.position)
assert(scene.getObjectByName('Copernicus | outer terrain').geometry.index.count>200000)
farm.tick(1440,-720,130);assert(!crop.visible)
assert.equal(relief.geometry,streetGeometry)
console.log('PASS crop placement and high-altitude culling')
const ctx=new Proxy({measureText:t=>({width:t.length*31})},{get:(q,k)=>q[k]||(()=>{})})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
const lights=signals(city,{...data('network'),checks:[[584,560,-.12,8,50]]})
// The seconds belong to the plan in traffic-lights.js. What has to hold: each street gets its green,
// and two streets that cross never have it together.
const phases=(x,z,a,b)=>{
 let first=0,second=0,bar=Infinity
 for(let t=0;t<128;t+=.5){
  lights.tick(x,z,t)
  const p=lights.stopDistance(...a),q=b?lights.stopDistance(...b):0,go=v=>!Number.isFinite(v)
  if(b)assert(!(go(p)&&go(q)),'crossing streets are both open at '+t)
  if(go(p))first++;else bar=p
  if(b&&go(q))second++
 }
 assert(first>20&&first<200,'the first street never changes: '+first)
 if(b)assert(second>20&&second<200,'the second street never changes: '+second)
 return bar
}
const stop=phases(600,835,[603.62,844.35,-.01])
assert(stop>15&&stop<20);assert.equal(lights.stops,data("network").signs.length);assert.equal(lights.approaches,12)
assert(lights.signs>=22)
lights.tick(-582,-1029,0)
assert.deepEqual(lights.places[0].slice(1,3),[-572.4,-990])
phases(-582,-1029,[-578.2,-990.72,-.062],[-619.42,-1043.1,1.98])
// The street through Rudarska gets its green and its red.
{let both=0;for(let t=0;t<96;t+=.5){lights.tick(590,613,t);const open=!Number.isFinite(lights.stopDistance(594.2,645.7,-.091));if(open)both++}assert(both>20&&both<180)}
const blvd=boulevard(city),stations=fuel(city)
assert.equal(stations.places.length,8)
assert(stations.places[7][0].includes('OptiMax')&&stations.paved(337,-305))
for(const [name,x,z] of blvd.places)assert(blvd.paved(x,z),name)
for(const [name,x,z] of stations.places){assert(Number.isFinite(x+z),name);stations.tick(x,z,0)
 const station=city.scene.getObjectByName(name.replace('pumpa · ','pumpa | '))
 assert(station?.visible,name+' is hidden at its own entrance')
 stations.tick(x+1400,z,0)
 assert(!station.visible,name+' failed distance culling')
}
console.log('PASS',lights.signs,'signs, red and green stop line,',stations.places.length,'fuel sites,',blvd.places.length,'Bulevar stops')
