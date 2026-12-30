// What a driver does about somebody who drives dangerously: the player, another player or the police in
// a hurry. He foresees the way of that car, tries in his mind what he could do (go on, brake, pull over
// to the kerb, get out of the way) and takes what keeps the two apart, or at least hits least. Then he
// sounds the horn, and needs a moment before he drives on as before. No three, no allocation per step.
import {course} from './pedestrian-risk.js'
import {laneOffset} from './traffic-graph.js'
const {sin,cos,abs,min,max,hypot,atan2}=Math
const SEES=2.8,STEP=.16
export function caution({spot,overlap,near}){
 const perils=[],pool=Array.from({length:6},()=>({way:{}})),mine={x:0,z:0,yaw:0},his={x:0,z:0,yaw:0,width:1,length:2.3},a=[0,0],b=[0,0],stats={braked:0,moved:0,went:0,horns:0}
 let clock=0
 function take(o,player=false){
  if(perils.length===pool.length)return
  const p=pool[perils.length],c=course(o,p.way);if(!c)return
  p.o=o;p.player=player;p.width=o.width||1;p.length=o.length||2.3;p.yaw=o.yaw||0;p.level=o.level||0;perils.push(p)
 }
 // Once a step: who is a danger at all.
 function look(env,obstacles,now){
  clock=now;perils.length=0
  const p=env.player;if(p&&p.driving&&p.speed>4)take(p,true)
  for(const list of obstacles)for(const o of list)if(!o.disabled&&o.length>1.2&&(o.vx||o.vz)&&o.vx*o.vx+o.vz*o.vz>49)take(o)
 }
 function foresee(p,t){
  const c=p.way,d=c.slow>1.2?c.speed*min(t,c.speed/c.slow)-.5*c.slow*min(t,c.speed/c.slow)**2:c.speed*t,k=c.bend
  if(k){const f=sin(d*k)/k,r=(1-cos(d*k))/k;his.x=c.x+c.dx*f-c.dz*r;his.z=c.z+c.dz*f+c.dx*r}
  else{his.x=c.x+c.dx*d;his.z=c.z+c.dz*d}
  his.yaw=p.yaw+d*k;his.width=p.width;his.length=p.length
 }
 // My own body u metres of way further on, w metres to the side of the line.
 function stand(c,u,w,out=mine){
  const h=c.base/2,[x,z]=spot(c,min(c.end-.1,u+h),a),[p,q]=spot(c,max(c.from[0],u-h),b),yaw=hypot(x-p,z-q)<.4?c.yaw:atan2(x-p,q-z)
  out.yaw=yaw;out.x=(x+p)/2+cos(yaw)*w;out.z=(z+q)/2+sin(yaw)*w
 }
 const moved=(v,acc,t)=>acc<0?(t=min(t,-v/acc),v*t+.5*acc*t*t):v*t+.5*acc*t*t
 // Badness of one plan: nothing while the bodies stay apart, else how hard and how soon they meet.
 function price(c,p,acc,side,room){
  // At motorway closing speeds a fixed 160 ms can skip both bodies.
  const step=min(STEP,(c.length+p.length)*1.4/(c.v+p.way.speed+3))
  for(let t=0;t<=SEES;t+=step){
   const shift=c.shift||0,w=shift+max(-1.3*t,min(1.3*t,side-shift))
   stand(c,c.u+moved(c.v,acc,t),w);foresee(p,t)
   if(!overlap(mine.x,mine.z,mine.yaw,c,his,room))continue
   const v=max(0,c.v+acc*t),q=p.way,s=q.slow>1.2?max(0,q.speed-q.slow*t):q.speed
   return 10+hypot(sin(mine.yaw)*v-sin(his.yaw)*s,cos(mine.yaw)*v-cos(his.yaw)*s)*.4-t*2
  }
  return 0
 }
 // Project the approaching car onto our actual lane, including its bends.
 // A tangent from either end alone can pick the wrong side 50 metres out.
 function approach(c,p){
  const q=p.way,yaw=c.yaw-(c.slip||0)
  const dx=q.x-c.x,dz=q.z-c.z,d=dx*sin(yaw)-dz*cos(yaw)
  if(d>0&&d<c.from[c.on]+c.path[c.on].len-c.u){
   stand(c,c.u+d,0)
   if(q.dx*sin(mine.yaw)-q.dz*cos(mine.yaw)<-.97)
    return (q.x-mine.x)*cos(mine.yaw)+(q.z-mine.z)*sin(mine.yaw)
  }
  return dx*cos(yaw)+dz*sin(yaw)+(c.shift||0)
 }
 // Ordinary space within this lane. A clear emergency shoulder is checked separately.
 function margin(c,s,dir=s.side===-1?-1:1){
  if(s.kind==='move'&&!s.free&&!s.ring&&abs(s.turn)<.22&&s.from?.kind==='lane'&&s.to?.kind==='lane'){
   // Crossing a junction straight ahead does not take the shoulder away.
   // Use the more restrictive of both approaches.
   return dir*min(abs(margin(c,s.from,dir)),abs(margin(c,s.to,dir)))
  }
  if(s.kind!=='lane'||s.pocket||s.free)return 0
  // See addLane in traffic-graph: these one-way feeders are centred.
  const centred=s.one&&(s.from?.ring||s.to?.ring)
  const off=centred?0:laneOffset(s.w,s.one)*(s.side===-1?-1:1)
  // Preserve the adjacent lane's share of a one-way street even when
  // temporarily empty. Test actual lateral occupancy separately.
  const room=dir<0&&!s.one?off:s.w/2-abs(off)
  return dir*max(0,min(1.05,room-c.width-.035))
 }
 const other={x:0,z:0,yaw:0,width:0,length:0}
 // Check the outer flank, including both corners, as it sweeps across the
 // road edge. The scene supplies the footway, parked cars and barrier map.
 function obstructed(c,pose,env){
  if(!env.solid&&!env.shoulderBlocked)return false
  const s=sin(pose.yaw),k=cos(pose.yaw),e=c.width+.035,n=Math.ceil(2*c.length/.45)
  for(let i=0;i<=n;i++){
   const d=c.length*(2*i/n-1),x=pose.x+s*d+k*e,z=pose.z-k*d+s*e
   if(env.solid?.(x,z)||env.shoulderBlocked?.(x,z))return true
  }
  return false
 }
 function clear(c,side,solid,obstacles,danger,shoulder){
  const n=6,span=1.12,step=span/n,nearby=near(c,c.v*span+24)
  for(let i=0;i<=n;i++){
   const t=i*step
   // A threat in the next lane must not make us jump across a cyclist
   // in the intervening space. Check the swept corridor as we roll.
   const shift=c.shift||0
   stand(c,c.u+t*c.v,shift+max(-2.1*t,min(2.1*t,side-shift)))
   const s=sin(mine.yaw),k=cos(mine.yaw),e=side>0?c.width+.025:-c.width-.025
   if(shoulder){if(obstructed(c,mine,shoulder))return false}
   else if(solid)for(let j=-1;j<=1;j++)if(solid(mine.x+s*j*c.length+k*e,mine.z-k*j*c.length+s*e))return false
   for(const list of obstacles)for(const o of list){
    if(o===danger||o.disabled||abs((o.level||0)-(c.level||0))>1.85)continue
    other.x=o.x+(o.vx||0)*t;other.z=o.z+(o.vz||0)*t
    if((other.x-mine.x)**2+(other.z-mine.z)**2>100)continue
    other.width=o.width;other.length=o.length;other.yaw=o.yaw||0
    if(overlap(mine.x,mine.z,mine.yaw,c,other,o.length<.6?.5:.15))return false
   }
   // Check simultaneous positions. A moving leader vacates the space ahead,
   // while a faster neighbour can arrive from behind during the manoeuvre.
   for(const o of nearby){
    if(o===c||abs((o.level||0)-(c.level||0))>1.85)continue
    const v=o.v||0,reach=v*t+c.length+o.length+2.5
    if((o.x-mine.x)**2+(o.z-mine.z)**2>reach*reach)continue
    if(!v||!t){if(overlap(mine.x,mine.z,mine.yaw,c,o,.12))return false;continue}
    const shift=o.shift||0,w=shift+max(-1.3*t,min(1.3*t,(o.side||0)-shift))
    stand(o,o.u+moved(v,min(0,o.a||0),t),w,other)
    other.width=o.width;other.length=o.length
    if(overlap(mine.x,mine.z,mine.yaw,c,other,.12))return false
   }
  }
  return true
 }
 // Writes c.care (acceleration he wants, or undefined), c.side (metres beside the line) and c.honkAt.
 function judge(c,dt,env,obstacles,index){
  if(!perils.length){if(c.care!==undefined||c.side)calm(c);return}
  if(c.careUntil>clock)return
  let worst=null,cost=0
  for(const p of perils){
   if(abs(p.level-(c.level||0))>1.85)continue
   const q=p.way,dx=c.x-q.x,dz=c.z-q.z,far=(q.speed+c.v)*SEES+9
   if(dx*dx+dz*dz>far*far||dx*q.dx+dz*q.dz<-(q.lead+c.length+1.5))continue
   const m=price(c,p,0,c.shift||0,.32)
   if(m>cost){cost=m;worst=p}
  }
  if(!worst){calm(c);return}
  const p=worst,s=c.path[c.on],q=p.way,axis=c.yaw-(c.slip||0),along=sin(axis)*q.dx-cos(axis)*q.dz
  // Move away from the threat, even on a left lane of a one-way road.
  const lateral=abs(along)>.88?approach(c,p):0
  // A wrong-way car can also come along the kerb on our right. Make
  // space towards the centre line, within our half of a two-way road.
  const away=(s.one||s.kind==='lane'&&along<-.88)&&abs(lateral)>.35?-Math.sign(lateral):undefined
  const room=margin(c,s,away)
  // Only what would really meet hard counts. A queue that closes up is no danger.
  const rel=hypot(sin(c.yaw)*c.v-q.dx*q.speed,-cos(c.yaw)*c.v-q.dz*q.speed)
  if(rel<4.5){calm(c);return}
  let side=0
  if(abs(room)>.045&&c.v>.1){
   // A narrow two-way road can leave just 25 cm of asphalt beside a
   // van. Only for an opposing incursion, use as much clear, level verge
   // as is necessary to pass. No bridges, centre lines or turning lanes.
   const need=c.width+p.width+lateral
   const shoulder=along<-.88&&lateral<-.35&&room>0&&need+.04>room&&
    (!env.solid||env.shoulderBlocked)&&s.kind==='lane'&&!s.one&&!s.bridge&&s.w<6&&!s.yard&&abs(c.level||0)<.3
   const edge=shoulder?min(.94,room+.65,need+.18):0
   if(edge>0&&edge>room&&clear(c,edge,env.solid,obstacles,p.o,env))side=edge
   else if(clear(c,room,env.solid,obstacles,p.o))side=room
   else if(clear(c,room*.55,env.solid,obstacles,p.o))side=room*.55
  }
  let best=cost,acc=0,to=c.shift||0
  const time=(A,W,extra)=>{const v=price(c,p,A,W,.22)+extra;if(v<best-.05){best=v;acc=A;to=W}}
  if(side)time(0,side,.15)
  time(-6.6,c.shift||0,along>.5?.9:.3)
  if(side)time(-6.6,side,along>.5?1:.4)
  time(2.6,c.shift||0,.5);if(side)time(2.6,side,.6)
  // A glancing collision and a centre hit can cost exactly the same in
  // the binary overlap test. Open a gap while there is still rolling speed.
  // Require an actual predicted conflict, a clear shoulder on this lane,
  // opposing headings and a threat on the opposite side of our track.
  if(side&&along<-.88&&lateral*Math.sign(side)<-.35){
   to=side
   // Emergency braking can strand a slow car part way through an
   // otherwise safe manoeuvre. Keep rolling only if the bodies clear.
   if(acc>0||acc<0&&!price(c,p,0,side,.035))acc=0
  }
  if(to>room&&room>0&&to===side)c.shoulder=to
  c.care=acc||undefined;c.side=to;c.careUntil=clock+.12;c.calmAt=clock+1.1;c.peril=p.o;c.perilPlayer=p.player
  if(!(c.shaken>clock)){if(acc<0)stats.braked++;else if(acc>0)stats.went++;if(to&&!c.shift)stats.moved++}
  c.shaken=clock+2.6
  if(!(c.honked>clock-6)){c.honked=clock;c.honkAt=clock+.22+(c.id%5)*.07;stats.horns++}
 }
 function calm(c){
  c.care=undefined
  if(!c.side||c.calmAt>clock)return
  // Back to the middle of the lane, but not into the one who is just beside him.
  for(const p of perils){
   if((p.o.x-c.x)**2+(p.o.z-c.z)**2<49)return
   // The danger may have disappeared only because we moved aside.
   // Do not start steering back into its track before it actually passes.
   // The live player record is a fresh snapshot every render.
   if((c.peril===p.o||c.perilPlayer&&p.player)&&abs(p.level-(c.level||0))<1.85){
    const q=p.way,dx=c.x-q.x,dz=c.z-q.z,along=dx*q.dx+dz*q.dz
    // A steering correction also swings the outer corners of the car.
    if(along>0&&along<(q.speed+c.v)*SEES&&abs(dx*q.dz-dz*q.dx)<q.side+c.width+abs(c.shift||0)+.3)return
    if(price(c,p,0,0,.12))return
   }
  }
  c.side=0
 }
 // The car goes over to the side as it rolls, never sideways on the spot.
 function sway(c,dt,v){
  const want=c.side||0,shift=c.shift||0
  if(!want&&!shift)return
  // Straighten before reaching the kerb. A stopped car cannot keep
  // sweeping its tail sideways or carry a stale steering arc on restart.
  const gap=want-shift,acc=want?6.2:3.8,most=min(want?2.1:1.45,v*.29)
  const aim=Math.sign(gap)*min(most,Math.sqrt(2*acc*abs(gap)),abs(gap)*(want?9:6))
  const prev=c.sway||0,rate=max(-most,min(most,prev+max(-acc*dt,min(acc*dt,aim-prev))))
  const stop=rate*gap<=0||abs(rate*dt)>=abs(gap)
  c.sway=stop?0:rate
  if(!stop)c.shift=shift+rate*dt
  else if(rate*gap>0)c.shift=want
  const s=c.path[c.on],heading=atan2(c.sway,max(3,v))
  // The front bumper swings out as we turn, the tail as we return.
  // On wider two-way roads the distance to the centre line is smaller
  // than the shoulder. Allow for the bumper on the side we occupy.
  const normal=abs(margin(c,s,Math.sign(c.shift||want)||undefined))
  if(c.shoulder&&want<=normal&&c.shift<=normal)c.shoulder=0
  const spare=max(normal,c.shoulder||0)-abs(c.shift||0)
  c.slip=Math.sign(heading)*min(abs(heading),max(0,spare)/c.length)
  if(!want&&abs(c.shift)<.004&&abs(rate)<.02)c.shift=c.sway=c.slip=0
 }
 return {look,judge,sway,stats,margin,obstructed,get any(){return perils.length}}
}
