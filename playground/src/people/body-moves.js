// Movements that no recording of the people has. A picture is a few places in metres (hands, feet,
// pelvis) and a few turns; two bones follow each hand and foot (body-rig.js, bend), so shoes stay
// where they are put and elbows go the way they can.
import {N,J,newPose,copyPose,blendPose,euler,axis,mix,qmul,turned,bend,reach} from './body-rig.js'
const {sin,cos,abs,min,max,hypot,PI,exp,atan2}=Math
// Places are written in the space where the movement starts: x to the own left, z ahead.
//  p pelvis · q its turn [forward, left, to the right side] · c chest · h head · L R wrists · l r where
//  the elbows point · t turn of the forearms · f fists 0..1 · A B ankles · a b where the knees point ·
//  u v feet [toes down, turned left] · o how far the person has moved [x,z]
const SHAPE={p:3,q:3,c:3,h:3,L:3,R:3,l:3,r:3,t:2,f:2,A:3,B:3,a:3,b:3,u:2,v:2,o:2},AT={}
let SIZE=0;for(const [k,n] of Object.entries(SHAPE)){AT[k]=SIZE;SIZE+=n}
export const WIDTH=SIZE
export const row=(o,v=new Float64Array(SIZE))=>{for(const [k,list] of Object.entries(o))list.forEach((x,i)=>v[AT[k]+i]=x);return v}
export {AT}
export const STAND={p:[0,.882,0],q:[0,0,0],c:[.02,0,0],h:[0,0,0],L:[.275,.875,.07],R:[-.275,.875,.07],l:[.3,0,-1],r:[-.3,0,-1],t:[0,0],f:[.35,.35],
 A:[.108,.102,.02],B:[-.108,.102,-.02],a:[.1,0,1],b:[-.1,0,1],u:[0,.13],v:[0,-.13],o:[0,0]}
// [seconds, how it gets there, what differs from the picture before]. Ways: '' soft, '>' whips in, '<' brakes.
const MOVES={
 shake:{base:STAND,keys:[[0,'',{}],[.28,'',{c:[.08,.22,0],h:[-.02,0,0],R:[-.27,1.55,.33],r:[-.8,-.8,.1],f:[.4,1],t:[0,-.3],A:[.115,.102,.12]}],[.44,'',{R:[-.25,1.42,.41]}],[.60,'',{R:[-.27,1.56,.33]}],[.76,'',{R:[-.25,1.42,.41]}],[.92,'',{R:[-.27,1.56,.33]}],[1.08,'',{R:[-.25,1.42,.41]}],[1.6,'',STAND]]},
 stand:{base:STAND,loop:3,keys:[[0,'',{}],[1.5,'',{c:[.028,0,0],p:[.004,.881,0]}],[3,'',STAND]]}}
// To the right the same with the sides changed.
export const mirror=o=>{
 const q={},flip=(v,n)=>v.map((x,i)=>i===n?-x:x)
 for(const [k,v] of Object.entries(o)){
  if(k==='p'||k==='o')q[k]=flip(v,0);else if('qch'.includes(k))q[k]=[v[0],-v[1],-v[2]]
  else if(k==='t'||k==='f')q[k]=k==='t'?[-v[1],-v[0]]:[v[1],v[0]]
  else if('uv'.includes(k))q[k==='u'?'v':'u']=[v[0],-v[1]]
  else q[{L:'R',R:'L',l:'r',r:'l',A:'B',B:'A',a:'b',b:'a'}[k]]=flip(v,0)
 }
 return q
}
export const WAY={'':t=>t*t*(3-2*t),'>':t=>t*t*(1.7-.7*t),'<':t=>1-(1-t)**2.4}
export const moves=Object.fromEntries(Object.entries(MOVES).map(([name,m])=>{
 let now={...m.base};const keys=m.keys.map(([t,way,o])=>{now={...now,...o};return {t,way:WAY[way],v:row(now)}})
 return [name,{name,keys,duration:keys.at(-1).t,loop:m.loop||0,hold:m.hold,hit:m.hit,joint:m.joint,force:m.force||0,down:!!m.down}]
}))
export function sample(move,t,out){
 const {keys}=move
 if(move.loop)t=t%move.loop
 let i=0;while(i<keys.length-2&&t>=keys[i+1].t)i++
 const a=keys[i],b=keys[i+1],f=b.way(min(1,max(0,(t-a.t)/(b.t-a.t))))
 for(let k=0;k<SIZE;k++)out[k]=a.v[k]+(b.v[k]-a.v[k])*f
 return out
}

const e=new Float64Array(4),g=new Float64Array(4),at=new Float64Array(N*3)
// The picture as turns of all joints. feet: false leaves the shoes to the caller.
export function solve(s,v,pose){
 const {Q,P}=pose,k=s.hip/.895,ox=v[AT.o],oz=v[AT.o+1]
 P[0]=(v[AT.p]-ox)*k;P[1]=v[AT.p+1]*k;P[2]=(v[AT.p+2]-oz)*k
 const q=AT.q,c=AT.c,h=AT.h
 euler(v[q],v[q+1],v[q+2],Q,0);euler(v[c],v[c+1],v[c+2],Q,4*J.chest);euler(v[h],v[h+1],v[h+2],Q,4*J.head)
 mix(Q,0,Q,4*J.chest,.34,Q,4*J.spine);mix(Q,0,Q,4*J.chest,.7,Q,4*J.waist);mix(Q,4*J.chest,Q,4*J.head,.5,Q,4*J.neck)
 for(const j of [J.clavL,J.clavR])for(let i=0;i<4;i++)Q[4*j+i]=Q[4*J.chest+i]
 reach(s,pose,at)
 for(let side=0;side<2;side++){
  const arm=side?J.armR:J.armL,w=side?AT.R:AT.L,l=side?AT.r:AT.l,fore=side?J.foreR:J.foreL,hand=side?J.handR:J.handL
  bend(s,side,Q,at[3*arm],at[3*arm+1],at[3*arm+2],(v[w]-ox)*k,v[w+1]*k,(v[w+2]-oz)*k,v[l],v[l+1],v[l+2])
  // Turning the hand over is shared by the forearm and the wrist.
  const t=v[AT.t+side],d=s.limbs[side].l
  axis(d[0],d[1],d[2],t,e,0);qmul(Q,4*fore,e,0,Q,4*hand);axis(d[0],d[1],d[2],t*.55,e,0);qmul(Q,4*fore,e,0,Q,4*fore)
  const leg=side?J.thighR:J.thighL,f=side?AT.B:AT.A,n=side?AT.b:AT.a,u=side?AT.v:AT.u,foot=side?J.footR:J.footL
  bend(s,2+side,Q,at[3*leg],at[3*leg+1],at[3*leg+2],(v[f]-ox)*k,v[f+1]*k,(v[f+2]-oz)*k,v[n],v[n+1],v[n+2])
  euler(v[u],v[u+1],0,Q,4*foot)
  // Toes stay flat as long as only the heel is up.
  const up=max(0,min(.75,v[u]));axis(1,0,0,v[f+1]<.3?-up:0,g,0);qmul(Q,4*foot,g,0,Q,4*(foot+1))
 }
 pose.curl[0]=v[AT.f];pose.curl[1]=v[AT.f+1]
 return pose
}

// One body that plays these movements: fades from one to the next and walks in small steps, so that
// no shoe slides while it carries. x, z, turn: where the person stands in the town.
export function mover(s,scale=1){
 const v=new Float64Array(SIZE),from=new Float64Array(SIZE),w=new Float64Array(SIZE),pose=newPose(),old=newPose()
 const feet=[0,1].map(()=>({x:0,z:0,turn:0,t:-1,span:.18,fx:0,fz:0,ft:0,set:false}))
 let move=moves.stand,time=0,fade=1,span=.1,entry=1,entrySpan=.3,rate=1,steps=0,last=0,fresh=true,ox=0,oz=0
 function play(name,{over=.1,speed=1,again=true}={}){
  if(!again&&move.name===name)return
  from.set(v);from[AT.o]=from[AT.o+1]=0
  for(const k of ['p','L','R','A','B']){from[AT[k]]-=v[AT.o];from[AT[k]+2]-=v[AT.o+1]}
  move=moves[name];time=0;rate=speed;fade=fresh?1:0;span=over;ox=oz=0
 }
 // Comes from another picture: a recording or the ground. over: seconds until it is forgotten.
 function enter(p,over=.3){copyPose(p,old);entry=0;entrySpan=over;for(const f of feet)f.set=false}
 function update(dt,x,z,turn,planted=true){
  time+=dt*rate;fade=min(1,fade+dt/span);entry=min(1,entry+dt/entrySpan)
  sample(move,move.hold!==undefined?min(time,move.hold):move.loop?time:min(time,move.duration),v)
  const dx=v[AT.o]-ox,dz=v[AT.o+1]-oz;ox=v[AT.o];oz=v[AT.o+1]
  if(fade<1){
   const f=fade*fade*(3-2*fade)
   for(let i=0;i<SIZE;i++)w[i]=from[i]*(1-f)+v[i]*f
   // The way already gone belongs to the new movement alone.
   for(const k of ['p','L','R','A','B']){w[AT[k]]=(from[AT[k]]+ox)*(1-f)+v[AT[k]]*f;w[AT[k]+2]=(from[AT[k]+2]+oz)*(1-f)+v[AT[k]+2]*f}
   w[AT.o]=ox;w[AT.o+1]=oz
  }else w.set(v)
  const k=s.hip/.895*scale,S=sin(turn),C=cos(turn)
  // The body goes along with the movement: x to the left of the person, z ahead.
  const gone=[(S*dz-C*dx)*k,(-C*dz-S*dx)*k]
  if(planted&&!move.down){
   const X=x+gone[0],Z=z+gone[1]
   for(let i=0;i<2;i++){
    const f=feet[i],a=i?AT.B:AT.A,u=i?AT.v:AT.u,lx=(w[a]-ox)*k,lz=(w[a+2]-oz)*k,wx=X+S*lz-C*lx,wz=Z-C*lz-S*lx,own=turn-w[u+1]
    if(w[a+1]>.24){f.set=false;continue}
    if(!f.set){f.x=wx;f.z=wz;f.turn=own;f.t=-1;f.set=true}
    const err=hypot(wx-f.x,wz-f.z),bad=err+.16*abs(atan2(sin(own-f.turn),cos(own-f.turn))),other=feet[1-i]
    if(f.t<0&&bad>.095&&(other.t<0||bad>.42)){f.t=0;f.fx=f.x;f.fz=f.z;f.ft=f.turn;f.span=err>.3?.13:.17}
    let lift=0
    if(f.t>=0){
     f.t=min(1,f.t+dt/f.span);const q=f.t*f.t*(3-2*f.t),more=.06*(1-f.t)
     // Sets down a little ahead of where the body is going.
     f.x=f.fx+(wx+(wx-f.fx)*more-f.fx)*q;f.z=f.fz+(wz+(wz-f.fz)*more-f.fz)*q;f.turn=f.ft+atan2(sin(own-f.ft),cos(own-f.ft))*q;lift=.045*sin(PI*f.t)
     if(f.t>=1){f.t=-1;steps++;last=i}
    }
    const rx=(f.x-X)/k,rz=(f.z-Z)/k
    w[a]=-C*rx-S*rz+ox;w[a+2]=S*rx-C*rz+oz;w[a+1]+=lift;w[u+1]=atan2(sin(turn-f.turn),cos(turn-f.turn))
   }
   // Both shoes far from the middle: the body sinks between them.
   const far=max(hypot(w[AT.A]-w[AT.p],w[AT.A+2]-w[AT.p+2]),hypot(w[AT.B]-w[AT.p],w[AT.B+2]-w[AT.p+2]))
   if(far>.36)w[AT.p+1]-=min(.12,(far-.36)*.35)
  }
  solve(s,w,pose)
  if(entry<1){const f=entry*entry*(3-2*entry);blendPose(old,pose,f,pose)}
  fresh=false
  return gone
 }
 return {play,enter,update,pose,feet,get name(){return move.name},get move(){return move},get time(){return time},get done(){return !move.loop&&move.hold===undefined&&time>=move.duration},
  get steps(){return steps},get foot(){return last},get settled(){return entry>=1}}
}
// Which way somebody lies: the turn to look in and the movement that brings them up. pose in the town.
export function lying(pose){
 const {Q}=pose,o=new Float64Array(3)
 turned(Q,0,0,0,1,o,0);const face=o[1]
 turned(Q,4*J.chest,0,1,0,o,0);const head=atan2(o[0],-o[2])
 return face>=0?{name:'getUpBack',turn:atan2(-o[0],o[2])}:{name:'getUpFront',turn:head}
}
// A bad leg: on top of a recording of walking. phase: 0..1 of a double step.
const tilt=new Float64Array(4)
export function limp(pose,phase,share=1){
 const {Q,P}=pose,d=max(0,sin(phase*2*PI))*share
 P[1]-=.035*d
 const lean=(j,x,z)=>{axis(x,0,z,1,tilt,0);euler(x,0,z,tilt,0);qmul(tilt,0,Q,4*j,Q,4*j)}
 for(const j of [J.spine,J.waist,J.chest,J.clavL,J.clavR,J.neck])lean(j,.14*share,-.10*d)
 for(const j of [J.armL,J.foreL,J.handL,J.armR,J.foreR,J.handR])lean(j,.05*share,-.08*d)
 return pose
}
