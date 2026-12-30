// No browser, visual output, GPU or canvas required.
import {strict as assert} from 'node:assert'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {environmentProbe,refreshProbe,completeFinish} from './radiance.js'
import {skyUniforms,fillSky} from './atmosphere.js'
import {vehicleMotion} from './motion-field.js'
import {historyFilter} from './temporal.js'
import {opticalResolve,opticalProgram} from './optical-resolve.js'
import {bodyCamera,createGPU} from './lens.js'
import build from './build-render.cjs'

// The environment map is painted from the sky of the renderer, in linear HDR.
const own=await createGPU(build())
let painted=0
const hdr=await environmentProbe(null,{extensions:{has:()=>true},getRenderTarget:()=>null,setRenderTarget(){},render(){painted++}})
assert.equal(hdr.type,T.HalfFloatType)
assert.equal(hdr.mapping,T.EquirectangularReflectionMapping)
const before=hdr.pmremVersion;refreshProbe()
assert(painted===2&&hdr.pmremVersion===before+1)
// Linear light without the disc of the sun: brighter than white near it, never
// so bright that a rough reflection of it could count as a second sun.
const peak=minute=>{fillSky(own,own.light(minute,0));let max=0;skyUniforms.skyTable.value.image.data.forEach((v,i)=>{if(i%4<3)max=Math.max(max,T.DataUtils.fromHalfFloat(v))});return max}
const noon=peak(766),night=peak(1380)
assert(noon>1&&noon<11,'noon '+noon)
assert(night>0&&night<.2,'night '+night)
const noHDR=await environmentProbe(null,{extensions:{has:()=>false}},async()=>new T.Texture())
assert.equal(noHDR.colorSpace,T.SRGBColorSpace)
const finish=new T.MeshStandardMaterial(),authored=new T.Texture()
finish.normalMap=authored
completeFinish(finish,'masonry',{maps:()=>({arm:hdr,nor:hdr})},true)
assert.equal(finish.normalMap,authored)
assert.equal(finish.roughnessMap,hdr)
const cam=new T.PerspectiveCamera(65,1.7,.12,22000),matrix=cam.projectionMatrix.clone()
const u={},track=vehicleMotion(u),filter=historyFilter(u)
const player=new T.Object3D(),traffic=[],motion={player,traffic}
track(motion,false)
player.position.x+=.46
track(motion,true);assert.equal(u.movingCount.value,1)
assert.equal(u.bodyDelta.value[0].x,-.46)
track(motion,false);assert.equal(u.movingCount.value,0)
const jitter=new T.Vector2()
for(let frame=0;frame<16;frame++){
 assert.equal(filter.begin(cam,800,500,.016,0,.3),frame!==0)
 jitter.add(filter.u.offsetUV.value)
 filter.project(cam,()=>assert(!cam.projectionMatrix.equals(matrix)))
 assert(cam.projectionMatrix.equals(matrix))
}
assert(jitter.length()<1e-9)
cam.position.x=25
assert.equal(filter.begin(cam,800,500,.016,0,.3),false)
// Another internal size and one slow frame keep the history: they were seen as flicker.
assert.equal(filter.begin(cam,500,500,.016,0,.3),true)
assert.equal(filter.begin(cam,500,500,.016,1,.3),false)
assert.equal(filter.begin(cam,500,500,.016,1,.85),false)
assert.equal(filter.begin(cam,500,500,.25,1,.85),true)
assert.equal(filter.begin(cam,500,500,1.6,1,.85),false)
assert(opticalResolve(readFileSync('resolve.glsl','utf8')).includes('vec3 skyRadiance('))
assert(opticalProgram(readFileSync('print.glsl','utf8'),8).includes('priorEye(viewPoint'))
const dir=process.argv[2]
if(dir){
 const files=JSON.parse(readFileSync(dir+'/city.html','utf8').split('window.WORLD=')[1].split('</script>')[0]).files
 const core=JSON.parse(gunzipSync(readFileSync(dir+'/'+files.core.url)))
 const pipeline=await createGPU(Buffer.from(core.gpu,'base64'))
 const city=new T.Scene()
 city.environment=hdr
 let target=null,history=null,passes=0,resolve,print
 const renderer={domElement:{addEventListener(){}},extensions:{has:()=>true},getDrawingBufferSize:v=>v.set(1264,720),
 setRenderTarget:t=>{target=t},render:scene=>{
  if(scene===city)return
  const m=scene.children[0].material
  if(m.name==='Reproject clipped history'){
   assert.notEqual(target.texture,m.uniforms.previousFrame.value)
   assert.notEqual(target.texture,m.uniforms.currentFrame.value)
   assert.equal(m.uniforms.trust.value,history?1:0)
   history=target.texture
  }else if(m.name.endsWith(' 5'))resolve=m
  // The camera pass reads what the history has just written.
  else if(m.name.endsWith(' 8')){print=m;assert.equal(target===null,!!history);if(history)assert.equal(m.uniforms.litFrame.value,history)}
  // Without history the edge filter is the one that draws on the screen.
  else if(m.name.endsWith(' 9')){assert.equal(target,null);assert(!history)}
  passes++
 }}
 for(const profile of ['','&taa=0','&gpu=compact']){
  const plain=profile!==''
  globalThis.location={search:'?visibility=off'+profile}
  const render=bodyCamera(renderer,pipeline,true)
  history=null;passes=0
  for(let i=0;i<3;i++){
   city.userData.lightState=pipeline.light(1182,.4)
   render(city,cam,0,.016,8+i*.016,true)
   assert(cam.projectionMatrix.equals(matrix))
  }
  // Occlusion, air, composite, history or edge filter, eight steps of the
  // light pyramid, the meter and the camera.
  assert.equal(passes,3*14)
  assert.equal(render.status.temporal,!plain)
  for(const name of ['skyTable','bodyCentre','bodyDelta','offsetUV','priorView'])assert(resolve.uniforms[name])
  assert(print.fragmentShader.includes('priorEye(viewPoint'))
  assert(resolve.fragmentShader.includes('reflectivePatches'))
 }
}
console.log('PASS sky in linear HDR, material preservation, bounded motion, projection restore, zero mean jitter and history rejection',dir?'and shipped WASM passes':'')
