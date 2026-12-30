// The town as the game builds it, replayed in Node without a browser or a GPU.
//
// base(): the data after every prepare* step of app.js (about 2 s).
// full(): the base state plus the terrain mesh and every world module, run with a
//         stand-in kit, canvas and material library.
//
// The statements are not copied here. They are cut out of app.js between fixed anchor
// lines and executed, so the replay cannot drift from the game. If an anchor is gone or a
// section uses a new name, the replay stops with a message that says what to add.
// Only Source and Assets are read. Nothing is written.
import {readFileSync,readdirSync,existsSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {dirname,join} from 'node:path'

export const SOURCE=dirname(fileURLToPath(import.meta.url)),ASSETS=join(SOURCE,'..','Assets')
const load=f=>import(pathToFileURL(join(SOURCE,f)).href)
export const json=f=>JSON.parse(readFileSync(join(ASSETS,'Street',f+'.json'),'utf8'))

// ---- a page that is only just enough for the modules ----------------------------------------
function page(){
 const image=(w,h)=>({data:new Uint8ClampedArray(Math.max(1,w*h|0)*4),width:w,height:h}),stops={addColorStop(){}}
 const pen=()=>new Proxy({canvas:{width:1,height:1},measureText:t=>({width:String(t).length*20}),createLinearGradient:()=>stops,createRadialGradient:()=>stops,
  getImageData:(x,y,w,h)=>image(w,h),createImageData:image,createPattern:()=>({})},{get:(o,k)=>k in o?o[k]:()=>{},set:(o,k,v)=>{o[k]=v;return true}})
 const element=()=>({style:{},dataset:{},classList:{toggle(){},add(){},remove(){}},getContext:pen,append(){},appendChild(){},replaceChildren(){},setAttribute(){},removeAttribute(){},addEventListener(){},removeEventListener(){},width:1,height:1,querySelector:()=>element(),querySelectorAll:()=>[]})
 globalThis.document={createElement:element,createElementNS:element,getElementById:element,body:element(),documentElement:element(),addEventListener(){},removeEventListener(){},querySelector:()=>element(),querySelectorAll:()=>[]}
 // merge=0 keeps each building in its own object, so the check can tell who made it.
 globalThis.location={search:'?merge=0&traffic=0',href:'http://localhost/?merge=0&traffic=0',hash:'',origin:'http://localhost',protocol:'http:',host:'localhost'}
 globalThis.addEventListener??=()=>{}
 globalThis.removeEventListener??=()=>{}
 globalThis.Image??=class{addEventListener(){}}
 globalThis.VideoFrame??=class{close(){}}
 globalThis.localStorage??={getItem:()=>null,setItem(){},removeItem(){}}
 globalThis.__PRIVATE_HOME__=true;globalThis.__POLE_ART__='';globalThis.__CITY_VERSION__='0'
}

// ---- sections of app.js -----------------------------------------------------------------------
let lines,ran=[]
function section(from,to,{after=false}={}){
 lines??=readFileSync(join(SOURCE,'app.js'),'utf8').split(/\r?\n/)
 const a=lines.findIndex(l=>l.startsWith(from))
 const b=a<0?-1:lines.findIndex((l,i)=>i>a&&l.startsWith(to))
 if(b<0)throw Error(`geo-state: app.js no longer has the line "${a<0?from:to}". Update the anchors in geo-state.mjs.`)
 ran.push([a,b])
 return {code:lines.slice(a+(after?1:0),b).join('\n'),line:a+1+(after?1:0)}
}
// One-line statements of the repair modules (geo-*.js, road-*.js) that sit between two
// sections: const x=make(D) and the calls x.something(...) after it.
async function strays(part,scope,wrap){
 const own=new Set([...imports()].filter(([,[f]])=>/^(geo|road)-/.test(f)).map(([n])=>n)),mine=new Set()
 for(let i=0;i<part.line-1;i++){
  if(ran.some(([a,b])=>i>=a&&i<b))continue
  const made=/^const (\w+)=(\w+)\(/.exec(lines[i]),used=/^(\w+)\./.exec(lines[i])
  if(made&&own.has(made[2])&&!(made[1] in scope)){mine.add(made[1]);Object.assign(scope,await run({code:lines[i],line:i+1},scope,[made[1]],wrap))}
  else if(used&&mine.has(used[1]))await run({code:lines[i],line:i+1},scope,[],wrap)
 }
}
// name -> [module file, export name] for everything app.js imports
function imports(){
 section('import ','import ')
 const out=new Map()
 for(const l of lines){
  const m=/^import\s*\{([^}]*)\}\s*from\s*'\.\/([^']+)'/.exec(l)
  if(m)for(const part of m[1].split(',')){const [a,b]=part.trim().split(/\s+as\s+/);if(a)out.set(b||a,[m[2],a])}
 }
 return out
}
const Async=(async()=>{}).constructor
// Run a section with the given names. Module functions are looked up in app.js imports and
// passed through `wrap`. `want` lists the variables to hand back.
async function run(part,scope,want,wrap=(n,f)=>f,skip=new Set()){
 const names={...scope}
 for(const [name,[file,key]] of imports()){
  if(name in names||skip.has(name)||!new RegExp('(?<![\\w$.\'"])'+name.replace('$','\\$')+'(?![\\w$])').test(part.code))continue
  const value=(await load(file))[key]
  names[name]=typeof value==='function'?wrap(name,value,file):value
 }
 // The inner block lets a section declare a name that is also handed in.
 const back='\nreturn {'+want.map(n=>`${n}:typeof ${n}==='undefined'?undefined:${n}`).join(',')+'}}'
 try{return await new Async(...Object.keys(names),'{'+part.code+back)(...Object.values(names))}
 catch(e){
  if(e instanceof ReferenceError)throw Error(`geo-state: the section of app.js from line ${part.line} uses a name the replay does not provide (${e.message}). Add it in geo-state.mjs.`)
  e.message=`geo-state: section of app.js from line ${part.line}: `+e.message
  throw e
 }
}
// Result of a module that failed. Any later property or call on it is harmless.
const nothing=new Proxy(function(){},{get:(o,k)=>k===Symbol.iterator?function*(){}:k===Symbol.toPrimitive?()=>0:k==='then'?undefined:k==='length'?0:k==='map'||k==='filter'?()=>[]:nothing,apply:()=>undefined})
// Cheap fingerprint of an outline. Modules either swap the array or move every corner.
const stampOf=p=>{let s=p.length;for(let i=0;i<p.length&&i<3;i++)s=s*1.0000003+p[i][0]*3.1+p[i][1]*7.7;return s}

// ---- base state -------------------------------------------------------------------------------
// options.roads: rows of road-overrides.json, applied in memory when app.js does not do it yet
export async function base(options={}){
 page()
 process.chdir(SOURCE)
 lines=undefined;ran=[]
 const T=await load('node_modules/three/build/three.module.js')
 const D=json('world'),network=json('network');const {setRelief}=await load('relief.js')
 const raw=D.blocks.map(([p,id])=>[id,p.map(q=>[q[0],q[1]])]),rawTrees=D.trees.map(t=>t.slice(0,3)),rawRoads=D.roads.map(r=>r.slice())
 const data={housingData:json('homes-graded'),corridorData:json('corridor-graded'),walkData:json('sidewalks'),plan:json('walk'),details:json('details'),directory:json('directory'),network,roadCuts:json('roadedges'),landscape:json('landscape'),reliefData:json('relief')}
 const woods=data.landscape.woods
 const log=[],origin=new Map(),shape=new Map(),stamp=new Map()
 for(const b of D.blocks){origin.set(b,'map');stamp.set(b,[b[0],stampOf(b[0])])}
 let before=D.blocks.slice()
 // Who added, reshaped or opened a footprint: compare around every module call.
 let deep=0
 const wrap=(name,fn,file)=>function(...args){
  if(deep)return fn.apply(this,args)
  deep++
  const open=D.openSites.length,trees=D.trees.length,row={name,file,ms:performance.now(),added:0,removed:0,reshaped:0,opened:0,trees:0,error:''}
  const finish=()=>{
   deep--
   const now=D.blocks,same=now.length===before.length&&now.every((b,i)=>b===before[i]),gone=new Map()
   if(!same){
    const seen=new Set(now)
    for(const b of before)if(!seen.has(b)){gone.set(b[1],[origin.get(b),stamp.get(b)[1],shape.get(b)]);origin.delete(b);row.removed++}
    before=now.slice()
   }
   for(const b of now){
    const old=stamp.get(b)
    if(old&&old[0]===b[0]&&old[1]===stampOf(b[0]))continue
    const t=stampOf(b[0])
    if(!origin.has(b)){
     // A row replaced by a new one with the same id is the same building.
     const was=gone.get(b[1])
     origin.set(b,was?was[0]:file);row.added++
     if(was&&was[1]!==t){shape.set(b,file);row.reshaped++}else if(was?.[2])shape.set(b,was[2])
    }else if(old[1]!==t){shape.set(b,file);row.reshaped++}
    stamp.set(b,[b[0],t])
   }
   for(const id of D.openSites.slice(open)){(D.openedBy??=new Map()).set(id,file)}
   row.opened=D.openSites.length-open;row.trees=D.trees.length-trees;row.ms=Math.round(performance.now()-row.ms);log.push(row)
  }
  const fail=e=>{row.error=String(e?.stack||e).split('\n').slice(0,3).join(' | ').slice(0,300);finish();return nothing}
  let r
  try{r=fn.apply(this,args)}catch(e){return fail(e)}
  if(r&&typeof r.then==='function')return r.then(v=>{finish();return v},fail)
  finish()
  return r
 }
 const scope={D,T,setRelief,breathe:async()=>{},clamp:T.MathUtils.clamp,grid:D.grid,...data,christmas:false,$:()=>document.createElement()}
 // The hook of road-overrides.js belongs at the start of this section. Add it here only
 // while app.js does not call it.
 const start=section('setRelief(reliefData)','D.places.push([\'Podvožnjak',{after:true})
 const hooked=/\bfitRoads\(/.test(start.code)
 let fitted=null
 if(hooked&&options.roads!==undefined){const {fitRoads}=await load('road-overrides.js');scope.fitRoads=(D,data)=>fitRoads(D,data,options.roads||[])}
 if(options.roads!==null&&!hooked&&existsSync(join(SOURCE,'road-overrides.js'))&&(options.roads||options.overrides)){
  fitted=(await load('road-overrides.js')).fitRoads(D,data,options.roads)
 }
 const {roadFit}=await run(start,scope,['roadFit'],wrap)
 if(roadFit)scope.roadFit=roadFit
 const {ground}=await run(section('function ground(','const tex='),scope,['ground'])
 const {lanes}=await run(section('const lanes=connections(','const groveCells='),scope,['lanes'],wrap)
 return {T,D,raw,rawTrees,rawRoads,woods,...data,ground,lanes,log,origin,shape,wrap,scope,hooked,fitted}
}

// ---- full state -------------------------------------------------------------------------------
export async function full(options={}){
 const clock=performance.now(),times={},mark=n=>{times[n]=Math.round(performance.now()-clock)}
 const s=await base(options),{T,D,scope,wrap,ground}=s
 mark('base')
 const quiet=console.log,warn=console.warn,error=console.error,complaints=[]
 console.log=()=>{};console.warn=()=>{};console.error=(...a)=>complaints.push(a.map(x=>x?.stack||String(x)).join(' ').slice(0,260))
 try{
  const mats={},scene=new T.Scene()
  for(const k of Object.keys(D.materials)){mats[k]=new T.MeshStandardMaterial();mats[k].name=k}
  const bin=readFileSync(join(ASSETS,'Street','mesh.bin'))
  const ints=new Int32Array(bin.buffer,bin.byteOffset,bin.byteLength/4),shorts=new Int16Array(bin.buffer,bin.byteOffset,bin.byteLength/2)
  const {flat}=await run(section('const flat=','for(const [k,[c,im]]'),scope,['flat'])
  Object.assign(scope,{ground,flat,mats,scene,ints,shorts,binary:bin,tiled:!!options.tiled,firstPicture:false,asked:new URLSearchParams(),location:{pathname:"/"},opening:null})
  const part=section('let start=0','if(start*16!==')
  if(s.fitted){
   // Same change the hook makes in app.js: the asphalt follows the moved line.
   const old='if(roadCuts[start-count])roadEdges(T,g,roadCuts[start-count])'
   if(!part.code.includes(old))throw Error('geo-state: the road trim line in the mesh loop of app.js changed')
   part.code=part.code.replace(old,'roadFit.mesh(T,g,key,roadCuts[start-count])')
   scope.roadFit=s.fitted
  }
  await strays(part,scope,wrap)
  const mesh=await run(part,scope,['exportParts','chunks','inst','models','centre'],(n,f)=>f)
  Object.assign(scope,mesh)
  mark('mesh')
  // Kit pieces are unit boxes here. Their place and name are what the checks need. Without
  // tree_atlas (pictures only) the tree modules place their trees and skip the materials.
  const names=existsSync(join(ASSETS,'Kit'))?readdirSync(join(ASSETS,'Kit')).filter(f=>f.endsWith('.glb')).map(f=>f.slice(0,-4)).filter(n=>n!=='tree_atlas'):[]
  const box=new T.BoxGeometry(),paint=new T.MeshStandardMaterial()
  const get=n=>{const o=new T.Group();o.name=n;o.add(new T.Mesh(box,paint));return o}
  const kit={has:n=>names.includes(n),get,meshes:()=>[{geometry:box,material:paint,matrix:new T.Matrix4()}],lods:()=>3,level:n=>get(n),names:()=>names,library:[],models:new Map(),register(){},claims:[],claim(){},entries:[],tick(){},update(){},
   place(n,x,y,z,yaw=0,k=1){const o=get(n);o.position.set(x,y,z);o.rotation.y=yaw;o.scale.setScalar(k);o.updateMatrixWorld(true);return o},
   instanced(n,rows){const g=new T.Group(),im=new T.InstancedMesh(box,paint,rows.length);g.name=n;rows.forEach((m,i)=>im.setMatrixAt(i,m));g.add(im);return g},
   field(n,rows){const g=new T.Group();g.name='field:'+n;g.userData.placements=rows;return {group:g,update(){},hide(){},shadowFar:0}}}
  const pbr={get:()=>new T.MeshStandardMaterial(),maps:()=>null,has:()=>true,names:[],list:()=>[]}
  let parishAssets={}
  try{
   const {parishData}=await load('parish-assets.mjs'),{loadParishAssets}=await load('congregation.js')
   parishAssets=await loadParishAssets(T,parishData(),async()=>{const t=new T.Texture();t.image={width:4,height:4};return t})
  }catch(e){complaints.push('parish '+e.message)}
  let fences=[]
  try{const {createRequire}=await import('node:module');fences=createRequire(join(SOURCE,'pack.cjs'))('./boundaries.cjs').readBoundaries().fences}catch(e){complaints.push('boundaries '+e.message)}
  const city={batchStreets:true,reduced:false,T,scene,D,ground,tex:{},mats,pbr,kit,...mesh,parishAssets,christmas:false,adenConcept:true,historicHotel:false}
  const sky={material:{uniforms:{dusk:{value:0},light:{value:new T.Vector3(475,465,355).normalize()},clock:{value:0},cover:{value:0}}}}
  Object.assign(scope,{city,kit,pbr,firstDome:null,window:{},parts:[null,s.plan],lanes:s.lanes,stage:async()=>{},query:new URLSearchParams(location.search),treeMap:new T.Texture(),sky,bundle:{fences,lines:[]},Pi:Math.PI,reduced:false})
  const want=['span','waterways','railway','terrainCity','walks','crossing','lamps','meadows','yards','parkArea','hall','court','mall','market','stations','plaza','works','campus','trafficLights',...(options.want||[])]
  const town=section('const span=','const garage=motorPool(')
  await strays(town,scope,wrap)
  const world=await run(town,scope,want,wrap)
  mark('world')
  // Street furniture asks whether a point is blocked. Give it the collision footprints.
  const solids=solidIndex(D)
  const blocked=(x,z)=>solids(x,z,.48)
  let furnishings
  try{
   const {urban}=await load('urban.js')
   furnishings=wrap('urban',urban,'urban.js')(world.terrainCity||city,s.network,world.walks,blocked,s.housingData)
  }catch(e){complaints.push('urban '+e.message)}
  scene.updateMatrixWorld(true)
  mark('street furniture')
  return {...s,times,...world,scene,mats,flat,chunks:mesh.chunks,city,kit,furnishings,complaints,land:world.span?.land||ground}
 }finally{console.log=quiet;console.warn=warn;console.error=error}
}

// Point against every footprint that collides, with a margin in metres.
export function solidIndex(D,size=16){
 const open=new Set(D.openSites),cells=new Map()
 for(const [p,id] of D.blocks){
  if(open.has(id)||p.length<3)continue
  let a=1e9,b=-1e9,c=1e9,d=-1e9
  for(const [x,z] of p){a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,z);d=Math.max(d,z)}
  for(let i=Math.floor((a-1)/size);i<=Math.floor((b+1)/size);i++)for(let j=Math.floor((c-1)/size);j<=Math.floor((d+1)/size);j++){
   const k=i*8192+j;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(p)
  }
 }
 return (x,z,m)=>{
  for(const p of cells.get(Math.floor(x/size)*8192+Math.floor(z/size))||[]){
   let inside=false
   for(let i=0,q=p.length-1;i<p.length;q=i++){
    const [a,b]=p[q],[u,v]=p[i],dx=u-a,dz=v-b
    if((b>z)!==(v>z)&&x<a+(z-b)*dx/dz)inside=!inside
    const t=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
    if((a+t*dx-x)**2+(b+t*dz-z)**2<m*m)return true
   }
   if(inside)return true
  }
  return false
 }
}
