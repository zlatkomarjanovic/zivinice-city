// Drivers on the lane graph (traffic-graph.js). Pure logic, no three and no DOM: the game
// (traffic.js) and the Node simulation (traffic.mjs) run the same code.
//
// Every car has a way of strips ahead of it, lane, turn, lane, turn. Four things hold it back:
// bends and limits, the stop line of a turn it may not take yet, whatever stands or drives on
// the ground its own body will cover next, and a barrier. A turn that crosses others needs a
// permit. Permits go by lights, priority road, right before left, left turns after oncoming
// cars, ring before entry, and only to those who can clear the junction behind it.
import {neighbours} from './traffic-neighbours.js'
import {at,dir,wrap} from './traffic-graph.js'
import {caution} from './traffic-caution.js'
const {sin,cos,abs,min,max,hypot,floor,ceil,PI,sqrt}=Math

export const DRIVE={accel:1.9,brake:2.5,hard:7,gap:1.7,time:1.15,view:200,near:120}
export function random(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

// Lights: rows {centre,stop:[x,z],angle,state,left,wide} as signals.js keeps them.
export function attachLights(graph,rows){
 for(const l of graph.lanes)l.light=null
 for(const row of rows){
  let best=null
  for(const l of graph.lanes){
   if(!l.to||!l.to.nodes?.some(n=>hypot(n.p[0]-row.centre[0],n.p[1]-row.centre[1])<3))continue
   if(cos(dir(l,l.len-.5)-row.angle)<.9)continue
   l.light=row;best=l
   // The front stops at the bar, or at the very start of a lane that begins behind it.
   const s=sin(row.angle),c=cos(row.angle)
   for(let u=0;u<=l.len;u+=.25){const [x,z]=at(l,u);if((row.stop[0]-x)*s-(row.stop[1]-z)*c<.35){l.stop=max(.4,min(l.stop,u));break}}
  }
  row.lane=best
 }
}

// Zebras: rows {x,z,dx,dz,half}, the middle, the way of the people and half its length. Nobody stops
// on one, and a driver stops before it as long as somebody is on the way over his lane.
export const ZEBRA=1.7
export function attachCrossings(graph,rows){
 for(const s of [...graph.lanes,...graph.moves]){
  s.zebras=null;if(s.line!==undefined)s.stop=s.line
  // Reject a whole lane only if its projected box misses the crossing.
  // Keep row order and the original segment arithmetic at every candidate.
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity
  for(let i=0;i<=s.n;i++){
   left=min(left,s.x[i]);right=max(right,s.x[i])
   top=min(top,s.z[i]);bottom=max(bottom,s.z[i])
  }
  const x0=(left+right)*.5,z0=(top+bottom)*.5,w=(right-left)*.5,h=(bottom-top)*.5
  for(const r of rows){
   const a=x0-r.x,b=z0-r.z
   if(abs(a*r.dz-b*r.dx)>w*abs(r.dz)+h*abs(r.dx)+1e-6||
      abs(a*r.dx+b*r.dz)>w*abs(r.dx)+h*abs(r.dz)+r.half+1e-6)continue
   for(let i=0;i<s.n;i++){
    const e=(s.x[i]-r.x)*r.dz-(s.z[i]-r.z)*r.dx,f=(s.x[i+1]-r.x)*r.dz-(s.z[i+1]-r.z)*r.dx
    if(e<0===f<0||abs((s.x[i]-r.x)*r.dx+(s.z[i]-r.z)*r.dz)>r.half)continue
    const u=(i+e/(e-f))*s.h,[x,z]=at(s,u);(s.zebras??=[]).push({u,x,z})
   }
  }
  // Where a car at the line would stand on the zebra, everybody waits before the zebra.
  if(s.kind==='lane'&&s.zebras)for(const q of s.zebras)if(q.u<s.stop+ZEBRA&&q.u>s.stop-6.3&&q.u>ZEBRA+1.3){s.line??=s.stop;s.stop=q.u-ZEBRA-.3}
 }
}

export function drivers(graph,{seed=7,dims,pick,lights=()=>2,rail=null,density,level=null,open=null,seen=()=>true,limit=72,view=DRIVE.view,log=null,careful=true}={}){
 const rnd=random(seed),cars=[],tmp=[0,0],tmp2=[0,0]
 const asked=[],around=neighbours(),firstInLane=new Map()
 const priority=(a,b)=>b.m.from.rank-a.m.from.rank||b.car.wait-a.car.wait||a.dist-b.dist
 let near=[],atX=1e9,atZ=1e9,clock=0,count=0,goal=0,seeded=false,frame=0
 const stats={made:0,left:0,freed:0,home:0}
 const spacing=l=>l.w>=7?88:l.w>=6?120:175
 const want=density||(l=>1/spacing(l))
 // A lane with a wall or a tree in it, or beside it within the width of a car, is taken only if
 // nothing else goes on. Asked once.
 const shut=l=>{if(!open)return false;l.shut??=!open(l);return l.shut}
 // ---- the way ahead ----
 function choose(c,l){
  const strict=l.dead,options=[]
  let sum=0
  for(const m of l.out){
   const t=m.to
   // Lots are only for those who mean to park there (traffic-visits.js).
   if(t.yard&&t.dead){if(api.yards?.wants(c,t))return m;continue}
   if(t.dead&&!strict){if(c.big||t.claim||t.len<9||rnd()>.05)continue}
   if(t.claim&&t.dead)continue
   let w=t.w>=7?3:t.w>=6?2:1.1
   if(abs(m.turn)<.5)w*=1.7
   if(m.ring)w=t.w>=7?2.4:1.6
   if(c.big&&t.w<6)w*=.001
   if(c.past.includes(t.link))w*=.15
   if(shut(t))w*=1e-4
   options.push([m,w]);sum+=w
  }
  if(!options.length)return null
  let r=rnd()*sum
  for(const [m,w] of options){r-=w;if(r<=0)return m}
  return options[0][0]
 }
 function extend(c){
  while(!c.last&&c.end-c.u<85){
   const l=c.path.at(-1),m=l.exit?null:choose(c,l)
   if(!m){c.last=l.exit?'exit':'home';break}
   if(m.to.yard&&m.to.dead){const s=api.yards.enter(c,m.to);add(c,m);add(c,s);c.last='bay';c.end=c.from.at(-1)+s.halt+c.length+.9;break}
   if(m.to.dead){if(c.claim?.claim===c)c.claim.claim=null;m.to.claim=c;c.claim=m.to}
   add(c,m);add(c,m.to);c.past.push(m.to.link);if(c.past.length>6)c.past.shift()
  }
 }
 function add(c,s){c.path.push(s);c.from.push(c.end);c.end+=s.len}
 // Strip under a way coordinate.
 function find(c,u){let i=0;while(i<c.path.length-1&&u>=c.from[i+1])i++;return i}
 function spot(c,u,out){const i=find(c,u);return at(c.path[i],u-c.from[i],out)}
 function pose(c){
  // Inside a lot the way itself says how the car stands.
  const i=find(c,c.u),s=c.path[i],w=c.u-c.from[i]
  if(s.yaw&&w>=s.t0&&w<=(s.t1??1e9)){const f=max(0,min(s.n-.001,w/s.h)),k=floor(f),[x,z]=at(s,w,tmp);c.x=x;c.z=z;c.yaw=s.yaw[k]+(s.yaw[k+1]-s.yaw[k])*(f-k);c.on=i;return}
  const b=c.base/2,[x,z]=spot(c,c.u+b,tmp),[p,q]=spot(c,c.u-b,tmp2)
  c.x=(x+p)/2;c.z=(z+q)/2;c.yaw=Math.atan2(x-p,q-z)
  // Behind the start of the way there is nothing to steer by yet.
  if(c.u-b<c.from[0]||hypot(x-p,z-q)<b*.5)c.yaw=dir(c.path[find(c,c.u)],max(.6,c.u-c.from[find(c,c.u)]))
  if(c.shift){c.x+=cos(c.yaw)*c.shift;c.z+=sin(c.yaw)*c.shift;c.yaw+=c.slip||0}
  c.on=find(c,c.u)
 }
 function trim(c){
  while(c.path.length>1&&c.u-c.length-2.5>c.from[1]){c.path.shift();c.from.shift();c.on=max(0,c.on-1)}
  if(c.from[0]>4000){const d=c.from[0];c.from=c.from.map(v=>v-d);c.u-=d;c.end-=d}
 }
 // ---- cars come and go outside the view ----
 function make(l,s,speed){
  const kind=pick?pick(rnd,l):0,d=dims?dims(kind):{width:.92,length:2.2,base:2.6}
  const c={id:count++,type:kind,...d,big:d.length>2.9,path:[l],from:[0],end:l.len,u:s,v:speed,a:0,past:[l.link],pref:.88+.24*rnd(),wait:0,still:0,permits:[],why:'',last:null,lean:0,born:clock}
  if(c.big&&l.w<6)return null
  extend(c);pose(c);cars.push(c);stats.made++;return c
 }
 function remove(c){
  const i=cars.indexOf(c);if(i>=0)cars.splice(i,1)
  for(const m of c.permits)m.junction.cars.delete(c)
  if(c.claim?.claim===c)c.claim.claim=null
  c.gone=true;stats.left++
 }
 function local(x,z){
  atX=x;atZ=z;near=[];goal=0
  for(const l of graph.lanes){
   let inside=0
   for(let i=0;i<=l.n;i+=8)if((l.x[i]-x)**2+(l.z[i]-z)**2<view*view)inside++
   if(!inside)continue
   const share=min(l.len,inside*8*l.h)*want(l)*(l.dead||l.yard?0:1)
   if(share>0&&l.len>11&&!shut(l)){goal+=share;near.push([l,share])}
  }
 }
 function free(x,z,room){for(const c of cars)if((c.x-x)**2+(c.z-z)**2<room*room)return false;return true}
 function populate(x,z,flow,all,obstacles){
  const target=min(limit,goal*flow)
  let tries=all?600:3
  while(cars.length<target&&tries-->0){
   let r=rnd()*goal,l=null
   for(const [a,w] of near){r-=w;if(r<=0){l=a;break}}
   if(!l)continue
   // Streets that go on beyond the map bring their cars in at the edge.
   const s=l.entry&&!all?3:3+rnd()*(l.len-6),[X,Z]=at(l,s,tmp),d=hypot(X-x,Z-z)
   if(d>view-4||d<26||!all&&!(l.entry&&d>60)&&d<view-45&&(d<70||seen(X,Z)))continue
   const v=min(l.cap[floor(s/l.h)],speedOf(l))*.75
   if(!free(X,Z,all?13:18+v)||l.stop-s<3+v*v/3&&l.to?.busy)continue
   if(obstacles.some(list=>list.some(b=>!b.disabled&&(b.x-X)**2+(b.z-Z)**2<100)))continue
   if(rail&&rail(X,Z,dir(l,s))<14+v*v/3)continue
   make(l,s,v)
  }
 }
 const speedOf=l=>l.w>=7?12.4:l.w>=6?9.6:l.w<4.8?6.5:7.6
 // ---- permits ----
 const stopAt=(c,k)=>c.from[k-1]+c.path[k-1].stop
 function mustYield(m,o){
  if(m.from.light&&o.from.light)return m.turn<-.5&&o.turn>-.5&&cos(m.inn-o.inn)<-.5
  if(m.from.rank!==o.from.rank)return m.from.rank<o.from.rank
  const r=wrap(o.inn-m.inn)
  if(abs(r)>2.3)return m.turn<-.5&&o.turn>-.5
  return r<-.45
 }
 for(const m of graph.moves)m.inn=dir(m,.5)
 for(const j of graph.junctions)j.asks=[]
 function space(c,k){
  // Room behind the junction, up to the next line where this car may have to wait.
  const from=c.from[k]+c.path[k].len,need=2*c.length+1.2,m=c.path[k]
  let room=1e9
  for(const o of around.along(c,k)){
   if(o===c)continue
   const i=c.path.indexOf(o.path[o.on],k)
   if(i<0)continue
   if(i===k){if(o.permits.includes(m))room-=2*o.length+1.6;continue}
   const rear=c.from[i]+o.u-o.from[o.on]-o.length
   // Count on somebody driving on only if he may, not if he is about to wait himself.
   room=min(room,rear+(o.next&&o.next.dist<16?0:min(o.v*1.3,7))-from)
  }
  for(const o of m.junction.cars)if(o!==c&&o.path[o.on]!==m&&o.path[o.on]?.kind==='move'&&o.path[o.on].to===m.to)room-=2*o.length+1.6
  if(room<need)return 'space'
  for(let i=k+2;i<c.path.length;i+=2){
   const s=stopAt(c,i)-from
   if(c.path[i].junction.busy&&!c.permits.includes(c.path[i]))return s>=need?'':i
   if(s>=need)break
  }
  return ''
 }
 function allowed(c,k,dist,depth,env){
  const m=c.path[k],j=m.junction,light=m.from.light?lights(m.from,m):2
  if(light!==2)return 'red'
  const {conflicts}=m
  for(const o of j.cars){
   if(o===c)continue
   const mo=o.permits.find(q=>q.junction===j),hit=conflicts.get(mo)
   if(!hit)continue
   const s=o.u-o.from[o.path.indexOf(mo)],rear=s-o.length,front=s+o.length
   if(rear>hit.b1+.4)continue
   // He stands with his tail in the junction, but beside my way: pass him.
   if(front>.3&&c.still>7&&o.v<.15&&o.still>4&&(!o.stay||o.stay===c)&&past(c,m,o)){c.pass.push(o);continue}
   // On a ring only those count who will be there soon.
   if(m.ring){
    const t=(max(0,dist)+m.from.len-m.from.stop+m.join*.8)/max(2.6,(c.v+4.6)/2)
    if(hit.b0-front>max(o.v,4)*t-3.5)continue
   }
   return 'cross'
  }
  if(m.ring){
   let n=0;for(const o of j.cars)n++
   if(n>=m.ring.room)return 'full'
  }else for(const {car:o,m:mo,dist:d} of j.asks){
   if(o===c||c.permits.includes(mo)||!conflicts.has(mo)||o.permits.includes(mo))continue
   const hit=conflicts.get(mo)
   if(j.let===c)continue
   if(j.let===o&&(dist>c.v*c.v/5+1||c.v<.3))return 'let'
   if(o.why==='red'||!mustYield(m,mo))continue
   if(o.v<.6&&d<4){if(o.why==='space'||o.why==='way'||o.wait<c.wait)continue;return 'yield'}
   if(o.why==='space'&&o.v<2)continue
   const mine=max(0,dist)+m.from.len-m.from.stop+hit.a1+2*c.length,t=mine/max(3,(c.v+6.5)/2),his=(max(0,d)+hit.b0)/max(o.v,2.5)
   if(his<t+(c.wait>12?.3:1))return 'yield'
  }
  // The player drives by nobody's rules. Do not pull out in front of him.
  const p=env.player
  if(p&&p.driving&&abs(p.speed)>.8)for(let t=0;t<2.6;t+=.5){
   const X=p.x+p.vx*t,Z=p.z+p.vz*t
   if((X-c.x)*sin(c.yaw)-(Z-c.z)*cos(c.yaw)<1&&cos(p.yaw-c.yaw)>.7)break
   for(let i=0;i<=m.n;i+=2)if((m.x[i]-X)**2+(m.z[i]-Z)**2<6.5)return 'player'
  }
  const r=space(c,k)
  if(r==='')return ''
  if(typeof r==='string'||depth>3)return 'space'
  const next=allowed(c,r,dist+c.from[r]-c.from[k],depth+1,env)
  if(next)return next==='red'?'red':'space'
  c.also.push(c.path[r]);return ''
 }
 // ---- what lies on the ground ahead ----
 const line=[]
 function sweep(c,reach){
  const front=c.u+c.length,n=ceil(reach/.9);let i=find(c,front)
  for(let k=0;k<=n;k++){
   const u=front+k*.9;if(u>c.end)return k
   while(i<c.path.length-1&&u>=c.from[i+1])i++
   const s=c.path[i],f=max(0,min(s.n-.001,(u-c.from[i])/s.h)),a=floor(f),t=f-a,q=line[k]||(line[k]=[0,0,0,0])
   const dx=s.x[a+1]-s.x[a],dz=s.z[a+1]-s.z[a],l=hypot(dx,dz)||1
   q[0]=s.x[a]+dx*t;q[1]=s.z[a]+dz*t;q[2]=dx/l;q[3]=dz/l
   if(c.shift){q[0]-=q[3]*c.shift;q[1]+=q[2]*c.shift}
  }
  return n+1
 }
 const slab={width:1,length:.5}
 function touch(c,n,b,side){
  // Metres until the body of c meets b, or -1.
  const bx=sin(b.yaw||0),bz=-cos(b.yaw||0)
  for(let k=0;k<n;k++){
   const [x,z,ux,uz]=line[k],dx=b.x-x,dz=b.z-z,f=dx*ux+dz*uz
   const co=abs(ux*bx+uz*bz),si=abs(ux*bz-uz*bx)
   if(abs(f)>b.length*co+b.width*si+.45)continue
   if(abs(dx*uz-dz*ux)>=c.width+side+b.width*co+b.length*si)continue
   // Two boxes at an angle are not as wide as the sum of their corners.
   if(b.length>1){slab.width=c.width+side+.15;if(!overlap(x,z,Math.atan2(ux,-uz),slab,b))continue}
   return max(0,k*.9-.45)
  }
  return -1
 }
 function matters(c,o){
  const s=o.path[o.on]
  if(c.path.includes(s))return true
  if(s.kind==='lane')for(const l of s.beside)if(c.path.includes(l))return true
  const facing=cos(o.yaw-c.yaw)
  if(s.kind==='lane'){
   if(facing<-.3)return o.u-o.length<o.from[o.on]&&o.on>0&&relates(c,o.path[o.on-1])
   return o.u-o.length<o.from[o.on]&&o.on>0?relates(c,o.path[o.on-1])||c.path.includes(o.path[o.on-1]):false
  }
  return relates(c,s)
 }
 function relates(c,m){
  if(m.kind!=='move')return false
  if(c.path.includes(m.to)||c.path.includes(m.from))return true
  for(const q of c.path)if(q.kind==='move'&&(q.from===m.from||q.conflicts.has(m)||m.conflicts.has(q)))return true
  return false
 }
 // Exact rectangles, used for the last check before a car moves.
 function overlap(x,z,yaw,a,b,room=0){
  const dx=b.x-x,dz=b.z-z,r=a.length+b.length+2;if(dx*dx+dz*dz>r*r)return false
  const s=sin(yaw),k=cos(yaw),S=sin(b.yaw||0),K=cos(b.yaw||0),cr=abs(s*K-k*S),co=abs(s*S+k*K)
  return abs(dx*k+dz*s)<a.width+room+b.width*co+b.length*cr&&abs(dx*s-dz*k)<a.length+room+b.width*cr+b.length*co&&
   abs(dx*K+dz*S)<b.width+room+a.width*co+a.length*cr&&abs(dx*S-dz*K)<b.length+room+a.width*cr+a.length*co
 }
 // Would c on the turn m, and just behind it, stay clear of o as o stands now?
 function past(c,m,o){
  for(const s of [m,m.to])for(let i=0;i<=min(s.n,s===m?1e9:7);i++){const a=min(i,s.n-1);if(overlap(s.x[i],s.z[i],Math.atan2(s.x[a+1]-s.x[a],s.z[a]-s.z[a+1]),c,o,.18))return false}
  return true
 }
 function idm(v,v0,gap,dv){
  const free=1-(v/max(.1,v0))**4
  if(gap>1e6)return DRIVE.accel*max(-1.5,free)
  const want=DRIVE.gap+max(0,v*DRIVE.time+v*dv/(2*sqrt(DRIVE.accel*DRIVE.brake)))
  return DRIVE.accel*(max(-1.5,free)-(want/max(.25,gap))**2)
 }
 // ---- one step ----
 // env: {x,z,flow,player:{x,z,yaw,vx,vz,speed,width,length,driving,level}|null,obstacles:[lists]}
 function step(dt,env){
  frame++;clock+=dt
  const {x,z}=env,jump=hypot(x-atX,z-atZ),obstacles=env.obstacles||[]
  for(const j of asked)j.asks.length=0
  asked.length=0
  if(jump>25||!near.length&&!seeded){
   if(jump>90&&seeded)for(const c of [...cars])if(hypot(c.x-x,c.z-z)>view)remove(c)
   local(x,z)
   if(jump>90||!seeded){seeded=true;populate(x,z,env.flow??1,true,obstacles)}
  }
  for(let i=0;i<cars.length;){
   const c=cars[i]
   c.d=hypot(c.x-x,c.z-z)
   if((c.d>view+18||c.done==='exit'||cars.length>min(limit,goal*(env.flow??1))+3&&c.d>90&&!seen(c.x,c.z)||c.done==='home'&&c.d>45&&!seen(c.x,c.z))&&!(c.yard?.live&&c.d<280))remove(c)
   else i++
  }
  populate(x,z,env.flow??1,false,obstacles)
  around.build(cars);firstInLane.clear()
  // Who comes up to which junction.
  for(const c of cars){
   c.next=null
   for(let k=max(1,c.on);k<c.path.length;k++){
    const m=c.path[k]
    if(m.kind!=='move'||!m.junction.busy||c.permits.includes(m))continue
    const d=stopAt(c,k)-c.u-c.length
    // Already standing over the line without a permit: ask at once.
    if(c.from[k]+m.len<c.u-c.length)continue
    // One request per driver. The first request schedules this junction.
    const q=c.request??={car:c,m,k,dist:d},j=m.junction
    q.m=m;q.k=k;q.dist=d;c.next=q
    if(!j.asks.length)asked.push(j)
    firstInLane.set(m.from,min(d,firstInLane.get(m.from)??Infinity))
    j.asks.push(c.next);break
   }
  }
  for(const j of asked){
   if(j.asks.length>1)j.asks.sort(priority)
   if(j.let&&(j.let.gone||j.let.next?.m.junction!==j||j.let.why==='space'||j.let.why==='red'))j.let=null
   if(!j.let)for(const q of j.asks)if((q.car.wait>16&&q.car.why==='yield'||q.car.wait>60&&q.car.why==='cross')&&q.dist<3){j.let=q.car;break}
   for(const q of j.asks){
    const c=q.car
    if(q.dist>c.v*c.v/4.2+c.v*1.3+5){if(c.why!=='way')c.why='';continue}
    // Somebody of the same lane is first.
    if(firstInLane.get(q.m.from)<q.dist-.5){c.why='row';continue}
    c.also??=[];c.also.length=0
    c.pass??=[];c.pass.length=0
    c.why=allowed(c,q.k,q.dist,0,env)
    // Whom he passes there stays put until he is through.
    if(c.why==='')for(const o of c.pass){o.stay=c;o.stayAt=j;o.staySince=clock}
    if(c.why==='')for(let i=-1;i<c.also.length;i++){
     const m=i<0?q.m:c.also[i]
     if(!c.permits.includes(m)){c.permits.push(m);m.junction.cars.add(c);if(j.let===c)j.let=null}
    }
   }
  }
  if(careful)care.look(env,obstacles,clock)
  for(const c of cars){if(careful&&!c.off&&!c.done)care.judge(c,dt,env,obstacles);plan(c,dt,env,obstacles)}
  // A gridlocked driver may leave during move(). Advance only if its
  // successor did not just slide into the slot, otherwise it misses a tick.
  for(let i=0;i<cars.length;){
   const c=cars[i],old=around.cell(c)
   move(c,dt,env,obstacles);around.moved(c,old)
   if(cars[i]===c)i++
  }
 }
 function plan(c,dt,env,obstacles){
  const front=c.u+c.length,v=c.v
  // Bends and limits, seen as far as it takes to slow down.
  const on=c.path[c.on];let v0=speedOf(on.kind==='move'?on.from:on)*c.pref
  for(let d=0,i=c.on;d<=min(48,v*v/3.2+6);d+=2){
   const u=c.u+d;if(u>c.end)break
   while(i<c.path.length-1&&u>=c.from[i+1])i++
   const s=c.path[i],q=s.cap[min(s.n,floor((u-c.from[i])/s.h))]*(c.big?.8:1)
   v0=min(v0,sqrt(q*q+3.2*d))
  }
  if(c.racing&&on.kind==='lane')v0=min(34,v0*1.85)
  // Somebody nearly drove into him: he needs a moment.
  if(c.shaken>clock&&c.care===undefined)v0*=.7
  const before=c.lead;c.lead=null;c.cause=''
  if(c.passing)for(const [b,p] of c.passing)if(hypot(b.x-p[0],b.z-p[1])>.15||(b.x-c.x)*sin(c.yaw)-(b.z-c.z)*cos(c.yaw)<-c.length-.5||hypot(b.x-c.x,b.z-c.z)>9)c.passing.delete(b)
  let a=v>v0?max(-3,(v0-v)*2):idm(v,v0,1e9,0)
  const hold=(gap,speed,cause,who)=>{const b=idm(v,v0,gap,v-speed);if(b<a){a=b;c.cause=cause;c.lead=who||null}}
  // Lines: the first turn without a permit, the end of the way, a barrier.
  if(c.next){
   const d=c.next.dist;c.line=d
   if(d>-1.2||c.path[c.on].kind==='lane')hold(max(.05,d)+DRIVE.gap-.35,0,c.why||'line')
  }
  if(c.last==='home')hold(max(0,c.end-front-.8)+DRIVE.gap-.1,0,'home')
  // Into a bay the car rolls to an exact stop, with the foot over the brake.
  if(c.last==='bay'){const rest=c.end-front-.9;a=min(a,(sqrt(2*.8*max(0,rest))-v)*4);if(rest<.03&&v<.3)c.done='bay'}
  if(c.hold!==undefined)hold(c.hold+DRIVE.gap-.1,0,'rail')
  if(c.last==='exit'&&c.end-front<2)c.done='exit'
  if(rail){
   if(c.barrier===undefined||(frame+c.id)%5===0||c.barrier<12)c.barrier=rail(c.x,c.z,c.yaw)
   else if(c.barrier<1e6)c.barrier-=v*dt
   if(c.barrier<60&&c.barrier>=0)hold(max(0,c.barrier-c.length-1)+DRIVE.gap-.1,0,'rail')
  }
  const reach=min(55,v*v/4+v*1.6+9),n=sweep(c,reach),bent=s=>s?.kind==='move'&&(s.ring||abs(s.turn)>.3),bend=bent(on)||bent(c.path[c.on-1])&&c.u-c.from[c.on]<c.length+3||bent(c.path[c.on+1])&&c.from[c.on+1]-front<3
  // Zebras ahead: free for the people on it, and never a place to stand.
  for(let i=c.on;i<c.path.length&&c.from[i]-front<reach;i++)if(c.path[i].zebras)for(const q of c.path[i].zebras){
   const at=c.from[i]+q.u,d=at-front-ZEBRA-.3;if(d<-.6||d>reach||d<v*v/9)continue
   let stop='',who=null
   for(const list of obstacles)for(const b of list){
    if(!(b.length<.6))continue
    const ex=b.x-q.x,ez=b.z-q.z;if(ex*ex+ez*ez>64)continue
    const h=[sin(b.yaw||0),-cos(b.yaw||0)],s=ex*h[0]+ez*h[1]
    if(abs(ex*h[1]-ez*h[0])<ZEBRA+.4&&s<c.width+.75){stop='foot';who=b;break}
   }
   if(!stop)for(const o of around.along(c,i)){
    if(o===c||o.v>1.6)continue
    const k=c.path.indexOf(o.path[o.on],i);if(k<0)continue
    const rear=c.from[k]+o.u-o.from[o.on]-o.length
    if(rear>at-ZEBRA&&rear<at+ZEBRA+2*c.length+1.2){stop='car';who=o;break}
   }
   if(stop)hold(max(.05,d)+DRIVE.gap-.2,0,stop,who)
  }
  for(const o of around.near(c,reach+3)){
   if(o===c)continue
   const dx=o.x-c.x,dz=o.z-c.z,far=reach+c.length+o.length+3
   if(dx*dx+dz*dz>far*far||dx*sin(c.yaw)-dz*cos(c.yaw)<-3||abs(o.level-c.level)>1.85&&!c.path.includes(o.path[o.on])||!matters(c,o))continue
   const g=touch(c,n,o,o.path[o.on].free||c.path[c.on].free?.34:.14);if(g<0||ahead(c,o))continue
   hold(g,max(0,o.v*cos(o.yaw-c.yaw)),'car',o)
  }
  for(const list of obstacles)for(const b of list){
   if(b.disabled||abs((b.level||0)-(c.level||0))>1.85)continue
   const dx=b.x-c.x,dz=b.z-c.z,far=reach+c.length+8;if(dx*dx+dz*dz>far*far)continue
   const foot=b.length<.6,slim=foot&&{x:b.x,z:b.z,yaw:0,width:.22,length:.22},at=foot?{x:b.x,z:b.z,yaw:0,width:.35,length:.35}:b;let g=foot&&c.passing?.has(b)?touch(c,n,slim,.04):touch(c,n,at,foot?.55:.2)
   // In a bend the tail cuts the corner: somebody beside the bonnet counts as well.
   if(foot&&g<0&&bend&&!c.passing?.has(b)&&dx*dx+dz*dz<30&&!clears(c,slim)&&!overlap(c.x,c.z,c.yaw,c,slim,.12))g=0
   // Somebody on foot who stands beside the way, because this car is in his: roll on past him.
   if(foot&&g>=0&&c.still>1.5&&!c.passing?.has(b)&&before===b&&(clears(c,slim)||c.still>8&&clears(c,slim,-.02))){(c.passing??=new Map()).set(b,[b.x,b.z]);g=-1}
   if(g>=0)hold(foot?max(.05,g-.7):g,foot?0:max(0,(b.vx||0)*sin(c.yaw)-(b.vz||0)*cos(c.yaw)),foot?'foot':'thing',b)
  }
  const p=env.player
  if(p&&abs((p.level||0)-(c.level||0))<1.85&&hypot(p.x-c.x,p.z-c.z)<reach+9){
   const g=touch(c,n,p.driving?p:{x:p.x,z:p.z,yaw:0,width:.35,length:.35},p.driving?.2:.5)
   if(g>=0)hold(p.driving?g:max(.05,g-.8),p.driving?max(0,p.vx*sin(c.yaw)-p.vz*cos(c.yaw)):0,'player',p)
  }
  if(c.care<0&&c.care<a){a=c.care;c.cause='danger';c.lead=c.peril}
  else if(c.care>0&&a>-.6&&(!c.cause||c.cause==='player'))a=c.care
  a=max(-DRIVE.hard,min(max(DRIVE.accel,c.care||0),a))
  // The foot moves over in a moment, only an emergency is sudden.
  if(c.racing&&a>0)a*=1.8
  c.a=a<-3.5?a:c.a+max(-9*dt,min(5*dt,a-c.a))
 }
 // Two that run together side by side: the one nearer to the common way goes first.
 function ahead(c,o){
  const mc=c.path[c.on],mo=o.path[o.on];if(mc.kind!=='move'||mo.kind!=='move'||mc===mo)return false
  const hit=mc.conflicts.get(mo)||flip(mo.conflicts.get(mc));if(!hit||cos(o.yaw-c.yaw)<.3)return false
  const mine=hit.a1-(c.u-c.from[c.on]),his=hit.b1-(o.u-o.from[o.on]),turn=c.still>3&&o.still>3&&floor(clock/4)%2
  return (mine===his?c.id<o.id:mine<his)!==!!turn
 }
 const flip=h=>h&&{a0:h.b0,a1:h.b1,b0:h.a0,b1:h.a1}
 // Does the whole body, tail included, pass b with a hand's breadth on the way ahead?
 function clears(c,b,room=.12){
  const keep=[c.u,c.x,c.z,c.yaw,c.on];let ok=true
  for(let d=0;ok&&d<4*c.length+1;d+=.4){c.u=min(c.end-.1,keep[0]+d);pose(c);ok=!overlap(c.x,c.z,c.yaw,c,b,room)}
  ;[c.u,c.x,c.z,c.yaw,c.on]=keep;return ok
 }
 // Somebody on foot cannot go on, because this car stands on his line: roll back a little.
 function giveRoom(c,dt,env,obstacles){
  const b=c.cause==='foot'&&c.still>2.5?c.lead:null,e=c.eyes
  if(!b||b.path){c.eyes=null;if(!(c.retreat>0))return false}
  else if(e?.b!==b||hypot(e.x-b.x,e.z-b.z)>.3){c.eyes={b,x:b.x,z:b.z,at:clock};if(!(c.retreat>0))return false}
  else if(!(c.retreat>0)&&clock-e.at>2&&clock>(c.tried||0)){
   const need=c.length+1.3-((b.x-c.x)*sin(c.yaw)-(b.z-c.z)*cos(c.yaw))
   if(need>.3&&need<c.length+1.9)c.retreat=need;c.tried=clock+6
  }
  if(!(c.retreat>0))return false
  const keep=[c.u,c.x,c.z,c.yaw,c.on]
  c.u-=.55*dt;c.retreat-=.55*dt;pose(c)
  const p=env.player
  const behind=cars.find(o=>o!==c&&abs(o.level-c.level)<1.85&&hypot(o.x-c.x,o.z-c.z)<hypot(o.x-keep[1],o.z-keep[2])&&overlap(c.x,c.z,c.yaw,c,o,.25))
  // The one behind makes room as well, if he can.
  if(behind&&behind.still>1&&!behind.done&&!(behind.retreat>0))behind.retreat=min(2.5,c.retreat+.4)
  if(c.u-c.length<c.from[0]+.1||behind||obstacles.some(l=>l.some(b=>!b.disabled&&(b.x-c.x)*sin(c.yaw)-(b.z-c.z)*cos(c.yaw)<-c.length*.8&&hypot(b.x-c.x,b.z-c.z)<c.length+1.6))||p&&hypot(p.x-c.x,p.z-c.z)<c.length+2.6){[c.u,c.x,c.z,c.yaw,c.on]=keep;c.retreat=0;return false}
  c.v=0;c.a=0;c.rollback=clock;c.still+=dt;if(level)c.level=level(c.x,c.z,c.yaw)
  return true
 }
 const shoulderEdge={v:0}
 function move(c,dt,env,obstacles){
  if(giveRoom(c,dt,env,obstacles))return
  // Stay put for the one who passes, unless he does not get on himself.
  if(c.stay&&(c.stay.gone||clock-c.staySince>8&&c.stay.still>5||!c.stayAt.cars.has(c.stay)))c.stay=null
  let v=max(0,c.v+c.a*dt);if(c.stay)v=0;if(v<.05&&c.a<=.05||c.rest>clock||c.done==='home'||c.done==='bay')v=0
  if(v>0){
   const u=c.u,x=c.x,z=c.z,yaw=c.yaw,on=c.on,w=c.lead&&!c.lead.path?c.lead:null,beside=c.shift||0,slip=c.slip
   if(careful)care.sway(c,dt,v)
   c.u+=(c.v+v)/2*dt;pose(c)
   // Never into a body that is not touched yet.
   // Who has stood corner to corner for a long time squeezes past by a hand's breadth.
   let hit=null;const room=c.still>14?-.012*min(8,c.still-14):.02
   for(const o of around.near(c,2)){
    if(o===c||abs(o.level-c.level)>=1.85)continue
    for(let j=0;j<3;j++){
     const r=j===0?room:j===1?-.04:-.07
     if(overlap(c.x,c.z,c.yaw,c,o,r)&&!overlap(x,z,yaw,c,o,r)){hit=o;break}
    }
    if(hit)break
   }
   if(!hit&&env.player&&abs((env.player.level||0)-(c.level||0))<1.85&&overlap(c.x,c.z,c.yaw,c,env.player,.03)&&!overlap(x,z,yaw,c,env.player,.03))hit=env.player
   if(!hit&&w&&overlap(c.x,c.z,c.yaw,c,w,.02)&&!overlap(x,z,yaw,c,w,.02))hit=w
   if(!hit&&c.passing)for(const b of c.passing.keys())if(overlap(c.x,c.z,c.yaw,c,{x:b.x,z:b.z,yaw:0,width:.22,length:.22},-.03)){hit=b;c.passing.delete(b);break}
   // The shoulder can be occupied between two planning ticks (e.g. a
   // pedestrian stepping off the kerb). Check only active lateral moves.
   if(!hit&&c.shoulder&&care.obstructed(c,c,env)){
    hit=shoulderEdge
    c.side=0;c.careUntil=0
   }
   if(!hit&&(c.shoulder||c.shift!==beside&&(c.shift||beside))){
    outside:for(const list of obstacles)for(const b of list){
     if(b.disabled||abs((b.level||0)-(c.level||0))>1.85||abs(b.x-c.x)+abs(b.z-c.z)>14)continue
     if(overlap(c.x,c.z,c.yaw,c,b,.02)&&!overlap(x,z,yaw,c,b,.02)){hit=b;break outside}
    }
   }
   if(hit){c.u=u;c.x=x;c.z=z;c.yaw=yaw;c.on=on;c.shift=beside;c.slip=slip;c.sway=0;c.careUntil=0;v=0;c.a=0;c.cause='hold';c.lead=hit;c.held=hit;c.heldAt=clock;c.rest=clock+.5;stats.held=(stats.held||0)+1}
  }
  c.v=v;if(level)c.level=level(c.x,c.z,c.yaw);else c.level=0
  // Permits end behind the junction. One that cannot be used goes back.
  for(let i=c.permits.length-1;i>=0;i--){
   const m=c.permits[i],k=c.path.indexOf(m),s=k<0?1e9:c.u-c.from[k]
   if(s-c.length>m.len){c.permits.splice(i,1);m.junction.cars.delete(c);log?.pass?.(c,m);continue}
   if(s+c.length<0){
    const d=k>0?stopAt(c,k)-c.u-c.length:0
    const late=m.from.light&&lights(m.from,m)!==2&&d>v*v/6+.3,idle=v<.3&&(c.idle=(c.idle||0)+dt)>4
    if(d>-.3&&(late||idle)){c.permits.splice(i,1);m.junction.cars.delete(c);c.idle=0}
   }else c.idle=0
  }
  if(v<.25){c.still+=dt;c.wait+=dt}else{c.still=0;if(v>2.2||!c.next||c.next.dist>12)c.wait=max(0,c.wait-dt*4)}
  if(c.last==='home'&&c.v===0&&c.end-c.u-c.length<1.6&&!c.done){c.done='home';stats.home++}
  watch(c)
  // Indicators: early before a turn, on a ring just before the exit.
  c.signal=0
  if(!c.done)for(let k=c.on;k<c.path.length&&c.from[k]-c.u<32+v;k++){
   const m=c.path[k];if(m.kind!=='move'||m.free)continue
   if(m.ring){const s=c.u-c.from[k];if(m.sweep<1.3||s>m.leave-11)c.signal=1}
   else if(m.turn>.42)c.signal=1;else if(m.turn<-.42)c.signal=-1
   if(c.signal||m.junction.busy)break
  }
  trim(c);extend(c)
 }
 // A light, a barrier, people, or a queue that ends at one of them.
 function excused(c){for(let q=c,k=0;q&&k<12;k++,q=q.lead)if(['red','rail','foot','player','danger','home'].includes(q.cause)||q.why==='red')return true;return false}
 // A car that stands without a light, a barrier or a home. Nobody disappears in view.
 function watch(c){
  if(c.still<10||c.done||c.path[c.on].yard||c.retreat>0)return
  const o=c.lead
  if(c.still<24||excused(c))return
  if(c.d>60&&!seen(c.x,c.z)||c.d>150&&c.still>60){stats.freed++;log?.freed?.(c);remove(c);return}
  // Two that stand in each other's way: whoever is still on his lane, or came later, rolls back.
  const other=cars.find(q=>q!==c&&q.still>8&&(q.lead===c||q.held===c&&clock-q.heldAt<2)&&(q===o||c.held===q&&clock-c.heldAt<2||o?.path===undefined))
  if(other&&clock>(c.tried||0)){
   const mine=c.path[c.on].kind==='lane',his=other.path[other.on].kind==='lane'
   if(mine!==his?mine:c.id>other.id||other.triedAt>clock-12){c.retreat=1.8;c.tried=clock+14;c.triedAt=clock;return}
  }
  // Two that wait for each other: the one with less of the junction before it goes first.
  if(o?.path&&o.lead===c&&o.still>8&&c.id<o.id){c.past.length=0;const k=c.path.findIndex((m,i)=>i>c.on&&m.kind==='move'&&!c.permits.includes(m));if(k>0){c.path.length=k;c.from.length=k;c.end=c.from[k-1]+c.path[k-1].len;c.last=null;extend(c)}}
  if(c.still>40&&(c.why==='space'||c.why==='yield')&&c.next&&c.next.dist<4){
   // Another exit, if the one in mind stays shut.
   const k=c.next.k;if(k>c.on){for(const q of c.path.slice(k))if(q.claim===c){q.claim=null;c.claim=null}c.path.length=k;c.from.length=k;c.end=c.from[k-1]+c.path[k-1].len;c.last=null;c.still=26;extend(c)}
  }
 }
 // A car that stands in a bay is out of the traffic until it leaves again.
 function stand(kind,s){const d=dims?dims(kind):{width:.92,length:2.2,base:2.6},c={id:count++,type:kind,...d,big:false,path:[s],from:[0],end:s.halt+d.length+.9,u:s.halt,v:0,a:0,past:[s.link],pref:.95,wait:0,still:0,permits:[],why:'',last:'bay',done:'bay',born:clock,visited:true};pose(c);c.level=level?level(c.x,c.z,c.yaw):0;return c}
 const lift=c=>{const i=cars.indexOf(c);if(i>=0)cars.splice(i,1);for(const m of c.permits)m.junction.cars.delete(c);c.permits=[]},put=c=>{cars.push(c)}
 function reset(){api.yards?.reset();for(const c of [...cars])remove(c);seeded=false;atX=atZ=1e9;near=[]}
 const care=caution({spot,overlap,near:(c,r)=>around.near(c,r)})
 for(const r of graph.rings)r.room=max(2,floor(2*PI*r.r/11))
 const api={cars,step,stand,lift,put,yards:null,reset,remove,stats,make,overlap,care:care.stats,refresh(){atX=1e9;near=[]},get goal(){return goal},get clock(){return clock}}
 return api
}
