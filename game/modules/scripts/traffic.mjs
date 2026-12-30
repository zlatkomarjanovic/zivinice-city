// Simulation of the town traffic without the game: the same lanes, lights and drivers.
//
//   node traffic.mjs                      ten minutes at both roundabouts and the main junctions
//   node traffic.mjs cvijet,bingo 10 3    places, minutes, seed
//   FLOW=2 node traffic.mjs bingo         more cars than usual
//   FEET=1 node traffic.mjs centar        people cross the zebras as crowd.js lets them
//
// Counted: bodies that overlap by more than 10 cm (the rectangles have sharp corners, cars do not,
// a corner that passes closer is a graze), turns back on the same street, driving against a lane or a ring,
// stop lines crossed at red, flow through every arm, and the longest wait with its reason.
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {fitRoads} from './road-overrides.js'
import {connections} from './mobility.js'
import {laneGraph,laneOffset,pockets,at,dir} from './traffic-graph.js'
import {drivers,attachLights,attachCrossings,random} from './traffic-sim.js'
import {junctions,controllers,advance,lampFor,cycle} from './traffic-lights.js'
import {crossings} from './alije-roads.js'
import {point} from './alije-data.js'
const {sin,cos,abs,hypot,max,min,atan2}=Math

const data=n=>JSON.parse(readFileSync(new URL('../Assets/Street/'+n+'.json',import.meta.url),'utf8'))
// The service lane behind the booms of the Monte lot is no public street (monte-parking.js).
const service=([kind,width,pts])=>kind==='road'&&width===5&&pts.some(([x,z])=>hypot(x-7.78,z+374.02)<.3)
export function town(){
 const D=data('world'),network=data('network')
 fitRoads(D,{network,walkData:data('sidewalks'),housingData:data('homes')})
 const lanes=connections(D,network).map(r=>service(r)?['parking',...r.slice(1)]:r)
 const graph=laneGraph(lanes,network.rules,{wide:pockets(junctions)}),lights=controllers()
 attachLights(graph,lights)
 return {D,network,lanes,graph,lights}
}
export const places={cvijet:[-497,-689],istok:[2247,1302],bingo:[-582,-1029],rudarska:[590,613],toplicka:[602,814],pase:[183,106],sedam:[20,-238],centar:[78,-87],jug:[-500,-400]}
// Half sizes of the models in the fleet, small car to city bus.
// Zebras near a place: those of the main street, and one on every arm of a ring. Everybody waits
// at the kerb while a car is close, walks after that, and is an obstacle as in crowd.js.
function feetAt(graph,x,z,seed){
 const rnd=random(seed+99),list=[],add=(X,Z,dx,dz,half,bend=false)=>{if(hypot(X-x,Z-z)<170)for(let k=0;k<2;k++)list.push({X,Z,bend,dx:dx*(k?-1:1),dz:dz*(k?-1:1),half,s:-half,pause:k*9+rnd()*20,waited:0,width:.35,length:.35,vx:0,vz:0})}
 for(const c of crossings){const p=point(c.metres);add(p.x,p.z,-p.dz,p.dx,4.6)}
 for(const r of graph.rings)for(const j of graph.junctions)if(j.ring===r)for(const l of j.ins){
  const [X,Z]=at(l,max(1,l.stop-6.6)),a=dir(l,max(1,l.stop-6.6)),off=l.back?laneOffset(l.w,false):0
  add(X-cos(a)*off,Z-sin(a)*off,cos(a),sin(a),l.w/2+.6,true)
 }
 attachCrossings(graph,list.filter((p,i)=>i%2===0).map(p=>({x:p.X,z:p.Z,dx:p.dx,dz:p.dz,half:p.half})))
 const crossers=[]
 return {crossers,list,step(dt,cars){
  crossers.length=0
  for(const p of list){
   if((p.pause-=dt)>0)continue
   // In the bend of a ring people look at where a car will go, not where its bonnet points.
   if(p.bend)for(const c of cars)c.toZebra=c.path.flatMap((s,i)=>(s.zebras||[]).filter(q=>hypot(q.x-p.X,q.z-p.Z)<p.half).map(q=>c.from[i]+q.u-c.u-c.length)).find(d=>d>-2*c.length-1)
   const comes=()=>cars.some(c=>{if(p.bend){const d=c.toZebra;return d!==undefined&&(d<1&&c.v>.05||c.v>.6&&d<1.5+c.v*c.v/5+c.v)}const vx=sin(c.yaw)*c.v,vz=-cos(c.yaw)*c.v,ex=p.X-c.x,ez=p.Z-c.z,d=hypot(ex,ez),v=c.v
    if(d>42||v<1.1||(vx*ex+vz*ez)/(v*(d||1))<.72)return false
    return p.waited>4?d-3<v*v/6+1.4:(d-2.5)/v<3.4})
   // Nobody walks into the side of a car that stands or passes in front of him.
   const near=s=>{const X=p.X+p.dx*s,Z=p.Z+p.dz*s;return cars.some(c=>{const ex=X-c.x,ez=Z-c.z,k=cos(c.yaw),q=sin(c.yaw);return abs(ex*q-ez*k)<c.length+.55&&abs(ex*k+ez*q)<c.width+.55})},wall=()=>near(p.s+1.25*dt)&&(!near(p.s)||p.s>-p.half&&near(p.s+.3))
   if(p.s<=-p.half&&comes()||wall())p.waited+=dt
   else{p.s+=1.25*dt;p.waited=0;p.done=(p.done||0)+(p.s>p.half?1:0)}
   p.yaw=atan2(p.dx,-p.dz);p.x=p.X+p.dx*p.s;p.z=p.Z+p.dz*p.s
   if(p.s>p.half){p.s=-p.half;p.dx*=-1;p.dz*=-1;p.pause=6+rnd()*22;continue}
   if(p.s>-p.half||p.waited>1.5)crossers.push(p)
  }
 }}
}
const KIND=[{width:.88,length:2.1,base:2.55},{width:.92,length:2.35,base:2.7},{width:.95,length:2.2,base:2.65},{width:1,length:2.7,base:3.2},{width:1.12,length:3.4,base:4}]
export function simulate({graph,lights},[x,z],{minutes=10,seed=7,flow=1,dt=1/30,each,feet=false}={}){
 let t=0
 const pass=new Map(),r={hits:0,graze:0,back:0,wrong:0,red:0,longest:0,reason:'',stuck:[],peak:0,freed:0,struck:0,crossed:0}
 const sim=drivers(graph,{seed,dims:k=>KIND[k],pick:(rnd,l)=>l.w>=6&&rnd()<.05?4:rnd()*4|0,lights:lampFor,
  log:{pass(c,m){pass.set(m,(pass.get(m)||0)+1)}}})
 const over=new Map(),people=feet?feetAt(graph,x,z,seed):null,obstacles=people?[people.crossers]:[]
 for(let i=0;i<minutes*60/dt;i++){
  t+=dt;advance(lights,t);people?.step(dt,sim.cars);sim.step(dt,{x,z,flow,obstacles});each?.(sim,t)
  r.peak=max(r.peak,sim.cars.length)
  for(let a=0;a<sim.cars.length;a++){
   const c=sim.cars[a],s=c.path[c.on],u=c.u-c.from[c.on]
   if(people&&c.v>.3)for(const p of people.crossers)if(sim.overlap(c.x,c.z,c.yaw,c,p)&&p.s>.3-p.half){r.struck++;if(process.env.DEBUG&&!p.told){p.told=1;console.log('struck t',t.toFixed(1),'car',c.id,c.x.toFixed(1),c.z.toFixed(1),'v',c.v.toFixed(1),'a',c.a.toFixed(1),c.cause,'person s',p.s.toFixed(1),'half',p.half,'ahead',((p.x-c.x)*sin(c.yaw)-(p.z-c.z)*cos(c.yaw)).toFixed(1),'len',c.length,'waited',p.waited.toFixed(1),s.kind)}}
   for(let b=0;b<a;b++)if(sim.overlap(c.x,c.z,c.yaw,c,sim.cars[b]))sim.overlap(c.x,c.z,c.yaw,c,sim.cars[b],-.1)?(process.env.DEBUG&&!r.hits&&console.log('hit',t.toFixed(1),[c,sim.cars[b]].map(q=>[q.id,q.type,q.x.toFixed(1),q.z.toFixed(1),q.yaw.toFixed(2),q.v.toFixed(1),q.cause,q.why,q.still.toFixed(0),q.path[q.on].kind].join(' ')).join(' | ')),r.hits++):r.graze++
   if(cos(c.yaw-dir(s,u))<.5)r.wrong++
   if(s.ring){const {c:m}=s.ring,X=c.x-m[0],Z=c.z-m[1];if(hypot(X,Z)<s.ring.r+3&&X*-cos(c.yaw)-Z*sin(c.yaw)>0)r.wrong++}
   // The street just left, driven again the other way without a turn in between.
   for(let k=0;k+2<c.path.length;k+=1)if(c.path[k].kind==='lane'&&c.path[k+2].link===c.path[k].link&&c.path[k+2].back!==c.path[k].back&&!c.path[k+1].ring&&!c.turned){c.turned=1;r.back++}
   // Front over the line while the lamp was red the whole last half second.
   const on=s.kind==='lane'&&s.light?s:null,front=on?u+c.length-on.stop:-9,was=over.get(c)??-9
   const m=c.path[c.on+1]
   if(on&&m&&was<0&&front>=0&&front<2&&lampFor(on,m)===0&&c.v>.3)r.red++
   over.set(c,front)
   if(c.still<.1)c.red=0;else if(c.why==='red')c.red=1;else if(c.lead?.red)c.red=1
   if(!c.done&&c.still>r.longest){let q=c,n=0;while(q.lead?.path&&n++<20)q=q.lead;r.longest=c.still;const why=c.red||q.why==='red'||q.cause==='red'?'red light':q.why||q.cause;c.reason=why&&why!=='car'?why:c.reason;r.reason=c.reason||'queue'}
   if(!c.done&&c.still>2*cycle(true)*(c.red?1.25:1)&&!c.told){c.told=1;r.stuck.push([Math.round(t),c.id,Math.round(c.x),Math.round(c.z),c.cause,c.why])}
  }
 }
 r.freed=sim.stats.freed;if(people)r.crossed=people.list.reduce((n,p)=>n+(p.done||0),0)
 const j=graph.junctions.filter(j=>!j.free&&(j.ring||j.busy)).sort((a,b)=>hypot(a.p[0]-x,a.p[1]-z)-hypot(b.p[0]-x,b.p[1]-z))[0]
 const sum=f=>j.moves.filter(f).reduce((s,m)=>s+(pass.get(m)||0),0)
 r.ring=!!j.ring;r.into=j.ins.map(l=>sum(m=>m.from===l));r.out=j.outs.map(l=>sum(m=>m.to===l))
 // Leave the graph as it was for the next run.
 for(const j of graph.junctions){j.cars.clear();j.asks=[];j.let=null}for(const l of graph.lanes)l.claim=null
 return r
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const all=town(),[,,names,minutes=10,seed=7]=process.argv
 for(const name of names?names.split(','):Object.keys(places)){
  const s=performance.now(),r=simulate(all,places[name],{minutes:+minutes,seed:+seed,flow:+(process.env.FLOW||1),feet:!!process.env.FEET})
  console.log(name.padEnd(9),'collisions',r.hits,'grazes',r.graze,'turned back',r.back,'wrong way',r.wrong,'red run',r.red,'| in',r.into.join(' '),'out',r.out.join(' '),'| longest wait',r.longest.toFixed(0)+' s ('+r.reason+')','stuck',r.stuck.length,r.stuck.length?JSON.stringify(r.stuck.slice(0,3)):'','cars',r.peak,...process.env.FEET?['people over',r.crossed,'hit',r.struck]:[],((performance.now()-s)/1000).toFixed(1)+' s')
 }
}
