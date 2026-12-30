// A falling person in the world of jolt-world.js, with the functions of ragdoll.js: start(options)
// gives {step,pose,push,blow,shove,stop,..}. The same fourteen parts, joints, limits and skin
// (ANATOMY of ragdoll.js), so a body is the same body in both. Elbows and knees are hinges with
// stops, everything else a cone with a limit of twist, and motors in every joint are the muscles:
// strong at first, then they let go. Handed over with setRagdoll(joltRagdoll({..})) while the switch
// for people is on. Gives null back when it cannot, then ragdoll.js does the work.
import {ANATOMY} from './ragdoll.js'
import {N,J,reach,turned,unturned,qmul,qrel,fromMatrix,newPose} from './body-rig.js'
import {row,STAND,solve} from './body-moves.js'
const {abs,min,max,hypot,acos,atan2,exp,PI}=Math
// Radius of the rod inside each part, the skin around it comes from the list of ragdoll.js.
const ROD=[.1,.1,.115,.08,.045,.038,.045,.038,.068,.05,.032,.068,.05,.032]
// Most torque of the muscles of each joint in Nm. Estimates for a grown person.
const POWER=[130,130,32,55,38,55,38,130,95,32,130,95,32]
// Besides neighbours: parts that lie in each other in any pose.
const TOGETHER=[[0,2],[1,3],[1,4],[1,6],[1,8],[1,11],[8,11],[3,4],[3,6]]
// Two pictures the muscles pull to: arms out against the ground, then a loose curl.
const HOLD={
 brace:{p:[0,.80,0],q:[.2,0,0],c:[.3,0,0],h:[-.1,0,0],L:[.32,1.02,.42],R:[-.34,1.04,.40],l:[.9,-.3,-.3],r:[-.9,-.3,-.3],A:[.13,.2,.02],B:[-.14,.18,.1],u:[.3,.1],v:[.3,-.1]},
 loose:{p:[0,.80,0],c:[.16,0,0],h:[.16,.1,.05],L:[.36,1.02,.26],R:[-.38,.98,.2],l:[.8,-.2,-.7],r:[-.8,-.2,-.7],A:[.15,.16,.16],B:[-.17,.22,.06],a:[.4,.2,1],b:[-.4,.2,1],u:[.4,.2],v:[.45,-.2]}}
const unit=v=>{const l=hypot(v[0],v[1],v[2])||1;return [v[0]/l,v[1]/l,v[2]/l]},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const square=(a,n)=>{const d=dot(a,n);return unit([a[0]-n[0]*d,a[1]-n[1]*d,a[2]-n[2]*d])}
const about=(v,k,t)=>{const c=Math.cos(t),s=Math.sin(t),x=cross(k,v),d=dot(k,v)*(1-c);return [0,1,2].map(i=>v[i]*c+x[i]*s+k[i]*d)}
const pictures=new WeakMap()
function aimsOf(s){
 let a=pictures.get(s);if(a)return a
 a={};for(const k in HOLD){const p=solve(s,row({...STAND,...HOLD[k]}),newPose());a[k]=ANATOMY.links.map(l=>{const o=[0,0,0,1];qrel(p.Q,4*ANATOMY.parts[l.a].own[0],p.Q,4*ANATOMY.parts[l.b].own[0],o,0);return o})}
 pictures.set(s,a);return a
}
export function joltRagdoll({jolt,ground}){
 const {parts:PARTS,links:LINKS,skin:SKIN}=ANATOMY,n=PARTS.length
 return function start({pose,skeleton:s,scale=1,vx=0,vy=0,vz=0,tone=1}){
  if(jolt.failed||!Number.isFinite(pose.P[0]+pose.P[1]+pose.P[2]+vx+vy+vz))return null
  ground.ensure(pose.P[0],pose.P[2],5)
  const at=reach(s,pose),joints=new Float64Array(at.length)
  for(let i=0;i<N;i++)for(let k=0;k<3;k++)joints[3*i+k]=pose.P[k]+(at[3*i+k]-pose.P[k])*scale
  const X=new Float64Array(n*3),Q=new Float64Array(n*4),V=new Float64Array(n*3),local=new Float64Array(N*3),turn=new Float64Array(N*4),part=new Int8Array(N),t=new Float64Array(3)
  let mass=0
  const list=PARTS.map((p,i)=>{
   const a=p.own[0],A=[joints[3*a],joints[3*a+1],joints[3*a+2]];let B
   if(i===3){turned(pose.Q,4*J.head,0,.13*scale,.02*scale,t,0);B=[0,1,2].map(k=>joints[3*J.head+k]+t[k])}else B=[0,1,2].map(k=>joints[3*p.to+k])
   for(let k=0;k<3;k++){X[3*i+k]=(A[k]+B[k])/2;V[3*i+k]=[vx,vy,vz][k]}
   for(let k=0;k<4;k++)Q[4*i+k]=pose.Q[4*a+k]
   const l=max(.12,hypot(B[0]-A[0],B[1]-A[1],B[2]-A[2])+(i===5||i===7?.09:0))
   unturned(Q,4*i,B[0]-A[0],B[1]-A[1],B[2]-A[2],t,0);const dir=unit([t[0],t[1],t[2]])
   for(const j of p.own){part[j]=i;unturned(Q,4*i,joints[3*j]-X[3*i],joints[3*j+1]-X[3*i+1],joints[3*j+2]-X[3*i+2],local,3*j);qrel(Q,4*i,pose.Q,4*j,turn,4*j)}
   mass+=p.mass
   const across=p.mass*(l*l/12+p.r*p.r/4+.0009),along=max(p.mass*(p.r*p.r/2+.0008),across*.18),r=ROD[i]*scale
   return {mass:p.mass,across,along,dir,radius:r,half:max(.01,l/2-r*.8),pose:[X[3*i],X[3*i+1],X[3*i+2],Q[4*i],Q[4*i+1],Q[4*i+2],Q[4*i+3]],velocity:[vx,vy,vz],spin:[0,0,0],more:[]}
  })
  // The skin: balls on the parts, in their own axes.
  for(const [b,j,x,y,z,r] of SKIN){turned(turn,4*j,x*scale,y*scale,z*scale,t,0);list[b].more.push({sphere:r*scale,at:[local[3*j]+t[0],local[3*j+1]+t[1],local[3*j+2]+t[2]]})}
  const away=(i,v)=>{turned(Q,4*i,v[0],v[1],v[2],t,0);return [t[0],t[1],t[2]]},home=(i,v)=>{unturned(Q,4*i,v[0],v[1],v[2],t,0);return [t[0],t[1],t[2]]}
  const links=LINKS.map((l,k)=>{
   const j=3*l.j,ra=home(l.a,[0,1,2].map(e=>joints[j+e]-X[3*l.a+e])),rb=home(l.b,[0,1,2].map(e=>joints[j+e]-X[3*l.b+e])),o={a:l.a,b:l.b,ra,rb,power:POWER[k],friction:1.2}
   if(l.hinge){
    const g=s.limbs[l.limb],ku=unit([...g.ku]),low=unit([...g.l]),w=away(l.a,ku),d=away(l.b,low)
    // The turn of the hand about the forearm stays as it was: it is no fault of the elbow.
    const kb=square(home(l.b,w),low),u=square([...g.u],ku),W=away(l.a,u),K=away(l.b,kb)
    const now=atan2(dot(cross(W,d),K),dot(W,d)),lo=min(l.hinge[0],now),hi=max(l.hinge[1],now),middle=(lo+hi)/2
    return {...o,hinge:true,axis1:ku,axis2:kb,normal1:about(u,ku,middle),normal2:low,half:(hi-lo)/2,middle,u,low}
   }
   const p=3*l.j,off=s.offset,mid=unit(l.mid),dir=l.b<=3?[0,1,0]:l.j===J.footL||l.j===J.footR?[0,0,1]:unit([off[p+3],off[p+4],off[p+5]])
   // No twist means: the shortest way from the direction as built to the middle of the cone.
   const plane2=square(abs(dir[1])<.8?[0,1,0]:[0,0,1],dir),c=cross(dir,mid),sine=hypot(...c),plane1=sine>1e-5?about(plane2,unit(c),atan2(sine,dot(dir,mid))):plane2
   const cone=max(l.cone,acos(max(-1,min(1,dot(away(l.a,mid),away(l.b,dir)))))+.01)
   const frame=(i,x,y)=>{const a=away(i,x),b=away(i,y),z=cross(a,b),q=[0,0,0,1];fromMatrix(a[0],b[0],z[0],a[1],b[1],z[1],a[2],b[2],z[2],q,0);return q}
   const rel=[0,0,0,1];qrel(frame(l.a,mid,plane1),0,frame(l.b,dir,plane2),0,rel,0)
   let now=2*atan2(rel[0],rel[3]);if(now>PI)now-=2*PI;if(now<-PI)now+=2*PI
   return {...o,axis1:mid,axis2:dir,normal1:plane1,normal2:plane2,cone:min(cone,3.1),most:l.cone,twist:min(3.1,max(l.twist,abs(now)+.03))}
  })
  const goal=aimsOf(s),id='p'+jolt.nextId(),apart=[...LINKS.map(l=>[l.a,l.b]),...TOGETHER]
  // Aims for the motors: a turn for a cone, the angle from the middle for a hinge.
  const aims=name=>links.map((l,k)=>{const q=[...goal[name][k]];if(l.hinge){turned(q,0,...l.low,t,0);q.push(atan2(dot(cross(l.u,[...t]),l.axis1),dot(l.u,t))-l.middle)}return q})
  let time=0,rest=0,impact=0,ground_=0,said=-1,alive=true,picture='',landed=false
  const me={asleep:false,time:0,touching:false,mass,way:'loose',
   heard(p){
    for(let i=0;i<n;i++){for(let k=0;k<3;k++)X[3*i+k]=p.parts[7*i+k];for(let k=0;k<4;k++)Q[4*i+k]=p.parts[7*i+3+k]}
    if(!Number.isFinite(X[0]+X[1]+X[2]+Q[0]))return me.lost()
    impact=max(impact,p.blow);if(p.blow>0)landed=true;me.touching=landed;V[0]=p.chest[0];V[1]=p.chest[1];V[2]=p.chest[2];rest=p.speed;said=0;if(alive)me.asleep=p.asleep
   },
   // The worker refused: he lies where he is and gets up from there.
   lost(){alive=false;me.asleep=true;jolt.dolls.delete(id)},
   step(dt,cars){
    if(!alive||jolt.failed){me.asleep=true;return}
    dt=min(.1,max(0,dt||0));time+=dt;me.time=time;if(landed)ground_+=dt;impact_=impact;impact=0
    if(cars?.length)jolt.near?.(cars)
    // Until the first answer he goes on as he was going.
    if(said<0)for(let i=0;i<n;i++){X[3*i]+=vx*dt;X[3*i+1]+=vy*dt;X[3*i+2]+=vz*dt}
    if(!me.asleep){ground.ensure(X[0],X[2],3);muscles(dt)}
    if(time>16)me.asleep=true
   },
   read(out){for(let i=0;i<N;i++)qmul(Q,4*part[i],turn,4*i,out.Q,4*i);turned(Q,0,local[0],local[1],local[2],t,0);out.P[0]=X[0]+t[0];out.P[1]=X[1]+t[1];out.P[2]=X[2]+t[2];return out},
   // At a joint, in kg m/s. shove: the same speed for everything, more at the top.
   blow(j,x,y,z){if(!alive)return;const i=part[j];turned(Q,4*i,local[3*j],local[3*j+1],local[3*j+2],t,0);jolt.tell('kick',id,i,[x,y,z],[X[3*i]+t[0],X[3*i+1]+t[1],X[3*i+2]+t[2]]);me.asleep=false},
   shove(x,y,z,high=.6){
    if(!alive)return
    let lo=1e9,hi=-1e9;for(let i=0;i<n;i++){lo=min(lo,X[3*i+1]);hi=max(hi,X[3*i+1])}
    const v=[];for(let i=0;i<n;i++){const k=1-high+high*(X[3*i+1]-lo)/(hi-lo||1);v.push(x*k,y*k,z*k)}
    jolt.tell('speedUp',id,v);me.asleep=false
   },
   stop(){if(!alive)return;alive=false;me.asleep=true;jolt.dolls.delete(id);jolt.tell('undoll',id)},
   get impact(){return impact_},get x(){return X[0]},get y(){return X[1]},get z(){return X[2]},get speed(){return rest},parts:{X,Q,V}}
  let impact_=0,next=0
  me.pose=me.read;me.push=(x,y,z,high)=>me.shove(x,y,z,high)
  function muscles(dt){
   next-=dt;const name=landed?'loose':'brace';if(next>0&&name===picture)return
   next=.12;picture=name;jolt.tell('muscle',id,{aims:aims(name),strength:max(0,min(1,tone*exp(-time*1.5)*exp(-ground_*2.6)*.95))})
  }
  jolt.dolls.set(id,me)
  jolt.tell('doll',id,{parts:list,links:links.map(({u,low,middle,...l})=>l),apart});muscles(0)
  return me
 }
}
