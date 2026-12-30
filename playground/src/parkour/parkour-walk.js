// Vaulting, running up a wall, hanging, climbing the front of a house, walking on roofs and coming
// down again. Lies around the plain walking (motion.mjs): that one knows ground, air and heights,
// this one decides what Space means here and moves the body while hands hold something.
//   const p=createParkour({motion,ground,base,indoors,footprint,cars})
//   p.step(dt,s,input,blocked,travel)   instead of motion.step, on foot only
//   p.now                               what the body does, for parkour-pose.js
// ground: parkour-ground.js · base(x,z): the height that is walked on without any of this ·
// indoors(x,z): inside the outline of a closed house · No three and no DOM (test-parkour.mjs).
const {sin,cos,abs,min,max,hypot,atan2,sqrt,PI}=Math
const clamp=(v,a,b)=>v<a?a:v>b?b:v,soft=t=>t*t*(3-2*t),mix=(a,b,t)=>a+(b-a)*t
export const wrap=a=>atan2(sin(a),cos(a))
// How far below the hands the soles are, and how far the middle of the body is from the wall.
export const HANG=1.98,OFF=.36
// Speed at the landing: from here on it is felt, rolled off, hurts, throws him down. 21 m/s2 of fall.
export const FALL={soft:8.6,roll:10.4,hurt:15.8,limp:19}
export function createParkour({motion,ground:G,base,indoors=()=>false,cars=()=>[],carHeight=()=>0,unsafeLanding=()=>false,event=()=>{}}){
 let buffered=0,act=null,was=false,roll=0,rollX=0,rollZ=0,landed=null,time=0,since=9,quiet=0,seen=0,lastLeaps=0
 let safeX,safeZ
 const now={kind:'',t:0,time:0,x:0,y:0,z:0,turn:0,dur:1,v:0}
 const top=(x,z,y)=>{const b=base(x,z),f=G.surface(x,z,y);return f&&f.y>b?f.y:b}
 // Room for a body whose soles are at y.
 const clear=(x,z,y,r=.2)=>{if(G.close(x,z,y+.5,y+1.6,r))return false;const h=G.roof(x,z,y+.5);return h===null||h>y+1.45}
 const inCar=(x,z,y)=>{for(const c of cars(x,z)){if(c.own)continue;const S=sin(c.yaw),C=cos(c.yaw),u=(x-c.x)*S-(z-c.z)*C,v=(x-c.x)*C+(z-c.z)*S;if(abs(u)<c.hl+.25&&abs(v)<c.hw+.25&&y<(c.y||0)+carHeight(c,clamp(u,-c.hl,c.hl))-.16)return true}return false}

 // ---- edges of a wall ----
 // p: a place on the wall, n: away from it. Everything there between lo and hi that fingers can hold,
 // from below: {y,x,z,nx,nz,stand,over,depth}. stand: he can get up on it, over: he can cross it.
 function edges(px,pz,nx,nz,lo,hi){
  const found=[]
  for(const q of [-.1,-.04,.03,.1,.2,.32])for(const y of G.levels(px-nx*q,pz-nz*q,lo,hi)){
   const old=found.find(e=>abs(e.y-y)<.1+.9*(q-e.q));if(old){old.y=max(old.y,min(y,old.y+.04));continue}
   found.push({y,q,x:px-nx*q,z:pz-nz*q,nx,nz,stand:false,over:null,depth:0})
  }
  const out=[]
  for(const e of found.sort((a,b)=>a.y-b.y)){
   // The fingers lie at its front, wherever that is.
   for(let k=0;k<9;k++){const l=G.levels(e.x+nx*.03,e.z+nz*.03,e.y-.06,e.y+.05);if(!l.length)break;e.x+=nx*.03;e.z+=nz*.03;e.y=l.at(-1)}
   // Something goes straight on upwards here: no edge.
   const r=G.ray(e.x+nx*.2,e.y+.1,e.z+nz*.2,-nx,-nz,.5);if(r&&r.d<.25)continue
   judge(e);out.push(e)
  }
  return out
 }
 function judge(e){
  const {x,y,z,nx,nz}=e
  let q=.08;for(;q<1.5;q+=.12){const s=G.surface(x-nx*q,z-nz*q,y+.12+q*.85);if(!s||s.y<y-.14-q*.12)break}
  e.depth=q
  const open=!G.ray(x+nx*.3,y+.55,z+nz*.3,-nx,-nz,.95)&&!G.ray(x+nx*.3,y+1.25,z+nz*.3,-nx,-nz,.95)
  if(!open)return e
  if(q>=.44){const X=x-nx*.38,Z=z-nz*.38,Y=top(X,Z,y+.6),s=G.surface(X,Z,y+.6);if(s&&s.ny>.55&&Y>y-.3&&clear(X,Z,Y)&&!unsafeLanding(X,Z,Y)){e.stand=true;e.to={x:X,y:Y,z:Z}}}
  if(q<1.3){
   const d=q+.46,X=x-nx*d,Z=z-nz*d,Y=top(X,Z,y+.25);if(clear(X,Z,Y)&&clear(X,Z,max(Y,y-.4))&&!(indoors(X,Z)&&Y<=base(X,Z)+.1)&&!inCar(X,Z,Y)&&!unsafeLanding(X,Z,Y))e.over={x:X,y:Y,z:Z}
  }
  return e
 }
 // Plan a corridor once on takeoff. The runner travels along his approach
 // vector even when the wall is oblique. Reserve space for both shoes and
 // the first part of the run-out. A rail over a void is not a vault.
 function vaultTo(e,x,y,z,dx,dz,speed){
  const dot=-(e.nx*dx+e.nz*dz)
  if(dot<.64||e.depth>1.04)return null
  const approach=((x-e.x)*e.nx+(z-e.z)*e.nz)/dot
  if(approach<.02||approach>2.18)return null
  const across=e.depth/dot,far=approach+across
  if(across>1.18)return null
  const head=max(y+.12,e.y-.6)+1.63
  // The top of the obstacle must have room for the tucked knees and torso.
  if(G.close(e.x+dx*across*.5,e.z+dz*across*.5,e.y+.12,head,.26))return null
  for(const u of [-.19,.19]){
   if(G.ray(x+dz*u,e.y+.32,z-dx*u,dx,dz,far+.32))return null
   if(G.ray(x+dz*u,head-.12,z-dx*u,dx,dz,far+.32))return null
  }
  const run=clamp((speed-1.5)/5.7,0,1)
  for(const beyond of [.57+.61*run,.47]){
   const d=far+beyond,X=x+dx*d,Z=z+dz*d,Y=top(X,Z,e.y+.1)
   if(Y<y-1.1||Y>e.y+.1||!clear(X,Z,Y,.28)||unsafeLanding(X,Z,Y)||inCar(X,Z,Y))continue
   if(indoors(X,Z)&&Y<=base(X,Z)+.1)continue
   // No secondary fence, low ceiling or narrow footing behind the wall.
   if(G.close(X,Z,Y+.13,Y+1.78,.22)||G.ray(x+dx*far,Y+.48,z+dz*far,dx,dz,beyond+.18))continue
   if(abs(top(X+dz*.15,Z-dx*.15,Y+.3)-Y)>.25||abs(top(X-dz*.15,Z+dx*.15,Y+.3)-Y)>.25)continue
   if(abs(top(X+dx*.3,Z+dz*.3,Y+.35)-Y)>.44)continue
   return {x:X,y:Y,z:Z}
  }
  return null
 }
 // The edge of an eave or a balcony above and outside of the hands.
 function eave(h){
  for(let q=1.45;q>.12;q-=.09){
   const x=h.x+h.nx*q,z=h.z+h.nz*q,l=G.levels(x,z,h.y-.25,h.y+1.75);if(!l.length)continue
   const y=l.at(-1);if(y>h.y+1.75)continue
   const e=judge({x:x-h.nx*.02,y,z:z-h.nz*.02,nx:h.nx,nz:h.nz,stand:false,over:null,depth:0,out:q})
   return e.stand||e.over?e:null
  }
  return null
 }
 // A wall at this height in front of a place that lies off it?
 const wallAt=(x,z,y,nx,nz,reach=1.5)=>{const r=G.ray(x+nx*.5,y,z+nz*.5,-nx,-nz,reach);return r&&-(r.nx*-nx+r.nz*-nz)>.5?{x:x+nx*(.5-r.d),z:z+nz*(.5-r.d),nx:r.nx,nz:r.nz,kind:r.kind}:null}

 // ---- what Space means here ----
 // from: {x,z,y,dx,dz,speed,air,run,wish}. Pure: asks only the ground.
 function decide({x,z,y,dx,dz,speed=0,air=false,wish=true}){
  if(!G.ready&&!cars(x,z).length)return null
  const reach=air?.8:1.3+min(.75,speed*.13)
  let hit=null
  for(const h of air?[.4,.9,1.4,1.9,2.25]:[.3,.5,.75,1,1.4,1.8,2.2,2.6,3,3.4]){if(h>2.3&&hit)break;const r=G.ray(x,y+h,z,dx,dz,reach);if(r&&(!hit||r.d<hit.d-.03)&&-(r.nx*dx+r.nz*dz)>.4)hit={...r,h}}
  if(!hit)return !air&&wish?lower({x,z,y,dx,dz,speed}):null
  const px=x+dx*hit.d,pz=z+dz*hit.d,{nx,nz}=hit,list=edges(px,pz,nx,nz,y+.28,y+3.9)
  const plan=(kind,e,o={})=>({kind,edge:e,nx,nz,...o})
  // One movement is enough: over it or up on it.
  for(const e of list){
   const h=e.y-y
   if(h<=1.36&&!air){
    if(e.over&&(!e.stand||e.depth<.5||speed>3)){
     const to=vaultTo(e,x,y,z,dx,dz,speed)
     if(to)return plan('vault',e,{to})
    }
    if(e.stand)return plan(h<.55?'step':'mantle',e,{to:e.to})
    // A window sill can still have an accessible upper ledge.
    continue
   }
   else if(h<=(air?2.35:2.6)&&h>.3){if(e.stand)return plan('mantle',e,{to:e.to});if(e.over&&e.over.y>y-3.6)return plan('mantle',e,{to:e.over,cross:true})}
  }
  if(hit.kind===9||hit.kind===1&&!list.length)return null
  // Under a ceiling or a porch nobody runs up the wall.
  const cover=G.roof(x,z,y+1.2);if(cover!==null&&cover<y+3.3)return null
  // Too high for that: up the wall in two steps, to an edge or to whatever is there to hold.
  const most=air?2.4:3.85,holds=list.filter(e=>e.y-y>1.35&&e.y-y<=most&&!lid(e,y+1.4))
  const best=holds.filter(e=>e.stand||e.over).at(-1)||holds.at(-1)
  if(best)return plan('catch',best,{run:best.y-y>2.45&&!air})
  // Nothing sticks out of this wall: joints and frames at the height of a window will do.
  if(hit.kind===0||hit.kind===3)for(const k of air?[1.95]:[2.75,3.1,3.4,2.4]){const at=y+k,w=wallAt(px,pz,at,nx,nz,.9),v=w&&(k>2.8||wallAt(px,pz,at-.9,nx,nz,.9));if(v)return plan('catch',{y:at,x:w.x,z:w.z,nx:w.nx,nz:w.nz,plain:true},{run:!air})}
  return null
 }
 // At the edge of a roof, slowly: turn round and hang from it.
 function lower({x,z,y,dx,dz,speed}){
  if(speed>2.6)return null
  let q=0;while(q<1&&top(x+dx*q,z+dz*q,y+.4)>y-1.9)q+=.06
  if(q>=1||q<.05)return null
  const ex=x+dx*q,ez=z+dz*q
  // Away from the roof: the middle of all directions in which there is nothing underfoot.
  let nx=0,nz=0;for(let k=0;k<16;k++){const a=k*PI/8;if(top(ex+sin(a)*.3,ez-cos(a)*.3,y+.4)<y-1.9){nx+=sin(a);nz-=cos(a)}}
  const m=hypot(nx,nz);if(m<.3)return null;nx/=m;nz/=m
  let k=0;while(k<.5&&top(ex-nx*k,ez-nz*k,y+.4)<=y-1.9)k+=.03
  const X=ex-nx*(k+.02),Z=ez-nz*(k+.02),Y=top(X,Z,y+.4)
  if(Y<y-1||Y-base(ex+nx*.5,ez+nz*.5)<2.5||G.close(X+nx*OFF,Z+nz*OFF,Y-1.3,Y-.3,.14))return null
  return {kind:'lower',edge:{x:X,y:Y,z:Z,nx,nz},nx,nz}
 }

 // ---- on the wall ----
 const seat=h=>({x:h.x+h.nx*OFF,y:h.y-HANG,z:h.z+h.nz*OFF})
 const fits=h=>{const b=seat(h);return !G.close(b.x,b.z,b.y+.75,b.y+1.65,.13)}
 // Something hangs out over the way of the hands: there is no going straight up.
 const lid=(e,from)=>{const r=G.roof(e.x+e.nx*.3,e.z+e.nz*.3,from-.25);return r!==null&&r<e.y+.1}
 function above(h){
  let best=null
  if(!h.plain){if(h.stand===undefined)judge(h);if(h.stand||h.over)return {kind:'mantle',edge:h,to:h.stand?h.to:h.over,cross:!h.stand}}
  const X=-h.nz,Z=h.nx
  for(const o of [0,.35,-.35,.7,-.7]){
   const w=wallAt(h.x-X*o,h.z-Z*o,h.y+.06,h.nx,h.nz,1.1)||{x:h.x-X*o,z:h.z-Z*o,nx:h.nx,nz:h.nz},list=edges(w.x,w.z,w.nx,w.nz,h.y+.22,h.y+1.62)
   // A wall a little farther back behind the edge that is held now.
   const deep=wallAt(h.x-X*o,h.z-Z*o,h.y+.6,h.nx,h.nz,1.1);if(deep&&hypot(deep.x-w.x,deep.z-w.z)>.06)list.push(...edges(deep.x,deep.z,deep.nx,deep.nz,h.y+.22,h.y+1.62))
   const go=list.find(e=>e.stand&&e.y-h.y<1.5);if(go&&!o)return {kind:'mantle',edge:go,to:go.to}
   for(const e of list){const b=(e.stand?2:0)+min(1.15,e.y-h.y)-abs(o)*1.2-(e.y-h.y>1.3?.5:0);if((!best||b>best.b)&&fits(e)&&!lid(e,h.y))best={b,e}}
   if(!o&&best)break
  }
  const over=eave(h)
  if(over&&(!best||over.y<best.e.y+.3)){const b={x:h.x+h.nx*OFF,z:h.z+h.nz*OFF},r=G.roof(b.x,b.z,h.y-.3);if(r!==null&&r<h.y+1.75||over.out>.2&&!best)return {kind:'mantle',edge:over,to:over.stand?over.to:over.over,cross:!over.stand,round:true}}
  if(best)return {kind:'move',edge:best.e}
  const y=h.y+.82,w=wallAt(h.x,h.z,y,h.nx,h.nz,1),v=w&&wallAt(h.x,h.z,y-.4,h.nx,h.nz,1),e=w&&{y,x:w.x,z:w.z,nx:w.nx,nz:w.nz,plain:true}
  return e&&v&&fits(e)&&!lid(e,h.y)?{kind:'move',edge:e}:null
 }
 function below(h){
  const foot=h.y-HANG,b=seat(h),floor=top(b.x,b.z,foot+.6)
  if(foot-floor<.95)return {kind:'drop'}
  for(const y of [h.y-.85,h.y-1.15,h.y-.55]){
   const w=wallAt(h.x,h.z,y-.06,h.nx,h.nz,1.7);if(!w)continue
   const e=edges(w.x,w.z,w.nx,w.nz,h.y-1.5,h.y-.4).filter(fits).sort((p,q)=>abs(p.y-h.y+.9)-abs(q.y-h.y+.9))[0]||{y,x:w.x,z:w.z,nx:w.nx,nz:w.nz,plain:true}
   if(fits(e))return {kind:'move',edge:e}
  }
  return foot-floor<3.6?{kind:'drop'}:null
 }
 function beside(h,way){
  const X=-h.nz*-way,Z=h.nx*-way
  for(const o of [.55,.35]){
   const x=h.x+X*o,z=h.z+Z*o,w=wallAt(x,z,h.y-.07,h.nx,h.nz,1.1);if(!w)continue
   const e=edges(w.x,w.z,w.nx,w.nz,h.y-.34,h.y+.4).sort((p,q)=>abs(p.y-h.y)-abs(q.y-h.y))[0]||{y:h.y,x:w.x,z:w.z,nx:w.nx,nz:w.nz,plain:true}
   if(fits(e))return {kind:'move',edge:e,side:way}
  }
  return null
 }

 // ---- carrying it out ----
 const facing=(nx,nz)=>atan2(-nx,nz)
 function begin(p,s,speed=0){
  const from={x:s.x,y:motion.feet??base(s.x,s.z),z:s.z},turn=facing(p.edge.nx??p.nx,p.edge.nz??p.nz),h=p.edge.y-from.y
  act={...p,from,turn,turnFrom:now.kind&&since<.3?now.turn:s.yaw,t:0,speed,side:act?.side?-act.side:1,height:h}
  const k=act.kind
  if(k==='vault'){
   const dx=p.to.x-s.x,dz=p.to.z-s.z,d=hypot(dx,dz),fast=clamp(speed/7.2,0,1)
   act.dur=clamp(d/max(3.15,speed),.42+.06*max(0,h-.8),.76)
   act.turn=atan2(dx,-dz)
   // Hermite travel matches approach speed and exit speed, without a
   // dead frame on the edge or the landing. Keep the curve monotone.
   const mean=d/act.dur
   act.entry=clamp(speed/mean,.22,1.46)
   act.exit=clamp(max(1.7,speed*(.93-.075*max(0,h-.8)))/mean,.48,1.46)
   act.out=mean*act.exit
   const edge=((p.edge.x-s.x)*dx+(p.edge.z-s.z)*dz)/(d*d)
   let lo=0,hi=1
   for(let i=0;i<9;i++){const t=(lo+hi)*.5;if(progress(act,t)<edge)lo=t;else hi=t}
   act.contact=(lo+hi)*.5
   act.apex=clamp(act.contact+.035,.32,.64)
   act.peak=max(from.y+.12+fast*.045,p.edge.y-.6,p.to.y+.09)
  }
  else if(k==='step')act.dur=clamp(hypot(p.to.x-s.x,p.to.z-s.z)/max(2.5,speed),.27,.52)
  else if(k==='mantle')act.dur=p.held?.78:h<1.4?.62:.92
  else if(k==='catch')act.dur=p.run?.56:.3
  else if(k==='lower')act.dur=.85
  if(k==='catch'||k==='lower')act.to=seat(p.edge)
  if(k==='mantle'&&p.cross){act.to={...p.to,y:max(p.to.y,p.edge.y-.55)};act.free=p.to.y<act.to.y-.05}
  if(k==='vault'&&p.to.y<p.edge.y-1.15){act.to={...p.to,y:p.edge.y-1.05};act.free=true}
  event({kind:k,x:s.x,y:from.y,z:s.z})
 }
 // The wall in front of the shoes, or nothing: then the legs hang.
 const brace=e=>{const b=seat(e),r=G.ray(b.x,b.y+.36,b.z,-e.nx,-e.nz,.62);return r?r.d:0}
 const holdOn=(edge,side=1)=>{act={kind:'hang',edge,brace:brace(edge),t:0,dur:1e9,side,turn:facing(edge.nx,edge.nz),still:0}}
 function letGo(s,o={}){act=null;landed=null;now.kind='air';now.t=now.time=since=0;motion.put(o.y??now.y,{on:false,high:true,...o})}
 function place(s,x,y,z){s.x=now.x=x;now.y=y;s.z=now.z=z}
 const progress=(a,t)=>t+t*(1-t)*((a.entry-1)*(1-t)+(1-a.exit)*t)
 function perform(dt,s,input,press){
  const a=act;a.t+=dt;const t=min(1,a.t/a.dur);let done=t>=1
  now.kind=a.kind;now.t=t;now.time=a.t;now.dur=a.dur;now.turn=a.turn;now.edge=a.edge;now.side=a.side;now.height=a.height;now.run=a.run;now.to=a.to;now.brace=a.brace||0;now.way=a.way||0;now.cross=a.cross;now.round=a.round
  const {from:f,edge:e,to:g}=a
  now.speed=a.speed||0;now.from=f;now.contact=a.contact
  if(a.kind==='vault'){
   const u=progress(a,t)
   const y=t<a.apex?mix(a.peak,f.y,(1-t/a.apex)**2):mix(a.peak,g.y,((t-a.apex)/(1-a.apex))**2)
   place(s,mix(f.x,g.x,u),y,mix(f.z,g.z,u));now.turn=turnTo(a,t*3)
  }else if(a.kind==='step'){
   const u=mix(soft(t),t,clamp(a.speed/4,.24,1))
   place(s,mix(f.x,g.x,u),mix(f.y,g.y,soft(min(1,t*1.35))),mix(f.z,g.z,u));now.turn=turnTo(a,t*3)
  }else if(a.kind==='mantle'){
   // Up along the wall, and only above the edge forward over it.
   const out=a.round?.4:.34,wx=e.x+e.nx*out,wz=e.z+e.nz*out,near=soft(min(1,t/.3)),rise=soft(clamp(t/.7,0,1)),go=soft(clamp((t-.52)/.48,0,1)),peak=g.y>=e.y-.3?g.y:e.y-.12
   place(s,mix(mix(f.x,wx,near),g.x,go),t<.72?mix(f.y,max(f.y,peak-.16),rise):mix(max(f.y,peak-.16),g.y,soft((t-.72)/.28)),mix(mix(f.z,wz,near),g.z,go));now.turn=turnTo(a,t*3)
  }else if(a.kind==='catch'){
   const u=a.run?soft(min(1,t/.42)):soft(t),y=a.run?mix(f.y,g.y,t<.18?t*.6:mix(.108,1,sin((t-.18)/.82*PI/2))):mix(f.y,g.y,sin(t*PI/2))
   place(s,mix(f.x,g.x,u),y,mix(f.z,g.z,u));now.turn=turnTo(a,t*3)
  }else if(a.kind==='lower'){
   const u=soft(clamp(t/.55,0,1)),w=soft(clamp((t-.38)/.62,0,1));place(s,mix(f.x,g.x,u),mix(f.y,g.y,w),mix(f.z,g.z,u))
   // Turns with his back to the drop.
   now.turn=wrap(a.turnFrom+wrap(a.turn-a.turnFrom)*soft(min(1,t/.5)))
  }else if(a.kind==='move'){
   const p=seat(a.old),q=seat(e),u=soft(t);place(s,mix(p.x,q.x,u),mix(p.y,q.y,u),mix(p.z,q.z,u));now.old=a.old;now.turn=wrap(a.turnFrom+wrap(a.turn-a.turnFrom)*u)
  }else{
   const p=seat(e);place(s,p.x,p.y,p.z);done=false
   // Seen from the front, left and right change places.
   const up=input.forward||0,side=(input.side||0)*(cos(wrap(s.yaw-a.turn))<-.2?-1:1)
   a.still=up||side?0:a.still+dt
   if(press&&up<-.3){// Off the wall with a kick, to whatever is behind.
    event({kind:'jump'});letGo(s,{up:5,vx:e.nx*4.4,vz:e.nz*4.4,twice:true});now.turn=a.turn;return true}
   const next=press||up>.35?above(e):up<-.35?below(e):abs(side)>.35?beside(e,side>0?1:-1):null
   if(next?.kind==='drop'){letGo(s);return true}
   if(next){
    if(next.kind==='mantle')begin({...next,nx:next.edge.nx,nz:next.edge.nz,held:true},s)
    else{const d=hypot(next.edge.x-e.x,next.edge.y-e.y,next.edge.z-e.z);act={kind:'move',old:e,edge:next.edge,brace:min(brace(e),brace(next.edge)),t:0,dur:clamp(.2+d*.26,.3,.6)*(press?.72:1),side:-(a.side||1),way:next.side||0,turnFrom:a.turn,turn:facing(next.edge.nx,next.edge.nz)};event({kind:'grip',x:s.x,y:now.y,z:s.z})}
   }
  }
  motion.put(now.y,{on:true,high:true})
  if(done){
   if(a.kind==='catch'||a.kind==='lower'||a.kind==='move'){
    holdOn(e,a.side)
   }else{
    const d=hypot(g.x-f.x,g.z-f.z)||1
    const v=a.kind==='vault'?a.out:a.kind==='step'?min(a.speed,d/a.dur):a.cross?1.2:0
    act=null;since=0;now.kind=a.free?'air':'land';now.t=now.time=0;now.speed=v
    now.v=a.kind==='vault'?clamp(2*(a.peak-g.y)/((1-a.apex)*a.dur),2,10):3
    landed=a.free?null:{t:0,v:now.v};quiet=.12
    motion.put(g.y,{on:!a.free,high:a.free||g.y>base(g.x,g.z)+.12,vx:(g.x-f.x)/d*v,vz:(g.z-f.z)/d*v,twice:true})
    if(!a.free)event({kind:'step'})
   }
  }
  return true
 }
 const turnTo=(a,t)=>wrap(a.turnFrom+wrap(a.turn-a.turnFrom)*soft(min(1,t)))

 function step(dt,s,input,blocked,travel){
  dt=clamp(+dt||0,0,.08);if(!dt)return false
  time+=dt;since+=dt;quiet-=dt;G.update(s.x,s.z)
  if(motion.feet===null&&(act||was||landed||roll>0||lastLeaps||safeX!==undefined))reset()
  if(!act&&!motion.high){safeX=s.x;safeZ=s.z}
  const press=!!input.jump&&!was;was=!!input.jump
  buffered=press?.14:max(0,buffered-dt)
  if(act){
   // The view may still turn by the keys; mouse and touch turn it elsewhere.
   s.yaw=wrap(s.yaw+(input.turn||0)*2*dt);s.pitch=clamp(s.pitch+(input.tilt||0)*1.4*dt,-1.45,1.45)
   perform(dt,s,input,press);s.alt=motion.eye-travel(s.x,s.z);return true
  }
  const f=clamp(input.forward||0,-1,1),r=clamp(input.side||0,-1,1),m=hypot(f,r),S=sin(s.yaw),C=cos(s.yaw)
  let dx=m>.1?(r*C+f*S)/m:S,dz=m>.1?(r*S-f*C)/m:-C
  const Y=motion.feet??base(s.x,s.z),speed=hypot(motion.vx||0,motion.vz||0),air=motion.feet!==null&&!motion.grounded
  // Space against something, or an edge that comes by in the air while Space is held or he pushes on.
  const request=press||buffered>0&&!air&&m>.1
  if(quiet<=0&&roll<=0&&(request||air&&(input.jump||m>.1)&&motion.fall<3.4&&(seen=(seen+1)%3)===0)){
   const tryEdge=(u,v)=>decide({x:s.x,z:s.z,y:Y,dx:u,dz:v,speed,air,wish:m>.1})
   let plan=tryEdge(dx,dz)
   if(!plan&&request&&m>.1&&G.ready){
    // Near the end of a wall, allow a small aim error. Never snap to a drop.
    for(const sign of [1,-1]){
     const p=tryEdge(dx*.98480775-dz*.17364818*sign,dz*.98480775+dx*.17364818*sign)
     if(p&&p.kind!=='lower'&&p.kind!=='drop'){plan=p;break}
    }
   }
   if(plan&&(request||plan.kind!=='catch'||!plan.edge.plain||input.jump)){
    buffered=0;landed=null;begin(plan,s,speed)
    perform(dt,s,input,false);s.alt=motion.eye-travel(s.x,s.z);return true
   }
  }
  if(roll>0){roll-=dt;input={...input,forward:rollX*S-rollZ*C,side:rollX*C+rollZ*S,run:true,jump:false}}
  const x0=s.x,z0=s.z
  let stuck,inFence,inWall
  const no=(x,z,y,high)=>{
   if(!high){
    // Came down close to a wall: away from it is always possible.
    if(blocked(x,z,y)){
     stuck??=blocked(x0,z0,Y)&&!indoors(x0,z0)
     if(!stuck)return true
     return indoors(x,z)||G.close(x,z,y+.45,y+1.6,.22)||inCar(x,z,y)&&!inCar(x0,z0,y)
    }
    return G.fence(x,z,y)&&!(inFence??=G.fence(x0,z0,Y))
   }
   if(abs(x)>3999||abs(z)>2999||inCar(x,z,y)&&!inCar(x0,z0,y))return true
   if(G.close(x,z,y+.45,y+1.7,.26)){if(!(inWall??=G.close(x0,z0,Y+.45,Y+1.7,.26)))return true;const d=hypot(x-x0,z-z0)||1;if(G.ray(x0,y+.9,z0,(x-x0)/d,(z-z0)/d,d+.18)||G.ray(x0,y+1.5,z0,(x-x0)/d,(z-z0)/d,d+.18))return true}
   // Slowly he stops at the edge of a roof.
   if(motion.perched&&!input.run&&!input.jump&&y-base(x,z)>1.4&&top(x,z,y+.5)<y-1.3)return true
   if(!blocked(x,z,y))return false
   const t=G.surface(x,z,1e4);if(!t)return true
   if(t.y<=y+.55&&t.y>base(x,z)+.3)return false
   return indoors(x,z)
  }
  const i={...input,sole:base,floor:(x,z,y)=>{const q=G.surface(x,z,y);return q?q.y:null}}
  const moved=motion.step(dt,s,i,no,travel)
  if(motion.landed){
   const v=motion.landed,go=hypot(motion.vx,motion.vz)
   landed={t:0,v};since=0
   if(v>FALL.roll&&v<FALL.limp&&go>1.2){roll=.62;rollX=motion.vx/go;rollZ=motion.vz/go;now.time=0}
   if(v>FALL.soft)event({kind:'landed',v,roll:roll>0,harm:v>FALL.hurt?(v-FALL.hurt)*(roll>0?7:13):0,limp:v>=FALL.limp,vx:motion.vx,vz:motion.vz})
   else event({kind:'step'})
   // A roof seam can report a landing inside a sealed building. Try the
   // immediate perimeter, then the last grounded point. Bound the work
   // even for a large factory and reset height and velocity together.
   if(!motion.high&&indoors(s.x,s.z)&&blocked(s.x,s.z,motion.feet)){
    let X=safeX??x0,Z=safeZ??z0
    search:for(const radius of [.42,.86,1.64,3.2]){
     for(let k=0;k<12;k++){
      const a=k*PI/6,tx=s.x+radius*sin(a),tz=s.z+radius*cos(a)
      if(indoors(tx,tz)||blocked(tx,tz,motion.feet))continue
      X=tx;Z=tz;break search
     }
    }
    s.x=X;s.z=Z;motion.put(base(X,Z),{on:true,high:false});roll=0
   }
  }
  if(motion.leaps!==lastLeaps){lastLeaps=motion.leaps;landed=null;buffered=0;event({kind:'jump',twice:motion.twice});now.time=0}
  if(landed&&(landed.t+=dt)>.55)landed=null
  now.time+=dt
  now.x=s.x;now.y=motion.feet;now.z=s.z
  const go=hypot(motion.vx,motion.vz);if(go>.7)now.turn=atan2(motion.vx,-motion.vz);else if(!now.kind)now.turn=s.yaw
  if(roll>0){now.kind='roll';now.t=1-roll/.62;now.turn=atan2(rollX,-rollZ)}
  else if(motion.dip>0){now.kind='dip';now.t=motion.dip}
  else if(!motion.grounded){now.kind='air';now.v=motion.fall;now.twice=motion.twice}
  else if(landed){now.kind='land';now.t=landed.t;now.v=landed.v}
  else now.kind=''
  now.speed=go
  return moved||motion.high
 }
 // The body was moved by something else (a fight, a fall): the height follows.
 function reset(){
  act=null;was=false;buffered=roll=lastLeaps=seen=0;landed=null;quiet=.08;since=9;safeX=safeZ=undefined
  now.kind='';now.edge=now.old=now.to=now.from=null;now.time=now.v=now.t=now.speed=0
 }
 function moved(x,z){if(motion.feet===null)return;const y=top(x,z,motion.feet+.5);reset();motion.put(y,{on:true,high:y>base(x,z)+.12})}
 return {step,decide,edges,above,below,beside,eave,moved,now,
  reset,drop(s){if(act)letGo(s)},
  top,wall:(x,z)=>motion.high&&(G.close(x,z,motion.feet+.45,motion.feet+1.7,.26)||false),
  get busy(){return !!act||roll>0},get holding(){return !!act},get act(){return act?.kind||''},ground:G}
}
