import assert from 'node:assert/strict'
import {Scene} from 'three'
import {striding,standing} from './people-pose.js'
import {createNet} from './resident-life.js'
import {streetActs} from './street-acts.js'
import {walkers} from './crowd.js'

// Same local coordinates as the game. A straight street between two
// pavements, with a single marked crossing 12 m away.
const path=(points)=>{
 let total=0
 const seg=[]
 for(let i=1;i<points.length;i++){
  const [x,z]=points[i-1],[u,v]=points[i],len=Math.hypot(u-x,v-z)
  if(!len)continue
  seg.push({x,z,len,dx:(u-x)/len,dz:(v-z)/len,start:total});total+=len
 }
 return {seg,total,sample(t,off=0,out=[]){
  const e=seg.find(q=>q.start+q.len>=t)||seg.at(-1)
  out[0]=e.x+(t-e.start)*e.dx-off*e.dz
  out[1]=e.z+(t-e.start)*e.dz+off*e.dx
  out[2]=Math.atan2(e.dx,-e.dz)
  return out
 }}
}
const lane=x=>Math.abs(x)<3
const walks=[-4,4].map(x=>path([[x,0],[x,25]]))
const net=createNet(walks,()=>true,lane,[[[-4,12],[4,12]]])
const way=net.route(net.nearest(-4,0),net.nearest(4,0))
assert.deepEqual(way.filter(q=>q.r.marked).map(q=>[q.x,q.z]),[[-4,12],[4,12]])
assert(!net.shortcut(-4,0,4,0),'smoothing erased the crossing')
assert(net.shortcut(-4,0,-4,20),'unobstructed same-side pavement')
const divided=createNet([],()=>true,x=>Math.abs(x)<1||Math.abs(x-6)<1)
assert.equal(divided.price(-2,0,8,0),0,'diagonal across two roads')

// A person facing a car initially has to pivot. The old approach moved
// toward the collision until the pivot finished, even with free space.
for(const sign of [-1,1])for(const hz of [24,60,120]){
 const acts=streetActs({wall:()=>false,lane,floor:()=>0})
 const a={id:0,x:3.05*sign,z:0,turn:-sign*Math.PI/2,y:0,speed:1.2,pace:0,gait:0}
 const car={x:sign*2.1,z:17,yaw:0,speed:21}
 acts.dodge([a],car)
 assert.equal(a.act?.mode,'aside')
 let x=3.05
 for(let i=0;i<.6*hz;i++){
  acts.tick(1/hz,[a])
  assert(a.x*sign>=x-1e-6,'first step toward the vehicle')
  assert(!lane(a.x),'escape crossed the kerb')
  x=a.x*sign
 }
 assert(x>4.6&&a.gait>.5,'escape should move and animate')
}
{
 // When there is no escape initially, re-evaluate on the following tick.
 let shut=true
 const acts=streetActs({wall:(x,z)=>shut&&(x>3.2||x<2.95||Math.abs(z)>.1),lane,floor:()=>0})
 const a={id:0,x:3.05,z:0,turn:0,y:0,speed:1.2}
 const car={x:2,z:17,yaw:0,speed:21}
 acts.dodge([a],car);assert(!a.act)
 shut=false;acts.dodge([a],car);assert.equal(a.act.mode,'aside')
}

// Phone habits should give way to traffic and a seated person should
// occasionally lower their phone. Both render tiers share these clips.
const phone={id:0,manner:'phone',speed:1.2,activity:'sit'}
const rig={clips:new Proxy({},{get:()=>({speed:1.2})})}
assert.equal(striding(phone,rig,1,0),'WalkPhone')
assert(!striding(phone,rig,1,23).includes('Phone'))
assert(!striding({...phone,crossing:true},rig,1,0).includes('Phone'))
const gestures=new Set(Array.from({length:65},(_,n)=>standing(phone,n)))
assert(gestures.has('SitPhone')&&gestures.size>1)

// A live crowd, clipped to a school footpath. A parked van completely
// blocks the walk. No disappearance or jump through it, and after a
// short pause the walker takes the same pavement back.
const scene=new Scene()
scene.userData.clockMinutes=8*60
let van=false
const lot=(x,z)=>x>=998&&x<=1002&&z>=999&&z<=1030
const crowd=walkers({scene,inSight:()=>false,D:{roads:[['path',2,[[1000,1000],[1000,1030]]]]},
 schools:[[1000,1012]],blocked:(x,z)=>!lot(x,z),walkable:lot,pole:()=>false,
 lane:(x,z)=>!lot(x,z),nearCar:(x,z)=>van&&z>=1015&&z<=1021,
 ground:()=>0,footHeight:()=>.15,path,car:{},liftGetter:()=>0})
let f=0
const step=()=>{crowd.tick(1/60,1009,1014,0,false,false,0);f++}
step()
const a=crowd.people.find(q=>q.school&&q.speed>0&&!q.escort&&q.r.total===30)
assert(a,'no school walker')
for(const b of crowd.people)if(b!==a)b.hidden=true
a.phase=13;a.speed=1.3;a.delay=1/60;a.lastTick=-1
step()
van=true
let idle=0,peak=0,prev=a.z
for(let i=0;i<60*5;i++){
 step()
 assert(crowd.shown.includes(a),'hidden behind van at '+f)
 assert(a.z<1015,'through the van')
 assert(Math.abs(prev-a.z)<.046,'teleport')
 if(a.blockedFor>0)idle++
 peak=Math.max(peak,a.z);prev=a.z
}
assert(idle>5&&peak>1014.8&&a.z<peak-1,'did not wait and turn back')
scene.userData.clockMinutes=1*60
step();assert(!crowd.shown.includes(a),'child still at school at 1 am')
scene.userData.clockMinutes=8*60
step();assert(crowd.shown.includes(a),'child did not return in the morning')
console.log('PASS pedestrian routes, crossing preference, escape at 24/60/120 Hz, blocked path and school hours')
