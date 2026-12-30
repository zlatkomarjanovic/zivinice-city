import assert from 'node:assert/strict'
import * as T from 'three'
import {visibilityBuffer} from './visibility-buffer.js'

const list={opaque:[],transparent:[],finish(){}}
const renderer={
 renderLists:{get:()=>list},getRenderTarget(){},setRenderTarget(){},render(){},
 async readRenderTargetPixelsAsync(target,x,y,w,h,data){
  // A wall at 20 metres covers the entire view.
  data.fill(Math.ceil(20*Math.log2(21)))
 }
}
const buffer=visibilityBuffer(renderer,{width:800,height:600})
const cam=new T.PerspectiveCamera(65,4/3,.1,1000)
cam.updateMatrixWorld()
const city=new T.Scene()
buffer.begin(city,cam)
const hidden=city.userData.parkedHidden
const behind=new T.Vector3(0,0,-75)
assert.equal(hidden(behind,cam),false)
buffer.capture(cam)
await Promise.resolve()
assert.equal(hidden(behind,cam),true)
assert.equal(hidden(new T.Vector3(0,0,-15),cam),false)
assert.equal(hidden(new T.Vector3(80,0,-75),cam),false)
cam.position.x=4
assert.equal(hidden(behind,cam),false)
console.log('PASS parking visibility, foreground, frame edge, camera cut')
cam.position.x=0
for(let i=0;i<8;i++)buffer.begin(city,cam)
assert.equal(hidden(behind,cam),false)

let allocated=0,copies=0,deleted=0,bound=null,ready=false
const gl={
 TIMEOUT_EXPIRED:1,WAIT_FAILED:2,
 createBuffer:()=>({}),bindBuffer:(type,b)=>bound=b,
 bufferData:()=>allocated++,readPixels(){assert.ok(bound)},
 fenceSync:()=>({}),deleteSync:()=>deleted++,
 clientWaitSync(sync,flags,timeout){
  assert.equal(flags,0);assert.equal(timeout,0)
  return ready?3:1
 },
 getBufferSubData(type,offset,data){assert.ok(bound);copies++;data.fill(88)}
}
const stream=visibilityBuffer({...renderer,getContext:()=>gl,renderLists:null},{width:800,height:600})
stream.begin(city,cam);stream.capture(cam)
assert.equal(bound,null)
stream.begin(city,cam)
assert.equal(copies,0);assert.equal(deleted,0)
ready=true
stream.begin(city,cam)
assert.equal(copies,1);assert.equal(deleted,1)
assert.equal(city.userData.parkedHidden(behind,cam),true)
for(let i=0;i<5;i++)stream.capture(cam)
cam.position.x=12
stream.begin(city,cam)
assert.equal(copies,1);assert.equal(deleted,2)
assert.equal(allocated,1);assert.equal(bound,null)
console.log('PASS non-blocking depth, buffer reuse, stale flight and GL state')
