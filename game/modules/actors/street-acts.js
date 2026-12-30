import {blendStep} from './pedestrian-motion.js'
import {course,arrival,meeting,escape,refuge,track} from './pedestrian-risk.js'
// Street movement, social gestures and pedestrian avoidance.
import {newPose,copyPose,blendPose,readStreet,writeStreet,streetSkeleton,plainSkeleton} from './body-rig.js'
import {acting,wrap} from './street-body.js'
import {reaction,ageOf} from './reactions.js'
const {sin,cos,abs,min,max,hypot,atan2,exp,round}=Math
const clamp=(v,a,b)=>v<a?a:v>b?b:v
const hash=i=>{const v=sin(i*43.773+861)*19518.453;return v-Math.floor(v)}
export const MOST=36
// Use the same rule for target selection, the panel and the active speaker.
// Extra actors cease to exist once their act has been released.
export function availableToTalk(a){
 if(!a||a.hidden)return false
 const q=a.act
 if(!q)return !a.extra&&a.known!=='yard'
 return q.mode==='yard'||!!(q.venue&&q.mode==='go'&&q.there)
}
// Anybody who is or might be under eighteen.
export const isMinor=a=>!!(a.child||a.school||a.part==='pupil'||a.part==='child'||a.resident?.age<18||a.resident?.part==='pupil'||
 a.body&&(a.body.age==='teen'||a.body.age==='child'||a.body.role==='child'||a.body.role==='student'))
// 0 is timid, 1 speaks up.
export function temper(a){
 const b=a.elder?.12:a.female?.24:ageOf(a)==='young'?.6:.46
 return clamp(b+.52*(hash(a.id*1.9+7)-.5),.02,.95)
}
const AROUND=[0,.45,-.45,.9,-.9,1.4,-1.4,2,-2,2.7,-2.7]

export function streetActs({cast=null,heightOf=()=>1,poseOf=()=>false,floor,wall,lane,refugeClear,loud=()=>{},lengthOf=()=>2.2,inSight=null,route=null,rng=Math.random,mind=null,rejoin=null}){
 const all=[],skeletons=new Map(),plain=plainSkeleton(),spare=newPose()
 let time=0,quiet=0
 const me={x:0,z:0,y:0,yaw:0,vx:0,vz:0,speed:0,driving:false,air:false,hidden:false}
 const skeletonOf=a=>{
  const lib=cast?.bodyOf(a)?.lib;if(!lib)return plain
  if(!skeletons.has(lib.bind))skeletons.set(lib.bind,streetSkeleton(lib.bind))
  return skeletons.get(lib.bind)
 }
 // ---- one line, not everybody at once ----
 function speak(a,situation,force=false){
  // With a car coming nobody has a sentence to spare. A shout is all there is time for.
  if(a.dangerUntil>time&&situation!=='cry')return null
  if(!force&&time<quiet||a.saidAt>time-4.1)return null
  const line=reaction(situation,a,rng());if(!line)return null
  const seconds=line.seconds||lengthOf(line)
  quiet=time+max(force?1.3:2.45,seconds+.7);a.saidAt=time;a.sayUntil=time+seconds;a.speaking=true;a.line=line.text
  loud(a,line,seconds);return line
 }
 // ---- taking somebody over ----
 function begin(a,mode='stand',scale){
  if(a.act)return a.act
  if(all.length>=MOST){const k=all.findIndex(q=>q.mode==='back');if(k<0)return null;release(all[k].a)}
  if(a.social){a.social.social=null;a.social=null}
  const s=skeletonOf(a),body=acting({skeleton:s,scale:scale??heightOf(a),floor,wall,x:a.x,z:a.z,turn:a.turn||0})
  body.y=a.y??body.y
  const act={a,body,mode,t:0,w:0,drawn:false,from:{x:a.x,z:a.z},turn:a.turn,then:null,goal:null,side:0,sideUntil:0,stuck:0,way:null,manner:a.manner,
   // Called by street-people.js with the bones of the recording: true when the face is this body's own.
   paint(M,bind,sk){
    if(act.w<=0)return false
    if(act.w<.999){readStreet(M,bind,spare);blendPose(spare,body.shape,act.w,spare)}else copyPose(body.shape,spare)
    writeStreet(sk||s,spare,bind,M);act.drawn=true
    return false
   }}
  if(poseOf(a,spare))body.from(spare,.22);else{body.play('stand');body.update(1e-4)}
  a.act=act;a.activity='';a.gesture=a.gestureUntil=undefined;a.manner=a.manner==='bag'?'bag':'';a.carries=undefined;a.listening=false;a.vx=a.vz=0
  all.push(act);return act
 }
 function release(a){
  const act=a.act;if(!act)return
  a.act=null;a.manner=act.manner;a.speaking=false;a.sayUntil=0
  const k=all.indexOf(act);if(k>=0)all.splice(k,1)
  act.done?.(a)
 }
 // ---- pictures ----
 const own=act=>{act.w=act.w||.001;act.owns=true},lend=act=>{act.owns=false}
 function play(act,name,then,over=.12){own(act);act.mode='play';act.t=0;act.then=then;act.body.play(name,{over});act.span=act.body.mover.move.duration}
 function set(act,mode){act.mode=mode;act.there=false;act.t=0;act.stuck=0;act.sideUntil=0;act.way=null;act.over=act.backward=false;lend(act)}
 // ---- jumping out of the way ----
 // Out of the way of something that is not a car in motion: half a leap to the side.
 function aside(a,car,fast=false){
  if(a.act&&a.act.mode==='aside')return
  const s=sin(car.yaw),c=cos(car.yaw),off=(a.x-car.x)*c+(a.z-car.z)*s
  const point=refuge(a,car.yaw,off>=0?1:-1,wall,lane,refugeClear)
  if(!point||point.sign*off<-.55)return
  const act=a.act||begin(a);if(!act)return
  set(act,'aside');act.goal={x:point.x,z:point.z,v:isMinor(a)?5.2:4.1};act.near=car;act.calm=0;act.scare=.4
  return true
 }
 // ---- cars that come ----
 // coming: their courses in this frame, filled by dodge(). Everybody judges them by himself:
 // is the car going to be here, am I walking into its way, and where is the nearest place it
 // does not sweep that I still reach. The answers are looked at again eight times a second,
 // because the driver steers and brakes as well.
 const local=[],coming=[],views=Array.from({length:12},()=>({})),plan={},how={wall:(x,z)=>wall(x,z),lane,clear:refugeClear}
 let comes=0
 const swift=a=>isMinor(a)?5.3:a.elder?3.4:4.7+.9*hash(a.id*2.3+5)
 // Seconds until the first car is here, margin metres to its side included. The one it is: soonest.
 let soonest=null
 const beside=(a,p)=>.45+min(.6,max(0,p.speed-8)*.03)+(isMinor(a)?.3:0)
 function threat(a){
  let t=Infinity;soonest=null
  for(let i=0;i<comes;i++){
   const p=coming[i];if(p.y!==undefined&&a.y!==undefined&&abs(a.y-p.y)>2.5)continue
   const dx=a.x-p.x,dz=a.z-p.z,r=p.speed*3.8+9;if(dx*dx+dz*dz>r*r)continue
   // The traffic keeps its lane and brakes by itself.
   if(p.tame&&(dx*dx+dz*dz>400||!lane?.(a.x,a.z)))continue
   const e=arrival(p,a.x,a.z,beside(a,p));if(e<t){t=e;soonest=p}
  }
  return t
 }
 // Does any car get to this place?
 const sameLevel=(a,p)=>p.y===undefined||a.y===undefined||abs(a.y-p.y)<=2.5
 function swept(q,room,a){for(let i=0;i<comes;i++)if(sameLevel(a,coming[i])&&arrival(coming[i],q.x,q.z,room)<Infinity)return true;return false}
 const plan0=act=>act.goal?atan2(act.goal.x-act.a.x,act.a.z-act.goal.z):null
 const hurry=(eta,vmax)=>vmax*clamp(1.35-eta*.62,0,1)
 function flee(a){
  const eta=threat(a),near=soonest;if(!near)return false
  const fast=near.speed,vmax=swift(a)
  // The place he is running to is still good: no new thoughts, only more speed.
  if(a.act?.mode==='aside'&&a.act.goal&&a.act.near&&a.act.stuck<.3&&!swept(a.act.goal,.3,a)&&eta>.25){
   const g=a.act.goal,d=hypot(g.x-a.x,g.z-a.z)
   if(d>.15){g.v=max(g.v,min(vmax,d/max(.12,eta-.4)),hurry(eta,vmax));a.dangerUntil=time+.6;return true}
  }
  how.v=vmax;how.wait=a.act?.mode==='aside'?0:.1;how.room=beside(a,near)+.2;how.ease=.25+min(1.25,fast*.04)
  how.not=a.act?.mode==='aside'&&a.act.stuck>.22?plan0(a.act):null;if(how.not!==null)a.act.stuck=0
  // Do not flee from cars on another deck or extend an escape into a second lane.
  let count=0
  for(let i=0;i<comes;i++)if(sameLevel(a,coming[i]))local[count++]=coming[i]
  escape(a,local,count,how,plan)
  if(count>1&&plan.d&&swept(plan,.3,a)){how.ease=0;escape(a,local,count,how,plan)}
  if(plan.kind==='stay')return false
  // Against a wall with no time left: flat to it, eyes on the car.
  if(!plan.d){a.wary=time+.4;return false}
  const fresh=a.act?.mode!=='aside',act=a.act||begin(a);if(!act)return false
  const s=sin(plan.head),c=-cos(plan.head),turned=abs(wrap(a.turn-plan.head))
  if(fresh){set(act,'aside');act.scare=0;act.goal={x:0,z:0,v:0};act.again=0;act.calm=0;if(!isMinor(a)&&eta<1.5&&rng()<.3)speak(a,'cry')}
  // As fast as it takes and not faster: a pace back for a car far off, a sprint for one that is here.
  const left=max(.12,plan.t+plan.slack-.45),v=clamp(max(plan.d/left,hurry(eta,vmax)),plan.on?2.2:1.45,vmax)
  act.goal.x=plan.x;act.goal.z=plan.z;act.goal.v=max(v,fresh?0:min(act.goal.v,vmax));act.near=near.who||near;act.ex=near.x;act.ez=near.z
  act.scare=max(act.scare,plan.kind==='lost'?1.6:eta<1?1.2:v>3?.9:.35)
  // Facing the car, two steps back are quicker than turning round.
  act.backward=plan.d<1.7&&act.goal.v<2.9&&turned>1.75
  // Only when the pavement itself is swept and shut the road is a way out.
  act.over=plan.on||plan.over;a.dangerUntil=time+.6
  return true
 }
 // Is it still on its way to here, or level with me? Then nobody goes on yet.
 const ahead=(a,p)=>{if(!p)return false;const q=track(p,a.x,a.z);return q.s>-p.lead-1.2&&q.s<p.speed*4+6&&abs(q.w)<p.side+5}
 const chosen=act=>{for(let i=0;i<comes;i++)if((coming[i].who||coming[i])===act.near)return coming[i];return null}
 // ---- walking by themselves ----
 function steer(act,dt,tx,tz,v,stop=.3){
  const {a}=act,d=hypot(tx-a.x,tz-a.z)
  if(d<stop){a.pace*=exp(-dt*7);return true}
  let aim=atan2(tx-a.x,a.z-tz)
  if(act.sideUntil>time)aim+=act.side
  const urgent=act.mode==='aside',reach=min(d,urgent?.3:max(.45,v*.22))
  const keepKerb=(urgent&&!act.over||act.mode==='back'&&!act.extra&&!lane?.(tx,tz))&&lane&&!lane(a.x,a.z)
  const clear=(x,z)=>!wall(x,z)&&(!keepKerb||!lane(x,z)&&(!refugeClear||refugeClear(x,z)))
  let found=null
  for(const s of AROUND){
   const t=aim+s*(act.side<0?-1:1),dx=sin(t)*reach,dz=-cos(t)*reach
   if(urgent&&abs(wrap(t-aim))>1.35)continue
   if(!clear(a.x+dx,a.z+dz)||!clear(a.x+dx*.5,a.z+dz*.5))continue
   found=t
   if(abs(s)>.6&&!urgent){act.side=clamp(s*(act.side<0?-1:1),-1.4,1.4);act.sideUntil=time+.5}
   break
  }
  if(found===null){act.stuck+=dt;a.pace*=exp(-dt*7);return false}
  const e=act.backward?0:wrap(found-a.turn);a.turn=wrap(a.turn+clamp(e*(1-exp(-dt*9)),-7*dt,7*dt))
  // Start a sidestep before completing the turn. Otherwise the first few
  // frames of an escape actually carry the person toward a speeding car.
  const bearing=urgent?found:a.turn
  // Slow before a destination but carry momentum through intermediate
  // waypoints. A safety dodge always has the full requested response.
  const final=act.mode==='go'&&act.goal?.x===tx&&act.goal?.z===tz||act.mode==='back'&&!act.extra&&act.from?.x===tx&&act.from?.z===tz
  const left=max(0,d-stop),limit=final?min(v,Math.sqrt(2*5*left)+.18):v
  const prev=act.speed||0,want=limit*(urgent?1:max(0,cos(e)))
  act.speed=prev+(want-prev)*(1-exp(-dt*(urgent?10:want<prev?10:5)))
  const l=min((urgent?act.speed:(prev+act.speed)*.5)*dt,final?left+.001:d),x=a.x+sin(bearing)*l,z=a.z-cos(bearing)*l
  if(clear(x,z)){
   a.x=x;a.z=z;act.stuck=max(0,act.stuck-dt*.5);a.distanceWalked=(a.distanceWalked||0)+l;a.anim=(a.anim||0)+l*4.56
   a.pace=min(1,act.speed/max(.4,a.speed||1.2))
  }else{act.stuck+=dt;act.speed=0;a.pace*=exp(-dt*8)}
  return false
 }
 // A long way: over the net of footpaths, asked for once in a while.
 function travel(act,dt,x,z,v,stop){
  const {a}=act,d=hypot(x-a.x,z-a.z)
  // Sliding to and fro along a wall is stuck as well: no metre gained in a second and a half.
  if(!(d>act.gained-.5)||act.aimed?.[0]!==round(x/4)||act.aimed[1]!==round(z/4)){act.gained=d;act.gainedAt=time;act.aimed=[round(x/4),round(z/4)]}
  if((act.stuck>1.2||!act.way&&d>4&&time-act.gainedAt>1.5)&&finder&&!(act.asked>time)){
   act.asked=time+4;act.stuck=0;const w=finder(a.x,a.z,x,z)
   // The finder may answer later (a worker), and only counts while he still wants to go there.
   if(w?.then)w.then(p=>{if(a.act===act&&p)takeWay(act,p,x,z)},()=>{});else if(w)takeWay(act,w,x,z)
  }
  if(act.way&&hypot(act.to[0]-x,act.to[1]-z)>min(12,max(3,d*.6)))act.way=null
  if(act.way&&!walkPath(act,dt,act.way,v))return false
  act.way=null
  return steer(act,dt,x,z,v,stop)
 }
 const takeWay=(act,way,x,z)=>{act.way=way;act.leg=0;act.to=[x,z];act.gainedAt=time}
 // THE way off the walking lines, for everybody (passers-by, residents): along a
 // path of points [[x,z],...]. True when the last one is reached. Paths come from setFinder().
 function walkPath(act,dt,path,v,stop=1){
  if(act.path!==path){act.path=path;act.leg=0}
  if(act.leg>=path.length)return true
  if(steer(act,dt,path[act.leg][0],path[act.leg][1],v,act.leg===path.length-1?stop:1))act.leg++
  return act.leg>=path.length
 }
 let finder=route
 // finder(ax,az,bx,bz) -> [[x,z],...], a promise of it, or null. Without one: the net of footpaths.
 const setFinder=f=>{finder=f||route}
 const rest=(act,dt)=>{act.a.pace*=exp(-dt*7);act.speed=0}
 const look=(act,dt,x,z)=>{const {a}=act;a.turn=wrap(a.turn+clamp(wrap(atan2(x-a.x,a.z-z)-a.turn)*(1-exp(-dt*6)),-4*dt,4*dt))}
 function think(act,dt){
  const {a,body}=act;act.t+=dt
  switch(act.mode){
   case 'play':
    if(act.face!==undefined){body.turn=wrap(body.turn+clamp(wrap(act.face-body.turn),-9*dt,9*dt));if(abs(wrap(act.face-body.turn))<.02)act.face=undefined}
    if(act.t>=act.span){const f=act.then;act.then=null;act.face=undefined;f?.(act);if(!f)set(act,'back')}
    break
   case 'aside':{
    const g=act.goal,by=chosen(act);if(by){act.ex=by.x;act.ez=by.z}
    // Look again while it is still coming: it may have turned, and so may the way out.
    // A new late turn can take away a refuge in less than the normal planning interval.
    const eta=threat(a),urgent=act.wasClear&&eta<1
    if(act.near&&(urgent||(act.again=(act.again||0)-dt)<=0)){act.again=.12;if(eta<3.4&&flee(a)){act.calm=0;if(act.mode!=='aside')break}}
    const there=steer(act,dt,g.x,g.z,g.v,.1)
    act.wasClear=eta===Infinity
    const safe=!act.near||act.wasClear&&!ahead(a,by)
    if(there||act.stuck>.5){rest(act,dt);look(act,dt,act.near?act.ex??me.x:me.x,act.near?act.ez??me.z:me.z)}
    act.calm=safe?(act.calm||0)+dt:0
    if(!safe){a.dangerUntil=time+.35;if(act.t>9)set(act,'back');break}
    if(act.t>(act.near?.45:.9)&&(there||act.stuck>.5||act.t>3)&&act.calm>.3)set(act,act.near&&act.scare>.3?'stare':'back')
    break}
   // It has gone by. After it with the eyes first, then the word for it.
   case 'stare':{
    rest(act,dt);const by=chosen(act);if(by){act.ex=by.x;act.ez=by.z}
    if(threat(a)<2.2&&flee(a))break
    look(act,dt,act.ex??me.x,act.ez??me.z)
    const gone=hypot((act.ex??me.x)-a.x,(act.ez??me.z)-a.z),still=.7+1.1*hash(a.id*1.7+3)
    if(act.t<still||gone<5&&act.t<3||ahead(a,by))break
    if(!act.told){act.told=true
     if(!isMinor(a)&&act.scare>.5){speak(a,'nearmiss');if(me.driving)mind?.deed(a,'near')
      if(temper(a)>.35&&act.scare>.8){act.face=atan2((act.ex??me.x)-a.x,a.z-(act.ez??me.z));play(act,'shake');break}}
    }
    if(act.t>still+(isMinor(a)?.5:.9)){a.shyUntil=time+4;set(act,'back')}
    break}
   case 'go':{const g=act.goal;if(!g){rest(act,dt);break}
    const there=travel(act,dt,g.x,g.z,g.v,g.stop??.4)
    if(there){
     rest(act,dt)
     if(act.venue&&a.withPlayer>time)look(act,dt,me.x,me.z)
     else if(g.lookX!==undefined)look(act,dt,g.lookX,g.lookZ)
    }
    act.there=there;break}
   case 'back':
    // Residents take up their day from where they are, passers-by return to their line.
    if(act.extra){
     // Came only for this: goes home and is gone once nobody looks.
     const d=hypot(me.x-a.x,me.z-a.z)||1;travel(act,dt,a.x+(a.x-me.x)/d*9,a.z+(a.z-me.z)/d*9,1.4,.4)
     if(d>80||act.t>4&&d>18&&inSight&&!inSight(a)){release(a);return}break
    }
    // Nobody goes back onto the road he has just run from. The way is taken up where it is nearest.
    if(act.t<=dt*1.5&&rejoin?.(a,act)){release(a);return}
    if(threat(a)<2.4&&flee(a))break
    if(walksInto(a,act.from.x-a.x,act.from.z-a.z)){rest(act,dt);break}
    if(a.resident||steer(act,dt,act.from.x,act.from.z,1.35,.35)||act.stuck>3||act.t>50){release(a);return}
    if(act.t>5&&inSight&&!inSight(a)){release(a);return}
  }
 }
 // dt after the brains and blows of this frame.
 function carry(act,dt){
  const {a,body}=act
  if(!act.owns){body.x=a.x;body.z=a.z;body.turn=a.turn;body.y+=(floor(a.x,a.z)-body.y)*(1-exp(-dt*14))}
  act.w=clamp(act.w+(act.owns?dt/.14:-dt/.28),0,1)
  if(act.owns||act.w>0){body.update(dt);if(act.owns){a.x=body.x;a.z=body.z;a.turn=body.turn;a.pace=0}}
  if(!act.owns){
   if(act.mode==='stare'||act.mode==='aside'){
    // Finish transferring weight to the outside foot after a sudden escape.
    const brace=clamp((a.pace||0)*1.3,0,1)
    a.gait=(a.gait??brace)+(brace-(a.gait??brace))*(1-exp(-dt*12))
   }else{
    const travelled=(a.distanceWalked||0)-(act.beforeStep||0)
    blendStep(a,dt,clamp(travelled,0,7*dt),dt,true)
   }
  }
  a.y=body.y;a.speaking=a.sayUntil>time;a.listening=!a.speaking&&a.withPlayer>time&&availableToTalk(a)
  if(a.gestureUntil<time)a.gesture=a.gestureUntil=undefined
 }
 // Would a walk in this direction end in front of a car?
 function walksInto(a,x,z,v=1.3){
  const d=hypot(x,z)||1
  for(let i=0;i<comes;i++)if(sameLevel(a,coming[i])&&meeting(coming[i],a.x,a.z,x/d*v,z/d*v,4.4,.5,1.1)<Infinity)return true
  return false
 }
 // Every frame for everybody in sight. cars: what moves near by (states of a car or finished courses),
 // the player's first. Three answers: out of the way, not a step further, or only a look.
 function dodge(list,cars){
  comes=0
  for(const c of Array.isArray(cars)?cars:[cars]){
   if(!c||comes>=views.length)continue
   let p=c;if(c.lead===undefined||c.side===undefined){p=course(c,views[comes]);if(p){p.who=c;p.y=c.y;p.tame=!!c.tame}}
   if(!p||p.speed<1.7)continue
   coming[comes++]=p
  }
  if(!comes)return
  const main=coming[0]
  for(const a of list){
   const act=a.act
   if(a.hidden||a.known==='flowers'||act&&(act.mode==='aside'||act.mode==='stare'))continue
   const eta=threat(a),near=soonest
   if(eta<Infinity){
    const on=!!lane?.(a.x,a.z),sits=a.sat||a.atCafe||a.known==='seated'
    // On the road everybody makes way in good time. On the pavement a car that turns off is
    // not there yet: only one that no longer can miss it makes people run.
    const limit=near.tame?.95:on?2.7:(near.speed<7?1.3:sits?1.9:1.55)+min(.6,max(0,near.speed-14)*.04)
    if(eta<limit+(a.elder?.45:0)+(isMinor(a)?.4:0)){
     if(flee(a)){a.dodged=time;if(sits)rise(a)}
     else if(a.wary>time)a.lookAt=near
     continue
    }
   }
   if(act)continue
   // Not in the way yet, but about to walk into it: stop here, let it pass.
   if(a.vx||a.vz){
    const v=hypot(a.vx,a.vz)
    if(v>.25)for(let i=0;i<comes;i++){
     const p=coming[i];if(p.tame)continue
     const dx=a.x-p.x,dz=a.z-p.z,r=p.speed*4+12
     if(dx*dx+dz*dz>r*r||p.y!==undefined&&a.y!==undefined&&abs(a.y-p.y)>2.5)continue
     if(meeting(p,a.x,a.z,a.vx,a.vz,a.elder?3.8:3.2)<Infinity){a.wary=time+.55;a.waryCar=p.who||p;a.lookAt=p;break}
    }
   }
   // Courses are pooled and can swap slots. Wait for the actual vehicle's tail.
   if(a.wary>time&&a.waryCar)for(let i=0;i<comes;i++){
    const p=coming[i]
    if((p.who||p)!==a.waryCar||!sameLevel(a,p))continue
    if(ahead(a,p)){a.wary=time+.55;a.lookAt=p}
    break
   }
   // A car that tears past turns heads.
   if(main.speed>12&&!main.tame&&!(a.wary>time)){const dx=a.x-main.x,dz=a.z-main.z,d2=dx*dx+dz*dz;if(d2<24*24&&!(a.staredAt>time-9)&&hash(a.id+3)<.8){a.staredAt=time;a.stareUntil=time+1.1+1.2*hash(a.id+9);a.lookAt=main}}
   if(a.wary>time||a.stareUntil>time){const e=wrap(atan2((a.lookAt?.x??main.x)-a.x,a.z-(a.lookAt?.z??main.z))-(a.turn||0));a.benchGaze=clamp(e,-1.05,1.05);a.gazing=true}
  }
 }
 // From a chair or a bench: on the feet for as long as it takes, and back to the place later.
 function rise(a){
  const act=a.act;if(!act||a.resident)return
  const {known,atCafe,fixedY,seatBlend}=a,x=act.from.x,z=act.from.z
  a.known='';a.atCafe=false;a.seatBlend=0;a.fixedY=undefined
  act.done=()=>{a.known=known;a.atCafe=atCafe;a.fixedY=fixedY;a.seatBlend=seatBlend;a.x=x;a.z=z}
 }
 function tick(dt,people){
  time+=dt
  for(let i=all.length-1;i>=0;i--)if(all[i])try{all[i].beforeStep=all[i].a.distanceWalked||0;think(all[i],dt)}catch(e){console.error('[people] act',e);release(all[i].a)}
  for(const act of all)carry(act,dt)
  comes=0
 }
 // Yard IDs can reach 3,499,999 during casting. Keep extras above that range
 // and advance the counter itself so different seeds cannot cancel an increment.
 let ids=4000000
 // Somebody who comes on purpose: behind a counter, a guest.
 function spawn({x,z,turn=0,part,female=false,mode='go',seed=0}){
  ids+=1+((Math.floor(seed)*7)&31)
  const a={id:ids,x,z,y:floor(x,z),turn,speed:1.35,pace:0,anim:0,phase:0,lateral:0,delay:0,known:'extra',activity:'',distanceWalked:0,part,extra:true,female}
  if(cast)for(let k=0;k<80&&(!a.body||isMinor(a)||!part&&(a.body.role==='police'||k<20&&a.female!==female));k++){a.body=undefined;a.id=++ids;cast.bodyOf(a)}
  if(isMinor(a))return null
  a.act=undefined;const act=begin(a);if(!act)return null
  act.extra=true;set(act,mode);return act
 }
 return {coming,threat,flee,walksInto,all,me,begin,release,aside,play,set,speak,tick,dodge,spawn,steer,travel,walkPath,setFinder,
  get time(){return time},reset(){while(all.length)release(all[0].a);quiet=time=0}}
}
