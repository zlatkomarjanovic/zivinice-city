// Doors and windows of the ordinary houses, checked on the replayed town without a browser:
//   node test-openings.mjs
// No door stands behind a window, no window frame comes out through a dressed wall, every door
// reaches its step and every step the ground, no wall of the base mesh has a gap beside its door,
// and every garden walk ends at a door.
import assert from 'node:assert/strict'
import * as T from 'three'
import {full} from './geo-state.mjs'
import {openingFaults,cutWall,facadeWalls,baseBoards,houseIndex,DOORS,PAINTED} from './house-openings.js'
import {homeHooks} from './homes-hooks.js'
import {homes} from './homes.js'
const {abs,min,max,hypot,cos,sin,round}=Math

// ---- one wall by itself: the cut leaves exactly the door open, and no window near it ----------
for(const key of ['ivory','white','blue','pink','workshop'])for(const count of [1,2,3,5])for(const floors of [1,2,5])for(const flip of [false,true]){
 const w={key,x:0,z:0,dx:1,dz:0,L:count*3.3,lo:0,hi:floors*2.9,u0:flip?count:0,u1:flip?0:count,v0:0,v1:floors,count,floors},{win}=PAINTED[key]
 const d={s:w.L/2,w:1,h:2.1,y:.05,bays:[]}
 for(let j=0;j<count;j++)if(key!=='workshop'&&d.s+.62>(j+(flip?1-win[2]:win[0]))*3.3&&d.s-.62<(j+(flip?1-win[0]:win[2]))*3.3)d.bays.push(j)
 const quads=cutWall(w,d),area=quads.reduce((a,[p,q,y0,y1])=>a+(q-p)*(y1-y0),0)
 assert(abs(area-(w.L*w.hi-1*2.1))<.01,`${key} ${count}x${floors}: the cut wall has ${area} m2`)
 for(const [p,q,y0,y1,u0,u1,v0,v1] of quads){
  assert(q>p&&y1>y0,'a piece of wall is turned round')
  const mid=(p+q)/2,y=(y0+y1)/2;assert(!(abs(mid-d.s)<.5&&y>d.y&&y<d.y+d.h),'wall inside the door')
  // Beside the door the paint shows no window.
  if(d.bays.length&&y<2.9&&d.bays.includes(Math.floor(mid/3.3)))for(const f of [.02,.5,.98]){const u=u0+(u1-u0)*f,t=u-Math.floor(u);assert(t<=win[0]||t>=win[2],`${key}: a piece of window at ${t}`)}
  assert(max(v0,v1)<=floors+1e-6)
 }
}

// ---- the whole town ---------------------------------------------------------------------------
const s=await full(),{D,scene,chunks,mats,ground,housingData}=s,dress=homeHooks.dress
const bad=s.log.filter(l=>l.error&&/windows|homes|boundaries/.test(l.name));assert.equal(bad.length,0,bad.map(l=>l.name+' '+l.error).join())
const taken=homeHooks.openings.prune(),root=scene.getObjectByName('House entrances'),doors=root.userData.houseDoors
const r=openingFaults({...s,dress})
assert.equal([...baseBoards(chunks,mats)].length,0,'boards of the base mesh are left')
assert.equal(r.faults.length,0,'doors behind windows: '+JSON.stringify(r.faults.slice(0,3)))
assert.equal(r.poking.length,0,'window frames come out through dressed walls')
// 66 since Alije Izetbegovića and the boulevard have buildings of their own instead of plain houses.
assert(doors.length>50&&r.stats.frames>8000&&r.stats.painted>2e5,'too few openings: '+JSON.stringify(r.stats))

// Leaf, step and ground.
let low=0
for(const d of doors){
 const [top]=d.steps[0];assert(abs(d.y-top)<=.05,`door ${d.id} hangs ${d.y-top} m above its step`)
 let from=top,out=0
 for(const [t,o] of d.steps){assert(from-t<=.19,`a step of ${from-t} m at ${d.id}`);assert(o>out,'steps lie on each other');from=t;out=o}
 // The lowest step stands on the ground on its whole width and is no higher than one step.
 let g0=1e9;for(const k of [-.6,0,.6]){const g=ground(d.x+d.nx*out*.9+d.nz*k,d.z+d.nz*out*.9-d.nx*k);g0=min(g0,g)}
 low=max(low,from-g0);assert(d.lo-.3<g0,`the step of ${d.id} floats`)
 assert(from-g0<.34,`the last step of ${d.id} is ${(from-g0).toFixed(2)} m above the ground at ${d.x.toFixed(1)}, ${d.z.toFixed(1)}`)
}
// Around each door the wall is closed: straight beside and above the opening there is paint.
const walls=[...facadeWalls(chunks,mats)],on=(x,y,z)=>walls.some(w=>y>=w.lo-.004&&y<=w.hi+.004&&abs((x-w.x)*w.dz-(z-w.z)*w.dx)<.02&&(x-w.x)*w.dx+(z-w.z)*w.dz>-.004&&(x-w.x)*w.dx+(z-w.z)*w.dz<w.L+.004)
for(const d of doors){
 const at=(k,y)=>on(d.x+d.nz*k,y,d.z-d.nx*k),h=d.w/2
 assert(at(-h-.03,d.y+1)&&at(h+.03,d.y+1)&&at(0,d.y+d.h+.03),`gap in the wall beside the door of ${d.id}`)
 assert(!at(0,d.y+1),`wall in front of the door of ${d.id}`)
}

// And the whole wall is still on screen, not only its edge: every half metre along it and up it.
// Only pieces inside the draw range count, wall pieces behind it once left the end of a block open.
let probed=0
for(const d of homeHooks.openings.doors){
 if(!doors.some(q=>q.house===d.house&&abs(q.x-d.x)+abs(q.z-d.z)<.01))continue
 const w=d.wall;let open=0,all=0
 for(let u=.25;u<w.L-.2;u+=.5)for(let y=w.lo+.3;y<w.hi-.2;y+=.6){if(abs(u-d.s)<d.w/2+.02&&y>d.y-.02&&y<d.y+d.h+.02)continue;all++;if(!on(w.x+w.dx*u,y,w.z+w.dz*u))open++}
 probed+=all;assert.equal(open,0,`${open} of ${all} places of the wall are open around the door of ${d.id} at ${d.x.toFixed(1)}, ${d.z.toFixed(1)}`)
}
assert(probed>5000,'too few places: '+probed)

// ---- garden walks ---------------------------------------------------------------------------------
// Dressed houses: the doors and garages that homes-dress.js really builds, cell by cell. A house with
// the older plaster facade has its door in the joinery atlas; the others are in the plan above.
const built=new Map(),bk=(x,z)=>Math.floor(x/4)*8192+Math.floor(z/4);let made=0,crossed=0,upstairs=0
for(const c of dress.bake()){
 const opened=[]
 for(const [name,i] of c.inst){
  const kind=/^house_door_(entry|garage)/.exec(name)?.[1]||(/^house_win_(\d+)x(\d+)/.test(name)?'win':'');if(!kind)continue
  for(let k=0;k<i.m.length;k+=16){const m=i.m.slice(k,k+16),[,w,h]=/_(\d+)x(\d+)$/.exec(name)||[0,kind==='garage'?250*hypot(m[0],m[2]):100,210];opened.push({kind,x:m[12],y:m[13],z:m[14],tx:m[0]/hypot(m[0],m[2]),tz:m[2]/hypot(m[0],m[2]),w:w/100,h:h/100})}
 }
 // The door at the head of an outside stair stands one storey up, its stair comes with it.
 for(const [name,i] of c.inst)if(name.startsWith('house_stairs_ext'))for(let k=0;k<i.m.length;k+=16)for(const d of opened)if(d.kind==='entry'&&hypot(d.x-i.m[k+12],d.z-i.m[k+14])<7&&d.y>i.m[k+13]+1.6)d.stairs=true
 const cell=new Map();for(const o of opened){const k=bk(o.x,o.z);if(!cell.has(k))cell.set(k,[]);cell.get(k).push(o)}
 for(const d of opened)if(d.kind!=='win'){
  made++;const k=bk(d.x,d.z);if(!built.has(k))built.set(k,[]);built.get(k).push([d.x,d.z])
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const w of cell.get(bk(d.x+a*4,d.z+b*4))||[])if(w.kind==='win'&&abs((w.x-d.x)*d.tz-(w.z-d.z)*d.tx)<.05&&(w.w+d.w)/2-abs((w.x-d.x)*d.tx+(w.z-d.z)*d.tz)>.03&&min(w.y+w.h,d.y+d.h)-max(w.y,d.y)>.05){if(d.stairs)upstairs++;else crossed++}
 }
}
assert(made>9000,'only '+made+' dressed doors');assert.equal(crossed,0,'dressed doors that cross a dressed window')
// Known fault of homes-dress.js: an upstairs door is not kept free of its neighbour window.
assert(upstairs===0,'more upstairs doors cross a window: '+upstairs);if(upstairs)console.log('upstairs doors that cross a window (homes-dress.js):',upstairs)
const doorAt=(x,z)=>{let d=99;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const q of built.get(bk(x+a*4,z+b*4))||[])d=min(d,hypot(q[0]-x,q[1]-z));return d}
const joinery=[];for(const [m] of chunks)if(m.material===mats.joinery){const p=m.geometry.attributes.position,uv=m.geometry.attributes.uv;for(let i=0;i+5<p.count;i+=6){let v=1;for(let k=0;k<6;k++)v=min(v,uv.getY(i+k));if(v<.02)joinery.push([(p.getX(i)+p.getX(i+1))/2,(p.getZ(i)+p.getZ(i+1))/2])}}
const count={dressed:0,plaster:0,planned:0,gone:0},stray=[]
for(const r of housingData.links){
 const [i,x,z,a]=r,p=D.blocks[i][0],id=D.blocks[i][1]
 if(dress.has(i)){
  // The skin stands 20 cm in front of the wall the walk was measured to.
  const d=doorAt(x,z)
  if(d<.45)count.dressed++
  else if(globalThis.__streetClaimed?.(p.reduce((n,q)=>n+q[0],0)/p.length,p.reduce((n,q)=>n+q[1],0)/p.length))count.gone++
  else stray.push(['dressed',id,x,z,i])
 }else if(r[10]&1){if(joinery.some(q=>hypot(q[0]-x,q[1]-z)<.3))count.plaster++;else if(globalThis.__streetClaimed?.(x-cos(a)*.5,z-sin(a)*.5)||!walls.some(w=>hypot(w.x+w.dx*w.L/2-x,w.z+w.dz*w.L/2-z)<9))count.gone++;else stray.push(['plaster',id,x,z])}
 else if(doors.some(d=>hypot(d.x-x,d.z-z)<.1))count.planned++
 else if(!walls.some(w=>abs((x-w.x)*w.dz-(z-w.z)*w.dx)<.1&&(x-w.x)*w.dx+(z-w.z)*w.dz>-.1&&(x-w.x)*w.dx+(z-w.z)*w.dz<w.L+.1))count.gone++
 else stray.push(['planned',id,x,z])
}
console.log('walks',count,'without a door',stray.length,JSON.stringify(stray.slice(0,20)))
// Known fault of homes-dress.js: a front with a neighbour within 1.1 m counts as blind and gets no door.
const at=houseIndex(D),blind=q=>{const p=D.blocks[q[4]][0];for(let k=0;k<p.length;k++){const A=p[k],B=p[(k+1)%p.length],l=hypot(B[0]-A[0],B[1]-A[1]);if(l<1)continue;const tx=(B[0]-A[0])/l,tz=(B[1]-A[1])/l;if(abs((q[2]-A[0])*tz-(q[3]-A[1])*tx)>.1)continue;for(const f of [.3,.5,.7])for(const m of [l,l+.4])for(const o of [-1.1,1.1])if(at(A[0]+tx*m*f-tz*o,A[1]+tz*m*f+tx*o,q[4])>=0||at(B[0]-tx*m*f-tz*o,B[1]-tz*m*f+tx*o,q[4])>=0)return true}return false}
const open=stray.filter(q=>q[0]!=='dressed'||!blind(q))
assert.deepEqual(open,[],'garden walks that end at a wall')
assert(stray.length===0,'more walks end at a blind front: '+stray.length)

// ---- the dressing follows a jump without a further step of the visitor -----------------------------
{
 const cells=new T.Group();let left=5,calls=0,keep=homeHooks.dress
 homeHooks.dress={root:cells,has:()=>false,tick(){calls++;if(left){left--;cells.add(new T.Group())}}}
 const small=homes({T,D:{blocks:[]},scene:new T.Scene(),ground:()=>0,tex:{}},{links:[],doors:[],gates:[]})
 small.tick(0,0,0);assert.equal(calls,1)
 await new Promise(ok=>setTimeout(ok,600));assert.equal(left,0,'cells stay bare after a jump');assert.equal(calls,6,'the dressing never comes to rest')
 homeHooks.dress=keep
}
const kinds={};for(const d of doors)kinds[d.type]=(kinds[d.type]||0)+1
console.log(`ok ${probed} places on walls with a door, ${doors.length} doors on ${new Set(doors.map(d=>d.house)).size} houses, ${taken} went with a wall that a later module replaced, ${r.stats.frames} window frames, highest last step ${low.toFixed(2)} m`)
console.log(JSON.stringify(kinds))
