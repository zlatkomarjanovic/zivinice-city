import * as T from 'three'
import {gradePrint} from './history-grade.js'
import {warmUp} from './engine/warm-up.js'
import {vehicleMotion} from './motion-field.js'
import {historyFilter} from './temporal.js'
import {opticalProgram} from './optical-resolve.js'
import {skyUniforms,advanceSky,probeGain} from './atmosphere.js'
import {refreshProbe} from './radiance.js'
import {renderScale} from './render-scale.js'
import {visibilityBuffer} from './visibility-buffer.js'
import {fixtureGrid} from './fixture-lights.js'
import {waterMirror} from './water-mirror.js'

// The city, its occlusion, air and reflections are drawn at the internal size
// in linear light. The temporal filter rebuilds the display size, and one last
// pass applies lens, exposure and tone. Map and labels stay at native size.
export async function createGPU(bytes){
 let draw
 const {instance:{exports:gpu}}=await WebAssembly.instantiate(bytes,{gpu:{draw:(...args)=>draw(...args)}})
 const decoder=new TextDecoder()
 return {
  // A copy: the program reuses its memory, callers keep the state for frames.
  calendar:(...day)=>gpu.calendar?.(...day),
  light:(minutes,cover)=>{const at=gpu.light(minutes,cover);return new Float32Array(gpu.memory.buffer,at,40).slice()},
  // Radiance of the sky around the last light(), 64x64 RGBA half floats.
  sky:()=>{const at=gpu.sky();return new Uint16Array(gpu.memory.buffer,at,64*64*4)},
  source:n=>decoder.decode(new Uint8Array(gpu.memory.buffer,gpu.code(n),gpu.size(n))),
  // The same in parts, 64 rows from the top down.
  skyRows:(top,rows)=>gpu.sky_rows(top,rows),
  skyTable:()=>new Uint16Array(gpu.memory.buffer,gpu.sky_rows(0,0),64*64*4),
  bind:fn=>{draw=fn},render:gpu.render
 }
}

export function bodyCamera(renderer,gpu,reduced=false,budget={}){
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const hdr=renderer.extensions.has('EXT_color_buffer_float')
 const options=new URLSearchParams(location.search)
 // Reading back the link status of a program stalls the page for as long as
 // the driver compiles. Ask for it only while working on shaders.
 if(renderer.debug)renderer.debug.checkShaderErrors=options.has('shaders')
 // History replaces multisampling and lets the scene be drawn smaller than the
 // screen. Only the explicit low memory profile goes without it.
 const temporal=hdr&&options.get('taa')!=='0'&&(options.get('gpu')!=='compact'||options.get('taa')==='1')
 const half=hdr?T.HalfFloatType:T.UnsignedByteType
 const rt=new T.WebGLRenderTarget(2,2,{type:half,samples:reduced||temporal?0:2,depthTexture:new T.DepthTexture(2,2,T.UnsignedIntType)})
 const depthCull=new URLSearchParams(location.search).get('visibility')==='off'?null:visibilityBuffer(renderer,rt)
 const u={frame:{value:rt.texture},zbuffer:{value:rt.depthTexture},texel:{value:new T.Vector2()},power:{value:1},light:{value:1},clock:{value:0},planes:{value:new T.Vector2()},frustum:{value:new T.Vector2()},viewUp:{value:new T.Vector3()},eyeBasis:{value:new T.Matrix3()},eyeSite:{value:new T.Vector3()},wet:{value:0},nave:{value:0},...skyUniforms}
 if(typeof window!=='undefined')window.zvRender=u
 const grid=fixtureGrid()
 Object.assign(u,grid.uniforms,{fixtureStrength:{value:0}})
 const layer=()=>new T.WebGLRenderTarget(2,2,{type:half,depthBuffer:false})
 // Targets by pass number: 0 scene, 5 composite, 6 air, 7 occlusion, 8 print
 // (only read by the edge filter), 11 to 15 pyramid down, 22 to 24 up again.
 const levels=[rt]
 for(const i of [4,5,6,7,8,11,12,13,14,15,22,23,24])levels[i]=layer()
 Object.assign(u,{
  keyLight:{value:new T.Vector3()},sunTint:{value:new T.Vector3()},
  gold:{value:0},twilight:{value:0},cloud:{value:0},direct:{value:0}
 })
 const none=new T.Texture()
 Object.assign(u,{
  fogLayer:{value:levels[6].texture},aoLayer:{value:levels[7].texture},finalFrame:{value:levels[8].texture},displayTexel:{value:new T.Vector2()},
  litFrame:{value:levels[5].texture},litTexel:{value:new T.Vector2()},glare:{value:levels[22].texture},around:{value:levels[24].texture},smallest:{value:levels[15].texture},
  meter:{value:levels[4].texture},adapt:{value:1},adaptation:{value:hdr?.5:0},sharpen:{value:.12},
  aoRadius:{value:1.9},aoTurn:{value:0},airDensity:{value:new T.Vector3()},airGround:{value:0},fogOn:{value:0},
  fogGround:{value:0},mist:{value:.2},airSky:{value:new T.Vector3()},airSun:{value:new T.Vector3()},fogSteps:{value:12},fogReach:{value:380},lampGlow:{value:.0},
  cascadeDepth0:{value:none},cascadeDepth1:{value:none},
  cascadeClip0:{value:new T.Matrix4()},cascadeClip1:{value:new T.Matrix4()}
 })
 u.focusLots={value:Array.from({length:5},()=>new T.Vector4())}
 u.focusAxes={value:Array.from({length:5},()=>new T.Vector2())}
 let focusBounds
 u.streetEmitters={value:Array.from({length:8},()=>new T.Vector4())}
 const quiet=()=>({value:Array.from({length:10},()=>new T.Vector4())})
 u.airLamp=quiet();u.airHue=quiet();u.airBeta={value:0}
 const previousClip=new T.Matrix4()
 let previousTime=-1
 Object.assign(u,{priorView:{value:new T.Matrix4()},shutter:{value:0},storyYear:{value:2026},focusScale:{value:0},focusPlot:{value:new T.Vector4()}})
 const trackVehicles=vehicleMotion(u)
 const history=historyFilter(u)
 let accumulating=false
 renderer.domElement.addEventListener('webglcontextrestored',history.clear)
 u.offsetUV=history.u.offsetUV
 const passes=[]
 const program=(pass,n,extra)=>{passes[pass]=new T.ShaderMaterial({name:'Živinice '+pass,uniforms:{...u,...extra},depthWrite:false,depthTest:false,
   vertexShader:'varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}',
   toneMapped:false,fragmentShader:opticalProgram(n===8&&typeof __PRINT_SHADER__!=='undefined'?__PRINT_SHADER__:gpu.source(n),n)})}
 for(const pass of [5,6,7,8,9])program(pass,pass)
 passes[8].fragmentShader=gradePrint(passes[8].fragmentShader)
 program(11,1)
 // The meter blends into its own last value, so the exposure drifts slowly.
 program(4,4);passes[4].transparent=true
 // Steps of the light pyramid: [target, source, finer level of equal size].
 for(const [to,from,finer] of [[12,11],[13,12],[14,13],[15,14],[24,15,14],[23,24,13],[22,23,12]]){
  program(to,2,{sourceLevel:{value:levels[from].texture},finerLevel:{value:finer?levels[finer].texture:none},spread:{value:finer?.62:1},deltaUV:{value:new T.Vector2()}})
  passes[to].userData.from=levels[from]
 }
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),passes[5])
 quad.frustumCulled=false;scene.add(quad)
 let view,world,actor,sun,cascades
 const drawWorld=()=>{renderer.render(world,view);world.userData.fx?.draw?.(renderer,view)} // Effekseer, only with ?fx=effekseer (fx-crash.js)
 gpu.bind((pass,w,h)=>{
  if(pass===10){
   renderer.autoClear=false
   u.litFrame.value=history.resolve(renderer,scene,camera,quad,levels[5],w,h)
   renderer.autoClear=true
   u.litTexel.value.set(1/w,1/h)
   return
  }
  const target=pass===8&&!edges?null:levels[pass]||null
  if(target&&(w!==target.width||h!==target.height))target.setSize(w,h)
  renderer.setRenderTarget(target)
  if(pass===0){
   depthCull?.begin(world,view)
   if(accumulating)history.project(view,drawWorld)
   else drawWorld()
   // Three computes light matrices during the shadow draw. The volume
   // must use the texture and transform from the same frame, even on a cut.
   for(let i=0;i<2;i++){
    const sh=(cascades?.lights[i]??cascades?.lights[0])?.shadow
    u['cascadeDepth'+i].value=sh?.map?.texture??none
    const clip=u['cascadeClip'+i].value
    if(sh?.map)clip.copy(sh.matrix)
    else clip.multiplyScalar(0)
   }
   depthCull?.capture(view)
   if(actor)actor.draw(renderer,sun,world,view)
   return
  }
  if(pass===5){u.litFrame.value=target.texture;u.litTexel.value.set(1/w,1/h)}
  const from=passes[pass].userData.from
  if(from)passes[pass].uniforms.deltaUV.value.set(1.25/from.width,1.25/from.height)
  quad.material=passes[pass]
  // Every pass covers its target, and the meter needs what it wrote before.
  renderer.autoClear=false
  renderer.render(scene,camera)
  renderer.autoClear=true
 })
 const size=new T.Vector2()
 const quality=renderScale(reduced)
 const status={width:0,height:0,ratio:1,lights:0}
 // The town in the nearest still water, before the frame that shows it.
 const mirror=waterMirror(renderer,{reduced})
 status.mirror=mirror.status
 let busy=0,edges=false,turn=0
 function render(city,cam,mode,dt,t,enabled,wet=0,still=false,nave=0){
  // Without the camera effects the same picture is shown through a plain lens.
  if(!enabled)mode=0
  renderer.getDrawingBufferSize(size)
  // Simulation dt is capped for physics. Feed sustained stalls to pacing too.
  const scale=globalThis.zvScale??quality(previousTime>=0&&t-previousTime>.12?.115:dt,still,busy,budget.goal,budget.lock,budget.pause)
  const ratio=Math.min(scale,Math.sqrt((budget.pixels||(reduced?1500000:3100000))/(size.x*size.y)))
  const w=Math.max(2,Math.round(size.x*ratio)),h=Math.max(2,Math.round(size.y*ratio))
  const s=city.userData.lightState
  status.width=w;status.height=h;status.ratio=ratio
  status.lights=grid.update(city,cam.position)
  u.fixtureStrength.value=status.lights?s[17]:-1
  u.keyLight.value.fromArray(s)
  u.sunTint.value.fromArray(s,6).multiplyScalar(s[9]*(1-s[19])*.11)
  u.gold.value=s[14];u.twilight.value=s[15];u.cloud.value=s[18]
  u.direct.value=s[30]
  const outside=1-nave
  u.nave.value=nave
  u.lampGlow.value=s[17]
  if(city.userData.streetEmitters)u.streetEmitters.value=city.userData.streetEmitters
  {const air=city.userData.airLamps;if(air){u.airLamp.value=air.at;u.airHue.value=air.hue;u.airBeta.value=air.beta}}
  u.fogGround.value=u.airGround.value=city.userData.fogGround??0
  // Clear summer air of the valley, thicker at a low sun and under cloud. The
  // spectrum is that of the sky (sky-render.rs), so distance turns woods blue.
  // Off in the settings means clear to the hills at every hour. The evening may not thicken it much.
  const off=!!city.userData.airOff?.(),thick=off?0:Math.min(1.5,s[13])*.45*(city.userData.airScale??1)
  u.airDensity.value.set(.66e-5,1.1e-5,2.e-5).multiplyScalar(thick)
  const low=s[14]*s[30]*outside
  u.fogOn.value=outside>.001&&!off?1:0
  u.mist.value=(city.userData.weather?.mist??.2)*(1-nave)
  u.airSky.value.fromArray(s,24).multiplyScalar(.30);u.airSun.value.fromArray(s,6).multiplyScalar(s[9])
  u.fogReach.value=340-90*low
  u.fogSteps.value=reduced?8:14
  const target=s[12]*(1+.155*nave)
  u.light.value+=(target-u.light.value)*(1-Math.exp(-dt*3))
  const half=Math.tan(cam.fov*Math.PI/360)
  u.frustum.value.set(half*cam.aspect,half)
  u.eyeSite.value.copy(cam.position);u.viewUp.value.set(0,1,0).transformDirection(cam.matrixWorldInverse)
  u.eyeBasis.value.setFromMatrix4(cam.matrixWorld);u.wet.value=mode?wet:0
  u.planes.value.set(cam.near,cam.far);u.power.value=mode;u.clock.value=t;u.texel.value.set(1/w,1/h)
  u.displayTexel.value.set(1/size.x,1/size.y)
  // Previous view transform only. Reject cuts and reduce shutter time on slow frames.
  u.priorView.value.multiplyMatrices(previousClip,cam.matrixWorld)
  const elapsed=t-previousTime
  accumulating=temporal;edges=!temporal
  const continuous=history.begin(cam,w,h,elapsed,mode,s[15])
  if(temporal||!reduced)trackVehicles(city.userData.motionSources,continuous)
  if(!temporal)history.u.offsetUV.value.set(0,0)
  u.aoTurn.value=temporal?(++turn%8)*.125:0
  // The meter drifts by the time that has passed and jumps only with the camera.
  // Neither does a quick turn of the head: the eye needs its time then as well.
  u.adapt.value=!history.jumped?1-Math.exp(-Math.min(.35,Math.max(dt,elapsed))*1.7):1
  u.shutter.value=mode>.3&&elapsed>0&&continuous?Math.min(.36,.0058/elapsed):0
  status.temporal=temporal
  u.storyYear.value=city.userData.storyYear??2026
  city.userData.prepareStory=prepareStory
  const plot=city.userData.storyPlot
  const lots=plot?.bounds,count=Math.min(5,lots?.length||0)
  if(focusBounds!==lots){
   focusBounds=lots
   for(let i=0;i<count;i++){
    const [x,z,w,d,yaw]=lots[i]
    u.focusLots.value[i].set(x,z,w,d)
    u.focusAxes.value[i].set(Math.cos(yaw),Math.sin(yaw))
   }
  }
  // Positive z is a fallback radius, negative z counts oriented parcels.
  u.focusPlot.value.set(plot?.x||0,plot?.z||0,count?-count:plot?.radius||0,city.userData.storyBlur??1)
  u.focusScale.value=city.userData.storyFocus||((globalThis.document?.body.classList.contains('cinema')&&mode===1)?1:0)
  previousTime=t;previousClip.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  world=city;view=cam
  if(advanceSky())refreshProbe(true)
  // The reflections of the sky are painted anew about once a second. In between, and at
  // the moment of the change, their brightness goes along with the sky that is shown.
  if(city.userData.probeFollows)city.environmentIntensity=probeGain()*(1-.46*s[16])
  mirror.draw(city,cam,{inside:nave})
  gpu.render(w,h,size.x,size.y,(reduced?0:1)|(u.fogOn.value?2:0)|(temporal?4:0)|(edges?8:0))
  // Share of the frame interval that the page itself used. When that is most
  // of it, drawing fewer pixels cannot help and the size stays as it is.
  if(dt>0&&globalThis.performance){
   const mine=(performance.now()-t*1000)/(Math.min(.2,Math.max(elapsed,dt))*1000)
   if(mine>=0&&mine<4)busy+=(mine-busy)*.08
  }
  status.busy=busy
 }
 // Warm the visible materials against the same HDR target and lights used by the first draw.
 // Resolves when the view can be drawn without a pause: programs of the picture, of the
 // sun maps and of the camera passes, and the textures. limit is how long to wait for the driver.
 let warm=null,warmed=null,storyWarm,storyCity
 async function prepareStory(city,cam,roots){
  if(storyCity!==city){storyWarm=warmUp(renderer,{scene:city});storyCity=city}
  const objects=[]
  for(const root of roots){
   city.userData.lightStory?.(root)
   root?.traverse(o=>{if(o.isMesh)objects.push(o)})
  }
  // Only the new batches, including future stages. No full city or lens warm-up.
  if(objects.length)await storyWarm.view(cam,{objects,target:rt,slice:3})
 }
 render.prepare=async (city,cam,enabled,limit)=>{
  city.updateMatrixWorld();cam.updateMatrixWorld(true)
  // Just before a frame the light and the weather dress materials that came late
  // (daylight.js). Prepared without that, 35 of 220 programs were made twice.
  try{city.onBeforeRender(renderer,city,cam)}catch(error){console.error('[startup]',error)}
  // The sphere around a skinned person is worked out from every vertex and bone.
  const bodies=[];let since=performance.now()
  city.traverseVisible(o=>{if(o.isSkinnedMesh&&o.boundingSphere===null)bodies.push(o)})
  for(const o of bodies){o.computeBoundingSphere();if(performance.now()-since>24){await new Promise(r=>setTimeout(r,0));since=performance.now()}}
  const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  const meshes=[],bound=new T.Sphere()
  city.traverseVisible(o=>{
   if(o.isLOD&&o.autoUpdate)o.update(cam)
   if(!(o.isMesh||o.isLine||o.isPoints)||!cam.layers.test(o.layers))return
   if(o.frustumCulled&&!frustum.intersectsObject(o)){
    // Prepare adjacent storefronts too, so turning around doesn't trigger
    // compilation of a different set of shaders during a mouse drag.
    const sphere=o.boundingSphere||o.geometry?.boundingSphere
    if(!sphere||bound.copy(sphere).applyMatrix4(o.matrixWorld).distanceToPoint(cam.position)>(reduced?30:95))return
   }
   meshes.push(o)
  })
  const fronts=city.userData.frontageWarm
  if(fronts){
   for(const o of fronts.children)if(o.isMesh&&o.material&&o.geometry)meshes.push(o)
   delete city.userData.frontageWarm
  }
  // The first view (engine/first-view.js) prepares a small scene of its own before the town.
  if(warmed!==city){warm=warmUp(renderer,{scene:city});warmed=city}
  // The passes of the lens draw one after the other onto the same rectangle.
  const flat=enabled?passes.concat(history.material).map((m,k)=>m&&{scene,camera,object:Object.create(quad,{material:{value:m}}),target:k===8?null:rt}).filter(Boolean):[]
  if(enabled&&depthCull?.pass)flat.push(depthCull.pass)
  meshes.sort((a,b)=>a.renderOrder-b.renderOrder)
  render.warm=await warm.view(cam,{target:enabled?rt:null,objects:meshes,casters:cascades?.casting?.(cam.layers,city),passes:flat,limit,slice:limit===4500?16:7})
 }
 render.pictures=()=>warm?.pictures()
 render.status=status
 render.attach=(shadow,source,cascade)=>{
  actor=shadow;sun=source;cascades=cascade
  Object.assign(passes[5].uniforms,actor.uniforms)
 }
 return render
}
