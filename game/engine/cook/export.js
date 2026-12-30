// Cook, first half, inside the page. bake.mjs opens the classic town without
// rendering, bundles this file and calls cook.run(). The town is walked once by
// day and once by night with its own update functions, which shows
//  - what moves or changes by itself (stays a live object),
//  - what is only ever drawn from far away (hand-made proxies, near:false),
//  - what is never drawn (retired pieces, left out),
//  - which instance pools are refilled around the visitor (collected in full).
// Everything else is written once, with its geometry, materials and textures.
import {identity,describe as called} from '../identity.js'
import {stays,marked} from '../live-rules.js'
const LINE='line',LIVE='live',SKIP='skip'
// What the walk cannot know: systems with their own runtime. First match wins.
// owner is the module that added the object, see bakeOwners in bake.mjs.
export const RULES=[
 [/^sidewalks\.js$/,/^Spojevi pločnika$/,LIVE,'walkway seam geometry shares the active collision mask'],
 [/^mosque-body\.js$/,/Prednja (školjka|kupola)/,LIVE,'steps aside for the hall'],
 [/^(kit|homes-dress|home-gardens)\.js$/,/^(House part|Dressed|Residential garden tile)/,SKIP,'collected by its own bake function'],
 [/^(life|traffic|fleet|kerb-cars|parked-lod|m4|player-car|meet|car-kit|police)\.js$/,/^(?!Kerb drives)/,LIVE,'vehicle'],
 [/^(people-far|people-bags|people-pose|crowd|street-people|player|congregation|avatar|walk-player)\.js$/,null,LIVE,'people'],
 [/GLTFLoader/,null,LIVE,'player'],
 [/^(forest|nature|meadow|grass|tree-cards)\.js$/,null,LIVE,'vegetation'],
 [/^riparian\.js$/,null,LIVE,'vegetation'],
 [/^station\.js$/,/vagon|ŽFBH/,LIVE,'train'],
 [/^rivers\.js$/,/^Trska/,LIVE,'vegetation'],
 [/^rivers\.js$/,/^(?!Obala)/,LIVE,'water'],
 [/^garden\.js$/,/^(Trava|Djetelina)/,LIVE,'vegetation'],
 [/^fields\.js$/,null,LIVE,'terrain and crops with their own shader'],
 [null,/water|voda|cascade|mlaz/i,LIVE,'water'],
 // A see-through coat of stains over walls and pavements, four meshes in all. As a tile it
 // would need its picture in the atlas; without one it covered windows and paving.
 [/^district-kit\.js$/,/ wear( near)?( <|$)/,LIVE,'transparent wear over other surfaces'],
 // They fade into the lawn and the asphalt below. A tile draws them as an opaque sheet that hides the kerb line.
 [/^roadkit\.js$/,/^Kolovoz: bankina/,LIVE,'see-through verge over lawn and asphalt'],
 [/^konjuh-park\.js$/,/^Park Konjuh · (worn|earth|gravel|paver)/,LIVE,'see-through paths over the lawn'],
 // The prayer room draws itself only by its doors. Its vault is wider than the domes and
 // stood beside them in the sky.
 [/^prayer-hall\.js$/,/Islamski centar · namaz/,LIVE,'a room that is drawn only from close by'],
 // Sets of a dump that was baked while branches.js hid their real owner, parked-lod.js.
 [/^engine\/branches\.js$/,/^Parked /,LIVE,'vehicle'],
 [/^engine\/branches\.js$/,/^Residential garden tile/,SKIP,'collected by its own bake function'],
 [/^christmas\.js$/,null,LIVE,'stands in December and January only'],
 [/^(showroom|arena|impacts|review|night|atmosphere)\.js$/,null,LIVE,'tool or effect'],
 // Rings around things that can be picked up, markers and props of a task: two rings of the
 // first cook stayed on the ground after the thing was taken.
 [/^(weapon-arms|street-game|story-props|net-people|join-view)\.js$/,null,LIVE,'part of the game, comes and goes']
]
const TREE=/^tree_/,CAR=/^car_/
const CELL=64,TOWN=2400
const say=(...a)=>console.log('[cook] '+a.join(' '))
const pause=()=>new Promise(r=>setTimeout(r,0))

// ---- small helpers --------------------------------------------------------------
function hash32(text){let h=0x811c9dc5;for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),0x01000193);return h>>>0}
// Two independent 32-bit mixes over the bits of an array: enough to recognise
// equal geometry among some ten thousand arrays.
const scratch=new DataView(new ArrayBuffer(8))
function hashWords(a,b=0x9e3779b9,h=0x1b873593){
 const w=a.byteLength%4||a.byteOffset%4?null:new Uint32Array(a.buffer,a.byteOffset,a.byteLength/4)
 const n=w?w.length:a.length
 for(let i=0;i<n;i++){
  const v=w?w[i]:a[i]|0
  h=Math.imul(h^v,0xcc9e2d51);h=h<<15|h>>>17
  b=Math.imul(b+v|0,0x85ebca6b)^b>>>13
 }
 return [h>>>0,b>>>0]
}
const hex=([a,b])=>a.toString(16).padStart(8,'0')+b.toString(16).padStart(8,'0')
const r3=v=>Math.round(v*1e3)/1e3,r4=v=>Math.round(v*1e4)/1e4,r6=v=>Math.round(v*1e6)/1e6

// ---- state ------------------------------------------------------------------------
export const S={}
function setup(){
 const {T,scene}=zv,B=bakeLocals
 Object.assign(S,{T,scene,B,D:B.D,kit:B.kit,time:performance.now(),notes:[]})
 S.owner=o=>{for(let p=o;p;p=p.parent){const w=bakeOwners.get(p);if(w)return w}return 'app.js'}
 B.flush()
 // The town is complete without the runtime managers of these systems.
 for(const f of S.kit.fields)f.update=()=>{}
 if(B.homes.dress){S.dress=B.homes.dress;S.gardens=S.dress.gardens;S.dress.tick=()=>{};S.dress.gardens=()=>{}}
 if(B.woodland){B.woodland.update=()=>{};B.woodland.submit=()=>{}}
 S.fieldGroups=new Set(S.kit.fields.map(f=>f.group))
 S.chunks=new Set(B.chunks.map(c=>c[0]))
}
const step=(ms=80)=>{S.B.step(S.time+=ms);S.scene.updateMatrixWorld()}
function visit(x,z,alt=0){S.at={x,z,alt};S.B.place({x,z,alt,air:alt>0});step()}

// ---- list of all drawable nodes -------------------------------------------------------
// Pieces that a module fetches when the visitor first comes near.
async function arrive(){
 const spots=[...S.D.places.map(p=>[p[1],p[2]]),[-150,-690]]
 for(let round=0;round<2;round++){
  for(const [x,z] of spots)if(Number.isFinite(x+z)){visit(x,z);await pause()}
  await new Promise(r=>setTimeout(r,3000))
 }
}
function inventory(){
 const nodes=[],index=new Map(),objs=[]
 S.scene.updateMatrixWorld(true)
 const add=(o,parent,path)=>{
  if(S.fieldGroups.has(o))return
  const i=nodes.length
  // Levels of a T.LOD are switched by the renderer: level 0 stands for near.
  const level=o.parent?.isLOD?o.parent.levels.findIndex(l=>l.object===o):-1
  nodes.push({o,parent,level,seen:false});index.set(o,i)
  if(o.isMesh||o.isLine||o.isPoints||o.isSprite)objs.push({o,node:i,path,...describe(o)})
  o.children.forEach((c,k)=>add(c,i,path?path+'/'+k:String(k)))
 }
 S.scene.children.forEach((c,k)=>add(c,-1,String(k)))
 S.nodes=nodes;S.objs=objs;S.walked=objs.filter(q=>!q.rule&&!q.chunk);S.known=new Set(nodes.map(n=>n.o))
 S.vis=new Uint8Array(nodes.length)
 S.materials=new Map();S.swapped=new Set()
 for(const q of objs)light(q.o)
 for(const q of objs)for(const m of [].concat(q.o.material))if(m&&!S.materials.has(m))S.materials.set(m,{day:null,night:null,dayAt:Infinity,nightAt:Infinity,moving:false,sig:signature(m)})
}
// Lamps, signs and lit rooms of some modules follow the night only while they are drawn.
// Nothing is drawn in the bake, so their followers are called by hand.
export const follows=o=>Object.hasOwn(o,'onBeforeRender')&&/emissive|night|lightState/i.test(String(o.onBeforeRender))
function light(o){if(follows(o))try{o.onBeforeRender()}catch{}}
function describe(o){
 const owner=S.owner(o),names=[];for(let p=o;p&&p!==S.scene;p=p.parent)if(p.name)names.push(p.name)
 const name=names[0]||'',all=names.join(' < ')
 let rule=null
 // Doors, signs, the kiosk: their modules draw them, marked with userData.live (engine/live-rules.js).
 const why=stays(o);if(why)rule=[LIVE,why]
 if(!rule)for(const [w,n,kind,why] of RULES)if((!w||w.test(owner))&&(!n||n.test(all))){rule=[kind,why];break}
 const mats=[].concat(o.material)
 const chunk=S.chunks.has(o)
 for(let p=o;p&&!rule;p=p.parent)if(p.userData.retired||p.userData.replaced)rule=[SKIP,p.userData.retired?'retired':'replaced']
 if(!rule){
  if(o===S.B.grove)rule=[LIVE,'vegetation']
  else if(o.isSkinnedMesh)rule=[LIVE,'people']
  else if(o.isLineSegments||o.isLine)rule=[LINE,'line']
  else if(o.isPoints||o.isSprite)rule=[LIVE,'effect']
  else if(mats.some(m=>m?.isShaderMaterial))rule=[LIVE,'own shader']
  else if(mats.some(m=>m?.blending===S.T.AdditiveBlending||m?.colorWrite===false))rule=[LIVE,'effect']
  else if(mats.some(m=>/^water$/.test(m?.userData?.matsKey||'')))rule=[LIVE,'water']
  else if(o.geometry?.isInstancedBufferGeometry)rule=[LIVE,'own instancing']
  else if(!o.geometry?.attributes?.position)rule=[SKIP,'no geometry']
  else if(kitTree(o))rule=[SKIP,'tree placement']
 }
 const q={owner,name:name||'',names:all,rule,chunk}
 q.kit=kitName(o)
 locate(o,q)
 q.minSeen=Infinity;q.minVisit=Infinity;q.hidden=Infinity;q.best=Infinity;q.flags='';q.skin=o.material
 q.sig=o.geometry?state(o):[];q.matrix=o.matrixWorld.elements.slice()
 q.inst=o.isInstancedMesh?{sig:instanceState(o)}:null
 // The name under which the game finds this object again, taken before the walk
 // refills or swaps anything.
 q.id=identity(o);q.called=called(o);q.marked=marked(o)
 return q
}
// The kit model an object was cloned from, if it still is one.
function kitName(o){for(let p=o;p&&p!==S.scene;p=p.parent)if(p.name&&S.kit.has(p.name))return p.name;return ''}
const kitTree=o=>TREE.test(kitName(o))
const box=()=>S.box??=new S.T.Sphere()
function locate(o,q){
 const s=box()
 if(o.isInstancedMesh){
  if(o.count){o.computeBoundingSphere();s.copy(o.boundingSphere)}else s.set(new S.T.Vector3(),-1)
 }else if(o.geometry){
  if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere()
  s.copy(o.geometry.boundingSphere)
 }else s.set(new S.T.Vector3(),0)
 s.applyMatrix4(o.matrixWorld)
 q.x=s.center.x;q.y=s.center.y;q.z=s.center.z;q.r=s.radius
 if(!Number.isFinite(q.x+q.r)){q.x=q.y=q.z=0;q.r=-1}
}
// Numbers that change when an object is refilled, cut or swapped. They are
// compared in place, some ten thousand objects are looked at per step.
const state=o=>{const g=o.geometry,p=g.attributes.position;return [g.id,p?p.version:0,g.index?g.index.version:0,g.drawRange.start,g.drawRange.count]}
function changedState(o,s){
 const g=o.geometry,p=g.attributes.position,a=p?p.version:0,b=g.index?g.index.version:0,c=g.drawRange
 if(s[0]===g.id&&s[1]===a&&s[2]===b&&s[3]===c.start&&s[4]===c.count)return false
 s[0]=g.id;s[1]=a;s[2]=b;s[3]=c.start;s[4]=c.count;return true
}
const instanceState=o=>[o.count,o.instanceMatrix.version,o.instanceColor?o.instanceColor.version:0]
function changedInstances(o,s){
 const v=o.instanceMatrix.version,c=o.instanceColor?o.instanceColor.version:0
 if(s[0]===o.count&&s[1]===v&&s[2]===c)return false
 s[0]=o.count;s[1]=v;s[2]=c;return true
}
const same=(a,b)=>{for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false;return true}
const signature=m=>[m.color?.r,m.color?.g,m.color?.b,m.emissive?.r,m.emissive?.g,m.emissive?.b,m.emissiveIntensity,m.opacity,m.roughness,m.metalness,m.visible,m.map?.id,m.emissiveMap?.id]
function changedMaterial(m,s){
 const c=m.color,e=m.emissive
 if((!c||s[0]===c.r&&s[1]===c.g&&s[2]===c.b)&&(!e||s[3]===e.r&&s[4]===e.g&&s[5]===e.b)&&s[6]===m.emissiveIntensity&&s[7]===m.opacity&&s[8]===m.roughness&&s[9]===m.metalness&&s[10]===m.visible&&s[11]===m.map?.id&&s[12]===m.emissiveMap?.id)return false
 const n=signature(m);for(let i=0;i<13;i++)s[i]=n[i];return true
}
const values=m=>({color:m.color?.toArray().map(r6),emissive:m.emissive?.toArray().map(r6),emissiveIntensity:r4(m.emissiveIntensity??0),opacity:r4(m.opacity)})

// ---- one look at the scene --------------------------------------------------------------
function look(phase,still){
 const {nodes,vis,walked}=S,{x,z,alt}=S.at,high=alt>30?alt:0
 for(let i=0;i<nodes.length;i++){
  const n=nodes[i]
  // Removed from the scene since: no longer drawn.
  vis[i]=(n.parent<0||vis[n.parent])&&n.o.parent&&(n.level>0?0:n.level===0?1:n.o.visible)?1:0
 }
 for(const q of walked){
  const o=q.o,d=Math.max(0,Math.hypot(q.x-x,q.z-z)-Math.max(0,q.r))+high,on=vis[q.node]
  if(d<q.minVisit)q.minVisit=d
  if(on&&d<q.minSeen&&!(q.inst&&!o.count))q.minSeen=d
  if(!same(o.matrixWorld.elements,q.matrix)){
   flag(q,still?'M':'m')
   q.matrix=o.matrixWorld.elements.slice();locate(o,q)
  }
  if(changedState(o,q.sig)){flag(q,still?'G':'g');if(on)q.best=Infinity}
  if(q.inst){
   if(changedInstances(o,q.inst.sig)){flag(q,still?'I':'i');collect(q);locateSoft(o,q)}
   else if(q.inst.rows&&on&&!still)near(q)
  }
  if(!on){if(d<q.hidden)q.hidden=d;continue}
  if(o.material!==q.skin){flag(q,'s');for(const m of [q.skin,o.material].flat())S.swapped.add(m);q.skin=o.material}
  if(d<=q.best){
   q.best=d;q.geometry=o.geometry;q.material=o.material
   q.range=[o.geometry.drawRange.start,o.geometry.drawRange.count]
  }
  if(d<60&&!still){
   light(o)
   const list=Array.isArray(o.material)?o.material:[o.material]
   for(const m of list){
    const r=S.materials.get(m)
    if(!r){S.materials.set(m,{day:null,night:null,dayAt:Infinity,nightAt:Infinity,moving:false,sig:signature(m)});flag(q,'x');continue}
    if(d<r[phase+'At']||r[phase+'At']===Infinity){r[phase+'At']=d;r[phase]=values(m)}
   }
  }
 }
 for(const [m,r] of S.materials)if(changedMaterial(m,r.sig)&&still)r.moving=true
}
const flag=(q,c)=>{if(!q.flags.includes(c))q.flags+=c}
function locateSoft(o,q){if(q.r<0&&o.count)locate(o,q)}
// Refilled pools: remember every instance ever shown, with the nearest distance.
function collect(q){
 const p=q.inst
 p.rows??=new Map();p.full??=0;p.range??=0
 const o=q.o,a=o.instanceMatrix.array,c=o.instanceColor?.array,n=o.count
 if(n>=o.instanceMatrix.count)p.full++
 const keys=p.now??=[];keys.length=0
 for(let i=0;i<n;i++){
  const m=a.subarray(i*16,i*16+16)
  if(Math.abs(det3(m))<1e-12)continue
  // The place without the colour names an instance, so a changed tint is no second one.
  const k=hex(hashWords(m))
  let r=p.rows.get(k)
  if(!r)p.rows.set(k,r={m:m.slice(),col:c?c.slice(i*3,i*3+3):null,near:Infinity})
  keys.push(r)
 }
 near(q)
}
function near(q){
 const {x,z}=S.at,e=q.o.matrixWorld.elements
 for(const r of q.inst.now){
  const m=r.m,X=e[0]*m[12]+e[4]*m[13]+e[8]*m[14]+e[12],Z=e[2]*m[12]+e[6]*m[13]+e[10]*m[14]+e[14]
  r.x=X;r.z=Z
  const d=Math.hypot(X-x,Z-z);if(d<r.near)r.near=d;if(d>q.inst.range)q.inst.range=d
 }
}
const det3=m=>m[0]*(m[5]*m[10]-m[6]*m[9])-m[4]*(m[1]*m[10]-m[2]*m[9])+m[8]*(m[1]*m[6]-m[2]*m[5])

// ---- the walk --------------------------------------------------------------------------------
const key=(x,z)=>Math.floor(x/CELL)+','+Math.floor(z/CELL)
function cells(){
 const list=new Map()
 const put=(x,z,town)=>{const k=key(x,z);const c=list.get(k)||list.set(k,{k,x:(Math.floor(x/CELL)+.5)*CELL,z:(Math.floor(z/CELL)+.5)*CELL,objs:[],town:false}).get(k);if(town&&Math.hypot(x,z)<TOWN)c.town=true;return c}
 for(const q of S.objs)if(!q.rule&&q.r>=0)put(q.x,q.z).objs.push(q)
 // Pools are filled along roads, houses and lamps, wherever their own meshes are.
 for(const [p] of S.D.blocks)put(p[0][0],p[0][1],true)
 for(const p of S.B.lamps.poles)put(p.x,p.z,true)
 return [...list.values()].sort((a,b)=>{const u=Math.floor(a.x/CELL),v=Math.floor(b.x/CELL);return u-v||(u&1?b.z-a.z:a.z-b.z)})
}
// The ground of the map reaches 14 km, far beyond where a visitor can stand. Its
// chunks are switched by distance only, so they need no look from near.
const unseen=q=>!q.rule&&!q.chunk&&q.minSeen>30
async function walk(phase,list){
 let n=0
 for(const c of list){
  visit(c.x,c.z,c.alt||0);look(phase,false)
  step();look(phase,true)
  if(++n%200===0){say(phase,n+'/'+list.length,'unseen',S.objs.filter(unseen).length);await pause()}
 }
}
async function survey(){
 const {B}=S
 B.changeTime(720)
 visit(0,0);for(let i=0;i<4;i++)step()
 // Everything that settles on the first frames is not movement.
 for(const q of S.walked){q.sig=state(q.o);q.matrix=q.o.matrixWorld.elements.slice();if(q.inst)q.inst.sig=instanceState(q.o)}
 for(const [m,r] of S.materials)r.sig=signature(m)
 const all=cells(),first=all.filter(c=>c.town||c.objs.length)
 say('day walk',first.length,'cells')
 // Outside the town a cell is only worth a visit while something in it is unseen.
 const todo=[];for(const c of first)todo.push(c)
 let n=0;const cost=[0,0,0,0]
 for(const c of todo){
  if(!c.town&&!c.objs.some(unseen))continue
  const t0=performance.now()
  visit(c.x,c.z);const t1=performance.now();look('day',false);const t2=performance.now();step();const t3=performance.now();look('day',true)
  cost[0]+=t1-t0;cost[1]+=t2-t1;cost[2]+=t3-t2;cost[3]+=performance.now()-t3
  if(n%250===249){globalThis.bakeRelease?.();globalThis.gc?.()}
  if(++n%250===0){say('day',n,'unseen',S.objs.filter(unseen).length,'ms',cost.map(v=>(v/n).toFixed(1)).join(' '));await pause()}
 }
 // Small things show only from a few steps away, rooms only from inside.
 const close=pick=>{const m=new Map();for(const q of S.walked)if(q.r>=0&&(unseen(q)||!pick&&q.minSeen>8&&(q.hidden<q.minSeen-4||q.minSeen>30))){const k=Math.round(q.x/12)+','+Math.round(q.z/12);if(!m.has(k))m.set(k,{x:q.x,z:q.z,alt:pick?Math.max(2,q.y-B.ground(q.x,q.z)+3):0})}return [...m.values()]}
 let list=close(false);say('second look at',list.length,'places');await walk('day',list)
 list=close(true);say('from the air at',list.length,'places');await walk('day',list)
 // Pools of short range leave gaps between cell centres.
 list=gaps();say('pool gaps',list.length);await walk('day',list)
 const rest=k=>{for(const [m,v] of S.materials)v[k]??=values(m)}
 rest('day')
 B.changeTime(1380);step();step()
 list=all.filter(c=>c.town&&Math.hypot(c.x,c.z)<1500);say('night walk',list.length,'cells');await walk('night',list)
 list=close(false);say('second look by night',list.length);await walk('night',list)
 rest('night')
 // What nobody saw from near is either drawn from far away or never.
 B.changeTime(720)
 const left=S.objs.filter(q=>unseen(q)&&q.r>=0)
 say('looking from far at',left.length,'objects')
 const spots=new Map();for(const q of left){const k=Math.round(q.x/90)+','+Math.round(q.z/90);if(!spots.has(k))spots.set(k,q)}
 n=0
 for(const q of spots.values()){
  for(const [d,alt] of [[70,0],[150,0],[300,0],[600,0],[1100,0],[40,140],[200,320],[500,700]]){visit(q.x+d,q.z,alt);look('day',false)}
  if(++n%50===0)await pause()
 }
 visit(0,0)
}
function gaps(){
 const m=new Map()
 for(const q of S.objs)if(!q.rule&&q.inst?.rows){
  // Cell centres are at most 46 m from any place, a wider pool has no gaps.
  if(q.inst.range>52)continue
  // Another level of the same thing may know places this one has not shown yet.
  for(const p of S.objs)if(p.inst?.rows&&p.owner===q.owner&&(p.name.startsWith(q.name)||q.name.startsWith(p.name)))for(const r of p.inst.rows.values())for(const [a,b] of [[0,0],[20,0],[-20,0],[0,20],[0,-20]]){
   const i=Math.round((r.x+a)/20),j=Math.round((r.z+b)/20);m.set(i+','+j,{x:i*20,z:j*20})
  }
 }
 return [...m.values()].sort((a,b)=>a.x-b.x||a.z-b.z)
}

// ---- verdicts -------------------------------------------------------------------------------------
function classify(){
 for(const q of S.objs){
  if(q.rule){[q.kind,q.why]=q.rule;continue}
  q.kind='static';q.why=''
  if(/[Mm]/.test(q.flags)){q.kind=LIVE;q.why=q.flags.includes('M')?'moves':'follows the visitor';continue}
  if([].concat(q.material||q.o.material).some(m=>S.materials.get(m)?.moving)||/[sx]/.test(q.flags)){q.kind=LIVE;q.why='its material changes in time';continue}
  // A lamp of a crossing that did not switch while the walk looked at it. It uses the
  // same materials as those that did.
  if([].concat(q.o.material).some(m=>S.swapped.has(m))){q.kind=LIVE;q.why='its material changes in time';continue}
  if(/G/.test(q.flags)){q.kind=LIVE;q.why='its geometry changes in time';continue}
  if(/I/.test(q.flags)&&!/i/.test(q.flags)){q.kind=LIVE;q.why='its instances change in time';continue}
  if(q.chunk){q.geometry??=q.o.geometry;q.material??=q.o.material;q.range??=[q.o.geometry.drawRange.start,q.o.geometry.drawRange.count];continue}
  if(q.minSeen===Infinity){q.kind=SKIP;q.why=q.o.userData.retired?'retired':q.o.userData.replaced?'replaced':'never drawn';continue}
  // Hidden from closer than it is ever shown: a coarse stand-in for something else.
  if(!q.inst?.rows&&q.minSeen>8&&q.hidden<q.minSeen-4){q.near=false;q.why='far proxy'}
  if([].concat(q.material||q.o.material).every(m=>m.visible===false)){q.kind=SKIP;q.why='invisible material'}
 }
 // Two refilled pools with the same places are two levels of one thing.
 const pools=S.objs.filter(q=>q.kind==='static'&&q.inst?.rows?.size)
 for(const q of pools){let s=0;for(const r of q.inst.rows.values())s+=r.near;q.inst.mean=s/q.inst.rows.size;q.inst.low=Math.min(...[...q.inst.rows.values()].map(r=>r.near))}
 for(const q of pools){
  if(q.inst.low>45){q.near=false;q.why='far proxy'}
  for(const p of pools)if(p!==q&&p.owner===q.owner&&p.o.geometry!==q.o.geometry&&p.inst.mean<q.inst.mean){
   let n=0;for(const k of q.inst.rows.keys())if(p.inst.rows.has(k))n++
   if(n>.8*q.inst.rows.size&&p.inst.mean<.7*q.inst.mean){q.near=false;q.why='far level of '+p.path;break}
  }
 }
 // Children of a T.LOD beyond the first are far levels made by hand.
 for(const q of S.objs)if(q.kind!==LIVE)for(let i=q.node;i>=0;i=S.nodes[i].parent)if(S.nodes[i].level>0){
  // A level that is hidden for good stays out, a normal one is a proxy.
  let on=true;for(let p=q.o;p&&p!==S.scene;p=p.parent)if(!p.visible&&!p.parent?.isLOD)on=false
  if(on&&!q.rule){q.kind='static';q.near=false;q.why='far level';q.geometry??=q.o.geometry;q.material??=q.o.material;q.range??=[q.o.geometry.drawRange.start,q.o.geometry.drawRange.count]}
  break
 }
 return summary()
}
function summary(){
 const m=new Map()
 for(const q of S.objs){const k=q.kind+(q.near===false?' far':'')+' | '+q.why.replace(/[\d/]+$/,'')+' | '+q.owner;m.set(k,(m.get(k)||0)+1)}
 return [...m].sort((a,b)=>a[0]<b[0]?-1:1).map(([k,n])=>k+' | '+n)
}

// ---- output ------------------------------------------------------------------------------------------
// What is on its way to the disk stays in memory until bake.mjs has written it. The writers wait
// as soon as more than LAG is under way: all 1.3 GB at once were the peak of the bake.
const CHUNK=16<<20,LAG=64<<20
function output(){
 const bin={size:0,parts:[],held:0,landed:0}
 let sending=Promise.resolve()
 const post=async(url,body)=>{const r=await fetch(url,{method:'POST',body});if(!r.ok)throw Error(await r.text());return r.json()}
 const flush=()=>{
  if(!bin.held)return
  const body=new Blob(bin.parts),at=bin.size-bin.held;bin.parts=[];bin.held=0
  sending=sending.then(()=>post('/put?file=geo.bin&at='+at,body)).then(()=>{bin.landed+=body.size})
 }
 // Returns the byte offset. Every array starts on 4 bytes.
 bin.put=a=>{
  const at=bin.size,pad=-a.byteLength&3
  bin.parts.push(new Uint8Array(a.buffer,a.byteOffset,a.byteLength).slice());if(pad)bin.parts.push(new Uint8Array(pad))
  bin.size+=a.byteLength+pad;bin.held+=a.byteLength+pad
  if(bin.held>=CHUNK)flush()
  return at
 }
 bin.full=()=>bin.size-bin.held-bin.landed>LAG
 bin.drain=async()=>{await sending}
 bin.close=async()=>{flush();await sending}
 bin.text=async(file,text)=>{
  const body=new TextEncoder().encode(text)
  for(let at=0;at<body.length;at+=CHUNK)await post('/put?file='+file+'&at='+at,body.subarray(at,at+CHUNK))
 }
 bin.post=post
 return bin
}
const out={geos:[],materials:[],textures:[],meshes:[],sets:[],lines:[],fields:[],kit:[],trees:[]}

// ---- geometry ----------------------------------------------------------------------------------------------
function floats(attr,size){
 if(!attr)return null
 const n=attr.count
 if(attr.array instanceof Float32Array&&attr.itemSize===size&&!attr.isInterleavedBufferAttribute)return attr.array.length===n*size?attr.array:attr.array.subarray(0,n*size)
 const a=new Float32Array(n*size),get=['getX','getY','getZ','getW']
 for(let k=0;k<size;k++)if(k<attr.itemSize)for(let i=0;i<n;i++)a[i*size+k]=attr[get[k]](i)
 return a
}
const USED=new Set(['position','normal','uv','uv1','color','tangent'])
// One entry per different content. Unused vertices and collapsed triangles
// (street-building.js folds what it removes) are dropped. ranges: [start,count]
// of each material group, returned again in the new index.
function geometry(g,range,groups){
 const cache=S.geoCache??=new Map(),k=g.uuid+'|'+(range?range.join():'')+'|'+(groups?JSON.stringify(groups):'')
 if(cache.has(k))return cache.get(k)
 const position=floats(g.attributes.position,3),nv=g.attributes.position.count
 const src=g.index?g.index.array:null,total=src?g.index.count:nv
 const lo=range?Math.max(0,range[0]):0,hi=range?Math.min(total,range[0]+range[1]):total
 const parts=groups||[[lo,hi-lo,0]],index=new Uint32Array(parts.reduce((n,p)=>n+p[1],0)),made=[]
 let n=0,folded=0,lost=0
 for(const [start,count,mat] of parts){
  const from=n,a=Math.max(lo,start),b=Math.min(hi,start+count)
  for(let i=a;i+2<b;i+=3){
   const u=src?src[i]:i,v=src?src[i+1]:i+1,w=src?src[i+2]:i+2
   // An edited chunk can point past its last vertex. The GPU draws nothing there.
   if(!(u<nv&&v<nv&&w<nv)){lost++;continue}
   if(u===v||v===w||u===w||samePoint(position,u,v)||samePoint(position,v,w)||samePoint(position,u,w)){folded++;continue}
   index[n++]=u;index[n++]=v;index[n++]=w
  }
  if(n>from)made.push([from,n-from,mat])
 }
 S.folded=(S.folded||0)+folded;S.lost=(S.lost||0)+lost
 if(!n){const none={id:-1,groups:[],tris:0};cache.set(k,none);return none}
 let idx=index.subarray(0,n)
 const remap=new Int32Array(nv).fill(-1);let used=0
 for(let i=0;i<n;i++)if(remap[idx[i]]<0)remap[idx[i]]=used++
 const compact=used<nv
 if(compact){
  // Keep the order of the source, so neighbouring vertices stay neighbours.
  used=0;for(let i=0;i<nv;i++)if(remap[i]>=0)remap[i]=used++
  idx=idx.map(i=>remap[i])
 }
 const pick=(a,size)=>{
  if(!a||!compact)return a
  const b=new Float32Array(used*size)
  for(let i=0;i<nv;i++)if(remap[i]>=0)for(let c=0;c<size;c++)b[remap[i]*size+c]=a[i*size+c]
  return b
 }
 const A=g.attributes,data={
  pos:pick(position,3),nor:pick(floats(A.normal,3),3),uv:pick(floats(A.uv,2),2),uv1:pick(floats(A.uv1,2),2),col:pick(floats(A.color,3),3)
 }
 if(data.nor)data.nor=unit(data.nor,data.pos,idx)
 const extra={}
 for(const [name,attr] of Object.entries(A))if(!USED.has(name)&&!attr.isInstancedBufferAttribute)extra[name]=[pick(floats(attr,attr.itemSize),attr.itemSize),attr.itemSize]
 const small=used<65536,ix=small?Uint16Array.from(idx):Uint32Array.from(idx)
 const seal=[used,n,...Object.entries(data).map(([k,a])=>a?k+hex(hashWords(a)):'-'),hex(hashWords(ix)),...Object.entries(extra).map(([k,[a]])=>k+hex(hashWords(a)))].join('|')
 const known=S.geoSeal??=new Map()
 let id=known.get(seal)
 if(id===undefined){
  id=out.geos.length;known.set(seal,id)
  const e={}
  for(const [k,a] of Object.entries(data))e[k]=a?[S.bin.put(a),used]:null
  e.index=[S.bin.put(ix),n,small?2:4]
  if(Object.keys(extra).length){e.extra={};for(const [k,[a,size]] of Object.entries(extra))e.extra[k]=[S.bin.put(a),used,size]}
  out.geos.push(e)
 }
 const r={id,groups:made,tris:n/3};cache.set(k,r);return r
}
// The shaders of the game normalise what they get, a cook that reads the file does
// not. A normal of no length takes the direction of its triangles.
function unit(nor,pos,idx){
 let out=null,empty=0
 for(let i=0;i<nor.length;i+=3){
  const l=Math.hypot(nor[i],nor[i+1],nor[i+2])
  if(Math.abs(l-1)<.004)continue
  out??=nor.slice()
  if(l>1e-6){out[i]/=l;out[i+1]/=l;out[i+2]/=l}else{out[i]=out[i+1]=out[i+2]=0;empty++}
 }
 if(!empty)return out||nor
 const sum=new Float64Array(nor.length)
 for(let k=0;k<idx.length;k+=3){
  const a=idx[k]*3,b=idx[k+1]*3,c=idx[k+2]*3
  const ux=pos[b]-pos[a],uy=pos[b+1]-pos[a+1],uz=pos[b+2]-pos[a+2],vx=pos[c]-pos[a],vy=pos[c+1]-pos[a+1],vz=pos[c+2]-pos[a+2]
  const n=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx]
  for(const p of [a,b,c])for(let j=0;j<3;j++)sum[p+j]+=n[j]
 }
 for(let i=0;i<out.length;i+=3)if(out[i]===0&&out[i+1]===0&&out[i+2]===0){
  const l=Math.hypot(sum[i],sum[i+1],sum[i+2])
  if(l>1e-12){out[i]=sum[i]/l;out[i+1]=sum[i+1]/l;out[i+2]=sum[i+2]/l}else out[i+1]=1
 }
 return out
}
const samePoint=(p,a,b)=>p[a*3]===p[b*3]&&p[a*3+1]===p[b*3+1]&&p[a*3+2]===p[b*3+2]

// ---- materials --------------------------------------------------------------------------------------------------
const MAPS=['map','normalMap','roughnessMap','metalnessMap','aoMap','emissiveMap','alphaMap','bumpMap','lightMap','clearcoatNormalMap']
const NUMBERS=['envMapIntensity','aoMapIntensity','bumpScale','clearcoat','clearcoatRoughness','transmission','ior','sheen','reflectivity','specularIntensity','iridescence','lightMapIntensity']
function texture(t,hint){
 if(!t?.isTexture)return null
 const im=t.image
 if(!im)return null
 const blob=globalThis.bakeBlobs.get(im)
 const flip=im instanceof ImageBitmap?blob?.options?.imageOrientation==='flipY':!!t.flipY
 const wrap=[t.wrapS,t.wrapT].map(w=>w===1000?'repeat':w===1002?'mirror':'clamp'),srgb=t.colorSpace==='srgb'
 const k=[t.source.uuid,srgb,wrap,flip].join(),cache=S.texCache??=new Map()
 if(cache.has(k))return cache.get(k)
 const id=out.textures.length;cache.set(k,id)
 out.textures.push({id,kind:'canvas',name:t.name||hint,file:'',w:im.width||im.naturalWidth||0,h:im.height||im.naturalHeight||0,srgb,wrap,flip})
 S.pictures??=[];S.pictures.push({id,t,im,blob:blob?.blob})
 return id
}
// The sources of shader hooks are kept once, under the hash of their text.
function hooks(m){
 const list=[],sources=out.hookSources??={}
 const code=f=>{const text=String(f),h='fn:'+hash32(text).toString(16);sources[h]??=text.slice(0,20000);return h}
 let k=''
 try{k=String(m.customProgramCacheKey())}catch(e){k='failed'}
 k=k.replaceAll(/onBeforeCompile\(\)\s*\{\s*\}/g,'')
 const cut=k.search(/(daylight\d|\/scans\d|\/playerLight)/),head=cut<0?k:k.slice(0,cut)
 if(/[{;]|=>/.test(head)){list.push(code(head));k=cut<0?'':k.slice(cut)}
 list.push(...k.split('/').map(v=>v.trim()).filter(Boolean).map(v=>v.length>90?code(v):v))
 if(Object.hasOwn(m,'onBeforeCompile')&&!list.length)list.push(code(m.onBeforeCompile))
 return list
}
function material(m,q){
 const cache=S.matCache??=new Map()
 if(cache.has(m))return cache.get(m)
 const u=m.userData||{},owner=(q?.owner||'kit.js').replace(/\.js$/,'')
 const map=MAPS.map(k=>m[k]).find(t=>t?.isTexture)
 const family=u.matsKey||(u.pbrKey?u.pbrKey.split('|')[0]:'')||u.pbr||owner+':'+(m.name||u.cityFinish||fileOf(m.map)||m.type.replace('Material',''))
 const walked=S.materials.get(m),day=walked?.day||values(m),night=walked?.night
 const r={
  key:'',family,name:m.name||'',type:m.type,options:u.pbrKey?.includes('|')?JSON.parse(u.pbrKey.slice(u.pbrKey.indexOf('|')+1)):null,
  source:u.matsKey?'mats':u.pbrKey||u.pbr?'pbr':'own',finish:u.cityFinish||null,
  color:day.color||[1,1,1]
 }
 for(const k of MAPS){const id=texture(m[k],family+' '+k);if(id!==null||/^(map|normalMap|roughnessMap|aoMap|emissiveMap)$/.test(k))r[k]=id}
 Object.assign(r,{
  repeat:map?map.repeat.toArray().map(r6):[1,1],offset:map?map.offset.toArray().map(r6):[0,0],
  roughness:r4(m.roughness??1),metalness:r4(m.metalness??0),normalScale:m.normalScale?m.normalScale.toArray().map(r4):[1,1],
  opacity:day.opacity,transparent:!!m.transparent,alphaTest:m.alphaTest,side:['front','back','double'][m.side],
  emissive:day.emissive||[0,0,0],emissiveIntensity:day.emissive?.some(v=>v>0)?day.emissiveIntensity:0,
  vertexColors:!!m.vertexColors,poly:m.polygonOffset?[m.polygonOffsetFactor,m.polygonOffsetUnits]:null,order:0,
  depthWrite:m.depthWrite,flat:!!m.flatShading,hooks:hooks(m)
 })
 if(map?.rotation)r.rotation=r6(map.rotation)
 // Each map has its own transform. Only the unusual case is written.
 for(const k of MAPS){const t=m[k];if(t?.isTexture&&t!==map&&(t.repeat.x!==map.repeat.x||t.repeat.y!==map.repeat.y||t.offset.x!==map.offset.x||t.offset.y!==map.offset.y))(r.transforms??={})[k]=[...t.repeat.toArray(),...t.offset.toArray()].map(r6)
  if(t?.isTexture&&t.channel)(r.channels??={})[k]=t.channel}
 for(const k of NUMBERS)if(typeof m[k]==='number'&&m[k]!==({envMapIntensity:1,aoMapIntensity:1,bumpScale:1,ior:1.5,reflectivity:.5,specularIntensity:1,lightMapIntensity:1}[k]??0))r[k]=r4(m[k])
 if(m.blending!==S.T.NormalBlending)r.blending=m.blending
 if(u.streetBase)r.base=u.streetBase.isColor?u.streetBase.toArray().map(r6):true
 if(night&&JSON.stringify(night)!==JSON.stringify(day))r.night=night
 if(walked?.moving)r.changes=true
 const text=JSON.stringify(r),seen=S.matSeal??=new Map()
 let id=seen.get(text)
 if(id===undefined){id=out.materials.length;seen.set(text,id);r.key=family+'#'+hash32(text).toString(16);out.materials.push(r)}
 cache.set(m,id);return id
}
function fileOf(t){const b=t&&globalThis.bakeBlobs.get(t.image);return t?.name||(b?'image':t?'canvas':'')}

// ---- meshes and sets ------------------------------------------------------------------------------------------------
const place=q=>({owner:q.owner.replace(/\.js$/,''),name:q.names||q.name,path:q.path})
const FULL=[0,Infinity]
function groupsOf(g,mats){
 if(!Array.isArray(mats))return null
 const list=g.groups.length?g.groups:[{start:0,count:g.index?g.index.count:g.attributes.position.count,materialIndex:0}]
 return list.filter(p=>mats[p.materialIndex]&&mats[p.materialIndex].visible!==false).map(p=>[p.start,Number.isFinite(p.count)?p.count:(g.index?g.index.count:g.attributes.position.count)-p.start,p.materialIndex])
}
function shape(g,mats,range,q){
 const groups=groupsOf(g,mats),k=geometry(g,range&&(range[0]>0||Number.isFinite(range[1]))?range:null,groups)
 if(k.id<0)return null
 // A street-building material takes its colour from its scan at first draw.
 for(const m of [].concat(mats))if(m.userData?.streetBase&&q?.o&&Object.hasOwn(q.o,'onBeforeRender'))try{q.o.onBeforeRender()}catch{}
 return groups?{geo:k.id,groups:k.groups.map(([a,b,i])=>[a,b,material(mats[i],q)]),tris:k.tris}:{geo:k.id,mat:material(mats,q),tris:k.tris}
}
function noteOrder(s,order){if(order)for(const id of s.groups?s.groups.map(g=>g[2]):[s.mat])out.materials[id].order=order}
function mesh(o,q,extra){
 const g=q.geometry||o.geometry,mats=q.material||o.material,s=shape(g,mats,q.range,q)
 if(!s)return false
 const e=o.matrixWorld.elements,det=det3(e)
 if(Math.abs(det)<1e-12)return false
 noteOrder(s,o.renderOrder)
 const {tris,...rest}=s,p=g.attributes.position
 const px=Math.round((e[12]+e[0]*p.getX(0)+e[4]*p.getY(0)+e[8]*p.getZ(0))*10),pz=Math.round((e[14]+e[2]*p.getX(0)+e[6]*p.getY(0)+e[10]*p.getZ(0))*10)
 out.meshes.push({...rest,m:Array.from(e),cast:!!o.castShadow,recv:!!o.receiveShadow,order:o.renderOrder,...place(q),seed:hash32(q.owner+q.name+px+','+pz),near:q.near!==false,...extra})
 count(q,s,1);return true
}
function set(g,mats,matrices,colors,q,o){
 const n=matrices.length/16
 if(!n)return false
 const s=shape(g,mats,q.range,q);if(!s)return false
 noteOrder(s,o.renderOrder||0)
 const {tris,...rest}=s
 const white=!colors||colors.every(v=>v===1)
 out.sets.push({...rest,count:n,matrices:S.bin.put(matrices),colors:white?null:S.bin.put(colors),cast:!!o.castShadow,recv:!!o.receiveShadow,...place(q),near:q.near!==false})
 count(q,s,n);return true
}
function count(q,s,n){S.sum??={tris:0,drawn:0};S.sum.tris+=s.tris;S.sum.drawn+=s.tris*n}
// By place, in squares of 8 m, so that instances of one spot stay together and
// the parts of one object keep the same order.
const byPlace=(a,b)=>{
 const p=a.m,q=b.m
 for(const v of [Math.floor(p[12]/8)-Math.floor(q[12]/8),Math.floor(p[14]/8)-Math.floor(q[14]/8),p[12]-q[12],p[14]-q[14],p[13]-q[13]])if(v)return v
 for(let i=0;i<12;i++)if(p[i]!==q[i])return p[i]-q[i]
 return 0
}
// World matrices of the instances that have a size.
function instances(o,rows){
 const T=S.T,w=o.matrixWorld,m=new T.Matrix4(),list=[]
 if(rows)for(const r of rows)list.push([r.m,r.col])
 else{const a=o.instanceMatrix.array,c=o.instanceColor?.array;for(let i=0;i<o.count;i++)list.push([a.subarray(i*16,i*16+16),c?c.subarray(i*3,i*3+3):null])}
 const keep=list.filter(([e])=>Math.abs(det3(e))>1e-12&&e.every(Number.isFinite))
 const M=new Float32Array(keep.length*16),C=keep.some(r=>r[1])?new Float32Array(keep.length*3).fill(1):null
 keep.forEach(([e,c],i)=>{m.fromArray(e);m.premultiply(w);M.set(m.elements,i*16);if(c)C.set(c,i*3)})
 return [M,C,list.length-keep.length]
}
async function town(){
 let empty=0
 for(const q of S.objs)if(q.kind==='static'){
  if(S.bin.full())await S.bin.drain()
  const o=q.o
  if(o.isInstancedMesh){
   // The order in which the visitor met the instances must not matter.
   const rows=q.inst?.rows&&/i/.test(q.flags)?[...q.inst.rows.values()].sort(byPlace):null
   const [M,C,zero]=instances(o,rows);empty+=zero
   if(!set(q.geometry||o.geometry,q.material||o.material,M,C,q,o)){q.kind=SKIP;q.why='no instances'}
   else for(const [name,a] of Object.entries(o.geometry.attributes))if(a.isInstancedBufferAttribute){
    if(rows||zero)S.notes.push(q.path+' per instance '+name+' left out');else (out.sets.at(-1).extra??={})[name]=[S.bin.put(floats(a,a.itemSize)),a.count,a.itemSize]
   }
  }else if(!mesh(o,q)){q.kind=SKIP;q.why='no triangles'}
 }
 S.empty=empty
}
function lines(){
 for(const q of S.objs)if(q.kind===LINE){
  const o=q.o,A=o.geometry.attributes,p=floats(A.position,3).slice(),v=new S.T.Vector3(),n=o.geometry.index
  for(let i=0;i<p.length;i+=3){v.fromArray(p,i).applyMatrix4(o.matrixWorld).toArray(p,i)}
  const list=n?Float32Array.from(Array.from(n.array.slice(0,n.count)).flatMap(i=>[p[i*3],p[i*3+1],p[i*3+2]])):p
  out.lines.push({pos:[S.bin.put(list),list.length/3],pairs:!!o.isLineSegments,color:o.material.color?.toArray().map(r6)||[1,1,1],opacity:r4(o.material.opacity),...place(q)})
 }
}

// ---- homes: every cell once --------------------------------------------------------------------------------------------
async function homes(){
 const parts=new Map()
 if(!S.dress?.bake)throw Error('homes-dress.js has no bake()')
 let cells=0
 for(const c of S.dress.bake()){
  cells++
  // Release the temporary geometries of completed blocks during offline export.
  if(cells%64===0){await S.bin.drain();globalThis.gc?.()}
  if(S.bin.full())await S.bin.drain()
  c.group.updateMatrixWorld(true)
  for(const o of c.group.children){const q={owner:'homes-dress.js',name:o.name,names:o.name,path:'homes/'+c.key+'/'+o.name.replace(/^Dressed /,''),o};mesh(o,q);S.geoCache.clear()}
  for(const [name,s] of c.inst){
   let p=parts.get(name);if(!p)parts.set(name,p={m:[],c:[]})
   for(const v of s.m)p.m.push(v);for(const v of s.c)p.c.push(v)
  }
 }
 const T=S.T,a=new T.Matrix4(),b=new T.Matrix4(),col=new T.Color()
 for(const name of [...parts.keys()].sort()){
  const {m,c}=parts.get(name),n=m.length/16
  if(TREE.test(name)){for(let i=0;i<n;i++)tree(name,'homes-dress',a.fromArray(m,i*16));continue}
  if(S.bin.full())await S.bin.drain()
  S.dress.parts(name).forEach((e,k)=>{
   const M=new Float32Array(n*16),tinted=e.role==='frame'||e.role==='room',C=tinted?new Float32Array(n*3):null
   for(let i=0;i<n;i++){
    b.multiplyMatrices(a.fromArray(m,i*16),e.part.matrix).toArray(M,i*16)
    if(tinted)col.setHex(c[2*i+(e.role==='frame'?0:1)]).toArray(C,i*3)
   }
   const q={owner:'homes-dress.js',name:'House part '+name,names:'House part '+name,path:'homes/part/'+name+'/'+k}
   set(e.mesh.geometry,e.mesh.material,M,C,q,{castShadow:/^house_(balcony|stairs|canopy|chimney)/.test(name),receiveShadow:true})
  })
 }
 let tiles=0
 if(S.gardens?.bake)for(const t of S.gardens.bake()){tiles++;if(S.bin.full())await S.bin.drain();t.mesh.updateMatrixWorld(true);mesh(t.mesh,{owner:'home-gardens.js',name:t.mesh.name,names:t.mesh.name,path:'gardens/'+t.key,o:t.mesh});S.geoCache.clear()}
 else S.notes.push('home gardens have no bake()')
 S.homes={cells,parts:parts.size,tiles}
}

// ---- kit fields, kit models, trees ------------------------------------------------------------------------------------------
const treeRows=new Map()
function treeOf(model,src,wood=false){
 const k=model+'|'+src+'|'+wood;let r=treeRows.get(k);if(!r)treeRows.set(k,r={model,src,wood,rows:[]})
 return r
}
function tree(model,src,m,c,wood=false){
 const r=treeOf(model,src,wood)
 const e=m.elements,sx=Math.hypot(e[0],e[1],e[2]),sy=Math.hypot(e[4],e[5],e[6])
 if(sx<1e-6||sy<1e-6)return
 r.rows.push(e[12],e[13],e[14],Math.atan2(-e[2],e[0]),sx,sy,...(c||[1,1,1]))
}
function fields(){
 const T=S.T,m=new T.Matrix4()
 for(const f of S.kit.fields){
  // Drawn and turned by their module, traffic signs for example: not a second time in the tiles.
  if(stays(f.group)||f.group.userData.live){S.notes.push('field '+f.name+' stays live');continue}
  if(!f.source)throw Error('kit.js does not give the source distances of a field')
  f.group.updateWorldMatrix(true,false)
  const all=[]
  for(const k of [...f.cells.keys()].sort())for(const one of f.cells.get(k).matrices)if(Math.abs(det3(one.elements))>1e-12)all.push(m.multiplyMatrices(f.group.matrixWorld,one).clone())
  if(!all.length)continue
  if(TREE.test(f.name)){for(const one of all)tree(f.name,'field '+S.owner(f.group).replace(/\.js$/,''),one);continue}
  const M=new Float32Array(all.length*16);all.forEach((one,i)=>M.set(one.elements,i*16))
  out.fields.push({name:f.name,near:f.source.near,far:f.source.far,shadowFar:f.source.castShadow?f.source.shadowFar:0,rows:S.bin.put(M),count:all.length,owner:S.owner(f.group).replace(/\.js$/,'')})
 }
 for(const name of S.kit.names().sort())if(!TREE.test(name)&&!CAR.test(name)){
  const levels=[]
  for(let i=0;i<S.kit.lods(name);i++)levels.push(S.kit.meshes(name,i).map(p=>{const s=shape(p.geometry,p.material,null,null);if(!s)return null;const {tris,...rest}=s;return {...rest,m:Array.from(p.matrix.elements)}}).filter(Boolean))
  out.kit.push({name,levels})
 }
}
function trees(){
 const T=S.T,m=new T.Matrix4()
 // Single kit trees and instanced groups. The first part of a model gives its place.
 const roots=new Set()
 for(const q of S.objs)if(q.why==='tree placement'){let p=q.o;while(p.parent&&p.parent!==S.scene&&kitName(p.parent))p=p.parent;roots.add(p)}
 for(const p of roots){
  let first=null;p.traverse(o=>{if(!first&&o.isMesh)first=o})
  let on=true;for(let a=p;a;a=a.parent)if(a.userData.retired||a.userData.replaced)on=false
  if(!on)continue
  const name=kitName(first),src=S.owner(p).replace(/\.js$/,'')
  p.updateWorldMatrix(true,true)
  if(first.isInstancedMesh){
   const back=S.kit.meshes(name,0)[0].matrix.clone().invert()
   for(let i=0;i<first.count;i++){first.getMatrixAt(i,m);tree(name,src,m.multiply(back).premultiply(first.matrixWorld))}
  }else tree(name,src,p.matrixWorld)
 }
 const w=S.B.woodland
 if(w?.placements)for(const g of w.placements())for(let i=0;i<g.n;i++)tree(g.model,'forest',m.fromArray(g.m,i*16),g.col.slice(i*3,i*3+3),g.wood)
 else S.notes.push('forest.js gives no placements')
 // homes-dress.js rests in the streamed town. What it planted through the forest while
 // homes() furnished every garden goes into trees.json (cook.mjs).
 if(w?.gardens)for(const {model,rows} of w.gardens())for(let i=0;i<rows.length;i+=9)treeOf(model,'homes-dress').rows.push(...rows.slice(i,i+9))
 else S.notes.push('forest.js gives no garden trees')
 // The lindens of the garden and other trees that a module instances itself.
 for(const q of S.objs)if(q.owner==='garden.js'&&/deblo/.test(q.name)&&q.o.isInstancedMesh)for(let i=0;i<q.o.count;i++){q.o.getMatrixAt(i,m);tree('garden_linden','garden',m.premultiply(q.o.matrixWorld))}
 out.treeRow=['x','y','z','yaw','scaleXZ','scaleY','r','g','b']
 for(const k of [...treeRows.keys()].sort()){
  const {rows,...r}=treeRows.get(k)
  out.trees.push({...r,count:rows.length/9,rows:S.bin.put(new Float32Array(rows))})
 }
}

// ---- plain data -------------------------------------------------------------------------------------------------------------
function logic(){
 const {D,B,scene,T}=S,e=new T.Euler(),v=new T.Vector3(),k=new T.Quaternion(),s=new T.Vector3()
 const plain=a=>JSON.parse(JSON.stringify(a??null,(k,v)=>typeof v==='number'?r4(v):v?.isObject3D||typeof v==='function'?undefined:v))
 // Parked vehicles stand on their wheels, so they carry pitch and roll.
 // The fleet keeps them as rows, a module without it as meshes in the scene.
 const cars=[],rows=globalThis.bakeParked||[]
 for(const b of rows){
  if(b.node)b.node.updateWorldMatrix(true,false)
  const place=b.matrix||b.node.matrixWorld
  place.decompose(v,k,s);e.setFromQuaternion(k,'YXZ')
  cars.push({model:b.model||b.node.name.replace(/\d+$/,''),variant:b.node?.name||null,x:r3(v.x),y:r3(v.y),z:r3(v.z),yaw:r4(-e.y),pitch:r4(e.x),roll:r4(e.z),bus:!!b.bus,look:plain(b.look),width:r3(b.width),length:r3(b.length)})
 }
 if(!rows.length)for(const o of scene.children){
  if(S.owner(o)!=='life.js'||!o.isMesh||!o.children.length||!o.name)continue
  o.updateWorldMatrix(true,false);o.matrixWorld.decompose(v,k,s);e.setFromQuaternion(k,'YXZ')
  cars.push({model:o.name.replace(/\d+$/,''),variant:o.name,x:r3(v.x),y:r3(v.y),z:r3(v.z),yaw:r4(-e.y),pitch:r4(e.x),roll:r4(e.z),lot:!!o.userData.civicLot,paint:[].concat(o.material).find(m=>m.name==='car paint')?.color.toArray().map(r4)||null})
 }
 const benches=[]
 for(const f of S.kit.fields)if(/bench/.test(f.name))for(const c of f.cells.values())for(const m of c.matrices)if(Math.abs(det3(m.elements))>1e-12){m.decompose(v,k,s);e.setFromQuaternion(k,'YXZ');benches.push({model:f.name,x:r3(v.x),y:r3(v.y),z:r3(v.z),yaw:r4(e.y)})}
 for(const q of S.objs)if(/bench/.test(q.kit)&&q.kind==='static'&&!q.o.isInstancedMesh){let p=q.o;while(p.parent&&kitName(p.parent))p=p.parent;p.matrixWorld.decompose(v,k,s);e.setFromQuaternion(k,'YXZ');const b={model:q.kit,x:r3(v.x),y:r3(v.y),z:r3(v.z),yaw:r4(e.y)};if(!benches.some(a=>a.x===b.x&&a.z===b.z))benches.push(b)}
 return {
  blocks:plain(D.blocks),circles:plain(D.circles),openSites:plain(D.openSites),places:plain(D.places),tour:plain(B.tour),catalog:plain(B.catalog),
  lamps:B.lamps.poles.map(p=>({x:r3(p.x),z:r3(p.z),m:p.M?.elements?.map(r4)||null,modern:!!p.modern,...plain(Object.fromEntries(Object.entries(p).filter(([k,v])=>!['x','z','M','modern'].includes(k)&&typeof v!=='object'&&typeof v!=='function')))})),
  fixtures:plain(scene.userData.fixtures),parkSeating:plain(scene.userData.parkSeating),furniture:plain(B.furnishings.placements),benches,cars,
  parked:plain({mall:B.mall.cars,works:B.works.cars,east:B.eastSide.cars,aden:B.adenCars,park:B.parkArea.cars,trgovina:B.trgovina.cars,bank:B.bankCars,harem:B.haremCars,street:B.streetCars,municipal:B.mall.municipal?.cars}),
  trees:plain(D.trees)
 }
}

// ---- textures -------------------------------------------------------------------------------------------------------------------
async function pictures(){
 const canvas=document.createElement('canvas')
 const asPNG=c=>new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('PNG failed')),'image/png'))
 for(const {id,t,im,blob} of S.pictures||[]){
  const e=out.textures[id]
  let body=blob
  if(!body&&im instanceof HTMLImageElement)body=await (await fetch(im.src)).blob()
  if(!body&&(im instanceof HTMLCanvasElement||globalThis.OffscreenCanvas&&im instanceof OffscreenCanvas))body=im.toBlob?await asPNG(im):await im.convertToBlob({type:'image/png'})
  if(!body){
   canvas.width=e.w;canvas.height=e.h
   const x=canvas.getContext('2d')
   if(im.data){
    const n=e.w*e.h,c=im.data.length/n,p=new Uint8ClampedArray(n*4).fill(255),scale=im.data instanceof Float32Array||im.data instanceof Uint16Array?255:1
    for(let i=0;i<n;i++)for(let k=0;k<4;k++)p[i*4+k]=k<c?im.data[i*c+k]*scale:k<3&&c===1?p[i*4]:255
    x.putImageData(new ImageData(p,e.w,e.h),0,0);e.data=im.data.constructor.name
   }else x.drawImage(im,0,0)
   body=await asPNG(canvas)
  }
  const a=await S.bin.post('/tex',body)
  e.file=a.file;e.kind=a.kind||(blob||im instanceof HTMLImageElement?'image':'canvas');if(a.name)e.name=a.name
 }
}

export async function run(source){
 setup();await arrive();inventory();say(S.objs.length,'objects',S.materials.size,'materials')
 // Scans arrive late. A one pixel stand-in means the picture is still coming.
 for(let i=0;i<240;i++){
  let open=0
  for(const m of S.materials.keys())for(const k of MAPS)if(m[k]?.isTexture&&(!m[k].image||m[k].image.width===1))open++
  if(!open)break
  if(i===239)S.notes.push(open+' textures never arrived')
  await new Promise(r=>setTimeout(r,250))
 }
 // From here on the pictures are only names and sizes: their pixels go, the files stay.
 say('pixels given back:',globalThis.bakeRelease?.()||0,'MB')
 await survey()
 const verdict=classify()
 return write(source,verdict)
}
// The timers of the page stop before the first byte is written: the writers wait for the disk
// now, and nothing may change the town in between.
function still(){for(let i=setTimeout(()=>{});i>0;i--){clearTimeout(i);clearInterval(i)}}

import {text as factText,hash as factHash} from './ledger.js'
// What the start of the game may leave out (PLAN-START.md). cook.mjs extras makes the file of the game from it.
// parts: one letter per row of D.parts. t in the tiles, r retired or cut away completely, l live, - no mesh, ? unknown.
export function begin(source){
 const {D,B}=S,by=new Map(S.objs.map(q=>[q.o,q])),ids=[]
 const parts=D.parts.map((_,i)=>{
  const o=B.city.exportParts[i],q=o&&by.get(o)
  if(!o)return '-'
  if(!q)return '?'
  if(q.kind==='static'){ids.push(q.id);return 't'}
  return q.kind===SKIP?'r':'l'
 }).join('')
 return {version:1,source:source.hash,base:factHash(factText(D.parts.map(p=>p.slice(0,3)))),parts,partIds:ids.sort(),
  signs:{wish:factHash(factText(D.signWish||[])),list:(D.signsUp||[]).map(({kind,x,z,yaw,cost,moved})=>({kind,x,z,yaw,cost,moved}))}}
}

export async function write(source,verdict=summary()){
 S.bin=output()
 still();globalThis.bakeRelease?.();globalThis.gc?.()
 say('writing')
 await town();await S.bin.drain();say('town',out.meshes.length,'meshes',out.sets.length,'sets')
 fields();lines();await S.bin.drain();say('kit',out.fields.length,'fields',out.kit.length,'models')
 globalThis.gc?.()
 await homes();await S.bin.drain();globalThis.gc?.();say('homes',JSON.stringify(S.homes))
 trees()
 const data=logic()
 await S.bin.close()
 await pictures();say(out.textures.length,'textures')
 const live=S.objs.filter(q=>q.kind===LIVE),skipped=S.objs.filter(q=>q.kind===SKIP&&q.why!=='tree placement')
 const row=q=>[q.path,q.owner.replace(/\.js$/,''),q.names,q.why]
 const scene={version:1,source,binary:S.bin.size,...out,logic:data,live:live.map(q=>q.path),liveWhy:live.map(row),skipped:skipped.map(row)}
 await S.bin.text('scene.json',JSON.stringify(scene))
 // What the tiles contain, far stand-ins included: the game takes these objects out
 // of its scene. Lines, trees, kit fields and house parts are not listed. The first
 // two stay, the others are switched off as a whole by engine/town.js.
 const replaced=S.objs.filter(q=>q.kind==='static').map(q=>q.id).sort()
 await S.bin.text('replaced.json',JSON.stringify({version:2,source:source.hash,list:replaced}))
 // version 2: things that were only marked userData.live=true lie in the tiles as well (live-rules.js).
 // The same in words, to find out what a build does not recognise.
 await S.bin.text('replaced.txt',S.objs.filter(q=>q.kind==='static').map(q=>[q.id,q.owner,q.called].join('\t')).sort().join('\n'))
 // This optional index cannot make a good mesh dump unusable.
 try{
  const first=begin(source)
  await S.bin.text('calls.json',JSON.stringify({version:1,source:source.hash,calls:globalThis.bakeCalls||[],facts:globalThis.bakeFacts||{},floors:globalThis.bakeFloors||null}))
  await S.bin.text('start.json',JSON.stringify(first))
 }catch(e){say('optional startup index skipped',e.message)}
 const n=a=>a.reduce((s,q)=>s+q.count,0)
 return {
  totals:{bytes:S.bin.size,replaced:replaced.length,geos:out.geos.length,materials:out.materials.length,textures:out.textures.length,meshes:out.meshes.length,sets:out.sets.length,instances:n(out.sets),
   lines:out.lines.length,fields:out.fields.length,fieldRows:n(out.fields),kit:out.kit.length,trees:n(out.trees),live:live.length,skipped:skipped.length,drawnTriangles:S.sum.drawn,folded:S.folded,lost:S.lost},
  homes:S.homes,empty:S.empty,verdict,notes:S.notes,
  late:late(),errors:S.errors||[],
  // Marked userData.live=true, without a reason, and still all the time: in the tiles now.
  taken:[...S.objs.filter(q=>q.marked&&q.kind==='static').reduce((m,q)=>{const k=q.owner+' | '+(q.names||'').split(' < ').at(-1);return m.set(k,(m.get(k)||0)+1)},new Map())].map(([k,n])=>k+' | '+n).sort()
 }
}
// Objects that joined the scene during the walk and belong to no known system.
function late(){
 const m=new Map()
 const go=o=>{
  if(S.fieldGroups.has(o))return
  if(!S.known.has(o)&&(o.isMesh||o.isLine)&&S.owner(o)!=='homes-dress.js'){const k=S.owner(o)+' | '+(o.name||o.type);m.set(k,(m.get(k)||0)+1)}
  o.children.forEach(go)
 }
 S.scene.children.forEach(go)
 return [...m].map(([k,n])=>k+' | '+n)
}
export {setup,arrive,inventory,survey,classify,visit,look,step,cells,walk,unseen,town,fields,homes,trees,lines,logic,pictures,out,late,summary}
