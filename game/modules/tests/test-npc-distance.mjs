// Regression checks on the same rig rows used by the production crowd.
import assert from 'node:assert/strict'
import * as T from 'three'
import {rigs} from './people/files.mjs'
import {castTransform} from './court-walk.js'
import {heightOf,breadthOf,poseLibrary,advance,swap,jointMatrix,JOINT} from './people-pose.js'
import {farPeople} from './people-far.js'

const [doc]=rigs(),poses=poseLibrary(doc),lib=poses.rigs.m
const spec={id:'test',state:2,layer:0,lib}
const far=farPeople(new T.Scene(),{poses},null, {bodyOf:()=>spec})
const close=(a,b,eps=1e-7)=>assert(Math.abs(a-b)<eps,`${a} differs from ${b}`)

// Reversing halfway through an acceleration preserves the pose. A third
// speed target can hurry a dissolve, but must not replace it in one frame.
for(const kind of ['stepClip','restClip']){
 const a={}
 swap(a,kind,'Walk',0)
 swap(a,kind,'Run',.1)
 const before=swap(a,kind,'Run',.14).share
 close(swap(a,kind,'Walk',.14).share,1-before)
 close(swap(a,kind,'Sprint',.14).share,1-before)
 assert.equal(swap(a,kind,'Sprint',.4).now,'Sprint')
 assert.equal(swap(a,kind,'Sprint',1).share,1)
}

// A mixed stride advances in proportion to the travelled distance across
// several frame rates, including a missed frame on the approach to a sprint.
for(const fps of [20,30,60,144]){
 const dt=1/fps,a={id:8,speed:2.5,distanceWalked:0}
 advance(a,lib,1,0)
 swap(a,'stepClip','Walk',0)
 swap(a,'stepClip','Run',0)
 const start=a.steps
 a.distanceWalked=2.5*dt
 advance(a,lib,1,dt)
 const x=dt/(2*a.stepClip.over),k=x*x*(3-2*x)
 close((a.steps-start)*(lib.clips.Walk.stride*(1-k)+lib.clips.Run.stride*k),a.distanceWalked)
}

// The distant sprite must not switch to idle during a change of pace.
const walker={id:7,speed:1.1,gait:1,pace:1,distanceWalked:0,turn:0,x:0,y:0,z:0}
far.begin(new T.Vector3(0,1.6,90))
assert(far.add(walker,0,90**2))
walker.going=3
for(let i=1;i<=18;i++){
 const t=i/60
 walker.distanceWalked+=3/60
 far.begin()
 assert(far.add(walker,t,90**2))
 const pose=far.picture.userData.pose.array[0]%8
 assert.equal(pose,1+Math.round((walker.steps-Math.floor(walker.steps))*6)%6)
 far.end()
}
assert.equal(far.picture.count,1)

// The bag origin tracks exactly the blended palm on both sides of 50%.
const a={id:9,gait:1,bag:'shopping',stepClip:{now:'WalkBag'},turn:0}
const first=lib.clips.WalkBag.start+5.2,other=lib.clips.Walk.start+6.5
const palm=far.bags.marks.m.right.palm
const at=row=>palm.clone().applyMatrix4(jointMatrix(lib,row,JOINT.right,new T.Matrix4()))
const m=new T.Matrix4()
for(const share of [0,.1,.49,.5,.51,.9,1]){
 far.bags.begin()
 far.bags.posed(a,new T.Matrix4(),lib,first,other,share)
 assert.equal(far.bags.kinds.shopping.count,1)
 far.bags.kinds.shopping.getMatrixAt(0,m)
 close(new T.Vector3().setFromMatrixPosition(m).distanceTo(at(first).lerp(at(other),share)),0,1e-6)
}
console.log('PASS distant pedestrians: reversible motion, frame rate independent stride, moving cards and bag alignment')

// Static transforms and wardrobe stay resident. A pending upload that was
// skipped on a camera cut must not be lost when a different slot moves.
const batch=far.near,attrs=[batch.instanceMatrix,batch.userData.pose,batch.userData.look]
spec.triangles=[8000,2475,688];spec.layer=11
const people=Array.from({length:5},(_,i)=>({id:i+6,x:1.5*i,y:.1,z:-.7,turn:.4*i,gait:0,pace:0}))
Object.assign(people[3],{known:'seated',seatHeight:.5,activity:'sit'})
function draw(time){
 far.begin()
 for(const a of people)assert(far.add(a,time,10**2))
 far.end()
}
draw(1)
assert.equal(batch.geometry.drawRange.count,2475*3)
for(let i=0;i<people.length;i++){
 const obj=new T.Object3D(),a=people[i]
 castTransform(obj,a,spec,heightOf(a))
 obj.scale.x*=breadthOf(a);obj.updateMatrix()
 batch.getMatrixAt(i,m)
 obj.matrix.elements.forEach((v,k)=>close(m.elements[k],v,1e-6))
}
const versions=attrs.map(q=>q.version)
for(const q of attrs)q.clearUpdateRanges()
draw(1)
assert.deepEqual(attrs.map(q=>q.version),versions)
draw(1.08)
assert.equal(attrs[1].version,versions[1]+1)
assert.equal(attrs[0].version,versions[0])
assert.equal(attrs[2].version,versions[2])
people[3].x+=.1;draw(1.1)
assert.deepEqual(attrs[0].updateRanges,[{start:48,count:16}])
people[1].z+=.2;draw(1.2)
assert.deepEqual(attrs[0].updateRanges,[{start:16,count:48}])
far.begin()
far.add(walker,1.3,35**2)
far.add(people[0],1.3,96**2)
far.end()
assert.equal(far.far.geometry.drawRange.count,688*3)
assert.equal(far.picture.userData.pose.array[2],11)
assert.equal(far.picture.userData.pose.array.BYTES_PER_ELEMENT,2)
assert(!far.picture.geometry.getAttribute('aLook'))
const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader}
far.picture.material.onBeforeCompile(shader)
assert(shader.vertexShader.includes('aPose.z')&&!shader.vertexShader.includes('aLook'))
console.log('PASS crowd uploads, transforms, packed layers and batch bounds')
