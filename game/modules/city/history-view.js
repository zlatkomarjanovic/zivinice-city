import {neighbours} from './history-neighbours.js'
import {phaseNote} from './history-phases.js'
import {historicalBuild,buildStages} from './history-build.js'
import {basinView} from './history-basin.js'
import {historyGlass,clockIcon} from './history-glass.js'
import {futurePlans} from './history-plans.js'
import {historySites} from './history-sites.js'
const walks={gradska:[-18.4,-326.7],dzamija:[134,-287.7],crkva:[-721,-1231],kapelica:[-501.36,-752.26],prva:[-434,-733],druga:[295,266],gimnazija:[216.39,-115.37],mjesovita:[211.73,-78.52],bulevar:[126,-351],kugla:[-409,-432]}
export const findStory=id=>historySites.find(s=>s.id===id)
export function storyArrival(site){
 // Aerial stories return on foot facing a nearby landmark.
 if(site.id==='grad')site=findStory('dzamija')
 if(site.id==='konjuh')site=findStory('kugla')
 const [x,z]=walks[site.id],[a,h,b]=site.target
 // The shoulder camera sits 0.157 rad below the walking pitch. Split
 // that difference so the pin is visible in either view, even on phones.
 return [x,z,Math.atan2(a-x,z-b),Math.min(.97,Math.atan2(h-1.78,Math.hypot(a-x,z-b))+.0785)]
}

export const PRESENT=2026
const clamp=n=>Math.max(0,Math.min(1,n))
const ease=n=>{n=clamp(n);return n*n*(3-2*n)}
export function period(site,n){
 const year=Math.min(site.until??PRESENT,Math.max(site.from,Number.isFinite(n)?n:PRESENT))
 const age=clamp((PRESENT-year)/Math.max(1,PRESENT-site.from))
 const future=clamp((year-PRESENT)/4)
 const last=site.events.filter(e=>!e.plan&&e.year<=Math.floor(year)).at(-1)||site.events[0]
 const plan=site.events.find(e=>e.plan)
 const event=future>0&&plan?plan:last
 return {year,event,future,age}
}

// Run the sun through dawn, noon and evening. The date owns this value,
// so reversing the slider restores exactly the same sun direction.
export function storyTime(site,year){
 if(year===PRESENT)return null
 const t=year>PRESENT?(year-PRESENT)/4:(year-PRESENT)/(PRESENT-site.from)
 const phase=t*(t>0?1:3)*Math.PI*2
 return Math.round(781+478*Math.sin(phase+.124))
}

export function historyView({T,renderer,scene,D,ground,cam,sky,town,enter,leave,allowed,dayCycle,clearView}){
 let current=null,point=null,year=PRESENT,value=PRESENT,construction=null,plan=null,clock=null,next=0,captionKey=''
 const marker=new T.Vector3(),eye=new T.Vector3(),target=new T.Vector3(),q=new T.Quaternion(),look=new T.Matrix4(),up=new T.Vector3(0,1,0)
 const startEye=new T.Vector3(),startRot=new T.Quaternion(),end=new T.Vector3()
 const u=town?.surface?.uniforms
 let detail=false,travel=0,approachTime=0,nextSun=0
 function courtyard(instant=false){
  if(current?.id!=='dzamija'||value<2002)return
  detail=!detail
  if(instant)travel=detail?1:0
 }
 const ui=historyGlass({T,renderer,clearView:(...p)=>clearView?.(...p)??true,onSelect:open,onSlide:(y,instant)=>{year=y;if(instant)value=y},onClose:close})
 const body=document.body
 let near=null,preparing=null
 // Large sites may use an extra clipping slot for an attached frontage.
 // Detached neighbours stay in the original streamed scene at the mosque.
 function nearMask(boxes,extra){
  if(!u?.zsNear)return
  for(let i=0;i<4;i++){
   const row=extra?(i===0?extra:boxes[i-1]):boxes[i]
   if(row)u.zsNear.value[i].set(row[0],row[1],row[2],row[3])
   else u.zsNear.value[i].set(0,0,0,0)
   u.zsAngles.value.setComponent(i,row?.[4]??0)
  }
 }
 let saved,events,originHold,landingHold,planHold,arrival,basin,flightDuration,clearanceArc
 const plot={x:0,z:0,bounds:null,radius:0}
 const stageEye=new T.Vector3(),stageRot=new T.Quaternion(),landmark=new T.Vector3()
 function overview(s,immediate){
  if(!town?.ready||s.id!=='grad'&&s.id!=='konjuh')return null
  // The first street is already covered. Rise in place above its landmark
  // while the city requests the skyline and a single point at the destination.
  const controller=new AbortController(),{signal}=controller
  const state={controller,lift:0,travel:0,immediate,covered:false,failed:false}
  const local=findStory(s.id==='grad'?'dzamija':'kugla')
  landmark.fromArray(local.target);landmark.y+=ground(local.x,local.z)
  Promise.resolve(town.ready(s.x,s.z,0,{local:false,hold:true,signal})).then(ok=>{
   if(!signal.aborted){state.covered=!!ok;state.failed=!ok}
  },error=>{
   if(!signal.aborted){state.failed=true;console.warn('[history] panorama',error)}
  })
  return state
 }
 function approach(dt){
  // Integrate animation time instead of using wall time. A long upload
  // cannot skip the flight and reveal a frame of unloaded terrain.
  const step=Math.min(.065,Math.max(0,dt))
  if(arrival.immediate)arrival.lift=Math.min(1,arrival.lift+step/1.65)
  if(arrival.covered)arrival.travel=Math.min(1,arrival.travel+step/2.1)
  const k=ease(arrival.lift)
  stageEye.copy(startEye);stageEye.y+=k*31
  stageRot.copy(startRot)
  if(k){
   look.lookAt(stageEye,landmark,up)
   stageRot.slerp(q.setFromRotationMatrix(look),k)
  }
  return ease(arrival.travel)
 }
 function hold(x,z,radius){
  if(!town?.ready)return
  const controller=new AbortController(),{signal}=controller
  const state={covered:false,failed:false,fade:0,abort:()=>controller.abort()}
  Promise.resolve(town.ready(x,z,radius,{local:true,hold:true,signal})).then(ok=>{
   if(!signal.aborted){state.covered=!!ok;state.failed=!ok}
  },error=>{
   if(!signal.aborted){state.failed=true;console.warn('[history] local tiles',error)}
  })
  return state
 }
 function open(s,immediate=false){
  if(current||!s||!allowed())return
  current=s;point=null;focusPin(null);approachTime=immediate?1:0;value=year=s.from
  startEye.copy(cam.position);startRot.copy(cam.quaternion)
  saved=[cam.fov,cam.near,cam.far]
  const [x,z]=immediate?storyArrival(s):[startEye.x,startEye.z]
  arrival=overview(s,immediate)
  originHold=hold(x,z,12)
  const distance=Math.hypot(x-s.x,z-s.z)
  flightDuration=1.15+Math.min(2.6,distance/275)
  clearanceArc=null;nextSun=0
  if(!arrival&&!immediate&&distance>135)landingHold=hold(s.x,s.z,55)
  events=period(s,year)
  enter()
  body.classList.add('historyView')
  ui.open(s,year)
  candidate=null
  if(standby&&(standby.site!==s||immediate)){
   discard(standby);standby=null
  }
  if(!immediate&&s.id!=='grad'&&scene.userData.prepareStory){
   const warm=cache.get(s)
   if(warm){
    cache.delete(s);adopt(warm.build,warm.rows)
   }else if(standby){
    const state=preparing=standby
    standby=null
    if(state.pending)adopt(state.build,state.rows)
    else{
     globalThis.cancelIdleCallback?.(state.idle)
     schedule(state)
    }
   }else{
    preparing={site:s,iterator:buildStages({T,scene,site:s,ground,uniforms:u})}
    schedule(preparing)
   }
  }
  captionKey='';describe()
 }
 // Keep only two nearby, linked stories. Parked meshes are detached, so
 // ordinary walking never visits them and their masks are never applied.
 const cache=new Map()
 let candidate=null,since=0,standby=null
 function park(site,build,rows){
  build.root.removeFromParent();rows?.root.removeFromParent()
  cache.set(site,{build,rows})
  if(cache.size>2){
   const oldest=cache.keys().next().value
   const stale=cache.get(oldest)
   cache.delete(oldest)
   stale.build.dispose(true);stale.rows?.dispose()
  }
 }
 function adopt(build,rows){
  construction=build;near=rows
  if(!build.root.parent)scene.add(build.root)
  if(rows?.root.children.length&&!rows.root.parent)scene.add(rows.root)
 }
 function forecast(site,now){
  if(!globalThis.requestIdleCallback||!scene.userData.prepareStory)return
  if(site!==candidate){candidate=site;since=now;return}
  if(!site||site.id==='grad'||now-since<350||standby||cache.has(site))return
  standby={site,iterator:buildStages({T,scene,site,ground,uniforms:u})}
  schedule(standby)
 }
 function schedule(state){
  const run=()=>advance(state)
  if(state===standby)state.idle=requestIdleCallback(()=>{if(standby===state)run()})
  else if(globalThis.scheduler?.yield)scheduler.yield().then(run)
  else state.timer=setTimeout(run,0)
 }
 function discard(state){
  clearTimeout(state.timer)
  if(state.idle!=null)globalThis.cancelIdleCallback?.(state.idle)
  state.iterator?.return()
  state.build?.root.removeFromParent();state.rows?.root.removeFromParent()
  // Let in-flight programs finish before releasing their materials.
  const release=()=>{state.build?.dispose(true);state.rows?.dispose()}
  if(state.pending)state.pending.finally(release)
  else release()
 }
 function advance(state){
  if(preparing!==state&&standby!==state)return
  try{
   if(state.iterator){
    const start=performance.now()
    do{
     const next=state.iterator.next()
     if(!next.done)continue
     state.build=next.value
     state.iterator=null
     state.build?.root.removeFromParent()
     break
    }while(performance.now()-start<2)
    schedule(state);return
   }
   state.build?.prepare()
   state.rows=neighbours({T,scene,D,site:state.site,ground})
   state.rows.root.removeFromParent()
   if(state===preparing&&state.build)adopt(state.build,state.rows)
   state.pending=Promise.resolve(scene.userData.prepareStory(scene,cam,[state.build?.root,state.rows.root]))
    .catch(error=>console.warn('[history] preparation',error))
    .finally(()=>{
     if(state===preparing)preparing=null
     else if(state===standby){
      standby=null
      if(state.build)park(state.site,state.build,state.rows)
      else state.rows.dispose()
     }
    })
  }catch(error){
   console.error('[history] preparation',error)
   if(state===standby){standby=null;discard(state);candidate=null}
   else close()
  }
 }
 function close(click=false){
  if(!current)return
  if(preparing){
   discard(preparing);preparing=construction=near=null
  }else if(construction&&scene.userData.prepareStory&&!cache.has(current)){
   construction.set(PRESENT);near?.set(PRESENT)
   park(current,construction,near);construction=near=null
  }
  near?.dispose();near=null;nearMask([])
  basin?.dispose();basin=null
  construction?.dispose();if(plan)plan.dispose();construction=plan=null
  if(clock!==null)dayCycle?.(null);clock=null
  scene.userData.storyYear=PRESENT;scene.userData.storyBlur=0;scene.userData.storyFocus=0;scene.userData.storyPlot=null
  ui.close();body.classList.remove('historyView')
  current=null;point=null;next=0;detail=false;travel=0
  if(u?.zsPeriod)u.zsPeriod.value.set(0,0,0,0)
  ;[cam.fov,cam.near,cam.far]=saved
  cam.position.copy(startEye);cam.quaternion.copy(startRot);cam.updateProjectionMatrix();cam.updateMatrixWorld()
  sky.position.copy(cam.position)
  arrival?.controller.abort();arrival=null
  planHold?.abort();landingHold?.abort();originHold?.abort();planHold=landingHold=originHold=null
  leave(click)
 }
 function prepare(){
  if(!current||current.id==='grad')return
  construction??=historicalBuild({T,scene,site:current,ground,uniforms:u})
  construction?.prepare()
  near??=neighbours({T,scene,D,site:current,ground})
 }
 function describe(){
  if(detail&&current.id==='dzamija'){
   if(captionKey!=='yard')ui.update(year,'Šadrvan','Pod kupolom, između osam kamenih stubova, voda se iz središnje česme slijeva u bazen.',null)
   captionKey='yard'
   return
  }
  const {event,future,age}=events
  const stage=phaseNote(current.id,events.year)
  const label=
   preparing?'Priprema 3D prikaza…':
   arrival&&!arrival.covered?(arrival.failed?'Panorama nije dostupna':'Učitavanje panorame…'):
   landingHold&&!landingHold.covered?(landingHold.failed?'Lokacija nije dostupna':'Učitavanje lokacije…'):
   future>.001&&planHold&&!planHold.covered?(planHold.failed?'Lokacija nije dostupna':'Učitavanje lokacije…'):
   future>.001?(event.plan?(plan?'Mogući izgled · približan položaj i oblik':'Prijedlog · današnji izgled'):'Današnji model · bez potvrđene promjene'):
   stage?stage.caption:
   current.id==='bulevar'&&construction?.root.visible?(events.year<1997?'Izgradnja ulice · 3D procjena':'Prije uređenja fontana · 3D procjena'):
   construction?.root.visible?(current.id==='mjesovita'||current.id==='gimnazija')&&events.year>=1977.757?'Školski centar · 3D procjena':'3D procjena prije gradnje':
   near?.bounds.length?'Okolina · 3D procjena':
   current.id==='grad'&&events.year<1988?'Prostorna ilustracija · približan izgled':
   age>0?'Današnji model · historijski zapis':'Danas'
  const key=label+event.year+event.text
  if(key!==captionKey){
   let detail=event.plan?event.text:event.year+'. '+event.text
   if(stage){
    const first=stage.id==='dzamija'&&stage.i===0
    const note=first?'Džematlije su 1995. počele graditi džamiju. ':stage.id==='kugla'?'Datum montaže nije poznat. ':''
    detail=note+stage.description+(current.id==='bulevar'?' '+event.text:'')
   }
   ui.update(year,label,detail,event.url);captionKey=key
  }
 }
 function frame(now,dt){
  const s=current
  if(!s)return
  // Begin rising immediately. Only the landing needs the remote tiles.
  const waiting=landingHold&&!landingHold.covered
  approachTime=Math.min(waiting?.28:1,approachTime+Math.min(.065,Math.max(0,dt))/flightDuration)
  const progress=arrival?approach(dt):ease(approachTime)
  // Filter in slider space. A single year of construction may occupy
  // most of the track, so filtering raw dates would whip the camera.
  if(value!==year){
   const delta=ui.position(year)-ui.position(value)
   const step=Math.min(.065,Math.max(0,dt))
   const distance=Math.min(130*step,Math.abs(delta)*-Math.expm1(-step*18))
   value=Math.abs(delta)<.001?year:ui.fromPosition(ui.position(value)+Math.sign(delta)*distance)
  }
  ui.sound(value,progress)
  events=period(s,value)
  const {future,age}=events
  const minute=storyTime(s,value)
  // A new solar angle invalidates the shadow atlas. Sample it separately
  // while dragging, but always land on the precise sun for the selected date.
  if(clock!==minute&&(value===year||now>=nextSun)){
   clock=minute;nextSun=now+1000/24
   dayCycle?.(minute)
  }
  scene.userData.storyYear=preparing?PRESENT:value
  if(!preparing&&!construction&&age>0&&s.id!=='grad')construction=historicalBuild({T,scene,site:s,ground,uniforms:u})
  if(!preparing)construction?.set(value,now)
  if(!preparing&&!near&&age>0&&s.id!=='grad')near=neighbours({T,scene,D,site:s,ground})
  if(!preparing&&near){near.set(value);nearMask(near.bounds,construction?.root.visible?construction.bounds[4]:null)}
  if(future>0&&plan===null)plan=futurePlans({T,scene,D,ground,site:s})||false
  if(plan?.focus&&future>0&&!planHold)planHold=hold(plan.focus[0],plan.focus[2],36)
  if(planHold&&future===0){planHold.abort();planHold=null}
  // A project can be hundreds of metres away from the overview. Its
  // geometry and camera travel together only after the ground is visible.
  if(planHold?.covered)planHold.fade=Math.min(1,planHold.fade+Math.min(.065,dt)/.85)
  const project=planHold?ease(planHold.fade):1
  if(plan)plan.set(ease(future)*project)
  const h=ground(s.x,s.z)
  eye.fromArray(s.eye);target.fromArray(s.target);eye.y+=h;target.y+=h
  // Keep the focus in the top two thirds of a portrait frame, clear of the card.
  const portrait=clamp((1.3-cam.aspect)*1.3)
  eye.sub(target).multiplyScalar(1+age*.29+portrait*.48).add(target)
  eye.y+=age*(s.id==='grad'?210:s.id==='konjuh'?38:7)
  if(s.id==='dzamija'){
   const built=ease((value-1995)/7)
   const r=81+12*built+portrait*15
   const yaw=1.2194
   eye.set(s.x-Math.sin(yaw)*r,h+41+7*built,s.z-Math.cos(yaw)*r)
   target.y=h+7+16*built
   target.x-=5*Math.sin(yaw);target.z-=5*Math.cos(yaw)
  }
  if(s.id==='kugla'){
   const k=ease((1983-value)/5)
   eye.sub(target).multiplyScalar(1+.62*k).add(target)
   target.y-=17.2*k
  }
  // One reversible turn up to today. Proposed projects have their
  // own coordinates beyond this point, with separate coverage checks.
  const turn=clamp(ui.position(value)/75)
  if(turn<1){
   const [ox,,oz]=s.target,angle=turn*2*Math.PI,dx=eye.x-ox,dz=eye.z-oz
   const c=Math.cos(angle),sn=Math.sin(angle)
   eye.x=ox+c*dx-sn*dz;eye.z=oz+sn*dx+c*dz
   const rise=Math.sin(turn*Math.PI)
   if(s.id!=='grad'&&s.id!=='konjuh'){
    const clearance=s.id==='kapelica'?19:s.id==='dzamija'?15:30
    eye.y+=(clearance+portrait*6)*rise
   }
  }
  if(s.id==='kapelica')eye.y=Math.max(eye.y,h+2.9)
  if(s.id==='mjesovita')eye.y+=5
  if(floor&&eye.y<h+80)eye.y=Math.max(eye.y,ground(eye.x,eye.z)+floor(eye.x,eye.z))
  if(plan&&plan.focus&&plan.eye){
   const k=ease(future*1.8)*project
   eye.lerp(end.fromArray(plan.eye),k);target.lerp(end.fromArray(plan.focus),k)
  }
  target.y-=eye.distanceTo(target)*(.065+portrait*.055)
  const canVisit=s.id==='dzamija'&&value>=2002
  if(!canVisit)detail=false
  travel=clamp(travel+(detail?1:-1)*Math.min(.065,dt)/1.35)
  if(s.id==='dzamija'&&travel>0){
   const k=ease(travel),base=ground(85.176,-318.026)
   eye.lerp(end.set(90.8,base+2.16,-315.64),k)
   eye.y+=Math.sin(k*Math.PI)*8
   target.lerp(end.set(85.176,base+1.10,-318.026),k)
  }
  look.lookAt(eye,target,up);q.setFromRotationMatrix(look)
  cam.quaternion.copy(arrival?stageRot:startRot).slerp(q,progress)
  // Leave the street vertically before crossing a roofline.
  const from=arrival?stageEye:startEye
  cam.position.lerpVectors(from,eye,ease(progress))
  if(clearanceArc===null&&floor&&!arrival&&progress<1){
   // Plan the ascent once, using only cells below the flight path.
   clearanceArc=0
   const steps=Math.min(320,Math.ceil(from.distanceTo(eye)/1.5))
   for(let i=1;i<steps;i++){
    const t=i/steps
    end.lerpVectors(from,eye,ease(t))
    const peak=ground(end.x,end.z)+floor(end.x,end.z)
    const above=peak-from.y-(eye.y-from.y)*t
    if(above>0)clearanceArc=Math.max(clearanceArc,Math.min(85,above/Math.sin(Math.PI*t)))
   }
  }
  const arc=Math.max(clearanceArc??0,Math.min(66,eye.distanceTo(from)*.45))
  cam.position.y=from.y+(eye.y-from.y)*progress+Math.sin(progress*Math.PI)*arc
  const blur=s.id==='dzamija'?1-ease((value-2006)/20):1
  scene.userData.storyBlur=blur
  const movingToPlan=plan?.focus&&future>0&&project>0
  plot.bounds=movingToPlan?null:construction?.bounds
  plot.x=target.x;plot.z=target.z
  plot.radius=s.id==='grad'?480:s.id==='konjuh'?160:35
  scene.userData.storyPlot=blur>0?plot:null
  scene.userData.storyFocus=blur>0?Math.max(2,cam.position.distanceTo(target)):0
  cam.near=Math.max(.12,(cam.position.y-h-30)*.015)
  cam.far=Math.max(saved[2],3300)
  cam.fov=saved[0]+((s.id==='grad'?72:54)-saved[0])*progress
  cam.updateProjectionMatrix();cam.updateMatrixWorld();sky.position.copy(cam.position)
  describe()
 }
 const tags=new Map()
 let mouse,floor,focused=null,aimed=null
 function focusPin(site,attached){
  const tag=attached?tags.get(site):null
  if(tag!==focused){
   focused?.classList.remove('aimed')
   tag?.classList.add('aimed')
   focused=tag
  }
  aimed=site
 }
 function bindPins(pins,look,clearance){
  if(mouse)return
  mouse=look;floor=clearance
  const ids={'Gradska uprava':'gradska','Islamski centar':'dzamija','Crkva sv. Ivana':'crkva',
   'Kapelica sv. Ante':'kapelica','Živinička kugla':'kugla','Konjuh':'konjuh'}
  for(const pin of pins){
   const site=findStory(ids[pin[0]])
   if(!site)continue
   const label=pin[5],tag=document.createElement('span'),action=document.createElement('button')
   tag.className='pin storyPin';tag.hidden=label.hidden;tag.style.cssText=label.style.cssText;tag.pinX=label.pinX;tag.pinY=label.pinY
   action.type='button';action.className='pinTime'
   action.title=site.title+' · Pogledaj kroz vrijeme'
   action.setAttribute('aria-label',action.title)
   action.innerHTML=clockIcon
   action.onclick=()=>open(site)
   label.replaceWith(tag);label.className='';label.hidden=false;label.style.cssText=''
   tag.append(label,action)
   pin[5]=tag;tags.set(site,tag)
  }
  // A locked pointer only dispatches to the canvas. Show the cursor on
  // the focused clock instead of releasing mouse look during navigation.
  renderer.domElement.addEventListener('click',event=>{
   if(!aimed||!mouse.held||event.button!==0||event.ctrlKey||current||!allowed())return
   if(focused?.hidden)return
   event.preventDefault();event.stopImmediatePropagation()
   open(aimed)
  },true)
 }
 function scan(now,x,z,alt,air){
  if(current||now<next)return
  next=now+48
  let best=null,cost=Infinity,cx=0,cy=0,attached=false
  const w=innerWidth,h=innerHeight
  if(allowed())for(const s of historySites){
   const d=(x-s.x)**2+(z-s.z)**2
   const tag=air&&tags.get(s)
   let px,py
   if(tag){
    // Reuse the already projected, occlusion-tested landmark.
    if(tag.hidden)continue
    px=tag.pinX??parseFloat(tag.style.left);py=(tag.pinY??parseFloat(tag.style.top))-40
    if(!Number.isFinite(px+py))continue
   }else{
    if(s.id==='grad'?(!air||alt<165):d>(s.id==='konjuh'?265:air?230:100)**2)continue
    if(s.id==='konjuh'&&alt<28)continue
    const [a,height,b]=s.target,y=ground(s.x,s.z)+height
    marker.set(a,y,b).project(cam)
    if(Math.abs(marker.z)>1||Math.abs(marker.x)>.90||Math.abs(marker.y)>.76)continue
    if(clearView&&!clearView(a,y,b))continue
    px=(marker.x+1)*w*.5;py=(1-marker.y)*h*.5
   }
   const score=Math.hypot(px-w*.5,py-h*.5)
   if(score<cost){cost=score;best=s;cx=px;cy=py;attached=!!tag}
  }
  const aimedAt=mouse?.held&&cost<=Math.min(105,Math.max(60,h*.105))
  forecast(best,now)
  point=best;focusPin(aimedAt?best:null,attached)
  const margin=Math.min(134,w/2)
  ui.dot(attached?null:best,Math.max(margin,Math.min(w-margin,cx)),cy,aimedAt)
 }
 return {open,close,bindPins,scan,frame,prepare,courtyard,seek:ui.seek,
  // The eye can be a kilometre above the walker. Fog uses the eye's height.
  // The interpretation is opaque across the viewport only when settled.
  // Keep pumping tile uploads, but avoid drawing an invisible city beneath it.
  get coversCity(){return current?.id==='grad'&&value<=1930&&cam.position.y>560&&cam.aspect<=3.8&&arrival?.travel===1},
  get altitude(){return Math.max(0,cam.position.y-ground(cam.position.x,cam.position.z))},
  connect(hooks){
   ;({enter,leave,allowed}=hooks)
   clearView=hooks.clearView||clearView
   dayCycle=hooks.dayCycle||dayCycle
   if(clock!==null)dayCycle?.(clock)
  },get minute(){return clock},get surroundings(){return near?.root},get construction(){return construction?.root},get proposal(){return plan?.root},get active(){return !!current},
  get animating(){return !!current&&(!!preparing||travel!==(detail?1:0)||construction?.moving||year!==value||(planHold?.covered&&planHold.fade<1)||(arrival?(arrival.immediate&&arrival.lift<1||arrival.covered&&arrival.travel<1):approachTime<1))},select(){if(point){open(point);return !!current}return false},draw(){
  if(!current)return
  if(current.id==='grad'&&value<1988&&cam.position.y>250){
   basin??=basinView(T,D)
   basin.draw(renderer,cam,value,ease((cam.position.y-250)/300),clock)
  }
  ui.draw()
 }}
}
