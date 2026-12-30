import {strict as assert} from 'node:assert'
import {createMotion} from '../src/player/motion.mjs'

function travel(input,seconds=1,hz=60,config={}){
 const s={x:0,z:0,yaw:0,pitch:0,alt:1.78,air:false,...config.start}
 const m=createMotion()
 let apex=0
 for(let n=0;n<seconds*hz;n++){
  m.step(1/hz,s,typeof input==='function'?input(n):input,config.block||(()=>false),config.height||(()=>0))
  apex=Math.max(apex,s.alt)
  assert(Object.values(s).every(x=>typeof x==='boolean'||Number.isFinite(x)))
 }
 return {...s,apex}
}
const onFoot={forward:1},fast={...onFoot,run:true}
const walk=travel(onFoot),run=travel(fast)
assert(-walk.z>1.3&&-walk.z<1.6&&run.z<3*walk.z)
assert(Math.abs(travel(fast,2,30).z-travel(fast,2,144).z)<.09)
const slide=travel({...fast,side:1},2,20,{block:(x,z)=>z< -1&&z> -1.23})
assert(slide.x>6&&slide.z>=-1&&slide.z<-.76)
const leap=travel({jump:true},1.8)
{
 // Higher than a table, back on the ground within a second, and only once for one press.
 const go=(f,seconds=2.4,more={})=>{const s={x:0,z:0,yaw:0,pitch:0,alt:1.78,air:false},m=createMotion();let top=0,up=0,rises=0,was=0;for(let n=0;n<seconds*60;n++){m.step(1/60,s,{...f(n/60),...more},()=>false,()=>0);top=Math.max(top,m.feet);if(m.jump){up++;if(!was)rises++}was=m.jump}return {top,time:up/60,rises,s,m}}
 const one=go(()=>({jump:true})),two=go(t=>({jump:t<.38||t>.42&&t<1}))
 assert(one.top>1.2&&one.top<1.5&&one.time<.95&&one.rises===1,JSON.stringify([one.top,one.time,one.rises]))
 assert(two.top>one.top+.7&&two.top<2.6,'second jump '+two.top)
 // Steered in the air, and what is there of speed is kept.
 const far=go(t=>({forward:t<.6?1:0,run:true,jump:t>.5&&t<.6}),1.35);assert(-far.s.z>5.5,'keeps its speed '+far.s.z)
 // A roof of 3 m from x=1 on: walked on, fallen off, and never fallen through.
 const roof=(x,z,y)=>x>1&&x<6&&y>=3?3:null,s={x:3,z:0,yaw:Math.PI/2,pitch:0,alt:1.78,air:false},m=createMotion();m.step(1/60,s,{sole:()=>0,floor:roof},()=>false,()=>0);m.put(4)
 let hit=0,left=0;for(let n=0;n<240;n++){m.step(1/60,s,{sole:()=>0,floor:roof,forward:1},()=>false,()=>0);if(m.perched)assert(Math.abs(m.feet-3)<1e-6);if(m.landed>6)hit=m.landed;if(!m.grounded&&s.x>=6)left++}
 assert(hit>6&&left>20&&!m.high&&m.feet===0,'off the roof '+hit)
}
assert(leap.apex>2.1&&Math.abs(leap.alt-1.78)<.01)
assert(travel(fast,1,60,{height:(x,z)=>-.28*z}).z>run.z)
const air=travel(t=>t<35?{forward:1,lift:1}:{},2,60,{start:{air:true,alt:25}})
assert(air.alt>31&&air.z< -8)
assert.equal(travel(fast,1,60,{start:{z:-2998}}).z,-2999)
console.log('Passed movement tests for speed, timing, sliding, jump, slope, flight and map bounds')
