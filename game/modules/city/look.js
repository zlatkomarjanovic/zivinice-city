// Browser drag and the dedicated game's relative input are exclusive.
export function mouseLook(canvas,allowed,rotate,hint,doc=document,win=window,clear=()=>{},pause=()=>{},capture=true){
 if(!capture){
  let anchor=null
  const reset=()=>{anchor=null;clear();hint.textContent='Drag to look · Esc menu'}
  canvas.addEventListener('pointerdown',e=>{
   if(e.pointerType!=='mouse'||e.button!==0||!allowed())return
   canvas.setPointerCapture(e.pointerId)
   anchor={id:e.pointerId,x:e.clientX,y:e.clientY}
  })
  canvas.addEventListener('pointermove',e=>{
   if(!anchor||anchor.id!==e.pointerId)return
   if(!allowed()||!(e.buttons&1)){anchor=null;return}
   rotate(anchor.x-e.clientX,(anchor.y-e.clientY)*.75)
   anchor.x=e.clientX;anchor.y=e.clientY
  })
  for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{
   if(anchor?.id===e.pointerId)anchor=null
  })
  win.addEventListener('blur',reset)
  reset()
  return {release:reset,reset,resume(){}}
 }
 let locked=false,pending=false,wanted=false,request=0,denied=false,manual=false
 // A browser that does not hand out the mouse (some embedded ones) still turns the view:
 // the cursor is hidden and its way over the picture counts, and at an edge the view
 // keeps turning. tick() is called once a frame for that.
 let loose=false,edgeX=0,edgeY=0
 // After Escape a browser keeps the mouse for about a second. Until it gives it out again the
 // free cursor steers, and the wish is repeated. Only a browser that never did stays with that.
 let had=false,tries=0
 function label(){
  canvas.classList.toggle('captured',(locked||loose)&&wanted)
  hint.textContent=(locked||loose)&&wanted?'Tab meni':pending?'Miš…':'Klikni za pogled mišem · Tab meni'
 }
 function release(){
  wanted=false;pending=false;loose=false;edgeX=edgeY=0;request++;clear()
  if(doc.pointerLockElement===canvas)doc.exitPointerLock()
  label()
 }
 function fail(id,error){
  if(id!==request||locked||!pending)return
  pending=false;clear()
  if(had&&tries<8){
   tries++;wanted=loose=true;label()
   const later=setTimeout(()=>{if(id===request&&wanted&&!locked&&allowed()){pending=true;ask(++request)}},300);later.unref?.();return
  }
  denied=true
  wanted=loose=manual||loose
  label()
 }
 function resume(explicit=true){
  if(!allowed()||locked||pending||loose)return
  if(denied){if(explicit||manual){wanted=loose=true;label()}return}
  manual=explicit;wanted=true;pending=true;denied=false;clear();label()
  tries=0;ask(++request)
 }
 function ask(id){
  if(!canvas.requestPointerLock)return fail(id,{name:'NotSupportedError'})
  try{
   canvas.focus({preventScroll:true})
   canvas.requestPointerLock()?.catch(error=>fail(id,error))
  }catch(error){fail(id,error)}
 }
 doc.addEventListener('pointerlockerror',()=>fail(request))
 doc.addEventListener('pointerlockchange',()=>{
  const was=locked
  locked=doc.pointerLockElement===canvas;pending=false;clear()
  if(locked){had=true;loose=false;edgeX=edgeY=0}
  if(locked&&(!wanted||!allowed()))return release()
  const escaped=was&&!locked&&wanted
  if(!locked)wanted=false
  label()
  if(escaped)pause()
 })
 doc.addEventListener('mousemove',e=>{
  if(!wanted||!allowed())return
  if(locked&&doc.pointerLockElement===canvas)rotate(e.movementX,e.movementY)
  else if(loose){
   rotate(e.movementX,e.movementY)
   const w=win.innerWidth||1,h=win.innerHeight||1
   edgeX=e.clientX<w*.02?-1:e.clientX>w*.98?1:0;edgeY=e.clientY<h*.02?-1:e.clientY>h*.98?1:0
  }
 })
 canvas.addEventListener('click',e=>{
  if(e.button===0&&e.pointerType!=='touch'&&e.pointerType!=='pen'&&!e.ctrlKey)resume()
 })
 win.addEventListener('blur',()=>{
  if(wanted){release();pause()}
  else clear()
 })
 label()
 return {release,resume,reset(){clear();label()},tick(dt){if(loose&&wanted&&allowed()&&(edgeX||edgeY))rotate(edgeX*900*dt,edgeY*420*dt)},get held(){return wanted&&(locked||loose)}}
}
// Accumulate one physical displacement per frame. Only the outstanding
// angle is filtered, so turning through north never takes the long way.
export function gaze(){
 let dx=0,dy=0
 function clear(){dx=dy=0}
 function push(x,y){
  if(!Number.isFinite(x)||!Number.isFinite(y))return
  dx+=x;dy+=y
 }
 function step(dt,pose,settings){
  if(!(dt>0)||(!dx&&!dy))return false
  const gain=.00175*settings.speed/100
  const limit=pose.air?1.5:1.45
  // Discard input past the poles immediately. Reversing must work on
  // the next pixel, even after a large vertical sweep.
  dy=Math.min((pose.pitch+limit)/gain,Math.max((pose.pitch-limit)/gain,dy))
  const tau=settings.smooth*.001
  const portion=tau>0?-Math.expm1(-dt/tau):1
  let x=dx*portion,y=dy*portion
  if(Math.abs(dx-x)<.02)x=dx
  if(Math.abs(dy-y)<.02)y=dy
  dx-=x;dy-=y
  pose.yaw+=x*gain
  pose.yaw=Math.atan2(Math.sin(pose.yaw),Math.cos(pose.yaw))
  pose.pitch=Math.max(-limit,Math.min(limit,pose.pitch-y*gain))
  return true
 }
 return {push,step,clear}
}

const defaults={walk:{speed:100,smooth:13,motion:35},fpv:{speed:86,smooth:24,motion:55}}
export function preferences(saved){
 const result={}
 for(const key of ['walk','fpv']){
  const values={...defaults[key]}
  for(const [prop,min,max] of [['speed',25,200],['smooth',0,60],['motion',0,100]]){
   const v=saved?.[key]?.[prop]
   if(Number.isFinite(v))values[prop]=Math.min(max,Math.max(min,Math.round(v)))
  }
  result[key]=values
 }
 return result
}

export function cameraControls(doc,onChange){
 const id=name=>doc.getElementById(name)
 const key='zv-camera-v1'
 let settings=preferences()
 try{settings=preferences(JSON.parse(localStorage.getItem(key)))}catch{}
 const fields=[['speed','%'],['smooth',' ms'],['motion','%']]
 function paint(){
  for(const mode of ['walk','fpv'])for(const [field,unit] of fields){
   const name=mode+'-'+field
   id(name).value=settings[mode][field]
   id(name+'-value').textContent=settings[mode][field]+unit
  }
 }
 function save(){
  paint();onChange()
  try{localStorage.setItem(key,JSON.stringify(settings))}catch{}
 }
 for(const mode of ['walk','fpv'])for(const [field] of fields){
  const input=id(mode+'-'+field)
  input.oninput=()=>{settings[mode][field]=input.valueAsNumber;save()}
 }
 id('cameraReset').onclick=()=>{settings=preferences();save()}
 paint()
 return air=>air?settings.fpv:settings.walk
}
