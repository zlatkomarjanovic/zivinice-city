import assert from 'node:assert/strict'
import {createMotion} from './motion.mjs'
import {locomotion} from './gait.js'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {readFileSync} from 'node:fs'
const b=readFileSync('../Assets/Street/player.glb'),loader=new GLTFLoader()
loader.register(()=>({name:'EXT_texture_webp',loadTexture(){return Promise.resolve(new T.Texture())}}))
const {scene,animations}=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')
const flat=()=>0
const bone=n=>scene.getObjectByName(n).getWorldPosition(new T.Vector3())

const rates=[[1/24],[1/30],[1/60],[1/120],[1/144],[1/72,1/28,1/120,1/40,1/35]]
const samples=['LeftToeBase','RightToeBase','Head','LeftHand','RightHand']
const results=[]
for(const frames of rates){
 const gait=locomotion(scene,animations)
 let t=0,frame=0,z=0
 gait.update(0,0,0,0,0,0,flat)
 function until(end,speed,jump=()=>0){
  while(t<end-1e-8){
   const dt=Math.min(end-t,frames[frame++%frames.length])
   t+=dt;z-=speed*dt
   gait.update(dt,0,z,0,jump(t),0,flat)
   assert(Number.isFinite(gait.state.heading+gait.state.speed))
  }
 }
 until(3,5.4)
 const pose=samples.map(n=>bone(n))
 const steps=gait.state.footfall
 until(3+1/3,-5.4)
 const turn=Math.abs(gait.state.heading)
 assert(turn>2.80&&turn<=Math.PI,'late pivot at '+frames)
 until(4,-5.4)
 until(4.6,1.55,t=>Math.max(0,Math.sin((t-4)*Math.PI/.6)*.5))
 until(5.1,1.55)
 until(6,0)
 assert(gait.state.speed<.001&&!gait.state.running)
 assert(gait.legs.every(l=>l.lift<.01&&l.held),'resting after landing')
 results.push({pose,steps,turn})
}
for(const result of results){
 assert.equal(result.steps,results[0].steps)
 for(const i of samples.keys()){
  const spread=result.pose[i].distanceTo(results[0].pose[i])
  assert(spread<.045,samples[i]+' changed by '+spread)
 }
 assert(Math.abs(result.turn-results[0].turn)<.05)
}
console.log('PASS distance gait, planted feet, sprint pivot, landing and rest at 24 to 144 Hz and varying frame times')

// Changing modes in midair must not invent a landing when the player returns.
{
 const gait=locomotion(scene,animations)
 gait.pace(1/60,0,0)
 for(let i=1;i<=20;i++)gait.pace(1/60,0,-i*.09,.4)
 assert(gait.state.running)
 const initial=gait.state.footfall
 gait.reset()
 gait.pace(1/60,42,83)
 gait.pace(1/60,42,83)
 assert(!gait.state.running&&gait.state.speed===0)
 assert.equal(gait.state.footfall,initial)
}
console.log('PASS no stale running or false landing after a mode change')

// The camera may orbit freely while talking. The body turns to the other
// character with a sequence of short planted steps, even for an about-face.
for(const hz of [24,60,144]){
 const gait=locomotion(scene,animations)
 gait.update(0,0,0,0,0,0,flat)
 let previous=0,steps=0
 for(let n=0;n<hz*3;n++){
  const s=gait.update(1/hz,0,0,Math.sin(n/hz)*2,0,0,flat,0,null,Math.PI)
  assert(Math.abs(s.heading-previous)<=3.41/hz,'conversation turn snapped')
  assert(gait.legs.some(l=>l.held),'both feet left the pavement during pivot')
  assert(gait.legs.every(l=>l.twist<1),'planted knee overtwisted')
  if(gait.legs.some(l=>l.stepping))steps++
  previous=s.heading
 }
 assert(steps>hz*.5&&Math.abs(previous-Math.PI)<.001)
 assert(gait.legs.every(l=>l.held))
 gait.update(1/hz,0,-1.55/hz,0,0,0,flat,0,null,Math.PI)
 assert(Math.abs(gait.state.heading)<previous-.025,'movement must override dialogue')
}
console.log('PASS planted conversation pivot and release back to movement')

// Sample the ball of the actual rigged shoe, not just its IK target.
for(const speed of [1.55,5.4]){
 const gait=locomotion(scene,animations),foot=scene.getObjectByName('LeftFoot')
 let last=null,distance=0,frames=0,lo=1,hi=-1,drive=0
 for(let n=0;n<=360;n++){
  const z=-speed*n/60
  gait.update(1/60,0,z,0,0,0,flat)
  if(n<60)continue
  const planted=gait.legs[0].held?foot.localToWorld(new T.Vector3(...scene.userData.sole[0][1])):null
  if(last&&planted){distance+=Math.hypot(last.x-planted.x,last.z-planted.z);frames++}
  last=planted
  const x=bone('Hips').x,wrist=bone('LeftHand')
  lo=Math.min(x,lo);hi=Math.max(x,hi)
  if(wrist.z-z<-.24)drive=Math.max(drive,wrist.y)
 }
 assert(frames>48&&distance/frames<.00065,'excess planted shoe drift')
 if(speed<2)assert(lo<-.02&&hi>.02,'missing weight transfer')
 else assert(drive>1.11&&hi-lo<.035,'sprint arm drive and lateral control')
}
console.log('PASS walking weight transfer, sprint drive and shoe contact')

// Inspect the actual skeleton throughout both halves of the cycle. Shoe
// drift alone misses a locked knee, flared shoulders or a same-side arm.
for(const hz of [24,60,144]){
 const gait=locomotion(scene,animations),dt=1/hz
 let z=0,roll=0,span=0
 const stats=['Left','Right'].map(side=>({side,high:0,clear:0,maxAngle:0,rate:0,phase:0,contacts:0,held:false}))
 for(let n=0;n<4*hz;n++){
  z-=dt*5.4
  gait.update(dt,0,z,0,0,0,flat)
  if(n<hz)continue
  const line=bone('RightArm').sub(bone('LeftArm'))
  roll=Math.max(roll,Math.asin(Math.abs(line.y)/line.length())*180/Math.PI)
  span=Math.max(span,Math.abs(bone('RightHand').x-bone('LeftHand').x))
  for(let i=0;i<2;i++){
   const s=stats[i],side=s.side
   const thigh=bone(side+'UpLeg'),knee=bone(side+'Leg'),foot=bone(side+'Foot')
   const hand=bone(side+'Hand'),opposite=bone(stats[1-i].side+'Hand')
   const deg=thigh.sub(knee).angleTo(foot.clone().sub(knee))*180/Math.PI
   s.high=Math.max(s.high,hand.y)
   s.clear=Math.max(s.clear,foot.y)
   s.maxAngle=Math.max(s.maxAngle,deg)
   if(s.last)s.rate=Math.max(s.rate,Math.abs(deg-s.last)*hz)
   s.last=deg
   if(gait.legs[i].held&&!s.held){
    s.contacts++
    if(hand.z-opposite.z>.22)s.phase++
   }
   s.held=gait.legs[i].held
  }
 }
 assert(roll<7&&span<.55,'shoulder roll or sideways arm flare at '+hz)
 for(const s of stats){
  assert(s.contacts>=4&&s.phase===s.contacts,'opposite arm must lead at every '+s.side+' strike')
  assert(s.high>1.16&&s.high<1.31&&s.clear>.46&&s.clear<.54,'wrist or heel outside the running arc')
  assert(s.maxAngle<166&&s.rate<1100,'knee snapped at '+hz)
 }
}
console.log('PASS both arms in phase, heel recovery, shoulder stability and knee speed at 24/60/144 Hz')

// Follow real controller output from rest. At toe-off, the hand on the
// driving leg's side leads, while the other knee folds under the body.
for(const hz of [24,30,60,144]){
 const gait=locomotion(scene,animations),motion=createMotion(),dt=1/hz
 const s={x:0,z:0,yaw:0,pitch:0,alt:1.78,air:false}
 let drive=false,recovered=false,maxRate=0,extension=0,last={},minPitch=90,maxPitch=0
 const reach=new Set(),returning=new Set()
 gait.update(0,0,0,0,0,0,flat)
 for(let n=0;n<hz*3;n++){
  motion.step(dt,s,{forward:1,run:true},()=>false,flat)
  gait.update(dt,0,s.z,0,0,0,flat,0,null,null,0,0,motion.launch)
  const hips=bone('Hips'),lead=hips.z-bone('Head').z
  if(n>2.2*hz){
   const shoulders=bone('LeftArm').add(bone('RightArm')).multiplyScalar(.5).sub(hips)
   const degrees=Math.atan2(-shoulders.z,shoulders.y)*180/Math.PI
   minPitch=Math.min(minPitch,degrees)
   maxPitch=Math.max(maxPitch,degrees)
  }
  for(const side of ['Left','Right']){
   const opposite=side==='Left'?'Right':'Left'
   const knee=bone(side+'Leg'),foot=bone(side+'Foot')
   const angle=bone(side+'UpLeg').sub(knee).angleTo(foot.clone().sub(knee))*180/Math.PI
   if(last[side])maxRate=Math.max(maxRate,Math.abs(angle-last[side])*hz)
   last[side]=angle
   if(n<.8*hz&&lead>.16&&lead<.27&&foot.z-hips.z>.5&&hips.z-bone(opposite+'Leg').z>.31&&
     hips.z-bone(side+'Hand').z>.43&&bone(opposite+'Foot').y>.24){drive=true;extension=Math.max(extension,angle)}
   if(n>2.2*hz){
    // Leave room between the heel and seat through the entire recovery,
    // including the passing frame when both legs cross in profile.
    // A higher heel is appropriate only while it still trails the seat.
    assert(angle>55&&foot.y<.625&&hips.y-knee.y>.145,'excessive heel tuck or knee lift at '+hz)
    if(foot.y>.54)assert(foot.z-hips.z>.17,'heel folded into the seat at '+hz)
    const wrist=bone(side+'Hand')
    if(wrist.y>1.38&&hips.z-wrist.z>.36&&foot.z-hips.z>.43&&hips.z-bone(opposite+'Leg').z>.26)reach.add(side)
    if(foot.y>.55&&foot.z-hips.z>.31&&wrist.y<1.26)returning.add(side)
    assert(hips.y>.82&&lead>.10&&lead<.20,'runner hunched or hips sagging at '+hz)
    if(knee.y>.61&&foot.y>.24&&foot.z-knee.z>.1)recovered=true
   }
  }
 }
 assert(drive&&extension>155&&extension<173,'missing push-off at '+hz)
 assert(recovered,'runner failed to rise into full stride at '+hz)
 assert.equal(reach.size,2,'missing opposite arm drive at '+hz)
 assert.equal(returning.size,2,'missing rear swing at '+hz)
 assert(minPitch>6&&maxPitch<14&&maxPitch-minPitch>2,'sustained sprint lean and flex at '+hz)
 assert(maxRate<1550,'excessive knee speed in acceleration at '+hz)
}
console.log('PASS real acceleration through toe-off and full speed at 24/30/60/144 Hz')

// Press and release Shift at different points in both support phases.
for(const hz of [24,60,144]){
 const dt=1/hz
 let pitchRate=0,fastestHand=0,minPitch=90,maxPitch=-90,peakAccel=0
 for(const when of [0,.13,.26,.39]){
  const m=createMotion(),g=locomotion(scene,animations)
  const s={x:0,z:0,yaw:0,pitch:0,alt:1.78,air:false}
  let prior=0,lastAngle=0,hand=null
  for(let i=0;i<5.4*hz;i++){
   const t=i*dt-when,run=t>=1&&t<3.5
   m.step(dt,s,{forward:1,run},()=>false,flat)
   g.update(dt,0,s.z,0,0,0,flat,0,null,null,0,0,m.launch)
   const sh=bone('LeftArm').add(bone('RightArm')).multiplyScalar(.5).sub(bone('Hips'))
   const a=Math.atan2(-sh.z,sh.y)*180/Math.PI,w=bone('LeftHand')
   w.z-=s.z
   if(t>=1){
    assert(m.launch<.3,'Shift during walk replayed the standing start')
    assert(run?-m.vz>=prior-.0001:-m.vz<=prior+.0001,'speed reversed during a gait change')
    if(t>2.35&&t<3.5)assert(-m.vz>5.4)
    if(t>4.8)assert(Math.abs(m.vz+1.55)<.005)
    if(t<1.85||t>=3.5){
     peakAccel=Math.max(peakAccel,Math.abs(-m.vz-prior)*hz)
     pitchRate=Math.max(pitchRate,Math.abs(a-lastAngle)*hz)
     fastestHand=Math.max(fastestHand,w.distanceTo(hand)*hz)
     minPitch=Math.min(minPitch,a);maxPitch=Math.max(maxPitch,a)
    }
   }
   hand=w;lastAngle=a;prior=-m.vz
  }
 }
 assert(pitchRate<125&&minPitch> -2&&maxPitch<14,'trunk snap through transition at '+hz)
 assert(fastestHand<7.5,'wrist snapped between gaits at '+hz)
 assert(peakAccel<14.1,'rolling acceleration exceeded limit at '+hz)
}
console.log('PASS walk to sprint and back on both support legs at 24/60/144 Hz')

for(const hz of [24,60,144]){
 const m=createMotion(),g=locomotion(scene,animations),dt=1/hz
 const s={x:0,z:0,yaw:0,pitch:0,alt:1.78,air:false}
 let prev=0,maxRate=0,lastSpeed=0
 for(let n=0;n<5*hz;n++){
  const t=n*dt,run=t>=1&&t<1.13||t>=1.23&&t<2.8
  m.step(dt,s,{forward:t<4?1:0,side:t>1.5&&t<2.1?.65:t>2.6&&t<3.3?-.55:0,run},()=>false,flat)
  const state=g.update(dt,s.x,s.z,0,0,0,flat,0,null,null,0,0,m.launch)
  const speed=Math.hypot(m.vx,m.vz)
  if(t>1&&t<3.8)assert(speed>1.2&&Math.abs(speed-lastSpeed)*hz<16.1,'lost momentum in a turn')
  maxRate=Math.max(maxRate,Math.abs(state.heading-prev)*hz)
  lastSpeed=speed;prev=state.heading
 }
 assert(maxRate<9&&maxRate>1&&g.legs.every(l=>l.held),'turning or settling failed at '+hz)
}
console.log('PASS Shift taps, switching direction and settling after a stop')
