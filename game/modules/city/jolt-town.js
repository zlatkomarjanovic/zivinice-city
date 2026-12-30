// Puts jolt.js into the town: what a crash tears off falls with Jolt instead of the small solvers of
// crash-props.js, break-poles.js, rubble.js and crash-car.js. Those files stay as they are. They go
// on drawing, cutting and restoring; only the question "where is the piece now" is answered here.
// To do so the functions step, push, drop and clear of the objects that impacts() gives back are
// wrapped, and put back the moment anything fails: a piece in the air then goes on the old way.
//   const jolt=await joltTown({files:WORLD.jolt,scene,damage,floor,walls,cars,own,setRagdoll})
// scene.userData.jolt has the same for others: spawn (with node: a thing of three that follows),
// pose, push, set, remove, onContact, ensure(x,z,r) for the ground, failed.
import {joltClient,joltPeople} from './jolt.js'
import {joltGround} from './jolt-ground.js'
import {joltRagdoll} from './jolt-ragdoll.js'
import {CLASS,goodOf} from './crash-props.js'
import {KINDS as POSTS} from './break-poles.js'
const {min,max,abs,hypot,sin,cos,acos,sqrt}=Math
const KIND={metal:'metal',plastic:'plastic',wood:'wood',concrete:'concrete',clay:'brick',glass:'glass',fabric:'other',leaf:'leaf',masonry:'brick'}
// Pieces of a broken house that are worth a true body, and how many at a time. Bricks, tiles and
// splinters stay with rubble.js: they are small, and there are hundreds.
const PIECES={wall:['brick',1700],slab:['concrete',2300],beam:['wood',520]},MOST_PIECES=130
const HELD=1e9,NOISE={metal:'pole',pole:'pole',sign:'pole',bin:'pole',plastic:'pole',car:'pole',fence:'pole',wood:'wood',concrete:'stone',stone:'stone',brick:'stone',glass:'glass'}
export async function joltTown({files,scene,damage,floor,walls,cars=()=>[],own=()=>null,setRagdoll=null}){
 const jolt=await joltClient(files)
 const {props,posts,heap}=damage,ground=joltGround({floor,walls,open:damage.open,ruins:()=>damage.ruins,send:jolt.tell})
 jolt.onLost(ground.lost)
 const solids=new Map(),falls=new Map(),pieces=new Map(),parts=new Map(),follow=new Set(),undo=[]
 let kindNow=null,elapsed=0,heard=-1,off=false
 const wrap=(o,name,make)=>{const old=o?.[name];if(typeof old!=='function')throw Error('no '+name+' to wrap');o[name]=make(old.bind(o));undo.push(()=>{o[name]=old})}
 const safely=(f,old)=>(...a)=>{if(off)return old(...a);try{return f(...a)}catch(e){console.error('[jolt]',e);jolt.stop();return old(...a)}}

 // ---- one solid of crash-props.js or crash-car.js as a body ----
 function solid(b,mass,kind){
  ground.ensure(b.x,b.z,7)
  const round=b.round&&abs(b.hx-b.hz)<.2*max(b.hx,b.hz)&&b.hy>b.hx*.6
  return jolt.spawn({shape:round?{cylinder:[max(b.hx,b.hz),b.hy]}:{box:[b.hx,b.hy,b.hz]},mass,kind:round?'bin':kind,pose:[b.x,b.y,b.z,b.a,b.b,b.c,b.w],velocity:[b.vx,b.vy,b.vz],spin:[b.wx,b.wy,b.wz]})
 }
 function copy(b,h){b.x=h.x;b.y=h.y;b.z=h.z;b.a=h.a;b.b=h.b;b.c=h.c;b.w=h.w;b.vx=b.vy=b.vz=b.wx=b.wy=b.wz=0}
 const give=(b,h)=>{copy(b,h);b.vx=h.vx;b.vy=h.vy;b.vz=h.vz;b.wx=h.wx;b.wy=h.wy;b.wz=h.wz;b.age=min(b.age||0,2);b.still=0;b.done=h.still||h.gone}
 // The old step draws what is not done. Theirs moves with the true time, ours is drawn with none.
 function both(list,ours,step,dt,set){
  for(const b of ours.keys())b.done=true
  const busy=step(dt),theirs=list.filter(b=>!b.done);let moved=false
  for(const [b,h] of ours){if(!h.moved)continue;h.moved=false;moved=true;set(b,h);b.done=false}
  if(moved){for(const b of theirs)b.done=true;step(0);for(const b of theirs)b.done=false;for(const b of ours.keys())b.done=true}
  return busy||moved
 }
 // Gone from the list of the other file, or its place was given away by the budget here.
 function sweep(list,ours){for(const [b,h] of ours)if(b.dead||b.gone===true||!list.includes(b)){jolt.remove(h);ours.delete(b)}else if(h.gone&&!h.moved)ours.delete(b)}

 // ---- bins, benches, fields of fences ----
 wrap(props,'step',old=>safely(dt=>{
  sweep(props.bodies,solids)
  // What gets flat (hedges) and what only leans stays where it is.
  for(const b of props.bodies)if(!b.done&&!solids.has(b)&&!b.crush&&!b.dead){
   const k=b.at&&goodOf(b.at.name)||CLASS[kindNow]||CLASS.bin
   solids.set(b,solid(b,max(3,k.kg||30),KIND[k.mat]||'other'))
  }
  return both(props.bodies,solids,old,dt,copy)
 },old))
 // A car pushes ours by itself. The old one looks for things that are done.
 wrap(props,'push',old=>safely((...a)=>{for(const b of solids.keys())b.done=false;try{return old(...a)}finally{for(const b of solids.keys())b.done=true}},old))

 // ---- poles, lamps, signs: a body with a joint of bent steel at its foot ----
 function fall(f){
  const k=POSTS[f.kind]||POSTS.sign,heavy=k.kg>60,r=f.kind==='power'?.15:heavy?.085:.035,half=f.L/2-.12,up=half+.24,s=sin(f.a/2),q=[f.axis[0]*s,f.axis[1]*s,f.axis[2]*s,cos(f.a/2)]
  f.up=up;ground.ensure(f.x,f.z,f.L+3)
  const w=f.w,[ax,,az]=f.axis,X=f.dir[0]*sin(f.a)*up,Y=cos(f.a)*up,Z=f.dir[1]*sin(f.a)*up
  // The head is what makes a lamp tip over: a little weight at the top.
  const top=heavy?{compound:[{box:[r,half,r]},{box:[r*2.2,.09,r*2.2],at:[0,half-.1,0]}]}:{compound:[{box:[r,half,r]},{box:[.22,.24,.02],at:[0,half-.26,.03]}]}
  return jolt.spawn({shape:top,mass:k.kg,kind:'pole',pose:[f.x+X,f.y+Y,f.z+Z,...q],velocity:[-az*w*Y,az*w*X-ax*w*Z,ax*w*Y],spin:[ax*w,0,az*w],foot:{at:[f.x,f.y,f.z],bent:true,stay:2e5}})
 }
 // Any turn is a turn about one axis, and that is what break-poles.js draws with.
 function lean(f,h){
  const g=h.w<0?-1:1,w=min(1,h.w*g),s=sqrt(max(0,1-w*w));if(s>1e-4){f.a=2*acos(w);f.axis[0]=h.a*g/s;f.axis[1]=h.b*g/s;f.axis[2]=h.c*g/s}
  // Where the foot is now: from the middle back along the pole.
  const x=h.x-2*(h.a*h.b-h.c*h.w)*f.up-f.x,z=h.z-2*(h.b*h.c+h.a*h.w)*f.up-f.z,l=hypot(x,z)
  if(l>.004){f.dir[0]=x/l;f.dir[1]=z/l}
  f.slide=f.slip=l
 }
 wrap(posts,'step',old=>safely((dt,x,z)=>{
  sweep(posts.down,falls)
  for(const f of posts.down)if(!f.done&&!f.gone&&!falls.has(f)){f.w=min(f.w,2.6);falls.set(f,fall(f));f.slide=0}
  return both(posts.down,falls,d=>old(d,x,z),dt,lean)
 },old))

 // ---- pieces of a broken house ----
 // A slot of rubble.js that is ours waits for ever there, so neither its step nor its push takes it.
 const mine=b=>pieces.has(b),fresh=new Set()
 function write(kind,b){
  const p=heap.pools[kind],M=p.matrix,o=b.at*16,{a,b:e,c,w}=b
  M[o]=(1-2*(e*e+c*c))*b.sx;M[o+1]=2*(a*e+c*w)*b.sx;M[o+2]=2*(a*c-e*w)*b.sx;M[o+3]=0
  M[o+4]=2*(a*e-c*w)*b.sy;M[o+5]=(1-2*(a*a+c*c))*b.sy;M[o+6]=2*(e*c+a*w)*b.sy;M[o+7]=0
  M[o+8]=2*(a*c+e*w)*b.sz;M[o+9]=2*(e*c-a*w)*b.sz;M[o+10]=(1-2*(a*a+e*e))*b.sz;M[o+11]=0
  M[o+12]=b.x;M[o+13]=b.y;M[o+14]=b.z;M[o+15]=1;p.dirty=true
 }
 const seen=()=>{for(const kind in PIECES)for(const b of heap.pools[kind]?.body||[])if(b.on&&!b.rest&&!mine(b))fresh.add(b);else if(mine(b)&&b.wait!==HELD){jolt.remove(pieces.get(b));pieces.delete(b);if(b.on&&!b.rest)fresh.add(b)}}
 wrap(heap,'drop',old=>safely((...a)=>{const r=old(...a);seen();return r},old))
 let sorting=null
 wrap(heap,'clear',old=>{sorting=old;return safely((...a)=>{const r=old(...a);for(const [b,h] of pieces)if(!b.on){jolt.remove(h);pieces.delete(b)}for(const b of fresh)if(!b.on)fresh.delete(b);return r},old)})
 wrap(heap,'step',old=>safely(dt=>{
  let settle=false,moved=false
  for(const b of fresh){
   if(!b.on||b.rest){fresh.delete(b);continue}
   if(b.wait>0)continue
   fresh.delete(b);if(pieces.size>=MOST_PIECES)continue
   const [kind,density]=PIECES[b.kind],s=[b.sx/2,b.sy/2,b.sz/2]
   ground.ensure(b.x,b.z,9)
   pieces.set(b,jolt.spawn({shape:{box:s.map(v=>max(.02,v*.94))},mass:min(900,8*s[0]*s[1]*s[2]*density),kind,pose:[b.x,b.y,b.z,b.a,b.b,b.c,b.w],velocity:[b.vx,b.vy,b.vz],spin:[b.wx,b.wy,b.wz]}))
   // Out of the list of what rubble.js moves: it looks at "on" when it clears.
   b.on=false;settle=true
  }
  if(settle){sorting(-7);for(const b of pieces.keys())if(!b.on){b.on=true;b.rest=false;b.wait=HELD}settle=false}
  for(const [b,h] of pieces){
   if(h.moved){h.moved=false;moved=true;copy(b,h);write(b.kind,b);const lies=h.still;if(lies!==b.rest){b.rest=lies;settle=true}}
   // The budget took it: it stays drawn where it lies and counts as rubble.
   if(h.gone&&!h.moved){pieces.delete(b);b.rest=true;b.wait=0;settle=true}
  }
  // How high the rubble lies is counted again, for the car and for the bricks on top.
  if(settle)sorting(-7)
  return old(dt)||moved
 },old))

 // ---- what fell off a car (scene.userData.carPieces, one line in car-world.js) ----
 let shed=null
 function carParts(){
  const p=scene.userData.carPieces;if(!p||p===shed||!p.list)return
  shed=p
  wrap(p,'step',old=>safely((dt,x,z)=>{
   sweep(p.list,parts)
   for(const b of p.list)if(!b.done&&!parts.has(b)){const v=8*b.hx*b.hy*b.hz;parts.set(b,solid(b,min(26,max(1.5,v*90)),'metal'))}
   return both(p.list,parts,d=>old(d,x,z),dt,copy)
  },old))
  wrap(p,'push',old=>safely((...a)=>{for(const b of parts.keys())b.done=false;try{return old(...a)}finally{for(const b of parts.keys())b.done=true}},old))
 }

 // ---- a hit opens a wall ----
 const listen=(e,answer)=>{
  if(off||!answer)return
  kindNow=answer.kind;const fell=answer.kind==='collapse'||answer.kind==='wall'
  ground.refresh(e.x,e.z,fell?9:3,fell)
 }
 damage.listeners.add(listen);undo.push(()=>damage.listeners.delete(listen))
 wrap(damage,'restore',old=>safely((...a)=>{const r=old(...a);wipe();return r},old))
 function wipe(){for(const m of [solids,falls,pieces,parts])m.clear();fresh.clear();for(const b of follow)b.gone=true;follow.clear();jolt.clear();ground.again()}

 // ---- sound and dust by how hard it was ----
 jolt.onContact(c=>{
  if(c.speed<2.3||c.impulse<9||elapsed-heard<.11)return
  heard=elapsed
  if(c.speed>3.4&&c.impulse>120)damage.dust(c.x,c.y+.1,c.z,1,min(1.2,.4+c.impulse*.0004),{wide:.6,rise:.3,life:1.3,strength:.24})
  // A crash of this moment is louder than its pieces.
  if(damage.breaking.n===last)damage.tell(NOISE[c.kind]||'pole',c.x,c.y,c.z,c.impulse*c.speed*.5)
  last=damage.breaking.n
 })
 let last=damage.breaking.n

 // ---- cars ----
 const boxes=[],more=[]
 function around(x,z){
  boxes.length=0;let k=0
  const add=(list,far)=>{for(const c of list||[]){
   if(!Number.isFinite(c.x+c.z+c.yaw+c.vx+c.vz)||c.own&&boxes.some(q=>q.id==='own')||boxes.some(q=>abs(q.x-c.x)+abs(q.z-c.z)<.3)||boxes.length>13)continue
   const me=c.own?own():null
   boxes.push({id:c.own?'own':'car '+k++,x:c.x,y:c.y,z:c.z,yaw:c.yaw,vx:c.vx,vz:c.vz,turn:me?.r||0,hl:c.hl,hw:c.hw,tall:c.tall||0,mass:me?.spec?.mass||(c.tall?11000:1450)})
  }}
  add(cars(x,z));add(more);more.length=0
  // Also where something moves farther away.
  let asked=0;for(const b of jolt.bodies.values()){if(asked>2)break;if(b.still||hypot(b.x-x,b.z-z)<8||hypot(b.x-x,b.z-z)>120)continue;asked++;add(cars(b.x,b.z))}
  return boxes
 }
 // Cars near a falling person come from his own step.
 jolt.near=list=>{if(more.length<16)for(const c of list)more.push({...c})}
 function payback(){
  for(const l of jolt.takeLosses()){
   if(l.id!=='own')continue
   const c=own();if(!c)continue
   // What the bodies took, in the axes of the car. Never more than a third in one go.
   const s=sin(c.yaw),k=cos(c.yaw),most=.34*max(1,hypot(c.u,c.v)),clip=v=>max(-most,min(most,v));if(!Number.isFinite(l.x+l.z+l.turn))continue
   c.u+=clip(l.x*s-l.z*k);c.v+=clip(l.x*k+l.z*s);c.r+=max(-.6,min(.6,l.turn))
  }
 }
 function followers(){for(const h of follow){if(h.gone&&!h.moved){follow.delete(h);continue}if(!h.moved||!h.node)continue;h.moved=false;h.node.position.set(h.x,h.y,h.z);h.node.quaternion.set(h.a,h.b,h.c,h.w)}}
 wrap(damage,'tick',old=>(dt,x,z)=>{
  if(!off)try{elapsed+=dt;carParts();ground.tick(x,z);jolt.step(dt,around(x,z));payback();followers()}catch(e){console.error('[jolt]',e);jolt.stop()}
  return old(dt,x,z)
 })

 const api={...jolt,ground,ensure:ground.ensure,
  spawn(o){const [x,,z]=o.pose;ground.ensure(x,z,6);const h=jolt.spawn(o);if(o.node){h.node=o.node;follow.add(h)}return h},
  remove(h){follow.delete(h);jolt.remove(h)},
  get failed(){return jolt.failed},get awake(){return jolt.awake},get counts(){return {solids:solids.size,poles:falls.size,pieces:pieces.size,parts:parts.size,areas:ground.size,...jolt.stats}}}
 // Back to the present way, with everything where it is and as fast as it is.
 jolt.onFail(()=>{
  off=true
  for(const f of undo.splice(0).reverse())f()
  for(const [b,h] of [...solids,...parts])give(b,h)
  for(const [f,h] of falls){f.done=h.still||h.gone;f.w=0;f.slip=f.slide}
  for(const [b,h] of pieces){copy(b,h);b.wait=0;b.rest=true}
  heap.clear(-7);for(const m of [solids,falls,pieces,parts])m.clear();fresh.clear();setRagdoll?.(null);if(scene.userData.jolt===api)scene.userData.jolt=null
 })
 if(setRagdoll&&joltPeople())setRagdoll(joltRagdoll({jolt,ground}))
 scene.userData.jolt=api
 return api
}
