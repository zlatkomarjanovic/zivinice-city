// Node-only integration. Real Three cameras, timeline, timeline controls and
// proposed geometry, with a minimal DOM and a recorder instead of a GPU.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as three from 'three'
import {followRig} from './player.js'
import {seenThrough,LAYER} from './far-air.js'
import {hazeOf} from './weather.js'
import {riverMask} from './history-basin.js'
import {minaret} from './mosque-body.js'
import {angle} from './mosque-shell.js'
import {gradePrint} from './history-grade.js'
import {historySites} from './history-sites.js'
import {historyView,storyArrival,findStory,period} from './history-view.js'

class Element extends EventTarget{
 constructor(owner){
  super();this.owner=owner;this.hidden=true;this.textContent='';this.style={setProperty:(k,v)=>{this.style[k]=v}}
  const values=new Set()
  this.classList={add:key=>values.add(key),contains:key=>values.has(key),remove:key=>values.delete(key),toggle:(key,on)=>on?values.add(key):values.delete(key)}
 }
 append(...items){this.children=items}
 replaceWith(tag){this.replacement=tag}
 setAttribute(key,v){this[key]=v}
 removeAttribute(key){delete this[key]}
 getBoundingClientRect(){return {left:180,bottom:694,width:540,height:186}}
 focus(){this.owner.activeElement=this}
 blur(){this.owner.activeElement=null}
 attachShadow(){
  const root=this.shadowRoot=new Element(),nodes=new Map()
  root.querySelector=k=>{if(!nodes.has(k))nodes.set(k,new Element(root));return nodes.get(k)}
  return root
 }
}
const body=new Element()
body.append=host=>{body.host=host}
globalThis.document={body,baseURI:'https://example.invalid/igra',createElement:()=>new Element()}
globalThis.getComputedStyle=()=>({borderTopLeftRadius:'27px'})
globalThis.innerWidth=960;globalThis.innerHeight=720
const T={...three,TextureLoader:class {load(path){assert.fail('timeline fetched a photograph '+path)}}}
const D=JSON.parse(readFileSync(new URL('../Assets/Street/world.json',import.meta.url)))
const channels=riverMask(D.roads)
for(const [type,,path] of D.roads)if(type==='river')for(const [x,z] of path){
 if(Math.max(Math.abs(x),Math.abs(z))<3000)assert.ok(channels[1024+Math.floor(x/3)+(1024+Math.floor(z/3))*2048]>150)
}
let landscapes=0,freed=0
const cam=new T.PerspectiveCamera(67,4/3,.07,1550),sky=new T.Group(),scene=new T.Scene()
const original=new T.Vector3(80,12,-311)
cam.position.copy(original);cam.lookAt(115,7,-305);cam.updateMatrixWorld()
const rotation=cam.quaternion.clone(),projection=cam.projectionMatrix.clone()
const uniforms={zsNear:{value:Array.from({length:4},()=>new T.Vector4())},zsAngles:{value:new T.Vector4()},zsPeriod:{value:new T.Vector4(0,0,0,0)},zsDatum:{value:0},zsYaw:{value:new T.Vector3()},zsMore:{value:[new T.Vector4(),new T.Vector4(),new T.Vector4()]}}
let delayFocus=null
const holds=[],panoramas=[]
const town={surface:{uniforms},ready(x,z,radius,options){
 assert.equal(options.hold,true);assert.equal(options.signal.aborted,false)
 if(options.local===false){
  assert.equal(radius,0)
  return new Promise(resolve=>panoramas.push({x,z,resolve,signal:options.signal}))
 }
 assert.equal(options.local,true)
 holds.push({x,z,radius,signal:options.signal})
 if(radius===36&&delayFocus)return delayFocus
 return Promise.resolve(true)
}}
let ok=true,enters=0,leaves=0,draws=0,copies=0,releases=0
const renderer={
 domElement:Object.assign(new EventTarget(),{width:1920,height:1440,getBoundingClientRect:()=>({left:0,bottom:720,width:960,height:720})}),
 capabilities:{maxTextureSize:4096},getRenderTarget:()=>null,info:{autoReset:true},autoClear:true,
 copyFramebufferToTexture(texture,origin){
  assert.ok(origin.x>=0&&origin.y>=0&&origin.x+texture.image.width<=1920&&origin.y+texture.image.height<=1440)
  copies++
  if(!texture.userData.tested){texture.userData.tested=true;texture.addEventListener('dispose',()=>releases++)}
 },
 render(s){
  assert.equal(this.autoClear,false)
  const m=s.children[0]?.material
  if(m?.uniforms?.water){
   assert.ok(m.uniforms.year.value<1988)
   if(!landscapes)m.uniforms.water.value.addEventListener('dispose',()=>freed++)
   landscapes++
  }else if(m?.uniforms?.frame)assert.equal(m.uniforms.frame.value.isFramebufferTexture,true)
  else draws++
 }
}
const times=[]
let sight=true
const history=historyView({T,renderer,scene,cam,sky,D,ground:()=>6,town,dayCycle:m=>times.push(m),clearView:()=>sight,allowed:()=>ok,enter:()=>enters++,leave:()=>leaves++})
const root=body.host.shadowRoot,node=q=>root.querySelector(q),input=node('input')
assert.doesNotMatch(root.innerHTML,/backdrop-filter:blur/)
assert.doesNotMatch(root.innerHTML,/id="play"|footer:before|(?:box|text|drop)-shadow/)
assert.match(root.innerHTML,/Playfair Display/)
assert.match(root.innerHTML,/Geist/)
assert.match(root.innerHTML,/aria-describedby="caption fact"/)
assert.match(root.innerHTML,/id="fact" aria-live="polite"/)
assert.equal(node('#memory')['aria-keyshortcuts'],'U')
input.valueAsNumber=50 // browser default for a 0..100 slider
const key=key=>input.onkeydown({key,preventDefault(){}})
let now=performance.now()
function settle(){
 for(let i=0;i<18;i++)history.frame(now+=100,.1)
 history.draw()
 assert.equal(renderer.autoClear,true);assert.equal(renderer.info.autoReset,true)
 assert.ok(cam.projectionMatrix.elements.every(Number.isFinite))
 assert.ok(cam.matrixWorld.elements.every(Number.isFinite))
}
function closed(){
 assert.equal(history.active,false)
 assert.equal(body.classList.contains('historyView'),false)
 assert.equal(node('section').hidden,true)
 assert.equal(root.activeElement,null)
 assert.equal(scene.children.length,0)
 assert.deepEqual(uniforms.zsPeriod.value.toArray(),[0,0,0,0])
 assert.ok(uniforms.zsMore.value.every(b=>b.lengthSq()===0))
 assert.ok(cam.position.equals(original)&&sky.position.equals(original))
 assert.ok(cam.quaternion.equals(rotation)&&cam.projectionMatrix.equals(projection))
 assert.equal(enters,leaves)
 assert(uniforms.zsNear.value.every(p=>p.lengthSq()===0))
 assert.ok(holds.every(h=>h.signal.aborted),'local tile holds leaked on exit')
 assert.ok(panoramas.every(p=>p.signal.aborted),'panorama hold leaked on exit')
}
const mosque=findStory('dzamija')
for(const aspect of [16/9,4/3,9/16,375/844]){
 cam.aspect=aspect;cam.updateProjectionMatrix()
 history.open(mosque,true)
 history.prepare()
 const siteRoot=history.construction
 assert.equal(siteRoot.visible,false)
 history.prepare()
 assert.equal(history.construction,siteRoot)
 assert.equal(uniforms.zsPeriod.value.z,0)
 assert.equal(input.valueAsNumber,0)
 assert.equal(node('#today').textContent,'2026')
 assert.equal(node('footer span:last-child').hidden,true)
 const desc=new Set()
 for(let i=0;i<310;i++){
  history.seek(i<225?1995+i*7/225:2002+(i-225)*24/84)
  history.frame(now+=80,.08)
  desc.add(node('p').textContent)
  if(i<224){
   assert.ok(history.construction.visible,'work site disappeared too soon')
   assert.ok(uniforms.zsNear.value[0].z>0,'attached frontage still present')
   assert.ok(uniforms.zsNear.value.slice(1).every(p=>p.lengthSq()===0),'extra cuts outside mosque plot')
  }
  if(i>214)for(const k of [-1,1]){
   const v=new T.Vector3(mosque.x+k*minaret.u*Math.cos(angle),6+minaret.tip,mosque.z-k*minaret.u*Math.sin(angle)).project(cam)
   assert.ok(Math.abs(v.x)<.95&&Math.abs(v.y)<.95&&Math.abs(v.z)<1,'tip cropped at '+aspect)
  }
 }
 assert.ok(desc.size>=7)
 assert.equal(node('output').textContent,'2026')
 key('ArrowRight');settle();assert.equal(node('output').textContent,'2026')
 key('Home');settle();assert.equal(node('output').textContent,'1992')
 node('#today').onclick();settle()
 assert.doesNotMatch(root.innerHTML,/id="yard"|Cijeli kompleks/)
 for(const [year,amount] of [[2006,1],[2016,.5],[2026,0]]){
  history.seek(year);settle()
  assert.equal(scene.userData.storyBlur,amount)
 }
 history.courtyard();settle();settle()
 assert.equal(node('#caption').textContent,'Šadrvan')
 assert.ok(Math.abs(cam.position.x-90.8)<.01)
 key('Home');settle();settle()
 assert.notEqual(node('#caption').textContent,'Šadrvan')
 node('#today').onclick();settle()
 assert.equal(node('output').textContent,'2026')
 assert.equal(history.construction.visible,false)
 assert.ok(uniforms.zsNear.value.every(p=>p.lengthSq()===0))
 history.close()
}
cam.aspect=4/3;cam.updateProjectionMatrix()
assert.equal(findStory('missing'),undefined)
ok=false;history.open(historySites[0]);assert.equal(enters,leaves);assert.equal(history.active,false)
ok=true
for(const s of historySites){
 assert.equal(findStory(s.id),s)
 assert.equal(storyArrival(s).length,4);assert.ok(storyArrival(s).every(Number.isFinite))
 assert.equal(period(s,-1).year,s.from);assert.equal(period(s,3000).year,s.until??2030)
 const [x,z,yaw,pitch]=storyArrival(s)
 const landmark=findStory(s.id==='konjuh'?'kugla':s.id==='grad'?'dzamija':s.id)
 const rig=followRig().update(1/60,{x,z,yaw,pitch,y:0,speed:0},()=>false,()=>0)
 for(const pose of [{x,y:1.78,z,pitch,fov:65},rig]){
  const phone=new T.PerspectiveCamera(pose.fov,9/16,.12,3000)
  phone.position.set(pose.x,pose.y,pose.z);phone.rotation.set(pose.pitch,-yaw,0,'YXZ')
  phone.updateMatrixWorld()
  const marker=new T.Vector3(...landmark.target).project(phone)
  assert.ok(Math.abs(marker.z)<=1&&Math.abs(marker.x)<=.9&&Math.abs(marker.y)<=.76,s.id+' outside portrait view '+marker.toArray())
 }
 const priorHolds=holds.length
 node('section').scrollTop=80
 history.open(s,true)
 assert.equal(node('section').scrollTop,0)
 assert.equal(holds.length,priorHolds+1)
 const origin=holds.at(-1)
 assert.deepEqual([origin.x,origin.z,origin.radius],[x,z,12])
 assert.equal(history.active,true);assert.equal(node('section').hidden,false)
 assert.equal(node('h2').textContent,s.title);assert.equal(root.activeElement,input)
 assert.equal(input.valueAsNumber,0);assert.equal(node('output').textContent,String(s.from))
 history.open(historySites[0]);assert.equal(enters,leaves+1)
 assert.match(node('a').href,/^https:/)
 if(s.id==='grad'||s.id==='konjuh'){
  const p=panoramas.at(-1)
  assert.deepEqual([p.x,p.z],[s.x,s.z])
  history.frame(now+=12000,12)
  assert.ok(cam.position.y<original.y+1,'slow network skipped the street view')
  for(let i=0;i<40;i++)history.frame(now+=100,.1)
  assert.match(node('#caption').textContent,/Učitavanje/)
  assert.deepEqual(cam.position.toArray(),[original.x,original.y+31,original.z])
  p.resolve(true);await Promise.resolve()
  history.frame(now+=5000,5)
  assert.ok(cam.position.y>original.y+31&&cam.position.y<original.y+37,'far tiles caused a camera cut')
  for(let i=0;i<40;i++)history.frame(now+=100,.1)
  assert.equal(scene.userData.storyYear,s.from)
  history.seek(2026);history.frame(now+=80,.08)
  assert.equal(node('#caption').textContent,'Danas')
  assert.equal(cam.position.y,s.eye[1]+6)
  assert.equal(history.altitude,s.eye[1])
  const height=history.altitude
  const light=seenThrough(hazeOf(0)*Math.exp(-height/LAYER),height,-height)
  assert.ok(light>.999,'clear aerial view obscured by street fog')
  if(s.id==='grad')assert.ok(seenThrough(hazeOf(0),height,-height)<.01)
 }
 settle()
 assert.ok(!cam.position.equals(original))
 // Trace the full turn in slider space, including very short builds.
 const samples=[]
 for(let i=0;i<=12;i++){
  input.valueAsNumber=(s.until===2026?100:75)*i/12;input.oninput()
  for(let j=0;j<18;j++)history.frame(now+=100,.1)
  samples.push(Math.atan2(cam.position.z-s.target[2],cam.position.x-s.target[0]))
 }
 let turn=0
 for(let i=1;i<samples.length;i++){
  const d=samples[i]-samples[i-1],arc=Math.atan2(Math.sin(d),Math.cos(d))
  assert.ok(arc>.42&&arc<.63,s.id+' uneven orbit '+arc)
  turn+=arc
 }
 assert.ok(Math.abs(turn-Math.PI*2)<.01,s.id+' failed to complete a turn')
 const prior=draws
 key('Home');settle()
 assert.equal(input.valueAsNumber,0)
 assert.equal(node('output').textContent,String(s.from))
 if(s.id==='grad'){
  assert.equal(history.coversCity,true)
  assert.equal(landscapes,1,'historical terrain missing')
  assert.equal(draws-prior,0,'undated photograph over the 1533 story')
  assert.match(node('#caption').textContent,/ilustracija/)
  input.valueAsNumber=30+(2000-1926)*45/100;input.oninput();settle()
  assert.equal(history.coversCity,false)
  assert.equal(landscapes,1,'historical terrain leaked into 2000')
  assert.equal(draws-prior,0)
  assert.equal(node('output').textContent,'2000')
  assert.match(node('#caption').textContent,/historijski zapis/)
  key('Home');history.frame(now+=16,.016);history.draw()
  assert.equal(draws-prior,0,'modern photograph still visible while rewinding to 1533')
 }else{
  assert.equal(draws-prior,0)
  assert(history.construction.visible,s.id+' construction inactive')
  assert(uniforms.zsPeriod.value.z>0&&uniforms.zsPeriod.value.w>0)
  assert.match(node('#caption').textContent,/Ilustracija|procjena/)
 }
 assert(Number.isFinite(times.at(-1)))
 input.valueAsNumber=s.until===2026?100:75;input.oninput();settle()
 assert.equal(node('output').textContent,'2026')
 assert.equal(uniforms.zsPeriod.value.w,0)
 assert(!history.construction?.visible)
 assert.equal(times.at(-1),null,'saved time lost at present')
 key('End');settle()
 assert.equal(node('output').textContent,String(s.until??2030))
 assert.equal(input.valueAsNumber,100)
 if(s.id==='grad'){
  assert.equal(history.proposal.visible,false,'proposal appeared before its tiles')
  await Promise.resolve()
  settle()
  assert.equal(scene.children.filter(g=>g.visible).length,1)
  assert.equal(holds.length,priorHolds+2)
  const focus=holds.at(-1)
  assert.equal(focus.radius,36);assert.equal(focus.signal.aborted,false)
  assert.equal(focus.z,{grad:408,konjuh:166,gradska:-407}[s.id])
  input.valueAsNumber=s.until===2026?100:75;input.oninput();settle()
  assert.equal(focus.signal.aborted,true)
  assert.equal(origin.signal.aborted,false)
  key('End');settle()
  assert.equal(holds.length,priorHolds+3)
  assert.equal(holds.at(-1).signal.aborted,false)
 }else assert.equal(holds.length,priorHolds+1)
 key('ArrowLeft');assert.equal(node('output').textContent,String((s.until??2030)-1))
 node('#exit').onclick();history.close();closed()
}
assert.equal(freed,1,'retained historical terrain')
assert.equal(releases,0)
// A fast scrub cannot jump to a project sitting on unloaded terrain.
let showPark
delayFocus=new Promise(resolve=>showPark=resolve)
history.open(findStory('grad'),true)
history.seek(2026)
panoramas.at(-1).resolve(true);await Promise.resolve()
settle();settle()
const overview=cam.position.clone()
key('End');settle()
assert.ok(cam.position.distanceTo(overview)<.01)
assert.match(node('#caption').textContent,/Učitavanje lokacije/)
showPark(true);await Promise.resolve()
history.frame(now+=6000,6)
assert.ok(cam.position.distanceTo(overview)<45)
settle()
assert.ok(cam.position.distanceTo(overview)>100)
history.close();closed()
delayFocus=null
history.open(findStory('grad'),true)
const cancelled=panoramas.at(-1)
history.close();closed()
history.open(findStory('konjuh'),true)
cancelled.resolve(true);await Promise.resolve()
settle()
assert.match(node('#caption').textContent,/Učitavanje/)
panoramas.at(-1).resolve(false);await Promise.resolve()
settle()
assert.match(node('#caption').textContent,/nije dostupna/)
assert.ok(cam.position.y<=original.y+31)
history.close();closed()
assert.equal(copies,0,'unexpected GPU copy')
// A projected marker can be selected from the keyboard, followed by Escape.
sight=false
history.scan(now+=200,100,-303,1.7,false)
assert.equal(node('#memory').hidden,true,'occluded pin visible')
sight=true
history.scan(now+=200,100,-303,1.7,false)
assert.equal(node('#memory').hidden,false)
assert.equal(history.select(),true)
assert.deepEqual([holds.at(-1).x,holds.at(-1).z],[original.x,original.z])
const escape=new Event('keydown',{cancelable:true});escape.key='Escape';root.dispatchEvent(escape)
assert.ok(escape.defaultPrevented);closed()
assert.equal(history.select(),false)
ok=false;history.scan(now+=100,100,-303,1.7,false)
assert.equal(node('#memory').hidden,true)
ok=true
history.open(findStory('crkva'))
history.close();closed()
assert(times.filter(Number.isFinite).length>50)
history.draw();closed()
const label=new Element(),mouse={held:true}
const pin=['Gradska uprava',15,-324,18,1,label]
let floorSamples=0
history.bindPins([pin],mouse,()=>{floorSamples++;return 2.5})
const tag=pin[5],click=()=>{
 const event=new Event('click',{cancelable:true})
 event.button=0
 renderer.domElement.dispatchEvent(event)
 return event.defaultPrevented
}
assert.equal(label.replacement,tag)
assert.equal(tag.children[0],label)
assert.match(tag.children[1]['aria-label'],/Gradska uprava/)
tag.hidden=false;tag.style.left='480px';tag.style.top='400px'
history.scan(now+=100,0,-324,25,true)
assert.equal(node('#memory').hidden,true,'detached clock beside a named landmark')
assert.ok(tag.classList.contains('aimed'))
assert.ok(click());assert.equal(node('h2').textContent,'Gradska uprava')
history.frame(now+=5000,5)
assert.ok(cam.position.distanceTo(original)<4,'first flight frame skipped after a long stall')
assert.ok(floorSamples>10)
settle()
assert.ok(cam.position.distanceTo(original)>10)
history.close();closed()
tag.style.left='135px'
history.scan(now+=100,0,-324,25,true)
assert.equal(click(),false)
mouse.held=false
tag.children[1].onclick()
assert.equal(node('h2').textContent,'Gradska uprava')
history.close();closed()
tag.hidden=true
mouse.held=true
cam.lookAt(6,13,-330);cam.updateMatrixWorld()
history.scan(now+=100,15,-324,1.78,false)
assert.equal(node('#memory strong').textContent,'Gradska uprava')
assert.equal(click(),true)
history.close()
cam.quaternion.copy(rotation);cam.updateMatrixWorld()
closed()
// Real click path. No navigation and no geometry on the click stack.
const dock=readFileSync(new URL('./arrival-screen.html',import.meta.url),'utf8')
assert.match(dock,/<button [^>]*id="localHistory"/)
const game=readFileSync(new URL('./app.js',import.meta.url),'utf8')
assert.match(game,/if\(!timeline\.select\(\)\)timeline\.open\(findStory\('konjuh'\)\)/)
const grade=gradePrint(readFileSync(new URL('./print.glsl',import.meta.url),'utf8'))
assert.equal(grade.match(/void main\(/g).length,1)
assert.match(grade,/storyYear<2026/)
const pause=()=>new Promise(resolve=>setTimeout(resolve,2))
let release,armed=false
scene.userData.prepareStory=(city,camera,roots)=>{
 assert.equal(city,scene);assert.equal(camera,cam)
 assert.ok(roots.every(root=>!root.visible))
 armed=true
 return new Promise(resolve=>{release=resolve})
}
history.open(mosque)
assert.equal(history.construction,undefined)
history.close();await pause();closed()
assert.equal(armed,false)
history.open(findStory('bulevar'))
history.frame(now+=16,.016)
assert.equal(history.construction,undefined)
assert.equal(node('output').textContent,'1970')
for(let j=0;j<500&&!armed;j++)await pause()
assert.ok(armed,'async shader preparation did not start')
assert.equal(history.construction.visible,false)
history.close();closed()
history.open(mosque,true);history.frame(now+=16,.016)
assert.equal(scene.userData.storyYear,1992)
const clip=uniforms.zsPeriod.value.clone()
release();await pause()
assert.ok(clip.equals(uniforms.zsPeriod.value)&&clip.z>0,'late release cleared a new story')
history.close();closed()
assert.equal(scene.userData.storyYear,2026)
scene.userData.prepareStory=async()=>{}
history.open(mosque)
history.seek(1998)
for(let j=0;j<500&&!history.construction?.visible;j++){
 await pause();history.frame(now+=16,.016)
}
assert.equal(scene.userData.storyYear,1998)
assert.equal(history.construction.visible,true)
assert.equal(scene.userData.storyPlot.bounds.length,5)
const mosqueModel=history.construction
history.close();closed()
assert.equal(scene.userData.storyPlot,null)
assert.equal(mosqueModel.parent,null)
let links=0
scene.userData.prepareStory=async()=>{links++}
history.open(mosque);history.seek(2000);history.frame(now+=16,.016)
assert.equal(history.construction,mosqueModel)
assert.equal(links,0)
assert.ok(uniforms.zsPeriod.value.z>0)
history.close();closed()

// A stable named pin can be prepared without attaching anything to the
// city, changing the cutouts or advancing the solar clock.
const jobs=new Map()
let id=0
globalThis.requestIdleCallback=fn=>{jobs.set(++id,fn);return id}
globalThis.cancelIdleCallback=key=>jobs.delete(key)
tag.hidden=false;tag.style.left='480px';tag.style.top='400px'
history.scan(now+=100,0,-324,25,true)
history.scan(now+=400,0,-324,25,true)
assert.equal(jobs.size,1)
for(const [key,run] of jobs){
 jobs.delete(key);run()
 closed()
}
await pause()
assert.equal(links,1)
history.open(findStory('gradska'))
history.frame(now+=16,.016)
assert.equal(history.construction.visible,true)
assert.equal(scene.userData.storyPlot.bounds.length,2)
history.seek(2026);history.frame(now+=16,.016)
assert.equal(scene.userData.storyPlot.bounds.length,2)
assert.equal(links,1)
history.close();closed()
delete globalThis.requestIdleCallback
delete globalThis.cancelIdleCallback

// A distant site should start the ascent while its tiles are in flight.
const originalReady=town.ready
let resume
town.ready=(x,z,radius,options)=>radius===55?
 new Promise(resolve=>{resume=resolve}):originalReady(x,z,radius,options)
history.open(findStory('crkva'))
const takeoff=cam.position.clone()
for(let j=0;j<45;j++)history.frame(now+=16,.016)
assert.ok(cam.position.y>takeoff.y)
assert.ok(cam.position.distanceTo(takeoff)<100)
resume(true);await pause()
for(let j=0;j<60;j++)history.frame(now+=65,.065)
assert.ok(cam.position.distanceTo(takeoff)>100)
history.close();closed()
town.ready=originalReady
console.log(historySites.length+' sites, keyboard and pointer controls, timeline projections, solid stages and day cycles, future plans and exact camera restoration OK')
