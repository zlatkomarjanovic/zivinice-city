// Production asset kit. Every ../Assets/Kit/<name>.glb authored in Blender
// (see blender/zvkit.py and PRODUCTION.md) is embedded by pack.cjs, loaded
// here once and shared by the city and the in-game 3D library.
import {animatePlant} from './canopy.js'
import {refineKit} from './kit-shapes.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {origin} from './engine/picture-store.js'
import {MeshoptDecoder} from './mesh-pack.js'

const statusText={verified:'provjereno',estimated:'procjena',procedural:'proceduralno'}

export async function loadKit(T,payload,pbr,decompress,environment,progress){
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),models=new Map(),entries=[],fields=[]
 const items=Object.entries(payload||{})
 // Feed the workers ahead of GLTFLoader. Limit outstanding buffers on phones.
 // Slow downloads do not occupy a GLTFLoader slot. Keep the same limited
 // lookahead, but hand the next available file to the next available parser.
 const ready=[],waiters=[]
 function prepare(i){
  if(i>=items.length)return
  const src=items[i][1],job=Promise.resolve().then(()=>decompress(src))
  const settle=()=>{const take=waiters.shift();if(take)take(i);else ready.push(i)}
  job.then(settle,settle)
  items[i][1]=job
 }
 async function decodeModel([name,bytes]){
  try{
   const {scene,parser}=await loader.parseAsync(await bytes,'')
   // The compressed bytes stay, so that the decoded picture may go (engine/picture-store.js).
   if(typeof ImageBitmap!=='undefined')for(const [t,ref] of parser.associations){
    if(!t.isTexture||!(t.image instanceof ImageBitmap)||origin.has(t.image))continue
    const def=parser.json.textures?.[ref.textures],file=def&&parser.json.images?.[def.extensions?.EXT_texture_webp?.source??def.source]
    if(file?.bufferView===undefined)continue
    const blob=new Blob([await parser.getDependency('bufferView',file.bufferView)],{type:file.mimeType})
    origin.set(t.image,()=>createImageBitmap(blob,{premultiplyAlpha:'none',colorSpaceConversion:'none'}))
   }
   scene.name=name
   scene.traverse(o=>{
    if(!o.isMesh)return
    o.castShadow=o.receiveShadow=true
    if(!Array.isArray(o.material))o.userData.finish=o.material.name // for kit-shapes.js
    // A Blender material named "plaster_white" or "plaster_white|#e8d9b0"
    // selects a shared PBR material, optionally tinted. Any other name
    // keeps the material stored in the file.
    const swap=mat=>{
     const [base,tint]=mat.name.split('|')
     if(!pbr.has(base))return mat
     const opts={}
     if(tint)opts.color=tint
     // The timber scan already carries the stain. A second dark multiplier
     // crushed the slats to near black in shade at all three levels.
     if(name==='prop_bench'&&base==='wood_natural'){
      opts.color=0xffd5ad;opts.normalScale=.42;opts.roughness=.85
      if(mat.side===T.DoubleSide)opts.side=T.DoubleSide
      if(pbr.has('wood_planks'))return pbr.get('wood_planks',opts)
     }
     // The scan is a coarse weave: full relief made parasol cloth look like fleece.
     if(base==='fabric_awning'&&name.startsWith('cafe_parasol')){opts.normalScale=.25;opts.detail=.12}
     if(mat.side===T.DoubleSide)opts.side=T.DoubleSide
     return pbr.get(base,opts)
    }
    o.material=Array.isArray(o.material)?o.material.map(swap):swap(o.material)
   })
   scene.updateMatrixWorld(true)
   const levels=[0,1,2,3].map(i=>scene.children.find(c=>c.name==='LOD'+i)).filter(Boolean)
   models.set(name,{scene,levels:levels.length?levels:[scene]})
   const info=scene.userData||{}
   if(name==='monte_studio')return // Listed by the assembled Monte landmark.
   entries.push({id:name,title:info.title||name,group:info.group||'Kit',status:info.status||'estimated',build:()=>get(name)})
  }catch(e){console.warn('Kit asset failed to load:',name,e)}
 }
 // Bound simultaneous GLB decodes so the loading screen can repaint and
 // decoded buffers can be reclaimed as the next models are read.
 const cores=globalThis.navigator?.hardwareConcurrency||6
 const ram=globalThis.navigator?.deviceMemory||8
 const lanes=Math.min(ram<=4?3:8,Math.max(2,cores-2))
 const ahead=ram<=4||cores<6?lanes:lanes*6
 // Start each worker batch once alongside the large standalone models.
 // Waiting for dozens of members of the first batch blocked every parser.
 if(ahead>lanes)orderKitTransfers(items)
 for(let i=0;i<ahead;i++)prepare(i)
 let cursor=0,complete=0,lastYield=performance.now()
 await Promise.all(Array.from({length:lanes},async()=>{
  while(cursor<items.length){
   const next=ahead+cursor++
   const i=ready.length?ready.shift():await new Promise(resolve=>waiters.push(resolve))
   prepare(next)
   await decodeModel(items[i])
   items[i]=null
   if(++complete%8===0||complete===items.length)progress?.(complete,items.length)
   if(performance.now()-lastYield>12){
    lastYield=performance.now()
    await (globalThis.scheduler?.yield?.()??new Promise(ok=>setTimeout(ok,0)))
   }
  }
 }))
 // Furniture, parasols and trolleys whose files are too plain get their computed shapes.
 refineKit(T,models)
 entries.sort((a,b)=>a.group.localeCompare(b.group)||a.title.localeCompare(b.title))
 const has=name=>models.has(name)
 const level=(name,lod)=>{
  const model=models.get(name)
  if(!model)throw Error('No kit asset '+name)
  return model.levels[Math.min(lod,model.levels.length-1)]
 }
 const lods=name=>models.get(name)?.levels.length||0
 // A clone shares geometry and materials with every other use of the asset.
 function get(name,lod=0){const o=level(name,lod).clone();o.name=name;o.position.set(0,0,0);return o}
 function place(name,x,y,z,yaw=0,scale=1,lod=0){
  const o=get(name,lod);o.position.set(x,y,z);o.rotation.y=yaw;o.scale.setScalar(scale);o.updateMatrixWorld(true);return o
 }
 // Flattened sub-meshes with their matrix relative to the asset origin.
 function meshes(name,lod=0){
  const root=level(name,lod),inverse=new T.Matrix4().copy(root.matrixWorld).invert(),out=[]
  root.traverse(o=>{if(o.isMesh)out.push({geometry:o.geometry,material:o.material,matrix:new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld)})})
  return out
 }
 // One InstancedMesh per sub-mesh. matrices is an array of THREE.Matrix4.
 function instanced(name,matrices,{lod=0,castShadow=true,receiveShadow=true}={}){
  const group=new T.Group(),m=new T.Matrix4()
  group.name=name
  for(const part of meshes(name,lod)){
   const mesh=new T.InstancedMesh(part.geometry,part.material,matrices.length)
   for(let i=0;i<matrices.length;i++)mesh.setMatrixAt(i,m.multiplyMatrices(matrices[i],part.matrix))
   mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere()
   mesh.userData.checkInstances=true
   mesh.castShadow=castShadow;mesh.receiveShadow=receiveShadow
   if(name.startsWith('tree_'))animatePlant(T,mesh,environment?.surfaceTime,pbr)
   group.add(mesh)
  }
  return group
 }
 // Distance-managed instancing for large static sets (props, trees, fences).
 // placements: [[x,y,z,yaw,scale]] with yaw in radians about the vertical.
 // near: distances at which LOD1 and LOD2 take over. far: cut-off distance.
 // Cells are built on first sight and only their visibility changes later.
 function field(name,placements,{cell=48,near=[55,150],far=520,castShadow=true,shadowFar=170,parent=null,placed=false}={}){
  // The distances as the caller asked for them. The cook stores these; the
  // web budget below is a property of the running client, not of the town.
  const source={near,far,shadowFar,castShadow,cell}
  if(environment?.webBudget){
   near=near.map(d=>d*.7)
   far=Math.min(far,name.startsWith('tree_')?330:210)
   shadowFar=Math.min(shadowFar,100)
  }
  if(!placed&&(claims.length||lots.size))placements=placements.filter(r=>!claimed(r[0],r[2]))
  const group=new T.Group(),cells=new Map(),q=new T.Quaternion(),up=new T.Vector3(0,1,0),s=new T.Vector3(),p=new T.Vector3()
  group.name='field:'+name
  group.userData.placements=placements // read by the people workstream to seat pedestrians on benches
  for(const row of placements){
   const key=Math.floor(row[0]/cell)+','+Math.floor(row[2]/cell)
   if(!cells.has(key))cells.set(key,{rows:[],x:0,z:0,built:[]})
   cells.get(key).rows.push(row)
  }
  for(const c of cells.values()){
   for(const r of c.rows){c.x+=r[0];c.z+=r[2]}
   c.x/=c.rows.length;c.z/=c.rows.length
   const compose=()=>c.rows.map(([x,y,z,yaw=0,scale=1,matrix])=>matrix?.isMatrix4?matrix:new T.Matrix4().compose(p.set(x,y,z),q.setFromAxisAngle(up,yaw),s.setScalar(scale)))
   // Streamed street furniture normally never needs a second set of transforms.
   // hide(), the cooker and live fields can still materialise and mutate them.
   if(environment?.tileFields&&!name.startsWith('tree_')){
    Object.defineProperty(c,'matrices',{enumerable:true,configurable:true,get(){
     const value=compose()
     Object.defineProperty(c,'matrices',{enumerable:true,configurable:true,writable:true,value})
     return value
    }})
   }else c.matrices=compose()
  }
  const count=lods(name)
  function update(x,z){
   for(const c of cells.values()){
    const d=(c.x-x)**2+(c.z-z)**2
    const want=d>far**2?-1:Math.min(count-1,d<near[0]**2?0:d<near[1]**2?1:2)
    if(want===c.shown)continue
    if(c.shown>=0&&c.built[c.shown])c.built[c.shown].visible=false
    c.shown=want
    if(want<0)continue
    if(!c.built[want]){
     c.built[want]=instanced(name,c.matrices,{lod:want,castShadow:castShadow&&want<2})
     group.add(c.built[want])
    }
    c.built[want].visible=true
   }
  }
  // street-building.js removes instances that stand inside a rebuilt footprint
  function hide(test){
   for(const c of cells.values())hideCell(c,test)
  }
  const entry={group,update,shadowFar,hide,name,source,cells}
  if(spatial)indexCells(entry)
  fields.push(entry);(parent||group).userData.kitField=true
  return entry
 }
 // Footprints rebuilt by street-building.js: kit instances inside them go.
 // Keep the existing cell boundaries for previously placed instances. New
 // placements look up a short list of footprints in a separate 32 m grid.
 const claims=[],lots=new Map(),grids=new Map()
 let spatial=false
 function add(map,key,item){
  const rows=map.get(key)
  if(rows)rows.push(item)
  else map.set(key,[item])
 }
 function indexCells({source:{cell},cells}){
  if(!grids.has(cell))grids.set(cell,new Map())
  const grid=grids.get(cell)
  for(const [key,c] of cells)add(grid,key,c)
 }
 function hideCell(c,test){
  let zero
  for(let i=0;i<c.rows.length;i++){
   const r=c.rows[i]
   if(!test(r[0],r[2]))continue
   zero??=new T.Matrix4().makeScale(0,0,0)
   c.matrices[i]=zero
   for(const built of c.built)if(built)for(const mesh of built.children){mesh.setMatrixAt(i,zero);mesh.instanceMatrix.needsUpdate=true}
  }
 }
 function claimed(x,z){
  const local=lots.get(Math.floor(x/32)+','+Math.floor(z/32))
  return local?.some(t=>t(x,z))||claims.some(t=>t(x,z))
 }
 function claim(test,bounds){
  if(!bounds){
   claims.push(test)
   for(const f of fields)f.hide?.(test)
   return
  }
  if(!spatial){spatial=true;for(const f of fields)indexCells(f)}
  const {x0,z0,x1,z1}=bounds
  function visit(cell,run){
   const i1=Math.floor(x1/cell),j1=Math.floor(z1/cell)
   for(let i=Math.floor(x0/cell);i<=i1;i++)for(let j=Math.floor(z0/cell);j<=j1;j++)run(i+','+j)
  }
  visit(32,key=>add(lots,key,test))
  for(const [size,grid] of grids)visit(size,key=>{
   const cells=grid.get(key)
   if(cells)for(const c of cells)hideCell(c,test)
  })
 }
 let lastX=1e9,lastZ=1e9
 // Called once per frame by app.js with the camera position.
 function tick(x,z){
  if((x-lastX)**2+(z-lastZ)**2<16)return false
  lastX=x;lastZ=z
  for(const f of fields)f.update(x,z)
  return true
 }
 // Assets built in code (not GLB) join the same library through register().
 // status: 'verified' (measured or closely matched to reference),
 // 'estimated' (visually estimated) or 'procedural' (generic fallback).
 function register(entry){entries.push({group:'Kit',status:'estimated',...entry})}
 const library=()=>entries.map(e=>[e.title,e.group+' · '+(statusText[e.status]||e.status),e.build])
 // fields and models are read by engine/cook/export.js.
 return {has,get,place,meshes,instanced,field,tick,claim,register,lods,library,names:()=>[...models.keys()],entries,fields,models}
}

// An ordered prefix covering the independent network transfers. Keep the
// source order of the remaining models and keep the small device path bounded.
export function orderKitTransfers(items){
 const seen=new Set(),first=[],rest=[]
 for(const item of items){
  const src=item[1],file=src?.batch||src
  if(file?.url&&!seen.has(file.url)){
   seen.add(file.url)
   first.push(item)
  }else rest.push(item)
 }
 const size=([,s])=>s.batch?.bytes||s.bytes||0
 first.sort((a,b)=>size(b)-size(a))
 items.splice(0,items.length,...first,...rest)
}
