import assert from 'node:assert/strict'
import {Scene} from 'three'
import {walkers} from './crowd.js'

// Exercise the same routes, collision queries and callbacks used on the street.
// Only the test route exists here. No network models or renderer required.
function fixture(hz,blocked=()=>false){
 const scene=new Scene(),dt=1/hz
 const crowd=walkers({scene,D:{roads:[]},ground:()=>0,footHeight:()=>.15,blocked,
  lane:()=>false,pole:()=>false,nearCar:()=>false,schools:[],walkable:()=>true,
  car:{x:9000,z:9000,speed:0},liftGetter:()=>0,path:()=>({seg:[],total:0})})
 const tick=(x=0,z=0)=>crowd.tick(dt,x,z,0,false,false,0)
 tick()
 const add=(profile={})=>scene.userData.crowd.place({
  r:{total:40,sample:(d=0)=>[0,14-d,0]},phase:10,pace:1,speed:1.4,
  known:'promenade',atCourt:true,...profile})
 return {crowd,add,tick}
}
for(const hz of [24,60,144]){
 for(const speed of [1.4,2.65])for(const narrow of [false,true]){
  const {add,tick}=fixture(hz,x=>narrow&&Math.abs(x)>.4)
  const a=add({speed,jogger:speed>2})
  let closest=Infinity,maxSpeed=0
  for(let i=0;i<5*hz;i++){
   const {x,z}=a
   tick()
   assert(Number.isFinite(a.x+a.z))
   closest=Math.min(closest,Math.hypot(a.x,a.z))
   if(i)maxSpeed=Math.max(maxSpeed,Math.hypot(a.x-x,a.z-z)*hz)
  }
  assert(closest>.55,'overlap '+closest)
  assert(maxSpeed<3.25,'sudden jump '+maxSpeed)
  if(narrow){
   assert(a.z>.55&&a.z<1.1&&a.pace<.04,'must yield in narrow lane')
   for(let i=0;i<hz*2;i++)tick(5,0)
   assert(a.z<-.6,'resume when the lane clears')
  }else assert(a.z<-1,'continue past the player on a wide pavement')
 }
 // Both directions of the same footpath are updated in a single broad
 // phase. Matching right shoulders must not depend on insertion order.
 for(const speed of [1.4,2.65])for(const flip of [false,true]){
  const {tick,add}=fixture(hz)
  const go=phase=>add({phase,speed,jogger:speed>2,again:99})
  const a=go(flip?62:10),b=go(flip?10:62)
  let closest=Infinity,meeting=false
  for(let i=0;i<5.4*hz;i++){
   tick(6,0)
   const d=Math.hypot(a.x-b.x,a.z-b.z)
   closest=Math.min(closest,d)
   if(Math.abs(a.z-b.z)<.45){
    meeting=true
    assert(a.lateral>.23&&b.lateral>.23,'both keep right')
   }
  }
  assert(meeting&&closest>.62,'head-on collision '+closest)
  assert(Math.abs(a.lateral)<.17&&Math.abs(b.lateral)<.17,'shoulders released after meeting')
 }
 const {crowd,add,tick}=fixture(hz)
 const leader=add(),mate=add({escort:leader,side:1})
 leader.mate=mate
 for(let i=0;i<hz;i++)tick(1,1)
 assert(crowd.shown.includes(mate))
 const {x,z}=mate
 crowd.hold(mate,3)
 crowd.say(mate,'Dobar dan!')
 for(let i=0;i<2*hz;i++)tick(1,1)
 assert(mate.speaking&&!leader.speaking)
 assert(Math.hypot(x-mate.x,z-mate.z)<.05,'companion slides during conversation')
 assert(leader.pace<.01&&mate.pace<.01)
 crowd.leave(mate)
 for(let i=0;i<2*hz;i++)tick(5,0)
 assert(mate.z<z-1.1&&leader.pace>.85,'pair resumes walk')
}
{
 const {add,crowd,tick}=fixture(60,(x,z)=>z<-.8&&z>-1.25)
 const b=add({known:'post',speed:0,phase:0,r:{total:1,sample:()=>[0,-1.9,0]}})
 tick()
 assert(crowd.shown.includes(b))
 assert.equal(crowd.person(0,0,0,b.y),null,'no talk prompt through a wall')
 assert.equal(crowd.person(0,-1.45,Math.PI,b.y),null,'no prompt behind player')
 assert.equal(crowd.person(0,-1.45,0,b.y),b)
}
console.log('PASS NPC clearance, yielding, paired conversation and target visibility')
