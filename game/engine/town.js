// Connects the streamed town with the game. app.js talks to this file only.
//
//   const town=await openTown({T,renderer,scene,source:bundle.city,reduced,night,wet,lamp})
//   town.start({light,target})     creates the tiles once the shared light exists
//   town.quiet({fields,dress,woodland})  rests the managers whose objects are in the tiles
//   town.replace(scene)            takes the cooked objects out of the classic scene
//   town.update(cam,dt)            every frame before rendering
//   await town.ready(x,z)          the surroundings are on screen
//
// source {base,v,files} comes from pack.cjs, null when nothing was cooked. files: names after
// the content for what the bakes share (public-files.cjs). The game then
// runs as before. The same happens in the classic mode and after any failure while
// loading: the classic town is complete and is only hidden by replace().
import {reliefRows} from './relief.js'
import {lieRows} from './surface-weather.js'
import {startRadius,SPAWN_RADIUS} from './street-pass.js'
import {createCity,firstTileRank,tileIndex} from './city.js'
import {createSurface} from './surface.js'
import {zoneSource} from './atlas-zones.js'
import {openMaterials} from './material-files.js'
import {roomSet} from './surface-arrays.js'
import {createReplacer} from './identity.js'
import {churchUpdates} from './church-cut.js'
import {corrections as edits} from './old-cook.js'
import {stays,marked} from './live-rules.js'
import {prepareLibrary,bindHouseRows,residentialScenes} from './house-parts.js'
import {houseFile} from '../house-file.js'
import {inflate} from './gzip.js'
async function homeLibrary(desk){
 if(typeof window==='undefined')return null
 try{
  const url=globalThis.ZV_EXTRA?.[houseFile]||'/'+houseFile
  // Time for the size of the file (file-desk.js), a slow line had plain houses for good before.
  const bytes=desk?await desk.bring(url):await fetch(url,{signal:AbortSignal.timeout(15000)}).then(r=>{
   if(!r.ok)throw Error('House catalogue '+r.status)
   return r.arrayBuffer()
  })
  const data=JSON.parse(new TextDecoder().decode(await inflate(bytes)))
  return prepareLibrary(data)
 }catch(err){console.warn('[houses] retaining original buildings',err.message);return null}
}
import {FLAG,sways} from './surface-glsl.js'
import {treeBlow} from '../tree-cards.js'

// The streamed town is what everybody sees since 25 December 2026. A town module that is
// changed afterwards needs a new cook (engine/cook/cook.mjs), engine/test-replace.mjs tells.
// While somebody builds, ?engine=classic shows the modules as they are now.
const standard='tiles'
// The reduced picture of phones builds many modules in a lighter form that the cook does not
// know (878 of them were drawn twice on 25 December), so it keeps the classic town.
export const wanted=(source,query,reduced=false)=>!!source&&(query.get('engine')||(reduced?'classic':standard))==='tiles'

// Everything the first picture of the town needs, asked for while the classic town is being
// built: first the small levels, then the large ones. desk: engine/file-desk.js
const openingPoint=new WeakMap()
export async function fetchAhead(desk,source,start=[134,-288],lanes=4){
 openingPoint.set(source,start)
 const url=f=>townFile(source,f),mat=f=>url('mat/'+f),library=mat('materials.json')
 const index=url('city.json')
 const first=desk.ahead([library,index,globalThis.ZV_EXTRA?.[houseFile]||'/'+houseFile],{priority:'high',lanes:3})
 const libraryReady=desk.peek(library),indexReady=desk.peek(index)
 // The compressed house catalogue, index and materials have different
 // latencies. Neither of the two critical request chains waits for the other.
 const terrain=indexReady.then(data=>{
  if(!data)return
  const map=tileIndex(data),[x,z]=start
  const distance=t=>startRadius(t,x,z)
  const near=[]
  for(const t of map.tiles){
   if(t.from!=null&&t.from>=0)continue
   const d=distance(t)
   if(d<=(t.level===2?SPAWN_RADIUS:t.level===0?118:180))near.push({critical:t.level===1&&d<=44,file:t.file||t.level+'/'+t.i+'_'+t.j+'.zt',d:t.level===2?100+d:firstTileRank(d,t.level)??d})
  }
  near.sort((a,b)=>a.d-b.d)
  const critical=near.filter(t=>t.critical).map(t=>t.file)
  // Boot waits for prototypes. Let nearby tiles advance as each lane frees
  // up, even when one large centre tile is slow. The desk caps both queues.
  return Promise.all([
   desk.ahead([map.protos?.file,...critical].filter(Boolean).map(url),{lanes:4,priority:'high'}),
   desk.ahead(near.filter(t=>!t.critical).map(t=>url(t.file)),{lanes:3,priority:'low'})
  ])
 })
 const textures=libraryReady.then(text=>{
 if(!text)return
 const doc=JSON.parse(new TextDecoder().decode(text)),A=doc.atlas?.pages?doc.atlas:null,list=[]
 if(source.start)list.push(url('start.json'))
 list.push(url('replaced.json'),url('trees.json'),mat(doc.table.file),mat(doc.tail),mat(doc.mid))
 if(A)list.push(mat(A.tail));if(doc.noise&&globalThis.zvWeatherBytes?.url!==mat(doc.noise.file))list.push(mat(doc.noise.file))
 // Only openMaterials schedules larger mips. Its queue is bounded by GPU consumption.
 list.push(url('rooms/rooms.json'))
 // Reserve a spare lane for the room pictures while the scene is being
 // assembled. Older builds without a room pack only probe the descriptor.
 if(source.files?.['rooms/rooms.bin'])list.push(url('rooms/rooms.bin'))
 return desk.ahead(list,{lanes})
 })
 await Promise.all([first,terrain,textures])
}

import {startIndex} from './start-index.js'
function townFile(source,f){
 if(f==='mat/atlas.tail.bin'&&typeof __PAINT__!=='undefined'&&__PAINT__)return __PAINT__.tailURL
 return source.files?.[f]||source.base+f+'?v='+source.v
}
export async function openTown({T,renderer,scene,source,desk=null,reduced=false,profile=reduced?'phone':'high',night,wet,lamp,ground=null,onProgress=null}){
 const lean=reduced||profile==='phone'
 const url=f=>townFile(source,f)
 let total=0
 // Three attempts, then the caller falls back to the classic town.
 const load=async(f,kind='arrayBuffer')=>{
  // The desk gives large files the time that their size needs. 22 atlas pages of 4 MB at once
  // never fitted into 30 s on a line below 25 Mbit/s and came three times for nothing.
  if(desk?.bring){
   const body=await desk.bring(url(f));total+=body.byteLength;onProgress?.(total)
   return kind==='json'?JSON.parse(new TextDecoder().decode(body)):new Uint8Array(body)
  }
  for(let k=0;;k++)try{
   const res=await fetch(url(f),{signal:AbortSignal.timeout?.(30000)});if(!res.ok)throw Error(f+' HTTP '+res.status)
   const data=await res[kind]();total+=data.byteLength||0;onProgress?.(total)
   return kind==='arrayBuffer'?new Uint8Array(data):data
  }catch(error){if(k===2)throw error;await new Promise(r=>setTimeout(r,250*3**k))}
 }
 const optional=(f,kind)=>load(f,kind).catch(error=>{console.warn('[town]',error.message);return null})
 const material=async f=>{
  const key='mat/'+f,local=globalThis.zvWeatherBytes
  if(local&&local.url===url(key)){
   const data=await local.data
   if(data)return data
  }
  return load(key)
 }
 const zone=zoneSource(source,desk,openingPoint.get(source)||[134,-288],bytes=>{total+=bytes;onProgress?.(total)})
 const library=()=>openMaterials({T,renderer,load:material,size:lean?512:1024,zone}).then(m=>{
  const cells=m.table.image.data;for(const r of m.doc.rows)if(sways(r.name))cells[r.id*16+8]=(cells[r.id*16+8]|0)|FLAG.SWAY
  // What a place is used for steers snow and wet on every device (reliefRows writes it as well).
  if(!lean&&profile!=='low')m.stats.relief=reliefRows(m.doc,cells);else lieRows(m.doc,cells)
  m.table.needsUpdate=true;return m
 })
 // Start alongside the prototype worker. Only build textures once the
 // scene is available. A failed optional download keeps the plain windows.
 let loadRooms
 const roomsReady=new Promise(r=>loadRooms=r).then(async()=>{
  const file='rooms/rooms.bin'
  const data=source.files?.[file]?optional(file):null
  const meta=await optional('rooms/rooms.json','json')
  if(!meta)return null
  const bytes=await (data||optional(file))
  return bytes?roomSet(T,bytes,meta,materialsPacked(renderer)):null
 }).catch(error=>{console.warn('[town] rooms',error);return null})
 const stamp=(k,job)=>job.then(v=>{performance.mark('zv:town-'+k);return v})
 let [materials,replaced,orchard,houses,first]=await Promise.all([
  stamp('materials',library()),
  stamp('replaced',load('replaced.json','json')),
  stamp('trees',load('trees.json','json')),
  stamp('houses',homeLibrary(desk)),source.start?stamp('start',optional('start.json','json')):null
 ])
 houses=bindHouseRows(houses,materials.doc.rows)
 const surface=createSurface({T,arrays:materials.arrays,table:materials.table,layerLine:materials.layerLine,atlas:materials.atlas,
  light:{night,wet,lamp,ground,time:scene.userData.surfaceTime,wind:treeBlow},profile})
 roomsReady.then(rooms=>{if(rooms)surface.setRooms(rooms);else if(houses)for(const group of Object.values(houses.addresses))group.noRooms=true})
 // The scans are written straight to the card, three knows nothing of them. After a lost
 // context the whole town was black: the library is opened again and takes their places.
 let turn=0
 const again=async()=>{
  const mine=++turn
  try{
   const fresh=await library();if(mine!==turn){fresh.dispose();return}
   const old=materials,u=surface.uniforms,{albedo,normal,surface:rough,noise}=fresh.arrays;materials=fresh
   u.zsTable.value=fresh.table;u.zsAlbedo.value=albedo;u.zsNormal.value=normal;u.zsSurface.value=rough;u.zsAtlas.value=fresh.atlas
   if(noise)u.zsNoise.value=noise
   old.dispose()
  }catch(error){console.error('[town] materials did not come back',error)}
 }
 renderer.domElement.addEventListener('webglcontextrestored',again)
 let gone=null,index=null
 const velocity=new T.Vector3(),before=new T.Vector3(1e9,0,0)
 let city=null,swept=0,planted=false,quietSince=0,told=false
 // Every object of the cook and what became of it. open: no partner in the scene although nobody said
 // so. Then it either comes when somebody goes there, or the module changed after the cook and its new
 // object stands inside the old one: node geometry-check-live.mjs tells which, by name and place.
 function balance(){
  const {listed,taken,extra,missing,indexed=0,skipped=0}=gone.stats,open=gone.open?.()||null,apart={}
  let left=0;if(open)for(const [k,why] of gone.apart)if(open[k]){apart[k]=[open[k],why];left+=open[k];delete open[k]}
  return {cooked:listed+indexed+skipped,hidden:taken-extra+indexed,updated:gone.stats.updated||0,skipped,left,open:missing-left,apart,modules:open}
 }
 const rested=new Set()
 const town={
  // True for the tiles of the first cook, which lack what the modules built later (old-cook.js).
  old:!(replaced.version>=2),
  prepare(D,meshes,early=false){
   if(gone||!first)return null
   index=startIndex(first,replaced,D,meshes,early)
   return index?{facts:first,drawn:index.drawn,drawnRows:index.drawnRows,leaves:index.leaves,omitBaseTerrain:index.terrain}:null
  },
  surface,roomsReady,get materials(){return materials},get replacer(){return gone??=createReplacer(replaced.list)},get city(){return city},get stats(){return city?.stats},
  // light(material,class) adds the baked daylight. It has to run before the tiles
  // make their copies of the materials.
  start({light=null,target=null,quick=null,walk=false}={}){
   for(const k of ['opaque','cutout','glass','decal'])light?.(surface[k],k)
   city=createCity({T,renderer,scene,base:source,surface,profile,target,edits,desk,houses,quick,street:walk?materials:null})
   city.row=name=>materials.row(name)
   city.rows=()=>materials.doc.rows
   loadRooms()
   return city.booted
  },
  // Called after construction and again for a while, because some modules add
  // objects late. Kit fields and house parts are in the tiles as a whole.
  replace(root,{keep=null}={}){
   const own=o=>{for(let p=o;p;p=p.parent)if(p===city?.root)return true;return false}
   if(!swept&&index){gone=index.take(createReplacer);index=null}
   gone??=createReplacer(replaced.list)
   swept++;quietSince=performance.now()
   // userData.live: the module draws it itself (live-rules.js says when the cook took it all the same).
   // userData.tiled: the tiles of the first cook show it under another name.
   const old=town.old,live=old?marked:stays
   const stats=gone.take(root,{updates:churchUpdates(replaced.source),keep:o=>own(o)||!!live(o)||!!keep?.(o),also:old?o=>!!o.userData.tiled:null})
   return stats
  },
  // Kit fields, house parts and gardens refill their meshes around the visitor. The
  // tiles hold all of them, so their managers rest and what they built goes. Tree
  // fields stay: trees are drawn by the forest in both modes.
  quiet({fields=[],dress=null,woodland=null}={}){
   for(const f of fields)if(!rested.has(f)&&!/^tree_/.test(f.name)&&!f.group.userData.live){rested.add(f);f.update=()=>{};f.group.visible=false}
   if(dress&&!rested.has(dress)){rested.add(dress);dress.tick=()=>{};dress.gardens=()=>{};if(dress.root)dress.root.visible=false}
   if(woodland?.plant&&!planted){planted=true;
    // Gardens that were furnished before the managers came to rest have their trees already.
    const there=new Set((woodland.gardens?.()||[]).flatMap(g=>g.rows.filter((_,i)=>i%9===0).map((x,i)=>Math.round(x*5)+','+Math.round(g.rows[i*9+2]*5))))
    for(const t of orchard.list)woodland.plant(t.model,t.rows.filter((_,i)=>!there.has(Math.round(t.rows[i-i%9]*5)+','+Math.round(t.rows[i-i%9+2]*5))))
   }
  },
  restore(){gone?.restore();if(city)city.root.visible=false},
  update(cam,dt,vehicle=null,loading=false){
   if(!city)return
   if(!told&&quietSince&&performance.now()-quietSince>5e3){
    told=true
    const b=balance(),list=o=>Object.entries(o).map(([k,n])=>k+' '+(n[1]?n[0]+' ('+n[1]+')':n)).join(', ')
    console[b.open?'warn':'info'](`[town] ${b.cooked} cooked objects: ${b.hidden} replaced in the scene, ${b.updated} replaced by new live models, ${b.skipped} never built because the tiles show them, ${b.left} left to the tiles${b.left?': '+list(b.apart):''}. `+
     (b.open?`${b.open} without a partner, they come near by or changed after the cook: ${b.modules?list(b.modules):gone.unmatched().slice(0,3).map(([id])=>id).join(' ; ')}`:'None is open.'))
   }
   // A jump is no movement: nothing should be fetched along its way.
   velocity.copy(cam.position).sub(before).divideScalar(Math.max(dt,.004));before.copy(cam.position)
   // The orbiting chase camera can be moving in the opposite direction to the car.
   if(vehicle){
    if(Number.isFinite(vehicle.vx)&&Number.isFinite(vehicle.vz))velocity.set(vehicle.vx,0,vehicle.vz)
    else if(Number.isFinite(vehicle.u)&&Number.isFinite(vehicle.v)&&Number.isFinite(vehicle.yaw)){
     const s=Math.sin(vehicle.yaw),c=Math.cos(vehicle.yaw)
     velocity.set(s*vehicle.u+c*vehicle.v,0,-c*vehicle.u+s*vehicle.v)
    }
   }
   // Rapid flight keeps its direction. A teleport has no useful lead.
   if(velocity.lengthSq()>120*120){
    if(velocity.lengthSq()*Math.max(.004,dt)**2>32*32)velocity.set(0,0,0)
    else velocity.setLength(120)
   }
   materials.zoneFocus?.(cam.position.x,cam.position.z,velocity.x,velocity.z)
   city.update(cam,velocity,dt)
   // Share one transfer budget across geometry, instance rows and textures.
   if(loading&&!reduced)materials.step(12*1048576)
   else if(materials.busy()||materials.signsReady()){
    const left=(dt>1/40?786432:city.stats.inflight>2?1.2e6:3e6)-city.stats.uploaded
    // Never starve one large layer on a continuous flight.
    if(left>0||city.stats.frame%4===0)materials.step(Math.max(0,left))
   }
  },
  // Resolves when the programs of the tiles are linked, or after so many milliseconds. The
  // tiles keep loading meanwhile. Nothing of the town is drawn before that.
  async linked(cam,limit=30e3){
   if(!city)return false
   for(const until=performance.now()+limit;performance.now()<until&&!city.programs.ready;){city.update(cam,null,.016);await new Promise(r=>setTimeout(r,16))}
   return city.programs.ready
  },
  ready:(x,z,radius=200,options)=>city?city.ready(x,z,radius,options):Promise.resolve(false),
  report:()=>({tiles:city?.census(),resting:rested.size,materials:{...materials.stats},replaced:{...town.replacer.stats,sweeps:swept,...(gone?{balance:balance()}:{})},bytes:total}),
  dispose(){residentialScenes.delete(scene);turn++;renderer.domElement.removeEventListener('webglcontextrestored',again);city?.dispose();materials.dispose();gone?.restore()}
 }
 return town
}
const materialsPacked=renderer=>renderer.extensions.has('EXT_texture_compression_bptc')&&renderer.extensions.has('EXT_texture_compression_rgtc')
