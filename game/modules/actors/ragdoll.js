// A person who has lost control of the body: fourteen rigid parts on thirteen joints, solved in
// steps of a 240th of a second (position based, after Mueller et al. 2020, "Detailed Rigid Body
// Simulation"). No three and no DOM, so the Node tests run the same code (test-ragdoll.mjs).
//
// It starts from any pose of body-rig.js in the space of the town and gives back such a pose, so the
// skinned body itself falls. Elbows and knees are hinges with a stop, everything else a cone with
// a limit of twist. The ground may be different under every part; walls are upright planes; cars are
// boxes with a bonnet, a windscreen and a roof that move at their own speed: a car takes the legs
// away and the body rolls up over it by itself.
import {N,J,PARENT,newPose,reach,turned,unturned,qmul,qrel,qnorm,mix} from './body-rig.js'
import {row,STAND,solve} from './body-moves.js'
const {sin,cos,abs,min,max,sqrt,hypot,atan2,acos,exp,ceil,PI}=Math
const G=9.81,STEP=1/240
// Part: joints that belong to it, mass in kg, half length and radius for its inertia.
const PARTS=[
 {own:[J.pelvis],to:J.spine,mass:12,r:.15},{own:[J.spine,J.waist],to:J.chest,mass:10,r:.13},{own:[J.chest,J.clavL,J.clavR],to:J.neck,mass:18,r:.17},{own:[J.neck,J.head],to:0,mass:5.5,r:.1},
 {own:[J.armL],to:J.foreL,mass:2.3,r:.045},{own:[J.foreL,J.handL],to:J.handL,mass:1.9,r:.04},{own:[J.armR],to:J.foreR,mass:2.3,r:.045},{own:[J.foreR,J.handR],to:J.handR,mass:1.9,r:.04},
 {own:[J.thighL],to:J.calfL,mass:8.4,r:.075},{own:[J.calfL],to:J.footL,mass:3.8,r:.055},{own:[J.footL,J.toeL],to:J.toeL,mass:1.2,r:.04},
 {own:[J.thighR],to:J.calfR,mass:8.4,r:.075},{own:[J.calfR],to:J.footR,mass:3.8,r:.055},{own:[J.footR,J.toeR],to:J.toeR,mass:1.2,r:.04}]
export const SEGMENTS=PARTS.length
// Joint: parent part, part, joint of the body, then either a hinge [least, most] or a cone about a
// middle direction (in the axes of the parent) with its half angle and the most twist.
const LINKS=[
 {a:0,b:1,j:J.spine,mid:[0,1,.14],cone:.42,twist:.3},{a:1,b:2,j:J.chest,mid:[0,1,.12],cone:.42,twist:.35},{a:2,b:3,j:J.neck,mid:[0,1,.12],cone:.62,twist:.9},
 {a:2,b:4,j:J.armL,mid:[.60,-.42,.62],cone:1.5,twist:1.3},{a:4,b:5,j:J.foreL,limb:0,hinge:[.04,2.4]},{a:2,b:6,j:J.armR,mid:[-.60,-.42,.62],cone:1.5,twist:1.3},{a:6,b:7,j:J.foreR,limb:1,hinge:[.04,2.4]},
 {a:0,b:8,j:J.thighL,mid:[.2,-.72,.66],cone:1.02,twist:.6},{a:8,b:9,j:J.calfL,limb:2,hinge:[.02,2.35]},{a:9,b:10,j:J.footL,mid:[0,-.35,1],cone:.75,twist:.35},
 {a:0,b:11,j:J.thighR,mid:[-.2,-.72,.66],cone:1.02,twist:.6},{a:11,b:12,j:J.calfR,limb:3,hinge:[.02,2.35]},{a:12,b:13,j:J.footR,mid:[0,-.35,1],cone:.75,twist:.35}]
// Skin that touches things: part, place in the axes of the bind pose from a joint, radius.
const SKIN=[[0,J.pelvis,.09,-.03,-.02,.105],[0,J.pelvis,-.09,-.03,-.02,.105],[1,J.waist,0,0,.02,.11],
 [2,J.chest,.11,.09,.01,.105],[2,J.chest,-.11,.09,.01,.105],[2,J.chest,.15,.12,-.02,.07],[2,J.chest,-.15,.12,-.02,.07],[3,J.head,0,.095,.015,.1],
 [4,J.foreL,0,0,0,.045],[5,J.handL,.03,-.04,.02,.04],[6,J.foreR,0,0,0,.045],[7,J.handR,-.03,-.04,.02,.04],
 [8,J.calfL,0,.17,.0,.075],[8,J.calfL,0,0,.005,.06],[9,J.footL,0,.17,-.01,.055],[9,J.footL,0,.03,-.015,.045],[10,J.footL,0,-.068,-.05,.034],[10,J.footL,.02,-.072,.12,.03],
 [11,J.calfR,0,.17,.0,.075],[11,J.calfR,0,0,.005,.06],[12,J.footR,0,.17,-.01,.055],[12,J.footR,0,.03,-.015,.045],[13,J.footR,0,-.068,-.05,.034],[13,J.footR,-.02,-.072,.12,.03]]
// Pairs of skin that may not go through each other.
const APART=[[9,2],[9,3],[9,4],[11,2],[11,3],[11,4],[9,0],[11,1],[8,3],[10,4],[12,18],[13,19],[14,20],[15,21],[16,22],[13,20],[19,14],[9,7],[11,7],[9,12],[11,18]]

// Outline of a car from the side: height over the road at u metres ahead of its middle.
export function carHeight(c,u){
 if(c.tall)return u>c.hl-.45?c.tall*(.42+.58*min(1,(c.hl-u)/.45)):c.tall
 const f=c.hl-u,b=c.hl+u
 if(f<.25)return .6+.72*f
 if(f<1.1)return .78+.16*(f-.25)
 if(f<1.95)return .916+.57*(f-1.1)
 if(b<.9)return .92+.05*b
 if(b<1.6)return .965+.62*(b-.9)
 return 1.42
}
const slope=(c,u)=>(carHeight(c,u+.04)-carHeight(c,u-.04))/.08

// What a person does while falling, as pictures of body-moves.js: arms towards the ground, knees
// soft, the chin away from it. On the ground the body lets go into a loose curl.
const FALLS={
 front:{p:[0,.80,0],q:[.35,0,0],c:[.35,0,0],h:[-.25,.3,0],L:[.24,1.02,.52],R:[-.26,1.06,.48],l:[.9,-.3,-.3],r:[-.9,-.3,-.3],A:[.12,.20,-.22],B:[-.13,.16,-.06],u:[.7,.1],v:[.5,-.1]},
 back:{p:[0,.76,0],q:[-.10,0,0],c:[.28,0,0],h:[.62,0,0],L:[.44,.86,-.24],R:[-.46,.84,-.20],l:[.7,.2,-.8],r:[-.7,.2,-.8],A:[.14,.24,.34],B:[-.15,.18,.22],a:[.25,.4,1],b:[-.25,.4,1],u:[-.2,.1],v:[-.1,-.1]},
 left:{p:[0,.78,0],q:[.06,0,.05],c:[.24,.1,.22],h:[.26,0,.32],L:[.56,.98,.18],R:[-.18,1.16,.32],l:[.4,.3,-1],r:[-.8,-.5,-.3],A:[.12,.20,.20],B:[-.16,.24,.02],a:[.25,.3,1],b:[-.3,.3,1],u:[.1,.1],v:[.3,-.1]},
 loose:{p:[0,.80,0],q:[0,0,0],c:[.16,0,0],h:[.16,.1,.05],L:[.36,1.02,.26],R:[-.38,.98,.20],l:[.8,-.2,-.7],r:[-.8,-.2,-.7],A:[.15,.16,.16],B:[-.17,.22,.06],a:[.4,.2,1],b:[-.4,.2,1],u:[.4,.2],v:[.45,-.2]}}
FALLS.right={...FALLS.left,q:[.06,0,-.05],c:[.24,-.1,-.22],h:[.26,0,-.32],R:[-.56,.98,.18],L:[.18,1.16,.32],r:[-.4,.3,-1],l:[.8,-.5,-.3],B:[-.12,.20,.20],A:[.16,.24,.02]}
const aims=new WeakMap()
function aimsOf(s){
 let a=aims.get(s);if(a)return a
 a={};for(const [k,f] of Object.entries(FALLS)){
  const p=solve(s,row({...STAND,...f}),newPose()),list=[]
  for(const l of LINKS){const o=new Float64Array(4);qrel(p.Q,4*PARTS[l.a].own[0],p.Q,4*PARTS[l.b].own[0],o,0);list.push(o)}
  a[k]=list
 }
 aims.set(s,a);return a
}
// How a push ends, by what the body gets in m/s: from here on a step, two or three steps, a fall.
// The same numbers as in folk-bump.js.
export const PUSH={stumble:1.4,stagger:3.7,fall:7.6}
// person: a body of street-body.js (or somebody whose act has one). impulse: [x,z] or [x,y,z] or {x,y,z}
// in m/s, height: where it meets the body, over the ground. Gives 'none','stumble','stagger' or 'fall'.
export function push(person,impulse,height=1.1){
 const o=person?.body?.fall?person.body:person?.act?.body?.fall?person.act.body:person;if(!o?.fall||o.child||o.down||o.mode&&o.mode!=='move')return 'none'
 const list=Array.isArray(impulse)?impulse.length>2?impulse:[impulse[0],0,impulse[1]]:[impulse.x||0,impulse.y||0,impulse.z||0],[x,y,z]=list,v=hypot(x,z)
 // High up it tips him over, against the legs it takes them away; whoever still stumbles stands badly.
 const high=height/(1.75*(o.scale||1)),reel=/^stagger|stumble/.test(o.mover?.name||'')&&!o.mover.done,felt=v*(.9+.56*abs(high-.45))*(reel?1.45:1)
 if(!(felt>=PUSH.stumble))return 'none'
 const side=wrapped(atan2(x,-z)-o.turn),way=abs(side)<.8?'F':abs(side)>2.35?'B':side>0?'R':'L'
 if(felt>=PUSH.fall){
  const k=min(1,3.8/v)
  // Hard, but not off his feet at once: a step first, then he goes down.
  const go=()=>o.fall({vx:x*k*.45,vy:max(0,y)*.4,vz:z*k*.45,shove:[x*k*.6,.15,z*k*.6,high>.35?.8:.2],tone:1,stay:.7+min(1.6,(felt-PUSH.fall)*.2)})
  if(felt<PUSH.fall*1.25&&o.mover){stride(o,way,side);o.tip={t:.26,go}}else go()
  return 'fall'
 }
 if(!o.mover)return 'none'
 if(felt>=PUSH.stagger){stride(o,way,side);return 'stagger'}
 if(way==='F')o.play('stumble',{over:.06});else{o.play('brush',{over:.06});o.slide=[x*.35,z*.35]}
 return 'stumble'
}
const wrapped=a=>atan2(sin(a),cos(a))
function stride(o,way,side){
 // The three pictures go exactly forwards, back and to the left; the body turns the rest of the way.
 if(way==='F'){o.turn=wrapped(o.turn+side*.8);o.play('staggerF',{over:.06})}
 else if(way==='B'){o.turn=wrapped(o.turn+wrapped(side-PI)*.8);o.play('stagger',{over:.06})}
 else if(way==='L'){o.turn=wrapped(o.turn+(side+PI/2)*.8);o.play('staggerL',{over:.06})}
 else{o.turn=wrapped(o.turn+(side-PI/2)*.8);o.play('staggerR',{over:.06})}
}

// Masses, joints and skin as data, for another solver (indices: PARTS above, J of body-rig.js).
export const ANATOMY={parts:PARTS,links:LINKS,skin:SKIN,apart:APART}
// The way in and out of a falling body. Whoever offers another solver calls setRagdoll(start) with
// start(options) -> {step(dt,cars),pose(out),blow,shove,stop,asleep,impact,...} (list: done-body.md).
// Gives start() nothing back or fails, this file does the work.
let other=null
export function setRagdoll(start=null){other=start}
export function ragdoll(options){
 if(other)try{const r=other(options);if(r)return r}catch(e){other=null;console.error('[body] other ragdoll',e)}
 return own(options)
}
function own({pose,skeleton:s,scale=1,vx=0,vy=0,vz=0,floor=()=>0,blocked=null,cars=[],tone=1,seed=1}){
 const n=PARTS.length,X=new Float64Array(n*3),V=new Float64Array(n*3),W=new Float64Array(n*3),Q=new Float64Array(n*4),X0=new Float64Array(n*3),Q0=new Float64Array(n*4)
 const D=new Float64Array(n*3),im=new Float64Array(n),ip=new Float64Array(n),ia=new Float64Array(n)
 const at=reach(s,pose),start=new Float64Array(at)
 // reach() works with bones of the bind pose; the town sees them at the size of the person.
 for(let i=0;i<N;i++)for(let k=0;k<3;k++)start[3*i+k]=pose.P[k]+(at[3*i+k]-pose.P[k])*scale
 const local=new Float64Array(N*3),turn=new Float64Array(N*4),part=new Int8Array(N)
 const t3=new Float64Array(3),q4=new Float64Array(4)
 let mass=0
 PARTS.forEach((p,i)=>{
  const a=p.own[0],b=p.to,ax=start[3*a],ay=start[3*a+1],az=start[3*a+2]
  let bx,by,bz
  if(i===3){turned(pose.Q,4*J.head,0,.13*scale,.02*scale,t3,0);bx=start[3*J.head]+t3[0];by=start[3*J.head+1]+t3[1];bz=start[3*J.head+2]+t3[2]}
  else{bx=start[3*b];by=start[3*b+1];bz=start[3*b+2]}
  X[3*i]=(ax+bx)/2;X[3*i+1]=(ay+by)/2;X[3*i+2]=(az+bz)/2
  for(let k=0;k<4;k++)Q[4*i+k]=pose.Q[4*a+k]
  const l=max(.12,hypot(bx-ax,by-ay,bz-az)+(i===5||i===7?.09:0))
  unturned(Q,4*i,(bx-ax),(by-ay),(bz-az),D,3*i);const m=hypot(D[3*i],D[3*i+1],D[3*i+2])||1
  for(let k=0;k<3;k++)D[3*i+k]/=m
  im[i]=1/p.mass;mass+=p.mass
  const across=p.mass*(l*l/12+p.r*p.r/4+.0009),along=p.mass*(p.r*p.r/2+.0008)
  // Thin parts turn about their own length very easily; a little weight keeps the joints calm.
  ip[i]=1/across;ia[i]=1/max(along,across*.18)
  V[3*i]=vx;V[3*i+1]=vy;V[3*i+2]=vz
  for(const j of p.own){part[j]=i;unturned(Q,4*i,start[3*j]-X[3*i],start[3*j+1]-X[3*i+1],start[3*j+2]-X[3*i+2],local,3*j);qrel(Q,4*i,pose.Q,4*j,turn,4*j)}
 })
 const dirOf=(q,o,v)=>{turned(Q,4*q,v[0],v[1],v[2],o,0);return o}
 const wa=new Float64Array(3),wb=new Float64Array(3),wc=new Float64Array(3)
 const unit=v=>{const l=hypot(...v)||1;return [v[0]/l,v[1]/l,v[2]/l]}
 const links=LINKS.map(l=>{
  const o={...l,ra:new Float64Array(3),rb:new Float64Array(3),rel:new Float64Array(4)},j=3*l.j
  unturned(Q,4*l.a,start[j]-X[3*l.a],start[j+1]-X[3*l.a+1],start[j+2]-X[3*l.a+2],o.ra,0)
  unturned(Q,4*l.b,start[j]-X[3*l.b],start[j+1]-X[3*l.b+1],start[j+2]-X[3*l.b+2],o.rb,0)
  qrel(Q,4*l.a,Q,4*l.b,o.rel,0)
  if(l.hinge){
   const g=s.limbs[l.limb];o.u=g.u;o.l=g.l;o.ka=g.ku
   dirOf(l.a,wa,g.ku);dirOf(l.b,wb,g.l)
   const d=wa[0]*wb[0]+wa[1]*wb[1]+wa[2]*wb[2]
   // The turn of the hand about the forearm stays as it was: it is no fault of the elbow.
   unturned(Q,4*l.b,wa[0]-wb[0]*d,wa[1]-wb[1]*d,wa[2]-wb[2]*d,wc,0);o.kb=unit([...wc])
   dirOf(l.a,wc,g.u)
   const now=angle(wc,wb,wa);o.lo=min(l.hinge[0],now);o.hi=max(l.hinge[1],now)
  }else{
   o.mid=unit(l.mid)
   const p=3*l.j,off=s.offset
   // Direction of the part as built: up for the trunk, along the bone for a limb.
   o.dir=l.b<=3?[0,1,0]:l.j===J.footL||l.j===J.footR?[0,0,1]:unit([off[p+3],off[p+4],off[p+5]])
   // A pose beyond the limit comes back into it by and by, not with a jerk.
   dirOf(l.a,wa,o.mid);dirOf(l.b,wb,o.dir);o.most=l.cone;o.cone=max(l.cone,acos(max(-1,min(1,wa[0]*wb[0]+wa[1]*wb[1]+wa[2]*wb[2]))))
  }
  return o
 })
 const skin=SKIN.map(([b,j,x,y,z,r])=>{
  const o={b,r:r*scale,l:new Float64Array(3),p:new Float64Array(3),v:new Float64Array(3),floor:-1e9,wall:false,nx:0,nz:0,d:0,was:null,k:0}
  turned(turn,4*j,x*scale,y*scale,z*scale,t3,0)
  for(let k=0;k<3;k++)o.l[k]=local[3*j+k]+t3[k]
  // The skin is given in the axes of its joint; within a part they differ by the first pose.
  return o
 })
 function angle(u,l,k){return atan2((u[1]*l[2]-u[2]*l[1])*k[0]+(u[2]*l[0]-u[0]*l[2])*k[1]+(u[0]*l[1]-u[1]*l[0])*k[2],u[0]*l[0]+u[1]*l[1]+u[2]*l[2])}
 // ---- weight of a part against a push at an arm r, or against a turn ----
 const dw=new Float64Array(3)
 function inv(i,x,y,z,o){
  // Inverse inertia: easy about the length, hard across it.
  dirOf(i,dw,[D[3*i],D[3*i+1],D[3*i+2]])
  const d=(x*dw[0]+y*dw[1]+z*dw[2])*(ia[i]-ip[i])
  o[0]=x*ip[i]+dw[0]*d;o[1]=y*ip[i]+dw[1]*d;o[2]=z*ip[i]+dw[2]*d
 }
 const e1=new Float64Array(3),e2=new Float64Array(3),r1=new Float64Array(3),r2=new Float64Array(3)
 function resist(i,r,x,y,z){
  const cx=r[1]*z-r[2]*y,cy=r[2]*x-r[0]*z,cz=r[0]*y-r[1]*x
  inv(i,cx,cy,cz,e1);return im[i]+cx*e1[0]+cy*e1[1]+cz*e1[2]
 }
 function spin(A,i,x,y,z){
  const a=4*i,q=A[a],r=A[a+1],s=A[a+2],w=A[a+3]
  A[a]+=.5*(x*w+y*s-z*r);A[a+1]+=.5*(y*w+z*q-x*s);A[a+2]+=.5*(z*w+x*r-y*q);A[a+3]-=.5*(x*q+y*r+z*s)
  qnorm(A,a)
 }
 // Push the part at arm r by p (kg m). also: move the past with it, so that no speed comes of it.
 function push(i,r,x,y,z,also){
  X[3*i]+=x*im[i];X[3*i+1]+=y*im[i];X[3*i+2]+=z*im[i]
  inv(i,r[1]*z-r[2]*y,r[2]*x-r[0]*z,r[0]*y-r[1]*x,e2)
  const m=hypot(e2[0],e2[1],e2[2]);if(m>.4){e2[0]*=.4/m;e2[1]*=.4/m;e2[2]*=.4/m}
  spin(Q,i,e2[0],e2[1],e2[2])
  if(also){X0[3*i]+=x*im[i];X0[3*i+1]+=y*im[i];X0[3*i+2]+=z*im[i];spin(Q0,i,e2[0],e2[1],e2[2])}
 }
 // Turn two parts against each other by the vector (x,y,z).
 function twist(i,j,x,y,z,soft=1){
  const c=hypot(x,y,z);if(c<1e-7)return
  const nx=x/c,ny=y/c,nz=z/c
  inv(i,nx,ny,nz,e1);const wi=nx*e1[0]+ny*e1[1]+nz*e1[2];inv(j,nx,ny,nz,e2);const wj=nx*e2[0]+ny*e2[1]+nz*e2[2]
  const l=soft*min(c,.5)/(wi+wj)
  spin(Q,i,e1[0]*l,e1[1]*l,e1[2]*l);spin(Q,j,-e2[0]*l,-e2[1]*l,-e2[2]*l)
 }
 const u=new Float64Array(3),l=new Float64Array(3),A=new Float64Array(3),B=new Float64Array(3)
 function joint(k){
  const {a,b}=k
  turned(Q,4*a,k.ra[0],k.ra[1],k.ra[2],r1,0);turned(Q,4*b,k.rb[0],k.rb[1],k.rb[2],r2,0)
  const x=X[3*b]+r2[0]-X[3*a]-r1[0],y=X[3*b+1]+r2[1]-X[3*a+1]-r1[1],z=X[3*b+2]+r2[2]-X[3*a+2]-r1[2],c=hypot(x,y,z)
  if(c<1e-7)return
  const nx=x/c,ny=y/c,nz=z/c,p=c/(resist(a,r1,nx,ny,nz)+resist(b,r2,nx,ny,nz))
  push(a,r1,nx*p,ny*p,nz*p);push(b,r2,-nx*p,-ny*p,-nz*p)
 }
 function limit(k){
  const {a,b}=k
  if(k.hinge){
   dirOf(a,A,k.ka);dirOf(b,B,k.kb)
   // Bring the axes together, then stop the hinge at its ends.
   twist(a,b,A[1]*B[2]-A[2]*B[1],A[2]*B[0]-A[0]*B[2],A[0]*B[1]-A[1]*B[0])
   dirOf(a,A,k.ka);dirOf(a,u,k.u);dirOf(b,l,k.l)
   const w=angle(u,l,A),e=w<k.lo?w-k.lo:w>k.hi?w-k.hi:0
   if(e)twist(a,b,A[0]*e,A[1]*e,A[2]*e)
   return
  }
  dirOf(a,u,k.mid);dirOf(b,l,k.dir)
  const d=max(-1,min(1,u[0]*l[0]+u[1]*l[1]+u[2]*l[2])),w=acos(d)
  if(w>k.cone){
   let x=u[1]*l[2]-u[2]*l[1],y=u[2]*l[0]-u[0]*l[2],z=u[0]*l[1]-u[1]*l[0];const m=hypot(x,y,z)
   if(m>1e-5){const e=(w-k.cone)/m;twist(a,b,x*e,y*e,z*e)}
  }
  // Twist: what is left of the turn between the two after the swing from the bind pose.
  qrel(Q,4*a,Q,4*b,q4,0)
  const g=k.dir,part=q4[0]*g[0]+q4[1]*g[1]+q4[2]*g[2],sure=hypot(part,q4[3])
  // An arm held the opposite way has no twist to speak of.
  if(sure<.45)return
  let t=2*atan2(part,q4[3]);if(t>PI)t-=2*PI;if(t<-PI)t+=2*PI
  const over=t>k.twist?t-k.twist:t<-k.twist?t+k.twist:0
  if(over){dirOf(b,l,g);twist(a,b,l[0]*over,l[1]*over,l[2]*over,.3*(sure-.45)/.55)}
 }
 const point=(o,O)=>{turned(Q,4*o.b,o.l[0],o.l[1],o.l[2],O,0);return O}
 const before=new Float64Array(n*3)
 const goal=aimsOf(s),target=links.map(k=>new Float64Array(k.rel))
 let quiet=0,calm=0,ground=0,way='loose',grip=0,least=1e9,limp=false,asleep=false,time=0,strength=tone,hits=0,worst=0
 // Ground and walls near every bit of skin, once a frame.
 const free=(o,x,z,y)=>!blocked(x,z,y)
 function look(dt){
  for(const o of skin){
   point(o,r1);const b=3*o.b,x=X[b]+r1[0],y=X[b+1]+r1[1],z=X[b+2]+r1[2]
   const h=floor(x,z,y+.35)
   // A step far above this part is the side of something, not its floor.
   if(!(h>y+.42&&o.floor>-1e8))o.floor=h
   if(!blocked)continue
   const dx=V[b]*dt,dz=V[b+2]*dt
   if(o.free===undefined||free(o,x,z,y)){o.free=o.free===undefined?free(o,x,z,y):true;if(o.free){o.fx=x;o.fz=z}}
   o.wall=false
   if(!o.free)continue
   const m=hypot(dx,dz),qx=x+dx+(m?dx/m*.06:0),qz=z+dz+(m?dz/m*.06:0)
   if(free(o,qx,qz,y)&&free(o,x,z,y))continue
   // Where the wall begins between the last free place and here.
   let f=0,g=1;for(let i=0;i<6;i++){const t=(f+g)/2;if(blocked(o.fx+(qx-o.fx)*t,o.fz+(qz-o.fz)*t,y))g=t;else f=t}
   const wx=o.fx+(qx-o.fx)*f,wz=o.fz+(qz-o.fz)*f
   let nx=0,nz=0;for(let i=0;i<12;i++){const t=i*PI/6;if(!blocked(wx+.22*sin(t),wz+.22*cos(t),y)){nx+=sin(t);nz+=cos(t)}}
   let q=hypot(nx,nz);if(q<.3){nx=o.fx-qx;nz=o.fz-qz;q=hypot(nx,nz)||1}
   o.wall=true;o.nx=nx/q;o.nz=nz/q;o.d=wx*o.nx+wz*o.nz
  }
 }
 // One contact. What the skin moved into the surface in this step is taken back, and with it the way it
 // slid, as far as friction holds. What was inside before only comes out, slowly and without speed.
 const was=new Float64Array(3)
 function touch(o,nx,ny,nz,deep,h,sx,sy,sz,rough,hard){
  const i=o.b,b=3*i
  point(o,r1);turned(Q0,4*i,o.l[0],o.l[1],o.l[2],was,0)
  let x=X[b]+r1[0]-X0[b]-was[0]-sx*h,y=X[b+1]+r1[1]-X0[b+1]-was[1]-sy*h,z=X[b+2]+r1[2]-X0[b+2]-was[2]-sz*h
  const into=max(0,-(x*nx+y*ny+z*nz)),real=min(deep,into),w=resist(i,r1,nx,ny,nz),rest=min(deep-real,hard*h)
  if(real>0){
   push(i,r1,nx*real/w,ny*real/w,nz*real/w)
   x+=nx*into;y+=ny*into;z+=nz*into;const m=hypot(x,y,z)
   if(m>1e-7){x/=m;y/=m;z/=m;const v=resist(i,r1,x,y,z),f=min(m/v,rough*real/w);push(i,r1,-x*f,-y*f,-z*f)}
  }
  if(rest>0){point(o,r1);push(i,r1,nx*rest/w,ny*rest/w,nz*rest/w,true)}
  touches.push(o,nx,ny,nz,sx,sy,sz,rough)
 }
 const touches=[]
 function speeds(){
  for(let k=0;k<touches.length;k+=8){
   const o=touches[k],nx=touches[k+1],ny=touches[k+2],nz=touches[k+3],rough=touches[k+7],i=o.b,b=3*i
   point(o,r1)
   // The skin itself, not the middle of the ball, slides on the ground.
   r1[0]-=nx*o.r;r1[1]-=ny*o.r;r1[2]-=nz*o.r
   let x=V[b]+W[b+1]*r1[2]-W[b+2]*r1[1]-touches[k+4],y=V[b+1]+W[b+2]*r1[0]-W[b]*r1[2]-touches[k+5],z=V[b+2]+W[b]*r1[1]-W[b+1]*r1[0]-touches[k+6]
   const vn=x*nx+y*ny+z*nz
   if(vn>=0)continue
   if(vn<worst)worst=vn
   const j=-vn*(vn<-1.6?1.12:1)/resist(i,r1,nx,ny,nz)
   kick(i,r1,nx*j,ny*j,nz*j)
   x-=nx*vn;y-=ny*vn;z-=nz*vn
   const m=hypot(x,y,z);if(m<1e-5)continue
   x/=m;y/=m;z/=m
   const f=min(rough*j,m/resist(i,r1,x,y,z));kick(i,r1,-x*f,-y*f,-z*f)
  }
 }
 function kick(i,r,x,y,z){
  V[3*i]+=x*im[i];V[3*i+1]+=y*im[i];V[3*i+2]+=z*im[i]
  inv(i,r[1]*z-r[2]*y,r[2]*x-r[0]*z,r[0]*y-r[1]*x,e2);W[3*i]+=e2[0];W[3*i+1]+=e2[1];W[3*i+2]+=e2[2]
 }
 function vehicle(c,o,h,t){
  const cx=c.x+c.vx*t,cz=c.z+c.vz*t,S=sin(c.yaw),C=cos(c.yaw)
  point(o,r1);const b=3*o.b,x=X[b]+r1[0]-cx,y=X[b+1]+r1[1]-(c.y||0),z=X[b+2]+r1[2]-cz
  const ahead=x*S-z*C,side=x*C+z*S,r=o.r
  if(ahead>c.hl+r||ahead<-c.hl-r||abs(side)>c.hw+r)return
  const H=carHeight(c,max(-c.hl,min(c.hl,ahead))),m=slope(c,ahead),k=1/sqrt(1+m*m),top=(H-y)*k+r
  if(top<=0)return
  // Under the floor of the car there is room for somebody who lies.
  if(y+r<.3&&abs(ahead)<c.hl-.35)return
  const front=c.hl+r-ahead,back=c.hl+r+ahead,edge=c.hw+r-abs(side)
  hits++;c.touched=true
  if(top<=front&&top<=back&&top<=edge)touch(o,-m*k*S,k,m*k*C,top,h,c.vx,0,c.vz,.4,5)
  else if(front<=back&&front<=edge)touch(o,S,0,-C,front,h,c.vx,0,c.vz,.35,5)
  else if(back<=edge)touch(o,-S,0,C,back,h,c.vx,0,c.vz,.35,5)
  else{const q=side<0?-1:1;touch(o,q*C,0,q*S,edge,h,c.vx,0,c.vz,.35,5)}
 }
 function substep(h,t,list){
  X0.set(X);Q0.set(Q);touches.length=0
  for(let i=0;i<n;i++){
   V[3*i+1]-=G*h
   for(let k=0;k<3;k++)X[3*i+k]+=V[3*i+k]*h
   // No limb of a person turns faster than three times a second, the trunk half of that.
   const m=hypot(W[3*i],W[3*i+1],W[3*i+2]),most=i<4?11:19,q=min(1,most/(m||1)),f=h;if(q<1){W[3*i]*=q;W[3*i+1]*=q;W[3*i+2]*=q}
   spin(Q,i,W[3*i]*f,W[3*i+1]*f,W[3*i+2]*f)
  }
  for(let round=0;round<2;round++){for(const k of links)limit(k);for(const k of links)joint(k)}
  for(const [i,j] of APART){
   const a=skin[i],b=skin[j];point(a,r1);point(b,r2)
   const x=X[3*b.b]+r2[0]-X[3*a.b]-r1[0],y=X[3*b.b+1]+r2[1]-X[3*a.b+1]-r1[1],z=X[3*b.b+2]+r2[2]-X[3*a.b+2]-r1[2],d=hypot(x,y,z),e=(a.r+b.r)*.92-d
   if(e<=0||d<1e-5)continue
   // Moved apart, not thrown apart: no speed comes of it.
   const nx=x/d,ny=y/d,nz=z/d,p=min(e,1.5*h)/(resist(a.b,r1,nx,ny,nz)+resist(b.b,r2,nx,ny,nz))
   push(a.b,r1,-nx*p,-ny*p,-nz*p,true);push(b.b,r2,nx*p,ny*p,nz*p,true)
  }
  for(const o of skin){
   point(o,r1);const b=3*o.b,deep=o.floor+o.r-X[b+1]-r1[1]
   if(deep>0)touch(o,0,1,0,deep,h,0,0,0,.72,3)
   if(o.wall){const e=o.d-(X[b]+r1[0])*o.nx-(X[b+2]+r1[2])*o.nz;if(e>0)touch(o,o.nx,0,o.nz,e,h,0,0,0,.5,3)}
   if(list)for(const c of list)vehicle(c,o,h,t)
  }
  for(const k of links)if(k.hinge)limit(k)
  for(const k of links)joint(k)
  for(let i=0;i<n;i++){
   for(let k=0;k<3;k++)V[3*i+k]=(X[3*i+k]-X0[3*i+k])/h
   // Turn since the last step as a vector.
   const a=4*i,x=-Q0[a],y=-Q0[a+1],z=-Q0[a+2],w=Q0[a+3],p=Q[a],q=Q[a+1],r=Q[a+2],c=Q[a+3],g=2/h*(c*w-p*x-q*y-r*z<0?-1:1)
   W[3*i]=(c*x+p*w+q*z-r*y)*g;W[3*i+1]=(c*y-p*z+q*w+r*x)*g;W[3*i+2]=(c*z+p*y-q*x+r*w)*g
  }
  speeds()
  // Muscles: they hold against sudden turns, and as long as there is strength pull back to the pose.
  const damp=min(.5,(7+22*strength+90*calm)*h)
  for(let q=0;q<links.length;q++){
   const k=links[q],i=3*k.a,j=3*k.b
   let x=(W[j]-W[i])*damp,y=(W[j+1]-W[i+1])*damp,z=(W[j+2]-W[i+2])*damp
   if(strength>.02&&!limp){
    qmul(Q,4*k.a,target[q],0,q4,0);qrel(q4,0,Q,4*k.b,q4,0)
    const g=(q4[3]<0?-2:2)*strength*(q===2?46:34)*h;turned(Q,4*k.b,q4[0]*g,q4[1]*g,q4[2]*g,t3,0);x+=t3[0];y+=t3[1];z+=t3[2]
   }
   const c=hypot(x,y,z);if(c<1e-9)continue
   const nx=x/c,ny=y/c,nz=z/c;inv(k.a,nx,ny,nz,e1);inv(k.b,nx,ny,nz,e2)
   const p=c/(nx*(e1[0]+e2[0])+ny*(e1[1]+e2[1])+nz*(e1[2]+e2[2]))
   for(let m=0;m<3;m++){W[i+m]+=e1[m]*p;W[j+m]-=e2[m]*p}
  }
  // Air and cloth. Whoever lies and hardly moves any more comes to rest.
  const air=exp(-h*(touches.length&&time>.8?1.3+5*calm:.05)),roll=exp(-h*(touches.length?1.8+7*calm:.25))
  for(let i=0;i<n*3;i++){V[i]*=air;W[i]*=roll}
 }
 const energy=()=>{
  let e=0
  for(let i=0;i<n;i++){
   const b=3*i;e+=.5/im[i]*(V[b]**2+V[b+1]**2+V[b+2]**2)+G/im[i]*X[b+1]
   dirOf(i,dw,[D[b],D[b+1],D[b+2]]);const w=W[b]*dw[0]+W[b+1]*dw[1]+W[b+2]*dw[2],a=W[b]**2+W[b+1]**2+W[b+2]**2-w*w
   e+=.5*(a/ip[i]+w*w/ia[i])
  }
  return e
 }
 const rest=()=>{let e=0;for(let i=0;i<n;i++)e+=G/im[i]*X[3*i+1];return e}
 // Trunk or head on something.
 const touching=n=>{for(let k=0;k<touches.length;k+=8)if(touches[k].b<=n+1)return true;return false}
 function step(dt,list=cars){
  dt=min(.1,max(0,dt||0));if(!dt)return
  let near=null
  if(list?.length)for(const c of list)if(hypot(c.x-X[0],c.z-X[2])<c.hl+2.4+hypot(c.vx,c.vz)*dt&&(!asleep||hypot(c.vx,c.vz)>.4))(near??=[]).push(c)
  if(asleep&&!near)return
  const count=max(1,ceil(dt/STEP)),h=dt/count
  // Muscles may move limbs, but they give the body no energy it did not have.
  const e=energy();least=min(least,e);limp=e>least+mass*.07;if(near)least=e
  for(const k of links)if(k.most&&k.cone>k.most)k.cone=max(k.most,k.cone-dt*1.6)
  worst=0;hits=0;look(dt);before.set(X)
  // On the ground and slow: joints and cloth hold more than they let go.
  let v=0;for(let i=0;i<n;i++)v=max(v,hypot(V[3*i],V[3*i+1],V[3*i+2]))
  calm+=((touches.length&&time>.7?max(0,1-v/1.1):0)-calm)*min(1,dt*6)
  // Which way it goes, seen from the chest: the arms go there. After the impact the body gives way.
  if(touching(2))ground+=dt
  if(ground<.12&&time>.04){
   unturned(Q,8,V[6],min(-.5,V[7]),V[8],t3,0);const f=t3[2],l=t3[0]
   way=hypot(f,l)<.5?way:abs(l)>abs(f)*1.2?l>0?'left':'right':f>0?'front':'back'
  }else if(ground>=.12)way='loose'
  grip+=((way==='loose'?.55:1)-grip)*min(1,dt*7)
  for(let q=0;q<links.length;q++)mix(target[q],0,goal[way][q],0,min(1,dt*(way==='loose'?2.2:7.5)),target[q],0)
  for(let i=0;i<count;i++){time+=h;strength=max(tone*exp(-time*1.5)*exp(-ground*2.6)*.95,calm<.6&&tone>.3?.05:0);substep(h,i*h,near)}
  // What the joints and muscles gave too much is taken out of the speed again, evenly.
  if(!near){
   const now=energy(),over=now-least-mass*.09
   if(over>0){let k=0;for(let i=0;i<n*3;i++)k+=.5*V[i]*V[i]/im[i/3|0];const spinning=max(0,now-k-rest());const f=sqrt(max(0,1-over/max(1e-6,k+spinning)));for(let i=0;i<n*3;i++){V[i]*=f;W[i]*=f}}
  }
  // By the way really gone: a joint pressed against its stop trembles without getting anywhere.
  let fast=0
  for(let i=0;i<n;i++)fast=max(fast,hypot(X[3*i]-before[3*i],X[3*i+1]-before[3*i+1],X[3*i+2]-before[3*i+2])/dt)
  if(hits)asleep=false
  quiet=fast<.17+min(.4,max(0,time-2)*.11)?quiet+dt:0
  if(quiet>.4||time>8&&fast<.9){asleep=true;V.fill(0);W.fill(0)}
 }
 // The pose of the whole body, bones at their true length: only the pelvis carries a place.
 function read(out){
  for(let i=0;i<N;i++)qmul(Q,4*part[i],turn,4*i,out.Q,4*i)
  turned(Q,0,local[0],local[1],local[2],t3,0);out.P[0]=X[0]+t3[0];out.P[1]=X[1]+t3[1];out.P[2]=X[2]+t3[2]
  return out
 }
 // A blow: at a joint, in kg m/s. Or the same speed for everything (shove), more at the top.
 function blow(j,x,y,z){const i=part[j];point({b:i,l:[local[3*j],local[3*j+1],local[3*j+2]]},r1);kick(i,r1,x,y,z);least=1e9;asleep=false;quiet=0}
 function shove(x,y,z,high=.6){
  let lo=1e9,hi=-1e9;for(let i=0;i<n;i++){lo=min(lo,X[3*i+1]);hi=max(hi,X[3*i+1])}
  for(let i=0;i<n;i++){const k=1-high+high*(X[3*i+1]-lo)/(hi-lo||1);V[3*i]+=x*k;V[3*i+1]+=y*k;V[3*i+2]+=z*k}
  least=1e9;asleep=false;quiet=0
 }
 return {step,read,pose:read,stop(){asleep=true;V.fill(0);W.fill(0)},energy,blow,shove,parts:{X,V,W,Q},mass,
  // For the tests: gaps between joined parts, and every angle beside its limits.
  gaps(){return links.map(k=>{turned(Q,4*k.a,k.ra[0],k.ra[1],k.ra[2],r1,0);turned(Q,4*k.b,k.rb[0],k.rb[1],k.rb[2],r2,0);return hypot(X[3*k.b]+r2[0]-X[3*k.a]-r1[0],X[3*k.b+1]+r2[1]-X[3*k.a+1]-r1[1],X[3*k.b+2]+r2[2]-X[3*k.a+2]-r1[2])})},
  angles(){return links.map(k=>{
   if(k.hinge){dirOf(k.a,A,k.ka);dirOf(k.a,u,k.u);dirOf(k.b,l,k.l);return {joint:k.j,hinge:true,angle:angle(u,l,A),lo:k.lo,hi:k.hi}}
   dirOf(k.a,u,k.mid);dirOf(k.b,l,k.dir);return {joint:k.j,angle:acos(max(-1,min(1,u[0]*l[0]+u[1]*l[1]+u[2]*l[2]))),lo:0,hi:k.cone}})},
  lowest(){let y=1e9;for(const o of skin){point(o,r1);y=min(y,X[3*o.b+1]+r1[1]-o.r-o.floor)}return y},
  // Fastest blow against anything in the last frame, metres a second.
  get impact(){return -worst},get asleep(){return asleep},get way(){return way},get time(){return time},get touching(){return touches.length>0},
  get x(){return X[0]},get y(){return X[1]},get z(){return X[2]},get speed(){return hypot(V[0],V[1],V[2])}}
}
