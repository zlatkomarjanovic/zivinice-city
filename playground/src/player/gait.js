import * as T from 'three'
import {profile} from './sprint-cycle.js'

// How the player moves. Recordings of Microsoft Rocketbox (people/player.py), five
// ways of walking and running, standing, sitting down, sitting, standing up.
// The step follows the way that was really covered, a shoe on the ground keeps its
// place in the world, and whoever stands puts one foot after the other.
// The bind pose has no rotations, so x, y and z of a bone are those of the standing man.
const {sin,cos,atan2,hypot,abs,min,max,exp,PI,sqrt,floor}=Math
const {clamp,lerp,smoothstep}=T.MathUtils
const ease=(rate,dt)=>1-exp(-rate*dt),frac=v=>v-floor(v)
const wrap=a=>atan2(sin(a),cos(a))
const V=T.Vector3,Q=T.Quaternion,UP=new V(0,1,0),RIGHT=new V(1,0,0)
const GAITS=['Slow','Walk','Brisk','Jog','Run'],SEATED={Sit:1,SitB:1,Table:1,TableB:1,Drink:1}
export const RUNNING=2.6

// ---- the recordings ---------------------------------------------------------
function recordings(model,clips){
 const bones=[],index=new Map(),info=model.userData.clips,set={}
 for(const c of clips){
  const own={name:c.name,duration:c.duration,...info[c.name],count:0,turn:[],hips:null}
  for(const t of c.tracks){
   const [name,what]=t.name.split('.')
   if(!index.has(name)){index.set(name,bones.length);bones.push(model.getObjectByName(name))}
   if(what==='quaternion')own.turn[index.get(name)]=t.values
   else if(what==='position')own.hips=t.values
   own.count=t.times.length-1
  }
  set[c.name]=own
 }
 const n=bones.length,sum=new Float64Array(n*4),hip=new V(),q=new Float64Array(4)
 let total=0
 return {set,bones,
  begin(){sum.fill(0);hip.set(0,0,0);total=0},
  // share: place in the recording from 0 to 1.
  add(name,share,weight){
   if(weight<.0005)return
   const c=set[name],at=clamp(share,0,1)*c.count,a=min(c.count-1,floor(at)),f=at-a
   for(let b=0;b<n;b++){
    const v=c.turn[b],i=a*4,j=i+4,o=b*4
    const s=v[i]*v[j]+v[i+1]*v[j+1]+v[i+2]*v[j+2]+v[i+3]*v[j+3]<0?-f:f
    for(let k=0;k<4;k++)q[k]=v[i+k]*(1-f)+v[j+k]*s
    const w=sum[o]*q[0]+sum[o+1]*q[1]+sum[o+2]*q[2]+sum[o+3]*q[3]<0?-weight:weight
    for(let k=0;k<4;k++)sum[o+k]+=q[k]*w
   }
   const p=c.hips,i=a*3
   hip.x+=(p[i]*(1-f)+p[i+3]*f)*weight;hip.y+=(p[i+1]*(1-f)+p[i+4]*f)*weight;hip.z+=(p[i+2]*(1-f)+p[i+5]*f)*weight
   total+=weight
  },
  end(){
   for(let b=0;b<n;b++)bones[b].quaternion.set(sum[b*4],sum[b*4+1],sum[b*4+2],sum[b*4+3]).normalize()
   bones[0].position.copy(hip).multiplyScalar(1/total)
  }}
}

// ---- one leg ----------------------------------------------------------------
// Sprint, measured from forefoot strike. Each row spans 1/16 of a full
// stride. Forward and vertical ankle travel (metres) and toe pitch (rad).
// The contact segment is solved against the ground, not played in place.
const TRACK=[
 [.158,.116,.08],[-.045,.109,.035],[-.236,.137,.27],[-.374,.208,.92],
 [-.49,.317,1.15],[-.526,.415,1.23],[-.477,.484,1.18],[-.39,.507,1.08],
 [-.273,.492,.958],[-.153,.455,.824],[-.035,.407,.714],[.087,.353,.618],
 [.202,.299,.495],[.302,.233,.294],[.344,.177,.092],[.304,.13,.026]
]
function sampleTrack(n,f,k){
 const a=TRACK[(n+15)&15][k],b=TRACK[n][k],c=TRACK[(n+1)&15][k],d=TRACK[(n+2)&15][k]
 return b+.5*f*((c-a)+f*((2*a-5*b+4*c-d)+f*(3*(b-c)+d-a)))
}
function leg(model,side,sole){
 const bone=n=>model.getObjectByName(side+n)
 const hip=bone('UpLeg'),knee=bone('Leg'),foot=bone('Foot'),toe=bone('ToeBase')
 const A=knee.position.length(),B=foot.position.length(),reach=A+B-.0015
 const [heel,ball,tip]=sole.map(p=>new V(...p)),toeAt=toe.position.clone(),tipOwn=tip.clone().sub(toeAt)
 const hipPos=new V(),kneePos=new V(),ankle=new V(),goal=new V(),marker=new V()
 const pose=new Q(),bent=new Q(),turn=new Q(),inv=new Q(),localTurn=new Q(),work=new V(),axis=new V(),pole=new V(),ahead=new V(),normal=new V(),up=new V()
 const pts=[new V(),new V(),new V()]
 const lock=new V(),offset=new V(),from=new V(),was=new V()
 let lockYaw=0,offYaw=0,held=false,lift=0,stepping=-1,span=.3,rise=0,fromYaw=0,fromLift=0,down=true,peak=0,slope=0,bank=0,fresh=true,flat=1,error=0,twist=0,support=1,yaw=0
 function reset(){fresh=true;stepping=-1;held=false;lift=0;offset.set(0,0,0);offYaw=slope=bank=error=twist=0;down=true;peak=lastFlex=0}
 // Where the recording wants the shoe.
 const trackPose=new Q(),trackAxis=new V()
 function read(cycle,drive,heading,x,y,z,start,race){
  hip.updateWorldMatrix(false,true)
  hipPos.setFromMatrixPosition(hip.matrixWorld);kneePos.setFromMatrixPosition(knee.matrixWorld);ankle.setFromMatrixPosition(foot.matrixWorld)
  pose.setFromRotationMatrix(foot.matrixWorld)
  if(drive>0){
   const t=16*cycle,n=floor(t),f=t-n
   // Push the foot behind the pelvis, then fold beneath the thigh.
   const push=start*smoothstep(cycle,.11,.245)*(1-smoothstep(cycle,.255,.42))
    +(1-start)*.29*smoothstep(cycle,.105,.214)*(1-smoothstep(cycle,.214,.475))
   const tuck=start*smoothstep(cycle,.54,.765)*(1-smoothstep(cycle,.77,.985))
   const along=lerp(sampleTrack(n,f,0)-.21*push,profile(t,0),race)-.102*tuck-.062*start
   const height=lerp(sampleTrack(n,f,1)-.104*push,profile(t,1),race)-.04*tuck-.035*start*smoothstep(cycle,.24,.39)*(1-smoothstep(cycle,.39,.62))
   const pitch=lerp(sampleTrack(n,f,2)+.22*push,profile(t,2),race)+.146*tuck
   const sx=sin(heading),cz=cos(heading),lane=(side==='Left'?-1:1)*lerp(.081,profile(t,5),race)
   // Recover heel under hamstring, drive knee through and sweep back
   // before impact. Stay in the runner's own frame throughout a bend.
   trackAxis.set(x+sx*along+cz*lane,y+height,z-cz*along+sx*lane)
   ankle.lerp(trackAxis,drive)
   trackPose.setFromAxisAngle(UP,PI-heading+(side==='Left'?-.195:.195))
   pose.slerp(trackPose.multiply(turn.setFromAxisAngle(RIGHT,pitch)),drive)
  }
  marker.copy(ball).applyQuaternion(pose).add(ankle)
  ahead.set(0,0,1).applyQuaternion(pose);yaw=atan2(ahead.x,ahead.z)
  error=held?hypot(lock.x-marker.x,lock.z-marker.z):0
  twist=held?abs(wrap(lockYaw-yaw)):0
 }
 function hold(){lock.copy(goal);lockYaw=wrap(yaw+offYaw);held=true;stepping=-1}
 function beginStep(time,height){
  from.copy(goal);fromYaw=wrap(yaw+offYaw);fromLift=lift;stepping=0;span=time;rise=height;held=false
 }
 function groundAt(c,dx,dz){
  const h=c.ground(goal.x+dx,goal.z+dz)
  return abs(h-c.floor)>.3?c.floor:h
 }
 // c: {dt,contact 0..1 or -1 standing,floor,ground,jump,leap,coastX,coastZ,limit}
 function place(c){
  const {dt}=c;was.copy(goal)
  if(fresh){goal.copy(marker);offset.set(0,0,0);offYaw=0;lift=0;if(c.contact!==0)hold()}
  let want=0,sureness=1
  if(c.leap>.5){
   // In the air the recording leads, on top of the height of the jump.
   if(held||stepping>=0){offset.set(goal.x-marker.x,0,goal.z-marker.z);held=false;stepping=-1}
   offset.multiplyScalar(exp(-9*dt));offYaw*=exp(-9*dt)
   goal.set(marker.x+offset.x,0,marker.z+offset.z);want=c.jump+.012;sureness=.3
  }else if(c.contact<0){
   // Standing: the shoe stays, or it goes over to its new place in an arc.
   if(!held&&stepping<0){if(lift>.012||hypot(goal.x-marker.x,goal.z-marker.z)>.05)beginStep(clamp(.2+.16*hypot(goal.x-marker.x,goal.z-marker.z),.2,.32),.012);else hold()}
   if(stepping>=0){
    stepping=min(1,stepping+dt/span)
    const f=smoothstep(stepping,0,1),d=hypot(marker.x+c.coastX-from.x,marker.z+c.coastZ-from.z)
    goal.x=lerp(from.x,marker.x+c.coastX,f);goal.z=lerp(from.z,marker.z+c.coastZ,f)
    offYaw=wrap(fromYaw-yaw)*(1-f)
    want=fromLift*(1-f)+sin(PI*stepping)*(rise+min(.05,d*.12))
    sureness=.6
    if(stepping>=1)hold()
   }
   if(held){goal.x=lock.x;goal.z=lock.z;offYaw=wrap(lockYaw-yaw);want=0}
  }else if(c.contact>0){
   if(!held){
    // Landing between frames: keep the ball of a shoe already touching
    // the pavement in place instead of dragging it backwards into pose.
    if(fresh||lift>.016||hypot(goal.x-marker.x,goal.z-marker.z)>c.limit)
     goal.set(marker.x+offset.x,0,marker.z+offset.z)
    hold()
   }
   // Never farther from the recording than a leg can bear.
   const ex=lock.x-marker.x,ez=lock.z-marker.z,d=hypot(ex,ez)
   if(d>c.limit){lock.x=marker.x+ex*c.limit/d;lock.z=marker.z+ez*c.limit/d}
   offYaw=clamp(wrap(lockYaw-yaw),-.75,.75);lockYaw=wrap(yaw+offYaw)
   goal.x=lock.x;goal.z=lock.z
  }else{
   if(held||stepping>=0){offset.set(goal.x-marker.x,0,goal.z-marker.z);held=false;stepping=-1}
   const k=exp(-c.settle*dt);offset.multiplyScalar(k);offYaw*=k
   goal.set(marker.x+offset.x,0,marker.z+offset.z)
   sureness=.25
  }
  // No shoe is ever faster than a leg can swing it.
  const most=(5+3.2*c.speed)*dt,gone=hypot(goal.x-was.x,goal.z-was.z)
  if(!fresh&&gone>most&&gone<2){
   goal.x=was.x+(goal.x-was.x)*most/gone;goal.z=was.z+(goal.z-was.z)*most/gone
   if(held)lock.copy(goal);else if(stepping<0)offset.set(goal.x-marker.x,0,goal.z-marker.z)
  }
  support+=(sureness-support)*(fresh?1:ease(26,dt))
  // The angle of the shoe: turned with its lock, flat while it carries.
  pose.premultiply(turn.setFromAxisAngle(UP,offYaw))
  ahead.set(0,0,1).applyQuaternion(pose)
  const tilt=abs(ahead.y),level=c.contact<0&&held?1:c.contact>0?1-smoothstep(tilt,.1,.34):0
  flat+=(level-flat)*(fresh?1:ease(24,dt))
  ahead.y=0;ahead.normalize()
  const fx=ahead.x,fz=ahead.z
  up.copy(UP).applyQuaternion(pose)
  pose.premultiply(turn.setFromUnitVectors(up,work.copy(up).lerp(UP,flat).normalize()))
  // The ground under the shoe, never the next storey.
  let front=c.floor,back=c.floor,left=c.floor,right=c.floor
  if(c.ground&&c.jump<.09){
   front=groundAt(c,.08*fx,.08*fz);back=groundAt(c,-.2*fx,-.2*fz)
   left=groundAt(c,.05*(fz-fx),-.05*(fz+fx));right=groundAt(c,-.05*(fx+fz),.05*(fx-fz))
  }
  // A kerb or a stair: the whole shoe on the higher side.
  if(abs(front-back)>.108||abs(left-right)>.04||abs(front+back-left-right)>.05)front=back=left=right=max(front,back,left,right)
  const s=clamp((front-back)/.28,-.39,.39),b=clamp((left-right)/.1,-.28,.28),adapt=fresh?1:ease(26,dt)
  slope+=(s-slope)*adapt;bank+=(b-bank)*adapt
  normal.set(-fx*slope-fz*bank,1,-fz*slope+fx*bank).normalize()
  pose.premultiply(turn.setFromUnitVectors(UP,work.copy(UP).lerp(normal,support).normalize()))
  // The toes bend as recorded, and not at all under a flat shoe.
  bent.copy(toe.quaternion).slerp(turn.identity(),flat)
  if(c.sprint>0)bent.slerp(turn.setFromAxisAngle(RIGHT,-.56*smoothstep(c.cycle,.1,.2)*(1-smoothstep(c.cycle,.2,.34))),c.sprint)
  pts[0].copy(heel).applyQuaternion(pose);pts[1].copy(ball).applyQuaternion(pose)
  pts[2].copy(tipOwn).applyQuaternion(bent).add(toeAt).applyQuaternion(pose)
  // From the marker at the ball back to the ankle.
  goal.x-=pts[1].x;goal.z-=pts[1].z
  const mid=max((front+back)/2+.06*s,(left+right)/2+.05*s)
  let need=-9
  for(const p of pts){
   const a=p.x*fx+p.z*fz-(pts[1].x*fx+pts[1].z*fz),l=(p.x-pts[1].x)*fz-(p.z-pts[1].z)*fx
   need=max(need,mid+s*a+b*l-p.y)
  }
  need+=.0015+.05*abs(b)
  if(c.contact===0&&c.leap<=.5)want=max(.008,ankle.y-c.base-(need-c.floor))
  // A shoe that is meant to carry comes down quickly, but not in one picture.
  lift=fresh?want:want>lift?lerp(lift,want,ease(60,dt)):max(want,lerp(lift,want,ease(c.contact>0?70:60,dt)))
  goal.y=need+lift
  peak=max(peak,lift)
  let landed=false
  if(down&&lift>.024){down=false;peak=lift}
  else if(!down&&lift<.007){down=true;landed=true}
  fresh=false
  const flatway=(goal.x-hipPos.x)**2+(goal.z-hipPos.z)**2
  c.landed=landed
  return support>.5||c.contact!==0?clamp(goal.y+sqrt(max(.001,reach*reach-flatway))-hipPos.y,-.2,0):0
 }
 function aim(node,a,b){
  turn.setFromUnitVectors(a.normalize(),b.normalize())
  inv.setFromRotationMatrix(node.parent.matrixWorld)
  node.quaternion.premultiply(localTurn.copy(inv).invert().multiply(turn).multiply(inv)).normalize()
  node.updateWorldMatrix(false,false)
 }
 const to=new V(),src=new V()
 let lastFlex=0
 function solve(drop,soft,sprint,heading,dt,driving){
  hipPos.y+=drop;kneePos.y+=drop
  axis.subVectors(goal,hipPos)
  const raw=axis.length()
  let d=soft>0&&raw>reach-soft?reach-soft*exp((reach-raw)/soft-1):clamp(raw,.16,reach)
  // Control how quickly the heel folds after release. Preserve the
  // solved ground clearance and let the foot trail on the swing arc.
  if(driving){
   const sx=sin(heading),cz=cos(heading),back=axis.z*cz-axis.x*sx
   const flex=Math.acos(clamp((A*A+B*B-d*d)/(2*A*B),-1,1))
   if(!held&&lastFlex>0&&back>0&&abs(flex-lastFlex)>19*dt){
    const limited=clamp(flex,lastFlex-19*dt,lastFlex+19*dt)
    const len2=A*A+B*B-2*A*B*cos(limited)
    const tail=sqrt(max(0,back*back+len2-raw*raw))-back
    axis.z+=tail*cz;axis.x-=tail*sx
    d=sqrt(len2)
    lastFlex=limited
   }else lastFlex=flex
  }else lastFlex=0
  axis.normalize()
  goal.copy(hipPos).addScaledVector(axis,d)
  const along=(A*A-B*B+d*d)/(2*d),across=sqrt(max(0,A*A-along*along))
  // The knee bends the way it does in the recording, never backwards.
  pole.subVectors(kneePos,hipPos);pole.addScaledVector(axis,-pole.dot(axis))
  ahead.set(0,0,1).applyQuaternion(pose);ahead.addScaledVector(axis,-ahead.dot(axis)).normalize()
  if(pole.dot(ahead)<0)pole.addScaledVector(ahead,-1.02*pole.dot(ahead))
  pole.addScaledVector(ahead,.02).normalize()
  if(sprint>0){
   trackAxis.set(sin(heading),0,-cos(heading))
   trackAxis.addScaledVector(axis,-trackAxis.dot(axis)).normalize()
   pole.lerp(trackAxis,sprint).normalize()
  }
  to.copy(axis).multiplyScalar(along).addScaledVector(pole,across)
  hip.updateWorldMatrix(false,false)
  aim(hip,src.subVectors(kneePos,hipPos),to)
  knee.updateWorldMatrix(false,false);foot.updateWorldMatrix(false,false)
  kneePos.setFromMatrixPosition(knee.matrixWorld);src.setFromMatrixPosition(foot.matrixWorld).sub(kneePos)
  aim(knee,src,to.subVectors(goal,kneePos))
  inv.setFromRotationMatrix(knee.matrixWorld).invert()
  foot.quaternion.copy(inv).multiply(pose).normalize();toe.quaternion.copy(bent);foot.updateWorldMatrix(false,false)
  // The marker again, for the next picture.
  goal.copy(ball).applyQuaternion(pose).add(src.setFromMatrixPosition(foot.matrixWorld))
 }
 return {reset,read,place,solve,beginStep,get error(){return error},get twist(){return twist},get held(){return held},get lift(){return lift},get stepping(){return stepping>=0},
  get correction(){return held?error+twist*.2:0},
  get transfer(){return stepping>=0?sin(PI*stepping):0}}
}

// ---- the man ------------------------------------------------------------------
// glTF looks along +z, the game counts yaw from -z. seat: {x,y,z,yaw,height,table,drink}.
import {forgePlayer} from './forge-motion.js'
export function locomotion(model,clips){
 const forge=forgePlayer(model)
 const {sole,seatBack,seatHeight}=model.userData,play=recordings(model,clips),{set}=play
 const bone=n=>model.getObjectByName(n)
 const hips=bone('Hips'),spine=bone('Spine1'),chest=bone('Spine2'),neck=bone('Neck'),head=bone('Head')
 const eyes=[bone('LEye'),bone('REye')],lids=[bone('LEyeBlinkTop'),bone('REyeBlinkTop')],arms=[bone('LeftArm'),bone('RightArm')]
 const legs=['Left','Right'].map((s,i)=>leg(model,s,sole[i]))
 const state={speed:0,heading:0,footfall:0,foot:0,running:false,seated:0,busy:false,stage:'free',cx:0,cz:0,y:0}
 const speeds=GAITS.map(n=>set[n].stride/set[n].duration)
 // Align every sample to the same left strike. Changing speed should
 // never move either planted foot backwards through its contact event.
 const strike=set.Run.contact[0][0]
 let landingFoot=-1
 const offsets=GAITS.map(n=>set[n].contact[0][0]-strike)
 const weights=[0,0,0,0,0],asked={},contact={}
 // Integrate the same stride curve as speed changes in both camera modes.
 // Sampling only the final velocity shifted the sprint phase at low FPS.
 function strideAt(v,blend){
  let k=0
  while(k<speeds.length-2&&v>speeds[k+1])k++
  const f=clamp((v-speeds[k])/(speeds[k+1]-speeds[k]),0,1)
  if(blend){weights.fill(0);weights[k]=1-f;weights[k+1]=f}
  return lerp(set[GAITS[k]].stride,set[GAITS[k+1]].stride,f)*max(.45,smoothstep(v,0,1.05))
 }
 function advance(dt,d,from,to,rate,finalStride){
  if(!d||dt<=0)return
  if(abs(from-speed)<.003){phase=frac(phase+d/finalStride);return}
  // Sample the exponential between frames. No extra skeleton or ground work.
  const n=min(16,Math.ceil(dt*240)),decay=exp(-rate*dt/(2*n))
  let offset=(from-to)*decay,cycles=0
  // A braking runner shortens the next step. Use the incoming cadence
  // through flight so the forward foot arrives before speed settles.
  const braking=to>0?smoothstep(from-to,.15,1.1):0
  for(let j=0;j<n;j++){
   const v=to+offset
   const carry=braking*smoothstep(v,1.5,3.6)*min(.95,offset/to)
   cycles+=(1+carry)/strideAt(v,false)
   offset*=decay*decay
  }
  phase=frac(phase+d*cycles/n)
 }
 let walking=false,jumpPose=.42,jumpLead=0,launch=0,armDrive=0,rollIn=0,torsoTurn=0
 let vx=0,vz=0,brake=0,shift=0,impact=0,effort=0,breathPhase=0,leanRate=0
 let away=false,oldX,oldZ,bx=0,bz=0,phase=0,step=0,leap=0,airTime=0,landing=.5,heading=0,speed=0,bank=0,elevation=0,lastY=0,drop=0,clock=0
 let look=0,nod=0,lean=0,anticipate=0,gazeX=0,gazeGoal=0,gazeNext=1,blink=-1,blinkNext=2
 // What the body does when it does not walk: one recording fading into the next.
 let rest='Idle',restTime=0,before='Idle',beforeTime=0,fade=1,fadeSpan=.7,change=7,turnOf=0
 let stage='free',stageTime=0,seat=null
 function go(name,span=.7){
  if(rest===name)return
  before=rest;beforeTime=restTime;rest=name;restTime=0;fade=0;fadeSpan=span
 }
 const share=(name,t)=>set[name].once||name==='Look'?min(1,t/set[name].duration):frac(t/set[name].duration)
 // Places of the seat: the man stands in front of it and sits down backwards.
 const front=s=>[s.x+sin(s.yaw)*seatBack,s.z-cos(s.yaw)*seatBack]
 function reset(x,z,yaw,y){
  bx=x;bz=z;elevation=lastY=y;heading=yaw;speed=step=leap=airTime=bank=phase=drop=0;landing=.5
  walking=false;jumpPose=.42;jumpLead=0;launch=armDrive=rollIn=torsoTurn=0
  vx=vz=brake=shift=impact=effort=leanRate=0
  look=nod=lean=anticipate=0;stage='free';rest=before='Idle';fade=1;change=7
  for(const l of legs)l.reset()
 }
 function update(dt,x,z,yaw,jump=0,y=0,ground,pitch=0,wish=null,facing=null,dip=0,landed=0,drive=0){
  const jumpWay=hypot(x-oldX,z-oldZ),first=away||oldX===undefined||jumpWay>max(1,dt*11)&&!(seat||wish)
  oldX=x;oldZ=z;away=false
  if(first){
   reset(x,z,yaw,y)
   if(wish){seat={...wish};stage='seated';rest=before=wish.table?'Table':'Sit';[bx,bz]=front(wish);heading=wish.yaw;elevation=lastY=wish.y??y}
  }
  clock+=dt;stageTime+=dt
  const fromX=bx,fromZ=bz
  // ---- sitting down and getting up
  let aimAt=null
  if(wish)asked.drink=wish.drink
  if(stage==='free'&&wish){seat={...wish};stage='to';stageTime=0}
  if(stage==='to'&&!wish){stage='back';stageTime=0}
  if(stage==='back'&&wish){seat={...wish};stage='to';stageTime=0}
  if(stage==='to'||stage==='back'){
   const [gx,gz]=stage==='to'?front(seat):[x,z],d=hypot(gx-bx,gz-bz)
   if(d>4||stageTime>6){bx=gx;bz=gz;for(const l of legs)l.reset()}
   else if(d>.001){
    const v=min(stage==='to'?1.25:2.4,.25+d*3.2),m=min(d,v*dt);bx+=(gx-bx)/d*m;bz+=(gz-bz)/d*m
   }
   const near=hypot(gx-bx,gz-bz)
   if(stage==='to'){
    if(near<.45)aimAt=seat.yaw
    if(near<.02&&abs(wrap(seat.yaw-heading))<.06&&speed<.25){stage='down';stageTime=0;go('SitDown',.25)}
   }else if(near<.03){stage='free';seat=null}
  }else if(stage==='down'){
   if(stageTime>=set.SitDown.duration){stage='seated';stageTime=0;change=8;go(seat.table?'Table':'Sit',.5)}
  }else if(stage==='seated'){
   if(!wish){stage='up';stageTime=0;go('StandUp',.35)}
   else if(asked.drink){if(rest!=='Drink')go('Drink',.8)}
   else if(rest==='Drink')go(seat.table?'Table':'Sit',.9)
   else if((change-=dt)<0){change=9+5*frac(clock*.731);go(seat.table?(rest==='Table'?'TableB':'Table'):rest==='Sit'?'SitB':'Sit',1.4)}
  }else if(stage==='up'){
   if(stageTime>=set.StandUp.duration){stage='back';stageTime=0;change=6;go('Idle',.4)}
  }else{bx=x;bz=z}
  const sitting=stage==='down'||stage==='seated'||stage==='up'
  if(sitting){[bx,bz]=front(seat);jump=0}
  if(stage!=='free'&&seat){
   // Terraces may lie a little higher than the pavement in front of them.
   if(sitting)y=seat.y??y
  }
  restTime+=dt;beforeTime+=dt;fade=min(1,fade+dt/fadeSpan)
  const dx=bx-fromX,dz=bz-fromZ,d=first||hypot(dx,dz)>1?0:hypot(dx,dz)
  // ---- speed and direction
  const velocity=first||dt<1e-5?0:d/dt
  const wasSpeed=speed,rate=velocity>speed?11:14
  speed=lerp(speed,velocity,ease(rate,dt));if(speed<.004)speed=0
  const airborne=jump>.002
  const engaged=Number.isFinite(facing)&&stage==='free'&&velocity<.14&&!airborne
  if(engaged)aimAt=facing
  if(airborne&&!airTime){
   // Keep the lead leg from the stride that launched the jump. The jog
   // has two matching airborne poses half a cycle apart.
   jumpLead=walking&&abs(frac(phase-.42+.5)-.5)>.25?.5:0
  }
  if(!airborne&&airTime>0){landing=0;impact=landed>0?smoothstep(landed,1,7):smoothstep(airTime,.04,.65)}
  landing=min(.5,landing+dt);airTime=airborne?airTime+dt:0
  const course=aimAt??(velocity>.12&&!sitting?atan2(dx,-dz):sitting?seat.yaw:heading),turn=wrap(course-heading)
  // Commit to a pivot when the path reverses. For ordinary bends keep the
  // softer follow. Travel at the angular limit only until easing can take over.
  const reverse=aimAt===null&&!sitting&&!airborne?smoothstep(abs(turn),.62,1.84):0
  const limit=aimAt!==null?3.4:lerp(lerp(8.5,6.2,smoothstep(speed,1.5,5)),11.5,reverse)
  const response=13+4*reverse,linear=min(dt,max(0,abs(turn)/limit-1/response))
  const fast=Math.sign(turn)*limit*linear
  const delta=fast+(turn-fast)*ease(response,dt-linear)
  heading=wrap(heading+delta)
  // Resolve the change in travel against the body, including turns made
  // at constant speed. Reversing first loads the legs, then drives forward.
  const tx=velocity?dx/dt:0,tz=velocity?dz/dt:0,forward=sin(heading),right=cos(heading)
  const blend=ease(13,dt),gain=blend/max(.001,dt)
  const accel=((tx-vx)*forward-(tz-vz)*right)*gain
  const lateral=((tx-vx)*right+(tz-vz)*forward)*gain
  vx+=(tx-vx)*blend;vz+=(tz-vz)*blend
  const grounded=airborne||sitting?0:1
  bank=lerp(bank,clamp(lateral*.008,-.145,.145)*grounded,ease(10,dt))
  brake=lerp(brake,smoothstep(-accel,2,20)*grounded,ease(accel<-2?16:8,dt))
  // Closed-form damped spring for the torso. No substeps or frame-rate
  // dependent overshoot when input changes between frames.
  const target=clamp(accel*.008,-.046,.112)*grounded,offset=lean-target
  const decay=exp(-19*dt),travel=(leanRate+19*offset)*dt
  lean=target+(offset+travel)*decay;leanRate=(leanRate-19*travel)*decay
  // Separate start and stop thresholds for analog sticks and slow braking.
  const moving=!sitting&&(airborne?walking&&velocity>.5:velocity>(walking?.075:.16))
  if(moving&&!walking&&step<.02&&!airborne){
   // The foot that stands farther back makes the first step.
   const c=set.Walk.contact,back=legs[0].error>legs[1].error?0:1
   phase=frac(c[back][0]-offsets[1]+c[back][1]+.04)
  }
  walking=moving
  step=lerp(step,moving?smoothstep(velocity,.05,.85):0,ease(moving?11:15,dt));if(step<.002)step=0
  leap=lerp(leap,airborne?1:0,ease(airborne?24:18,dt));if(leap<.002)leap=0
  const stride=strideAt(speed,true)
  // Preserve the last airborne pose while fading into ground contact.
  if(airborne)jumpPose=frac(jumpLead+lerp(.42,.56,smoothstep(airTime,0,.5)))
  else if(landingFoot>=0){
   phase=strike+landingFoot*.5;landingFoot=-1
   for(const l of legs)l.reset()
  }else if(!first)advance(dt,d,wasSpeed,velocity,rate,stride)
  // ---- the recordings
  if(engaged){
   if(rest==='Look')go('Idle',.32)
   change=max(change,3)
  }else if(stage==='free'&&step<.05&&!airborne){
   change-=dt
   if(change<0){turnOf++;const next=turnOf%4===2?'Look':rest==='Idle'?turnOf%2?'IdleB':'IdleC':'Idle';change=next==='Look'?set.Look.duration-.5:8+6*frac(clock*.377);go(next,1.1)}
  }else if(step>.3&&stage!=='seated'&&rest!=='Idle'&&!sitting)go('Idle',.3)
  play.begin()
  const still=(1-step)*(1-leap),f=smoothstep(fade,0,1)
  if(still>0){play.add(rest,share(rest,restTime),still*f);if(f<1)play.add(before,share(before,beforeTime),still*(1-f))}
  if(step>0)for(let i=0;i<5;i++)if(weights[i])play.add(GAITS[i],frac(phase+offsets[i]),step*(1-leap)*weights[i])
  if(leap>0){play.add('Jog',jumpPose,leap*.75);play.add('Idle',.1,leap*.25)}
  play.end()
  launch=lerp(launch,drive,ease(drive>launch?17:10,dt))
  // Elbows prepare on the last walking step. Let the arms finish their
  // swing while the first walking contact settles on the way down.
  const armAim=smoothstep(speed+.022*clamp(accel,0,12),1.58,3.28)
  armDrive=lerp(armDrive,armAim,ease(armAim>armDrive?14:9,dt))
  if(armDrive<.001)armDrive=0
  if(armDrive>.999)armDrive=1
  const fastRun=smoothstep(speed,2.65-.6*launch,5.15-1.35*launch),sprint=fastRun*(1-leap)*step
  const push=launch*sprint
  const carry=sprint-push
  const pump=sin(2*PI*(phase-.07))
  // Keep the pelvis stacked under the ribs at speed. Only the first
  // push needs the deeper drive angle, which releases as we accelerate.
  hips.rotateX(.121*sprint+.085*push+.014*carry*sin(4*PI*phase))
  hips.rotateY(.084*carry*pump)
  const race=smoothstep(speed,5.4,7.18)*(1-launch)
  forge(phase,armDrive,step*(1-leap),still*((rest==='Idle'?f:0)+(before==='Idle'?1-f:0)),clock,fastRun,launch,race,phase-strike)
  // ---- heights
  const low=hips.position.y
  // Load both legs during the controller's existing pre-jump interval.
  // The last third releases the crouch as the vertical impulse starts.
  const load=dip>0&&!sitting&&!airborne?sin(PI*dip):0
  const absorb=(.018+.073*impact)*sin(PI*min(1,landing/.32))*(1-leap)+.052*load
  shift=lerp(shift,(legs[1].transfer-legs[0].transfer)*still*(sitting?0:.034),ease(19,dt))
  // Horizontal root travel was stripped when the clips were made in
  // place. Rebuild the lateral weight transfer from the actual stance
  // midpoint. The planted hip rises while the free leg passes under it.
  const contactAt=strike
  let contactLength=0
  for(let k=0;k<5;k++){
   const left=set[GAITS[k]].contact[0]
   contactLength+=weights[k]*left[1]
  }
  // At sprint speeds the end of the recorded contact is already toe-off.
  // Release before a planted leg is pulled beyond its support distance.
  const stance=lerp(contactLength,min(contactLength,.626/stride),smoothstep(speed,3.25,4.85))
  const support=cos(2*PI*(phase-contactAt-stance*.5))*step*(1-leap)
  const sway=support*lerp(.029,.014,smoothstep(speed,1.4,3.8))
  hips.position.x+=shift-bank*.22+sway
  // Remove residual forward drift in the in-place run. The controller
  // already advances the character by the measured distance.
  hips.position.z*=1-.86*sprint
  // High hips in flight, compress only on support, twice per stride.
  hips.position.y=lerp(hips.position.y,.879+.014*race-.068*launch-(.031+.006*race)*cos(4*PI*(phase-contactAt-.09-.016*race)),sprint)
  // The transitional stance loads before push-off. On returning to a
  // walk the planted leg takes the weight over a longer double support.
  const transfer=step*(1-leap)*smoothstep(speed,1.56,2.24)*(1-smoothstep(speed,3.25,4.9))
  const supportTime=frac(2*(phase-strike))*.5
  const compression=sin(PI*min(1,supportTime/max(.18,stance)))
  hips.position.y-=transfer*compression*compression*lerp(.025,.011,brake)
  hips.rotateZ(sway*.85)
  spine.rotateZ(-sway*1.28)
  head.rotateZ(sway*.41)
  if(abs(y-lastY)<max(.039,.42*d))elevation+=y-lastY
  lastY=y
  elevation=clamp(lerp(elevation,y,ease(11,dt)),y-.17,y+.17)
  // How far down he sits, and what this chair asks for beyond the recorded one.
  const lowered=sitting?1-smoothstep(low,.62,.86):0
  if(sitting)hips.position.y+=((seat.height??.45)-seatHeight+.012)*lowered
  model.position.set(bx,y,bz);model.rotation.y=PI-heading
  hips.position.y+=jump-absorb+(elevation-y)*(1-leap)-.039*brake-.015*abs(bank)
  // ---- the living part on top
  const calm=still,settled=calm*(1-lowered)
  const gaze=wrap((engaged?facing:yaw)-heading),interest=1-smoothstep(abs(gaze),1.7,2.9),runs=smoothstep(speed,2,4)
  look=lerp(look,clamp(gaze,-1.15,1.15)*(.52-.34*runs)*interest,ease(5.5,dt))
  nod=lerp(nod,clamp(pitch,-.6,.45)*interest*(.42-.3*runs),ease(6.5,dt))
  anticipate=lerp(anticipate,clamp(turn,-.6,.6)*.35,ease(11,dt))
  effort=lerp(effort,runs,ease(runs>effort?1.1:.38,dt))
  breathPhase+=dt*(1.55+1.75*effort)
  const breathe=sin(breathPhase)*(1+effort*1.7),drift=.5*sin(clock*.61+.4)+.5*sin(clock*.23+2)
  // The hands trail acceleration. They spread slightly to steady the
  // landing, with the chest slower to recover than the knees.
  const balance=absorb*.95+brake*.056
  arms[0].rotateZ(balance);arms[1].rotateZ(-balance)
  arms[0].rotateX(lean*.45+.14*load);arms[1].rotateX(lean*.45+.14*load)
  chest.rotateX(.006*breathe*calm);for(let i=0;i<2;i++)arms[i].rotateX(-.004*breathe*calm)
  chest.rotateZ(-bank*.18*sprint)
  // Carry the shoulders into a bend ahead of the pelvis. Relax the bank
  // independently so a quick key change cannot flick the chest across.
  torsoTurn=lerp(torsoTurn,clamp(turn,-.65,.65)*.31*step*grounded,ease(12,dt))
  rollIn=lerp(rollIn,bank,ease(14,dt))
  chest.rotateY(-torsoTurn)
  neck.rotateY(-.32*torsoTurn)
  const stack=(.08+.076*armDrive)*(1-fastRun)*step*(1-leap)
  spine.rotateX(.018*sprint+.012*push+stack)
  neck.rotateX(-.54*stack)
  head.rotateX(-.033*sprint-.011*push)
  spine.rotateX(lean*(1-.52*sprint)+absorb*1.1);spine.rotateZ(rollIn);chest.rotateY(-.16*look-anticipate*.5)
  neck.rotateY(-.34*look-anticipate*.3);head.rotateY(-.5*look-anticipate*.3+.022*drift*settled)
  neck.rotateX(-lean*.7-nod*.4+.010*sin(clock*.47)*calm);head.rotateX(-nod*.6);head.rotateZ(-bank*.5+.012*sin(clock*.37+1)*calm)
  // Eyes jump from place to place, lids close for a sixth of a second.
  if((gazeNext-=dt)<0){gazeNext=.7+2.6*frac(clock*7.13);gazeGoal=(frac(clock*3.71)-.5)*.34}
  gazeX=lerp(gazeX,engaged?gazeGoal*.12:gazeGoal,ease(32,dt));for(const e of eyes)e.rotateY(gazeX)
  if((blinkNext-=dt)<0){blinkNext=2+4*frac(clock*5.3);blink=0}
  let lid=0;if(blink>=0){blink+=dt;lid=blink<.17?sin(PI*blink/.17):0;if(blink>=.17)blink=-1}
  for(const l of lids)l.rotateX(.42*lid)
  // ---- the feet
  // leg.read updates only its own chain. Hands and face need no matrix
  // traversal here, the renderer propagates the final pose after IK.
  hips.updateWorldMatrix(true,false)
  for(let i=0;i<2;i++)legs[i].read(frac(phase-contactAt-i*.5),sprint,heading,bx,elevation,bz,launch,race)
  const standing=!moving&&!airborne
  // Both shoes stay until one of them is clearly out of place, then one at a time.
  if(standing&&!legs[0].stepping&&!legs[1].stepping){
   const a=legs[0].correction,b=legs[1].correction,l=a>b?legs[0]:legs[1]
   // During a turn lead with a short step and get the other foot under
   // the body before its planted knee becomes over-twisted.
   const pivot=aimAt!==null?smoothstep(abs(turn),.08,.64):0
   if(max(a,b)>(sitting?.15:.085-.035*pivot)&&legs[0].held&&legs[1].held)
    l.beginStep(lerp(clamp(.24+.2*l.error,.24,.36),.17,pivot),.022+.009*pivot)
  }
  let want=0
  const c=contact
  c.dt=dt;c.speed=speed;c.floor=y;c.ground=ground;c.jump=jump;c.leap=leap;c.base=elevation
  // On the first push the animated shoe sweeps farther back than the
  // planted ball. Let the ankle roll over it before releasing the lock.
  c.limit=lerp(.13,.2,runs)+.12*push;c.settle=lerp(9,15,runs);c.coastX=c.coastZ=0
  if(standing&&!sitting&&velocity>.05&&d>0){c.coastX=dx/d*velocity/13;c.coastZ=dz/d*velocity/13}
  for(let i=0;i<2;i++){
   // Opposite support starts half a cycle later in every player clip.
   c.cycle=frac(phase-contactAt-i*.5)
   c.sprint=sprint
   // A longer walking stance must not catch the trailing foot again
   // while the airborne leg is reaching ahead for its braking contact.
   const late=brake>.18&&!legs[i].held&&c.cycle>.21&&c.cycle<.65
   const catchStep=c.cycle>1-.076*brake&&legs[i].lift<.075
   c.contact=standing?-1:catchStep||(!late&&c.cycle<stance)?1:0
   const need=legs[i].place(c)
   if(c.contact!==0||leap>.5)want=min(want,need)
   if(c.landed&&!first){state.footfall++;state.foot=i}
  }
  drop=first||want<drop?lerp(drop,want,first?1:ease(26,dt)):lerp(drop,want,ease(14,dt))
  hips.position.y+=drop;hips.updateWorldMatrix(false,false)
  const driving=(launch>.05||sprint>.2)&&moving&&!airborne
  const softness=.042*sprint+.038*launch*(1-sprint)
  for(const l of legs)l.solve(drop,softness,sprint,heading,dt,driving)
  state.heading=heading;state.speed=speed;state.running=speed>RUNNING;state.stage=stage;state.busy=stage!=='free'
  state.seated=lerp(state.seated,sitting&&stage!=='up'?lowered:sitting?lowered:0,first?1:ease(5,dt));state.y=y
  {const b=sitting?seatBack*lowered:0;state.cx=bx-sin(heading)*b;state.cz=bz+cos(heading)*b}
  return state
 }
 // For the view through his own eyes: only the steps are counted, by the same strides.
 function pace(dt,x,z,jump=0){
  away=true
  const d=oldX===undefined?Infinity:hypot(x-oldX,z-oldZ);oldX=x;oldZ=z
  if(d>1){state.speed=speed=airTime=0;state.running=false;return state}
  if(dt<=0)return state
  const wasSpeed=speed,velocity=d/dt,rate=velocity>speed?11:14
  speed=lerp(speed,velocity,ease(rate,dt));state.speed=speed;state.running=speed>RUNNING
  if(jump>.002){airTime+=dt;return state}
  if(airTime>0){airTime=0;state.footfall++;state.foot^=1}
  if(speed<.12)return state
  const old=phase
  advance(dt,d,wasSpeed,velocity,rate,strideAt(speed,false))
  if(floor(old*2)!==floor(phase*2)){state.footfall++;state.foot=phase<.5?0:1}
  return state
 }
 function hide(){
  landingFoot=-1
  oldX=undefined;seat=null;stage=state.stage='free'
  state.speed=speed=state.seated=airTime=0
  state.busy=state.running=false
 }
 return {update,pace,state,reset:hide,legs,alignStrike(side=0){landingFoot=side===1?1:0}}
}
