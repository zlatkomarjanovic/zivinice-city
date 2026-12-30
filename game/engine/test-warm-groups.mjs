import assert from 'node:assert/strict'
import * as T from 'three'
import {warmUp} from './warm-up.js'

const properties=new WeakMap(),scene=new T.Scene(),camera=new T.PerspectiveCamera()
const target=new T.WebGLRenderTarget(1,1),counts=[],read=new Set()
let bound=null
const renderer={
 properties:{get(m){if(!properties.has(m))properties.set(m,{});return properties.get(m)}},
 getRenderTarget:()=>bound,getActiveCubeFace:()=>0,getActiveMipmapLevel:()=>0,setRenderTarget:t=>bound=t,
 compile(proxy,cam,world){
  assert.equal(cam,camera);assert.equal(world,scene);assert.equal(bound,target)
  let n=0
  proxy.traverse(o=>{
   n++
   this.properties.get(o.material).currentProgram={
    isReady:()=>true,getUniforms(){read.add(o.material)},getAttributes(){}
   }
  })
  counts.push(n)
 }
}
const geometry=new T.BoxGeometry(),objects=Array.from({length:11},()=>new T.Mesh(geometry,new T.MeshBasicMaterial()))
objects.push(objects[0].clone())
const warm=warmUp(renderer,{scene})
const stats=await warm.view(camera,{target,objects,slice:7})
assert.equal(stats.programs,11)
assert.deepEqual(counts,[4,4,3])
assert.equal(read.size,11)
assert.equal(bound,null)
assert.ok(!Object.hasOwn(scene,'traverseVisible'))
counts.length=0
let fenced=0,polls=0
renderer.getContext=()=>({
 SYNC_GPU_COMMANDS_COMPLETE:1,TIMEOUT_EXPIRED:2,
 fenceSync:()=>({}),flush:()=>fenced++,
 clientWaitSync:()=>++polls===1?2:3,deleteSync:()=>fenced--
})
await warm.view(camera,{target,objects,slice:3})
assert.equal(polls,2);assert.equal(fenced,0)
assert.deepEqual(counts,Array(11).fill(1))
assert.equal(bound,null)
counts.length=0;polls=0;read.clear()
const baseContext=renderer.getContext
const serial=warmUp({...renderer,getContext:()=>({...baseContext(),getExtension:()=>null})},{scene})
const serialObjects=Array.from({length:25},()=>new T.Mesh(geometry,new T.MeshBasicMaterial()))
await serial.view(camera,{target,objects:serialObjects,slice:16})
assert.equal(fenced,0)
assert.equal(polls,4) // Three batches, one retry on the first fence.
assert.equal(read.size,25)
assert.deepEqual(counts,Array(25).fill(1))
console.log('PASS all 11 distinct materials linked in three batches, isolated during timeline preparation')
