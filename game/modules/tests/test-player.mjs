import assert from 'node:assert/strict'
import {followRig,locomotion} from './player.js'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {readFileSync} from 'node:fs'
const b=readFileSync('../Assets/Street/player.glb'),loader=new GLTFLoader()
loader.register(()=>({name:'EXT_texture_webp',loadTexture(index){return Promise.resolve(new T.Texture())}}))
const {scene,animations}=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')

import {grassMask} from './nature.js'
// A sloping sidewalk with an overhead deck. The second triangle shares
// vertices, so an index cannot be treated as three consecutive positions.
const mats={road:new T.MeshBasicMaterial()}
const slabs=[.1,4].map(h=>{
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute([0,h,0, 2,h+.1,0, 0,h,2, 2,h+.1,2],3))
 g.setIndex([0,2,1,1,2,3])
 return [new T.Mesh(g,mats.road)]
})
const mask=grassMask(slabs,mats)
assert(!mask(1.8,1.7)&&mask(3,1))
assert(Math.abs(mask.surface(1.8,1.7,0)-.19)<1e-6)
assert(Math.abs(mask.surface(.2,.4,4)-4.01)<1e-6)
assert.equal(mask.surface(1.2,1.8,1),1)
const no=()=>false,flat=()=>0
const pose={x:0,z:0,y:0,yaw:0,pitch:0,jump:0,speed:0}
const rig=followRig()
const p=rig.update(.016,pose,no,flat)
const camera=new T.PerspectiveCamera(p.fov,16/9,.12,1000)
camera.position.set(p.x,p.y,p.z);camera.rotation.x=p.pitch;camera.updateMatrixWorld()
const head=new T.Vector3(0,1.78,0).project(camera)
const shoe=new T.Vector3().project(camera)
const coverage=(head.y-shoe.y)*.5
assert(coverage>.51&&coverage<.60&&shoe.y> -1&&head.x<0)
// A wall that is suddenly right behind: no jump from one picture to the next, but in
// front of the wall within a quarter of a second.
const far=p.z,first=rig.update(.016,pose,(x,z)=>z>.68,flat).z
assert(far-first<far*.35)
let clip;for(let k=0;k<16;k++)clip=rig.update(.016,pose,(x,z)=>z>.68,flat)
assert(!clip.show&&clip.z<.68)
const previous=clip.z
assert(rig.update(.016,pose,no,flat).z<previous+.35)
for(let i=0;i<100;i++)rig.update(1/60,pose,no,flat)
assert(p.show&&p.z>3)
rig.swap()
for(let i=0;i<75;i++)rig.update(1/60,pose,no,flat)
assert(p.x<-.35)
rig.zoom(-500)
for(let i=0;i<75;i++)rig.update(1/60,pose,no,flat)
assert(p.z<2.3&&p.show)
for(const hz of [24,60,144]){
 const gait=locomotion(scene,animations)
 const dt=1/hz
 let x=0,z=0
 for(let j=0;j<7*hz;j++){
  if(j>hz&&j<2*hz)z-=1.55*dt
  if(j>2*hz&&j<3*hz)x+=5.4*dt
  const leap=j>3*hz&&j<3.49*hz?.35:0
  const m=gait.update(dt,x,z,0,leap)
  scene.updateMatrixWorld(true)
  for(const bone of ['LeftFoot','Head','RightFoot','Hips'])assert(scene.getObjectByName(bone).matrixWorld.elements.every(Number.isFinite))
  if(j===3*hz-1)assert(Math.abs(m.heading-Math.PI/2)<.01&&m.speed>4.5)
  if(j===6*hz)assert(m.speed<.01)
 }
 gait.reset()
 assert.equal(gait.update(dt,-355,544,1,0).heading,1)
}
{
 // At a table: chairs behind him are looked over, a house is not.
 const settle=wall=>{const r=followRig();let q;for(let i=0;i<120;i++)q=r.update(1/60,{...pose,seated:1},wall,flat);return q.z}
 assert(settle((x,z)=>z>.75&&z<2.55)>2);assert(settle((x,z)=>z>1.2)<1.2)
}
console.log('PASS rigged actor,',Math.round(100*coverage)+'% viewport height, 24/60/144 Hz, orbit, camera wall recovery, shoulder and zoom')
{
 // A post behind him is no wall, a run along one pulls the view in smoothly, nothing jumps.
 const settle=wall=>{const r=followRig();let q;for(let i=0;i<120;i++)q=r.update(1/60,pose,wall,flat);return q}
 assert(settle((x,z)=>Math.hypot(x-.2,z-1.4)<.12).z>2.9,'a post does not count')
 const beside=settle((x,z)=>x>.25);assert(beside.z>2.3&&beside.x<.2,'beside a wall the view is behind his back')
 const r=followRig(),wall=(x,z)=>x>1.2&&z<-6;let old=null,worst=0
 for(let i=0;i<360;i++){const z=-5.2*i/60,q=r.update(1/60,{...pose,z,speed:5.2,yaw:Math.sin(i/70)*.9},wall,flat),d=q.distance;if(old!==null)worst=Math.max(worst,Math.abs(d-old));old=d;assert(!wall(q.x,q.z),'never inside a house')}
 assert(worst<.35,'worst jump '+worst)
}
console.log('PASS camera at posts, along walls and at a run')
