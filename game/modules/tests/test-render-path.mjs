import assert from 'node:assert/strict'
import * as T from 'three'
import {visibleTransforms} from './world-transforms.js'
import {parkedLOD} from './parked-lod.js'
import {visibilityBuffer} from './visibility-buffer.js'

const city=new T.Scene(),block=new T.Group(),child=new T.Group()
city.add(block);block.add(child);visibleTransforms(city,T)
block.visible=false;block.position.x=7;child.position.x=1
city.updateMatrixWorld();assert.equal(child.matrixWorld.elements[12],0)
block.visible=true;city.updateMatrixWorld();assert.equal(child.matrixWorld.elements[12],8)
block.visible=false;block.position.x=4;city.updateMatrixWorld(true)
assert.equal(child.matrixWorld.elements[12],5)

const cam=new T.PerspectiveCamera(60,1,.1,1000)
cam.updateMatrixWorld()
const mesh=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial())
const car={node:mesh.clone()},cars=[mesh]
cars.mid=[mesh]
const submit=parkedLOD(city,[car],cars,[mesh],cam,{vehicle:()=>true})
const near=city.getObjectByName('Parked street'),far=city.getObjectByName('Parked distant')
for(const [d,a,b,c] of [[1,true,false,false],[52,false,true,false],[112,false,false,true],[600,false,false,false]]){
 cam.position.z=d;submit()
 assert.deepEqual([car.node.visible,near.visible,far.visible],[a,b,c])
}
car.disabled=true;cam.position.z=51;submit()
assert(!near.visible&&!far.visible&&!car.node.visible)
cam.position.z=0;cam.updateMatrixWorld()

const list={opaque:[],transparent:[],finish(){}}
const renderer={renderLists:{get:()=>list},getRenderTarget(){},setRenderTarget(){},render(){},
 async readRenderTargetPixelsAsync(t,x,y,w,h,data){data.fill(80)}}
const depth=visibilityBuffer(renderer,{width:640,height:640,depthTexture:null})
depth.begin(city,cam)
mesh.geometry.computeBoundingSphere();mesh.position.z=-80;mesh.updateMatrixWorld()
const check=n=>{
 list.opaque=[{object:mesh}]
 list.finish();assert.equal(list.opaque.length,n)
}
check(1)
depth.capture(cam);await Promise.resolve()
check(0)
cam.position.x=3;check(1)
cam.position.x=0;mesh.position.z=-5;mesh.updateMatrixWorld();check(1)
console.log('PASS hidden districts, parking transitions, crash removal, missing or stale depth and near objects')
