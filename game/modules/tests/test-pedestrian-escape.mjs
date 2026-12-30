// Thousands of near misses: does anybody get run over who had a way out?
//   node test-pedestrian-escape.mjs            20 to 160 km/h, straight and bent, road and pavement
//   N=20000 SEED=5 VERBOSE=1 node test-pedestrian-escape.mjs
// The car drives its own way and never brakes for anybody. For every case a second person with the same
// legs and half a second of thinking tries 48 straight ways against the REAL way of the car. When one
// of them lives (or stays where he is and lives), an escape existed. Whoever is hit all the same is a fault.
import assert from 'node:assert/strict'
import {streetActs} from './street-acts.js'
import {course,arrival,escape,track,meeting} from './pedestrian-risk.js'
const {sin,cos,abs,min,max,hypot,PI,atan2,exp}=Math
const N=+process.env.N||6000,HZ=60,DT=1/HZ
let seed=+process.env.SEED||11
const rnd=()=>{seed=seed*16807%2147483647;return seed/2147483647}
const between=(a,b)=>a+(b-a)*rnd()
// ---- geometry of the prediction ----
{
 const c=course({x:0,z:0,yaw:0,speed:20,r:.4}),R=50
 for(const a of [.2,.6,1.1]){const p=track(c,R-R*cos(a),-R*sin(a));assert(abs(p.s-R*a)<1e-6&&abs(p.w)<1e-6,'arc to the right')}
 const l=course({x:0,z:0,yaw:0,speed:20,r:-.4}),q=track(l,-(R-R*cos(.7)),-R*sin(.7));assert(abs(q.s-35)<1e-6&&abs(q.w)<1e-6,'arc to the left')
 assert.equal(arrival(c,0,-45,.4),Infinity,'straight on is where the bent way does not go')
 assert(arrival(c,R-R*cos(.8),-R*sin(.8),.4)<2,'round the bend is where it goes')
 assert.equal(arrival(course({x:0,z:0,yaw:0,speed:15,slow:7}),0,-30),Infinity,'a braking car that stands before me')
 assert(arrival(course({x:0,z:0,yaw:0,speed:15,slow:7}),0,-14)>.75,'braking gives time')
 assert(meeting(course({x:0,z:60,yaw:0,speed:25}),4,0,-1.3,0)<Infinity,'walks into the way of the car')
 assert.equal(meeting(course({x:0,z:60,yaw:0,speed:25}),4,0,1.3,0),Infinity,'walks away from it')
}
// ---- one case ----
const cars={L:2.38,W:1.02}
function world(kind){
 // The street runs along z through the place of the person; width 7 m, pavements 2.6 m, then a fence or open ground.
 const half=3.5,fence=rnd()<.55?half+between(1.6,3.2):40,poles=[]
 for(let k=0;k<7;k++){const side=rnd()<.5?-1:1;poles.push([side*between(half+.3,half+2.2),between(-9,9),between(.12,.4)])}
 if(rnd()<.35){const side=rnd()<.5?-1:1;for(let k=0;k<2;k++)poles.push([side*(half-1),between(3,9)*(k?1:-1),1.1])}
 return {half,fence,lane:x=>abs(x)<half,wall:(x,z)=>abs(x)>fence||poles.some(([a,b,r])=>(x-a)**2+(z-b)**2<(r+.22)**2)}
}
const hitBy=(c,x,z)=>{const s=sin(c.yaw),k=cos(c.yaw),u=x-c.x,v=z-c.z;return abs(u*s-v*k)<cars.L+.22&&abs(u*k+v*s)<cars.W+.22}
// The whole way of the car, one state per frame.
function drive(v,eta,aim,bend,turnAt){
 // Backwards from the place it is aimed at, so that it really arrives there.
 const n=Math.ceil((eta+2.2)*HZ),list=new Array(n)
 const at=Math.round(eta*HZ);let {x,z,yaw}=aim
 const rate=i=>i<turnAt*HZ?0:bend*v
 list[at]={x,z,yaw,r:rate(at)}
 for(let i=at;i>0;i--){const r=rate(i-1);const m=yaw-r*DT/2;x-=sin(m)*v*DT;z+=cos(m)*v*DT;yaw-=r*DT;list[i-1]={x,z,yaw,r}}
 ;({x,z,yaw}=aim)
 for(let i=at;i<n-1;i++){const r=rate(i),m=yaw+r*DT/2;x+=sin(m)*v*DT;z-=cos(m)*v*DT;yaw+=r*DT;list[i+1]={x,z,yaw,r:rate(i+1)}}
 return list
}
function lives(w,way,from,x,z,V){
 // Half a second until the feet move, then a human start.
 const ok=(head)=>{
  let d=0
  for(let i=from;i<way.length;i++){
   const t=(i-from)*DT-.5,D=t>0&&head!==null?V*(t-.2*(1-exp(-t/.2))):0
   const X=x+(head===null?0:sin(head)*D),Z=z-(head===null?0:cos(head)*D)
   if(D>d+.05){if(D<7&&w.wall(X,Z))return false;d=D}
   if(D>7)return true
   if(hitBy(way[i],X,Z))return false
  }
  return true
 }
 if(ok(null))return 'stand'
 for(let k=0;k<48;k++)if(ok(k*PI/24))return 'run'
 return ''
}
const sum={n:0,escapable:0,hit:0,lost:0,walkedIn:0,child:0,polite:0,cries:0,words:0,ran:0,stepped:0,held:0},by={}
const faults=[]
let worst=0,time=0
for(let n=0;n<N;n++){
 const w=world(),kmh=[20,30,40,50,60,80,100,120,140,160][n%10],v=kmh/3.6,where=n%3?'road':'pavement',shape=['straight','bend','late'][Math.floor(n/3)%3]
 const who=rnd()<.15?'elder':rnd()<.17?'child':'adult'
 let x,z=0,tries=0;do{x=where==='road'?between(-w.half+.2,w.half-.2):(rnd()<.5?-1:1)*between(w.half+.15,min(w.fence-.3,w.half+2.4));z=between(-2,2)}while(w.wall(x,z)&&tries++<50)
 if(w.wall(x,z))continue
 // Where the car passes: right at the person, or up to three metres beside.
 const off=between(-2.6,2.6),bend=shape==='straight'?0:(rnd()<.5?-1:1)*between(.15,.85)*min(9/(v*v),1/9),slant=where==='pavement'?between(-.3,.3):between(-.12,.12)
 const flip=rnd()<.5?PI:0,eta=between(3.2,4.6),turnAt=shape==='late'?eta-between(.5,1.7):0
 const walking=rnd()<.6,wx=walking?(where==='road'?(rnd()<.5?-1:1)*1.3:-Math.sign(x)*1.3):0,wz=walking&&rnd()<.3?1.2:0
 const aim={x:x+wx*eta*rnd()+off*cos(slant+flip),z,yaw:slant+flip}
 const way=drive(v,eta,aim,bend,turnAt)
 const a={id:n+1,x,z,y:0,turn:rnd()*2*PI,speed:1.3,pace:1,gait:0,anim:0,elder:who==='elder',child:who==='child',female:rnd()<.5,vx:0,vz:0}
 let polite=0,danger=false
 const acts=streetActs({wall:w.wall,lane:w.lane,floor:()=>0,rng:rnd,loud:(b,line)=>{if(line.situation==='cry')sum.cries++;else{sum.words++;if(danger)polite++}}})
 acts.me.driving=true
 const car={x:0,z:0,yaw:0,speed:v,u:v,v:0,r:0,width:cars.W,length:cars.L},list=[a]
 let hit=false,first=-1,start={x,z},open='',mode=''
 const t0=performance.now()
 for(let i=0;i<way.length;i++){
  Object.assign(car,way[i])
  acts.me.x=car.x;acts.me.z=car.z
  if(!a.act){
   // The walk of crowd.js in short: on his way, unless told to wait.
   const hold=a.wary>acts.time;if(hold)sum.held+=!a.told,a.told=true
   a.pace+=((hold?0:1)-a.pace)*(1-exp(-DT*14))
   const X=a.x+wx*a.pace*DT,Z=a.z+wz*a.pace*DT;if(!w.wall(X,Z)){a.x=X;a.z=Z;a.vx=wx;a.vz=wz}else a.vx=a.vz=0
   if(hypot(wx,wz)>.1&&a.pace>.2)a.turn=atan2(wx,-wz)
  }
  acts.dodge(list,car)
  const risk=acts.threat(a);danger=risk<2
  if(first<0&&(a.act||a.wary>acts.time||i>=(turnAt||eta-2.6)*HZ)){first=i;start={x:a.x,z:a.z}}
  if(a.act?.mode&&a.act.mode!=='back')mode=mode||(a.act.backward?'step':'run')
  acts.tick(DT,list)
  if(+process.env.CASE===n&&i%6===0)console.log((i*DT).toFixed(2),'car',car.x.toFixed(1),car.z.toFixed(1),car.yaw.toFixed(2),'r',car.r.toFixed(2),'a',a.x.toFixed(2),a.z.toFixed(2),'eta',risk.toFixed(2),a.act?.mode||'-',a.act?.goal?[a.act.goal.x,a.act.goal.z,a.act.goal.v].map(q=>q.toFixed(2)).join():'','stuck',a.act?.stuck?.toFixed(2),'wary',a.wary>acts.time)
  if(hitBy(car,a.x,a.z)){hit=true;break}
 }
 time+=performance.now()-t0
 sum.n++;sum.polite+=polite
 if(mode==='step')sum.stepped++;else if(mode)sum.ran++
 const V=who==='child'?5.3:who==='elder'?3.4:4.7
 // Could anybody have known? For a late turn the clock starts with the turn.
 const known=Math.max(0,Math.round((shape==='late'?turnAt:max(0,eta-2.7))*HZ))
 if(first<0)first=known
 open=lives(w,way,Math.min(first,known)<known?known:first,start.x,start.z,V)
 const key=where+' '+shape,row=by[key]||(by[key]={n:0,escapable:0,hit:0,lost:0});row.n++
 if(open){sum.escapable++;row.escapable++;if(hit){sum.hit++;row.hit++;if(open==='stand')sum.walkedIn++;if(who==='child')sum.child++;faults.push({n,kmh,where,shape,who,open,x:+start.x.toFixed(2),walking:[wx,wz],end:[+a.x.toFixed(2),+a.z.toFixed(2)],mode,off:+off.toFixed(2),fence:+w.fence.toFixed(1)})}}
 else if(hit){sum.lost++;row.lost++}
}
console.table(by)
console.log(sum,'mean',(time/N).toFixed(2),'ms a case')
if(process.env.VERBOSE)for(const f of faults.slice(0,25))console.log(JSON.stringify(f))
const share=sum.hit/sum.escapable
console.log('hit although an escape existed:',(share*100).toFixed(2)+' %, of whom standing still would have saved:',sum.walkedIn)
assert(share<.004,'people are run over who had a way out')
assert(sum.walkedIn<=sum.escapable*.0015,'people run INTO the car')
assert.equal(sum.polite,0,'somebody made conversation with the car coming')
// Random traffic starts 3.2 to 4.6 seconds out. Reproduce the separate
// emergency case of a car first visible only 11 metres away at 72 km/h.
function sudden(obstacle,hz){
 const a={id:1,x:3.25,z:0,y:0,turn:PI/2,speed:1.3,pace:1,gait:0,anim:0,vx:0,vz:0}
 const acts=streetActs({wall:obstacle,lane:x=>abs(x)<3.5,floor:()=>0,rng:()=>.5})
 acts.me.driving=true
 const car={x:3.1,z:11,yaw:0,speed:20,u:20,v:0,r:0,width:1.02,length:2.38}
 for(let i=0;i<hz*.8;i++){
  acts.dodge([a],car)
  if(!i){
   assert.equal(a.act?.mode,'aside')
   const g=a.act.goal
   assert((g.x-a.x)/hypot(g.x-a.x,g.z-a.z)>.75,'first move must carry the person off the lane')
  }
  const x=a.x
  acts.tick(1/hz,[a]);car.z-=20/hz
  assert(a.x>=x&&a.x-x<5.7/hz,'turned back or teleported')
  assert(!obstacle(a.x,a.z),'ran through the wall')
  assert(!hitBy(car,a.x,a.z),'failed to clear the approaching car')
 }
 return a.x
}
for(const hz of [30,60,144]){
 assert(sudden(()=>false,hz)>5.7,'did not reach the open pavement')
 const stop=sudden(x=>x>5.26&&x<5.7,hz)
 assert(stop<=5.26&&stop>4.34,'did not stop safely between car and wall')
}
{
 const acts=streetActs({wall:()=>false,lane:()=>true,floor:()=>0})
 const a={x:0,z:0,y:0,id:1,turn:0,speed:1.3}
 const bridge={x:0,z:11,yaw:0,speed:20,y:5}
 acts.dodge([a],bridge)
 assert(!a.act&&!acts.walksInto(a,0,-1),'bridge traffic stopped a pedestrian below')
 const bus={x:4,z:24,yaw:0,speed:10,length:6}
 a.vx=1.5;a.vz=0
 acts.dodge([a],bus);assert(a.wary>acts.time)
 a.vx=0
 for(let i=0;i<28;i++){
  bus.z=24-i
  acts.dodge([a],[bridge,bus]);acts.tick(.1,[a])
  assert(a.wary>acts.time,'stepped off kerb before rear of bus cleared')
 }
 bus.z=-12
 for(let i=0;i<10;i++){acts.dodge([a],[bridge,bus]);acts.tick(.1,[a])}
 assert(a.wary<=acts.time,'held after the bus had gone')
}
assert(sum.ran>N*.2&&sum.stepped>N*.01&&sum.held>N*.05,'every kind of answer occurs')
console.log('PASS escape thresholds, emergency sidestep, bridge and rear clearance')
