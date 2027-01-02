import {streetPass,SPAWN_RADIUS} from './street-pass.js'
import {periodShadows} from './period-depth.js'
// The streamed town: loads tiles, uploads them within a budget, fades between
// levels and draws everything static with a dozen three.js objects.
//
//   const city=createCity({T,renderer,scene,base,fetchBytes,surface,profile})
//   city.update(camera,velocity,dt)   once per frame before rendering
//   await city.ready(x,z,radius)      everything near a place is on screen, true;
//                                     {signal} as fourth argument gives it up, false
//
// base       '/city/' or {base:'/city/',v:'hash'}: folder with city.json
// fetchBytes optional (path,{signal,priority}) => Promise<ArrayBuffer>. The buffer
//            is handed over to the worker. Without it the workers fetch themselves.
// surface    {opaque,cutout,glass,decal,legacy} materials, optional depth:{opaque,
//            cutout}, dissolve:{...}, instanced:{...}. Missing variants are copies
//            of the material with ZV_DISSOLVE defined, see cover.js for the shader
//            part and the attributes below. Hand over final materials: a hook that
//            is added later does not reach the copies (city.materials lists them).
// worker     optional worker source text or URL, default __TILE_WORKER__ (bundle)
// target     optional render target of the main pass, found at the first frame
//
// VERTEX ATTRIBUTES, one interleaved buffer of 24 bytes per vertex
//   position u16 x4 (use .xyz, the mesh matrix holds base and step)
//   mid      u16 x1 material id (the fourth component of position)
//   normal   i16 x2 normalised, octahedral, in normal.xy
//   uv       f32 x2       color u8 x4 normalised, tint and openness
//   instanceMatrix f32 x16, instanceColor u8 x4 normalised for prototypes,
//   instanceOpen u8 normalised (the fourth byte of the colour)
//
// HOW IT IS DRAWN. Each class owns one three.js mesh for solid tiles, one for
// fading tiles and one for prototypes. three sets up program, lights and uniforms
// for that mesh and draws nothing (instance count 0). The hook that follows walks
// the visible tiles with plain GL: bind the tile, set its matrix through the
// uniform objects of three (their cache stays true), draw the visible cells with
// one WEBGL_multi_draw call. A tile costs a few GL calls instead of a full pass
// through the render list.
//
// SHADOWS. The camera of every render call is culled on its own when three walks
// the scene. The shadow map renderer of three calls onAfterShadow with the light
// camera, and the cells are culled against that camera there, so geometry behind
// the viewer still casts. Nothing has to be configured. A renderer of its own can
// use city.castList(frustum), or bind a program through three and call
// city.drawCasters(renderer,depthMaterial,camera). city.casters counts changes of
// the casting geometry, and when scene.userData.shadowDirty is a list the box of
// every changed tile is added to it: redraw a cached shadow map that it touches.
// The city is also found as scene.userData.town, its meshes have userData.town.
import {TILE,coverUniforms} from './cover.js'
import {programGate} from './gate.js'
import {quickText,DROPPED} from './quick.js'
import {unpack} from './tile-worker.js'
import {residentialScenes,gateBatch} from './house-parts.js'
import {createHorizon,openSolid} from './horizon.js'
import {scars} from './scars.js'
import {readers} from '../device-budget.js'

const CLASS=['opaque','cutout','glass','decal','legacy'],CELLS=16,STRIDE=24,SLICE=262144
const UNLOADED=0,REQUESTED=1,DECODING=2,READY=3,UPLOADING=4,RESIDENT=5,VISIBLE=6,RETAINED=7,ABSENT=8
export const STATES=['unloaded','requested','decoding','ready','uploading','resident','visible','retained','absent']
export const profiles={
 high:{enter:[140,640],leave:[28,56],keep:[90,160],memory:900e6,small:60,castNear:60,ms:1.2,bytes:1.5e6,jumpBytes:8e6,bootBytes:16e6,fade:.7,refill:4,fillMs:.5,flight:8,finished:10,workers:4,shadowCoarse:.42,props:1,split:4000,hide:1},
 desktop:{enter:[140,500],memory:500e6,props:1},
 standard:{enter:[110,500],memory:500e6,props:.8},
 low:{enter:[70,320],memory:260e6,small:40,props:.6},
 phone:{enter:[50,256],memory:160e6,small:30,flight:4,workers:1,props:.5}
}
// Stationary cameras keep the existing radii. At speed keep a corridor ahead,
// leaving the eviction and memory ceilings intact.
export function travelLead(speed,high,bytes){
 const cap=high?160:bytes>=800e6?330:bytes>=500e6?268:bytes>=240e6?165:120
 return Math.min(speed*5+Math.max(0,speed-14)*3.25,cap)
}
export function roadPriority(distance,here,level,visible,speed){
 const driving=speed>8
 const early=driving&&distance<42
 // Prefer the pavement and markings of the next section over detail behind.
 const boost=early?(level===1?56:27):0
 return distance+(level===0?40:0)+(visible?0:60)-boost+(driving?Math.min(36,here*.085):0)
}
// At startup the horizon (-200 and up) used to occupy the entire worker queue.
// The same order is used by the file desk and by the worker/upload queues.
export function firstTileRank(d,level){
 // Cover both sides of a 31 m corner before the heavier collision tiles.
 if(level===1&&d<=44)return d-560
 if(level===1&&d<=110)return d-500
 if(level===0&&d<=12)return d-510
 return null
}
// Only visible shares count. A download, a failed tile and a parked retry are
// not ground. Close to the player we also need the full collision mesh.
export function localCoverage(tileAt,x,z,radius,detail=12){
 let centre=false
 const i0=Math.floor(x/TILE),j0=Math.floor(z/TILE)
 for(let j=Math.floor((z-radius)/TILE);j<=Math.floor((z+radius)/TILE);j++){
  for(let i=Math.floor((x-radius)/TILE);i<=Math.floor((x+radius)/TILE);i++){
   const dx=Math.max(0,i*TILE-x,x-(i+1)*TILE),dz=Math.max(0,j*TILE-z,z-(j+1)*TILE)
   const d2=dx*dx+dz*dz
   if(d2>radius*radius)continue
   const full=tileAt(0,i,j),mid=tileAt(1,i,j)
   const here=i===i0&&j===j0
   if(full||mid){
    if(full?.share!==1&&((full&&d2<=detail*detail)||mid?.share!==1))return false
   }else{
    const far=tileAt(2,i,j)
    if(far?far.share!==1:here)return false
   }
   if(here)centre=true
  }
 }
 return centre
}
const now=()=>performance.now()
const clamp=(v,a,b)=>v<a?a:v>b?b:v

// The spawn planner peeks at the same immutable buffer the city will take.
// Cache by identity so a retried or alternate town always parses its own map.
const indexes=new WeakMap()
export function tileIndex(bytes){
 if(typeof bytes==='string')return JSON.parse(bytes)
 let map=indexes.get(bytes)
 if(!map){
  map=JSON.parse(new TextDecoder().decode(bytes))
  indexes.set(bytes,map)
 }
 return map
}

export function createCity({T,renderer,scene,base='/city/',fetchBytes=null,desk=null,surface,profile='high',worker=null,target=null,onTile=null,edits=null,houses=null,quick=null,street=null}){
 const gl=renderer.getContext(),ranged=()=>renderer.extensions.has('WEBGL_multi_draw')?renderer.extensions.get('WEBGL_multi_draw'):null;let multi=ranged()
 const folder=typeof base==='string'?base:base.base,version=typeof base==='string'?'':base.v
 const gate=programGate(renderer),P={...profiles.high}
 const root=new T.Group();root.name='Town tiles';root.matrixAutoUpdate=false;root.updateMatrixWorld=()=>{}
 const stats={frame:0,gpuBytes:0,uploaded:0,uploadedTotal:0,settled:0,loads:0,aborts:0,retries:0,errors:0,evictions:0,inflight:0,queued:0,finished:0,fading:0,shown:0,
  tiles:0,cells:0,hidden:0,draws:0,triangles:0,shadowDraws:0,shadowTriangles:0,instances:0,propTriangles:0,states:{},longest:0,
  ms:{update:0,receive:0,scan:0,upload:0,fill:0,cull:0,draw:0,shadow:0}}
 let map=null,closed=false,frame=0,lastError='',horizon=null

 // ---- tiles -------------------------------------------------------------
 const grid=[null,null,null],all=[],far=[]
 let gi=0,gj=0,gw=0,gh=0,cover=null,coverTexture=null,coverDirty=false
 const at=(i,j)=>i<gi||j<gj||i>=gi+gw||j>=gj+gh?-1:(j-gj)*gw+i-gi
 const tileAt=(level,i,j)=>{const k=at(i,j);return k<0?null:grid[level][k]}
 function record(row,size){
  const {level,i,j}=row,b=row.box||[i*size,-30,j*size,(i+1)*size,60,(j+1)*size]
  // Empty country comes in blocks of 2 km under the name of one far tile: there
  // only the box tells the place.
  const far=level===2,x0=far?b[0]:i*size,z0=far?b[2]:j*size,x1=far?b[3]:(i+1)*size,z1=far?b[5]:(j+1)*size
  return {level,i,j,file:row.file||level+'/'+i+'_'+j+'.zt',from:row.from??-1,bytes:row.bytes||0,size,x0,z0,x1,z1,box:new Float32Array(b),
   state:UNLOADED,share:0,goal:0,d:Infinity,here:Infinity,rank:0,job:0,asked:0,tries:0,retryAt:0,parked:false,
   data:null,upload:null,gpu:0,vb:null,ib:null,type:0,vaos:null,matrix:null,part:null,flag:null,list:null,cells:null,all:0,sets:null,rows:false,rowsAt:-1,
   mask:0,soft:0,near:0,low:0,cut:0,slot:-1,known:false,open:0,half:0,line:0,castMask:0,least:far?new Uint8Array(CELLS):null}
 }
 async function load(path,priority='high'){
  for(let k=0;;k++)try{
   if(!k&&desk){const got=await desk.take(url(path));if(got)return got.body}
   if(fetchBytes)return await fetchBytes(path,{signal:life.signal,priority})
   const signal=typeof AbortSignal.any==='function'&&AbortSignal.timeout?AbortSignal.any([life.signal,AbortSignal.timeout(30000)]):life.signal
   const res=await fetch(url(path),{signal,priority})
   if(!res.ok)throw Error(path+' HTTP '+res.status)
   return await res.arrayBuffer()
  }catch(error){if(closed||k>=6||k&&error.name==='TimeoutError')throw error;stats.retries++;await new Promise(r=>setTimeout(r,Math.min(5000,300*2**k)))}
 }
 const url=path=>new URL(folder+path+(version?'?v='+version:''),globalThis.location?.href).href
 const life=new AbortController()
 const booted=(async()=>{
  const text=await load('city.json')
  map=tileIndex(text)
  if(houses&&houses.version===map.hash&&houses.cook===map.source?.hash&&!closed)residentialScenes.set(scene,houses)
  else houses=null
  let i1=-1e9,j1=-1e9;gi=gj=1e9
  const size=l=>map.levels?.find(v=>v.level===l)?.size||(l===2?512:TILE)
  for(const r of map.tiles){
   const s=size(r.level)/TILE
   gi=Math.min(gi,r.i*s);gj=Math.min(gj,r.j*s);i1=Math.max(i1,(r.i+1)*s);j1=Math.max(j1,(r.j+1)*s)
  }
  gw=i1-gi;gh=j1-gj
  for(let l=0;l<3;l++)grid[l]=new Array(gw*gh).fill(null)
  for(const r of map.tiles){
   const t=record(r,size(r.level));all.push(t)
   if(r.level===2){far.push(t);for(let a=0;a<4;a++)for(let b=0;b<4;b++)grid[2][at(r.i*4+a,r.j*4+b)]=t}
   else grid[r.level][at(r.i,r.j)]=t
  }
  stats.tiles=all.length
  cover=new Uint8Array(gw*gh*2)
  coverTexture=new T.DataTexture(cover,gw,gh,T.RGFormat,T.UnsignedByteType)
  coverTexture.unpackAlignment=1;coverTexture.needsUpdate=true
  coverUniforms.zvCover.value=coverTexture;coverUniforms.zvCoverMap.value=new T.Vector4(gi,gj,gw,gh)
  dirty=true
  // What houses hide is left out as soon as the map of their insides is here. The
  // town is complete without it, so nothing waits for it.
  if(map.solid?.file)load(map.solid.file,'low').then(b=>openSolid(ArrayBuffer.isView(b)?b.slice().buffer:b)).then(b=>{
   if(!closed)horizon=createHorizon(b,{hash:map.hash,shown:(i,j)=>{const k=at(i,j)*2;return k>=0&&(cover[k]===255||cover[k+1]===255)}})
  }).catch(error=>{if(!closed)console.warn('[city] nothing is hidden behind houses: '+error.message)})
  if(map.protos?.file)await loadProtos(map.protos)
 })()
 booted.catch(error=>{if(!closed){lastError=String(error);console.error('[city] '+lastError)}})

 // ---- workers -----------------------------------------------------------
 const crew=[],jobs=new Map(),most=readers();let lastJob=0,received=0,restAt=0
 // Nobody needs four of them while the visitor stands still: after 20 s without work one stays.
 function dismiss(){
  if(jobs.size||crew.length<2){restAt=0;return}
  if(!restAt){restAt=now();return}
  if(now()-restAt<20e3)return
  restAt=0;for(let k=crew.length;--k>0;)if(!crew[k].ids.size){crew[k].w.terminate();crew.splice(k,1)}
 }
 function hire(){
  const text=worker||(typeof __TILE_WORKER__==='string'?__TILE_WORKER__:null)
  if(!text)return null
  const src=/^(https?:|blob:|\/)/.test(text)?text:URL.createObjectURL(new Blob([text],{type:'text/javascript'}))
  try{
   const w=new Worker(src),c={w,ids:new Set()}
   w.onmessage=e=>{const t0=now();answer(c,e.data);received+=now()-t0}
   // A crashed worker loses its jobs: ask again through the normal retry path.
   w.onmessageerror=w.onerror=e=>{e.preventDefault?.();lastError='worker: '+e.message;for(const [id,t] of jobs)if(t.crew===c)failed(id,t,0);const k=crew.indexOf(c);if(k>=0)crew.splice(k,1);w.terminate()}
   return c
  }catch(error){lastError=String(error);return null}
  finally{if(src!==text)setTimeout(()=>URL.revokeObjectURL(src),10e3)}
 }
 // edits(hash,t): corrections of the tiles of one old cook (old-cook.js), null for all others.
 // The fitted houses of the catalogue belong to one cook as well.
 const changes=t=>{
  if(!map||t.level>=2)return null
  const old=edits?.(map.source?.hash,t)||null,group=t.level===0&&houses?.addresses[t.i+'_'+t.j]
  return group?{...old,houses:group}:old
 }
 function hand(id,t,bytes,address){
  if(!crew.length||crew.length<Math.min(P.workers,most)&&crew.every(c=>c.ids.size)){const c=hire();if(c)crew.push(c)}
  let best=null;for(const c of crew)if(!best||c.ids.size<best.ids.size)best=c
  if(!best){
   // No workers here: decode on this thread, the frame pays for it.
   Promise.resolve(bytes||fetch(address).then(r=>{if(!r.ok)throw Object.assign(Error('HTTP '+r.status),{status:r.status});return r.arrayBuffer()})).then(b=>unpack(b,changes(t))).then(tile=>arrived(id,tile),e=>{const t=jobs.get(id);if(t)failed(id,t,e.status||0,e)})
   return
  }
  t.crew=best;best.ids.add(id)
  const edits=changes(t)
  if(bytes)best.w.postMessage({id,bytes,edits},[bytes]);else best.w.postMessage({id,url:address,priority:t.level===2||t.rank<0?'high':'auto',edits})
 }
 function answer(c,m){
  const t=jobs.get(m.id)
  if(m.state){if(t&&!t.done)t.state=DECODING;return}
  c.ids.delete(m.id)
  if(!t)return
  if(m.tile)arrived(m.id,m.tile);else failed(m.id,t,m.status,m.error)
 }
 // Many small tiles can share one file: from and bytes of a row in city.json then
 // name its part. The file is fetched once and dropped with its last tile, so the
 // far town costs two requests instead of 500.
 const packs=new Map()
 function cut(t){
  let p=packs.get(t.file)
  if(!p){
   packs.set(t.file,p={left:0,data:null});for(const o of all)if(o.file===t.file&&o.state<READY)p.left++
   p.data=load(t.file);p.data.catch(()=>packs.delete(t.file))
  }
  return p.data.then(b=>{
   if(--p.left<=0)packs.delete(t.file)
   const at=ArrayBuffer.isView(b)?b.byteOffset+t.from:t.from;return (b.buffer||b).slice(at,at+t.bytes)
  })
 }
 function request(t){
  const id=++lastJob;t.job=id;t.crew=null;t.state=REQUESTED;t.asked=now();jobs.set(id,t);stats.loads++
  if(!fetchBytes&&t.from<0){
   const file=url(t.file)
   if(!desk?.has?.(file)){desk?.claimed?.(file);return hand(id,t,null,file)}
   desk.take(file).then(r=>{if(jobs.get(id)===t)hand(id,t,r?.body||null,r?null:file)})
   return
  }
  t.stop=new AbortController()
  ;(t.from<0?fetchBytes(t.file,{signal:t.stop.signal,priority:t.level===2||t.rank<0?'high':'auto'}):cut(t)).then(b=>{
   if(jobs.get(id)!==t)return
   if(ArrayBuffer.isView(b))b=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)
   hand(id,t,b)
  },e=>{if(jobs.get(id)===t)failed(id,t,e?.status||0,e)})
 }
 function arrived(id,tile){
  const t=jobs.get(id);if(!t)return
  jobs.delete(id);if(t.done)return t.done(tile)
  t.job=0;t.tries=0;t.parked=false
  t.data=tile;t.state=READY;finished.push(t);onTile?.(tile,t)
 }
 function failed(id,t,status,error){
  if(jobs.get(id)!==t)return
  jobs.delete(id);stats.errors++
  if(t.fail)return t.fail(error||Error('HTTP '+status))
  t.job=0;t.state=UNLOADED
  if(error)lastError=t.file+': '+(error.message||error)
  // A file that does not exist will not appear by asking again.
  if(status===404||status===410){t.state=ABSENT;dirty=true;return}
  t.tries++;stats.retries++
  t.parked=t.tries>=6
  t.retryAt=now()+(t.parked?30e3:Math.min(5000,300*2**(t.tries-1))*(.75+.5*Math.random()))
  dirty=true
 }
 // No longer wanted: stop the download, forget a finished decode.
 function cancel(t){
  if(t.job){
   const id=t.job;jobs.delete(id);t.job=0;t.stop?.abort();stats.aborts++
   if(t.crew?.ids.delete(id))t.crew.w.postMessage({abort:id})
   t.crew=null
  }
  if(t.state===READY){finished.splice(finished.indexOf(t),1);t.data=null}
  if(t.state===UPLOADING){gl.deleteBuffer(t.vb);gl.deleteBuffer(t.ib);t.vb=t.ib=null;t.data=t.upload=null;stats.gpuBytes-=t.gpu;t.gpu=0;if(current===t)current=null}
  t.state=UNLOADED
 }

 // ---- what is wanted ----------------------------------------------------
 const eye=new T.Vector3(1e9,0,1e9),last=new T.Vector3(1e9,0,1e9),scanned=new T.Vector3(1e9,0,1e9),look=new T.Vector3(),scannedLook=new T.Vector3()
 const centre=new Float64Array(64),focusLimit=new Float64Array(20),reach=[0,0],focuses=[],queue=[],finished=[],active=[]
 let centres=0,dirty=true,scanAt=0,hurry=0,boot=true,current=null,pressure=false,waitingFor=0
 const distance2=(x,y,z)=>x*x+y*y+z*z
 const gap=(v,a,b)=>v<a?a-v:v>b?v-b:0
 // Horizontal distance to the tile, plus the height above its roofs.
 const away=(t,x,y,z)=>Math.sqrt(distance2(gap(x,t.x0,t.x1),gap(z,t.z0,t.z1),Math.max(0,y-t.box[4])))
 function scan(velocity){
  const t0=now()
  centre[0]=eye.x;centre[1]=eye.y;centre[2]=eye.z;centres=1
  const speed=velocity?Math.hypot(velocity.x,velocity.z):0
  if(speed>.8){
   const under=tileAt(2,Math.floor(eye.x/TILE),Math.floor(eye.z/TILE)),high=eye.y-(under?under.box[1]:0)>15
   const ahead=travelLead(speed,high,P.memory)
   const steps=Math.max(1,Math.min(4,Math.ceil(ahead/45)))
   for(let k=1;k<=steps;k++){centre[centres*3]=eye.x+velocity.x/speed*ahead*k/steps;centre[centres*3+1]=eye.y;centre[centres*3+2]=eye.z+velocity.z/speed*ahead*k/steps;centres++}
  }
  // A history shot can be far away. Keep only the return tiles in memory.
  focusLimit.fill(Infinity,0,centres)
  for(let k=0;k<focuses.length&&centres<20;k++){const f=focuses[k];focusLimit[centres]=f.hold?f.radius:Infinity;centre[centres*3]=f.x;centre[centres*3+1]=0;centre[centres*3+2]=f.z;centres++}
  queue.length=0
  const t=t0
  for(let k=0;k<far.length;k++){
   const f=far[k];f.here=f.d=away(f,eye.x,eye.y,eye.z)
   if(f.state===UNLOADED&&f.retryAt<=t){
    if(inner&&f.d>SPAWN_RADIUS)continue
    f.rank=f.d*.25-200;queue.push(f)
   }
   f.goal=1
  }
  // Everything already in hand first: it may have to leave.
  for(let k=active.length;k--;){
   const a=active[k];measureTile(a)
   if(a.d>reach[a.level]+P.leave[a.level]){
    if(a.state>=RESIDENT&&a.state<RETAINED&&a.goal){a.goal=0;startFade(a)}
    a.goal=0
    if(a.state>UNLOADED&&a.state<RESIDENT)cancel(a)
    if(a.state===UNLOADED||a.state===ABSENT){active[k]=active[active.length-1];active.pop();a.slot=-1}
   }else if(a.d<=reach[a.level]&&a.state!==ABSENT)want(a)
  }
  for(let level=1;level>=0;level--){
   if(reach[level]<=0)continue
   for(let c=0;c<centres;c++){
    const r=Math.min(reach[level],focusLimit[c])
    const x=centre[c*3],z=centre[c*3+2]
    const i0=Math.max(gi,Math.floor((x-r)/TILE)),i1=Math.min(gi+gw-1,Math.floor((x+r)/TILE)),j0=Math.max(gj,Math.floor((z-r)/TILE)),j1=Math.min(gj+gh-1,Math.floor((z+r)/TILE))
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
     const a=grid[level][(j-gj)*gw+i-gi]
     if(!a||a.state!==UNLOADED||a.stamp===frame)continue
     a.stamp=frame;measureTile(a)
     if(a.d>reach[level])continue
     want(a)
     if(a.slot<0){a.slot=1;active.push(a)}
     if(a.retryAt<=t)queue.push(a)
    }
   }
  }
  queue.sort(byRank)
  shown.sort(byDistance)
  scanned.copy(eye);scannedLook.copy(look);scanAt=t;dirty=false
  stats.ms.scan=now()-t0
 }
 const byRank=(a,b)=>b.rank-a.rank,byDistance=(a,b)=>a.level-b.level||a.here-b.here
 function measureTile(a){
  let d=Infinity
  for(let c=0;c<centres;c++){
   const v=c&&centre[c*3+1]===0?away(a,centre[c*3],-1e3,centre[c*3+2]):away(a,centre[c*3],centre[c*3+1],centre[c*3+2])
   if(!c)a.here=v
   if(v<d&&v<=focusLimit[c])d=v
  }
  a.d=d
  // Level 1 before level 0, tiles in view first.
  a.rank=(boot?firstTileRank(d,a.level):null)??roadPriority(d,a.here,a.level,seen(a.box),speed)
 }
 function want(a){
  if(a.goal)return
  a.goal=1
  if(a.state===RETAINED){a.state=RESIDENT;if(a.sets)placeRows(a,true)}
  if(a.state>=RESIDENT&&a.state<ABSENT)startFade(a)
 }
 // A jump: nothing on the way is worth loading any more.
 function jump(){hurry=2.5;dirty=true}

 // ---- upload ------------------------------------------------------------
 function pick(){
  let best=-1
  for(let k=0;k<finished.length;k++)if(best<0||finished[k].rank<finished[best].rank)best=k
  if(best<0)return null
  const t=finished[best],need=t.data.vertex.byteLength+t.data.index.byteLength
  // Without room the tile waits until evict() has made some.
  if(t.level<2&&stats.gpuBytes+need>P.memory*1.02){waitingFor=need;return null}
  waitingFor=0;finished[best]=finished[finished.length-1];finished.pop()
  return t
 }
 function upload(ms,bytes){
  const t0=now(),end=t0+ms;let left=bytes
  if(!current&&!finished.length){stats.ms.upload=0;return}
  // An index binding belongs to the bound vertex array, and three leaves the one
  // it drew last bound: without this the last object of the frame loses its index.
  const before=gl.getParameter(gl.VERTEX_ARRAY_BINDING);gl.bindVertexArray(null)
  while(left>0){
   if(!current){
    current=pick();if(!current)break
    const t=current,d=t.data
    t.state=UPLOADING;t.gpu=d.vertex.byteLength+d.index.byteLength;stats.gpuBytes+=t.gpu
    t.vb=gl.createBuffer();t.ib=gl.createBuffer()
    t.upload={vertex:new Uint8Array(d.vertex),index:new Uint8Array(d.index),v:0,i:0}
    gl.bindBuffer(gl.ARRAY_BUFFER,t.vb)
    if(t.upload.vertex.length>SLICE)gl.bufferData(gl.ARRAY_BUFFER,t.upload.vertex.length,gl.STATIC_DRAW)
   }
   const t=current,u=t.upload,V=u.vertex.length,I=u.index.length
   if(u.v<V){
    const n=V<=SLICE?V:Math.min(SLICE,V-u.v,left)
    gl.bindBuffer(gl.ARRAY_BUFFER,t.vb)
    if(V<=SLICE)gl.bufferData(gl.ARRAY_BUFFER,u.vertex,gl.STATIC_DRAW);else gl.bufferSubData(gl.ARRAY_BUFFER,u.v,u.vertex,u.v,n)
    u.v+=n;left-=n;stats.uploaded+=n
   }else{
    const n=I<=SLICE?I:Math.min(SLICE,I-u.i,left)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,t.ib)
    if(I<=SLICE)gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,u.index,gl.STATIC_DRAW)
    else{if(!u.i)gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,I,gl.STATIC_DRAW);gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER,u.i,u.index,u.i,n)}
    u.i+=n;left-=n;stats.uploaded+=n
    if(u.i>=I){settle(t);current=null}
   }
   if(now()>=end)break
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,null);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null);gl.bindVertexArray(before)
  stats.uploadedTotal+=stats.uploaded
  stats.ms.upload=now()-t0
 }
 // Fully on the graphics card: keep only what culling needs.
 function settle(t){
  const d=t.data
  t.perimeter=d.perimeter;t.part=d.part;t.flag=d.flag;t.list=d.list;t.cells=d.cells;t.all=d.mask;t.type=d.wide?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT;t.wide=d.wide?4:2
  if(d.mask)t.box.set(d.box)
  t.casts=d.list.some(c=>c[4]);t.tris=d.tris;t.known=false
  t.matrix=new T.Matrix4().set(d.step,0,0,d.base[0], 0,d.stepY,0,d.base[1], 0,0,d.step,d.base[2], 0,0,0,1)
  t.vaos=new Map();t.data=t.upload=null;t.state=RESIDENT;stats.settled+=t.gpu
  if(d.sets.length){t.sets=d.sets;for(const s of t.sets)s.tile=t;placeRows(t,true)}
  damage.arrived(t,d)
  if(t.goal)startFade(t)
 }
 function release(t){
  damage.left(t)
  if(t.vaos)for(const v of t.vaos.values())gl.deleteVertexArray(v)
  gl.deleteBuffer(t.vb);gl.deleteBuffer(t.ib)
  if(t.sets){placeRows(t,false);for(const s of t.sets){const p=protos[s.proto];if(p){const k=p.sources.indexOf(s);if(k>=0)p.sources.splice(k,1)}}}
  stats.gpuBytes-=t.gpu;stats.evictions++
  t.vb=t.ib=t.vaos=t.part=t.flag=t.list=t.cells=t.perimeter=t.sets=t.matrix=null;t.gpu=0;t.state=UNLOADED;t.share=0;t.goal=0;t.rowsAt=-1
 }
 // Retained tiles go when they are far, or sooner when memory is short. When even
 // the wanted tiles do not fit, the radius shrinks to the farthest one, and grows
 // back slowly once there is room again.
 function evict(){
  const memory=globalThis.performance?.memory
  const heapPressure=memory&&memory.usedJSHeapSize>memory.jsHeapSizeLimit*.8
  const cap=P.memory;let leaving=0
  for(let n=0;n<2;n++){
   let worst=null
   for(let k=0;k<active.length;k++){
    const a=active[k];if(!n&&!a.goal)leaving+=a.gpu
    if(a.state!==RETAINED)continue
    if((a.here>reach[a.level]+P.leave[a.level]+P.keep[a.level]||heapPressure||stats.gpuBytes>cap*.8)&&(!worst||a.here>worst.here))worst=a
   }
   if(!worst)break
   if(!worst.goal)leaving-=worst.gpu
   release(worst);const k=active.indexOf(worst);active[k]=active[active.length-1];active.pop();worst.slot=-1
  }
  if(stats.gpuBytes-leaving+waitingFor>cap){
   // Give way where the radius is still nearer to its full size.
   const level=reach[0]/P.enter[0]>=reach[1]/P.enter[1]?0:1;let edge=null
   for(let k=0;k<active.length;k++){const a=active[k];if(a.level===level&&a.goal&&(!edge||a.here>edge.here))edge=a}
   if(edge&&edge.here>0){reach[level]=Math.max(0,Math.min(reach[level],edge.here)-P.leave[level]-1);pressure=dirty=true}
  }else if(pressure&&stats.gpuBytes<cap*.88){
   pressure=false
   for(let l=0;l<2;l++)if(reach[l]<P.enter[l]){reach[l]=Math.min(P.enter[l],reach[l]+.25);pressure=true}
  }
 }

 // ---- fades -------------------------------------------------------------
 const fading=[],shown=[]
 function startFade(t){if(!t.fading){t.fading=true;fading.push(t)}}
 // Coverage may only rise when the pixels are really there: geometry uploaded,
 // programs linked, prototype rows in their buffers.
 const armed=t=>programs.ready&&(t.rowsAt<0||t.rowsAt<filled)&&(t.level===2||programs.warm)
 function fade(dt){
  const slow=dt/(hurry>0?.2:speed>11?Math.max(.25,P.fade*18/Math.max(18,speed)):P.fade)
  for(let k=fading.length;k--;){
   const t=fading[k]
   if(t.goal>t.share){
    if(!armed(t))continue
    if(!t.shown){t.shown=true;shown.push(t);stats.shown++}
    // Fade finer cells into a resident backing surface from the first view.
    // A cold cell with no parent must still cover the ground immediately.
    const backed=t.level!==2&&(tileAt(2,t.i,t.j)?.share===1||t.level===0&&tileAt(1,t.i,t.j)?.share===1)
    t.share=t.level===2||boot&&!backed?1:Math.min(1,t.share+slow)
   }else t.share=Math.max(0,t.share-slow)
   write(t)
   if(t.share!==t.goal)continue
   fading[k]=fading[fading.length-1];fading.pop();t.fading=false
   if(t.goal)t.state=VISIBLE
   else{
    t.state=RETAINED
    if(t.shown){t.shown=false;stats.shown--;shown.splice(shown.indexOf(t),1)}
    if(t.sets)placeRows(t,false)
   }
  }
  if(coverDirty){coverDirty=false;coverTexture.needsUpdate=true}
 }
 function write(t){
  if(t.level===2){
   // far country casts too: its shadow window is drawn again once it is there, or gone
   const on=t.share>0;if(!t.casts===!on)return
   t.casts=on;const boxes=scene.userData.shadowDirty??=[];if(boxes.length<400)boxes.push(new T.Box3(new T.Vector3(t.box[0],t.box[1],t.box[2]),new T.Vector3(t.box[3],t.box[4],t.box[5])))
   return
  }
  const k=at(t.i,t.j)*2+t.level,v=Math.round(t.share*255)
  if((cover[k]>127)!==(v>127)){
   api.casters++
   // cascade.js redraws only the shadow windows this box touches.
   const boxes=scene.userData.shadowDirty??=[];if(boxes.length<400)boxes.push(new T.Box3(new T.Vector3(t.box[0],t.box[1],t.box[2]),new T.Vector3(t.box[3],t.box[4],t.box[5])))
  }
  if(cover[k]===v)return
  // Houses hide something only while they are completely there.
  if(horizon&&(v===255||cover[k]===255))horizon.touch()
  cover[k]=v;coverDirty=true
  // The far cells below and next to this tile have to be judged again.
  for(let a=-4;a<=4;a+=4)for(let b=-4;b<=4;b+=4){const q=at(t.i+a,t.j+b),f=q<0?null:grid[2][q];if(f)f.known=false}
 }

 // ---- prototypes --------------------------------------------------------
 // One shared vertex buffer for all prototypes, one instance buffer per
 // prototype and level, refilled from the rows of the tiles around the camera.
 const protos=[],stale=[];let depot=null,filled=0,filledAt=new T.Vector3(1e9,0,1e9),slack=0
 // Both render and collision workers take their own transferable copy.
 // Share the packed source until the latter has received it.
 let prototypeSource=null
 async function loadProtos(file){
  const id=++lastJob,bytes=await load(file.file)
  if(!closed)prototypeSource=bytes
  const tile=await new Promise((resolve,reject)=>{
   const t={level:-1,file:file.file,done(v){clearTimeout(timer);resolve(v)},fail(e){clearTimeout(timer);reject(e)}}
   const timer=setTimeout(()=>{t.crew?.ids.delete(id);failed(id,t,0,Error('Prototype decoder timed out'))},30000)
   jobs.set(id,t)
   try{hand(id,t,ArrayBuffer.isView(bytes)?bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength):bytes)}
   catch(error){t.crew?.ids.delete(id);failed(id,t,0,error)}
  })
  if(!closed)buildProtos(tile)
 }
 function buildProtos(tile){
  const vb=gl.createBuffer(),ib=gl.createBuffer()
  const before=gl.getParameter(gl.VERTEX_ARRAY_BINDING);gl.bindVertexArray(null)
  gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,tile.vertex,gl.STATIC_DRAW)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,tile.index,gl.STATIC_DRAW)
  gl.bindBuffer(gl.ARRAY_BUFFER,null);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null);gl.bindVertexArray(before)
  depot={vb,ib,type:tile.wide?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT,wide:tile.wide?4:2}
  stats.gpuBytes+=depot.bytes=tile.vertex.byteLength+tile.index.byteLength
  tile.protos.forEach((h,n)=>{
   const b=h.box||[-2,-2,-2,2,2,2],radius=Math.hypot(Math.max(-b[0],b[3]),Math.max(-b[1],b[4]),Math.max(-b[2],b[5]))
   const p=protos[n]||{sources:[]}
   Object.assign(p,{index:n,name:h.name,radius,near:h.near||[],reach:h.far||520,shadowFar:h.shadowFar??170,coarse:!!p.coarse,stale:false,levels:h.levels.map(l=>({
    base:l.base,step:l.step,stepY:l.stepY||l.step,origin:new T.Vector3(-l.base[0]/l.step,-l.base[1]/(l.stepY||l.step),-l.base[2]/l.step),
    parts:l.parts.map(q=>({cls:q.cls||0,i0:q.i0,ni:q.ni,two:q.two?1:0})),has:l.parts.reduce((a,q)=>a|1<<(q.cls||0),0),tris:l.parts.reduce((a,q)=>a+q.ni/3,0),
    matrix:null,tint:null,order:[],room:0,n:0,groups:0,near:0,mid:0,first:new Uint32Array(33),bounds:new Float32Array(32*6),view:-1,runs:new Int32Array(8),run:0,
    box:new Float32Array(6),band:new T.Vector4(),vaos:new Map()}))})
   protos[n]=p;bands(p)
   for(const l of p.levels)for(const q of l.parts)used.add(q.cls)
  })
  for(const t of active)if(t.sets&&t.rows){t.rows=false;placeRows(t,true)}
  markAll()
 }
 const used=new Set()
 // Distances at which the levels change, with a short overlap for the dissolve.
 function bands(p){
  // Below 200 m the object ends before level 1 begins and may end sooner on a
  // small device. Larger ones are part of the triangles of level 1, so they stay
  // until their tile dissolves.
  const n=p.levels.length,far=p.reach<200?p.reach*P.props:1e4;let from=-1
  p.far=far
  p.levels.forEach((l,k)=>{
   const end=k===n-1?far:Math.min(far,(p.near[k]??(k?150:55))*P.props),w=clamp(end*.07,.75,8)
   if(from<0)l.band.set(-2,-1,end-w,end+w);else l.band.set(from-clamp(from*.07,.75,8),from+clamp(from*.07,.75,8),end-w,end+w)
   if(k===n-1)l.band.z=end-2*w,l.band.w=end
   from=end
  })
 }
 // Rows of a tile join or leave. Level 1 rows step back while level 0 of the same
 // place is there, because level 0 holds all of them.
 // A source is immutable after worker edits. Never reuse its row numbers,
 // even if the same tile is later fetched again. Zero marks a moving row.
 let nextRow=1
 function placeRows(t,on){
  if(t.rows===on)return
  t.rows=on
  if(on)t.rowsAt=filled
  for(const s of t.sets){
   const p=protos[s.proto]||(protos[s.proto]={sources:[],levels:[],coarse:false})
   if(on&&!s.placed){s.placed=true;s.rowBase=nextRow;nextRow+=s.matrix.length/12;p.sources.push(s)}
   if(t.level===1)p.coarse=true
   mark(p)
  }
  if(t.level===0){const c=tileAt(1,t.i,t.j);if(c?.sets)for(const s of c.sets)if(protos[s.proto])mark(protos[s.proto])}
 }
 // tip(x,z,turn) lays everything that stands on this point over, for a lamp that a car
 // knocks down. turn holds the nine numbers of a rotation, column by column, and three of a
 // shift when there are twelve, null puts it
 // back, tip() puts everything back. The rows of the tiles are never changed.
 const tipped=[],leaning=new Float32Array(12)
 function tip(x,z,turn=null){
  if(x===undefined)tipped.length=0
  else{
   const k=tipped.findIndex(q=>Math.abs(q.x-x)<.01&&Math.abs(q.z-z)<.01)
   if(!turn){if(k>=0)tipped.splice(k,1)}else if(k>=0)tipped[k].turn=turn;else tipped.push({x,z,turn})
  }
  for(const p of protos)if(p&&(x===undefined||p.sources.some(s=>holds(s,x,z))))mark(p)
 }
 const holds=(s,x,z)=>{const b=s.bound;for(let o=0;o<b.length;o+=7)if(x>b[o]-.1&&x<b[o+3]+.1&&z>b[o+2]-.1&&z<b[o+5]+.1)return true;return false}
 function lean(m,o){
  const q=tipped.find(q=>Math.abs(q.x-m[o+9])<.06&&Math.abs(q.z-m[o+11])<.06);if(!q)return false
  const R=q.turn
  for(let c=0;c<9;c+=3){const a=m[o+c],b=m[o+c+1],d=m[o+c+2];for(let k=0;k<3;k++)leaning[c+k]=R[k]*a+R[3+k]*b+R[6+k]*d}
  for(let k=9;k<12;k++)leaning[k]=m[o+k]+(R[k]||0)
  return true
 }
 const mark=p=>{if(!p.stale&&p.levels.length){p.stale=true;stale.push(p)}}
 function markAll(){for(const p of protos)if(p&&p.sources.length)mark(p)}
 let rowsM=new Float32Array(1024*16),rowsC=new Uint8Array(1024*4)
 const picked=[],pool=[],byKey=(a,b)=>a.key-b.key
 function fill(speed,frameBudget){
  const t0=now()
  // Refill when the eye has moved some metres. The lists reach that much
  // further than the shader shows, so nothing is missing in between.
  const step=Math.max(P.refill,Math.min(10,speed*.21))
  if(filledAt.distanceToSquared(eye)>step*step){filledAt.copy(eye);slack=step*1.6+2;markAll()}
  let n=0
  while(stale.length&&(n===0||now()-t0<frameBudget)){const p=stale.pop();p.stale=false;fillOne(p);n++}
  if(!stale.length)filled++
  stats.ms.fill=n?now()-t0:0
 }
 // The list of a prototype is a chain of 32 m groups: near shadow casters first,
 // then the farther ones, then what casts nothing, so a shadow map takes the
 // beginning of the list. Each part follows the compass, so that what a camera sees
 // is one or two runs of the chain and the rest costs nothing.
 function fillOne(p){
  const gate=gateBatch(scene,p.name)
  const L=p.levels,ex=eye.x,ey=eye.y,ez=eye.z,limit=p.far+slack
  let most=0;picked.length=0
  for(let q=0;q<p.sources.length;q++){
   const s=p.sources[q],t=s.tile,b=s.bound
   if(!t.rows||t.level===1&&tileAt(0,t.i,t.j)?.rows)continue
   for(let g=0,n=s.first.length-1;g<n;g++){
    const o=g*7,d2=distance2(gap(ex,b[o],b[o+3]),gap(ey,b[o+1],b[o+4]),gap(ez,b[o+2],b[o+5]))
    if(d2>limit*limit)continue
    const d=Math.sqrt(d2)
    const e=pool[picked.length]||(pool[picked.length]={s:null,g:0,d:0,h:0,key:0})
    // Reject whole groups below the lower LOD bound before walking rows.
    const dx=Math.max(Math.abs(b[o]-ex),Math.abs(b[o+3]-ex)),dy=Math.max(Math.abs(b[o+1]-ey),Math.abs(b[o+4]-ey)),dz=Math.max(Math.abs(b[o+2]-ez),Math.abs(b[o+5]-ez))
    e.max2=distance2(dx,dy,dz)
    e.s=s;e.g=g;e.d=d;e.h=!s.cast?2:d<P.castNear?0:d<p.shadowFar?1:2;e.key=e.h*7+Math.atan2((b[o]+b[o+3])/2-ex,(b[o+2]+b[o+5])/2-ez)
    picked.push(e);most+=s.first[g+1]-s.first[g]
   }
  }
  picked.sort(byKey)
  if(most*4>rowsC.length){rowsM=new Float32Array(most*24);rowsC=new Uint8Array(most*6)}
  for(let k=0;k<L.length;k++){
   const l=L[k],B=l.base,S=l.step,Y=l.stepY,from=l.band.x-slack,to=l.band.w+slack,w=l.box,f=rowsM,out=rowsC
   // Keep the matching prefix and suffix on the GPU. If this batch could outgrow
   // its buffers, also prepare the prefix for a possible reallocation.
   const order=l.order,mayGrow=most>l.room,min2=from>0?from*from:0,max2=to*to
   let first=Infinity,lastChange=0
   let n=0,groups=0;l.near=l.mid=0;w[0]=w[1]=w[2]=1e9;w[3]=w[4]=w[5]=-1e9
   if(l.bounds.length<picked.length*6){l.bounds=new Float32Array(picked.length*9);l.first=new Uint32Array(l.bounds.length/6+1)}
   for(let q=0;q<picked.length;q++){
    const e=picked[q],s=e.s,rows=s.matrix,c=s.tint,begin=n
    if(e.d>to||e.max2<min2)continue
    let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity
    for(let r=s.first[e.g],end=s.first[e.g+1];r<end;r++){
     let m=rows,o=r*12
     // Retired house parts retain a translation but have a zero basis.
     if(m[o]===0&&m[o+1]===0&&m[o+2]===0&&m[o+4]===0&&m[o+8]===0&&m[o+3]===0&&m[o+5]===0&&m[o+6]===0&&m[o+7]===0)continue
     const x=m[o+9],y=m[o+10],z=m[o+11],d2=distance2(x-ex,y-ey,z-ez)
     if(d2<min2||d2>max2||damage.missing&&damage.lost(x,y,z))continue
     if(gate&&d2<484&&gate(m,o))continue
     let id=s.rowBase+r
     if(tipped.length&&lean(m,o)){m=leaning;o=0;id=0}
     // Only the accepted rows belong to this level, including shifted props.
     const px=m[o+9],py=m[o+10],pz=m[o+11]
     if(px<x0)x0=px;if(px>x1)x1=px
     if(py<y0)y0=py;if(py>y1)y1=py
     if(pz<z0)z0=pz;if(pz>z1)z1=pz
     if(!id||order[n]!==id){
      if(first===Infinity)first=n
      lastChange=n+1
      order[n]=id
     }else if(first===Infinity&&!mayGrow){n++;continue}
     const a=n*16,h=n*4,g=r*4
     f[a]=m[o]*S;f[a+1]=m[o+1]*S;f[a+2]=m[o+2]*S;f[a+3]=0
     f[a+4]=m[o+3]*Y;f[a+5]=m[o+4]*Y;f[a+6]=m[o+5]*Y;f[a+7]=0
     f[a+8]=m[o+6]*S;f[a+9]=m[o+7]*S;f[a+10]=m[o+8]*S;f[a+11]=0
     f[a+12]=m[o]*B[0]+m[o+3]*B[1]+m[o+6]*B[2]+x;f[a+13]=m[o+1]*B[0]+m[o+4]*B[1]+m[o+7]*B[2]+y;f[a+14]=m[o+2]*B[0]+m[o+5]*B[1]+m[o+8]*B[2]+z;f[a+15]=1
     out[h]=c[g];out[h+1]=c[g+1];out[h+2]=c[g+2];out[h+3]=c[g+3];n++
    }
    if(n===begin)continue
    const b=s.bound,o=e.g*7,R=p.radius*b[o+6],G=l.bounds,i=groups*6
    G[i]=x0-R;G[i+1]=y0-R;G[i+2]=z0-R;G[i+3]=x1+R;G[i+4]=y1+R;G[i+5]=z1+R
    for(let c=0;c<3;c++){if(G[i+c]<w[c])w[c]=G[i+c];if(G[i+3+c]>w[3+c])w[3+c]=G[i+3+c]}
    l.first[groups++]=begin;l.first[groups]=n
    if(e.h<1)l.near=groups;if(e.h<2)l.mid=groups
   }
   stats.instances+=n-l.n;l.n=n;l.groups=groups;l.view=-1
   order.length=n
   if(first===Infinity)continue
   if(!l.matrix){l.matrix=gl.createBuffer();l.tint=gl.createBuffer()}
   if(n>l.room){
    first=0;lastChange=n
    stats.gpuBytes-=l.room*68;l.room=Math.ceil(n*1.5/16)*16;stats.gpuBytes+=l.room*68
    gl.bindBuffer(gl.ARRAY_BUFFER,l.tint);gl.bufferData(gl.ARRAY_BUFFER,l.room*4,gl.DYNAMIC_DRAW)
    gl.bindBuffer(gl.ARRAY_BUFFER,l.matrix);gl.bufferData(gl.ARRAY_BUFFER,l.room*64,gl.DYNAMIC_DRAW)
   }
   const changed=lastChange-first
   gl.bindBuffer(gl.ARRAY_BUFFER,l.matrix);gl.bufferSubData(gl.ARRAY_BUFFER,first*64,f,first*16,changed*16)
   gl.bindBuffer(gl.ARRAY_BUFFER,l.tint);gl.bufferSubData(gl.ARRAY_BUFFER,first*4,out,first*4,changed*4)
   stats.uploaded+=changed*68
  }
 }
 // Keep the biggest gaps, regardless of where the visible arc starts.
 // Never add a draw for a small batch. Still trim its hidden ends.
 function see(l,f,groups,runs,veil=null){
  if(!groups||!side(f,l.box,0))return 0
  const split=P.split,close=split?split*.5/l.tris:Infinity
  const cap=split&&l.first[groups]*l.tris>=split?4:1
  let n=0,end=0
  for(let g=0;g<groups;g++){
   if(!intersects(f,l.bounds,g*6)||veil?.(l.bounds,g*6))continue
   if(!split){runs[0]=0;runs[1]=l.first[groups];return 1}
   const a=l.first[g],b=l.first[g+1]
   if(n&&a-end>close&&cap>1){
    if(n===cap){
     let smallest=a-end,merge=-1
     for(let i=2;i<2*n;i+=2){
      const gap=runs[i]-runs[i-2]-runs[i-1]
      if(gap<smallest){smallest=gap;merge=i}
     }
     if(merge<0){runs[2*n-1]=b-runs[2*n-2];end=b;continue}
     runs[merge-1]=runs[merge]+runs[merge+1]-runs[merge-2]
     for(let i=merge;i<2*n-2;i++)runs[i]=runs[i+2]
     n--
    }
    runs[2*n++]=a
   }else if(!n){runs[0]=a;n=1}
   runs[2*n-1]=b-runs[2*n-2];end=b
  }
  return n
 }

 // ---- culling -----------------------------------------------------------
 const combined=new T.Matrix4(),frustum=new T.Frustum(),main=new Float64Array(24),light=new Float64Array(24)
 function planes(out,f){for(let k=0;k<6;k++){const p=f.planes[k];out[k*4]=p.normal.x;out[k*4+1]=p.normal.y;out[k*4+2]=p.normal.z;out[k*4+3]=p.constant}return out}
 function planesOf(out,camera){
  combined.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  return planes(out,frustum.setFromProjectionMatrix(combined,renderer.coordinateSystem??T.WebGLCoordinateSystem,camera.reversedDepth))
 }
 // 0 outside, 1 cut by a plane, 2 fully inside.
 function side(f,b,o){
  let inside=2
  for(let k=0;k<24;k+=4){
   const x=f[k],y=f[k+1],z=f[k+2],w=f[k+3]
   if((x>0?b[o+3]:b[o])*x+(y>0?b[o+4]:b[o+1])*y+(z>0?b[o+5]:b[o+2])*z+w<0)return 0
   if((x>0?b[o]:b[o+3])*x+(y>0?b[o+1]:b[o+4])*y+(z>0?b[o+2]:b[o+5])*z+w<0)inside=1
  }
  return inside
 }
 // A binary rejection only needs the support point of each plane.
 function intersects(f,b,o){
  for(let k=0;k<24;k+=4){
   const x=f[k],y=f[k+1],z=f[k+2]
   if((x>0?b[o+3]:b[o])*x+(y>0?b[o+4]:b[o+1])*y+(z>0?b[o+5]:b[o+2])*z+f[k+3]<0)return false
  }
  return true
 }
 const seen=b=>intersects(main,b,0)
 function cellsIn(t,f,open){
  const s=side(f,t.box,0)
  if(!s)return 0
  if(s===2||open===0)return open
  let mask=open
  for(let c=0,b=open;b;c++,b>>=1)if(b&1&&!intersects(f,t.cells,c*6))mask&=~(1<<c)
  return mask
 }
 // Which cells of a far tile are drawn, judged again only when a share near by has
 // changed. Coarse triangles reach over the border of their cell, up to 264 m in the
 // real town, and the nearer levels have another outline there. So a far cell stays
 // until everything below its box is covered: least is the smallest share there.
 // Where the cell's own tile is covered further than that, it only lines the seam
 // (line) and is pushed back in depth. Without the lining 25 000 m2 of ground were
 // missing in a ring around the visitor.
 //   open  something of it is drawn     half  it is fading right now
 function openCells(t){
  if(t.known)return
  t.known=true;let open=0,half=0,line=0,cast=0,covered=0
  const B=t.cells
  for(let c=0;c<CELLS;c++){
   if(!(t.all>>c&1))continue
   const share=(i,j)=>{const k=at(i,j)*2;return k<0?0:Math.max(cover[k],cover[k+1])}
   const own=share(t.i*4+(c&3),t.j*4+(c>>2)),o=c*6,i1=Math.ceil(B[o+3]/TILE-.01),j1=Math.ceil(B[o+5]/TILE-.01)
   let v=own
   for(let j=Math.floor(B[o+2]/TILE+.01);j<j1&&v;j++)for(let i=Math.floor(B[o]/TILE+.01);i<i1&&v;i++)v=Math.min(v,share(i,j))
   t.least[c]=v
   if(v<255)open|=1<<c
   if(v>0&&v<255)half|=1<<c
   if(own>v)line|=1<<c
   if(own===255)covered|=1<<c
   if(own<128)cast|=1<<c
  }
  t.open=open;t.half=half;t.line=line;t.covered=covered;t.castMask=cast
 }
 const solid=[],soft=[];let eyeOf=null,views=0,veil=null
 function cull(camera){
  const t0=now();planesOf(main,camera);eyeOf=camera;views++
  solid.length=soft.length=0;stats.cells=stats.hidden=0
  veil=null
  if(horizon&&P.hide&&camera.isPerspectiveCamera){
   horizon.look(camera);if(!horizon.open)veil=horizon.hidden
  }
  for(let k=0;k<shown.length;k++){
   const t=shown[k];let open=t.all
   t.mask=0
   if(t.level===2){
    openCells(t);t.low=t.cut=0;open=t.open
   }else{
    const c=at(t.i,t.j)*2,r=cover[c],g=cover[c+1]
    if(t.level===0){t.low=0;t.cut=255-r}
    else{t.low=r;t.cut=255-g;if(r>=g)continue}
    if(t.cut===255)continue
   }
   if(!open)continue
   let mask=cellsIn(t,main,open)
   if(!mask)continue
   if(veil){
    if(veil(t.box,0)){stats.hidden++;continue}
    for(let c=0,b=mask;b;c++,b>>=1)if(b&1&&veil(t.cells,c*6))mask&=~(1<<c)
    if(!mask){stats.hidden++;continue}
   }
   t.mask=mask;t.near=0
   if(t.level===0&&t.here<P.small+12)for(let c=0,b=mask;b;c++,b>>=1)if(b&1){
    const o=c*6,B=t.cells
    if(distance2(gap(eye.x,B[o],B[o+3]),gap(eye.y,B[o+1],B[o+4]),gap(eye.z,B[o+2],B[o+5]))<P.small*P.small)t.near|=1<<c
   }
   t.soft=t.level===2?mask&t.half:0
   if(t.low||t.cut||t.soft)soft.push(t);else solid.push(t)
  }
  const melting=soft.length>0
  for(const f of family)if(f)f.fade.visible=melting||!programs.warm
  stats.draws=stats.triangles=stats.propTriangles=0;stats.ms.draw=0
  stats.ms.cull=now()-t0
 }

 // ---- drawing -----------------------------------------------------------
 const starts=new Int32Array(256),counts=new Int32Array(256);let ranges=0,indices=0
 // cast: only what throws a shadow. Paving, lawns and asphalt lie a few centimetres above each
 // other and throw none, as in the classic town. With them every edge had a black strip below it.
 function collect(t,entry,mask,near,two,cast=shade){
  ranges=indices=0
  const {part,flag,wide}=t
  let end=-1
  for(let k=entry[1];k<entry[2];k++){
   const f=k*4,bit=1<<flag[f]
   if(!(mask&bit)||flag[f+2]!==two||flag[f+1]&&!(near&bit)||cast&&!flag[f+3])continue
   const a=part[k*2],n=!cast&&t.perimeter&&(t.covered&bit)?t.perimeter[k]:part[k*2+1]
   if(!n)continue
   if(a===end)counts[ranges-1]+=n
   else{if(ranges===256)break;starts[ranges]=a*wide;counts[ranges++]=n}
   end=a+n;indices+=n
  }
  return ranges
 }
 function issue(type){
  if(ranges===1)gl.drawElements(gl.TRIANGLES,counts[0],type,starts[0])
  else if(multi)multi.multiDrawElementsWEBGL(gl.TRIANGLES,counts,0,type,starts,0,ranges)
  else for(let k=0;k<ranges;k++)gl.drawElements(gl.TRIANGLES,counts[k],type,starts[k])
  renderer.info.update(indices,gl.TRIANGLES,1)
 }
 // One vertex array per tile and program, laid out as in the header.
 function pointers(program,buffer){
  const a=program.getAttributes();gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
  const set=(name,size,type,normal,offset)=>{const l=a[name]?.location;if(l>=0){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,size,type,normal,STRIDE,offset)}}
  set('position',4,gl.UNSIGNED_SHORT,false,0);set('mid',1,gl.UNSIGNED_SHORT,false,6);set('normal',2,gl.SHORT,true,8);set('uv',2,gl.FLOAT,false,12);set('color',4,gl.UNSIGNED_BYTE,true,20)
  return a
 }
 function bindTile(t,program){
  let v=t.vaos.get(program.id)
  if(v)return gl.bindVertexArray(v)
  v=gl.createVertexArray();t.vaos.set(program.id,v);gl.bindVertexArray(v)
  pointers(program,t.vb);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,t.ib)
 }
 function bindLevel(l,program){
  let v=l.vaos.get(program.id)
  if(v){gl.bindVertexArray(v.vao);return v}
  v={vao:gl.createVertexArray(),first:-1,m:-1,c:-1,q:-1};l.vaos.set(program.id,v);gl.bindVertexArray(v.vao)
  // The openness of a placement travels as the fourth byte of its tint.
  const a=pointers(program,(l.depot||depot).vb);v.m=a.instanceMatrix?.location??-1;v.c=a.instanceColor?.location??-1;v.q=a.instanceOpen?.location??-1
  for(let k=0;k<4;k++)if(v.m>=0){gl.enableVertexAttribArray(v.m+k);gl.vertexAttribDivisor(v.m+k,1)}
  for(const at of [v.c,v.q])if(at>=0){gl.enableVertexAttribArray(at);gl.vertexAttribDivisor(at,1)}
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,(l.depot||depot).ib)
  return v
 }
 // WebGL has no first instance: the pointers move to the beginning of a run.
 function aim(l,v,first){
  if(v.first===first)return
  v.first=first
  if(v.m>=0){gl.bindBuffer(gl.ARRAY_BUFFER,l.matrix);for(let k=0;k<4;k++)gl.vertexAttribPointer(v.m+k,4,gl.FLOAT,false,64,first*64+k*16)}
  if(v.c<0&&v.q<0)return
  gl.bindBuffer(gl.ARRAY_BUFFER,l.tint)
  if(v.c>=0)gl.vertexAttribPointer(v.c,4,gl.UNSIGNED_BYTE,true,4,first*4)
  if(v.q>=0)gl.vertexAttribPointer(v.q,1,gl.UNSIGNED_BYTE,true,4,first*4+3)
 }
 const anchor=new T.Vector3(),ground=new T.Matrix4(),view=new T.Matrix4(),normal=new T.Matrix3(),limits=new T.Vector4(),watch=new T.Vector4()
 function place(u,t,camera){
  if(u.zvTile){
   const e=t.matrix.elements
   u.zvTile.setValue(gl,limits.set(e[12]-anchor.x,e[13]-anchor.y,e[14]-anchor.z,e[0]));u.zvRise.setValue(gl,e[5]);return
  }
  view.multiplyMatrices(camera.matrixWorldInverse,t.matrix)
  u.modelViewMatrix?.setValue(gl,view)
  u.modelMatrix?.setValue(gl,t.matrix)
  if(u.normalMatrix)u.normalMatrix.setValue(gl,normal.getNormalMatrix(view))
 }
 const entryOf=(t,cls)=>{const l=t.list;for(let k=0;k<l.length;k++)if(l[k][0]===cls)return l[k];return null}
 function drawTile(t,entry,mask,near,type,twoSided){
  if(collect(t,entry,mask,near,0)){issue(type);count()}
  if(collect(t,entry,mask,near,1)){
   if(!twoSided)gl.disable(gl.CULL_FACE)
   issue(type);count()
   if(!twoSided)gl.enable(gl.CULL_FACE)
  }
 }
 // The lining lies below the nearer level, about 2 m deeper at 640 m.
 function drawFar(t,entry,mask,two,m){
  mask&=entry[3]
  if(mask&~t.line)drawTile(t,entry,mask&~t.line,0,t.type,two)
  if(!(mask&t.line))return
  renderer.state.setPolygonOffset(true,1,8)
  drawTile(t,entry,mask&t.line,0,t.type,two)
  renderer.state.setPolygonOffset(m.polygonOffset,m.polygonOffsetFactor,m.polygonOffsetUnits)
 }
 let shade=false
 const count=()=>{if(shade){stats.shadowDraws++;stats.shadowTriangles+=indices/3}else{stats.draws++;stats.triangles+=indices/3}}
 // The common origin of all tiles in this pass, see cover.js. The meshes themselves
 // never move: a shadow cache would take the town for a moving object.
 function lay(u,camera){
  if(!u.zvTile)return
  const e=camera.matrixWorld.elements;anchor.set(Math.round(e[12]/TILE)*TILE,0,Math.round(e[14]/TILE)*TILE)
  ground.makeTranslation(anchor);u.modelMatrix?.setValue(gl,ground);u.modelViewMatrix?.setValue(gl,view.multiplyMatrices(camera.matrixWorldInverse,ground))
 }
 // What a crash has left of the triangles it cut, and the rooms behind the hole.
 function drawScar(t,cls,program,u,camera,two,mask,melt){
  const p=t.patch,entry=entryOf(p,cls);if(!entry||!(entry[3]&mask)||shade&&!entry[4])return
  if(melt)u.zvFade?.setValue(gl,limits.set(t.low/255,t.cut/255,0,0))
  bindTile(p,program);place(u,t,camera);drawTile(p,entry,mask,0,p.type,two)
 }
 function drawTiles(list,cls,material,camera){
  if(!list.length)return
  const t0=now(),program=renderer.properties.get(material).currentProgram,u=program.getUniforms().map,two=material.side===T.DoubleSide
  const before=gl.getParameter(gl.VERTEX_ARRAY_BINDING),melt=list===soft
  shade=false;lay(u,camera)
  // Near tiles come first in the list. Transparent ones need the reverse.
  const n=list.length,back=material.transparent
  for(let k=0;k<n;k++){
   const t=list[back?n-1-k:k],entry=entryOf(t,cls)
   if(t.patch)drawScar(t,cls,program,u,camera,two,t.mask,melt)
   if(!entry||!(entry[3]&t.mask))continue
   bindTile(t,program);place(u,t,camera)
   if(!melt){if(t.level===2)drawFar(t,entry,t.mask,two,material);else drawTile(t,entry,t.mask,t.near,t.type,two);continue}
   const f=u.zvFade
   if(t.level<2){f?.setValue(gl,limits.set(t.low/255,t.cut/255,0,0));drawTile(t,entry,t.mask,t.near,t.type,two);continue}
   // Far town: the calm cells in one call, then every fading one by itself.
   f?.setValue(gl,limits.set(0,0,0,0))
   drawFar(t,entry,t.mask&~t.soft,two,material)
   for(let c=0,b=entry[3]&t.soft;b;c++,b>>=1)if(b&1){
    f?.setValue(gl,limits.set(t.least[c]/255,0,0,0));drawFar(t,entry,1<<c,two,material)
   }
  }
  gl.bindVertexArray(before);stats.ms.draw+=now()-t0
 }
 const spare=new Int32Array(8)
 function drawProps(cls,material,f,shadow){
  const things=damage.objects
  if(!things.length&&(!depot||!stats.instances))return
  const t0=now(),program=renderer.properties.get(material).currentProgram,u=program.getUniforms().map,two=material.side===T.DoubleSide
  const before=gl.getParameter(gl.VERTEX_ARRAY_BINDING);let open=false
  shade=shadow>0
  u.zvEye?.setValue(gl,watch.set(eye.x,eye.y,eye.z,0))
  for(let q=0,m=protos.length;q<m+things.length;q++){
   const p=q<m?protos[q]:things[q-m];if(!p)continue
   for(let k=0;k<p.levels.length;k++){
    const l=p.levels[k],own=l.depot||depot;if(!l.n||!(l.has>>cls&1))continue
    let runs=l.runs,n=0
    if(shadow){runs=spare;n=see(l,f,shadow<P.castNear?l.near:l.mid,runs)}
    else{if(l.view!==views){l.view=views;l.run=see(l,f,l.groups,runs,veil)}n=l.run}
    if(!n)continue
    const v=bindLevel(l,program)
    u.zvBand?.setValue(gl,l.band);u.zvOrigin?.setValue(gl,l.origin);u.zvFade?.setValue(gl,limits.set(0,0,p.coarse?0:1,0))
    for(let r=0;r<n;r++){
     aim(l,v,runs[r*2]);const many=runs[r*2+1]
     for(let j=0;j<l.parts.length;j++){
      const s=l.parts[j];if(s.cls!==cls)continue
      if(!!s.two!==open&&!two){open=!!s.two;open?gl.disable(gl.CULL_FACE):gl.enable(gl.CULL_FACE)}
      gl.drawElementsInstanced(gl.TRIANGLES,s.ni,own.type,s.i0*own.wide,many)
      renderer.info.update(s.ni,gl.TRIANGLES,many);indices=s.ni*many;count();if(!shade)stats.propTriangles+=indices/3
     }
    }
   }
  }
  if(open)gl.enable(gl.CULL_FACE)
  gl.bindVertexArray(before);if(!shadow)stats.ms.draw+=now()-t0
 }

 // ---- shadows -----------------------------------------------------------
 // The level that is at least half visible casts. A coarse map may take level 1
 // everywhere (profile.shadowCoarse, metres per texel, 0 is off).
 function castMask(t,coarse){
  if(!t.casts)return 0
  if(t.level===2){openCells(t);return t.castMask}
  const c=at(t.i,t.j)*2,r=cover[c]>127,g=cover[c+1]>127
  if(t.level===0)return r&&!(coarse&&g)?t.all:0
  return g&&(!r||coarse)?t.all:0
 }
 function drawCasters(renderer,material,camera,cls=0){
  const t0=now(),program=renderer.properties.get(material).currentProgram,u=program.getUniforms().map,two=material.side===T.DoubleSide
  const f=planesOf(light,camera),span=camera.isOrthographicCamera?(camera.right-camera.left)/camera.zoom:0,width=renderer.getRenderTarget()?.width||1
  const coarse=P.shadowCoarse>0&&span/width>P.shadowCoarse,before=gl.getParameter(gl.VERTEX_ARRAY_BINDING)
  shade=true;lay(u,camera)
  for(let k=0;k<shown.length;k++){
   const t=shown[k],open=castMask(t,coarse);if(!open)continue
   if(t.patch){const mask=cellsIn(t,f,open);if(mask)drawScar(t,cls,program,u,camera,two,mask,false)}
   const entry=entryOf(t,cls);if(!entry||!entry[4]||!(entry[3]&open))continue
   const mask=cellsIn(t,f,open)&entry[3];if(!mask)continue
   bindTile(t,program);place(u,t,camera);drawTile(t,entry,mask,0,t.type,two)
  }
  shade=false;gl.bindVertexArray(before);stats.ms.shadow+=now()-t0
 }
 // For a shadow renderer of its own: every casting range inside a frustum. The
 // returned list and its entries are reused by the next call.
 const casting=[]
 function castList(f){
  const q=planes(light,f);let n=0
  for(let k=0;k<shown.length;k++){
   const t=shown[k],open=castMask(t,false);if(!open)continue
   const mask=cellsIn(t,q,open);if(!mask)continue
   for(const entry of t.list){
    if(!entry[4]||!(entry[3]&mask))continue
    for(let two=0;two<2;two++){
     if(!collect(t,entry,mask,0,two,true))continue
     const c=casting.pool?.[n]||((casting.pool??=[])[n]={starts:new Int32Array(256),counts:new Int32Array(256)})
     c.cls=entry[0];c.two=two;c.vertex=t.vb;c.index=t.ib;c.type=t.type;c.matrix=t.matrix;c.box=t.box;c.n=ranges
     for(let r=0;r<c.n;r++){c.starts[r]=starts[r];c.counts[r]=counts[r]}
     casting[n++]=c
    }
   }
  }
  casting.length=n
  return casting
 }

 // ---- the few objects three sees ----------------------------------------
 // Same attributes as a tile, one empty triangle.
 function blank(){
  const g=new T.InstancedBufferGeometry(),vb=gl.createBuffer(),ib=gl.createBuffer()
  const before=gl.getParameter(gl.VERTEX_ARRAY_BINDING);gl.bindVertexArray(null)
  gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(3*STRIDE),gl.STATIC_DRAW)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array([0,1,2]),gl.STATIC_DRAW)
  gl.bindBuffer(gl.ARRAY_BUFFER,null);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null);gl.bindVertexArray(before)
  // three takes a GL buffer of ours inside an interleaved attribute, one entry
  // per component type.
  const part=(type,size)=>({isInterleavedBuffer:true,isGLBufferAttribute:true,buffer:vb,type,elementSize:size,stride:STRIDE/size,count:3,version:0})
  const u16=part(gl.UNSIGNED_SHORT,2),i16=part(gl.SHORT,2),f32=part(gl.FLOAT,4),u8=part(gl.UNSIGNED_BYTE,1),A=T.InterleavedBufferAttribute
  g.setAttribute('position',new A(u16,4,0,false));g.setAttribute('mid',new A(u16,1,3,false));g.setAttribute('normal',new A(i16,2,4,true));g.setAttribute('uv',new A(f32,2,3,false));g.setAttribute('color',new A(u8,4,20,true))
  g.index=new T.GLBufferAttribute(ib,gl.UNSIGNED_SHORT,1,2,3)
  g.instanceCount=0;g.boundingSphere=new T.Sphere(new T.Vector3(),1e5);g.boundingBox=new T.Box3(new T.Vector3(-1e5,-1e5,-1e5),new T.Vector3(1e5,1e5,1e5))
  g.userData.buffers=[vb,ib]
  return g
 }
 function copy(m){
  const u=m.uniforms;if(u)m.uniforms={}
  const c=m.clone();if(u)m.uniforms=c.uniforms=u
  // clone() leaves the shader hooks behind.
  for(const k of ['onBeforeCompile','customProgramCacheKey','onBeforeRender'])if(Object.hasOwn(m,k))c[k]=m[k]
  c.defines={...m.defines,ZV_DISSOLVE:''};c.name=m.name+' dissolve'
  return c
 }
 const family=[],made=[];let geometry=blank()
 const historyDepth=periodShadows(scene,renderer,surface.uniforms,made,copyPlain)
 // The hook in front: three calls update() of an LOD with the camera of every
 // render call, before it looks at the siblings that follow.
 const hook=new T.Object3D();Object.assign(hook,{isLOD:true,autoUpdate:true,levels:[],getCurrentLevel:()=>0,raycast(){},update:camera=>{eyeOf=camera;if(target===null&&!programs.asked)passTarget=renderer.getRenderTarget();if(cover&&bodies.visible)cull(camera)}})
 // Hidden until every program is linked, or three would link them on sight.
 const bodies=new T.Group();bodies.matrixAutoUpdate=false;bodies.visible=false
 root.add(hook,bodies);let passTarget=null
 CLASS.forEach((name,cls)=>{
  const material=surface[name]||(name==='legacy'?null:surface.opaque);if(!material)return
  // three draws two sided glass in two passes and swaps its program for that on
  // every frame. One pass is enough, a tile switches culling per range.
  if(material.transparent)material.forceSinglePass=true
  // Before copy(), so that both versions have it. It takes effect with cover.js only.
  if(material.defines?.ZV_TILE===undefined){material.defines={...material.defines,ZV_TILE:''};material.needsUpdate=true}
  const fadeMaterial=surface.dissolve?.[name]||copy(material),propMaterial=surface.instanced?.[name]||copy(material)
  made.push(fadeMaterial,propMaterial)
  const casts=name==='opaque'||name==='cutout'||name==='legacy'
  const mesh=(m,list)=>{
   const o=new T.Mesh(geometry,m)
   o.onAfterRender=(r,s,camera,g,used)=>drawTiles(list,cls,used,camera)
   return o
  }
  const f={solid:mesh(material,solid),fade:mesh(fadeMaterial,soft),props:new T.InstancedMesh(geometry,propMaterial,1)}
  f.props.instanceColor=new T.InstancedBufferAttribute(new Uint8Array(4),4,true);f.props.count=0;f.props.boundingSphere=geometry.boundingSphere
  f.props.onAfterRender=(r,s,camera,g,used)=>drawProps(cls,used,main,0)
  f.solid.name='Town '+name;f.fade.name='Town '+name+' fading';f.props.name='Town '+name+' props'
  for(const o of [f.solid,f.fade,f.props]){
   o.frustumCulled=false;o.receiveShadow=true;o.matrixAutoUpdate=false;o.raycast=()=>{};o.userData.town=true;bodies.add(o)
  }
  f.fade.visible=false
  if(casts){
   // Separate depth materials: sharing one between plain and instanced
   // meshes makes three look the program up again at every switch.
   const plain=surface.depth?.[name]||new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}),inst=surface.depthInstanced?.[name]||(surface.depth?.[name]?copyPlain(plain):new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}))
   f.solid.castShadow=f.props.castShadow=true;f.solid.customDepthMaterial=plain;f.props.customDepthMaterial=inst;made.push(plain,inst)
   historyDepth.track(f.solid);historyDepth.track(f.props)
   f.solid.onAfterShadow=(r,o,camera,lamp,g,depth)=>drawCasters(renderer,depth,lamp,cls)
   f.props.onAfterShadow=(r,o,camera,lamp,g,depth)=>{const half=lamp.isOrthographicCamera?(lamp.right-lamp.left)*.5/lamp.zoom:1e9,t0=now();drawProps(cls,depth,planesOf(light,lamp),half);stats.ms.shadow+=now()-t0}
  }
  family[cls]=f
 })
 function copyPlain(m){const c=copy(m);delete c.defines.ZV_DISSOLVE;c.needsUpdate=true;return c}
 scene.add(root)

 // ---- programs ----------------------------------------------------------
 // Linked before the first tile is shown. A program is then drawn once with an
 // empty triangle: Direct3D finishes a shader only when it knows the vertex
 // layout, and that must not happen in the middle of a walk.
 let waitingForLight=!!street,inner=true,pass=null,walkCam=null
 function lightStreet(fn){
  if(!waitingForLight)return
  for(const [k,f] of family.entries()){
   if(!f||CLASS[k]==='legacy')continue
   const m=f.solid.material
   fn(m,CLASS[k])
   for(const clone of [f.fade.material,f.props.material]){
    clone.onBeforeCompile=m.onBeforeCompile
    clone.customProgramCacheKey=m.customProgramCacheKey
   }
  }
  waitingForLight=false
 }
 // Reuse the resident tile buffers until the full sky, light and lens link.
 const inMemory=t=>t?.vaos&&t.list&&t.state>=RESIDENT
 const closest=(i,j)=>{const a=tileAt(0,i,j),b=tileAt(1,i,j);return inMemory(a)?a:inMemory(b)?b:null}
 const firstList=[]
 let streetVisible=false
 function streetDraw(material){
  const program=renderer.properties.get(material).currentProgram,u=program.getUniforms().map
  const before=gl.getParameter(gl.VERTEX_ARRAY_BINDING)
  shade=false
  try{
   for(const t of firstList){
    bindTile(t,program);place(u,t,walkCam)
    for(const entry of t.list)if(entry[3]&t.mask)drawTile(t,entry,t.mask,t.all,t.type,true)
   }
  }finally{gl.bindVertexArray(before)}
 }
 function coveredAt(x,z){
  for(let i=Math.floor((x-31)/TILE);i<=Math.floor((x+31)/TILE);i++)
   for(let j=Math.floor((z-31)/TILE);j<=Math.floor((z+31)/TILE);j++)
    if(!closest(i,j)&&(tileAt(0,i,j)||tileAt(1,i,j)))return false
  return true
 }
 function walkStreet(camera,before){
  if(!street||!cover||closed)return false
  const {x,z}=camera.position
  if(!coveredAt(x,z))return false
  const view=before?.()
  if(view&&(camera.position.x!==x||camera.position.z!==z)&&!coveredAt(camera.position.x,camera.position.z))return false
  walkCam=camera;planesOf(main,camera);firstList.length=0
  for(const t of active){
   if(!inMemory(t)||closest(t.i,t.j)!==t)continue
   t.mask=cellsIn(t,main,t.all)
   if(t.mask)firstList.push(t)
  }
  if(!firstList.length)return false
  for(const t of far){
   if(!inMemory(t)||t.d>SPAWN_RADIUS)continue
   let bits=cellsIn(t,main,t.all)
   for(let c=0,b=bits;b;b>>=1,c++)if((b&1)&&closest(t.i*4+(c&3),t.j*4+(c>>2)))bits&=~(1<<c)
   if(bits){t.mask=bits;firstList.push(t)}
  }
  pass??=streetPass(T,renderer,street,geometry,streetDraw,surface.uniforms)
  pass.render(camera,view?.objects,view?.minute)
  streetVisible=true
  return true
 }
 function finishStreet(){
  pass?.dispose();pass=null;walkCam=null;firstList.length=0;street=null;streetVisible=false
 }
 const programs={ready:false,warm:false,asked:false,ms:0}
 // The first picture may draw with a shorter shader, see quick.js. later: [object, its real material].
 const originals=new WeakMap()
 let later=[]
 function shorten(options){
  for(const f of family)if(f)for(const o of [f.solid,f.fade,f.props]){
   const full=o.material,c=copy(full),hook=full.onBeforeCompile,key=full.customProgramCacheKey
   c.defines={...full.defines};for(const k of DROPPED)delete c.defines[k]
   c.name=full.name+' quick'
   c.onBeforeCompile=function(s,r){hook.call(this,s,r);s.fragmentShader=quickText(s.fragmentShader,options)}
   c.customProgramCacheKey=function(){return key.call(this)+' quick'+(options.night?'n':'')+(options.snow?'s':'')}
   originals.set(c,full)
   later.push([o,full]);o.material=c;made.push(c)
  }
 }
 // Compile against this frame's actual lights. Never switch an object
 // to an unlinked program. At most two compilations run concurrently.
 let upgrading=0,nextUpgrade=0,revision=0
 function upgrade(camera){
  if(!later.length||upgrading>=2||now()<nextUpgrade)return
  const row=later[0],[o,m]=row,epoch=revision
  const pending=gate.start([Object.create(o,{material:{value:m,writable:true}})],camera,scene,{target})
  upgrading++;later.shift();nextUpgrade=now()+55
  gate.settle(pending).then(linked=>{
   if(closed||epoch!==revision)return
   upgrading--
   if(linked)o.material=m
   else{later.push(row);nextUpgrade=now()+500}
   if(!upgrading&&!later.length){programs.full=true;globalThis.performance?.mark?.('zv:tiles-full')}
  },error=>{
   if(closed||epoch!==revision)return
   upgrading--;later.push(row);nextUpgrade=now()+2000
   console.warn('[city] material',error)
  })
 }
 let warming=null
 async function prepare(camera,into=target){
  if(programs.asked)return programs.promise
  programs.asked=true;target=into
  if(quick&&!programs.full&&!later.length)shorten(quick)
  const t0=now(),objects=[],depths=[]
  for(const f of family)if(f){
   objects.push(f.solid,f.fade,f.props)
   if(f.solid.customDepthMaterial)for(const o of [f.solid,f.props]){
    // What three sets on a depth material before it draws, so the key matches.
    const d=o.customDepthMaterial,m=o.material
    // Cascades cast even the back of a single-sided sheet (cascade.bothSides).
    // A different side here links a second program on the first scrub.
    d.side=m.shadowSide??(scene.userData.shadowStats?T.DoubleSide:[T.BackSide,T.FrontSide,T.DoubleSide][m.side])
    d.alphaMap=m.alphaMap??null;d.alphaTest=m.alphaTest;d.map=m.map??null
   }
   if(f.solid.customDepthMaterial)depths.push(...[f.solid,f.props].map(o=>Object.create(o,{material:{value:o.customDepthMaterial}})))
  }
  if((!quick||quick.history)&&surface.uniforms?.zsPeriod)depths.push(...historyDepth.prepare())
  programs.promise=(async()=>{
   const first=gate.start(objects,camera,scene,{target})
   const rest=gate.start(depths,camera,scene,{bare:true})
   await gate.settle([...first,...rest])
   if(closed)return
   programs.ready=bodies.visible=true;programs.ms=now()-t0;warming=objects
  })()
  return programs.promise
 }
 // One frame with an empty triangle per program, inside the normal passes.
 function warm(camera){
  if(programs.warm){if(later.length)upgrade(camera);return}
  if(!warming)return
  if(!programs.heat){programs.heat=1;geometry.instanceCount=1;for(const f of family)if(f)f.props.count=1;return}
  if(programs.heat++<2)return
  // The props keep one instance of the empty triangle: cascade.js, like others, takes
  // an instanced mesh with count 0 for one that casts nothing.
  geometry.instanceCount=0
  programs.warm=true;warming=null;dirty=true
  if(!later.length&&!upgrading)programs.full=true
  if(later.length)globalThis.performance?.mark?.('zv:tiles-start')
 }

 // ---- frame -------------------------------------------------------------
 let speed=0,returnPoint=null
 function update(camera,velocity,dt=1/60){
  if(closed||!cover)return
  historyDepth.sync()
  const t0=now();stats.ms.receive=received;received=0;frame++;stats.frame=frame;stats.uploaded=stats.settled=0;stats.ms.shadow=0;stats.shadowDraws=stats.shadowTriangles=0;stats.ms.scan=0
  if(camera.parent)eye.setFromMatrixPosition(camera.matrixWorld);else eye.copy(camera.position)
  look.set(0,0,-1).applyQuaternion(camera.quaternion)
  const horizontalJump=(last.x-eye.x)**2+(last.z-eye.z)**2>60*60
  if(last.distanceToSquared(eye)>150*150){
   // A held street already has collision and visible ground. Keep the
   // normal upload budget on the first frame back from the aerial view.
   if((!horizontalJump||returnPoint&&Math.hypot(eye.x-returnPoint.x,eye.z-returnPoint.z)<=12)&&localCoverage(tileAt,eye.x,eye.z,12)){
    hurry=0;dirty=true
   }else jump()
  }
  returnPoint=null
  last.copy(eye);speed=velocity?Math.hypot(velocity.x,velocity.z):0
  if(frame===1){reach[0]=P.enter[0];reach[1]=P.enter[1]}
  // Without a given target the first render call of the scene shows it.
  if(!waitingForLight&&!programs.asked&&(target!==null||eyeOf))prepare(camera,target??passTarget).catch(e=>console.error('[city] programs',e))
  warm(camera)
  hurry=Math.max(0,hurry-dt)
  if(dirty||t0-scanAt>500||scanned.distanceToSquared(eye)>64||scannedLook.dot(look)<.93)scan(velocity)
  const online=globalThis.navigator?.onLine!==false
  // Keep a local landing from competing with the first steering frames.
  const interrupted=dt>1/40,catchingUp=hurry>0&&!interrupted
  const rush=boot?3:catchingUp?2:1
  while(online&&queue.length&&jobs.size<P.flight*rush&&finished.length<P.finished*rush){const t=queue.pop();if(t.state===UNLOADED&&t.goal)request(t)}
  // A download that has gone silent is asked for again.
  if(frame%60===0)dismiss()
  if(frame%60===0)for(const [id,t] of jobs)if(t.level>=0&&t0-t.asked>30e3){if(t.crew?.ids.delete(id))t.crew.w.postMessage({abort:id});t.stop?.abort();failed(id,t,0,'no answer for 30 s')}
  damage.step()
  if(boot)upload(streetVisible?2:12,streetVisible?Math.min(3e6,P.jumpBytes):P.bootBytes)
  else if(catchingUp)upload(1.65,Math.min(P.jumpBytes,2.5e6))
  else upload(interrupted?Math.min(.65,P.ms):P.ms,interrupted?Math.min(P.bytes,786432):P.bytes)
  fill(speed,boot?streetVisible?1.25:6:catchingUp?.85:P.fillMs);fade(dt);evict()
  if(focuses.length)check()
  // Populate the outer queue before reporting idle. A single unavailable
  // spawn tile may retry later without holding back the rest of the skyline.
  if(inner&&(frame%10===0||!queue.length&&!jobs.size&&!finished.length&&!current)&&
     far.every(t=>t.d>SPAWN_RADIUS||t.state>=RESIDENT||t.retryAt>t0)){
   inner=false
   scan(velocity)
  }
  if(boot&&frame%10===0&&complete({x:eye.x,y:eye.y,z:eye.z,radius:P.enter[0]}))boot=false
  stats.inflight=jobs.size;stats.queued=queue.length;stats.finished=finished.length+(current?1:0);stats.fading=fading.length
  stats.ms.update=now()-t0
  if(!boot&&hurry<=0&&stats.ms.update>stats.longest)stats.longest=stats.ms.update
 }

 // ---- ready -------------------------------------------------------------
 // Settled: every level that belongs to this place is fully shown, or known to
 // be missing. Far town always counts.
 function complete(f){
  if(f.local)return localCoverage(tileAt,f.x,f.z,f.radius,f.detail)
  for(const t of far)if(t.share<1&&t.state!==ABSENT&&!t.parked)return false
  for(let level=0;level<2;level++){
   const r=Math.min(f.radius,P.enter[level],reach[level])
   for(let j=Math.floor((f.z-r)/TILE);j<=Math.floor((f.z+r)/TILE);j++)for(let i=Math.floor((f.x-r)/TILE);i<=Math.floor((f.x+r)/TILE);i++){
    const t=tileAt(level,i,j)
    if(t&&t.state!==ABSENT&&!t.parked&&t.share<1&&away(t,f.x,f.y??-1e3,f.z)<=r)return false
   }
  }
  return true
 }
 function check(){
  for(let k=focuses.length;k--;){
   const f=focuses[k]
   // The place stays wanted for a moment, until the camera has arrived.
   if(f.until){if(now()>f.until){focuses.splice(k,1);dirty=true}continue}
   if(!complete(f))continue
   f.until=f.hold?Infinity:now()+3000;boot=false;dirty=true;f.resolve(true)
  }
 }
 // Also loads the place when the camera is still somewhere else, so a journey can
 // wait for it before it jumps. An aborted signal gives the place up: its
 // downloads stop and the promise answers false.
 function ready(x=eye.x,z=eye.z,radius=200,{signal,local=false,hold=false,detail=12}={}){
  return booted.then(()=>new Promise(resolve=>{
   if(closed||signal?.aborted)return resolve(false)
   const f={x,z,radius,local,detail:Math.min(detail,P.enter[0]),hold:hold&&!!signal,resolve,until:0};focuses.push(f);dirty=true;hurry=Math.max(hurry,2.5)
   signal?.addEventListener('abort',()=>{
    const k=focuses.indexOf(f)
    if(k<0)return
    if(f.hold&&f.local&&f.until)returnPoint=f
    focuses.splice(k,1);dirty=true;resolve(false)
   },{once:true})
  }))
 }

 // ---- housekeeping ------------------------------------------------------
 function setProfile(p){
  Object.assign(P,profiles.high,typeof p==='string'?profiles[p]:p)
  reach[0]=P.enter[0];reach[1]=P.enter[1];pressure=false;dirty=true
  for(const p of protos)if(p?.levels.length)bands(p)
  markAll()
 }
 setProfile(profile)
 function forget(){
  damage.forget()
  // The context is gone and its objects with it: start again from the files.
  for(const t of all){if(t.state!==ABSENT){t.vaos=null;if(t.state>UNLOADED)cancel(t);t.state=UNLOADED}t.vb=t.ib=t.list=t.cells=t.perimeter=t.sets=null;t.share=t.goal=t.gpu=0;t.shown=t.fading=t.rows=false;t.slot=-1}
  active.length=shown.length=fading.length=finished.length=solid.length=soft.length=0;stats.gpuBytes=stats.shown=0;cover?.fill(0);coverDirty=dirty=true
 }
 const restored=()=>{
  revision++;upgrading=0;nextUpgrade=0
  for(const f of family)if(f)for(const o of [f.solid,f.fade,f.props])if(originals.has(o.material))o.material=originals.get(o.material)
  later=[]
  lastError='context restored';forget();console.warn('[city] graphics context was lost, loading the town again')
  multi=ranged();stale.length=0;boot=true
  const old=geometry;geometry=blank();old.dispose()
  for(const f of family)if(f){f.solid.geometry=f.fade.geometry=f.props.geometry=geometry;f.props.boundingSphere=geometry.boundingSphere;f.props.count=0}
  for(const p of protos)if(p){p.sources.length=0;p.stale=false;p.levels=[]}
  bodies.visible=programs.asked=programs.ready=programs.warm=false;programs.heat=0;depot=null;stats.instances=0
  if(map?.protos?.file)loadProtos(map.protos).catch(e=>{lastError=String(e)})
 }
 renderer.domElement.addEventListener('webglcontextrestored',restored)
 function census(){const s={};for(const t of all){const k=STATES[t.state];s[k]=(s[k]||0)+1}stats.states=s;stats.error=lastError;return stats}
 function dispose(){
  if(closed)return
  closed=true;prototypeSource=null;firm?.terminate();damage.dispose();life.abort();for(const [id,t] of jobs)t.stop?.abort();jobs.clear();for(const c of crew)c.w.terminate();crew.length=0
  for(const t of all)if(t.vb){if(t.state===UPLOADING){gl.deleteBuffer(t.vb);gl.deleteBuffer(t.ib)}else release(t)}
  for(const p of protos)if(p)for(const l of p.levels){for(const v of l.vaos.values())gl.deleteVertexArray(v.vao);gl.deleteBuffer(l.matrix);gl.deleteBuffer(l.tint)}
  if(depot){gl.deleteBuffer(depot.vb);gl.deleteBuffer(depot.ib)}
  for(const f of family)if(f)f.props.dispose()
  for(const m of made)m.dispose()
  geometry.dispose();for(const b of geometry.userData.buffers)gl.deleteBuffer(b)
  coverTexture?.dispose();gate.dispose();scene.remove(root);if(scene.userData.town===api)delete scene.userData.town;renderer.domElement.removeEventListener('webglcontextrestored',restored)
  for(const f of focuses.splice(0))f.resolve(false)
 }
 // ---- the town for hands and feet (parkour-ground.js) ----
 // A worker of its own reads the fine tile once more, so that streaming never waits for it.
 let firm=null,shapes=null;const wanted=new Map(),plain=b=>ArrayBuffer.isView(b)?b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength):b
 async function toHold(i,j,fences=false){
  const t=map&&tileAt(0,i,j);if(!t||closed)return null
  if(!firm){
   firm=hire()?.w;if(!firm)return null
   firm.onmessage=e=>{const q=wanted.get(e.data.solid);wanted.delete(e.data.solid);if(e.data.error)console.warn('[city] no solid shape of this tile: '+e.data.error);q?.(e.data.shape||null)}
   firm.onerror=e=>{e.preventDefault?.();for(const q of wanted.values())q(null);wanted.clear();firm?.terminate();firm=shapes=null}
   shapes=map.protos?.file?Promise.resolve(prototypeSource||load(map.protos.file,'low')).then(source=>{
    const b=plain(source).slice(0)
    firm.postMessage({protos:b},[b])
    if(source===prototypeSource)prototypeSource=null
   }).catch(()=>{}):null
  }
  await shapes
  const b=await load(t.file,'low')
  if(!firm||closed)return null
  const start=(b.byteOffset||0)+Math.max(0,t.from)
  const bytes=(b.buffer||b).slice(start,start+(t.from<0?b.byteLength:t.bytes)),id=++lastJob
  return new Promise(done=>{
   const timeout=setTimeout(()=>{wanted.delete(id);done(null)},8000)
   wanted.set(id,data=>{clearTimeout(timeout);done(data)})
   try{firm.postMessage({solid:id,bytes,edits:changes(t),fences},[bytes])}
   catch{wanted.delete(id);clearTimeout(timeout);done(null)}
  })
 }
 // Doorways and rooms, see scars.js.
 const damage=scars({gl,T,scene,tiles:all,tileAt,stats,rowOf:name=>api.row?.(name),
  touched(box){api.casters++;(scene.userData.shadowDirty??=[]).push(box)},
  refill(b){for(const p of protos)if(p&&p.sources.some(s=>{const g=s.bound;for(let o=0;o<g.length;o+=7)if(g[o]<=b[3]&&g[o+3]>=b[0]&&g[o+2]<=b[5]&&g[o+5]>=b[2])return true;return false}))mark(p)}})
 const api={lightStreet,walkStreet,finishStreet,solid:toHold,carve:damage.carve,mend:damage.mend,loose:damage.loose,shade:damage.shadow,get damage(){return damage.count},row:null,update,ready,tip,prepare,setProfile,dispose,castList,drawCasters,census,stats,booted,root,materials:made,programs,casters:0,
  // The map of what houses hide, null without solid.gz. profile.hide 0 turns it off.
  get horizon(){return horizon},
  get decoding(){let n=0;for(const t of jobs.values())if(t.state===DECODING)n++;return n},
  get profile(){return P},get map(){return map},get reach(){return reach},get cover(){return cover},tileAt,tiles:all,uniforms:coverUniforms}
 scene.userData.town=api
 return api
}
