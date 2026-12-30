import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {rivers} from './rivers.js'
import {oskova} from './mobility.js'
const D=JSON.parse(readFileSync('../Assets/Street/world.json','utf8'))
const ground=(x,z)=>{
 const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v)
 const h=r=>D.grid[r][i]*(i+1-u)+D.grid[r][i+1]*(u-i)
 return oskova(x,z)+h(j)*(j+1-v)+h(j+1)*(v-j)
}
const scene=new T.Scene(),mats={}
for(const k of ['grass','forest','park','water'])mats[k]=new T.MeshStandardMaterial()
const g=new T.BufferGeometry()
g.setAttribute('position',new T.Float32BufferAttribute([
 -656,-1,-643,-655,-1,-644,-656,-1,-644,
 -66,0,232,-65,0,233,-66,0,233
],3))
const chunks=[[new T.Mesh(g,mats.water)]]
const t=performance.now()
const api=rivers({T,scene,D,ground,mats,chunks})
assert.deepEqual(Array.from(g.index.array),[3,4,5])
const buildMs=Math.round(performance.now()-t)
assert(api.length>25000&&api.length<28000)
assert(api.pageCount>250)
let water,tri=0,depth=0,floods=0,seen=0
for(const m of scene.children){
 const g=m.geometry
 tri+=g.index.count/3
 assert(g.attributes.position.array.every(Number.isFinite))
 assert(g.attributes.normal.array.every(Number.isFinite))
 assert(g.index.array.every(i=>i<g.attributes.position.count))
 if(!g.attributes.channelFlow)continue
 water=m.material
 const pos=g.attributes.position
 for(let i=2;i<g.userData.rows*5;i+=5){
  if(g.attributes.channelFlow.getZ(i)!==0)continue
  const x=pos.getX(i),z=pos.getZ(i),y=pos.getY(i)
  const drop=ground(x,z)-y
  depth=Math.max(drop,depth)
  if(drop<.24)floods++
  if(i>2)assert(y<=pos.getY(i-5)+.001)
  for(const j of [-2,-1,1,2])assert(Math.abs(pos.getY(i+j)-y)<.0001)
 }
}
for(const [,w,path,name] of D.roads.filter(([k])=>k==='river')){
 for(const [x,z] of path)assert(api.wet(x,z),name+' center not cut')
}
// Bends of the Oskova beside the station: gravel inside, steep bank outside.
{
 let widest=0,pale=0
 for(const m of scene.children.filter(o=>o.name.startsWith('Obala'))){
  const p=m.geometry.attributes.position,c=m.geometry.attributes.color
  for(let i=0;i+11<p.count;i+=12){
   if(Math.hypot(p.getX(i)+115,p.getZ(i)-290)>70)continue
   const w=k=>Math.hypot(p.getX(i+k)-p.getX(i+k+4),p.getZ(i+k)-p.getZ(i+k+4))
   widest=Math.max(widest,Math.abs(w(0)-w(6)));for(const k of [2,8])if(c.getX(i+k)>.36)pale++
  }
 }
 assert(widest>1.5&&pale>3,'gravel bar '+widest+' '+pale)
}
const samples=[[-656.249,-643.547],[290.25,1436.39],[331.31,1522.44],[2500.84,111.25],[-10.87,-2258.86]]
for(const [x,z] of samples)assert(api.wet(x,z))
assert(!api.wet(-66,232))
assert.equal(floods,0)
function compile(m){
 const test={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader}
 m.onBeforeCompile(test,{})
 return test
}
const cut=compile(mats.grass)
assert(cut.fragmentShader.includes('streamUV'))
assert(cut.vertexShader.includes('riverPosition='))
const shader=compile(water)
assert(shader.fragmentShader.includes('vec3 rippleN='))
assert(shader.vertexShader.includes('channel=channelFlow'))
api.tick(-656,-644,1.7,56,.88)
assert.equal(shader.uniforms.flowTime.value,56)
for(const m of scene.children)if(m.visible)seen++
assert(seen>0&&seen<scene.children.length)
console.log({buildMs,pages:api.pageCount,length:api.length,tri,depth,seen})
