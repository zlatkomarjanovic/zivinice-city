// What the cars of the town do about a player who drives like a madman: he comes towards them in their
// own lane, over the middle line, from behind, or across. He never brakes and never gives way.
// The same drives once with drivers who look out (traffic-caution.js) and once without.
//   node test-traffic-danger.mjs      N=240 drives of every kind
import assert from 'node:assert/strict'
import {town,places} from './traffic.mjs'
import {drivers,random} from './traffic-sim.js'
import {lampFor,advance} from './traffic-lights.js'
import {at,dir,laneOffset,strip} from './traffic-graph.js'
const {sin,cos,abs,hypot,min,max,atan2,PI}=Math
const {graph,lights}=town(),N=+process.env.N||240,DT=1/30
const KIND=[{width:.88,length:2.1,base:2.55},{width:.92,length:2.35,base:2.7},{width:.95,length:2.2,base:2.65},{width:1,length:2.7,base:3.2}]
const kinds=['mixed','oncoming','behind','across']
const place=(c,u,out=[0,0])=>{let i=0;while(i<c.path.length-1&&u>=c.from[i+1])i++;const s=c.path[i],w=max(0,min(s.len-.01,u-c.from[i]));at(s,w,out);return [out[0],out[1],dir(s,w)]}
function run(kind,careful){
 const rnd=random(4711),r={drives:0,hit:0,speed:0,braked:0,moved:0,went:0,horn:0,off:0,ms:0,secondary:0}
 for(let n=0;n<N;n++){
  const names=Object.keys(places),[x,z]=places[names[n%names.length]]
  const sim=drivers(graph,{seed:n+1,dims:k=>KIND[k],pick:g=>g()*4|0,lights:lampFor,careful});let t=n*7.3
  for(const l of graph.lanes)l.claim=null;for(const j of graph.junctions){j.cars.clear();j.asks=[];j.let=null}
  const env={x,z,flow:1.2,player:null,obstacles:[]}
  for(let i=0;i<30*9;i++){t+=DT;advance(lights,t);sim.step(DT,env)}
  // A car that rolls on a lane of its own, chosen by the same dice in both runs.
  const list=sim.cars.filter(c=>c.v>5&&c.path[c.on].kind==='lane'&&c.path[c.on].len-(c.u-c.from[c.on])>30&&!c.path[c.on].free),dice=[rnd(),rnd(),rnd(),rnd()]
  if(!list.length)continue
  const c=list[dice[0]*list.length|0],v=(30+dice[1]*100)/3.6,meet=1.9+dice[2]*.9,p={width:1.02,length:2.38,driving:true,level:c.level,speed:v}
  // His way, seconds before and after the place where they would meet.
  const u0=c.u+(kind==='behind'?0:c.v*meet),line=place(c,min(u0,c.end-1)),half=c.width+p.width
  let step
  if(kind==='behind'){
   const V=c.v+5+dice[1]*14;p.speed=V;let u=c.u-(V-c.v)*meet-c.length-p.length
   step=()=>{u+=V*DT;const back=max(0,c.from[0]-u);const [X,Z,yaw]=place(c,max(u,c.from[0]));return [X-sin(yaw)*back,Z+cos(yaw)*back,yaw]}
   if(u<c.from[0]-25)continue
  }else if(kind==='across'){
   const yaw=line[2]+(dice[3]<.5?-1:1)*(.9+dice[0]*1.2);let s=-v*meet
   step=()=>{s+=v*DT;return [line[0]+sin(yaw)*s,line[1]-cos(yaw)*s,yaw]}
  }else{
   // Over the middle line: the bodies would overlap by .15 to .75 m. Or right in the lane.
   const w=kind==='mixed'?-(half-.15-dice[3]*.6):0;let u=u0+v*meet
   step=()=>{u-=v*DT;const over=max(0,u-c.end+.5),[X,Z,yaw]=place(c,min(u,c.end-.5));return [X+cos(yaw)*w+sin(yaw)*over,Z+sin(yaw)*w-cos(yaw)*over,yaw+PI]}
  }
  r.drives++;env.player=p;let hit=false,last=null,moved=false,old=null
  const before=new Map(sim.cars.map(q=>[q,q.a])),started=performance.now()
  for(let i=0;i<30*(meet+1.6);i++){
   const [X,Z,yaw]=step()
   if(last){const V=hypot(X-last[0],Z-last[1])/DT;p.vx=(X-last[0])/DT;p.vz=(Z-last[1])/DT;p.speed=V;p.r=atan2(sin(yaw-last[2]),cos(yaw-last[2]))/DT}else{p.vx=sin(yaw)*v;p.vz=-cos(yaw)*v}
   last=[X,Z,yaw];p.x=X;p.z=Z;p.yaw=yaw
   t+=DT;sim.step(DT,env)
   for(const q of sim.cars){
    if(!hit&&sim.overlap(q.x,q.z,q.yaw,q,p,.03)){hit=true;r.speed+=hypot(sin(q.yaw)*q.v-p.vx,-cos(q.yaw)*q.v-p.vz)}
    if(abs(q.shift||0)>.3)moved=true
    // Nobody leaves the carriageway, nobody jumps.
    const s=q.path[q.on];if(q.shift&&s.kind==='lane'&&abs(q.shift)>s.w/2-q.width)r.off++
    for(const o of sim.cars)if(o.id<q.id&&sim.overlap(q.x,q.z,q.yaw,q,o,-.1))r.secondary++
   }
   if(hit)break
  }
  r.ms+=performance.now()-started
  r.hit+=hit;r.moved+=moved;r.braked+=sim.care.braked;r.went+=sim.care.went;r.horn+=sim.care.horns
 }
 r.speed=r.speed/max(1,r.hit)*3.6
 return r
}
// Isolate the crossing of the centre line. On the town routes the player
// also cuts across junctions, goes against one-way traffic and can hit
// a different driver altogether. Keep those runs as the mixed case below.
function lineDrive(careful,blocked=false,leftLane=false){
 const rnd=random(4711),r={hit:0,off:0,horn:0,moved:0},base=strip([[0,0],[0,-300]])
 for(let n=0;n<N;n++){
  const w=leftLane?7:5.5+(n%6)*.5,offset=laneOffset(w,leftLane),s={...base,kind:'lane',w,one:leftLane,out:[]}
  if(leftLane)s.side=-1
  const sim=drivers({lanes:[s],rings:[],moves:[],junctions:[]},{seed:n+1,dims:k=>KIND[k],pick:()=>n%4,careful})
  const c=sim.make(s,8,5+rnd()*7),v=(30+rnd()*100)/3.6,meet=1.9+rnd()*.9
  // Leave space for both cars between the kerbs, including the clearance check.
  const room=w/2-offset-c.width,depth=.15+rnd()*min(.6,room-.26)
  const p={x:depth-c.width-1.02,z:c.z-(c.v+v)*meet,vx:0,vz:v,yaw:PI,width:1.02,length:2.38,speed:v,driving:true,level:0}
  const env={x:0,z:-50,flow:0,player:p,obstacles:[],solid:blocked?()=>true:undefined}
  let hit=false,moved=false
  for(let i=0;i<300&&p.z<c.z+6;i++){
   p.z+=v*DT
   if(leftLane)env.player={...p} // traffic.js supplies a fresh snapshot.
   sim.step(DT,env)
   assert(Number.isFinite(c.x+c.z+c.v)&&!c.gone)
   if(abs(c.x)>room)r.off++
   if(abs(c.x)>.01)moved=true
   if(sim.overlap(c.x,c.z,c.yaw,c,p,.03))hit=true
  }
  assert(p.z>=c.z+6)
  r.hit+=hit;r.moved+=moved;r.horn+=sim.care.horns
 }
 return r
}
{
 const b=lineDrive(false),w=lineDrive(true),blocked=lineDrive(true,true)
 console.log('centre line, clear and blocked shoulder',{b,w,blocked})
 assert.equal(b.hit,N)
 assert.equal(w.off,0);assert.equal(blocked.moved,0)
 assert(w.hit<b.hit*.5,'pulls over for somebody who crosses the middle line')
 assert.equal(w.hit,0,'stays out until the player has passed')
 assert(w.horn>0)
 const left=lineDrive(true,false,true)
 assert.equal(left.hit,0,'moves right when a wrong-way driver approaches the left lane from its left')
 assert.equal(left.off,0)
}
const table={}
for(const kind of kinds){
 const without=run(kind,false),w=run(kind,true)
 table[kind]={drives:w.drives,'hit before':without.hit,'hit now':w.hit,'km/h before':+without.speed.toFixed(0),'km/h now':+w.speed.toFixed(0),braked:w.braked,'pulled over':w.moved,'got out':w.went,horns:w.horn}
 assert.equal(w.off,0,kind+': left the carriageway');assert.equal(w.secondary,0,kind+': drove into each other')
 table[kind].w=w;table[kind].b=without
}
console.table(Object.fromEntries(Object.entries(table).map(([k,{w,b,...q}])=>[k,q])))
const {mixed,oncoming,behind,across}=table
assert(mixed.w.hit<mixed.b.hit*.5,'pulls over for somebody who crosses the middle line')
assert(across.w.hit<across.b.hit*.75,'brakes for somebody who crosses')
assert(behind.w.hit<=behind.b.hit,'lets the one from behind pass')
assert(oncoming.w.speed<oncoming.b.speed-3,'brakes before a head-on crash')
assert(kinds.every(k=>table[k].w.horn>0))
{
 // Sensible driving frightens nobody: 40 km/h in the own lane past ten minutes of traffic.
 const [x,z]=places.centar,sim=drivers(graph,{seed:3,dims:k=>KIND[k],pick:g=>g()*4|0,lights:lampFor})
 for(const j of graph.junctions){j.cars.clear();j.asks=[];j.let=null}
 const lane=graph.lanes.filter(l=>l.w>=6&&!l.one&&l.len>90&&hypot(l.x[0]-x,l.z[0]-z)<700).sort((a,b)=>b.len-a.len)[0],env={x:lane.x[0],z:lane.z[0],flow:1.2,player:null,obstacles:[]}
 let t=0,seen=0
 for(let i=0;i<300;i++){t+=DT;sim.step(DT,env)}
 for(let n=0;n<8;n++)for(let u=0;u<lane.len-1;u+=11*DT){
  const [X,Z]=at(lane,u),yaw=dir(lane,u);env.player={x:X,z:Z,yaw,vx:sin(yaw)*11,vz:-cos(yaw)*11,speed:11,width:1.02,length:2.38,driving:true,level:0};t+=DT;sim.step(DT,env)
  for(const c of sim.cars)if(hypot(c.x-X,c.z-Z)<40&&cos(c.yaw-yaw)<0)seen++
 }
 console.log('own lane at 40 km/h: '+seen+' frames beside oncoming cars, horns '+sim.care.horns)
 assert(sim.care.horns<=1,'nobody is afraid of a car in its own lane')
}
console.log('PASS danger: the traffic pulls over, brakes, gets out of the way and sounds the horn')
