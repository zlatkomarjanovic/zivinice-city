import * as T from 'three'
import {createMotion} from '../src/player/motion.mjs'
import {createFPV} from '../src/flight/fpv.mjs'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {createCar} from '../src/vehicle/car-physics.js'
import {carCamera} from '../src/vehicle/car-camera.js'
import {specOf} from '../src/vehicle/car-specs.js'
import {cockpit} from '../src/vehicle/cockpit.js'

const $=id=>document.getElementById(id)
const renderer=new T.WebGLRenderer({canvas:$('scene'),antialias:true})
const scene=new T.Scene(),camera=new T.PerspectiveCamera(68,1,.05,1100)
function resize(){
 renderer.setPixelRatio(Math.min(1.6,devicePixelRatio))
 renderer.setSize(innerWidth,innerHeight,false)
 camera.aspect=innerWidth/innerHeight
 camera.updateProjectionMatrix()
}
resize()
addEventListener('resize',resize)
scene.background=new T.Color(0xb5dbf6)
scene.fog=new T.FogExp2(0xcde3ed,.00285)
scene.add(new T.HemisphereLight(0xe3f2ff,0xd8c3a9,1.6))
const sun=new T.DirectionalLight(0xffedce,2.05)
scene.add(sun,sun.target)
sun.castShadow=true
sun.shadow.mapSize.set(2048,2048)
Object.assign(sun.shadow.camera,{left:-55,right:55,top:55,bottom:-55,near:2,far:240})
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.normalBias=.025
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap

// Two straights joined by semicircles. The render and collision margins
// use the same distance to the segment between their centres.
const {sin,cos,PI}=Math,R=64,L=110
const offset=(x,z)=>Math.hypot(x+R,Math.max(0,Math.abs(z)-L))-R
function blocked(x,z,angle){
 for(const step of [-1.65,0,1.65])
  if(Math.abs(offset(x+sin(angle)*step,z-cos(angle)*step))>7.15)return true
 return false
}
const car=createCar({spec:specOf('e46'),collision:blocked,onRoad:(x,z)=>Math.abs(offset(x,z))<5.5})
car.assist=2
const view=carCamera(),cabin=cockpit(scene),body=new T.Group(),seat={x:-.36,y:1.18,z:.10}
scene.add(body)
const coupe=new T.Group()
body.add(coupe)
function part(x,y,z,w,h,d,color,r=.04){
 const mesh=new T.Mesh(new RoundedBoxGeometry(w,h,d,2,r),new T.MeshStandardMaterial({color,metalness:.25,roughness:.38}))
 mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true
 coupe.add(mesh)
 return mesh
}
part(0,.55,0,1.85,.7,4.5,0x20538b,.18)
part(0,1.05,.21,1.65,.65,2.68,0x1b2d40,.27)
part(0,1.35,.27,1.43,.105,1.79,0x215583)
part(0,.35,2.22,1.64,.18,.08,0x202530)
part(0,.58,2.252,.46,.115,.012,0xf2eee6)
for(const sign of [-1,1]){
 part(.66*sign,.71,2.228,.46,.127,.062,0xd41c21)
 part(.63*sign,.685,-2.23,.47,.122,.066,0xffedbb)
 part(.94*sign,.93,-.64,.21,.11,.16,0x215583)
 for(const z of [-1.36,1.36])for(const hub of [false,true]){
  const r=hub?.215:.326
  const wheel=new T.Mesh(new T.CylinderGeometry(r,r,hub?.236:.23,24),new T.MeshStandardMaterial({color:hub?0x8996a2:0x181920}))
  wheel.position.set(.834*sign,.33,z);wheel.rotation.z=PI/2;wheel.castShadow=true;coupe.add(wheel)
 }
}

const earth=new T.Mesh(new T.PlaneGeometry(1550,1550),new T.MeshLambertMaterial({color:0x7e9f53}))
earth.rotation.x=-PI/2;earth.position.y=-.039;earth.receiveShadow=true;scene.add(earth)
function ribbon(a,b,y,color,dashed=false){
 const positions=[],triangles=[]
 let length=0
 for(let i=0;i<=1024;i++){
  const side=i>>8,t=i%256/256
  const angle=side===1?t*PI:side===2?PI:side===3?PI*(1+t):0
  const centre=side===0?L-2*L*t:side===1?-L:side===2?-L+2*L*t:L
  for(const d of [a,b])positions.push((R+d)*cos(angle)-R,y,centre-(R+d)*sin(angle))
  if(i&&(!dashed||length%8<3.7)){
   const j=2*i
   triangles.push(j-2,j-1,j,j,j-1,j+1)
  }
  length+=(side%2?R*PI:2*L)/256
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setIndex(triangles);geo.computeVertexNormals()
 const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({color}))
 mesh.receiveShadow=true;scene.add(mesh)
}
ribbon(-8.2,8.2,-.019,0xb49f7b)
ribbon(-5.5,5.5,0,0x454a51)
ribbon(-.082,.082,.01,0xf5eddb,true)
for(const d of [-5,5])ribbon(d-.085,d+.085,.008,0xecece4)

let seed=216
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const box=new T.BoxGeometry(),pine=new T.ConeGeometry(1,1,10),crown=new T.IcosahedronGeometry(1,1),ridge=new T.ConeGeometry(1,1,14)
const batches=new Map(),object=new T.Object3D()
function scatter(shape,color,x,y,z,w,h,d,angle=0){
 object.position.set(x,y,z);object.rotation.set(0,angle,0);object.scale.set(w,h,d);object.updateMatrix()
 if(!batches.has(shape))batches.set(shape,[])
 batches.get(shape).push([object.matrix.clone(),new T.Color(color)])
}
for(let i=0;i<64;i++){
 const a=i*PI/32,h=90+rand()*126
 scatter(ridge,0x385e55,490*cos(a)-R,h*.5-15,490*sin(a),115+rand()*125,h,155)
}
for(let i=0;i<2000;i++){
 const x=rand()*660-394,z=rand()*710-355
 if(Math.abs(offset(x,z))<13||Math.abs(x-36)<11||Math.abs(x+164)<11)continue
 const h=rand()*9+4,w=h*.23
 scatter(box,0x553725,x,h*.22,z,.32,h*.44,.32)
 if(rand()<.5)scatter(pine,0x204632,x,h*.58,z,w,h*.93,w)
 else scatter(crown,rand()<.5?0x547833:0x73913f,x,h*.71,z,w*1.36,h*.36,w*1.3)
}
for(const x of [36,-164])for(let z=-130;z<130;z+=22){
 const h=rand()<.5?6.2:3.25
 scatter(box,rand()<.5?0xe5cfac:0xf1e8dc,x,h/2,z,11,h,9)
 for(const s of [-1,1]){
  object.position.set(x,h+1.18,z+s*2.42)
  object.rotation.set(s*.505,0,0);object.scale.set(11.8,.27,5.6);object.updateMatrix()
  batches.get(box).push([object.matrix.clone(),new T.Color(0xaa4932)])
  for(let k=-1;k<=1;k++)for(let y=1.7;y<h;y+=3)
   scatter(box,0x354654,x+s*5.5,y,z+2.9*k,.11,1.55,1.35)
 }
 scatter(box,0x9c5d41,x-3,h+2,z,.65,2.4,.7)
}
for(const s of [-1,1]){
 for(let i=0;i<128;i++){
  const a=PI*i/64,rr=R+s*8.1,z=sin(a)>0?-L:L
  const x=rr*cos(a)-R
  if(i%64===0)continue
  scatter(box,0xb0bbc3,x,.52,z-rr*sin(a),.12,.27,PI*rr/64+.02,a)
  if(i%2===0)scatter(box,0x747f82,x,.31,z-rr*sin(a),.105,.62,.09)
 }
 for(let z=-L;z<L;z+=10)for(const lane of [0,-2*R]){
  scatter(box,0xbcc4ce,lane+s*8.1,.52,z+5,.12,.27,10)
  scatter(box,0x778089,lane+s*8.1,.31,z+5,.1,.62,.09)
  scatter(box,0xf9f5e5,lane+s*5.98,.44,z,.115,.88,.13)
  scatter(box,0x262831,lane+s*5.98,.65,z,.12,.2,.14)
 }
}
for(const [shape,items] of batches){
 const mesh=new T.InstancedMesh(shape,new T.MeshLambertMaterial(),items.length)
 items.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)})
 mesh.castShadow=shape!==ridge;mesh.receiveShadow=true
 mesh.computeBoundingSphere();scene.add(mesh)
}
batches.clear()

let inside=true
const pressed=new Set(),key=k=>Number(pressed.has(k))
const walker=createMotion(),drone=createFPV(),pose={},flat=()=>0
let mode='drive',tap=false,drag=null
function walkBlocked(x,z){
 if(Math.abs(offset(x,z))>7.68)return true
 const dx=x-car.x,dz=z-car.z,c=cos(car.yaw),s=sin(car.yaw)
 return Math.abs(dx*c+dz*s)<1.24&&Math.abs(dz*c-dx*s)<2.56
}
function switchMode(next){
 pressed.clear();tap=false;drag=null
 if(mode==='drive')car.reset(car.x,car.z,car.yaw)
 mode=next;document.body.dataset.mode=mode
 walker.reset();drone.reset();view.fresh=true
 const air=mode==='fly'
 Object.assign(pose,{x:car.x,z:car.z,yaw:car.yaw,pitch:air?-.52:-.1,air,bank:0,alt:air?14:1.78})
 if(!air){
  // Choose a free door or bumper, including when parked against a rail.
  for(const [u,v] of [[-1.65,0],[1.65,0],[0,3],[0,-3]]){
   const x=car.x+u*cos(car.yaw)-v*sin(car.yaw),z=car.z+u*sin(car.yaw)+v*cos(car.yaw)
   if(!walkBlocked(x,z)){pose.x=x;pose.z=z;break}
  }
 }
 for(const b of document.querySelectorAll('[data-mode]'))if(b.tagName==='BUTTON')b.setAttribute('aria-pressed',String(b.dataset.mode===mode))
 $('guide').textContent=mode==='drive'?'W A S D   Vožnja   ·   Space   Ručna':
  'W A S D   Kretanje   ·   Strelice ili povlačenje   Pogled   ·   Shift   Brže   ·   '+(air?'Q E   Visina':'Space   Skok')
 $('back').textContent=mode==='drive'?'Koči':'↓'
 $('forward').textContent=mode==='drive'?'Gas':'↑'
}
for(const b of document.querySelectorAll('button[data-mode]'))b.onclick=()=>{if(b.dataset.mode!==mode)switchMode(b.dataset.mode)}
$('scene').onpointerdown=e=>{
 if(mode==='drive')return
 e.target.setPointerCapture(e.pointerId);drag=e.pointerId
}
$('scene').onlostpointercapture=()=>drag=null
$('scene').onpointermove=e=>{
 if(drag!==e.pointerId)return
 pose.yaw+=e.movementX*.004
 pose.pitch=T.MathUtils.clamp(pose.pitch-e.movementY*.004,-1.4,1.4)
}
function reset(){car.reset(2.4,66,0);switchMode(mode)}
function toggle(){if(mode!=='drive')return;inside=!inside;$('camera').querySelector('span').textContent=inside?'Vanjska kamera':'Kabina';view.fresh=true}
$('reset').onclick=reset
$('camera').onclick=toggle
for(const button of document.querySelectorAll('[data-key]')){
 button.onpointerdown=e=>{button.setPointerCapture(e.pointerId);pressed.add(button.dataset.key);if(button.dataset.key==='Space')tap=true}
 button.onlostpointercapture=()=>pressed.delete(button.dataset.key)
}
addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return
 if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault()
 if(e.repeat)return
 if(e.code==='KeyR')reset()
 else if(e.code==='KeyV')toggle()
 else if(e.code==='KeyZ')switchMode('walk')
 else if(e.code==='KeyJ')switchMode('fly')
 else if(e.code==='KeyF')switchMode('drive')
 else{pressed.add(e.code);if(e.code==='Space')tap=true}
})
addEventListener('keyup',e=>pressed.delete(e.code))
addEventListener('blur',()=>{pressed.clear();tap=false;drag=null})
reset()
let previous=performance.now()
renderer.setAnimationLoop(now=>{
 const dt=T.MathUtils.clamp((now-previous)/1000,0,.08)
 previous=now
 const axis=(a,b,l,r)=>T.MathUtils.clamp(key(a)-key(b)+key(l)-key(r),-1,1)
 const driving=mode==='drive'
 if(driving)car.step(dt,axis('KeyW','KeyS','ArrowUp','ArrowDown'),axis('KeyD','KeyA','ArrowRight','ArrowLeft'),key('Space'))
 if(driving)view.follow(car,dt)
 body.position.set(car.sx,car.rideHeight+car.heave,car.sz)
 body.rotation.set(car.pitch,-car.syaw,car.roll,'YXZ')
 coupe.visible=!driving||!inside
 const yaw=car.view
 if(!driving){
  cabin.hide()
  const input={forward:key('KeyW')-key('KeyS'),side:key('KeyD')-key('KeyA'),
   turn:key('ArrowRight')-key('ArrowLeft'),tilt:key('ArrowUp')-key('ArrowDown'),
   run:!!(key('ShiftLeft')||key('ShiftRight')),lift:key('KeyE')-key('KeyQ'),
   jump:tap||pressed.has('Space'),singleJump:true}
  const x=pose.x,z=pose.z
  if(pose.air){
   drone.step(dt,pose,input,flat)
   // Low flight follows the road corridor. Climb to clear the trees and village.
   if(pose.alt<16&&Math.abs(offset(pose.x,pose.z))>8){
    if(Math.abs(offset(x,z))<=8){pose.x=x;pose.z=z}
    else pose.alt=16
   }
   pose.x=T.MathUtils.clamp(pose.x,-242,114)
   pose.z=T.MathUtils.clamp(pose.z,-236,236)
   pose.alt=Math.min(155,pose.alt)
  }else walker.step(dt,pose,input,walkBlocked,flat)
  if(dt>0)tap=false
  pose.velocity=Math.hypot(pose.x-x,pose.z-z)/Math.max(dt,.001)
  camera.position.set(pose.x,pose.alt,pose.z)
  camera.rotation.set(pose.pitch,-pose.yaw,-pose.bank,'YXZ')
  camera.fov=70
 }else if(inside){
  cabin.show(body,seat,car)
  const h=view.head
  body.localToWorld(camera.position.set(seat.x+h.x,seat.y+h.y,seat.z+h.z))
  camera.rotation.set(-.22+car.pitch+h.pitch,-car.syaw,car.roll+h.roll,'YXZ')
  camera.fov=view.seatFov
 }else{
  cabin.hide()
  camera.position.set(car.sx-sin(yaw)*view.back+cos(yaw)*view.side,view.y+view.rise,car.sz+cos(yaw)*view.back+sin(yaw)*view.side)
  camera.rotation.set(-.21+view.nod,-yaw+view.sway,view.roll,'YXZ')
  camera.fov=view.fov
 }
 camera.updateProjectionMatrix()
 sun.position.set(camera.position.x+62,93,camera.position.z+38)
 sun.target.position.set(camera.position.x,0,camera.position.z)
 const speed=String(Math.round((driving?Math.abs(car.speed):pose.velocity)*3.6)),gear=!driving?(pose.air?Math.round(pose.alt)+' m':'Z'):car.gear<0?'R':String(car.gear)
 if($('speed').textContent!==speed)$('speed').textContent=speed
 if($('gear').textContent!==gear)$('gear').textContent=gear
 renderer.render(scene,camera)
})