// Cars that nobody drives any more and cars that change hands: where a pushed car comes to rest,
// and which car on the street the player can take. Metal does not bend and nothing breaks.
//
// One record per loose car, in the list `wrecks`:
//   {x,z,yaw,vx,vz,r,mass,k2,length,width,level,lift,dy,node,model,look,car,left}
// car: a complete car of player-car.js with wheels and doors. left: the player left it there.
import {meet,collide,slide,coast,inertiaOf,body,rollStep,rollLift} from './car-bodies.js'
import {specOf} from './car-specs.js'
import {fleetCar,fleetSize,hasFleet} from './fleet.js'
const {sin,cos,abs,hypot,max,min,ceil,PI}=Math
const clamp=(v,a,b)=>min(b,max(a,v))
export const LEFT=12,LOOSE=24
export const HINT='C · Uđi u auto'
// Figures of a car of the street with the size its model really has.
export function driveSpec(model){
 if(model==='m4'||!model)return specOf('m4',{base:2.857,length:2.38,width:1.02,radius:.34})
 if(!hasFleet(model))return specOf(model,{length:2.3})
 const s=fleetSize(model),bus=model==='bus'
 return specOf(model,{height:s.y,base:s.base,radius:s.radius,length:bus?5.15:s.z*.5,width:bus?1.25:clamp(s.x*.455,.82,1.12)})
}
export function carWorld({scene,street,cars,blocked,pole,span,liftGetter,parkedAt,roaming,traffic,view,align,vehicle,shade=()=>null,deck=()=>0}){
 const wrecks=[],spot={kind:'wall',x:0,z:0,whole:false},garage=vehicle.userData.lift?vehicle.userData:null
 let player=null
 // ---- what stands fixed ----
 // blocked() keeps half a metre from every wall, so the points lie that far inside the body.
 function prober(size,level){
  let steps=0,L=0,W=0,last=null
  function points(){
   const s=size();if(s===last)return;last=s
   L=max(.6,s.length-.45);W=max(.3,s.width-.46);steps=max(2,ceil(2*L/.66))
  }
  function at(x,z,yaw){
   points()
   const s=sin(yaw),c=cos(yaw),lift=level()
   for(let j=0;j<=steps;j++){
    // From both ends to the middle: the ends are what usually touches.
    const f=j%2?-L+2*L*((j-1)/2)/steps:L-2*L*(j/2)/steps,X=x+s*f,Z=z-c*f
    if(span?.blocked(X,Z,lift)){spot.kind='rail';spot.x=X;spot.z=Z;return spot}
    for(let k=-1;k<=1;k++){
     const u=X+c*W*k,v=Z+s*W*k
     if(pole(u,v)){spot.kind='lamp';spot.x=u;spot.z=v;return spot}
     if(k&&blocked(u,v)){spot.kind='wall';spot.x=u;spot.z=v;return spot}
    }
   }
   return null
  }
  // The middle of everything that touches, for the lever of the hit.
  at.where=(x,z,yaw)=>{
   points()
   const s=sin(yaw),c=cos(yaw),lift=level();let n=0,X=0,Z=0,kind=null
   for(let j=0;j<=steps;j++){
    const f=L-2*L*j/steps,a=x+s*f,b=z-c*f
    if(span?.blocked(a,b,lift)){n++;X+=a;Z+=b;kind??='rail'}
    for(let k=-1;k<=1;k++){
     const u=a+c*W*k,v=b+s*W*k
     if(pole(u,v)){if(kind!=='lamp'){kind='lamp';n=X=Z=0}n++;X+=u;Z+=v}
     else if(k&&kind!=='lamp'&&blocked(u,v)){n++;X+=u;Z+=v;kind??='wall'}
    }
   }
   if(!n)return null
   spot.kind=kind;spot.x=X/n;spot.z=Z/n
   return spot
  }
  return at
 }
 // A wall, a pole or a rail was hit: nothing gives way.
 const strike=hit=>hit.speed>.95?{severity:hit.speed}:null
 const rest={over:0,steer:0,wheelAngle:0,wheelAngleR:0,pitch:0,roll:0,heave:0,twist:0,braking:false,gear:1,handbrake:1}
 function still(w){rest.steer=w.steer||0;rest.wheelAngle=w.wheelAngle||0;rest.wheelAngleR=w.wheelAngleR||0;return rest}
 // ---- loose cars ----
 function hide(b){
  b.disabled=true;b.gone=true
  if(b.node)b.node.visible=false
  if(b.row!==undefined)street?.show(b,false)
  if(b.actor)b.actor.disabled=true
  if(b.extra)b.extra.visible=false
 }
 function forget(w){
  scene.remove(w.node)
  if(!w.car)w.node.geometry.dispose()
  else if(w.car!==garage?.mine())garage?.drop(w.car)
 }
 function room(){
  if(wrecks.length<LOOSE)return
  // The one farthest away goes, a car the player left only when there is nothing else.
  let k=-1,far=-1
  for(let i=0;i<wrecks.length;i++){
   const w=wrecks[i],d=(player?hypot(w.x-player.x,w.z-player.z):1)+(w.left?0:1e5)
   if(d>far){far=d;k=i}
  }
  forget(wrecks[k]);wrecks.splice(k,1)
 }
 function record(o){
  const spec=driveSpec(o.model)
  const w=Object.assign(body({mass:spec.mass,k2:inertiaOf(o.length,o.width),dy:0,lift:0,tilt:0,quiet:0,level:0,wreck:true,disabled:false}),o)
  w.at=prober(()=>w,()=>w.level)
  w.struck=(found,px,pz,nx,nz,into)=>into<1.1?null:{severity:into}
  room();wrecks.push(w)
  return w
 }
 // A car of the street becomes a loose one the moment something pushes it.
 function detach(b){
  if(b.wreck){b.awake=true;return b}
  hide(b)
  const model=b.model||b.look?.model||b.node?.userData.fleet?.model,look=b.look||b.node?.userData.fleet?.look
  const node=look&&street&&hasFleet(model)?fleetCar(model,0,look):(b.node||cars[b.paint]||cars[0]).clone()
  if(b.extra)for(const o of b.extra.children)if(!o.userData.beam)node.add(o.clone())
  node.geometry=node.geometry.clone();node.visible=true;node.name='Impact vehicle';scene.add(node)
  const w=record({x:b.x,z:b.z,yaw:b.yaw+(b.back?PI:0),vx:b.vx||0,vz:b.vz||0,length:b.length,width:b.width,bus:b.bus,level:b.level||0,model,look,node})
  w.from=b
  if(w.bus){const s=driveSpec('bus');w.mass=s.mass}
  align(node,w.x,w.z,w.yaw,w.level)
  return w
 }
 const lists=[null,roaming,traffic,wrecks],wall=body({mass:Infinity,k2:1})
 const T0={nx:0,nz:0,x:0,z:0,depth:0,span:.4}
 // Finds the moment two cars first touched within this step and puts a back to it.
 function touching(a,b,h){
  let m=meet(a,b);if(!m.hit)return null
  const rx=(a.vx-b.vx)*h,rz=(a.vz-b.vz)*h
  if(rx*rx+rz*rz>4e-4&&!meet(a,b,a.x-rx,a.z-rz).hit){
   let lo=0,hi=1
   for(let i=0;i<6;i++){const t=(lo+hi)*.5;if(meet(a,b,a.x-rx*t,a.z-rz*t).hit)lo=t;else hi=t}
   a.x-=rx*lo;a.z-=rz*lo
  }
  m=meet(a,b);if(!m.hit)return null
  T0.nx=m.nx;T0.nz=m.nz;T0.x=m.x;T0.z=m.z;T0.depth=m.depth
  return T0
 }
 const speedInto=(a,b,m)=>(a.vx-(a.r||0)*(m.z-a.z)-b.vx+(b.r||0)*(m.z-b.z))*m.nx+(a.vz+(a.r||0)*(m.x-a.x)-b.vz-(b.r||0)*(m.x-b.x))*m.nz
 // Contact of a with every car around it. done(partner,contact,own,theirs,closing) hears of a hit
 // with the change of speed on both sides.
 function against(a,h,at,level,done){
  lists[0]=parkedAt(a.x,a.z)
  for(let l=0;l<4;l++){
   const list=lists[l]
   for(let i=0;i<list.length;i++){
    let b=list[i]
    if(b===a||b.disabled||abs(b.x-a.x)>13||abs(b.z-a.z)>13||abs((b.level||0)-level)>1.75||(b.lift||0)>1)continue
    const m=touching(a,b,h);if(!m)continue
    const closing=speedInto(a,b,m)
    if(closing>.35||b.wreck){
     const w=detach(b);b=w
     w.awake=true
     // Slow metal springs back, fast metal folds.
     const e=clamp(.3-closing*.012,.06,.3),hit=collide(a,w,m.nx,m.nz,m.x,m.z,e,.36)
     const own=hit.impulse/a.mass,theirs=hit.impulse/w.mass
     if(hit.closing>1.1&&w.quiet<=0){
      w.quiet=.12
      if(theirs>5)w.dy=max(w.dy,min(1.5,(theirs-5)*.11))
      done?.(m,own,hit.closing)
     }
    }else if(closing>0){
     wall.x=b.x;wall.z=b.z;wall.vx=b.vx||0;wall.vz=b.vz||0;wall.r=0
     collide(a,wall,m.nx,m.nz,m.x,m.z,0,.2)
    }
    // Out of each other, never into a wall.
    if(m.depth>.001){
     const d=min(.12,m.depth+.001),half=b.wreck?d*a.mass/(a.mass+b.mass):0,X=a.x-m.nx*(d-half),Z=a.z-m.nz*(d-half)
     if(!at(X,Z,a.yaw)){a.x=X;a.z=Z}
     if(half&&!b.at(b.x+m.nx*half,b.z+m.nz*half,b.yaw)){b.x+=m.nx*half;b.z+=m.nz*half}
    }
   }
  }
 }
 // The player's car against the others, called by car-physics.js in every step.
 function felt(m,own,closing){player.feel(max(own*1.12,min(closing*.4,2.6)),m.nx,m.nz)}
 function clash(h,b,c){player=c;against(b,h,probe,liftGetter(),felt)}
 const probe=prober(()=>player?.spec||driveSpec('m4'),liftGetter)
 const tyres={along:.42,across:.76,grip:1}
 function move(dt,onRoad){
  for(let i=wrecks.length-1;i>=0;i--){
   const w=wrecks[i]
   if(player)w.node.visible=abs(w.x-player.x)<320&&abs(w.z-player.z)<320
   w.quiet-=dt
   if(!w.awake&&w.lift===0&&w.dy===0&&!w.overV)continue
   const ticks=max(1,ceil(min(dt,.1)*120-1e-6)),h=min(dt,.1)/ticks
   tyres.grip=onRoad&&!onRoad(w.x,w.z)?.72:1;tyres.along=w.left?.55:.42
   for(let n=0;n<ticks&&(w.awake||w.lift>0||w.dy||w.overV);n++){
    const lying=rollStep(w,h);if(lying){const q=1-min(1,h*1.2);w.r*=q}
    if(w.lift>0||w.dy>0){w.dy-=h*9.81;w.lift+=h*w.dy;if(w.lift<=0){w.lift=0;w.dy=w.dy< -1.2?-w.dy*.2:0}}
    else coast(w,h,tyres)
    slide(w,h,w.at,w.struck,.16,.3)
    against(w,h,w.at,w.level)
   }
   w.level=span?.height(w.x,w.z,w.level)||0
   w.tilt=min(.05,abs(w.r)*.02)*(w.r<0?-1:1)
   align(w.node,w.x,w.z,w.yaw,w.level,w)
   w.node.position.y+=w.lift+rollLift(w.over,w.width)
   w.node.rotation.z+=(w.over||0)+w.tilt+w.lift*.12;w.node.rotation.x-=min(.09,w.lift*.5)
  }
 }
 // ---- taking a car ----
 const gap=(b,x,z)=>{
  const dx=x-b.x,dz=z-b.z,k=cos(b.yaw),s=sin(b.yaw)
  return hypot(max(0,abs(dx*k+dz*s)-b.width),max(0,abs(dx*s-dz*k)-b.length))
 }
 // Check the actual driving footprint before offering a seat or preparing a mesh.
 // Parked meshes are centred on the body, driven ones between their axles.
 const footprints=new Map()
 let candidateSpec,candidateLevel
 const candidateProbe=prober(()=>candidateSpec,()=>candidateLevel)
 function clearSeat(b,model){
  let shape=footprints.get(model)
  if(!shape){
   shape={spec:driveSpec(model),shift:hasFleet(model)?fleetSize(model).mid:0}
   footprints.set(model,shape)
  }
  candidateSpec=shape.spec;candidateLevel=b.level||0
  const yaw=b.yaw+(b.back&&!b.wreck?PI:0),shift=b.car?0:shape.shift
  return !candidateProbe(b.x-sin(yaw)*shift,b.z+cos(yaw)*shift,yaw)
 }
 function nearest(x,z,reach=3,level=liftGetter()){
  let best=reach,found=null
  if(!garage)return null
  const look=list=>{for(const b of list){
   if(b.disabled||b.away||abs(b.x-x)>9||abs(b.z-z)>9||abs((b.level||0)-level)>1.75||(b.lift||0)>.05)continue
   if(hypot(b.vx||0,b.vz||0)>4.2)continue
   const model=b.model||b.look?.model
   if(!b.car&&!(b.look&&hasFleet(model)))continue
   const d=gap(b,x,z);if(d<best&&clearSeat(b,model)){best=d;found=b}
  }}
  look(wrecks);look(parkedAt(x,z))
  return found
 }
 // Takes the car out of the street and puts it under the player. Returns where it stands.
 let staged=null,scheduled=false
 function prepare(b){
  if(!garage||!b||b.car||scheduled||staged?.b===b||!globalThis.requestIdleCallback)return
  scheduled=true
  requestIdleCallback(deadline=>{
   scheduled=false
   if(b!==near||b.disabled||b.away||deadline.timeRemaining()<6)return
   const model=b.model||b.look?.model
   if(staged){garage.drop(staged.car);staged=null}
   try{staged={b,model,look:b.look,car:garage.build({model,look:b.look})}}catch{}
  })
 }
 function take(b){
  if(!garage||!b)return null
  let car=b.car,shift=0
  const model=b.model||b.look?.model
  if(!car){
   try{
    if(staged?.b===b&&staged.model===model&&staged.look===b.look){car=staged.car;staged=null}
    else car=garage.build({model,look:b.look})
   }catch(e){console.error('[cars] '+model+' cannot be driven',e);return null}
   // The driver's model turns about the middle between the axles.
   shift=car.mid||0
   if(b.extra||b.wreck)for(const o of (b.extra||b.node).children)if(!o.userData.beam&&o.name!=='Light bar'){const m=o.clone();m.position.z-=shift;car.root.children[0].add(m)}
  }
  const yaw=b.yaw+(b.back&&!b.wreck?PI:0),place={x:b.x-sin(yaw)*shift,z:b.z+cos(yaw)*shift,yaw,level:b.level||0,title:car.title}
  if(b.wreck){
   wrecks.splice(wrecks.indexOf(b),1);scene.remove(b.node)
   if(!b.car)b.node.geometry.dispose()
  }else{
   hide(b)
  }
  place.warm=!!b.actor
  if(car.shadow){car.root.remove(car.shadow);car.shadow=null}
  evict();garage.put(car)
  return place
 }
 // The car in the garage, if any, must not stay in two places.
 function evict(){const old=garage.lift();if(old&&old!==garage.mine())garage.drop(old)}
 // The own car comes back from wherever it was left.
 function own(){
  if(!garage)return
  const mine=garage.mine(),k=wrecks.findIndex(w=>w.car===mine)
  if(k>=0){scene.remove(wrecks[k].node);wrecks.splice(k,1)}
  if(mine.shadow){mine.root.remove(mine.shadow);mine.shadow=null}
  evict();garage.put(mine)
 }
 // The player gets out: the car stays there, solid, and can be taken again.
 function leave(c){
  if(!garage)return null
  const car=garage.lift();if(!car)return null
  const left=wrecks.filter(w=>w.left)
  if(left.length>=LEFT){const old=left.find(w=>w.car!==garage.mine())||left[0];forget(old);wrecks.splice(wrecks.indexOf(old),1)}
  const node=car.root;scene.add(node);node.visible=true
  car.shadow??=shade(node,c.spec.width*1.18,c.spec.length*1.1)
  const w=record({x:c.x,z:c.z,yaw:c.yaw,vx:sin(c.yaw)*c.u+cos(c.yaw)*c.v,vz:-cos(c.yaw)*c.u+sin(c.yaw)*c.v,r:c.r,length:c.spec.length,width:c.spec.width,level:liftGetter(),model:car.key,look:car.look||null,node,car,left:true,bus:car.key==='bus'})
  w.over=c.over||0;w.overV=0
  w.steer=c.steer*.6;w.wheelAngle=c.wheelAngle;w.wheelAngleR=c.wheelAngleR
  car.pose(still(w));align(node,w.x,w.z,w.yaw,w.level,w)
  // Where it stands, also when somebody pushes it later on.
  return {get x(){return w.x},get z(){return w.z},get yaw(){return w.yaw},get lift(){return w.level}}
 }
 function clear(){for(const w of wrecks)forget(w);wrecks.length=0}
 let asked=-1,near=null,ax=0,az=0,clock=0
 // Cheap enough for every frame: the search runs five times a second.
 function hint(x,z){
  if(clock-asked>.2||hypot(x-ax,z-az)>.6){asked=clock;ax=x;az=z;near=nearest(x,z);prepare(near)}
  return near&&!near.disabled?HINT:''
 }
 return {fitOut(c){player=c},wrecks,probe,strike,clash,move(dt,onRoad){clock+=dt;move(dt,onRoad)},detach,nearest,take,own,leave,clear,hint}
}
