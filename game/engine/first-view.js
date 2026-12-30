// The town before the game: sky, light and the streamed tiles do not need the classic town.
// As soon as the surroundings of the start are there they are drawn by a small loop of
// their own, one can look around and walk, and app.js builds the rest in short turns.
//
//   const early=firstView({T,scene,cam,renderer,...})   app.js, right after the renderer
//   await early.open                                    the first picture, or null without it
//   early.turn()                                        waits for a picture between two pieces of work
//   early.end()                                         stops, gives back {x,z,yaw,pitch,moved,keys}
//
// While it draws, scene.children is replaced by a short list for the time of one render call.
// What is half built is neither seen nor does it cast a shadow. The same scene, target and
// lights are used as later, so every program is linked once.
import {createMotion} from '../motion.mjs'
import {createGround} from '../parkour-ground.js'
import {createParkour} from '../parkour-walk.js'
import {gaze,mouseLook} from '../look.js'

// A deadline can abandon the preview and leave the regular loader in charge.
// It must never count as visible ground. Cancel the focus on failure or expiry.
export async function waitForGround(town,spot,ms){
 if(ms<=0)return false
 const stop=new AbortController(),timer=setTimeout(()=>stop.abort(),ms)
 let covered=false
 try{
  covered=await town.ready(spot.x,spot.z,96,{local:true,signal:stop.signal})
  return covered&&!stop.signal.aborted
 }finally{
  clearTimeout(timer)
  if(!covered)stop.abort()
 }
}

// WebGL may discard its drawing buffer between tasks. Make one last street
// draw and copy it in the same turn. Only that frame fades, never the UI.
export function streetTransition(canvas,paint){
 const doc=canvas.ownerDocument,win=doc?.defaultView
 if(!win||doc.hidden||doc.body.classList.contains('joining')||!canvas.width||!canvas.height||
    win.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return null
 const still=doc.createElement('canvas')
 if(!still.animate)return null
 let animation,timer,done=false
 function dispose(){
  if(done)return
  done=true;clearTimeout(timer)
  canvas.removeEventListener('webglcontextlost',dispose)
  win.removeEventListener('resize',dispose)
  doc.removeEventListener('visibilitychange',dispose)
  if(animation){animation.onfinish=animation.oncancel=null;animation.cancel()}
  still.remove();still.width=still.height=0
 }
 try{
  // Bound the extra surface to about 8 MiB even on a high-DPI screen.
  const scale=Math.min(1,Math.sqrt(2073600/(canvas.width*canvas.height)))
  still.width=Math.max(1,Math.round(canvas.width*scale))
  still.height=Math.max(1,Math.round(canvas.height*scale))
  const ink=still.getContext('2d',{alpha:false,willReadFrequently:false})
  if(!ink||!paint()){dispose();return null}
  ink.drawImage(canvas,0,0,still.width,still.height)
  still.id='streetStill';still.setAttribute('aria-hidden','true')
  still.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:0;pointer-events:none'
  canvas.after(still)
  canvas.addEventListener('webglcontextlost',dispose)
  win.addEventListener('resize',dispose)
  doc.addEventListener('visibilitychange',dispose)
  return {dispose,fade(moving){
   if(done||animation)return
   const duration=moving?145:330
   try{
    animation=still.animate([{opacity:1},{opacity:0}],{duration,easing:'ease-in-out',fill:'forwards'})
    animation.onfinish=animation.oncancel=dispose
    timer=setTimeout(dispose,duration+300)
   }catch{dispose()}
  }}
 }catch{dispose();return null}
}

const CSS=`
body.early #streetMetric{position:fixed;top:16px;right:16px;z-index:35;padding:7px 12px;border-radius:20px;color:white;background:#17252fbb;pointer-events:none}
body.early>:not(#streetMetric):not(#streetStill):not(#join):not(#world):not(#boot):not(#fileDesk):not(#historyGlass):not(script):not(style):not(svg){visibility:hidden!important}
body.early #boot{inset:auto auto 26px 50%;transform:translateX(-50%);width:max-content;max-width:min(560px,92vw);padding:12px 20px;border-radius:14px;background:rgba(16,20,22,.74);border:1px solid rgba(255,255,255,.14);gap:4px;pointer-events:none}
body.early #boot b,body.early #boot small{display:none}
body.early #boot span{font-size:15px;color:#e9eef0}
body.early #boot:before{content:"Prošetaj, ostatak grada stiže";font-size:17px;color:#fff}
body.early #boot:has(button:not([hidden])){pointer-events:auto}
body.early.joining #boot{visibility:hidden}`

export function firstView({T,scene,cam,renderer,renderView,cascade,sun,sky,size,start,look,
 opening,energy,environment,ground,person,clock,makeNight,makeWeather,onGround,onStreet,onStoryFailure,fountain,preview=null,third=true,optics=true,limit=40e3}){
 const doc=globalThis.document,canvas=renderer.domElement,now_=()=>performance.now()
 const spot={x:start[0],z:start[1],yaw:start[2]||0,pitch:start[3]??(third?0:.085),alt:1.78,air:false}
 const from={...spot},parts=[],stats={frames:0,longest:0,moved:false}
 let closedResolve
 const closed=new Promise(r=>closedResolve=r)
 let over=false,shown=false,actor=null,night=null,weather=null,town=null,energyNow=null
 // Whatever is made here hangs in the scene for this loop only. app.js hangs it up again
 // where it was made before, so that no module of the classic town meets it earlier.
 const aside=[]
 function take(make){
  const had=new Set(scene.children),out=make(),mine=scene.children.filter(o=>!had.has(o))
  for(const o of mine){scene.children.splice(scene.children.indexOf(o),1);aside.push(o)}
  return [out,mine]
 }
 const lit=scene.children.slice()
 const cast=()=>[...lit,...aside,...parts.filter(p=>p.object).map(p=>p.object)]
 function inside(f){
  const all=scene.children,mine=scene.children=cast(),n=mine.length
  try{return f()}finally{scene.children=all;if(mine.length>n)all.push(...mine.slice(n))}
 }
 // ---- hands and feet -----------------------------------------------------
 const keys={},input=gaze(),motion=createMotion(),holds=createGround({solid:(i,j)=>town?.city?town.city.solid(i,j):Promise.resolve(null)})
 let walking=false,busy=0,transition=null,pull=0
 const free=()=>(shown||walking)&&!over&&!api.story?.active&&!doc.body.classList.contains('joining')
 const hooks={allowed:free,rotate:(a,b)=>{if(a||b)busy=now_();input.push(a,b)},clear:()=>input.clear(),pause(){}}
 const mouse=mouseLook(canvas,()=>hooks.allowed(),(a,b)=>hooks.rotate(a,b),doc.getElementById('lookHint'),doc,globalThis,()=>hooks.clear(),()=>hooks.pause())
 const typing=e=>/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName||'')
 const key=e=>{
  if(api.story?.active){
   if(e.code==='Escape'&&e.type==='keydown'){api.story.close();e.stopImmediatePropagation()}
   return
  }
  if(!free()||typing(e)||e.target?.closest?.('#fileDesk'))return
  const down=e.type==='keydown'
  if(down&&(e.ctrlKey||e.metaKey||e.altKey))return
  keys[e.code]=down?1:0;busy=now_()
  if(down&&!e.repeat&&e.code==='Space')keys.jumpTap=1
  if(/^(Space|Arrow)/.test(e.code))e.preventDefault()
  if(down&&!e.repeat&&/^Key[WASD]$/.test(e.code))mouse.resume(false)
  // Later listeners belong to the game, which is not ready for them yet.
  e.stopImmediatePropagation()
 }
 // On a touch screen the left side walks and the right side looks.
 const fingers=new Map(),stick={x:0,y:0}
 const finger=e=>{
  if(e.pointerType==='mouse'||e.target!==canvas||!free())return
  e.stopImmediatePropagation();busy=now_()
  if(e.type==='pointerdown')fingers.set(e.pointerId,{walk:e.clientX<innerWidth*.42,x:e.clientX,y:e.clientY})
  const f=fingers.get(e.pointerId);if(!f)return
  if(e.type==='pointermove'){
   if(f.walk){const a=e.clientX-f.x,b=e.clientY-f.y,l=Math.max(46,Math.hypot(a,b));stick.x=a/l;stick.y=-b/l}
   else{input.push((f.x-e.clientX)*1.6,(f.y-e.clientY)*1.2);f.x=e.clientX;f.y=e.clientY}
  }else if(e.type!=='pointerdown'){if(f.walk)stick.x=stick.y=0;fingers.delete(e.pointerId)}
 }
 const ears=[['keydown',key],['keyup',key],...['pointerdown','pointermove','pointerup','pointercancel'].map(k=>[k,finger])]
 const blur=()=>{for(const k in keys)keys[k]=0}
 for(const [k,f] of ears)addEventListener(k,f,true)
 addEventListener('blur',blur)
 const on=k=>keys[k]||0
 // The highest floor under a step, on the solid tiles or on the land.
 const floor=(x,z,y)=>{const h=ground(x,z),f=holds.surface(x,z,y+.55);return f&&f.y>h+.02?f.y:h}
 let feet=ground(spot.x,spot.z)
 const blocked=(x,z)=>holds.close(x,z,feet+.5,feet+1.65,.24)
 const soles=(x,z)=>floor(x,z,feet)
 // Keep the same contact, velocity and grip through the street handoff.
 let world={base:soles,indoors:()=>false,unsafeLanding:()=>false}
 const parkour=createParkour({motion,ground:holds,base:(x,z)=>world.base(x,z),
  indoors:(x,z)=>world.indoors(x,z),unsafeLanding:(x,z,y)=>world.unsafeLanding(x,z,y)})
 function walk(dt){
  if(input.step(dt,spot,look()))stats.moved=true,busy=now_()
  const side=on('KeyD')-on('KeyA')+stick.x,forward=on('KeyW')-on('KeyS')+stick.y,turn=on('ArrowRight')-on('ArrowLeft'),tilt=on('ArrowUp')-on('ArrowDown')
  const a=spot.x,b=spot.z,stuck=blocked(a,b)
  parkour.step(dt,spot,{side,forward,turn,tilt,lift:0,jump:!!(keys.Space||keys.jumpTap),singleJump:true,run:on('ShiftLeft')||on('ShiftRight'),motion:.35},(x,z)=>!stuck&&blocked(x,z),ground)
  if(dt>0)keys.jumpTap=0
  feet=motion.high?motion.stand:soles(spot.x,spot.z)
  if(a!==spot.x||b!==spot.z||turn||tilt){
   busy=now_()
   stats.moved=true
   if(!stats.walked&&(a!==spot.x||b!==spot.z)){stats.walked=true;performance.mark('zv:early-walk')}
  }
 }
 // ---- the picture ----------------------------------------------------------
 let metric,streetAt,litAt,lastFrame,reportAt=0,hitches=0,worst=0
 const gaps=[]
 function report(t){
  if(!metric)return
  if(!litAt){litAt=t;reportAt=t}
  if(lastFrame){
   const gap=t-lastFrame
   gaps.push(gap);worst=Math.max(worst,gap)
   if(gap>50)hitches++
  }
  lastFrame=t
  if(t-reportAt<1000||!gaps.length)return
  const fps=Math.round(1000*gaps.length/(t-reportAt))
  gaps.sort((a,b)=>a-b)
  const p95=gaps[Math.ceil(gaps.length*.95)-1]
  metric.textContent='Ulica '+streetAt+' s · 3D '+(litAt/1000).toFixed(2)+' s · '+fps+' FPS · p95 '+p95.toFixed(1)+' ms · '+(town.city.programs.full?'Puni detalji':'Učitavam detalje')+' · >50 ms '+hitches+' · max '+Math.round(worst)+' ms'
  gaps.length=0;reportAt=t
 }
 let previous=performance.now(),sizeNow='',lastX=1e9,lastZ=1e9
 function measure(){
  const ratio=size(),s=[ratio,innerWidth,innerHeight].join()
  if(s!==sizeNow&&innerWidth>0&&innerHeight>0){sizeNow=s;renderer.setPixelRatio(ratio);renderer.setSize(innerWidth,innerHeight,false)}
  const a=innerWidth/innerHeight;if(Math.abs(cam.aspect-a)>1e-4){cam.aspect=a;cam.updateProjectionMatrix()}
 }
 function look3(dt){
  const y=feet
  if(third&&actor){
   actor.tick(dt,cam,{x:spot.x,y,z:spot.z,yaw:spot.yaw,pitch:spot.pitch,jump:motion.jump,launch:motion.launch,
    parkour:parkour.now,dip:motion.dip,landed:motion.landed,seat:null,view:motion.high?motion.view:null},blocked,ground,soles)
   // Ease along the current collision-tested boom. Keep live input and
   // don't expose the inside of the avatar while leaving eye level.
   if(pull>0){
    pull=Math.max(0,pull-Math.min(dt,.055)/.48)
    const k=pull*pull*(3-2*pull),p=cam.position
    p.x+=(spot.x-p.x)*k;p.y+=(y+spot.alt-p.y)*k;p.z+=(spot.z-p.z)*k
    cam.rotation.x+=(spot.pitch-cam.rotation.x)*k
    cam.fov+=(65-cam.fov)*k;cam.updateProjectionMatrix();cam.updateMatrixWorld()
    if(Math.hypot(p.x-spot.x,p.z-spot.z)<.94)actor.group.visible=false
   }
  }
  else{
   actor?.hide()
   cam.position.set(spot.x,motion.high?motion.eye:y+spot.alt,spot.z);cam.rotation.set(spot.pitch,-spot.yaw,0,'YXZ')
   if(cam.fov!==65){cam.fov=65;cam.updateProjectionMatrix()}
   cam.updateMatrixWorld()
  }
  sky.position.copy(cam.position)
 }
 function air(dt,now){
  const c=clock()
  night.setTime(c.minutes,true,c.sky,c.runs)
  const view=api.story?.active?cam.position:spot
  weather.tick(dt,{x:view.x,z:view.z,alt:api.story?.active?api.story.altitude:0,cam,inside:0,driving:false,time:now*.001})
  night.tick(dt,spot.x,spot.z,spot.yaw,false,0,null)
  sky.material.uniforms.clock.value=now*.001
 }
 let previousSun=null
 function shade(now){
  const minute=clock().minutes,changed=previousSun==null||Math.abs(minute-previousSun)>1
  if(changed||Math.hypot(spot.x-lastX,spot.z-lastZ)>5){
   previousSun=minute
   lastX=spot.x;lastZ=spot.z
   sun.position.copy(sun.target.position).addScaledVector(scene.userData.sunDirection,745)
   cascade.fit(spot.x,ground(spot.x,spot.z),spot.z,false,60)
   scene.userData.fogGround=ground(spot.x,spot.z)
   scene.userData.fogBase=Math.hypot(spot.x,spot.z)>1040?.00134:.00235
   renderer.shadowMap.needsUpdate=true
  }
  cascade.tick(now)
 }
 function draw(now){
  const began=now_(),dt=Math.min(.08,Math.max(0,(now-previous)/1000));previous=now
  measure()
  if(api.story?.active){actor?.hide();api.story.frame(now,dt)}
  else{mouse.tick(dt);walk(dt);look3(dt)}
  // Programs are asked for with the lights of this picture, not with those of the half built town.
  inside(()=>town.update(cam,dt))
  for(const p of parts)try{p.tick?.(spot,cam,now,dt)}catch(e){p.tick=null;console.error('[first view]',e)}
  inside(()=>{
   air(dt,now);shade(now)
   if(api.story?.coversCity){api.story.draw();return}
   const proposal=api.story?.proposal,construction=api.story?.construction,near=api.story?.surroundings
   if(near)scene.children.push(near)
   if(construction)scene.children.push(construction)
   if(proposal)scene.children.push(proposal)
   renderView(scene,cam,1,dt,now*.001,optics,energyNow.wet.value,false,0)
   if(near)scene.children.splice(scene.children.indexOf(near),1)
   if(construction)scene.children.splice(scene.children.indexOf(construction),1)
   if(proposal)scene.children.splice(scene.children.indexOf(proposal),1)
   weather.draw()
   api.story?.draw()
  })
  stats.frames++;drawn=now_();report(drawn);stats.longest=Math.max(stats.longest,drawn-began)
 }
 let waiting=[],drawn=0
 // Somebody who only looks on gets fewer pictures and the town is built sooner.
 const active=()=>pull>0||now_()-busy<1500||api.story?.animating||api.story?.active
 const due=()=>active()?now_()-previous>=6:now_()-drawn>=85
 function frame(now){
  if(over)return
  requestAnimationFrame(frame)
  if(doc.hidden||renderer.getContext().isContextLost()){previous=now;lastFrame=0;reportAt=now;gaps.length=0;release();return}
  if(!due())return
  try{draw(now)}catch(error){console.error('[first view]',error);end(true)}
  release()
 }
 const release=()=>{const l=waiting;waiting=[];for(const f of l)f()}
 // ---- the way to the first picture ----------------------------------------
 const pause=()=>new Promise(r=>setTimeout(r,0)),mark=k=>performance.mark('zv:early-'+k)
 let go;const begun=new Promise(r=>go=r)
 const open=(async()=>{
  mark('begin')
  const began=performance.now(),late=()=>over||performance.now()-began>limit
  const style=doc.createElement('style');style.textContent=CSS;doc.head.append(style)
  for(const [k,job] of Object.entries({opening,energy,environment}))Promise.resolve(job).then(()=>mark(k),()=>{})
  const ready=await opening
  if(!ready||over)return null
  mark('files')
  town=ready
  await pause()
  const c=clock(),quick={history:true,night:!(c.minutes>540&&c.minutes<930),snow:c.season==='winter'}
  const booted=take(()=>town.start({walk:true,quick:preview?{...quick,night:true}:quick,target:new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false})}))[0]
  api.booted=booted;mark('start')
  measure();look3(.016)
  let started=false,step=now_()
  function storyLayer(){
   if(!started){started=true;onStreet?.()}
   const t=now_(),delta=Math.max(0,(t-step)*.001);step=t
   const story=api.story
   if(!story?.active)return
   story.frame(t,delta)
   return {objects:[fountain,...parts.map(p=>p.object),story.surroundings,story.construction,story.proposal],minute:story.minute}
  }
  let last=now_(),lastDraw=0,canDraw=!quick.night&&!quick.snow
  const pump=setInterval(()=>{
   if(over||doc.hidden)return
   const now=now_(),dt=Math.min(.08,(now-last)/1000);last=now
   if(walking){measure();if(!api.story?.active){mouse.tick(dt);walk(dt);look3(dt)}}
   const camera=cam
   inside(()=>town.update(camera,dt))
   if(!canDraw||now-lastDraw<(api.story?.active&&!api.story.animating?48:active()?14:48))return
   lastDraw=now
   try{
    if(!town.city.walkStreet(camera,storyLayer))return
    if(api.story?.active)api.story.draw()
    if(!walking){
     walking=true;doc.body.classList.add('early')
     performance.mark('zv:early-picture')
     if(new URLSearchParams(location.search).has('stats')){
      metric=doc.createElement('small');metric.id='streetMetric'
      streetAt=(performance.now()/1000).toFixed(2);metric.textContent='Ulica '+streetAt+' s'
      doc.getElementById('boot').after(metric)
     }
    }
   }catch(err){canDraw=false;console.warn('[first street]',err)}
  },16)
  try{
   const light=await energy
   if(!light||over)return null
   energyNow=light
   const avatar=person(light).catch(e=>{console.error('[first view] person',e);return null})
   ;[weather]=take(()=>makeWeather(light))
   const made=take(()=>makeNight(light));night=made[0];night.points=made[1]
   const low=light.weather?.value
   quick.snow||=low?.z+low?.w>.002
   await Promise.all([booted,environment])
   if(over)return null
   town.city.lightStreet(light.light)
   measure();if(!api.story?.active)look3(.016);inside(()=>{air(.016,now_());shade(now_());town.update(cam,.016)})
   mark('booted')
   const near=waitForGround(town,spot,limit-(performance.now()-began))
   if(onGround)near.then(ok=>{if(ok&&!over)onGround()},()=>{})
   const personReady=await avatar
   if(over)return null
   if(personReady){aside.push(personReady.group);renderView.attach(personReady.shadows,sun,cascade)}
   go()
   // A deep link can prepare its shaders in parallel with the local cells.
   if(onStreet&&!started&&canDraw)storyLayer()
   api.story?.prepare?.()
   const stage=Object.assign(new T.Scene(),{fog:scene.fog,environment:scene.environment,environmentIntensity:scene.environmentIntensity,userData:scene.userData})
   stage.children=[...lit,...aside.filter(o=>o!==town.city.root)]
   if(api.story?.active)for(const point of night.points){
    if(point.isPoints&&!point.visible)stage.children.push(Object.create(point,{visible:{value:true},frustumCulled:{value:false}}))
   }
   for(const object of [api.story?.construction,api.story?.surroundings,...parts.map(p=>p.object),fountain]){
    if(!object)continue
    // Prepare visible and hidden variants without revealing the completed landmark.
    object.traverse(o=>{
     if(!o.isMesh)return
     const mesh=Object.create(o,{visible:{value:true,writable:true},frustumCulled:{value:false,writable:true},children:{value:[],writable:true}})
     // Empty instanced batches will cast when the date changes.
     if(o.isInstancedMesh&&!o.count)mesh.count=1
     stage.children.push(mesh)
    })
   }
   stage.onBeforeRender=(...a)=>scene.onBeforeRender(...a)
   const [covered]=await Promise.all([near,renderView.prepare(stage,cam,true,12e3).then(()=>mark('view'))])
   if(!covered)throw Error('no visible ground at start')
   actor=personReady;mark('linked')
   if(!over&&walking&&canDraw&&!late()&&town.city.programs.ready&&!renderer.getContext().isContextLost()){
    transition=streetTransition(canvas,()=>town.city.walkStreet(cam,storyLayer))
   }
  }finally{clearInterval(pump);town.city.finishStreet()}
  if(over)return null
  if(late()||!town.city.programs.ready)throw Error('not ready after '+Math.round(performance.now()-began)+' ms')
  const moving=active()
  if(transition&&third&&actor&&!preview&&!api.story?.active)pull=1
  shown=true;previous=performance.now()
  draw(performance.now())
  transition?.fade(moving)
  doc.body.classList.add('early')
  if(!walking)performance.mark('zv:early-picture')
  mark('lit')
  requestAnimationFrame(frame)
  return api
 })().catch(error=>{console.warn('[first view] left out',error);end(true);return null}).finally(go)

 function end(failed=false){
  if(over)return
  over=true;closedResolve();release()
  transition?.dispose();transition=null;pull=0
  doc.getElementById('streetMetric')?.remove()
  if(failed||!shown){
   if(api.story?.active){onStoryFailure?.();api.story.close()}
   doc.body.classList.remove('early')
  }
  for(const [k,f] of ears)removeEventListener(k,f,true)
  removeEventListener('blur',blur)
  if(night){for(const o of night.points){o.geometry?.dispose();o.material?.dispose()}for(const o of night.points)aside.splice(aside.indexOf(o),1)}
  cam.fov=65
 }
 const api=globalThis.zvEarly={open,begun,aside,stats,booted:null,mouse,hooks,spot,
  closed,get active(){return active()},get shown(){return shown&&!over},get town(){return town},get actor(){return actor},get weather(){return weather},
  // Something finished that may be seen from now on: object hangs in the scene already.
  show(object,tick=null){if(!over)parts.push({object,tick})},
  lamps(l){if(!over)try{night?.lamps?.(l)}catch(e){console.error('[first view] lamps',e)}},
  // Between two pieces of the build the picture gets its turn.
  turn:()=>!shown||over||doc.hidden||!due()?null:new Promise(r=>{
   // A blocked GPU must not block CPU construction for a second frame.
   const release=()=>{clearTimeout(timer);r()}
   const timer=setTimeout(()=>{const i=waiting.indexOf(release);if(i>=0)waiting.splice(i,1);r()},active()?24:8)
   waiting.push(release)
  }),
  // The objects made here go where app.js would have made them.
  hang(...which){for(const o of which.length?which:aside.filter(o=>!night?.points.includes(o)))if(o&&!scene.children.includes(o))scene.add(o)},
  end(street){
   const was=shown
   end();doc.body.classList.remove('early')
   if(street)world=street
   return {...spot,motion,parkour,seen:was,moved:Math.hypot(spot.x-from.x,spot.z-from.z)>.05||Math.abs(spot.yaw-from.yaw)>.002||Math.abs(spot.pitch-from.pitch)>.002,keys:{...keys}}
  }}
 return api
}
