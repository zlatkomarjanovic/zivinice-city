import assert from 'node:assert/strict'
import {createFPV} from './fpv.mjs'
import {mouseLook,gaze,preferences} from './look.js'
const canvas=new EventTarget(),doc=new EventTarget(),win=new EventTarget()
let active=true,captured=false,requests=0
const moves=[],hint={},pauses=[]
canvas.focus=()=>{}
canvas.classList={toggle(name,value){assert.equal(name,'captured');captured=value}}
const fire=(target,name,data={})=>target.dispatchEvent(Object.assign(new Event(name),data))
const delta=()=>fire(doc,'mousemove',{movementX:28,movementY:-16,clientX:640,clientY:360})
const lock=el=>{doc.pointerLockElement=el;fire(doc,'pointerlockchange')}
canvas.requestPointerLock=()=>{requests++;lock(canvas)}
doc.exitPointerLock=()=>lock(null)
const look=mouseLook(canvas,()=>active,(x,y)=>moves.push([x,y]),hint,doc,win,()=>{},e=>pauses.push(e))
delta()
fire(canvas,'click',{button:0,pointerType:'touch'})
assert.equal(requests,0)
fire(canvas,'click',{button:0,pointerType:'mouse'})
assert(captured)
look.resume(false)
assert.equal(requests,1)
for(let i=0;i<200;i++)delta()
assert.equal(moves.length,200)
assert.deepEqual(moves[199],[28,-16])
active=false;delta()
assert.equal(moves.length,200)
active=true;lock(null);delta()
assert.equal(pauses.length,1)
assert(!captured)
assert.equal(moves.length,200)
look.resume();look.release()
assert(!captured)
assert.equal(pauses.length,1)
look.resume();fire(win,'blur')
assert.equal(pauses.length,2)
assert.equal(doc.pointerLockElement,null)
canvas.requestPointerLock=()=>Promise.reject(new DOMException('Unavailable','WrongDocumentError'))
look.resume(false)
await Promise.resolve()
assert.equal(pauses.length,2)
look.resume()
await Promise.resolve()
fire(doc,'pointerlockerror')
// Refused: the view still follows the mouse, without the menu, and turns on at an edge.
assert.equal(pauses.length,2)
assert(captured&&look.held)
{const n=moves.length;delta();assert.equal(moves.length,n+1);win.innerWidth=1280;win.innerHeight=720
 fire(doc,'mousemove',{movementX:0,movementY:0,clientX:1279,clientY:300});look.tick(.1);assert.deepEqual(moves.at(-1),[90,0])}
look.release();assert(!captured&&!look.held)
canvas.requestPointerLock=()=>{}
look.resume();look.release();lock(canvas)
assert.equal(doc.pointerLockElement,null)
assert.equal(pauses.length,2)
console.log('PASS continuous relative input, cursor visibility, menu, browser Escape, blur, late lock, denied capture and touch')

const modes=preferences()
assert.deepEqual(preferences({walk:{speed:Infinity,smooth:-1,motion:127}}).walk,{speed:100,smooth:0,motion:100})
function sweep(hz,air){
 const settings=air?modes.fpv:modes.walk,pose={yaw:3.1,pitch:0,air}
 const aim=gaze()
 for(let j=0;j<hz;j++){
  for(let i=0;i<8;i++)aim.push(600/(8*hz),-150/(8*hz))
  aim.step(1/hz,pose,settings)
 }
 const expected=3.1+600*.00175*settings.speed/100-2*Math.PI
 const lag=expected-pose.yaw
 assert(lag>=-1e-8&&lag<.024)
 for(let j=0;j<hz;j++)aim.step(1/hz,pose,settings)
 assert(Math.abs(pose.yaw-expected)<1e-9)
 assert(Math.abs(pose.pitch-150*.00175*settings.speed/100)<1e-9)
 assert.equal(aim.step(1/hz,pose,settings),false)
}
for(const hz of [20,30,60,90,144,240])for(const air of [false,true])sweep(hz,air)
const aim=gaze(),pose={yaw:0,pitch:0,air:false}
aim.push(400,-5000)
assert.equal(aim.step(0,pose,modes.walk),false)
aim.step(1/60,pose,{...modes.walk,smooth:0})
assert(Math.abs(pose.yaw-.7)<1e-8&&pose.pitch===1.45)
aim.push(0,1)
aim.step(1/144,pose,modes.walk)
assert(pose.pitch<1.45)
aim.push(220,-120);aim.clear()
assert.equal(aim.step(.04,pose,modes.walk),false)
function bankAt(hz,forward){
 const drone=createFPV(),s={yaw:0,pitch:0,x:0,z:0,alt:10},ground=()=>0
 for(let i=0;i<hz;i++)drone.step(1/hz,s,{forward},ground)
 for(let i=0;i<hz;i++){
  s.yaw+=1/hz
  drone.step(1/hz,s,{forward},ground)
 }
 const peak=s.bank
 for(let i=0;i<4*hz;i++)drone.step(1/hz,s,{},ground)
 assert.equal(s.bank,0)
 return peak
}
assert.equal(bankAt(60,0),0)
assert(bankAt(60,1)>.07&&Math.abs(bankAt(30,1)-bankAt(144,1))<.02)
console.log('PASS relative turns and pitch limits at 20 to 240 Hz, mouse banking in flight, level hover')



const browser=new EventTarget(),steps=[]
browser.setPointerCapture=id=>assert.equal(id,1)
browser.requestPointerLock=()=>assert.fail('Browser drag may not request lock')
const drag=mouseLook(browser,()=>active,(x,y)=>steps.push([x,y]),{},doc,win,()=>{},()=>{},false)
const event=(type,x,y,buttons=1)=>fire(browser,type,{pointerId:1,pointerType:'mouse',button:0,buttons,clientX:x,clientY:y})
drag.resume()
event('pointermove',30,22,0);event('click',30,22,0)
event('pointerdown',30,22);event('pointermove',10,34);event('pointerup',10,34,0)
event('pointermove',100,100,0)
assert.deepEqual(steps,[[20,-9]])
console.log('PASS browser drag without hover, capture requests or movement after release')
