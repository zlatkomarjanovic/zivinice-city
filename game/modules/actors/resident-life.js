// The day of the permanent people: they leave their door, walk through the town to
// work, to school, to their café, stand about with friends and go home at night. Some of
// them follow the player for a while.
// Own walking instead of the sampled paths of crowd.js: a route through the same net of
// footpaths, one step after the other, with a limited rate of turn, so nobody jumps,
// spins or changes direction for no reason.
import {RESIDENTS,PLACES,doing,siteOf,resident} from './residents.js'
import {NEWS} from './dialogue.js'
import {SEAT} from './court-walk.js'
const {sin,cos,PI,floor,hypot,min,max,abs,atan2,exp}=Math
const wrap=a=>atan2(sin(a),cos(a)),clamp=(v,a,b)=>v<a?a:v>b?b:v
const hash=i=>{const v=sin(i*43.773+861)*19518.453;return v-floor(v)}
const CELL=8,STEP=5,REACH=15,ASIDE=[0,.7,-.7,1.4,-1.4,2.1,-2.1]
const OPEN_AIR=new Set(['mirsad','zehra','haris','damir'])

// The net: places every few metres along the footpaths. Neighbours on a path are joined,
// other places close by are joined when the ground between them can be walked. That
// check is made when a route first asks for it. The ground may be a carriageway, at a price.
export function createNet(tracks,free,lane,crossings=[]){
 const nodes=[],cells=new Map(),key=(x,z)=>floor(x/REACH)*4096+floor(z/REACH)
 for(const r of tracks){
  const n=max(1,Math.round(r.total/STEP)),out=[0,0,0]
  for(let i=0;i<=n;i++){
   r.sample(r.total*i/n,0,out)
   const q={i:nodes.length,x:out[0],z:out[1],next:[],asked:false,r}
   if(i){const p=nodes[q.i-1],d=hypot(p.x-q.x,p.z-q.z);p.next.push([q,d]);q.next.push([p,d])}
   nodes.push(q)
   const k=key(q.x,q.z);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(q)
  }
 }
 const around=(x,z,rings=1)=>{const l=[],I=floor(x/REACH),J=floor(z/REACH);for(let i=I-rings;i<=I+rings;i++)for(let j=J-rings;j<=J+rings;j++){const c=cells.get(i*4096+j);if(c)l.push(...c)}return l}
 // Join the two actual kerbs with one edge. No waiting places on asphalt.
 for(const [a,b] of crossings){
  const r={marked:true},edge=[]
  for(const [x,z] of [a,b]){
   const q={i:nodes.length,x,z,next:[],asked:false,r}
   nodes.push(q);edge.push(q)
   const k=key(x,z);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(q)
  }
  const [u,v]=edge,d=hypot(u.x-v.x,u.z-v.z)
  u.next.push([v,d]);v.next.push([u,d])
 }
 // A route may cross a road. A shortcut must never erase the route to
 // the crossing, nor run along the road instead of using the pavement.
 function shortcut(ax,az,bx,bz){
  if(hypot(ax-bx,az-bz)>28||lane(bx,bz)||lane(ax,az))return false
  return !!price(ax,az,bx,bz,true)
 }
 // Price of the straight line, or 0 if something is in the way.
 function price(ax,az,bx,bz,pavementOnly=false){
  const d=hypot(bx-ax,bz-az),n=max(2,Math.ceil(d/(pavementOnly?.36:.75)));let road=0,off=false
  for(let k=1;k<n;k++){const x=ax+(bx-ax)*k/n,z=az+(bz-az)*k/n;if(!free(x,z))return 0
   if(lane(x,z)){
    if(pavementOnly||off)return 0
    road++
   }else if(road)off=true
  }
  return road/n*d>13?0:d*1.12+.3+(road?10+road/n*d*4:0)
 }
 function links(q){
  if(q.asked)return q.next
  q.asked=true
  const list=around(q.x,q.z).filter(p=>p!==q&&p.r!==q.r).map(p=>[p,hypot(p.x-q.x,p.z-q.z)]).filter(e=>e[1]<REACH).sort((a,b)=>a[1]-b[1])
  const seen=new Map()
  for(const [p] of list){
   if((seen.get(p.r)||0)>1||seen.size>6&&!p.r.marked)continue
   const c=price(q.x,q.z,p.x,p.z,!!(p.r.marked||q.r.marked))
   if(c){q.next.push([p,c]);p.next.push([q,c]);seen.set(p.r,(seen.get(p.r)||0)+1)}
  }
  return q.next
 }
 function nearest(x,z,sight=false){
  for(const rings of [1,3,8]){
   const list=around(x,z,rings).map(q=>[hypot(q.x-x,q.z-z),q]).sort((a,b)=>a[0]-b[0])
   for(const [,q] of list.slice(0,14))if(!sight||price(x,z,q.x,q.z))return q
   if(list.length)return list[0][1]
  }
 }
 // A* with a limit on the places looked at. It pauses after every place, so a long way
 // through the town is found over many frames.
 function* search(from,to,limit=9000){
  if(from===to)return [from]
  const best=new Map([[from,0]]),back=new Map(),heap=[[0,from]],shut=new Set()
  const push=e=>{let i=heap.push(e)-1;while(i){const p=i-1>>1;if(heap[p][0]<=e[0])break;heap[i]=heap[p];i=p}heap[i]=e}
  const pop=()=>{const top=heap[0],e=heap.pop();if(heap.length){let i=0;for(;;){let c=2*i+1;if(c>=heap.length)break;if(c+1<heap.length&&heap[c+1][0]<heap[c][0])c++;if(heap[c][0]>=e[0])break;heap[i]=heap[c];i=c}heap[i]=e}return top}
  while(heap.length&&shut.size<limit){
   const q=pop()[1]
   if(q===to){const way=[q];let p=q;while(p=back.get(p))way.push(p);return way.reverse()}
   if(shut.has(q))continue
   shut.add(q);yield
   for(const [p,c] of links(q)){const d=best.get(q)+c;if(!(best.get(p)<=d)){best.set(p,d);back.set(p,q);push([d+hypot(p.x-to.x,p.z-to.z),p])}}
  }
  return null
 }
 function route(from,to,limit){const g=search(from,to,limit);for(;;){const q=g.next();if(q.done)return q.value}}
 return {nodes,around,nearest,route,search,price,shortcut}
}

export function residentLife({people,shown,file,near,tracks,crossings=[],seats,open,wall=()=>false,nearCar,lane,heightAt,carComes,crossers,cast,character,hour,openAir=()=>true,loud,stride}){
 const list=[],free=(x,z)=>open(x,z,'zebra')
 let net=null,time=0,frame=0,last=null,rate=0,routed=false
 const taken=new Map()
 function person(card,at){
  const a={id:people.length,known:'resident',resident:card.key?card:null,card,speed:1.12+.32*hash(people.length+17),phase:0,delay:0,pace:0,lastTick:-1,turn:0,lateral:0,social:null,anim:0,
   part:card.part,voice:card.voice,x:at[0],z:at[1],y:0,r:{total:1,sample:()=>[a.x,a.z,a.turn]},inside:true,path:null,leg:0,stuck:0,blend:0,distanceWalked:0}
  const body=cast?.people.find(p=>p.id===card.body)
  if(body){a.body=body;a.female=body.female;a.elder=body.age==='elder';a.child=body.role==='child'}
  character(a)
  a.female=card.sex==='f';a.child=card.age<13;a.elder=card.age>=60;a.school=card.part==='pupil';a.voice=card.voice;a.take=card.take
  if(card.hood){a.hood=card.hood;if(body){a.dyeOf=body.id;a.dye=[card.hood,0x24272c,0]}a.manner='';a.bag=undefined}
  people.push(a);return a
 }
 function build(){
  net=createNet(tracks,free,lane,crossings)
  if(!net.nodes.length)return
  // The seller of the market stands at a stall, the others go through a door.
  for(const p of RESIDENTS)list.push(person(p,p.home))
 }
 // A door: from the footpath straight to the nearest wall.
 const doors=new Map()
 function door(site){
  const k=site.join()
  if(doors.has(k))return doors.get(k)
  const q=net.nearest(...site);let best=null,least=13
  if(!q)return site
  for(let i=0;i<24;i++){
   const t=i*PI/12,s=sin(t),c=-cos(t)
   for(let d=.5;d<least;d+=.35)if(!free(q.x+s*d,q.z+c*d)){
    if(d>.7&&!net.shortcut(q.x,q.z,q.x+s*(d-.5),q.z+c*(d-.5)))break
    least=d;best=[q.x+s*max(0,d-.35),q.z+c*max(0,d-.35)];break
   }
  }
  const at=best||[q.x,q.z];doors.set(k,at);return at
 }
 const others=(a,x,z,room)=>list.some(b=>b!==a&&b.to&&hypot(b.to.x-x,b.to.z-z)<room)
 // Chairs behind glass or inside a solid terrace cannot be reached on foot: nobody is
 // sent there, the player is not offered one, and the waiter needs a way to the table.
 const reach=new Map()
 function within(s){
  let ok=reach.get(s)
  if(ok!==undefined)return ok
  const t=s.table
  // A table upstairs has no stairs in the town, so nobody can get there.
  ok=Math.abs(s.y-heightAt({},s.x,s.z))<1.2
  for(let k=0;k<5&&ok;k++)if(wall(s.x+(t[0]-s.x)*k/4,s.z+(t[2]-s.z)*k/4))ok=false
  if(ok){let shut=0;for(let k=0;k<16;k++)if(wall(t[0]+sin(k*PI/8)*1.02,t[2]-cos(k*PI/8)*1.02))shut++;ok=shut<7}
  reach.set(s,ok);return ok
 }
 // A free chair of a terrace near that place.
 function chair(x,z,reach,who){
  let best=null,least=reach
  for(const s of seats)if(!s.used&&!taken.has(s)){const d=hypot(s.x-x,s.z-z);if(d<least&&within(s)){least=d;best=s}}
  if(best)taken.set(best,who)
  return best
 }
 const letGo=a=>{for(const [s,w] of taken)if(w===a)taken.delete(s)}
 function shelter(d){
  return (d.what==='cafe'||d.what==='walk'||d.what==='spot'&&(d.where==='park'||d.where==='fontana'))&&!openAir()
 }
 function target(a,d,indoors){
  const p=a.resident
  letGo(a)
  if(a.to?.with?.to?.with===a)a.to.with.to.with=undefined
  if(d.what==='home'||d.what==='work'&&!OPEN_AIR.has(p.key)){const [x,z]=door(siteOf(p,d));return {kind:'in',x,z}}
  const site=siteOf(p,d)
  // In bad weather pause the outing at a nearby door.
  if(indoors){const [x,z]=door(site);return {kind:'in',x,z}}
  if(d.what==='cafe'){const s=chair(site[0],site[1],55,a);if(s)return {kind:'seat',x:s.x+sin(s.angle)*.85,z:s.z-cos(s.angle)*.85,seat:s}}
  // In company: beside a friend who is on the way there as well.
  if(d.what==='spot'&&!p.shady)for(const b of list)if(b!==a&&b.to?.where===d.where&&b.to.kind==='stand'&&!b.resident.shady&&b.to.with===undefined)
   for(let k=0;k<8;k++){
    const t=k*PI/4+hash(a.id)*6,x=b.to.x+sin(t)*1.02,z=b.to.z-cos(t)*1.02
    if(free(x,z)&&!lane(x,z)&&!others(a,x,z,.8)&&net.shortcut(x,z,b.to.x,b.to.z)){b.to.with=a;return {kind:'stand',x,z,where:d.where,with:b}}
   }
  const spread=d.what==='walk'?46:p.shady?30:17,pick=net.around(site[0],site[1],d.what==='walk'?4:2).filter(q=>hypot(q.x-site[0],q.z-site[1])<spread&&!lane(q.x,q.z)&&!others(a,q.x,q.z,1.6))
  const q=pick[floor(hash(a.id*3.7+d.k*11.3+floor(time/90))*pick.length)]||net.nearest(...site)||{x:site[0],z:site[1]}
  const side=.5*(hash(a.id+d.k)-.5),x=q.x+side,z=q.z-side
  const safe=!lane(x,z)&&free(x,z)
  return {kind:d.what==='walk'?'walk':'stand',x:safe?x:q.x,z:safe?z:q.z,where:d.where,face:hash(a.id+d.k*5)*2*PI}
 }
 function put(a){
  const t=a.to
  a.ox=a.oz=undefined;a.vx=a.vz=a.pace=a.gait=a.waited=0;a.activity='';a.crossing=false
  a.path=null;a.stuck=0;a.inside=t.kind==='in';a.x=t.x;a.z=t.z;a.blend=0;a.rising=false;a.sat=null
  if(t.kind==='seat'){a.sat=t.seat;a.blend=1}
  a.turn=t.kind==='seat'?t.seat.angle:t.face??a.turn;a.lastTick=-1
 }
 // Short ways at once, for somebody who follows.
 function go(a,x,z){
  if(net.shortcut(a.x,a.z,x,z)){a.path=[[x,z]];a.leg=0;a.stuck=0;return true}
  const from=net.nearest(a.x,a.z,true),to=net.nearest(x,z,true),way=from&&to&&net.route(from,to,500)
  routed=true
  return follow(a,way,x,z)
 }
 function follow(a,way,x,z){
  if(!way)return false
  // Leave out the first places when they lie behind.
  while(way.length>1&&net.shortcut(a.x,a.z,way[1].x,way[1].z))way.shift()
  while(way.length>1&&net.shortcut(way.at(-2).x,way.at(-2).z,x,z))way.pop()
  a.path=[...way.map(q=>[q.x,q.z]),[x,z]];a.leg=0;a.stuck=0;return true
 }
 // Long ways take turns: two milliseconds of a frame, one after the other.
 const queue=[]
 function ask(a,x,z,failed){
  const old=queue.findIndex(j=>j.a===a);if(old>=0)queue.splice(old,1)
  queue.push({a,x,z,failed})
 }
 function think(){
  const end=performance.now()+2
  while(queue.length&&performance.now()<end){
   const j=queue[0],{a,x,z}=j
   if(!j.g){
    if(net.shortcut(a.x,a.z,x,z)){a.path=[[x,z]];a.leg=0;a.stuck=0;queue.shift();continue}
    const from=net.nearest(a.x,a.z,true),to=net.nearest(x,z,true)
    if(!from||!to){queue.shift();j.failed?.();continue}
    j.g=net.search(from,to)
   }
   const q=j.g.next()
   if(q.done){queue.shift();if(!follow(a,q.value,x,z))j.failed?.()}
  }
 }
 // One step along the route. wanted: metres a second.
 function walk(a,dt,wanted,px,pz,far){
  let [tx,tz]=a.path[a.leg]
  while(hypot(tx-a.x,tz-a.z)<(a.leg===a.path.length-1?.22:1.05)){
   if(++a.leg>=a.path.length){a.path=null;return true}
   ;[tx,tz]=a.path[a.leg]
  }
  if(far){
   // Nobody looks: straight from place to place.
   let left=wanted*dt
   while(left>0){
    const d=hypot(tx-a.x,tz-a.z)
    if(d>left){a.x+=(tx-a.x)*left/d;a.z+=(tz-a.z)*left/d;break}
    left-=d;a.x=tx;a.z=tz
    if(++a.leg>=a.path.length){a.path=null;return true}
    ;[tx,tz]=a.path[a.leg]
   }
   a.turn=atan2(tx-a.x,a.z-tz);a.pace=1;return false
  }
  const bearing=atan2(tx-a.x,a.z-tz);let aim=bearing,v=wanted
  const last=a.path.length-1===a.leg,left=hypot(tx-a.x,tz-a.z)
  if(last&&left<1.2)v*=.45+.45*left/1.2
  // At the kerb: look first.
  const sx=sin(a.turn),sz=-cos(a.turn),on=lane(a.x,a.z)
  const bx=sin(bearing),bz=-cos(bearing),crossing=on||lane(a.x+bx*min(left,1),a.z+bz*min(left,1))
  a.crossing=crossing
  if(a.wary>time){v=0;a.pace*=exp(-dt*16);if(!on)a.waited=(a.waited||0)+dt}
  else if(!on&&crossing&&(a.shyUntil>time||carComes({cross:{x:a.x+bx*3.5,z:a.z+bz*3.5}},a.waited||0))){
   // Do not coast across the kerb as the motion blend settles.
   v=0;a.pace=0;a.waited=(a.waited||0)+dt
  }else a.waited=0
  // People on the way: a step to the side in good time, and keep to that side.
  let close=0
  const look=(X,Z,gap)=>{
   const u=X-a.x,w=Z-a.z,d=hypot(u,w)
   if(d>2.4||d<.01)return
   const ahead=(u*sx+w*sz)/d,off=u*-sz+w*sx
   if(ahead<.35||abs(off)>gap)return
   if(!(a.sideUntil>time))a.side=off>0?-1:1
   a.sideUntil=time+.9;close=max(close,1-d/2.4)
   if(d<.62)v*=.15
  }
  const I=floor(a.x/2.4),J=floor(a.z/2.4)
  for(let k=0;k<9;k++){const l=near.get((I-1+k%3)*65536+J-1+(k/3|0));if(l)for(const b of l)if(b!==a)look(b.x,b.z,.62)}
  look(px,pz,.75)
  if(!crossing&&a.bracedAt!==undefined&&time-a.bracedAt<.4){
   a.side=a.braceX*cos(a.turn)+a.braceZ*sin(a.turn)<0?-1:1
   a.sideUntil=time+.26
   close=max(close,.86)
   v*=1-.8*a.braced*(1-clamp((time-a.bracedAt)/.4,0,1))
  }
  // Face alternating directions while checking a crossing. Keep stationary
  // and keep a straight bearing when stepping off the kerb.
  if(a.wary>time){a.activity='';return false}
  if(a.waited>0){
   a.activity='look'
   turnTo(a,bearing+.68*sin(a.waited*3.4+a.id),dt)
   return false
  }
  if(!crossing&&a.sideUntil>time)aim+=a.side*(.25+.65*close)
  const err=wrap(aim-a.turn)
  a.turn+=clamp(err*(1-exp(-dt*6)),-2.6*dt,2.6*dt)
  v*=max(0,cos(wrap(aim-a.turn)))**1.5
  a.pace+=((wanted?v/wanted:0)-a.pace)*(1-exp(-dt*5))
  const l=wanted*a.pace*dt
  if(l>1e-5){
   let way=false
   for(const s of ASIDE){
    const t=a.turn+s,x=a.x+sin(t)*l,z=a.z-cos(t)*l
    if((x-px)**2+(z-pz)**2<.525**2&&(x-px)**2+(z-pz)**2<(a.x-px)**2+(a.z-pz)**2)continue
    if(!on&&lane(x,z)&&(!crossing||Math.abs(wrap(t-bearing))>.46))continue
    if(free(x,z)&&!nearCar(x,z)){a.x=x;a.z=z;way=true;if(s)a.turn+=clamp(s,-1.8*dt,1.8*dt);break}
   }
   a.stuck=way&&hypot(tx-a.x,tz-a.z)<(a.leftOver??1e9)-.0005?max(0,a.stuck-dt):a.stuck+dt
   if(way){a.distanceWalked+=l;a.anim+=l*4.56}
  }else if(!a.waited)a.stuck+=dt*.5
  a.leftOver=hypot(tx-a.x,tz-a.z)
  // Does not get on: try the way anew, and in the end the next place.
  if(a.stuck>2.5){
   const t=a.path.at(-1),next=a.path[a.leg+1]
   a.stuck=0;a.tries=(a.tries||0)+1
   if(a.tries>2&&next&&net.shortcut(a.x,a.z,...next)){a.leg++;a.tries=0}
   else if(a.trail)go(a,t[0],t[1]);else ask(a,t[0],t[1])
  }
  return false
 }
 // Somebody who follows: some steps behind, stops when looked at.
 const follows=a=>a.resident?.shady==='prati'
 let shadow=null
 function trail(a,dt,x,z,yaw,onFoot){
  const s=a.trail,d=hypot(a.x-x,a.z-z),seen=((a.x-x)*sin(yaw)-(a.z-z)*cos(yaw))/(d||1)>.6&&d<16
  s.left-=dt
  if(s.left<0||d>60||!onFoot){a.trail=null;shadow=null;a.again=time+150+120*hash(time);a.plan='';return}
  a.activity=''
  if(seen||d<7){
   // Caught: suddenly very busy with something else.
   s.busy=max(s.busy,1.2)
  }
  s.busy-=dt
  if(s.busy>0||d<8.5){
   a.path=null;rest(a,dt)
   const face=seen?atan2(x-a.x,a.z-z)+1.25*(a.id%2?1:-1):atan2(x-a.x,a.z-z)
   a.turn+=clamp(wrap(face-a.turn)*(1-exp(-dt*4)),-2*dt,2*dt);a.activity=seen?'phone':'look';return
  }
  if((!a.path||time>s.next)&&!routed){s.next=time+1.6;if(!go(a,x,z)){s.left=0;return}}
  if(a.path)walk(a,dt,d>16?1.85:1.35,x,z,false);else rest(a,dt)
 }
 const rest=(a,dt)=>{a.pace*=exp(-dt*6)}
 function turnTo(a,to,dt){a.turn+=clamp(wrap(to-a.turn)*(1-exp(-dt*5)),-2.4*dt,2.4*dt)}
 // Two friends: one tells what happened in town, the other answers.
 function chat(a,b,dt){
  turnTo(a,atan2(b.x-a.x,a.z-b.z),dt)
  // Only touch the current speaker. The other person's update resets their flags.
  const id=min(a.id,b.id),period=24+id%8,clock=time+id*7.3
  const round=floor(clock/period),t=clock%period
  let n=NEWS[(round*7+id)%NEWS.length]
  for(let k=1;n[0]===a.resident.key||n[0]===b.resident.key;k++)n=NEWS[(round*7+id+k)%NEWS.length]
  const first=(a.id===id)===!!(round%2)
  const answer=n[2+round%(n.length-2)]
  a.speaking=t<16&&(t<7||t>=10)===first
  a.listening=t<16&&!a.speaking
  a.chatLine=a.speaking?(t<7?n[1]:t<10?answer[0]:answer[1]):''
 }
 function draw(a,dt,dist){
  a.y=a.sat?a.sat.y:heightAt(a,a.x,a.z);a.lastTick=frame
  if(dist>140)return
  const moved=hypot(a.x-(a.ox??a.x),a.z-(a.oz??a.z));a.vx=dt?(a.x-(a.ox??a.x))/dt:0;a.vz=dt?(a.z-(a.oz??a.z))/dt:0
  stride(a,dt,moved,dt,true);a.ox=a.x;a.oz=a.z
  a.chatting=false;a.detailed=dist<44;shown.push(a);file(a)
 }
 // Sitting down and getting up at a chair.
 function chairs(a,dt){
  const s=a.sat,up=a.leaving
  a.blend=clamp(a.blend+(up?-dt:dt)/1.7,0,1);a.rising=up
  a.known='seated';a.atCafe=true;a.seatBlend=a.blend;a.seatHeight=s.h||.45;a.fixedY=s.y;a.table=s.table[0]*7+s.table[2]*3|0;a.activity='sit';a.drinks=true
  const off=SEAT*(1-a.blend)+.06
  a.x=s.x+sin(s.angle)*off;a.z=s.z-cos(s.angle)*off
  turnTo(a,s.angle,dt*2);rest(a,dt)
  if(up&&!a.blend)stand(a)
 }
 function stand(a){a.known='resident';a.atCafe=false;a.sat=null;a.leaving=a.rising=false;a.seatBlend=0;a.fixedY=undefined;a.activity=''}
 function tick(dt,n,t,x,z,yaw,driving,air,playerSpeed,contact){
  if(!net?.nodes.length)return
  frame=n;time=t;routed=false
  const h=hour(),step=last===null?9:((h-last+36)%24)-12,jump=abs(step)>.2;last=h
  if(!jump&&dt>0)rate+=(clamp(step*3600/dt,0,60)-rate)*.01
  const quick=clamp(rate*.5,1,8)
  const onFoot=!driving&&!air
  if(jump){
   queue.length=0
   for(const a of list)if(!(a.withPlayer>time)&&!a.trail&&!a.act&&!a.hidden){a.to=null;letGo(a)}
  }else if(queue.length)think()
  for(const a of list){
   if(a.hidden)continue
   // Falls, fights or runs (street-acts.js). Afterwards the day goes on from there.
   if(a.act){if(a.sat||a.known!=='resident')stand(a);a.path=null;a.plan='';a.trail=null;if(shadow===a)shadow=null;a.ox=a.oz=undefined;continue}
   if(a.gestureUntil<time)a.gesture=a.gestureUntil=undefined
   const p=a.resident,d=doing(p,h),dist=hypot(a.x-x,a.z-z)
   const indoors=shelter(d),plan=indoors?~d.k:d.k
   const held=a.withPlayer>time
   if(jump&&!held&&!(a.trail&&dist<60)){a.plan=plan;if(a.sat)stand(a);a.trail=null;if(shadow===a)shadow=null;a.to=target(a,d,indoors);put(a);continue}
   a.speaking=a.sayUntil>time;a.listening=held&&!a.speaking;a.chatLine='';a.benchGaze=0
   if(held){
    if(a.sat){chairs(a,dt);a.benchGaze=clamp(wrap(atan2(x-a.x,a.z-z)-a.turn),-.62,.62)}
    else{a.activity='';rest(a,dt);turnTo(a,atan2(x-a.x,a.z-z),dt)}
    draw(a,dt,dist);continue
   }
   if(follows(a)){
    if(a.dismissed){a.dismissed=false;a.trail=null;if(shadow===a)shadow=null;a.again=time+260;a.plan=''}
    if(!a.trail&&!shadow&&onFoot&&!a.inside&&time>(a.again||20)&&dist<42&&dist>6){a.trail={left:60+60*hash(time),next:0,busy:0};shadow=a}
    if(a.trail){trail(a,dt,x,z,yaw,onFoot);draw(a,dt,dist);continue}
   }
   if(a.plan!==plan&&queue.length<3){
    if(a.sat&&!a.leaving)a.leaving=true
    if(!a.sat){
     a.plan=plan;a.to=target(a,d,indoors);a.inside=false;a.activity='';a.path=null
     ask(a,a.to.x,a.to.z,()=>{if(hypot(a.x-x,a.z-z)>45)put(a)})
    }
   }
   if(a.sat)chairs(a,dt)
   else if(a.path){
    a.activity=''
    const far=dist>95,speed=a.speed*(a.elder?.8:1)
    if(walk(a,dt,far?speed*quick:speed,onFoot?x:Infinity,z,far)){
     const t=a.to
     if(t.kind==='in')a.inside=true
     else if(t.kind==='seat'){a.sat=t.seat;a.blend=0;a.leaving=false}
     a.since=time
    }
   }else if(!a.inside&&a.to){
    rest(a,dt)
    const t=a.to,b=t.with
    if(t.kind==='walk'&&time-(a.since||0)>6+14*hash(a.id+floor(time/40))&&!queue.length){
     const q=net.around(...PLACES[t.where].at,5).filter(q=>!lane(q.x,q.z));const w=q[floor(hash(a.id+time)*q.length)];a.since=time
     if(w)ask(a,w.x,w.z)
    }
    if(b&&b.to?.with===a&&!b.path&&!b.sat&&!b.inside&&!b.hidden&&!b.act&&!(b.withPlayer>time||a.wary>time||b.wary>time)&&hypot(a.x-b.x,a.z-b.z)<2.2){a.activity='';chat(a,b,dt)}
    else{
     if(t.face!==undefined&&t.kind!=='walk')turnTo(a,t.face,dt)
     const q=(time+hash(a.id)*60)%47
     a.activity=q<13?'look':q>26&&q<39&&!p.shady?'phone':p.shady&&q>30?'look':''
     if(p.shady==='cudak')a.speaking=q>12&&q<26
    }
   }
   if(a.inside){a.ox=a.oz=undefined;continue}
   if(lane(a.x,a.z)&&a.path){a.yaw=a.turn;a.length=.35;a.level=0;crossers.push(a)}
   if(!a.sat&&!air&&driving&&dist<10&&contact(a,x,z,yaw,dt))continue
   draw(a,dt,dist)
  }
 }
 function reset(){last=null;queue.length=0;taken.clear();shadow=null;for(const a of list){stand(a);a.to=null;a.trail=null;a.withPlayer=undefined;a.plan='';a.path=null}}
 const self={town:null,build,tick,list,reset,get net(){return net},find:key=>list.find(a=>a.resident.key===key)}
 return self
}
