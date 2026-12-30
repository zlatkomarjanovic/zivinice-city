// Cars of the traffic that park: they turn off the street into a lot, swing into a bay, stand
// there for a while, back out and leave over the same junction. No three here, Node runs it too.
//
// A lot is one aisle, two lanes wide, joined to its street (withYards adds it to the rows of the
// lane graph). In each lot only one car moves at a time. Every way into a bay and out again is
// tried with the full body against walls, posts and all parked cars before it is ever used, so
// a bay without room simply stays unused.
//
// Bays: Bingo and square are the bays that parking.js and monte-parking.js leave empty, Omega
// Home the free ones of omega-home-site.js. At the school nobody parks: the lane beside the park
// has no bays, a car stops at its end, turns in three moves and drives off.
import {gates as municipalGates} from './monte-parking.js'
import {toWorld} from './bingo-centre.js'
import {place} from './school-kit.js'
import {frame as schoolFrame} from './school-block.js'
import {frame as homeFrame} from './omega-home-data.js'
import {at,dir,wrap} from './traffic-graph.js'
const {sin,cos,abs,min,max,hypot,floor,ceil,round,PI,sqrt,atan2,tan,acos}=Math
const angle=atan2(5.2,15.96),mc=cos(angle),ms=sin(angle)
const square=(u,v)=>[19.21+mc*u-ms*v,-338.41-ms*u-mc*v],home=(s,t)=>place(homeFrame,s,t),school=(s,t)=>place(schoolFrame,s,t)
const facing=([a,b],[c,d])=>atan2(c-a,b-d)
const bay=(f,a,b,i)=>{const p=f(...a),q=f(...b);return {x:p[0],z:p[1],yaw:facing(p,q),id:i}}

export const YARDS=[
 {name:'bingo',way:[[8.2,46],[8.2,34],[8.2,25.4],[11.4,21.4],[17,20.8],[45,20.8]].map(p=>toWorld(...p)),
  bays:[...[1,4,7].map(j=>[[20.4+2.6*j+1.3,15.55],-1]),...[3,4,6,9].map(j=>[[16+2.6*j+1.3,27],1])].map(([[u,v],s],i)=>bay(toWorld,[u,v],[u,v+s],i)),share:.6,stay:[70,190]},
 // The council lot behind the boom. gate: middle of the boom, it opens for a car within 10 m.
 {name:'square',w:5,way:[[-21.94,-364.4],square(-10,36.95),square(8,37.05),square(14.5,35.6),square(16.9,31),square(17.1,26),square(17.1,1.5)],gate:municipalGates[0].slice(0,2),
  bays:[[[11.85,15.94],-1],[[22.45,5.46],1],[[22.45,29.04],1]].map(([[u,v],s],i)=>bay(square,[u,v],[u+s,v],i)),share:.35,stay:[80,260]},
 {name:'omega',way:[[-19,20.1],[-8,19.9],[30,19.4],[54.5,19.4]].map(p=>home(...p)),
  bays:[2,5,7].map(i=>bay(home,[31.4+2.55*(i+.5),13.42],[31.4+2.55*(i+.5),12.4],i)),share:.3,stay:[90,280]},
 {name:'school',row:[[-473.97,-745.5],[-502.11,-743.24],[-511.43,-742.81]],turn:9.5,share:.28,stay:[14,32]}
]
// Rows of the lane graph with the lots joined to them. The rows of the town stay untouched.
export function withYards(rows){
 const out=[...rows]
 for(const y of YARDS){
  if(y.row){const i=rows.findIndex(r=>r[0]==='road'&&r[2].some(p=>hypot(p[0]-y.row[0][0],p[1]-y.row[0][1])<.6)&&r[2].some(p=>hypot(p[0]-y.row[1][0],p[1]-y.row[1][1])<.6));if(i>=0)out[i]=[...rows[i].slice(0,3),'yard:'+y.name,...rows[i].slice(4)];continue}
  const [x,z]=y.way[0];let best=null
  rows.forEach(([kind,w,p],i)=>{
   if(kind!=='road'||w<4.8)return
   for(let j=1;j<p.length;j++){
    const [a,c]=p[j-1],[e,f]=p[j],l=(e-a)**2+(f-c)**2;if(!l)continue
    const t=max(0,min(1,((x-a)*(e-a)+(z-c)*(f-c))/l)),X=a+t*(e-a),Z=c+t*(f-c),d=hypot(x-X,z-Z)
    if(!best||d<best.d)best={d,i,j,p:[X,Z],l:sqrt(l),t}
   }
  })
  if(!best||best.d>16)continue
  const row=out[best.i],p=[...row[2]],near=[best.j-1,best.j].find(k=>hypot(p[k][0]-best.p[0],p[k][1]-best.p[1])<.8)
  const node=near===undefined?best.p:p[near]
  if(near===undefined)p.splice(best.j,0,node)
  out[best.i]=[row[0],row[1],p,...row.slice(3)]
  out.push(['road',y.w||5.6,[node,...y.way.filter((q,k)=>k||hypot(q[0]-node[0],q[1]-node[1])>3)],'yard:'+y.name,false])
 }
 return out
}

// ---- ways inside a lot: points every quarter metre with the heading of the travel ----
const STEP=.25
function track(x,z,h){
 const X=[x],Z=[z],H=[h]
 const go=(dh,l)=>{const n=max(1,round(l/STEP)),s=l/n;for(let i=0;i<n;i++){h+=dh/n/2;x+=sin(h)*s;z-=cos(h)*s;h+=dh/n/2;X.push(x);Z.push(z);H.push(h)}}
 const o={line(l){if(l>.01)go(0,l);return o},arc(a,r){go(a,abs(a)*r);return o},
  // Sideways to the right by d within the length l.
  shift(d,l){const x0=x,z0=z,h0=h,s=sin(h0),c=cos(h0),n=max(2,round(l/STEP));for(let i=1;i<=n;i++){const u=i/n,e=d*u*u*(3-2*u),g=d*6*u*(1-u)/l;x=x0+s*l*u+c*e;z=z0-c*l*u+s*e;h=h0+atan2(g,1);X.push(x);Z.push(z);H.push(h)}h=h0;return o},
  X,Z,H,get x(){return x},get z(){return z},get h(){return h}}
 return o
}
// A strip as the graph has them, from raw points. fast: metres per second allowed on it.
function yardStrip(X,Z,H,fast,like,extra){
 const n=X.length-1,x=Float32Array.from(X),z=Float32Array.from(Z),yaw=Float32Array.from(H),cap=new Float32Array(n+1),half=new Float32Array(n+1).fill(1.2)
 let L=0;for(let i=1;i<=n;i++)L+=hypot(X[i]-X[i-1],Z[i]-Z[i-1])
 const h=L/n
 for(let i=0;i<=n;i++)cap[i]=typeof fast==='function'?fast(i*h):fast
 for(let i=n-1;i>=0;i--)cap[i]=min(cap[i],sqrt(cap[i+1]**2+2*1.1*h))
 return {x,z,cap,half,n,h,len:L,yaw,kind:'lane',link:like.link,id:like.id,w:like.w,name:like.name,beside:new Set(like.beside),out:[],into:[],stop:L,light:null,dead:true,yard:like.yard,...extra}
}
// Small and middle cars only, see traffic.js.
export const HALF={width:.92,length:2.28}
// Does the body on this strip ever touch something? solid(x,z) walls and posts, cars parked ones.
function clear(s,from,solid,cars){
 for(let i=max(0,floor(from/s.h));i<=s.n;i+=2){
  const x=s.x[i],z=s.z[i],S=sin(s.yaw[i]),K=cos(s.yaw[i])
  for(const u of [-HALF.length,-1.2,0,1.2,HALF.length])for(const v of [-HALF.width,0,HALF.width])if(solid(x+S*u+K*v,z-K*u+S*v))return false
  for(const b of cars){
   const dx=b.x-x,dz=b.z-z;if(dx*dx+dz*dz>40)continue
   const q=sin(b.yaw),k=cos(b.yaw),cr=abs(S*k-K*q),co=abs(S*q+K*k),W=HALF.width+.07,L=HALF.length+.07,w=b.width||.93,l=b.length||2.2
   if(abs(dx*K+dz*S)<W+w*co+l*cr&&abs(dx*S-dz*K)<L+w*cr+l*co&&abs(dx*k+dz*q)<w+W*co+L*cr&&abs(dx*q-dz*k)<l+W*cr+L*co)return false
  }
 }
 return true
}
const lanePoints=(l,from,to)=>{const X=[],Z=[],H=[],n=max(1,ceil((to-from)/STEP));for(let i=0;i<=n;i++){const u=from+(to-from)*i/n,p=at(l,u);X.push(p[0]);Z.push(p[1]);H.push(dir(l,max(.7,min(l.len-.7,u))))}
 for(let i=1;i<=n;i++)H[i]=H[i-1]+wrap(H[i]-H[i-1]);return [X,Z,H]}
const joined=(...parts)=>{const X=[],Z=[],H=[];for(const [a,b,c] of parts)for(let i=X.length?1:0;i<a.length;i++){X.push(a[i]);Z.push(b[i]);H.push(H.length?H.at(-1)+wrap(c[i]-H.at(-1)):c[i])}return [X,Z,H]}
const project=(l,x,z)=>{let u=0,b=1e9;for(let i=0;i<=l.n;i++){const d=(l.x[i]-x)**2+(l.z[i]-z)**2;if(d<b){b=d;u=i*l.h}}return u}
// Way in and way out for one bay, or null.
export function bayWays(b,inn,out,solid,cars){
 const ui=project(inn,b.x,b.z),hi=dir(inn,ui),turn=wrap(b.yaw-hi),side=turn>0?1:-1
 if(abs(abs(turn)-PI/2)>.25)return null
 const others=cars.filter(c=>hypot(c.x-b.x,c.z-b.z)>1)
 let best=null
 for(const r of [5.2,4.7,4.25])for(const swing of [0,.6,1.2,1.8,2.4,3,3.6]){
  // Lay the arc between the shifted lane and the middle of the bay.
  const [px,pz]=at(inn,ui),s=sin(hi),c=cos(hi),t=r*tan(abs(turn)/2)
  const off=-side*swing,ax=px+c*off,az=pz+s*off
  // Where the shifted lane line meets the middle line of the bay.
  const S=sin(b.yaw),C=-cos(b.yaw),den=s*C+c*S,f=((b.x-ax)*C-(b.z-az)*S)/den
  const cx=ax+s*f,cz=az-c*f,deep=(b.x-cx)*S+(b.z-cz)*C-t
  if(deep<0)continue
  const start=project(inn,cx-s*t-c*off,cz+c*t-s*off)-(swing?7:0)-.5;if(start<3)continue
  const p=at(inn,start),h0=dir(inn,start),lead=(cx-s*t-p[0])*sin(h0)-(cz+c*t-p[1])*cos(h0)
  const k=track(p[0],p[1],h0),lat=(cx-s*t-p[0])*cos(h0)+(cz+c*t-p[1])*sin(h0)
  k.shift(lat,lead);k.arc(wrap(b.yaw-h0),r).line(deep)
  const way=yardStrip(...joined(lanePoints(inn,0,start),[k.X,k.Z,k.H]),u=>u>start+lead-1?1.9:u>start-2?3.2:5.2,inn,{t0:start,halt:0})
  way.halt=way.len;if(!clear(way,start-3,solid,others))continue
  // Out backwards: straight, then an arc onto the aisle, facing the street.
  const ho=wrap(hi+PI)
  for(const r2 of [4.25,4.7,5.2])for(const o of [0,.6,1.2,-.6,-1.2,-1.8,1.8,2.4,-2.4,-3,-3.6]){
   const [qx,qz]=at(out,project(out,b.x,b.z)),bx=qx+c*(o*side),bz=qz+s*(o*side)
   const T=r2*tan(abs(turn)/2),f2=((b.x-bx)*C-(b.z-bz)*S)/den,gx=bx+s*f2,gz=bz-c*f2,back=(b.x-gx)*S+(b.z-gz)*C-T
   if(back<0)continue
   // The tail swings away from the street: travel turns towards hi again.
   const m=track(b.x,b.z,b.yaw+PI).line(back).arc(wrap(hi-(b.yaw+PI)),r2)
   const rev=yardStrip(m.X,m.Z,m.H,1.25,out,{t0:0});rev.halt=rev.len
   if(!clear(rev,0,solid,others))continue
   const w=project(out,m.x,m.z),dl=9,to=min(out.len-1,w+dl),e=at(out,to),h1=dir(out,to)
   const D=(e[0]-m.x)*sin(ho)-(e[1]-m.z)*cos(ho),A=(e[0]-m.x)*cos(ho)+(e[1]-m.z)*sin(ho);if(D<5||abs(wrap(h1-ho))>.1)continue
   const g=track(m.x,m.z,ho).shift(A,D)
   const go=yardStrip(...joined([g.X,g.Z,g.H],lanePoints(out,to,out.len)),u=>u<D?2.6:5.2,out,{t0:0,t1:D,dead:false,out:out.out,to:out.to,from:out.from,legOut:out.legOut,rank:out.rank,one:out.one})
   go.stop=go.len-(out.len-out.stop);go.halt=0
   if(!clear({...go,n:min(go.n,ceil(D/go.h))},0,solid,others))continue
   const cost=swing+abs(o)*.5+(5.2-r)*.8;if(!best||cost<best.cost)best={cost,way,leave:[{s:rev,back:true},{s:go}],r,swing}
   break
  }
 }
 return best
}
// Turning round at the end of a lane: forward left, backward, forward left.
function turnWays(inn,out,u,solid,cars){
 const p=at(inn,u),h=dir(inn,u),q=at(out,project(out,p[0],p[1])),net=-((q[0]-p[0])*cos(h)+(q[1]-p[1])*sin(h))
 for(const r of [4.6,4.8,4.4]){
  const a=acos(max(-.2,(1-net/(2*r))/2)),b=PI-2*a
  const A=track(p[0],p[1],h).arc(-a,r),B=track(A.x,A.z,A.h+PI).arc(-b,r),C=track(B.x,B.z,B.h+PI).arc(-a,r)
  const s0=yardStrip(...lanePoints(inn,0,u),5.2,inn,{t0:u-1});s0.halt=s0.len
  const [s1,s2]=[A,B].map(t=>{const s=yardStrip(t.X,t.Z,t.H,1.4,inn,{t0:0});s.halt=s.len;return s})
  const w=project(out,C.x,C.z),go=yardStrip(...joined([C.X,C.Z,C.H],lanePoints(out,w,out.len)),k=>k<a*r?1.6:5.2,out,{t0:0,t1:a*r,dead:false,out:out.out,to:out.to,from:out.from,legOut:out.legOut,rank:out.rank,one:out.one})
  go.stop=go.len-(out.len-out.stop);go.halt=0
  if([s1,s2,go].every(s=>clear(s,0,solid,cars)))return {way:s0,leave:[{s:s1},{s:s2,back:true},{s:go}],r,cost:0}
 }
 return null
}
// ---- the visits ----
// solid(x,z), parkedNear(x,z): cars that stand for good. rate(name): 0 to 1 by the hour.
// gate: {blocked(x,z),call(x,z)}. onPark(car,yard,bay) may return a function that says when the
// people are back, otherwise the car leaves after its time.
export function visits({solid,parked=()=>[],rate=()=>1,gate=null,onPark=null,seed=11}){
 let sim=null,yards=[],small=null,rnd=null,clock=0
 function attach(S,graph,{pick,random}){
  sim=S;rnd=random(seed);small=pick;yards=[]
  for(const y of YARDS){
   const lanes=graph.lanes.filter(l=>l.name==='yard:'+y.name),inn=lanes.find(l=>l.dead),out=lanes.find(l=>!l.dead)
   if(!inn||!out)continue
   const Y={...y,inn,out,busy:null,spots:[],cars:[],live:false,x:0,z:0}
   for(const l of lanes)l.yard=Y
   const m=inn.n>>1;Y.x=inn.x[m];Y.z=inn.z[m];yards.push(Y)
  }
  S.yards=api
 }
 // The ways of one bay after the other, the first time somebody comes near a lot.
 function prepare(Y){
  Y.todo??=Y.turn?[null]:[...Y.bays]
  if(!Y.todo.length)return true
  const b=Y.todo.shift(),{inn,out}=Y,m=b||{x:inn.x[inn.n],z:inn.z[inn.n]},near=parked().filter(c=>hypot(c.x-m.x,c.z-m.z)<40)
  const w=b?bayWays(b,inn,out,solid,[...near,...Y.bays.filter(o=>o!==b)]):turnWays(inn,out,inn.len-Y.turn,solid,near)
  if(w)Y.spots.push({...w,bay:b,id:b?.id||0,car:null})
  return !Y.todo.length
 }
 // Asked by a driver who passes the entry.
 const wants=(c,l)=>!!l.yard&&!c.big&&c.length<=HALF.length&&c.width<=HALF.width&&!l.yard.busy&&!c.visited&&l.yard.live&&l.yard.spots.some(s=>!s.car)&&rnd()<.75*rate(l.yard.name)
 function enter(c,l){
  const Y=l.yard,free=Y.spots.filter(s=>!s.car),s=free[floor(rnd()*free.length)]
  Y.busy=c;c.spot=s;s.car=c;c.yard=Y;c.visited=true;return s.way
 }
 function release(c){if(c.yard?.busy===c)c.yard.busy=null;if(c.spot?.car===c)c.spot.car=null;c.yard=c.spot=null}
 function drive(c,k){
  const g=c.spot.leave[k];c.leg=k;c.back=!!g.back
  c.path=[g.s];c.from=[0];c.end=g.s.halt?g.s.halt+c.length+.9:g.s.len;c.u=0;c.last=g.s.halt?'bay':null;c.done=null;c.on=0;c.x=g.s.x[0];c.z=g.s.z[0];c.yaw=g.s.yaw[0];c.next=null;for(const m of c.permits)m.junction.cars.delete(c);c.permits=[];c.past=[g.s.link]
 }
 function fill(Y){
  Y.live=true
  for(const s of Y.spots){
   if(Y.turn||s.car||rnd()>Y.share*(.35+.65*rate(Y.name)))continue
   const kind=small(rnd),c=sim.stand(kind,s.way);if(!c)continue
   c.spot=s;c.yard=Y;s.car=c;stop(c,true)
  }
 }
 function stop(c,early){
  const Y=c.yard,[a,b]=Y.stay
  c.off=!Y.turn;c.v=0;c.signal=0;c.a=0;c.leaveAt=clock+(early?rnd()*b:a+rnd()*(b-a));Y.cars.push(c);if(!early||onPark)c.people=onPark?.(c,Y,c.spot.bay||null,early)||null
  if(Y.busy===c)Y.busy=null
 }
 function step(dt,env){
  clock+=dt
  for(const Y of yards){
   const d=hypot(env.x-Y.x,env.z-Y.z)
   if(Y.live&&d>300){for(const c of Y.cars)c.gone=true;Y.cars.length=0;for(const s of Y.spots)if(!s.car?.path||s.car.gone)s.car=null;Y.live=false;continue}
   if(!Y.live){if(d<270){if(prepare(Y))fill(Y)}else if(d<420)prepare(Y);continue}
   const b=Y.busy
   if(b){
    if(b.gone||b.disabled||!(b.leg>=0)&&!b.path.includes(b.spot?.way)){release(b);Y.busy=null}
    else if(b.done==='bay'){
     if(!(b.leg>=0)){sim.lift(b);stop(b,false)}
     else drive(b,b.leg+1)
    }else if(b.leg>=0&&!b.path.some(s=>s.yard===Y)){release(b);b.leg=-1;Y.busy=null}
    if(gate&&Y.gate&&Y.busy){
     const c=Y.busy,[x,z]=Y.gate,f=(x-c.x)*sin(c.yaw)-(z-c.z)*cos(c.yaw),far=hypot(x-c.x,z-c.z);c.hold=undefined
     if(far<14&&f>-c.length)gate.call(c.x,c.z)
     if(f>0&&far<22&&gate.blocked(x,z))c.hold=max(0,f-c.length-1.1)
    }
   }
   if(!Y.busy)for(const c of Y.cars){
    if(c.gone||c.disabled){Y.cars.splice(Y.cars.indexOf(c),1);if(c.spot)c.spot.car=null;break}
    if(clock<c.leaveAt||c.people&&!c.people())continue
    // Nobody backs out into the player or into people.
    const near=(p,r)=>p&&(p.x-c.x)**2+(p.z-c.z)**2<r*r
    if(near(env.player,5.5))continue
    Y.cars.splice(Y.cars.indexOf(c),1);Y.busy=c;c.off=false;c.still=c.wait=0;sim.put(c);drive(c,0);c.rest=(sim.clock||0)+1.2;break
   }
  }
 }
 function reset(){for(const Y of yards){Y.cars.length=0;Y.busy=null;Y.live=false;for(const s of Y.spots)s.car=null}}
 const api={attach,step,wants,enter,reset,get yards(){return yards},*standing(){for(const Y of yards)yield* Y.cars}}
 return api
}
