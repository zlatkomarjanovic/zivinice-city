// The daylight model, the order of the passes, exposure pacing and the
// shared sky. No browser, picture or GPU required.
import assert from 'node:assert/strict'
import * as T from 'three'
import build from './build-render.cjs'
import {createGPU,bodyCamera} from './lens.js'
import {historyFilter} from './temporal.js'
import {vehicleMotion} from './motion-field.js'
import {renderScale} from './render-scale.js'
import {environmentProbe,refreshProbe,completeFinish} from './radiance.js'
import {makeSky,fillSky,skyUniforms} from './atmosphere.js'
import {readFileSync} from 'node:fs'
import {opticalProgram} from './optical-resolve.js'

const gpu=await createGPU(build())
const sample=(minute,cloud=0)=>gpu.light(minute,cloud)
const Y=(a,i)=>.2126*a[i]+.7152*a[i+1]+.0722*a[i+2]
for(const c of [0,.385,1]){
 let prev=sample(1439,c)
 for(let i=0;i<1440;i++){
  const v=sample(i,c)
  assert(v.every(Number.isFinite))
  assert(Math.abs(Math.hypot(...v.slice(0,3))-1)<1.e-5)
  assert(Math.abs(Math.hypot(...v.slice(3,6))-1)<1.e-5)
  assert(v[1]>0&&v[9]>=0&&v[10]>0&&v[17]>=0&&v[17]<=1)
  assert(Math.abs(v[17]-prev[17])<.025)
  // The key light may not jump: compare against the brightness of the scene.
  const step=v.slice(0,3).reduce((s,d,j)=>s+(v[9]*d-prev[9]*prev[j])**2,0)
  assert(Math.sqrt(step)<.36*(1+Math.max(v[31],prev[31])),'Light step at '+i+': '+Math.sqrt(step))
  prev=v
 }
}
assert(sample(390)[0]>.7&&sample(1170)[0]<-.7)
assert(sample(766)[1]>.88&&sample(766)[17]===0&&sample(1320)[17]===1)
assert(sample(766,1)[9]<sample(766,0)[9]*.23)
// Open ground at noon gets about ten times more sun than sky, and the sky is
// blue. At night the ambient light is a tenth of that and close to grey.
const noon=sample(766),dark=sample(1380)
const ratio=Y(noon.slice(6),0)*noon[9]*noon[1]/Y(noon,24)
assert(ratio>7&&ratio<15,'sun to sky '+ratio)
assert(noon[26]>noon[24]*2.5&&dark[26]<dark[24]*2&&Y(dark,24)<Y(noon,24)*.15)

const h=T.DataUtils.fromHalfFloat
const texel=(a,x,y)=>[0,1,2].map(k=>h(a[(y*64+x)*4+k]))
for(const minute of [480,766,1080,1170,1230,1380]){
 fillSky(gpu,sample(minute))
 const a=skyUniforms.skyTable.value.image.data
 for(const v of a)assert(h(v)>=0&&Number.isFinite(h(v)))
 const [zenith,low]=[texel(a,40,62),texel(a,40,34)]
 assert(Y(low,0)>Y(zenith,0),'horizon brighter than zenith at '+minute)
}
assert.equal(makeSky().material.uniforms.skyTable,skyUniforms.skyTable)

const draws=[]
gpu.bind((...a)=>draws.push(a))
const pyramid=[[11,512,385],[12,256,193],[13,128,97],[14,64,49],[15,32,25],[24,64,49],[23,128,97],[22,256,193],[4,1,1]]
gpu.render(1023,769,1366,860,1|2|4)
assert.deepEqual(draws,[[0,1023,769],[7,512,385],[6,512,385],[5,1023,769],[10,1366,860],...pyramid,[8,1366,860]])
draws.length=0
gpu.render(1023,769,1366,860,8)
assert.deepEqual(draws,[[0,1023,769],[7,341,257],[5,1023,769],...pyramid,[8,1366,860],[9,1366,860]])
for(const n of [1,2,4,5,6,7,8,9]){
 const src=opticalProgram(gpu.source(n),n)
 assert(src.includes('void main()')&&!src.includes('//SKY')&&!src.includes('//MOTION'))
}

// The real scheduler with a stub scene draw that changes its depth transform
// at draw time, as three does when the clock moves.
globalThis.location={search:'?visibility=off'}
const city=new T.Scene(),cam=new T.PerspectiveCamera(67,16/9,.08,12000),sun=new T.DirectionalLight()
let frame=0,seen={},clears=[]
const renderer={autoClear:true,debug:{checkShaderErrors:true},
 domElement:{addEventListener(){}},extensions:{has:()=>true},getDrawingBufferSize:s=>s.set(1280,720),setRenderTarget(t){renderer.target=t},getRenderTarget:()=>null,
 render(scene){
  if(scene===city){
   sun.shadow.matrix.makeTranslation(++frame,0,0);sun.shadow.map={texture:new T.Texture()}
   assert(renderer.autoClear);return
  }
  const m=scene.children[0].material
  seen[m.name]=m;clears.push(renderer.autoClear)
  if(m.name.endsWith(' 8'))renderer.last=renderer.target
  // The history may not read the target it writes.
  if(m.name==='Reproject clipped history'){
   assert.notEqual(renderer.target.texture,m.uniforms.previousFrame.value)
   assert.notEqual(renderer.target.texture,m.uniforms.currentFrame.value)
  }
 }
}
for(const [reduced,search] of [[true,''],[false,''],[true,'&gpu=compact']]){
 globalThis.location={search:'?visibility=off'+search}
 seen={};clears=[]
 const draw=bodyCamera(renderer,gpu,reduced)
 assert.equal(renderer.debug.checkShaderErrors,false)
 draw.attach({draw(){},uniforms:{}},sun,{lights:[sun]})
 let clock=0
 const state=(t,inside=0)=>{
  const v=city.userData.lightState=sample(t)
  cam.lookAt(...v.slice(3,6));cam.updateMatrixWorld()
  seen={};draw(city,cam,1,.016,clock+=.016,true,0,false,inside)
  return seen
 }
 state(766)
 assert(seen['Živinice 6'],'a light mist hangs in the air at noon too')
 state(1170)
 const fog=seen['Živinice 6'].uniforms
 assert.equal(fog.cascadeClip0.value.elements[12],frame)
 assert.equal(fog.cascadeDepth1.value,sun.shadow.map.texture)
 state(1320);assert(seen['Živinice 6'],'lamps glow at night')
 state(1320,1);assert(!seen['Živinice 6'],'no air pass inside')
 const compact=search!==''
 assert.equal(!!seen['Reproject clipped history'],!compact)
 assert.equal(!!seen['Živinice 9'],compact)
 assert.equal(renderer.last===null,!compact)
 assert(clears.every(c=>c===false)&&renderer.autoClear)
 assert.equal(draw.status.temporal,!compact)
}

// Zero mean jitter over its period, and a cut on every real discontinuity.
const u={planes:{},frustum:{},zbuffer:{},priorView:{},eyeBasis:{},eyeSite:{}}
const track=vehicleMotion(u),player=new T.Object3D(),motion={player,traffic:[]}
track(motion,false);player.position.x+=.46
track(motion,true);assert.equal(u.movingCount.value,1);assert.equal(u.bodyDelta.value[0].x,-.46)
track(motion,false);assert.equal(u.movingCount.value,0)
const filter=historyFilter(u),jitter=new T.Vector2(),matrix=cam.projectionMatrix.clone()
for(let i=0;i<16;i++){
 assert.equal(filter.begin(cam,800,500,.016,0,.3),i!==0)
 jitter.add(filter.u.offsetUV.value)
 filter.project(cam,()=>assert(!cam.projectionMatrix.equals(matrix)))
 assert(cam.projectionMatrix.equals(matrix))
}
assert(jitter.length()<1e-9)
cam.position.x=25
// Another internal size and one slow frame keep the history: they were seen as flicker.
for(const [cut,...args] of [[1,800,500,.016,0,.3],[0,500,500,.016,0,.3],[1,500,500,.016,1,.3],[1,500,500,.016,1,.85],[0,500,500,.25,1,.85],[1,500,500,1.6,1,.85]])assert.equal(filter.begin(cam,...args),!cut)

// A mountain 22 km away is not sky, although its depth is one to six decimals.
{
 const n=.12,f=22500,depth=d=>Math.round((f/(f-n)-n*f/(f-n)/d)*(2**24-1))/(2**24-1)
 assert(depth(8400)<1&&depth(22000)<1,'the far relief keeps its own depth')
 for(const file of ['resolve.glsl','fog.glsl'])assert(!/\.99999/.test(readFileSync(file,'utf8')),file+' takes only the empty depth buffer for sky')
}

// Fewer pixels only while the GPU is the limit.
for(const reduced of [false,true]){
 const floor=reduced?.5:.6
 let step=renderScale(reduced)
 const feed=(fps,secs,busy=0)=>{let q;for(let i=0;i<fps*secs;i++)q=step(1/fps,false,busy);return q}
 for(let i=0;i<9;i++)assert.equal(feed(60,1),1)
 assert.equal(feed(30,20,.9),1,'a busy page keeps its sharpness')
 assert.equal(feed(50,4),.92)
 assert.equal(feed(23,16),floor)
 assert.equal(feed(60,30),1)
 assert.equal(step(8,false),1)
}

// The environment map is drawn from the sky table and asks for new mips.
let drawn=0
const probe=await environmentProbe(null,{extensions:{has:()=>true},getRenderTarget:()=>null,setRenderTarget(){},render(){drawn++}})
const version=probe.pmremVersion;refreshProbe()
assert(drawn===2&&probe.pmremVersion===version+1&&probe.mapping===T.EquirectangularReflectionMapping)
const plain=await environmentProbe(null,{extensions:{has:()=>false}},async()=>new T.Texture())
assert.equal(plain.colorSpace,T.SRGBColorSpace)
const finish=new T.MeshStandardMaterial(),authored=new T.Texture()
finish.normalMap=authored
completeFinish(finish,'masonry',{maps:()=>({arm:probe,nor:probe})},true)
assert.equal(finish.normalMap,authored);assert.equal(finish.roughnessMap,probe)
console.log('PASS 4320 solar states, sun to sky ratio, sky table, pass order and sizes, history cuts, pacing, environment map')
