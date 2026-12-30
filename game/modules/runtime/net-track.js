// The way of another player between two messages. The picture is shown a little in the past
// (150 ms on a good line), so that there is nearly always a message from before and one from
// after that moment. Between them runs a curve that respects the speed at both ends.
// No three, no DOM: test-net.mjs.
const {min,max,hypot,atan2,sin,cos}=Math
const wrap=a=>atan2(sin(a),cos(a))
export const DELAY=150,LONGEST=600
export function track(){
 const list=[],at={x:0,y:0,z:0,yaw:0,speed:0,state:0,hp:100,steer:0,pitch:0,roll:0,harm:0,lamps:0,turn:0,vx:0,vz:0,jumped:false,quiet:0,ready:false}
 let delay=DELAY,late=60,spread=0,gap=130,shown=0
 const heading=(p,back)=>{const s=p.speed*(back||1);return [sin(p.yaw)*s,-cos(p.yaw)*s]}
 return {at,get delay(){return delay},get late(){return late},
  // t: time of the message on the shared clock, now: the same clock here. ms.
  push(t,p,d,now){
   let last=list.at(-1)
   if(last&&t<=last.t){if(t>last.t-3e4)return;list.length=0;shown=0;last=null}
   const s={t,x:p[0],y:p[1],z:p[2],yaw:p[3],speed:p[4],state:p[5],hp:p[6],d:d||null,vx:0,vz:0,cut:false}
   if(last){
    const dt=(t-last.t)/1000,way=hypot(s.x-last.x,s.z-last.z)
    // Farther than anything can drive: a jump on the map, not a journey.
    if(way>9+75*min(dt,1.2)){s.cut=true}
    // After a rest the way begins now and not when the last message came.
    else if(t-last.t>450&&way<4&&last.speed<.6)list.push({...last,t:t-min(gap,200),vx:0,vz:0})
    const from=list.at(-1),h=max(.02,(t-from.t)/1000)
    if(!s.cut){
     // Direction of the real movement, amount as told: a car that slides goes where it slides.
     const mx=(s.x-from.x)/h,mz=(s.z-from.z)/h
     if(s.speed!==0){s.vx=mx;s.vz=mz}
     if(from.vx||from.vz){from.vx=(from.vx+mx)/2;from.vz=(from.vz+mz)/2}else if(from.speed){from.vx=mx;from.vz=mz}
    }
    if(t-last.t<400)gap+=(t-last.t-gap)*.15
   }else{const [a,b]=heading(s);s.vx=a;s.vz=b}
   list.push(s);if(list.length>40)list.shift()
   // How late messages are decides how far in the past the picture must be.
   const l=max(0,min(1500,now-t));spread+=(Math.abs(l-late)-spread)*.12;late+=(l-late)*.12
  },
  read(now,dt=.016){
   if(!list.length)return at
   const want=max(DELAY,min(LONGEST,late+spread*2+gap*.85+12)),step=dt*1000*.12
   delay+=max(-step*.4,min(step,want-delay))
   // Never backwards, also when the delay grows.
   const T=shown=max(shown,now-delay)
   while(list.length>2&&list[1].t<=T)list.shift()
   const a=list[0],b=list[1];at.jumped=false
   if(!b||T<=a.t){
    // Nothing newer: go on for a fifth of a second and come to rest.
    const over=T>a.t?min(.32,(T-a.t)/1000):0,soft=over-over*over*1.5625
    at.x=a.x+a.vx*soft;at.z=a.z+a.vz*soft;at.y=a.y;at.yaw=a.yaw;take(a,a,0);at.quiet=max(0,T-a.t)
    if(T-a.t>320)at.speed=at.vx=at.vz=0
   }else if(b.t<=T){
    const over=min(.32,(T-b.t)/1000),soft=over-over*over*1.5625
    if(b.cut&&!b.told){b.told=true;at.jumped=true}
    at.x=b.x+b.vx*soft;at.z=b.z+b.vz*soft;at.y=b.y;at.yaw=b.yaw+(b.d?.[5]||0)*soft;take(b,b,0);at.quiet=T-b.t
    if(T-b.t>320)at.speed=at.vx=at.vz=0
   }else if(b.cut){at.x=a.x;at.y=a.y;at.z=a.z;at.yaw=a.yaw;take(a,a,0);at.quiet=0}
   else{
    const h=(b.t-a.t)/1000,u=(T-a.t)/(b.t-a.t),u2=u*u,u3=u2*u
    const A=2*u3-3*u2+1,B=(u3-2*u2+u)*h,C=-2*u3+3*u2,D=(u3-u2)*h
    at.x=A*a.x+B*a.vx+C*b.x+D*b.vx;at.z=A*a.z+B*a.vz+C*b.z+D*b.vz
    at.y=a.y+(b.y-a.y)*u;at.yaw=a.yaw+wrap(b.yaw-a.yaw)*u;take(a,b,u);at.quiet=0
   }
   at.ready=true
   return at
  },
  last:()=>list.at(-1)||null,
  clear(){list.length=0;shown=0;at.ready=false}
 }
 function take(a,b,u){
  const m=(p,q)=>p+(q-p)*u,c=u>.5?b:a,D=[0,0,0,0,0,0],p=a.d||b.d||D,q=b.d||p
  at.speed=m(a.speed,b.speed);at.vx=m(a.vx,b.vx);at.vz=m(a.vz,b.vz);at.state=c.state;at.hp=c.hp
  at.steer=m(p[0],q[0]);at.pitch=m(p[1],q[1]);at.roll=m(p[2],q[2]);at.harm=c.d?c.d[3]:0;at.lamps=c.d?c.d[4]:0;at.turn=m(p[5],q[5])
 }
}
// Messages carry only the last six digits of the time. This gives back the whole.
export const fullTime=(short,now)=>{const base=Math.floor(now/1e6)*1e6+short;return base-now>5e5?base-1e6:now-base>5e5?base+1e6:base}
