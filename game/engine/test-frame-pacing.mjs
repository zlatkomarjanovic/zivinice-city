// Exercise simultaneous district visibility changes and stationary scene audits.
import assert from 'node:assert/strict'
import * as T from 'three'
import {visibleTransforms} from '../world-transforms.js'
const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.1,500)
const g=new T.BoxGeometry(),m=new T.MeshBasicMaterial(),chunks=[],roots=[]
for(let i=0;i<890;i++){
 const root=new T.Group(),mesh=new T.Mesh(g,m)
 mesh.frustumCulled=false
 root.position.set(0,0,-4)
 root.add(mesh);scene.add(root);roots.push(root)
 const chunk=new T.Mesh(g,m)
 chunk.position.z=-10;chunk.visible=false
 scene.add(chunk);chunks.push(chunk)
}
const list=visibleTransforms(scene,T)
list.near(chunks)
cam.updateMatrixWorld()
scene.updateMatrixWorld()
let peak=0,mults=0
const native=T.Matrix4.prototype.multiplyMatrices
T.Matrix4.prototype.multiplyMatrices=function(a,b){mults++;return native.call(this,a,b)}
try{
 for(let i=0;i<240;i++){
  const at=i%chunks.length
  if(i)chunks[at-1].visible=false
  chunks[at].visible=true;list.shown()
  if(i===41)roots[0].visible=false
  if(i===71)roots[0].position.x=1
  if(i===103)roots[0].visible=true
  mults=0;scene.updateMatrixWorld();list.arm(cam)
  const rendered=scene.children
  assert.ok(rendered.includes(chunks[at]))
  if(i)assert.ok(!rendered.includes(chunks[at-1]))
  if(i===103)assert.equal(roots[0].children[0].matrixWorld.elements[12],1)
  peak=Math.max(peak,mults)
 }
}finally{T.Matrix4.prototype.multiplyMatrices=native}
assert.ok(peak<roots.length/5,'matrix burst: '+peak)
console.log('Stationary roots',roots.length,'peak matrix multiplies',peak)
