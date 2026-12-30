import assert from 'node:assert/strict'
import {drivers} from './traffic-sim.js'
import {strip} from './traffic-graph.js'

function lane(x,one=false){
 return {...strip([[x,0],[x,-300]]),kind:'lane',w:7,one,side:x?1:-1,out:[],beside:new Set()}
}
function approach({leader,neighbour,solid,shoulderBlocked,obstacles=[],lateral=-1.4,width=7,bridge=false}={}){
 const paired=neighbour!=null,s=lane(0,paired),o=lane(2.75,true)
 s.w=width;s.bridge=bridge
 if(!paired)delete s.side
 const sim=drivers({lanes:[s,o],rings:[],moves:[],junctions:[]},{seed:1,careful:true})
 const c=sim.make(s,50,10)
 if(leader!=null)sim.make(s,60,leader)
 if(paired)sim.make(o,41,neighbour)
 const player={x:lateral,z:-100,yaw:Math.PI,vx:0,vz:18,width:1.02,length:2.38,speed:18,driving:true,level:0}
 const env={x:0,z:-60,flow:0,obstacles,player,solid,shoulderBlocked}
 sim.step(1/30,env)
 return {c,env,sim}
}
const free=approach({leader:10})
assert.ok(free.c.side>.7,'moving leader will have vacated this gap')
assert.equal(approach({leader:0}).c.side,0,'standing queue blocks the gap')
assert.equal(approach({solid:()=>true}).c.side,0,'do not drive through a wall')
assert.ok(approach({neighbour:10}).c.side>.9,'car stays behind in the adjacent lane')
assert.ok(approach({neighbour:22}).c.side<.7,'overtaking neighbour restricts the manoeuvre')
const fast={x:2.7,z:-41,yaw:0,vx:0,vz:-22,width:.92,length:2.2}
assert.ok(approach({obstacles:[[fast]]}).c.side<.6,'fast external vehicle closes from behind')
assert.ok(approach({obstacles:[[{...fast,level:5}]]}).c.side>.7,'vehicle above us is on a different level')

for(const dir of [1,-1]){
 const {c,env,sim}=approach({lateral:-1.4*dir})
 let moved=false
 for(let i=0;i<125;i++){
  env.player={...env.player,z:env.player.z+18/30}
  sim.step(1/30,env)
  const edge=Math.abs(c.x)+Math.abs(Math.sin(c.yaw))*c.length+Math.abs(Math.cos(c.yaw))*c.width
  assert.ok(edge<=1.75,'bumper as well as centre must stay on the road')
  assert.ok(!sim.overlap(c.x,c.z,c.yaw,c,env.player,.03),'avoid an incursion with room to spare')
  if(c.x*dir>.6)moved=true
 }
 assert.ok(moved&&Math.abs(c.x)<.03,'return only after the incoming car passes')
}
assert.equal(approach({lateral:1.4,solid:x=>x<-.95}).c.side,0,'no room between the centre barrier and incoming car')
// On a five metre street the edge of the lane is 1.25 m from the
// nominal track. A deep incursion can require a clear, level shoulder.
const narrow={width:5,solid:()=>false,shoulderBlocked:()=>false}
const ordinary=1.25-.92
for(const block of [
 {shoulderBlocked:undefined},
 {shoulderBlocked:x=>x>=1.25},
 {solid:x=>x>=1.25},
 {bridge:true},
 {obstacles:[[{x:1.98,z:-57,yaw:0,width:.2,length:.2}]]},
 {obstacles:[[{x:2.8,z:-57,yaw:0,width:.2,length:.2,vx:-1.5}]]}
]){
 const {c}=approach({...narrow,...block})
 assert.ok(!c.shoulder&&c.side<=ordinary,'keep to the lane with an unknown or obstructed verge')
}
const open=approach(narrow)
assert.ok(open.c.shoulder>ordinary,'a verified clear shoulder makes room to pass')
let farthest=0
for(let i=0;i<210;i++){
 open.env.player.z+=18/30
 open.sim.step(1/30,open.env)
 const {c,env,sim}=open
 assert.ok(!sim.overlap(c.x,c.z,c.yaw,c,env.player,.03),'let the oncoming driver pass')
 farthest=Math.max(farthest,c.x)
}
assert.ok(farthest>.55&&farthest<.95&&!open.c.shoulder&&Math.abs(open.c.shift)<.03,'return to the lane')
const closing=approach(narrow)
closing.env.shoulderBlocked=x=>x>=1.25
for(let i=0;i<50;i++){
 closing.env.player.z+=18/30
 closing.sim.step(1/30,closing.env)
 const {c}=closing
 assert.ok(c.x+Math.abs(Math.sin(c.yaw))*c.length+Math.abs(Math.cos(c.yaw))*c.width<=1.25,'new obstruction before next decision')
}
console.log('Lateral clearance, moving leaders, shoulder and passing OK')
