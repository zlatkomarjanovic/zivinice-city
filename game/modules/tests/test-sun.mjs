import assert from 'node:assert/strict'
import {createGPU,bodyCamera} from './lens.js'
import * as T from 'three'
import build from './build-render.cjs'
import {measure} from './render-audit.js'
const gpu=await createGPU(build())
const sample=(minute,cloud=.385)=>gpu.light(minute,cloud).slice()
for(const c of [0,.385,1]){
 let prev=sample(1439,c)
 for(let i=0;i<1440;i++){
  const v=sample(i,c)
  assert(v.every(Number.isFinite))
  assert(Math.abs(Math.hypot(...v.slice(0,3))-1)<1.e-5)
  assert(Math.abs(Math.hypot(...v.slice(3,6))-1)<1.e-5)
  assert(v[1]>0&&v[9]>=0&&v[10]>0&&v[17]>=0&&v[17]<=1)
  assert(Math.abs(v[17]-prev[17])<.025)
  // The sun is stronger than before, so a step is measured against the
  // brightness of the scene in the same minute.
  const litDirection=v.slice(0,3).reduce((s,d,j)=>s+(v[9]*d-prev[9]*prev[j])**2,0)
  assert(Math.sqrt(litDirection)<.36*(1+Math.max(v[31],prev[31])),'Light step at '+i+': '+Math.sqrt(litDirection))
  prev=v
 }
}
assert(sample(390)[0]>.7&&sample(1170)[0]<-.7)
assert(sample(766)[1]>.88&&sample(766)[17]===0&&sample(1320)[17]===1)
assert(sample(766,1)[9]<sample(766,0)[9]*.23)
// Scene, occlusion, air, composite, history, light pyramid, meter, camera.
const pyramid=[[11,512,385],[12,256,193],[13,128,97],[14,64,49],[15,32,25],[24,64,49],[23,128,97],[22,256,193],[4,1,1]]
const draws=[]
gpu.bind((...args)=>draws.push(args))
gpu.render(1023,769,1366,860,1|2|4)
assert.deepEqual(draws,[[0,1023,769],[7,512,385],[6,512,385],[5,1023,769],[10,1366,860],...pyramid,[8,1366,860]])
const compact=[]
gpu.bind((...args)=>compact.push(args))
gpu.render(1023,769,1366,860,2|8)
assert.deepEqual(compact.slice(0,4),[[0,1023,769],[7,341,257],[6,341,257],[5,1023,769]])
assert.deepEqual(compact.slice(-2),[[8,1366,860],[9,1366,860]])
for(const i of [1,2,4,5,6,7,8,9])assert(gpu.source(i).includes('void main()'))
// Feed the real pass scheduler with a stub scene draw that changes its
// depth transform at draw time, as Three does on a time slider change.
globalThis.location={search:'?visibility=off'}
const city=new T.Scene(),cam=new T.PerspectiveCamera(67,16/9,.08,12000)
const sun=new T.DirectionalLight()
let fog=null,frame=0
const renderer={
 domElement:{addEventListener(){}},extensions:{has:()=>true},getDrawingBufferSize:s=>s.set(1280,720),setRenderTarget(){},
 render(scene){
  if(scene===city){
   sun.shadow.matrix.makeTranslation(++frame,0,0)
   sun.shadow.map={texture:new T.Texture()}
  }else if(scene.children[0].material.name==='Živinice 6')fog=scene.children[0].material.uniforms
 }
}
for(const reduced of [true,false]){
 const draw=bodyCamera(renderer,gpu,reduced)
 draw.attach({draw(){},uniforms:{}},sun,{lights:[sun]})
 // The air near the camera is drawn only while there is something in it.
 function state(t,cloud=.385,inside=0){
  const v=city.userData.lightState=sample(t,cloud)
  cam.lookAt(...v.slice(3,6));cam.updateMatrixWorld();fog=null
  draw(city,cam,1,.016,0,true,0,false,inside)
  if(!fog)return null
  assert.equal(fog.cascadeClip0.value.elements[12],frame)
  assert.equal(fog.cascadeDepth1.value,sun.shadow.map.texture)
  return [fog.direct.value*fog.gold.value,fog.fogSteps.value,fog.sunTint.value.x,fog.sunTint.value.z,fog.lampGlow.value]
 }
 const low=state(1155)
 assert(low[0]>.4&&low[1]>=(reduced?8:14)&&low[1]<=(reduced?15:28)&&low[3]<low[2])
 assert(state(766)[0]<.02,'clear noon needs no shafts, only its light mist')
 assert(!(state(1155,1)?.[0]>low[0]*.23))
 assert.equal(state(1155,.385,1),null)
 const dark=state(1320)
 assert(dark[4]===1&&dark[0]===0)
}
assert.equal(measure([10,10,10,10]).meanFPS,100)
assert.equal(measure([22,16,20,16,18,20,40]).p95ms,22)
console.log('PASS 4320 solar states, twilight continuity, dimming, GPU framebuffer sizes, frame statistics')
