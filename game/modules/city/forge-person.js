// The whole body of a person near the camera, put together anew for every picture.
//  1 legs   two neighbouring ways of walking blended by the real speed, from a shuffle of half a metre
//           a second to a flat out run, in one common phase that follows from the way gone. Backwards
//           and sideways too. Each person has steps of his own.
//  2 rest   the clip people-pose.js chose for standing or sitting, faded over
//  3 upper  phone, bag, umbrella, trolley, talking: laid over the legs, whatever they do
//  4 layers lean of a start, a stop and a bend, breath, bearing, hips that follow late in a turn on
//           the spot, eyes and head that look at something
//  5 feet   whoever stands on a shoe keeps it where it is (metres of the town, not of the body), it
//           lies on the floor there; too far from the body it takes a small step
// expression.js calls it for the skinned walkers. Everybody else is drawn from the baked rows.
import {euler,qmul,mix} from './body-rig.js'
import {jawAt,blinkAt} from './speech-motion.js'
import {JOINT,JOINTS,TURNS,UNIT,WIDTH,strideRow,restRow,breadthOf} from './people-pose.js'
const {sin,cos,abs,min,max,hypot,sqrt,exp,atan2,floor,PI,log}=Math
const frac=x=>x-floor(x),clamp=(x,a,b)=>x<a?a:x>b?b:x,smooth=(x,a,b)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)},wrap=x=>atan2(sin(x),cos(x))
const hash=i=>{const v=sin(i*43.773+861)*19518.453;return v-floor(v)}
const {chest:CHEST,neck:NECK,head:HEAD,jaw:JAW,lidLeft:LIDL,lidRight:LIDR}=JOINT
const LEG=[[26,27,28,29],[30,31,32,33]]
const span=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i)
const lift=[0,0],goal=[[0,0,0],[0,0,0]]
const CHIN=[JAW],LIDS=[LIDL,LIDR],PELVIS=[0],FACE=[JAW,LIDL,LIDR],ABOVE=[...span(1,25),...FACE],UP=[...span(3,25),...FACE],HEADS=[HEAD,...FACE],NECKS=[NECK,...HEADS],ARMS=[span(6,15),span(16,25)],FORE=[span(8,15),span(18,25)],HAND=[span(9,15),span(19,25)]
// Laid over the legs: from the neck up and both arms.
const OVER=[NECK,HEAD,...span(6,25),...FACE],MASK=/^Walk(Phone|Call|Talk|TalkB|Bag|Umbrella|Cart)$/

// ---- which steps somebody has ----
// Slow to fast. One of each row by person: how he strolls, how he walks.
const STEPS=[['Amble'],['Slow','SlowB','Stroll'],['WalkEasy','Walk','WalkB','Cool','Assured','ForgeWalk','ForgeFormal','Walk'],['Brisk'],['Fast'],['Run','RunB'],['Sprint'],['RunFast','RunFast','ForgeJog']]
export function stepsOf(a,rig){
 const list=[]
 STEPS.forEach((row,i)=>{
  const some=row.filter(n=>rig.clips[n]&&!(a.elder&&/Assured|Cool|ForgeWalk/.test(n))&&!(a.female&&/Forge|RunB/.test(n))),c=rig.clips[some[floor(hash(a.id*1.31+i*7.7)*some.length)]||'Walk']
  // Only what is faster than the one before.
  if(!list.length||c.speed>list.at(-1).speed*1.06)list.push(c)
 })
 return list
}
// Which shoe carries in each picture of a walking clip: 1 left, 2 right, 3 both.
const at3=(rig,row,j,x,y,z,o)=>{const m=rig.matrices,a=row*WIDTH+12*j;for(let k=0;k<3;k++)o[k]=(m[a+4*k]*x+m[a+4*k+1]*y+m[a+4*k+2]*z+m[a+4*k+3])/UNIT}
export function carrying(rig,c){
 const store=rig.carry||={}
 if(store[c.name])return store[c.name]
 const out=new Uint8Array(c.count),low=[],o=[0,0,0]
 for(let i=0;i<c.count;i++)for(const [,,foot,toe] of LEG){
  const f=rig.bind[foot],t=rig.bind[toe]
  at3(rig,c.start+i,foot,f[4],0,f[6]-.05,o);const y=o[1],z=o[2]
  at3(rig,c.start+i,toe,t[4],0,t[6],o);low.push([Math.min(y,o[1]),y<o[1]?0:1,z,o[2]])
 }
 const floorY=min(...low.map(v=>v[0]))
 for(let i=0;i<c.count;i++)for(let f=0;f<2;f++){
  // The same place of the shoe in both pictures: heel or ball, whichever is lower now.
  const a=low[2*i+f],b=low[2*((i+1)%c.count)+f],pace=(a[2+a[1]]-b[2+a[1]])*c.count/((c.stride||1)*(c.strides||1))
  // Low, and going back below the body as fast as the ground does.
  if(a[0]<floorY+.036&&pace>.5&&pace<1.6)out[i]|=1<<f
 }
 // One step on the ground is one piece: no holes of a few pictures where the shoe rolls.
 const n=c.count
 for(const bit of [1,2])for(let i=0;i<n;i++)if(out[i]&bit&&!(out[(i+1)%n]&bit))for(let g=2;g<=max(3,n*.14);g++)if(out[(i+g)%n]&bit){for(let k=1;k<g;k++)out[(i+k)%n]|=bit;break}
 return store[c.name]=out
}

// ---- small tools ----
const q0=new Float64Array(4),q1=new Float64Array(4)
function turnAll(Q,list,pitch,yaw,roll){
 if(abs(pitch)+abs(yaw)+abs(roll)<1e-5)return
 euler(pitch,yaw,roll,q0,0)
 for(const j of list)qmul(q0,0,Q,4*j,Q,4*j)
}
function add(rig,row,w,Q,P){
 if(w<.002)return 0
 const r=floor(row),f=row-r,t=rig.turns,a=r*TURNS,b=a+TURNS
 for(let i=0;i<JOINTS*4;i+=4){
  const x=t[a+i],y=t[a+i+1],z=t[a+i+2],v=t[a+i+3],X=t[b+i],Y=t[b+i+1],Z=t[b+i+2],V=t[b+i+3]
  const g=x*X+y*Y+z*Z+v*V<0?-f:f,e=1-f,qx=x*e+X*g,qy=y*e+Y*g,qz=z*e+Z*g,qw=v*e+V*g
  const s=qx*Q[i]+qy*Q[i+1]+qz*Q[i+2]+qw*Q[i+3]<0?-w/32767:w/32767
  Q[i]+=qx*s;Q[i+1]+=qy*s;Q[i+2]+=qz*s;Q[i+3]+=qw*s
 }
 for(let k=0;k<3;k++)P[k]+=(t[a+148+k]*(1-f)+t[b+148+k]*f)*w/1e4
 return w
}
function even(Q,P,sum){
 // Weighted unit quaternions are bounded, so no overflow scaling is needed.
 for(let i=0;i<JOINTS*4;i+=4){
  const x=Q[i],y=Q[i+1],z=Q[i+2],w=Q[i+3],n=1/(sqrt(x*x+y*y+z*z+w*w)||1)
  Q[i]=x*n;Q[i+1]=y*n;Q[i+2]=z*n;Q[i+3]=w*n
 }
 if(sum>0)for(let k=0;k<3;k++)P[k]/=sum
}
const body=()=>({Q:new Float64Array(JOINTS*4),P:new Float64Array(3)}),clear=b=>{b.Q.fill(0);b.P.fill(0)}
const W=body(),R=body(),U=body(),B=body(),place=new Float64Array(JOINTS*3)
const spin=(Q,q,x,y,z,o)=>{
 const u=Q[q],v=Q[q+1],s=Q[q+2],w=Q[q+3],p=2*(v*z-s*y),r=2*(s*x-u*z),t=2*(u*y-v*x)
 o[0]=x+w*p+v*t-s*r;o[1]=y+w*r+s*p-u*t;o[2]=z+w*t+u*r-v*p;return o
}
const o3=[0,0,0]
// Places of some joints from the turns of the joint above.
function chain(rig,list,Q,P){
 const {bind,parent}=rig
 for(const j of list){
  const p=parent[j]
  if(p<0){place[0]=P[0];place[1]=P[1];place[2]=P[2];continue}
  const b=bind[j],h=bind[p];spin(Q,4*p,b[4]-h[4],b[5]-h[5],b[6]-h[6],o3)
  place[3*j]=place[3*p]+o3[0];place[3*j+1]=place[3*p+1]+o3[1];place[3*j+2]=place[3*p+2]+o3[2]
 }
}
const LEGS=[0,...LEG[0],...LEG[1]],ALL=span(0,JOINTS-1)
// The shortest turn from direction a to b, put in front of the turn of a joint.
function aim(Q,j,ax,ay,az,bx,by,bz){
 const n=1/(hypot(ax,ay,az)*hypot(bx,by,bz)||1),d=(ax*bx+ay*by+az*bz)*n
 q0[0]=(ay*bz-az*by)*n;q0[1]=(az*bx-ax*bz)*n;q0[2]=(ax*by-ay*bx)*n;q0[3]=1+d
 const l=1/(hypot(q0[0],q0[1],q0[2],q0[3])||1);for(let k=0;k<4;k++)q0[k]*=l
 qmul(q0,0,Q,4*j,Q,4*j)
}

// ---- one person ----
const foot=()=>({on:false,ox:0,oz:0,yaw:0,wy:0,hx:0,hz:0,bx:0,bz:0,h:0,p:0,step:-1,fx:0,fz:0,fy:0,known:false,span:.3,sx:NaN,sz:NaN,s1:NaN,s2:NaN,g:0,floor:false})
export function newPerson(a,rig){
 return {id:a.id,rig,steps:stepsOf(a,rig),x:a.x,z:a.z,turn:a.turn,phase:a.steps??frac(a.id*.754878),w:-1,v:0,f:0,l:0,last:0,acc:0,om:0,lean:0,bank:0,hip:0,breath:0,air:hash(a.id)*6,gy:0,gp:0,gv:0,gq:0,drop:0,low:0,still:0,
  side:0,transfer:0,emphasis:0,shiftPhase:hash(a.id+17)*PI*2,moveSpeed:0,count:0,under:NaN,bias:undefined,until:0,wy:0,wp:0,look:0,feet:[foot(),foot()],
  slouch:(a.elder?.10:.0)+.055*hash(a.id+3)-.015,chin:.05*hash(a.id+9)-.02,arms:.05*hash(a.id+13)}
}
const quiet=/Phone|News|Read|Shelf|Pay|Watch|Peer|Look|Photo|Drink|Cower|Pocket|PickUp|Car|Cart/
// Where the eyes go: [turn to the left, down] seen from the body, or null.
function sight(a,S,t,cx,cz,seated,clip,moving){
 const to=(x,z,y)=>{const dx=x-a.x,dz=z-a.z,s=sin(a.turn),c=cos(a.turn),d=hypot(dx,dz);return [atan2(-dx*c-dz*s,dx*s-dz*c),y===undefined?.02:clamp(atan2((a.y??0)+(seated?1.15:1.58)-y,d),-.6,.7),d]}
 if(a.scared>t&&a.scaredOf){const r=to(a.scaredOf[0],a.scaredOf[1]);return moving&&(t*.41+a.id*.37)%1>.36?[clamp(r[0],-.3,.3),.05,1]:[r[0],0,1.9]}
 if(a.gazeAt){const r=to(a.gazeAt[0],a.gazeAt.length>2?a.gazeAt[2]:a.gazeAt[1],a.gazeAt.length>2?a.gazeAt[1]:undefined);return [r[0],r[1],1.5]}
 // During a conversation the player wins over an earlier companion.
 // A seated guest or a child looks up, even when facing straight ahead.
 if(a.withPlayer>t){
  const r=to(cx,cz)
  const eye=(seated?1.13:S.rig.bind[HEAD][5]+.06)
  return [clamp(r[0],-.98,.98),clamp(atan2(eye-1.62,max(.6,r[2])),-.45,.3),1.35]
 }
 if(a.benchGaze)return [-a.benchGaze,.02,1.2]
 if(a.atCafe&&a.paired)return [-clamp(a.headAngle||0,-.47,.47)*.88,.02,1]
 if(a.social){const b=a.social,r=to(b.x,b.z);if(r[2]<6)return [r[0],r[1],1.3]}
 if(a.watch){const r=to(a.watch[0],a.watch[1]);return [r[0],r[1],1.3]}
 if(quiet.test(clip)||a.speaking||a.listening)return null
 // The player comes close: a look at him, then past him again.
 const r=to(cx,cz)
 if(r[2]<5.4&&r[2]>.4&&abs(r[0])<1.5&&a.activity!=='phone'){if((t*.19+hash(a.id+31))%1<.3+.25*smooth(3-r[2],0,2))return [r[0],-.02,1]}
 if(t>S.until){
  const n=floor(t*3.1+a.id*7.3);S.until=t+1.4+5*hash(n);const h=hash(n+.5)
  S.wy=h<.4?0:(h<.7?1:-1)*(.2+.6*hash(n+.7))*(moving?.75:1);S.wp=(hash(n+.9)-.35)*.3*(moving?.6:1)
 }
 return S.wy||S.wp?[S.wy,S.wp,.8]:null
}
export function animate(item,a,t,dt,cx,cz,floorAt){
 const rig=item.spec.lib,{clips}=rig
 let S=item.near
 if(!S||S.id!==a.id||S.rig!==rig||item.fresh)S=item.near=newPerson(a,rig)
 if(item.fresh&&item.handoff)S.enter=t
 const sc=item.scale,wide=sc*breadthOf(a)
 const s=sin(a.turn),c=cos(a.turn),fx=s,fz=-c,lx=-c,lz=-s
 const seated=a.activity==='sit'||a.seatBlend>.02,own=!!a.move,dx=a.x-S.x,dz=a.z-S.z,d=hypot(dx,dz)
 // Put somewhere else, or not drawn for a while.
 if(d>.9||dt>.4){for(const f of S.feet)f.known=f.on=f.floor=false;S.v=S.f=S.l=S.side=S.acc=S.lean=S.bank=S.transfer=S.om=S.low=0;S.turn=a.turn;S.count=0}
 const far=d>.9,step=far?0:d,real=dt>0?step/dt:0,ease=r=>1-exp(-r*dt)
 S.x=a.x;S.z=a.z
 // Preserve stride on a promotion from the distant crowd.
 const fresh=item.fresh&&!seated&&!own&&!step
 if(fresh){
  const amount=clamp(a.gait??a.pace??0,0,1)
  S.v=S.f=amount*(a.going??a.speed??0)
 }
 const spun=wrap(a.turn-S.turn);S.turn=a.turn
 if(!fresh)S.v+=(real-S.v)*ease(9)
 if(dt>0&&!far&&!fresh){
  // Transport previous velocity into the new body axes. Braking
  // backwards and moving laterally need their own lean directions.
  const sn=sin(spun),cs=cos(spun),forward=S.f*cs-S.l*sn,left=S.l*cs+S.f*sn
  const follow=ease(9),response=ease(6)
  S.f=forward+((dx*fx+dz*fz)/dt-forward)*follow
  S.l=left+((dx*lx+dz*lz)/dt-left)*follow
  S.acc+=(clamp((S.f-forward)/dt,-10,10)-S.acc)*response
  S.side+=(clamp((S.l-left)/dt,-8,8)-S.side)*response
 }
 if(dt>0)S.om+=(clamp(spun/dt,-5,5)-S.om)*ease(8)
 // Blend towards rest as soon as movement stops. Keep the previous
 // stride length while braking instead of cycling through every slower
 // recording with a foot still pinned behind the hips.
 const u=S.v/sc,pace=fresh?u:min(6.5,real/sc),want=own||seated?0:smooth(pace,.06,.42)
 if(S.w<0){S.w=S.enter===t?clamp(a.gait??(a.pace>.25?1:0),0,1):want;S.last=t;S.moveSpeed=u}
 if(want>0){
  if(S.w<.04)S.moveSpeed=pace
  else S.moveSpeed+=clamp((pace-S.moveSpeed)*ease(10)*want,-10*dt,10*dt)
 }
 const speed=S.moveSpeed
 // The first step: one shoe carries, the other one is just leaving the ground.
 if(S.w<.04&&want>.04)S.phase=floor(S.phase)+(S.om>.3||S.om>-.3&&hash(a.id+floor(t))<.5?.17:.67)
 S.w+=(want-S.w)*ease(want>S.w?13:9)
 if(S.w<.003)S.w=0
 else if(S.w>.9999)S.w=1
 const walk=S.w,back=S.f<-.06&&S.f<-abs(S.l)*.4?-1:1
 // ---- 1 legs ----
 const L=S.steps;let i=0
 while(i<L.length-2&&speed>L[i+1].speed)i++
 const A=L[i],C=L[min(i+1,L.length-1)],k=C===A?0:clamp(log(max(.05,speed)/A.speed)/log(C.speed/A.speed),0,1),stride=A.stride*(1-k)+C.stride*k
 S.phase+=back*step/(stride*sc)
 if(!Number.isFinite(S.phase))S.phase=0
 const rowOf=q=>q.start+frac(S.phase/(q.strides||1))*q.count
 let carry=3,sum
 if(walk>0){
  clear(W);sum=add(rig,rowOf(A),1-k,W.Q,W.P)+add(rig,rowOf(C),k,W.Q,W.P);even(W.Q,W.P,sum)
  // A speed hovering between two clips must not alternate support legs.
  const m=k<.43?A:k>.57?C:S.stance===A||S.stance===C?S.stance:k<.5?A:C
  S.stance=m
  const flags=carrying(rig,m);carry=flags[floor(rowOf(m)-m.start)%m.count]
  // ---- 3 what the hands do meanwhile ----
  const g=a.stepClip
  const next=g&&MASK.test(g.now)&&clips[g.now]
  if(g)for(let j=0;j<2;j++){
   // When both recordings hold a prop or gesture, dissolve them directly.
   // Two partial overlays leak the ordinary arm swing into the midpoint.
   const w=j?g.share:next?1:1-g.share
   if(w<=.004||(!j&&g.share>=.996))continue
   const overlay=j?next:MASK.test(g.was)&&clips[g.was]
   if(!overlay)continue
   clear(U);add(rig,rowOf(overlay),1,U.Q,U.P);even(U.Q,U.P,1)
   // The upper body of that clip, hung on the chest of these steps.
   const X=U.Q,o=4*CHEST;q0[0]=-X[o];q0[1]=-X[o+1];q0[2]=-X[o+2];q0[3]=X[o+3];qmul(W.Q,o,q0,0,q1,0)
   for(const j of OVER){qmul(q1,0,U.Q,4*j,U.Q,4*j);mix(W.Q,4*j,U.Q,4*j,w,W.Q,4*j)}
  }
  if(g&&S.enter!==undefined){
   const age=t-S.enter
   if(age>=.22)S.enter=undefined
   else{
    const w=smooth(age,0,.22)
    clear(U)
    sum=add(rig,strideRow(a,clips,g.now),g.share,U.Q,U.P)+add(rig,strideRow(a,clips,g.was),1-g.share,U.Q,U.P)
    even(U.Q,U.P,sum)
    for(let j=0;j<JOINTS*4;j+=4)mix(U.Q,j,W.Q,j,w,W.Q,j)
    for(let j=0;j<3;j++)W.P[j]=U.P[j]+(W.P[j]-U.P[j])*w
   }
  }
 }
 // ---- 2 standing, sitting ----
 const r=a.restClip||{now:'Idle',was:'Idle',share:1}
 if(walk<1){
  clear(R);sum=add(rig,restRow(a,clips,r.now,t),r.share,R.Q,R.P)+add(rig,restRow(a,clips,r.was,t),1-r.share,R.Q,R.P);even(R.Q,R.P,sum)
 }
 const {Q,P}=B
 if(walk>=1){Q.set(W.Q);P.set(W.P)}else if(walk<=0){Q.set(R.Q);P.set(R.P)}
 else{const f=walk*walk*(3-2*walk);for(let j=0;j<JOINTS;j++)mix(R.Q,4*j,W.Q,4*j,f,Q,4*j);for(let n=0;n<3;n++)P[n]=R.P[n]*(1-f)+W.P[n]*f}
 // ---- 4 layers ----
 const free=own?0:1,sit=seated?1:0
 const active=free*(1-sit)
 // Resolve gravity and acceleration into a bounded lean. The captured
 // movement already contains most of a runner's forward pitch.
 S.lean+=(clamp(atan2(S.acc,9.81)*.36,-.10,.15)*active-S.lean)*ease(8)
 S.bank+=(clamp(-atan2(S.side,9.81)*.72,-.17,.17)*active-S.bank)*ease(8)
 // Sideways or across: the hips turn half way towards where he goes.
 const across=walk>.05&&S.v>.12?clamp(atan2(S.l*back,max(.02,abs(S.f))),-1.05,1.05)*.72*walk:0
 S.hip+=(across-S.hip)*ease(8)
 let twist=0
 if(!seated&&!own){const [e,g]=S.feet;twist=clamp((e.yaw+g.yaw)*.5,-.7,.7)*(1-walk)}
 const hip=S.hip+twist*.55
 if(abs(hip)>1e-4){turnAll(Q,ALL,0,hip,0);turnAll(Q,ABOVE,0,-hip*.55,0);turnAll(Q,UP,0,-hip*.40,0)}
 const effort=clamp(S.v/4.2,0,1)**1.5
 S.breath+=(effort-S.breath)*(1-exp(-dt*(effort>S.breath?.09:.045)))
 S.air+=dt*(1.45+2.6*S.breath)*(a.activity==='cower'?1.8:1)
 const breath=(sin(S.air)+.13*sin(2*S.air))*(.011+.026*S.breath)
 // A relaxed person gradually rests on one hip. Feet stay planted through
 // the same IK solve. Keep authored poses and hand contacts in control.
 const relaxed=active&&!a.gesture&&!a.carries&&!a.speaking&&!a.listening&&!a.activity&&!a.act&&!quiet.test(r.now)
 const weight=relaxed?smooth(S.still,.4,1.25)*(1-walk):0
 S.shiftPhase+=dt*(.81+.09*cos(S.air))
 S.transfer+=(weight*.016*sin(S.shiftPhase)-S.transfer)*ease(4)
 const shift=active*S.transfer
 turnAll(Q,ABOVE,S.lean*.55+.03*S.breath*(1-sit),0,S.bank*.6+shift*.65)
 if(active&&(S.bank||S.lean||shift)){
  turnAll(Q,PELVIS,S.lean*.3,0,S.bank*.4-shift)
  P[0]+=shift-S.bank*.42;P[2]+=S.lean*.16
 }
 turnAll(Q,UP,S.slouch*(1-.5*sit)-breath,0,shift*.3)
 turnAll(Q,NECKS,-S.slouch*.75+S.chin+breath*.8-S.lean*.4,0,-S.bank*.5)
 turnAll(Q,ARMS[0],0,0,-breath*.9-S.arms*.2);turnAll(Q,ARMS[1],0,0,breath*.9+S.arms*.2)
 // Catch the impact with the nearer shoulder. Let the head lag and
 // release the elbows as the supported foot gathers under the body.
 if(active&&a.bracedAt!==undefined){
  const age=t-a.bracedAt
  if(age>=0&&age<.53){
   const hit=a.braced*smooth(age,0,.084)*(1-smooth(age,.084,.53))
   const side=(a.braceX*cos(a.turn)+a.braceZ*sin(a.turn))*hit
   const forward=(a.braceX*sin(a.turn)-a.braceZ*cos(a.turn))*hit
   turnAll(Q,ABOVE,.19*forward+.06*hit,-.24*side,.24*side)
   turnAll(Q,NECKS,-.12*forward,.16*side,-.15*side)
   if(!a.carries){
    turnAll(Q,ARMS[0],-.08*hit,0,-.27*hit)
    turnAll(Q,ARMS[1],-.08*hit,0,.27*hit)
   }
  }
 }
 // ---- eyes and head ----
 spin(Q,4*HEAD,0,0,1,o3)
 // Track what is actually visible. A request to interrupt a phone call
 // should not turn the head before the hands have put the phone away.
 const pose=walk>.5?a.stepClip:r,clip=(pose?.share<.5?pose.was:pose?.now)||''
 const hy=atan2(o3[0],o3[2]),hp=-atan2(o3[1],hypot(o3[0],o3[2]))
 const see=own?null:sight(a,S,t,cx,cz,seated,clip,walk>.5)
 let gy=0,gp=0
 if(see){const most=see[2]>1.6?1.75:1.2;gy=clamp(see[0],-most,most)-hy;gp=clamp(see[1]-hp,-.5,.5)}
 // Look through a bend a fraction of a second before the shoulders
 // catch up. Authored gestures, partners and avoidance targets win.
 const steer=active&&!a.gesture&&!a.speaking&&!a.listening&&!a.act&&!quiet.test(clip)&&(!see||see[2]<1)
 const lead=steer?clamp((a.yawRate??S.om)*.19+S.om*.08,-.64,.64):0
 gy=clamp(gy*(1-.8*abs(lead))-lead,-1.7,1.7)
 // A neck has weight: it gathers way and brakes, no jump from one look to the next.
 // Exact critically damped response, including skipped animation frames.
 const hd=min(dt,.16),ex=exp(-6.5*hd),ey=exp(-6*hd)
 const ax=S.gy-gy,ay=S.gp-gp,vx=S.gv+6.5*ax,vy=S.gq+6*ay
 S.gy=gy+(ax+hd*vx)*ex;S.gv=(S.gv-hd*6.5*vx)*ex
 S.gp=gp+(ay+hd*vy)*ey;S.gq=(S.gq-hd*6*vy)*ey
 turnAll(Q,ABOVE,0,S.gy*.08,0);turnAll(Q,UP,0,S.gy*.15,0);turnAll(Q,NECKS,S.gp*.4,S.gy*.32,0);turnAll(Q,HEADS,S.gp*.6,S.gy*.45,0)
 // ---- talking, listening, blinking ----
 const voiced=jawAt(a),own2=t+a.id*1.769,speech=a.speaking||voiced>0?1:0,listen=(a.listening||a.social)&&!speech?1:0
 // Phrasing moves the head much less quickly than the chin.
 S.emphasis+=(max(0,voiced)-S.emphasis)*ease(9)
 item.talk+=(speech-item.talk)*ease(7);item.hear+=(listen-item.hear)*ease(6)
 const nod=item.hear*max(0,sin(own2*2.04+.48*sin(own2*1.21)))**6*.121,beat=sin(own2*5.4+sin(own2*2.6)*.93)
 const down=a.activity==='sit'?.21*(1-item.hear)*(1-item.talk)*(.5+.5*sin(own2*1.04))**3*(see?.3:1):0
 turnAll(Q,NECKS,down+nod+item.talk*(voiced<0?.042*beat:.022*beat-.047*S.emphasis),.044*sin(own2*.99),.021*sin(own2*1.24))
 if(a.activity==='sit'&&item.talk>.001&&!/Talk|News/.test(clip)){
  // The full Talk clip would lift the guest off the chair: only forearm and wrist speak.
  const n=a.id%2?0:1,g=n?-1:1,accent=item.talk*(.22+.78*(.5+.5*sin(own2*3.7+beat*.29))**2)
  turnAll(Q,FORE[n],-.59*accent,-.23*g*accent,0);turnAll(Q,HAND[n],-.14*accent,.11*accent,g*.30*accent)
 }
 const mouth=(voiced<0?item.talk*.085*max(0,sin(own2*19.5)+.36*cos(own2*9.9)):.112*voiced)+(S.breath>.35?.05*(S.breath-.35)*(1+sin(S.air)):0)
 if(mouth>.001)turnAll(Q,CHIN,mouth,0,0)
 const lid=blinkAt(a.id,t)
 if(lid>0)turnAll(Q,LIDS,.42*lid,0,0)
 // ---- 5 feet ----
 chain(rig,LEGS,Q,P)
 lift[0]=lift[1]=0
 S.still=walk<.1?S.still+dt:0
 let sink=0,known=0
 // The crowd knows how high this person stands. The floor only tells what is different below each
 // shoe: a kerb, a step, a slope. Where nobody knows the floor it is level.
 let level=false
 if(floorAt&&!seated&&!own){
  if(S.count++%3===0||far)S.under=floorAt(a.x,a.z)
  level=Number.isFinite(S.under)
  if(level)S.bias=S.bias===undefined||far?clamp((a.y??0)-S.under,-.2,.2):S.bias+(clamp((a.y??0)-S.under,-.2,.2)-S.bias)*ease(1.5)
 }
 if(!seated&&!own){
  for(let n=0;n<2;n++){
   const F=S.feet[n],[hipJ,kneeJ,an,to]=LEG[n],bf=rig.bind[an],bt=rig.bind[to],E=S.feet[1-n]
   const ax=place[3*an],ay=place[3*an+1],az=place[3*an+2]
   // Heel and ball of the shoe, and where it points, in the body.
   spin(Q,4*an,0,-bf[5],-.05,o3);const hx=o3[0],hh=ay+o3[1],hz=o3[2]
   spin(Q,4*to,0,-bt[5],0,o3);const bx=place[3*to]+o3[0]-ax,bh=place[3*to+1]+o3[1],bz=place[3*to+2]+o3[2]-az
   const yaw=atan2(bx-hx,bz-hz),natural=yaw-a.turn
   // A planted locomotion contact supersedes an unfinished standing
   // pivot. Do not replay its old offset when the foot lifts again.
   if(walk>.5)F.step=-1
   const down=walk>.5?!!(carry&1<<n):min(hh,bh)<.045&&F.step<0
   const cy=()=>cos(F.yaw),sy=()=>sin(F.yaw)
   // World place of a point of the turned shoe without its offset.
   const wx=(x,z)=>a.x+(ax+x*cy()+z*sy())*wide*lx+(az+z*cy()-x*sy())*sc*fx,wz=(x,z)=>a.z+(ax+x*cy()+z*sy())*wide*lz+(az+z*cy()-x*sy())*sc*fz
   if(!F.known){F.known=true;F.ox=F.oz=F.yaw=0;F.on=false;F.step=-1}
   if(down){
    if(!F.on){F.on=true;F.wy=natural+F.yaw}
    else{
     F.yaw=wrap(F.wy-natural)
     // The lower of heel and ball stays exactly where it was.
     if(hh<bh-.003){F.ox=F.hx-wx(hx,hz);F.oz=F.hz-wz(hx,hz)}else{F.ox=F.bx-wx(bx,bz);F.oz=F.bz-wz(bx,bz)}
    }
    const off=hypot(F.ox,F.oz),limit=walk>.5?.30:S.still>1.2&&S.still<3?.045:.085
    if(walk<=.5&&F.step<0&&(E.step<0||E.step>.72||off>.3)&&(off>limit||abs(F.yaw)>(abs(S.om)>.4?.42:S.still>1.2&&S.still<3?.22:.6))&&(off+abs(F.yaw)*.2>=hypot(E.ox,E.oz)+abs(E.yaw)*.2-.01||E.step>0)){
     F.step=0;F.on=false;F.fx=F.ox;F.fz=F.oz;F.fy=F.yaw;F.span=abs(S.om)>1.2||off>.2?.24:.36
    }else if(off>limit&&walk>.5){F.on=false}
    if(abs(F.yaw)>1.1){F.on=false}
   }else F.on=false
   if(!F.on){
    if(F.step>=0){
     F.step+=dt/F.span
     const q=min(1,F.step),e=1-q*q*(3-2*q),more=-S.om*.12*(1-e)
     F.ox=F.fx*e;F.oz=F.fz*e;F.yaw=F.fy*e+(abs(more)>.01?more*sin(PI*q):0)
     lift[n]=sin(PI*q)*(.028+.13*min(.35,hypot(F.fx,F.fz))+.02*abs(F.fy))
     if(F.step>=1)F.step=-1
    }else{const e=exp(-dt*(walk>.5?7+4*S.v:9));F.ox*=e;F.oz*=e;F.yaw*=e}
   }
   F.hx=wx(hx,hz)+F.ox;F.hz=wz(hx,hz)+F.oz;F.bx=wx(bx,bz)+F.ox;F.bz=wz(bx,bz)+F.oz
   // The floor below heel and ball, asked again only when the shoe has moved. F.g is a height in the
   // town: while the body climbs, the shoe stays on its step.
   const quick=item.fresh||far||!F.floor
   if(level){
    // The toes can cross a kerb while a pivot keeps the heel in place.
    const dx=F.hx-F.sx,dz=F.hz-F.sz,tx=F.bx-F.tx,tz=F.bz-F.tz
    if(quick||dx*dx+dz*dz>.000144||tx*tx+tz*tz>.000144||F.support!==F.on){
     F.sx=F.hx;F.sz=F.hz;F.tx=F.bx;F.tz=F.bz;F.support=F.on
     F.s1=floorAt(F.hx,F.hz);F.s2=floorAt(F.bx,F.bz)
     // In the air the shoe looks a little ahead, or it would run into the next step.
     if(!F.on&&walk>.5&&back>0){const up=floorAt(F.bx+fx*.14,F.bz+fz*.14);if(up>F.s2&&up<F.s2+.3)F.s2=up}
    }
    const h1=clamp(F.s1-S.under,-.34,.34),h2=clamp(F.s2-S.under,-.34,.34)
    if(Number.isFinite(h1+h2)){
     const flat=abs(h1-h2)<.09,want=S.under+(flat?(h1+h2)/2:max(h1,h2)),slope=flat?clamp(atan2(h1-h2,.17),-.5,.5)*(F.on?1:.4):0
     F.g+=(want-F.g)*(quick?1:ease(want>F.g?20:F.on?18:9));F.p+=(slope-F.p)*(quick?1:ease(14));F.floor=true
    }else{
     // A missing sample beside a kerb means the support surface ended.
     F.g=S.under;F.p=0;F.floor=true
    }
    F.h=clamp(F.g+S.bias-(a.y??0),-.34,.34)
   }else{const e=item.fresh||far?1:ease(10);F.h-=F.h*e;F.p-=F.p*e;F.floor=false}
   const o=goal[n]
   o[0]=ax+(F.ox*lx+F.oz*lz)/wide;o[1]=ay+(F.h+lift[n])/sc-min(0,hh,bh);o[2]=az+(F.ox*fx+F.oz*fz)/sc
   if(F.on||walk<=.5){sink=known?min(sink,F.h):F.h;known=1}
  }
 }else for(const F of S.feet){F.on=F.known=false;F.ox=F.oz=F.yaw=F.h=F.p=0;F.step=-1}
 if(!known&&!seated&&!own)sink=min(S.feet[0].h,S.feet[1].h)
 S.drop+=(sink-S.drop)*(item.fresh||far?1:ease(9))
 if(!seated&&!own){
  let need=0
  P[1]+=S.drop/sc
  // Weight over the shoes when they were left behind.
  if(walk<.75){const g=(1-smooth(walk,.15,.75))*.5;P[0]+=g*.5*((goal[0][0]-place[3*28])+(goal[1][0]-place[3*32]));P[2]+=g*.5*((goal[0][2]-place[3*28+2])+(goal[1][2]-place[3*32+2]))}
  const px=P[0]-place[0],py=P[1]-place[1],pz=P[2]-place[2]
  for(let n=0;n<2;n++){
   const [h,q,e]=LEG[n],long=hypot(place[3*q]-place[3*h],place[3*q+1]-place[3*h+1],place[3*q+2]-place[3*h+2])+hypot(place[3*e]-place[3*q],place[3*e+1]-place[3*q+1],place[3*e+2]-place[3*q+2])
   const x=goal[n][0]-place[3*h]-px,z=goal[n][2]-place[3*h+2]-pz,y=place[3*h+1]+py-goal[n][1],flat=x*x+z*z,L2=(long*.997)**2
   need=max(need,flat<L2?y-sqrt(L2-flat):.1)
  }
  // A stretched leg can release support. It must not force an instant
  // deep squat if an interrupted step would put its heel out of reach.
  const target=min(.065+min(.095,abs(sink)),need)
  S.low=max(min(target,S.low+dt*.72),S.low*exp(-8*dt));P[1]-=S.low
  const my=py-S.low
  for(let n=0;n<2;n++){
   const F=S.feet[n],[h,q,e,to]=LEG[n]
   const hx=place[3*h],hy2=place[3*h+1],hz=place[3*h+2],kx=place[3*q],ky=place[3*q+1],kz=place[3*q+2],ex=place[3*e],ey=place[3*e+1],ez=place[3*e+2]
   const Hx=hx+px,Hy=hy2+my,Hz=hz+pz,[gx,gyy,gz]=goal[n]
   const la=hypot(kx-hx,ky-hy2,kz-hz),lb=hypot(ex-kx,ey-ky,ez-kz)
   let vx=gx-Hx,vy=gyy-Hy,vz=gz-Hz,dist=hypot(vx,vy,vz)||1e-6;vx/=dist;vy/=dist;vz/=dist
   dist=min(la+lb-.001,max(abs(la-lb)+.08,dist))
   // The knee keeps to the side it was on, turned a little with the shoe.
   let ox=ex-hx,oy=ey-hy2,oz=ez-hz;const ol=hypot(ox,oy,oz)||1;ox/=ol;oy/=ol;oz/=ol
   const al=(kx-hx)*ox+(ky-hy2)*oy+(kz-hz)*oz
   let mx=kx-hx-ox*al,mm=ky-hy2-oy*al,mz=kz-hz-oz*al
   const ml=hypot(mx,mm,mz),bend=F.yaw*.45;if(ml<.012){const g=1-ml/.012;mx+=.03*g*sin(bend);mz+=.03*g}
   {const X=mx*cos(bend)+mz*sin(bend);mz=mz*cos(bend)-mx*sin(bend);mx=X}
   const dv=mx*vx+mm*vy+mz*vz;mx-=dv*vx;mm-=dv*vy;mz-=dv*vz
   const nl=1/(hypot(mx,mm,mz)||1);mx*=nl;mm*=nl;mz*=nl
   const along=(la*la-lb*lb+dist*dist)/(2*dist),side=sqrt(max(0,la*la-along*along))
   const Kx=vx*along+mx*side,Ky=vy*along+mm*side,Kz=vz*along+mz*side
   aim(Q,h,kx-hx,ky-hy2,kz-hz,Kx,Ky,Kz)
   aim(Q,q,ex-kx,ey-ky,ez-kz,vx*dist-Kx,vy*dist-Ky,vz*dist-Kz)
   if(abs(F.yaw)+abs(F.p)>1e-4){
    // Slope along the shoe, then the turn it was put down with.
    spin(Q,4*e,0,0,1,o3);const fy=atan2(o3[0],o3[2])
    euler(0,fy+F.yaw,0,q1,0);euler(F.p,0,0,q0,0);qmul(q1,0,q0,0,q0,0);euler(0,-fy,0,q1,0);qmul(q0,0,q1,0,q0,0)
    qmul(q0,0,Q,4*e,Q,4*e);qmul(q0,0,Q,4*to,Q,4*to)
   }
  }
 }
 // ---- into the palette ----
 chain(rig,ALL,Q,P)
 const M=item.skeleton.boneMatrices,{bind}=rig
 for(let j=0;j<JOINTS;j++){
  const q=4*j,x=Q[q],y=Q[q+1],z=Q[q+2],w=Q[q+3],b=bind[j],m=16*j,X=b[4],Y=b[5],Z=b[6]
  const a0=1-2*(y*y+z*z),b0=2*(x*y-z*w),c0=2*(x*z+y*w),d0=2*(x*y+z*w),e0=1-2*(x*x+z*z),f0=2*(y*z-x*w),g0=2*(x*z-y*w),h0=2*(y*z+x*w),i0=1-2*(x*x+y*y)
  M[m]=a0;M[m+1]=d0;M[m+2]=g0;M[m+3]=0;M[m+4]=b0;M[m+5]=e0;M[m+6]=h0;M[m+7]=0;M[m+8]=c0;M[m+9]=f0;M[m+10]=i0;M[m+11]=0
  M[m+12]=place[3*j]-a0*X-b0*Y-c0*Z;M[m+13]=place[3*j+1]-d0*X-e0*Y-f0*Z;M[m+14]=place[3*j+2]-g0*X-h0*Y-i0*Z;M[m+15]=1
 }
 // Whoever is drawn from the baked rows next goes on with the same step.
 a.steps=S.phase;item.bank=0;item.gaze=S.gy
 return S
}
