// The other players in the town: real bodies of the people of the street, real cars, their
// names above them. The positions come from net-track.js, 150 ms behind on a good line.
import * as T from 'three'
import {meet,collide,body,inertiaOf} from './car-bodies.js'
import {fleetCar,hasFleet} from './fleet.js'
import {ROW} from './player-car.js'
import {driveSpec} from './car-world.js'
import {STATES} from './net-protocol.mjs'
import {bodyId,garment} from './join-cast.js'
import {openLook} from './net-look.js'
const {sin,cos,abs,min,max,hypot,atan2,PI,exp}=Math
const clamp=(v,a,b)=>min(b,max(a,v))
const FIRST=7e6
const CSS=`#netTags{position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:1}
.netTag{position:absolute;left:0;top:0;display:flex;flex-direction:column;align-items:center;gap:3px;will-change:transform;transform-origin:50% 100%;color:#fff;font:600 17px/1 "Bahnschrift SemiCondensed","Bahnschrift","Roboto Condensed","Arial Narrow",sans-serif;font-stretch:condensed;letter-spacing:.035em;text-shadow:0 0 2px #000,0 1px 2px rgba(0,0,0,.95),0 0 7px rgba(0,0,0,.75);white-space:nowrap}
body.cinema #netTags,body.joining #netTags{visibility:hidden}
#room .roomActions [aria-pressed=true]{background:#fff;color:#0d1215}`

export function netPeople({scene,cam,neighbours,net,floor,ground,level=()=>0,align,vehicle=null,wall=null,seen=()=>true,night=()=>0,boxes=[],root=globalThis.document?.body}){
 const point=new T.Vector3()
 const stock=neighbours?.stock,cast=neighbours?.cast,all=new Map(),actors=[]
 let serial=0,clock=0,layer=null
 if(root){
  const css=document.createElement('style');css.textContent=CSS;document.head.append(css)
  layer=document.createElement('div');layer.id='netTags';root.append(layer)
 }
 function dress(o){
  const p=o.peer,list=cast?.people||[]
  const spec=list.find(q=>q.id===bodyId(p.character,p.gender))||list.find(q=>q.female===(p.gender==='f')&&q.role==='town'&&q.age!=='elder')||list[0]
  o.a.body=spec;o.a.female=p.gender==='f';o.a.elder=spec?.age==='elder';o.a.child=false
  if(spec){o.a.dye=garment(spec,p.outfit);o.a.dyeOf=spec.id}
  o.act=null;o.a.act=undefined
 }
 function add(p){
  if(all.has(p.id))return all.get(p.id)
  const a={id:FIRST+serial++,known:'friend',x:0,y:0,z:0,turn:0,anim:0,gait:0,pace:0,speed:1.2,distanceWalked:0,activity:'',manner:'',level:0,width:.35,length:.35,vx:0,vz:0,hidden:true}
  const o={peer:p,a,act:null,car:null,tag:null,shownAt:0,box:null,spin:0,level:0}
  all.set(p.id,o);dress(o)
  if(layer){const t=document.createElement('div');t.className='netTag';t.dataset.peer=p.id;t.hidden=true;const n=document.createElement('span');n.textContent=p.name;t.append(n);layer.append(t);o.tag=t;o.named=p.name}
  return o
 }
 function dropCar(o){
  if(!o.car)return
  const {root,mesh}=o.car;scene.remove(root)
  // Geometry of one car only; materials and the shared shape of the fleet stay.
  if(!mesh)root.traverse(q=>{if(q.isMesh&&q.userData.own!==false)q.geometry.dispose()})
  o.car=null;o.box=null
 }
 // The car of another player: complete, with wheels that turn and lamps.
 function carOf(o){
  const c=o.peer.car,want=c?c.id+c.m:''
  if(o.car&&o.car.want===want)return o.car
  dropCar(o)
  if(!c)return null
  let root=null,pose=null,mesh=false
  try{
   const row=ROW.find(r=>r[2]===c.m),build=vehicle?.userData.build
   if(c.l&&build&&hasFleet(c.m)){const car=build({model:c.m,look:openLook(c.l,c.m)});root=car.root;pose=q=>car.pose(q)}
   else if(row){const car=row[1]();root=car.root;pose=q=>car.pose(q)}
  }catch(e){console.error('[net] car '+c.m,e)}
  if(!root)try{root=fleetCar(hasFleet(c.m)?c.m:'golf4',0,openLook(c.l,c.m)||undefined);mesh=true}catch{return null}
  root.name='Auto igrača';root.visible=true;scene.add(root)
  const spec=driveSpec(hasFleet(c.m)||c.m==='m4'?c.m:'m4')
  const size={length:spec.length||2.3,width:spec.width||1,height:spec.height||1.45,mass:spec.mass||1450}
  return o.car={want,root,pose,mesh,model:c.m,size,state:{steer:0,wheelAngle:0,wheelAngleR:0,pitch:0,roll:0,heave:0,twist:0,braking:false,gear:1,handbrake:0}}
 }
 function remove(p){const o=all.get(p.id);if(!o)return;dropCar(o);if(o.arm)scene.remove(o.arm);o.tag?.remove();all.delete(p.id)}
 for(const p of net.peers.values())add(p)
 net.on('joined',add);net.on('car',p=>{if(!all.has(p.id))add(p)});net.on('left',remove);net.on('changed',p=>{const o=all.get(p.id);if(o)dress(o)})
 const head=new T.Vector3()
 function tick(dt,me){
  clock+=dt;actors.length=0;boxes.length=0
  const now=net.now()
  for(let pass=0;pass<2;pass++)for(const o of all.values()){
   if(!!o.peer.driver!==!!pass)continue
   const {peer:p,a}=o;if(!p.track.last()){a.hidden=true;if(o.tag)o.tag.hidden=true;continue}
   const s=p.track.read(now,dt),state=STATES[s.state]||'idle',driving=state==='drive'&&!!p.car,away=hypot(s.x-me.x,s.z-me.z)
   if(o.tag&&o.named!==p.name){o.tag.firstChild.textContent=p.name;o.named=p.name}
   let top=0
   const driver=p.driver===net.id?vehicle:all.get(p.driver)?.car?.root
   const passenger=p.driver&&driver?.visible
   if(p.driver||driving&&away<700){
    const c=p.driver?null:carOf(o);a.hidden=true
    if(c){
     // Height: the bridge or the street below it, as the other one says.
     const g=ground(s.x,s.z);o.level=s.y>-90&&s.y-g>1.3?s.y-g:level(s.x,s.z,s.yaw)
     align(c.root,s.x,s.z,s.yaw,o.level,{car:true,model:hasFleet(c.model)?c.model:'m4'})
     const along=s.vx*sin(s.yaw)-s.vz*cos(s.yaw),q=c.state;o.spin+=along*dt/.33;o.spin%=2*PI*64
     Object.assign(q,{steer:s.steer,wheelAngle:o.spin,wheelAngleR:o.spin,roll:s.roll,pitch:s.pitch,braking:!!(s.lamps&1)})
     c.root.userData.night=night();c.root.visible=away<420;if(c.root.visible)c.pose?.(q)
     o.box=o.box||{remote:true};Object.assign(o.box,{x:s.x,z:s.z,yaw:s.yaw,vx:s.vx,vz:s.vz,r:-s.turn,level:o.level,length:c.size.length,width:c.size.width,mass:c.size.mass,bus:c.model==='bus',model:c.model,id:p.id,speed:along,disabled:false})
     boxes.push(o.box);top=c.root.position.y+1.95
     a.x=s.x;a.z=s.z;a.y=c.root.position.y;a.turn=s.yaw
    }
    if(passenger||c){
     const root=passenger?driver:c.root,w=passenger?all.get(p.driver)?.car?.size.width||.92:c.size.width
     const bus=passenger?(p.driver===net.id?vehicle?.userData?.bus:all.get(p.driver)?.box?.bus):o.box?.bus
     point.set((passenger?1:-1)*w*.4,bus?.63:.035,bus?-3.9:.14);root.localToWorld(point)
     Object.assign(a,{x:point.x,y:point.y,z:point.z,fixedY:point.y,turn:-root.rotation.y,activity:'sit',seatBlend:1,known:'seated',act:null,pace:0,hidden:false})
     if(away<42)actors.push(a)
     if(passenger)top=point.y+1.63
    }
   }else{
    a.fixedY=undefined
    if(o.car&&!p.car)dropCar(o);else if(o.car)o.car.root.visible=false
    if(o.oldY!==undefined&&dt>0&&!s.jumped)o.vy=(o.vy||0)+((s.y-o.oldY)/dt-(o.vy||0))*(1-exp(-dt*12));o.oldY=s.y
    const under=floor(s.x,s.z),y=s.y<-90||abs(s.y-under)<.3?under:s.y
    const moved=s.jumped||a.hidden?0:hypot(s.x-a.x,s.z-a.z),v=hypot(s.vx,s.vz)
    if(s.jumped||a.hidden){a.distanceWalked+=0;o.fresh=true}
    a.x=s.x;a.z=s.z;a.turn=s.yaw
    a.y=o.fresh?y:a.y+(y-a.y)*(1-exp(-dt*22));a.vx=s.vx;a.vz=s.vz
    a.distanceWalked+=moved;a.speed=max(.5,v);a.pace=v>.12?1:0;a.gait=clamp(a.gait+(a.pace-a.gait)*dt*8,0,1)
    o.fresh=false
    a.activity='';a.seatBlend=0;a.speaking=state==='talk';a.known='friend';a.hidden=false
    if(away<240&&seen(a))actors.push(a)
    top=a.y+1.98
   }
   if(!o.tag)continue
   const show=away<95&&top&&!me.hidden
   if(show){
    head.set(a.x,top,a.z).project(cam)
    if(head.z<1&&head.z>-1&&abs(head.x)<1.05&&abs(head.y)<1.05){
     const k=clamp(1.12-away*.0062,.6,1),x=(head.x+1)*innerWidth/2,Y=(1-head.y)*innerHeight/2
     o.tag.style.transform=`translate(${x.toFixed(1)}px,${Y.toFixed(1)}px) translate(-50%,-100%) scale(${k.toFixed(3)})`
     o.tag.style.opacity=p.lostAt?'.35':String(clamp((95-away)/22,0,1).toFixed(2))
     o.tag.hidden=false;continue
    }
   }
   o.tag.hidden=true
  }
 }
 // ---- the player's own car against the cars of the others (car-physics.js, once a step) ----
 const box=body({mass:1400,k2:1})
 function clash(h,b,car,lift=0){
  for(const q of boxes){
   if(abs(q.x-b.x)>11||abs(q.z-b.z)>11||abs(q.level-lift)>1.75)continue
   Object.assign(box,{x:q.x,z:q.z,yaw:q.yaw,vx:q.vx,vz:q.vz,r:q.r,mass:q.mass,k2:inertiaOf(q.length,q.width),length:q.length,width:q.width})
   const m=meet(b,box);if(!m.hit)continue
   const {nx,nz,x,z,depth}=m,into=(b.vx-(b.r||0)*(z-b.z)-q.vx)*nx+(b.vz+(b.r||0)*(x-b.x)-q.vz)*nz
   if(into>0){
    // Each side works out its own part of the hit: here only the own car changes its way.
    const e=clamp(.3-into*.012,.06,.3),hit=collide(b,box,nx,nz,x,z,e,.36),dv=hit.impulse/b.mass
    if(into>1.1)car.feel?.(max(dv*1.12,min(into*.4,2.6)),nx,nz)
   }
   const d=min(.2,depth+.001);b.x-=nx*d;b.z-=nz*d
  }
 }
 return {tick,actors,boxes,clash,all,
  at:id=>{const o=all.get(id);return o&&o.peer.track.last()?{x:o.a.x,y:o.a.y,z:o.a.z,yaw:o.a.turn,driving:!!o.box&&boxes.includes(o.box),name:o.peer.name}:null},
  near:(x,z,lift=0)=>{for(const b of boxes){if(abs(b.x-x)>7||abs(b.z-z)>7||abs(b.level-lift)>1.55)continue;const dx=x-b.x,dz=z-b.z,k=cos(b.yaw),s=sin(b.yaw);if(abs(dx*k+dz*s)<b.width+.55&&abs(dx*s-dz*k)<b.length+.55)return true}return false},
  clear(){for(const o of [...all.values()])remove(o.peer)}}
}
