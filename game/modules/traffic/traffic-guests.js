// People who belong to the cars on the forecourt of Bingo: shoppers between the two doors and
// their cars by day, and after dark the ring of spectators around the car meet. The people of the
// town (crowd.js) stay as they are. The figures are drawn by the same cast: this module only adds
// its people to the list of those on the screen. No three here, Node runs it too.
//
// Ways: a grid of half metres over the forecourt knows walls, posts, every bay and the ellipse of
// the drifting car. A way is searched on it, so nobody walks through a car. A driver sees the
// people as obstacles, and people wait for a car that comes close.
import {turnAlong,blendStep} from './pedestrian-motion.js'
import {toWorld,toLocal,DRIFT} from './bingo-levels.js'
import {crowdPlaces,shoppers,meet,presence} from './day-plan.js'
const {sin,cos,abs,min,max,hypot,floor,exp,atan2,PI}=Math
const wrap=a=>atan2(sin(a),cos(a)),hash=n=>{const v=sin(n*127.1+311.7)*43758.5453;return v-floor(v)}
const U0=-62,V0=-1,STEP=.5,NU=250,NV=94,FIRST=900000
// Where people come out of the building: the glazed hall with the lift and the hypermarket.
export const DOORS=[[-3.5,.5],[43.75,.6]]
export {DRIFT}
export const mayWalk=(u,v)=>((u-DRIFT.u)/(DRIFT.a+3.4))**2+((v-DRIFT.v)/(DRIFT.b+3.1))**2>1

export function lotGrid(solid,cars){
 const free=new Uint8Array(NU*NV);let row=0
 const near=cars.map(c=>{const [u,v]=toLocal(c.x,c.z),[p,q]=toLocal(c.x+sin(c.yaw),c.z-cos(c.yaw));return {u,v,s:p-u,c:q-v,w:(c.width||.92)+.36,l:(c.length||2.2)+.36}}).filter(c=>c.u>U0-4&&c.u<U0+NU*STEP+4&&c.v>V0-4&&c.v<V0+NV*STEP+4)
 function build(rows=NV){
  for(const end=min(NV,row+rows);row<end;row++)for(let i=0;i<NU;i++){
   const u=U0+i*STEP,v=V0+row*STEP
   if(!mayWalk(u,v)||near.some(c=>{const x=u-c.u,y=v-c.v;return abs(x*c.s+y*c.c)<c.l&&abs(x*c.c-y*c.s)<c.w}))continue
   const [x,z]=toWorld(u,v);if(solid(x,z)||solid(x+.34,z)||solid(x-.34,z)||solid(x,z+.34)||solid(x,z-.34))continue
   free[row*NU+i]=1
  }
  return row>=NV
 }
 const cell=(u,v)=>{const i=Math.round((u-U0)/STEP),j=Math.round((v-V0)/STEP);return i<0||j<0||i>=NU||j>=NV?-1:j*NU+i}
 const ok=(u,v)=>{const k=cell(u,v);return k>=0&&!!free[k]}
 function snap(u,v,r=5){
  let best=-1,least=r*r+1
  const n=Math.ceil(r/STEP),i0=Math.round((u-U0)/STEP),j0=Math.round((v-V0)/STEP)
  for(let j=max(0,j0-n);j<=min(NV-1,j0+n);j++)for(let i=max(0,i0-n);i<=min(NU-1,i0+n);i++)if(free[j*NU+i]){const d=((U0+i*STEP)-u)**2+((V0+j*STEP)-v)**2;if(d<least){least=d;best=j*NU+i}}
  return best
 }
 const sees=(a,b)=>{const d=hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(d/.25);for(let i=0;i<=n;i++)if(!ok(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n))return false;return true}
 // A way from [u,v] to [u,v] in the same frame, or null.
 function way(from,to){
  const s=snap(...from),g=snap(...to);if(s<0||g<0)return null
  const cost=new Float32Array(NU*NV).fill(1e9),back=new Int32Array(NU*NV).fill(-1),heap=[[0,s]],gi=g%NU,gj=floor(g/NU)
  cost[s]=0
  const push=e=>{let i=heap.push(e)-1;while(i){const p=(i-1)>>1;if(heap[p][0]<=e[0])break;heap[i]=heap[p];i=p}heap[i]=e}
  const pop=()=>{const top=heap[0],e=heap.pop();if(heap.length){let i=0;for(;;){let k=2*i+1;if(k>=heap.length)break;if(k+1<heap.length&&heap[k+1][0]<heap[k][0])k++;if(heap[k][0]>=e[0])break;heap[i]=heap[k];i=k}heap[i]=e}return top}
  while(heap.length){
   const [f,k]=pop();if(k===g)break
   const i=k%NU,j=floor(k/NU);if(f>cost[k]+hypot(i-gi,j-gj)+1e-3)continue
   for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){
    if(!a&&!b||i+a<0||j+b<0||i+a>=NU||j+b>=NV)continue
    const q=k+b*NU+a;if(!free[q]||a&&b&&(!free[k+a]||!free[k+b*NU]))continue
    // A step away from cars and walls where there is room.
    const tight=free[q-1]&&free[q+1]&&free[q-NU]&&free[q+NU]?0:.6,c=cost[k]+hypot(a,b)+tight
    if(c<cost[q]-1e-6){cost[q]=c;back[q]=k;push([c+hypot(i+a-gi,j+b-gj),q])}
   }
  }
  if(back[g]<0&&g!==s)return null
  const raw=[];for(let k=g;k>=0;k=back[k])raw.push([U0+k%NU*STEP,V0+floor(k/NU)*STEP]);raw.reverse()
  const out=[raw[0]];for(let i=0;i<raw.length-1;){let k=min(raw.length-1,i+40);while(k>i+1&&!sees(raw[i],raw[k]))k--;out.push(raw[k]);i=k}
  return out
 }
 return {build,ok,way,free,get done(){return row>=NV}}
}
const line=pts=>{let total=0;const at=[0];for(let i=1;i<pts.length;i++)at.push(total+=hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));return {pts,at,total}}
const along=(l,s)=>{s=max(0,min(l.total,s));let i=1;while(i<l.at.length-1&&l.at[i]<s)i++;const [a,b]=l.pts[i-1],[c,d]=l.pts[i]||l.pts[i-1],n=(l.at[i]-l.at[i-1])||1,k=(s-l.at[i-1])/n;return [a+(c-a)*k,b+(d-b)*k,atan2(c-a,b-d)]}

// solid(x,z) walls and posts, parked() cars that stand for good, bays: places in world
// coordinates that visiting cars use, height(x,z) of the ground under a foot.
export function guests({solid,parked,bays=[],height=()=>0,showcar=null,seed=5}){
 let grid=null,serial=0,clock=0,next=0,ready=false,groups=[],crowd=null
 const people=[],walking=[],waits=[]
 const middle=toWorld(-8,18)
 const person=(k,role)=>{const id=FIRST+serial++;return {id,role,x:0,y:0,z:0,turn:0,anim:0,gait:0,pace:0,speed:1.1+.25*hash(id+3),distanceWalked:0,activity:'',manner:'',level:0,width:.35,length:.35,vx:0,vz:0,lag:k}}
 const place=(a,u,v)=>{[a.x,a.z]=toWorld(u,v);a.u=u;a.v=v}
 // Bay of a car: people stand beside the doors, not behind the bonnet.
 const sideOf=c=>{const S=sin(c.yaw),K=cos(c.yaw);for(const s of [1.55,-1.55]){const p=toLocal(c.x+K*s,c.z+S*s);if(grid.ok(...p))return p}
  for(const s of [3,-3]){const p=toLocal(c.x+S*s,c.z-K*s);if(grid.ok(...p))return p}return null}
 function group(n,from,to,more){
  const pts=from&&to&&grid.way(from,to);if(!pts||pts.length<2)return null
  const g={people:[],l:line(pts),s:0,phase:'walk',until:0,...more},shop=!!more.bags
  g.speed=1.02+.2*hash(serial+11)
  for(let k=0;k<n;k++){const a=person(k,'shopper');a.speed=g.speed;if(shop&&k===0){if(hash(a.id)<.4){a.cart=true;a.carries='cart'}else{a.manner='bag';a.bag='shopping'}}else if(shop&&hash(a.id+1)<.5){a.manner='bag';a.bag='shopping'};g.people.push(a);people.push(a);step1(g,a,k,0,true)}
  groups.push(g);return g
 }
 // Two side by side, the next two behind them. Alone in the middle.
 function step1(g,a,k,dt,first){
  const n=g.people.length||1,s=g.s-1.05*(k>>1),side=n>1&&g.count!==1?(k%2?.36:-.36):0,[u,v,q]=along(g.l,s)
  let U=u+cos(q)*side,V=v+sin(q)*side;if(!grid.ok(U,V)){U=u;V=v+(k%2?.12:-.12)}
  const [X,Z]=toWorld(U,V)
  if(first||hypot(X-a.x,Z-a.z)>3){place(a,U,V);a.turn=atan2(...ahead(U,V,q));return}
  const dx=X-a.x,dz=Z-a.z,d=hypot(dx,dz),m=min(d,(a.speed+.45)*dt)
  if(d>1e-4){a.x+=dx/d*m;a.z+=dz/d*m}
  a.vx=dt?dx/(d||1)*m/dt:0;a.vz=dt?dz/(d||1)*m/dt:0
  a.distanceWalked+=m;a.anim+=m*4.56
  const pace=dt?min(1,m/dt/a.speed):0
  a.pace+=(pace-a.pace)*(1-exp(-dt*7))
  blendStep(a,dt,m,dt,true)
  // A normal stride covers less than two centimetres per frame at 90 Hz.
  const face=m>.1*dt?atan2(dx,-dz):g.face?atan2(g.face[0]-a.x,a.z-g.face[1]):a.turn
  turnAlong(a,face,dt,true)
 }
 const ahead=(u,v,q)=>{const [a,b]=toWorld(u,v),[c,d]=toWorld(u+sin(q),v-cos(q));return [c-a,b-d]}
 const drop=g=>{for(const a of g.people){people.splice(people.indexOf(a),1)}groups.splice(groups.indexOf(g),1)}
 const doorFor=p=>{const [a,b]=DOORS;return hypot(p[0]-a[0],p[1]-a[1])<hypot(p[0]-b[0],p[1]-b[1])*(hash(serial+clock)*.8+.6)?a:b}
 // A visiting car has stopped (or stood there when the player came): its people go shopping.
 // The answer tells the car when they are back.
 function arrive(c,yard,bay,early,hour=0){
  if(yard.name!=='bingo'||!ready||shoppers(hour)<=0)return null
  const at=sideOf(c);if(!at)return null
  const n=1+floor(hash(c.id+7)*3),door=doorFor(at),visit={car:c,back:false}
  if(early){waits.push({at:clock+4+hash(c.id)*50,door,to:at,n,visit})}
  else{const g=group(n,at,door,{visit,door,car:at});if(!g)return null;g.pause=clock+1.6}
  return ()=>visit.back
 }
 function step(dt,env){
  clock+=dt
  const {x,z,hour,night,seen=()=>true,cars=[],driver=null}=env,d=hypot(x-middle[0],z-middle[1])
  if(d>190){if(people.length){people.length=0;groups=[];waits.length=0;crowd=null}walking.length=0;return}
  if(!ready){
   grid??=lotGrid(solid,[...parked(),...bays.map(b=>({...b,width:.95,length:2.3}))])
   if(!grid.build(5))return
   ready=true
  }
  // ---- spectators ----
  crowd??={list:crowdPlaces.filter(p=>p[3]==='watch').map(([x,z,yaw])=>({x,z,yaw})),here:presence(crowdPlaces.filter(p=>p[3]==='watch').length,{order:i=>i*11%26})}
  crowd.here.step(dt,hour,meet(hour,night),i=>seen(crowd.list[i].x,crowd.list[i].z),(i,on)=>{
   const p=crowd.list[i];if(!on){people.splice(people.indexOf(p.who),1);p.who=null;return}
   const a=p.who=person(i,'spectator');a.x=p.x;a.z=p.z;a.turn=p.yaw;a.speed=0;people.push(a)
  })
  for(const p of crowd.list){
   const a=p.who;if(!a)continue
   const s=showcar&&!showcar.disabled&&hypot(showcar.vx||0,showcar.vz||0)>.5?showcar:null,want=s?p.yaw+max(-.62,min(.62,wrap(atan2(s.x-a.x,a.z-s.z)-p.yaw))):p.yaw+.3*sin(clock*.2+a.id)
   a.turn+=wrap(want-a.turn)*(1-exp(-dt*2.2))
   if(a.gestureUntil<clock)a.gesture=a.gestureUntil=undefined
   const beat=floor(clock/7+hash(a.id)*6);if(a.beat!==beat){a.beat=beat;const q=hash(a.id*1.7+beat*3.1),close=s&&hypot(s.x-a.x,s.z-a.z)<9.5
    if(q<(close?.75:s?.45:.12)){const r=hash(q*91);a.gesture=r<.3?'Cheer':r<.5?'CheerB':r<.72?'Clap':'Photo';a.gestureAt=clock;a.gestureUntil=clock+3.2+2.6*hash(r)}}
  }
  // ---- shoppers ----
  const busy=shoppers(hour),spare=groups.filter(g=>!g.visit).length,goal=Math.round(6*busy)
  if(spare<goal&&clock>next){
   next=clock+3+hash(clock)*6
   const list=parked().filter(c=>{const [u,v]=toLocal(c.x,c.z);return u>8&&u<58&&v>6&&v<36}),c=list[floor(hash(clock*1.3+serial)*list.length)],at=c&&sideOf(c)
   if(at){
    const door=doorFor(at),n=1+floor(hash(serial+clock*3)*3.2),out=hash(clock+5)<.5||seen(c.x,c.z)
    // Out of the door with bags, or from a car nobody is looking at.
    if(out)group(n,door,at,{door,car:at,face:[c.x,c.z],bags:true});else group(n,at,door,{door,car:at})
   }
  }
  for(let i=waits.length-1;i>=0;i--)if(waits[i].at<clock){
   const w=waits.splice(i,1)[0];if(w.visit.car.gone)continue
   if(!group(w.n,w.door,w.to,{door:w.door,car:w.to,visit:w.visit,bags:true,home:true,face:[w.visit.car.x,w.visit.car.z]}))w.visit.back=true
  }
  for(const g of [...groups]){
   if(g.visit?.car.gone||g.visit?.car.disabled){g.visit.back=true;g.visit=null}
   const lead=g.people[0],end=g.s>=g.l.total-.02
   let stop=clock<g.pause
   // Let a car pass that comes this way, and never walk into one.
   if(!end&&!stop){
    const [u,v]=along(g.l,g.s+.9),[X,Z]=toWorld(u,v)
    for(const c of cars){
     if(c.off||c.disabled||c===g.visit?.car)continue
     const dx=X-c.x,dz=Z-c.z,f=dx*sin(c.yaw)-dz*cos(c.yaw),q=dx*cos(c.yaw)+dz*sin(c.yaw),L=c.length||2.2,W=c.width||.9
     if(abs(f)<L+.5&&abs(q)<W+.55||(c.v||0)>.4&&f>0&&f<L+1+c.v*2.2&&abs(q)<W+.9){stop=true;break}
    }
    if(!stop&&driver&&hypot(X-driver.x,Z-driver.z)<3.4)stop=true
   }
   if(stop){g.held=(g.held||0)+dt;if(g.held>9&&clock>(g.pause||0))stop=false}else g.held=0
   if(!stop&&!end)g.s=min(g.l.total,g.s+g.speed*dt)
   g.people.forEach((a,k)=>{
    step1(g,a,k,dt,false)
    // Whoever is nearly run over jumps aside.
    if(driver&&driver.speed>.8){const dx=a.x-driver.x,dz=a.z-driver.z,f=dx*sin(driver.yaw)-dz*cos(driver.yaw),q=dx*cos(driver.yaw)+dz*sin(driver.yaw);if(abs(f)<3.4&&abs(q)<1.6){const m=(1.6-abs(q))*min(1,dt*9)*(q<0?-1:1);a.x+=cos(driver.yaw)*m;a.z+=sin(driver.yaw)*m}}
    a.speaking=g.people.length>1&&floor(clock/3.4+g.people[0].id)%g.people.length===k;a.listening=g.people.length>1&&!a.speaking
   })
   const settled=end&&g.people.every(a=>a.pace<.2)
   if(!end&&!(g.s>g.l.total-1.2)){g.since=0;continue}
   g.since=(g.since||0)+dt
   const inside=g.l.pts.at(-1),atDoor=hypot(inside[0]-g.door[0],inside[1]-g.door[1])<2
   if(atDoor){
    // Through the door one after the other.
    if(g.since<.5)continue
    if(g.visit)waits.push({at:clock+26+hash(lead.id+2)*60,door:g.door,to:g.car,n:g.people.length,visit:g.visit})
    drop(g)
   }else if(g.visit){if(settled&&g.since>4.5){g.visit.back=true;drop(g)}}
   else if(settled&&g.since>8&&(!seen(lead.x,lead.z)||g.since>30)){
    // Nobody vanishes in the picture: who is still seen goes back into the shop.
    if(!seen(lead.x,lead.z)){drop(g);continue}
    const pts=grid.way(g.l.pts.at(-1),g.door);if(pts&&pts.length>1){g.l=line(pts);g.s=0;g.since=0;g.face=null;for(const a of g.people){a.cart=false;a.carries=undefined;a.manner='';a.bag=undefined}}
   }
  }
  walking.length=0
  for(const a of people){
   a.y=height(a.x,a.z)
   const q=(a.x-x)**2+(a.z-z)**2;a.detailed=q<44**2;a.chatting=false
   if(a.role==='shopper')walking.push(a)
  }
 }
 function reset(){people.length=0;walking.length=0;groups=[];waits.length=0;crowd=null}
 return {step,arrive,reset,people,walking,get groups(){return groups},get grid(){return grid},get ready(){return ready},spectators:()=>people.filter(a=>a.role==='spectator').length}
}
