// The real crowd on the real streets and a driver without any manners: the main street, its side streets,
// zebras and pavements at 30 to 160 km/h, never braking. Who stood in the way is counted, and who was hit.
//   node test-pedestrian-drive.mjs        VERBOSE=1 prints everybody who was hit
import assert from 'node:assert/strict'
import * as T from 'three'
import {readFileSync} from 'node:fs'
globalThis.createImageBitmap=async()=>({close(){}})
const {rigs,load,settle}=await import('./people/files.mjs')
const {walkers}=await import('./crowd.js'),{holds}=await import('./people-bags.js'),{streetPeople}=await import('./street-people.js')
const D=JSON.parse(readFileSync('../Assets/Street/world.json')),{hypot,sin,cos,abs,max,min,floor}=Math
const path=(pts,w)=>{
 let total=0;const seg=[]
 for(let i=1;i<pts.length;i++){const [x,z]=pts[i-1],[a,b]=pts[i],len=hypot(a-x,b-z);if(len<.05)continue;seg.push({x,z,dx:(a-x)/len,dz:(b-z)/len,len,start:total});total+=len}
 return {total,w,seg,sample(u,s=0,out=[0,0,0]){u=max(0,min(total,u));const e=seg.find(e=>e.start+e.len>=u)||seg.at(-1);out[0]=e.x+(u-e.start)*e.dx-s*e.dz;out[1]=e.z+(u-e.start)*e.dz+s*e.dx;out[2]=Math.atan2(e.dx,-e.dz);return out}}
}
// Distance to the edge of the nearest carriageway from a grid of segments.
const cells=new Map(),key=(x,z)=>floor(x/24)*8192+floor(z/24)
for(const [kind,w,p,,bridge] of D.roads)if(kind==='road'&&!bridge)for(let i=1;i<p.length;i++){
 const [x,z]=p[i-1],[a,b]=p[i],l=hypot(a-x,b-z)
 for(let d=0;d<=l+12;d+=12){const u=min(d,l),I=floor((x+(a-x)*u/(l||1))/24),J=floor((z+(b-z)*u/(l||1))/24)
  for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){const c=(I+j)*8192+J+k;if(!cells.has(c))cells.set(c,new Set());cells.get(c).add([x,z,(a-x)/(l||1),(b-z)/(l||1),l,w].join())}}
}
for(const [k,s] of cells)cells.set(k,[...s].map(v=>v.split(',').map(Number)))
const edge=(x,z)=>{let best=99;for(const [a,b,dx,dz,l,w] of cells.get(key(x,z))||[]){const u=max(0,min(l,(x-a)*dx+(z-b)*dz));best=min(best,hypot(a+u*dx-x,b+u*dz-z)-w/2)}return best}
const wall=(x,z)=>x>30&&x<44&&z>-260&&z<-228||hypot(x+30,z+330)<1.4
const parked=[];for(let k=0;k<40;k++)parked.push([-4+k*3.1+4.6*sin(k),-315+k*7.7])
const nearCar=(x,z)=>parked.some(([a,b])=>hypot(a-x,b-z)<1.5)
const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,1.7,.1,2000)
const neighbours=streetPeople(scene,null,rigs(),null,7,{load})
const car={x:9e3,z:9e3,yaw:0,speed:0,u:0,v:0,r:0,airLift:0,spec:{width:1.02,length:2.38}},traffic=[],crossers=[],struck=[]
scene.userData.clockMinutes=17*60
const crowd=walkers({inSight:()=>true,scene,D:{roads:D.roads},neighbours,cam,ground:()=>0,footHeight:()=>.15,walkable:(x,z)=>{const e=edge(x,z);return e>.05&&e<3.4},schools:[[170,-60]],blocked:wall,pole:()=>false,
 lane:(x,z)=>edge(x,z)<=0,span:null,nearCar,path,offence:e=>struck.push(e),car,liftGetter:()=>0,road:()=>.125,traffic,crossers})
// Streets near the centre with people on them, longest first.
const streets=D.roads.filter(([k,w,p,,b])=>k==='road'&&!b&&w>=4.8&&p.some(([x,z])=>hypot(x-20,z+150)<330)).map(([k,w,p])=>path(p,w)).filter(r=>r.total>70).sort((a,b)=>b.total-a.total).slice(0,16)
const DT=1/60,said=[],seenIn=new Set();let passes=0,threatened=0,children=0,clock=0,ms=0,frames=0,most=0,talkers=0
const last=crowd.acts.speak
const PASSES=+process.env.N||64
for(let n=0;n<PASSES;n++){
 const r=streets[n%streets.length],kmh=[30,50,70,90,110,130,160][n%7],v=kmh/3.6,mount=n%4===3
 // Its own lane, the middle, or half on the pavement.
 const off=mount?r.w/2+.9:n%4===1?0:r.w/4,from=max(0,(r.total-v*7)/2),q=[0,0,0],q2=[0,0,0]
 r.sample(from,off,q)
 // The town around is awake before he comes.
 for(let f=0;f<100;f++){crowd.tick(DT,q[0]-sin(q[2])*60,q[1]+cos(q[2])*60,q[2],false,false,0);if(n<4)await settle()}
 // A car without a road sense but with a steering wheel: it follows the line with 0.9 g at most.
 let yaw=q[2];car.x=q[0]-sin(yaw)*1.5*v;car.z=q[1]+cos(yaw)*1.5*v
 const hitNow=struck.length,close=new Set(),trace=new Map()
 for(let u=from-1.5*v;u<min(r.total,from+7*v);u+=v*DT){
  const ahead=max(6,v*.65);r.sample(max(0,u+ahead),off,q)
  const ex=q[0]-car.x,ez=q[1]-car.z,err=Math.atan2(ex,-ez)-yaw,rate=max(-9/v,min(9/v,2*v*sin(err)/max(4,hypot(ex,ez))));yaw+=rate*DT
  car.x+=sin(yaw)*v*DT;car.z-=cos(yaw)*v*DT
  Object.assign(car,{yaw,speed:v,u:v,r:rate})
  const t=performance.now();crowd.tick(DT,car.x,car.z,yaw,true,false,v);ms+=performance.now()-t;frames++;clock+=DT
  for(const a of crowd.shown){
   const x=a.x-car.x,z=a.z-car.z,ahead=x*sin(yaw)-z*cos(yaw),side=abs(x*cos(yaw)+z*sin(yaw))
   if(ahead>0&&ahead<v*1.6&&side<1.5)close.add(a)
   if(process.env.VERBOSE&&hypot(x,z)<v*2.4){let l=trace.get(a);if(!l)trace.set(a,l=[]);if(frames%8===0){l.push([(hypot(x,z)/v).toFixed(2),'s',ahead.toFixed(1),(x*cos(yaw)+z*sin(yaw)).toFixed(2),'r'+car.r.toFixed(2),(a.act?.mode||'-')+(a.wary>crowd.acts.time?'!':''),a.act?.goal?hypot(a.act.goal.x-a.x,a.act.goal.z-a.z).toFixed(1)+'@'+(a.act.goal.v||0).toFixed(1):'',a.act?.stuck?.toFixed(1)||'','eta',crowd.acts.last?.get(a)??''].join(' '));if(l.length>14)l.shift()}}
   if(a.speaking&&ahead>0&&ahead<v*1.2&&side<1.3&&(a.dangerUntil>0)&&a.line&&!/^(Auto!|Pazi!|Skloni se!|Bježi!)$/.test(a.line)&&a.sayUntil>0)talkers++
   if((a.child||a.school||a.part==='pupil')&&abs(ahead)<2.38&&side<1.02)children++
   if(a.act?.goal&&a.act.mode==='aside')seenIn.add(a)
  }
  most=max(most,crowd.acts.all.length)
 }
 passes++;threatened+=close.size
 if(process.env.VERBOSE)for(const e of struck.slice(hitNow)){
  const a=e.actor||[...trace.keys()].sort((a,b)=>hypot(a.x-e.x,a.z-e.z)-hypot(b.x-e.x,b.z-e.z))[0]
  console.log('hit',n,kmh,'km/h',mount?'pavement':'road',e.x.toFixed(1),e.z.toFixed(1),a&&a.id+' '+(a.escort?'company':a.known||'walk')+(a.elder?' elder':''));if(process.env.VERBOSE>1&&a)for(const t of trace.get(a)||[])console.log('     ',t)
 }
 crowd.acts.reset()
}
console.log(passes+' drives, '+threatened+' people in the way, '+seenIn.size+' jumped or ran, '+struck.length+' hit, children touched '+children+' frames, at once '+most+', '+(ms/frames).toFixed(2)+' ms a frame')
assert(threatened>40,'the test drives past nobody')
assert(struck.length<=threatened*.03,'too many hit')
assert.equal(children,0,'a child under the car');assert.equal(talkers,0,'polite words in front of the car')
console.log('PASS drive: people of the real crowd get out of the way')
