// Traffic of the town without the game: lanes, drivers, lights, parking, day plan, people at Bingo.
// node test-traffic.mjs        ten game minutes at both rings and the signal of Bingo
// node test-traffic.mjs all    the same at every place of traffic.mjs
import assert from 'node:assert/strict'
import * as T from 'three'
import {town,places,simulate} from './traffic.mjs'
import {laneGraph,pockets} from './traffic-graph.js'
import {drivers,attachLights,random} from './traffic-sim.js'
import {junctions,controllers,advance,lampFor} from './traffic-lights.js'
import {visits,withYards,YARDS} from './traffic-visits.js'
import {guests,DRIFT} from './traffic-guests.js'
import {flow,meet,shoppers,parkingRate,crowd,crowdNames,presence} from './day-plan.js'
import {parking} from './parking.js'
import {parked as homeCars} from './omega-home-site.js'
import {frame as homeFrame} from './omega-home-data.js'
import {place} from './school-kit.js'
import {masts,toWorld,toLocal,solidsOf} from './bingo-centre.js'
const {hypot,sin,cos,abs,max,min,atan2,PI}=Math
const all=town(),{D,lanes,network}=all,full=process.argv[2]==='all'

// ---- streets ----
for(const [name,seed,rate] of process.argv[2]==="people"?[]:full?Object.keys(places).map(n=>[n,1,1.2]):[['cvijet',2,1.2],['istok',2,1.2],['bingo',2,1]]){
 const r=simulate(all,places[name],{minutes:10,seed,flow:rate})
 assert.equal(r.hits,0,name+': bodies overlap');assert.equal(r.back,0,name+': turned back');assert.equal(r.wrong,0,name+': wrong way');assert.equal(r.red,0,name+': over a red light')
 assert.equal(r.stuck.length,0,name+': stands '+JSON.stringify(r.stuck))
 if(['cvijet','istok','bingo'].includes(name))assert(r.out.every(n=>n>0),name+': no car leaves through one arm '+r.out)
 console.log('PASS',name,'10 minutes, in',r.into.join(' '),'out',r.out.join(' '),'longest wait',r.longest.toFixed(0),'s',r.reason)
}
// ---- parking ----
const mall=parking({scene:new T.Scene(),D,T,ground:()=>1,tex:{},mats:{},chunks:[]})
const cars=[...mall.cars,...mall.municipal.cars,...homeCars.map(([s,t,a])=>[...place(homeFrame,s,t),a-.1954769])].map(([x,z,yaw])=>({x,z,yaw}))
const inside=(p,x,z)=>{let o=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[i],[c,e]=p[j];if(b>z!==e>z&&x<(c-a)*(z-b)/(e-b)+a)o=!o}return o}
const posts=masts.map(m=>toWorld(...m)),blocks=D.blocks.map(([p])=>[p,min(...p.map(q=>q[0])),max(...p.map(q=>q[0])),min(...p.map(q=>q[1])),max(...p.map(q=>q[1]))])
const graph=laneGraph(withYards(lanes),network.rules,{wide:pockets(junctions)}),lights=controllers();attachLights(graph,lights)
const DIM={width:.92,length:2.2,base:2.6}
for(const Y of process.argv[2]==="people"?[]:YARDS){
 let close=blocks,came=0,left=0,busy=null,jumps=0,worst=0
 const solid=(x,z)=>posts.some(m=>hypot(m[0]-x,m[1]-z)<.3)||close.some(([p,a,b,c,d])=>x>a&&x<b&&z>c&&z<d&&inside(p,x,z))
 const sim=drivers(graph,{seed:5,dims:()=>DIM,pick:()=>0,lights:lampFor}),last=new Map()
 for(const l of graph.lanes)l.claim=null;for(const j of graph.junctions){j.cars.clear();j.asks=[];j.let=null}
 const v=visits({solid,parked:()=>cars,onPark:(c,y,b,early)=>{if(y.name===Y.name&&!early)came++;return null}});v.attach(sim,graph,{pick:()=>0,random})
 const y=v.yards.find(q=>q.name===Y.name);assert(y,Y.name+' joined to its street')
 close=blocks.filter(b=>b[1]<y.x+70&&b[2]>y.x-70&&b[3]<y.z+70&&b[4]>y.z-70)
 for(let i=0;i<9;i++)v.step(0,{x:y.x,z:y.z})
 assert(y.spots.length,Y.name+' has a bay a car can reach')
 for(let i=0,t=0;i<600*30;i++){
  t+=1/30;advance(lights,t);const env={x:y.x,z:y.z,flow:1,obstacles:[]};v.step(1/30,env);sim.step(1/30,env)
  if(busy&&y.busy!==busy&&!busy.yard)left++;busy=y.busy
  const list=[...sim.cars,...v.standing()]
  for(const c of list){
   const h=c.yaw+(c.back?PI:0),o=last.get(c.id);if(o&&(hypot(c.x-o[0],c.z-o[1])>.8||abs(atan2(sin(h-o[2]),cos(h-o[2])))>.12))jumps++;last.set(c.id,[c.x,c.z,h])
   if(c.path[c.on].yard===y||c.off)for(const b of cars)assert(!sim.overlap(c.x,c.z,c.yaw,c,{...b,width:.93,length:2.2},-.05),Y.name+' a parked car is touched')
   for(const b of list)if(b.id<c.id)assert(!sim.overlap(c.x,c.z,c.yaw,c,b,-.1),Y.name+' two cars overlap')
   if(!c.done&&!c.off)worst=max(worst,c.still)
  }
 }
 assert.equal(jumps,0,Y.name+' somebody jumps');assert(came>0&&left>0,Y.name+' cars come and go: '+came+' '+left)
 console.log('PASS lot',Y.name,y.spots.length,Y.turn?'turning place':'bays,',came,'came,',left,'left in 10 minutes, longest wait',worst.toFixed(0),'s')
}
// ---- the day ----
for(let h=0;h<24;h+=.25){
 const night=h>=18||h<6?1:0
 for(const n of [flow(h),shoppers(h),meet(h,night),...crowdNames.map(p=>crowd(p,h,night)),...YARDS.map(y=>parkingRate(y.name,h))])assert(Number.isFinite(n)&&n>=0&&n<=1.6)
 assert.equal(meet(h,0),0,'never by day')
}
assert(meet(22,1)===1&&meet(12,1)===0&&meet(3,1)===0)
{
 // One member, seen all the time: it does not come or go in the picture, a jump of the clock does it.
 let n=0;const p=presence(1),change=()=>n++
 p.step(.02,12,0,()=>true,change);assert.equal(p.count(),0)
 for(let h=12;h<21;h+=.002)p.step(.02,h,h>18?1:0,()=>true,change);assert.equal(p.count(),0,'not while it is watched')
 p.step(.02,21,1,()=>false,change);assert.equal(p.count(),1)
 for(let i=0;i<99;i++)p.step(.02,21,1,()=>false,change);assert.equal(n,1)
 p.step(.02,12,0,()=>true,change);assert.equal(p.count(),0,'gone with the jump of the clock')
}
// ---- people on the forecourt ----
{
 const walls=solidsOf().map(p=>p.map(q=>toWorld(...q))),lot=mall.cars.map(([x,z,yaw])=>({x,z,yaw}))
 const solid=(x,z)=>{const [u,v]=toLocal(x,z);return v<.2&&u>8.9||walls.some(p=>inside(p,x,z))||posts.some(m=>hypot(m[0]-x,m[1]-z)<.3)}
 const g=guests({solid,parked:()=>lot,bays:YARDS[0].bays}),[x,z]=toWorld(5,30),last=new Map()
 let most=0,ids=new Set(),day=0
 const run=(hour,night,seconds)=>{for(let i=0;i<seconds*30;i++){g.step(1/30,{x,z,hour,night,seen:()=>true,cars:[]});most=max(most,g.people.length)
  for(const a of g.people){ids.add(a.id);const o=last.get(a.id);assert(Number.isFinite(a.x+a.z+a.turn+a.gait));if(o)assert(hypot(a.x-o[0],a.z-o[1])<.2,'nobody jumps');last.set(a.id,[a.x,a.z])
   for(const c of lot){const p=a.x-c.x,q=a.z-c.z;assert(!(abs(p*sin(c.yaw)-q*cos(c.yaw))<2.1&&abs(p*cos(c.yaw)+q*sin(c.yaw))<.85),'walks through a car')}
   const [u,v]=toLocal(a.x,a.z);assert(((u-DRIFT.u)/(DRIFT.a+2))**2+((v-DRIFT.v)/(DRIFT.b+2))**2>1,'in the path of the drifting car')}}}
 run(12,0,200);assert.equal(g.spectators(),0);assert(most>=3);day=ids.size
 run(22,1,120);assert.equal(g.spectators(),26);assert.equal(g.groups.length,0,'the shop is closed')
 const cheers=g.people.filter(a=>a.gesture).length
 run(12,0,60);assert.equal(g.spectators(),0,'gone by day')
 // Someone arrives by car, shops and comes back to it.
 const b=YARDS[0].bays[0],back=g.arrive({id:5,x:b.x,z:b.z,yaw:b.yaw},{name:'bingo'},b,false,12);assert(back&&!back())
 for(let i=0;i<600*10&&!back();i++)g.step(1/20,{x,z,hour:12,night:0,seen:()=>true,cars:[]})
 assert(back(),'the people come back to their car')
 console.log('PASS day plan, no meet and no drifting by day;',day,'shoppers in 200 s at noon, 26 spectators at 22:00,',cheers,'with a gesture, back at the car')
}
