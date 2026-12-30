// Exercise the real near skeleton, including pace changes and interruptions.
// Velocities below are relative to the actor, independent of camera motion.
import assert from 'node:assert/strict'
import {rigs} from './people/files.mjs'
import {poseLibrary,JOINTS,advance,swap,standing,striding,restRow} from './people-pose.js'
import {animate} from './forge-person.js'

const {rigs:bank}=poseLibrary(rigs()[0])
const flat=()=>0
let peakHip=0,peakKnee=0,contacts=0
for(const rig of Object.values(bank))for(const hz of [24,60,144])for(const id of [19,51]){
 const dt=1/hz,a={id,x:0,y:0,z:0,speed:1.32,gait:0,turn:0,distanceWalked:0}
 const boneMatrices=new Float32Array(JOINTS*16)
 const item={spec:{lib:rig},scale:1,talk:0,hear:0,skeleton:{boneMatrices},fresh:true}
 const point=(j,out)=>{
  const b=rig.bind[j],o=j*16,m=boneMatrices
  for(let i=0;i<3;i++)out[i]=m[o+i]*b[4]+m[o+i+4]*b[5]+m[o+i+8]*b[6]+m[o+i+12]
 }
 const before=[[0,0,0],[0,0,0],[0,0,0]],p=[0,0,0]
 for(let i=0;i<9*hz;i++){
  const t=i*dt,v=t<1?0:t<2.5?1.5:t<3.6?3.3:t<4?1.5:t<6?0:t<7?1.5:t<8?5:0
  a.z-=dt*v;a.distanceWalked+=dt*v;a.gait=v?1:0
  a.speaking=t>4&&t<5;a.listening=t>=5&&t<6
  a.withPlayer=a.speaking||a.listening?6:0
  swap(a,'stepClip',advance(a,rig,1,t),t);swap(a,'restClip',standing(a,t),t)
  const s=animate(item,a,t,dt,1,a.z-1.5,flat);item.fresh=false
  if(i===5*hz)assert(s.gy<-.12,'speaker turns towards the listener')
  if(i===6*hz-1)assert(s.w<.01,'the stride settled during speech')
  if(s.w>.5)for(const f of s.feet){
   assert(f.step<0,'unfinished pivot replayed during stride')
   if(f.on)contacts++
  }
  for(let k=0;k<3;k++){
   point([0,27,31][k],p)
   const prev=before[k],speed=hz*Math.hypot(p[0]-prev[0],p[1]-prev[1],p[2]-prev[2])
   if(i&&k===0)peakHip=Math.max(peakHip,speed)
   if(i&&k>0)peakKnee=Math.max(peakKnee,speed)
   for(let j=0;j<3;j++)prev[j]=p[j]
  }
 }
 // Entering the near tier must keep the phase and pace of the active runner.
 a.gait=1;a.going=3.35;a.steps=3.45;item.fresh=true
 const promoted=animate(item,a,10,dt,0,0,flat)
 assert.equal(promoted.phase,3.45)
 assert.equal(promoted.v,3.35)
}
assert(contacts>1000,'missing support phases')
assert(peakHip<2.75,'abrupt hip shift '+peakHip)
assert(peakKnee<11,'knee jumps '+peakKnee)
console.log('PASS 4 rigs at 24, 60 and 144 Hz. Peak hip and knee speeds',peakHip.toFixed(2),peakKnee.toFixed(2),'m/s')

// A right turn banks the torso right. The same body must lean in the
// opposite direction on a left bend and while braking out of a backstep.
for(const hz of [24,60,144])for(const sign of [-1,1]){
 const dt=1/hz,rig=bank.m
 const a={id:71,x:0,y:0,z:0,speed:0,turn:0,gait:0,steps:.35,restClip:{now:'Idle',was:'Idle',share:1}}
 const item={scale:1,talk:0,hear:0,spec:{lib:rig},skeleton:{boneMatrices:new Float32Array(JOINTS*16)},fresh:true}
 let time=0,s,shift=0
 function tick(v,turn=0){
  a.yawRate=turn;a.turn+=turn*dt
  a.x+=v*Math.sin(a.turn)*dt;a.z-=v*Math.cos(a.turn)*dt
  s=animate(item,a,time+=dt,dt,100,100,flat);item.fresh=false
 }
 for(let i=0;i<hz*4;i++){tick(0);shift=Math.max(shift,Math.abs(s.transfer))}
 assert(shift>.005&&shift<.017,'small idle weight transfer')
 for(let i=0;i<hz*.3;i++)tick(sign*1.5)
 assert(sign*s.lean>.03,'acceleration follows travel')
 for(let i=0;i<hz*.3;i++)tick(0)
 assert(sign*s.lean<-.02,'braking resists motion')
 for(let i=0;i<hz;i++)tick(2)
 for(let i=0;i<hz;i++)tick(2,sign*1.9)
 assert(sign*s.bank>.08&&Math.abs(s.bank)<=.17,'balanced bank into curve')
 assert(sign*s.gy<-.1,'head leads turn')
 for(let i=0;i<hz;i++)tick(2)
 assert(Math.abs(s.bank)<.02,'returns to level')
}
console.log('PASS idle transfer, backsteps, braking, heading and cornering')

for(const rig of Object.values(bank)){
 // A greeting, a glance at a watch and a stretch can be interrupted by
 // speech. Replacing the gesture or reel must not seek to its last frame.
 for(const name of ['Wave','Watch','Stretch']){
  const a={id:72}
  if(name==='Watch')a.reel={clip:name,at:2}
  else {a.gesture=name;a.gestureAt=2}
  swap(a,'restClip',name,2)
  const row=restRow(a,rig.clips,name,2.8)
  a.reel={clip:'Talk',at:2.8};a.gesture=undefined
  swap(a,'restClip','Talk',2.8)
  assert.equal(restRow(a,rig.clips,name,2.8),row)
  const out=restRow(a,rig.clips,name,2.91)
  swap(a,'restClip',name,2.91)
  assert.equal(restRow(a,rig.clips,name,2.91),out)
  assert.notEqual(row,out)
 }
 const seat={id:3,seatBlend:0,activity:'sit'}
 assert.equal(standing(seat),'SitDown')
 seat.seatBlend=.005;seat.rising=true
 assert.equal(standing(seat),'StandUp')
 assert(Number.isFinite(restRow({},rig.clips,'StandUp',1)))
 for(const [carries,still,walk] of [['cart','IdleCart','WalkCart'],['umbrella','Umbrella','WalkUmbrella']]){
  const a={id:3,carries,speaking:true,going:1.83,gesture:'Wave'}
  assert.equal(standing(a),still)
  assert.equal(striding(a,rig),walk)
 }
 // Reversing a prop transition at an identical time must give the same
 // hand transforms regardless of which recording is considered incoming.
 function hands(was,now,share){
  const a={id:11,x:0,y:0,z:0,turn:0,steps:.24,speed:1.32,gait:1,stepClip:{was,now,share}}
  const boneMatrices=new Float32Array(JOINTS*16)
  const item={spec:{lib:rig},scale:1,talk:0,hear:0,skeleton:{boneMatrices},fresh:true}
  animate(item,a,1,1/60,3,3,flat)
  return boneMatrices.slice(6*16,26*16)
 }
 const outward=hands('WalkPhone','WalkTalk',.38),back=hands('WalkTalk','WalkPhone',.62)
 for(let i=0;i<outward.length;i++)assert(Math.abs(outward[i]-back[i])<1e-5,'continuous arm overlay')
}
console.log('PASS reversible gestures, hand contacts and seat transitions')
