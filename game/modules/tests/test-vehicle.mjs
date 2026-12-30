import assert from 'node:assert/strict'
import * as T from 'three'
import {vehicle} from './vehicle.js'
const sizes={golf2:4.01,golf6:4.2,golf7:4.255,passat:4.767,tiguan:4.49,x1:4.44,x6:4.93,q5:4.67,q8:4.986,italia:4.527,huracan:4.52,police:4.255}
for(const [name,length] of Object.entries(sizes))for(const low of [false,true]){
 const m=vehicle(T,name,0x5b6273,low),g=m.geometry
 assert(m.isMesh&&m.children.length===0&&m.material.vertexColors)
 const p=g.getAttribute('position'),n=p.count/3
 assert(n<=(low?400:3500)&&n>100)
 for(const key of ['position','normal','color']){
  const a=g.getAttribute(key)
  assert(a.count===p.count&&a.array.every(Number.isFinite))
 }
 const b=g.boundingBox,d=b.getSize(new T.Vector3())
 assert(Math.abs(b.min.y)<1e-6&&Math.abs(d.z-length)<1e-5)
 assert(d.x>1.6&&d.x<=2.32&&d.y>1.1&&d.y<1.8)
 const tyreContact=new Set()
 for(let i=0;i<p.count;i++)if(p.getY(i)<1e-5)tyreContact.add([Math.sign(p.getX(i)),Math.sign(p.getZ(i))].join(','))
 assert.equal(tyreContact.size,4)
 m.material.dispose();g.dispose()
}
console.log('PASS all 12 vehicle types in both detail levels')

import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {readFileSync} from 'node:fs'
import {useKit,kitCar} from './car-kit.js'
import {rollingBody} from './traffic.js'
const parts=new Map()
for(const name of ['car_m4','car_wheel_m4f','car_wheel_m4r','car_wheel_std','car_golf2','car_passat','car_tiguan','car_bus']){
 const bytes=readFileSync('../Assets/Kit/'+name+'.glb')
 const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
 const o=scene.getObjectByName('LOD0')
 o.updateMatrixWorld(true)
 parts.set(name,o)
}
useKit({has:key=>parts.has(key),get:key=>parts.get(key),meshes(key){
 const out=[]
 parts.get(key).traverse(o=>{if(o.isMesh)out.push({geometry:o.geometry,material:o.material,matrix:o.matrixWorld})})
 return out
}})
for(const model of ['golf2','passat','tiguan','bus']){
 const stock=kitCar(model,0x84918c),m=rollingBody(stock,36),g=m.geometry
 assert.equal(stock.geometry.attributes.hubMM,undefined)
 assert.equal(g.attributes.driveState.count,36)
 assert.equal(g.attributes.position,stock.geometry.attributes.position)
 const hubs=new Set()
 for(const r of stock.geometry.userData.axles){
  assert(r.end<=g.attributes.position.count)
  assert.equal(g.attributes.hubMM.getY(r.start),Math.round(1000*r.y))
  hubs.add([Math.sign(r.x),Math.sign(r.z)].join(','))
 }
 assert.equal(hubs.size,4)
 for(const [i,mat] of m.material.entries()){
  const shader={...T.ShaderLib.standard}
  mat.onBeforeCompile(shader)
  assert(!shader.vertexShader.includes('\\n')&&!shader.fragmentShader.includes('\\n'))
  if(i>=4)assert(shader.fragmentShader.includes('totalEmissiveRadiance*=lensOutput'))
  if(i===2)assert(shader.vertexShader.includes('wheelTurn*objectNormal'))
 }
}
console.log('PASS traffic wheel pivots and lamp shaders on production Blender assets')

import {m4} from './m4.js'
const hero=m4()
const joints=['Driver hinge','Passenger hinge'].map(k=>hero.root.getObjectByName(k))
for(const j of joints)assert(j?.children.length>0)
const width=()=>new T.Box3().setFromObject(hero.root).getSize(new T.Vector3()).x
const closed=width()
hero.root.userData.toggleDoors()
for(let i=0;i<50;i++)hero.root.userData.animateDoors(1/60,0)
assert(width()>closed+1)
for(let i=0;i<40;i++)hero.root.userData.animateDoors(1/60,2)
assert(Math.abs(width()-closed)<.001)
console.log('PASS M4 door geometry and speed interlock',closed)

const fleet='golf2 golf4 golf6 golf7 passat octavia clio astra merc police tiguan x1 x6 q5 q8 italia huracan van bus truck m4 a3 bmw4 e34 e46 q7 duster tucson superb felicia zastava'.split(' ')
const counts=[]
for(const id of fleet){
 const data=readFileSync('../Assets/Kit/car_'+id+'.glb')
 const meta=JSON.parse(data.subarray(20,20+data.readUInt32LE(12)))
 const lod=meta.nodes.find(o=>o.name==='LOD0')
 const primitives=lod.children.flatMap(i=>meta.meshes[meta.nodes[i].mesh]?.primitives||[])
 // Only the exported near body, including opening panels. Wheels are separate assets.
 const triangles=primitives.reduce((total,p)=>{
  assert.equal(p.mode??4,4,id+' must use triangle lists')
  const count=meta.accessors[p.indices??p.attributes.POSITION].count
  assert.equal(count%3,0)
  return total+count/3
 },0)
 // The truck, the E34 and the Tucson came with light bodies and stay so.
 assert(triangles>(meta.nodes.some(o=>o.name==='WHEEL')?9000:20000),id+' close body has only '+triangles+' triangles')
 counts.push(triangles)
 const names=primitives.map(o=>meta.materials[o.material].name)
 for(const key of ['car_paint','glass_car','car_head','car_tail'])assert(names.includes(key),id+' missing '+key)
 assert(primitives.some(p=>p.attributes.COLOR_0!==undefined),id+' missing occlusion')
}
console.log('PASS',fleet.length,'close bodies with painted panels, glass, lamps and occlusion')
console.log('Close body triangle range:',Math.min(...counts),Math.max(...counts))
