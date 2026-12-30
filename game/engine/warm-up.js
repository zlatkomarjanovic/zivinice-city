import {requestPicture} from './lazy-picture.js'
import * as T from 'three'
import {programGate,depthTwins,variant} from './gate.js'

// Makes a view ready to draw without standing still: programs, textures and uniform
// lists are prepared in slices, with a pause for input between two slices.
//
//   const warm=warmUp(renderer,{scene})
//   await warm.view(camera,{target,objects,casters,passes,limit,slice})
//      casters   meshes with the materials that the sun maps use (cascade.js, casting)
//      passes    [{scene,camera,object,target}] what is drawn outside of the scene
//   await warm.pictures()         uploads what has arrived since for the same view
//   warm.textures(material)       the pictures a compiled material really samples
//
// limit is how long to wait for programs that the driver is still linking. What is not
// finished then stays out of the picture (engine/gate.js) and comes in as soon as it is.
const pause=()=>globalThis.scheduler?.yield?.()??new Promise(r=>setTimeout(r,0))
// three writes these from the visible material into the depth material before it draws.
const SIDE=[T.BackSide,T.FrontSide,T.DoubleSide]
const dress=(d,m)=>{d.side=m.shadowSide??SIDE[m.side];d.alphaMap=m.alphaMap;d.alphaTest=m.alphaToCoverage===true?.5:m.alphaTest;d.map=m.map;d.wireframe=m.wireframe;d.displacementMap=m.displacementMap??null}
export function warmUp(renderer,{scene}){
 const gate=programGate(renderer),twins=depthTwins()
 const stats={objects:0,programs:0,textures:0,compileMs:0,textureMs:0,waitMs:0,open:0,worst:0}
 let shown=[]
 const seen=t=>{const p=renderer.properties.get(t);return p.__version===t.version}
 // After compilation the uniforms also hold what onBeforeCompile added.
 function textures(m,out=[]){
  const add=v=>{
   if(!v)return
   if(v.isTexture){if(!v.isRenderTargetTexture&&!v.isVideoTexture&&v.version>0&&!seen(v))out.push(v)}
   else if(Array.isArray(v)&&v.length<33&&v[0]?.isTexture)v.forEach(add)
  }
  const u=renderer.properties.get(m).uniforms||m.uniforms
  if(u)for(const k in u)add(u[k]?.value)
  for(const k in m)if(m[k]?.isTexture)add(m[k])
  return out
 }
 function upload(t){try{renderer.initTexture(t)}catch(error){console.warn('[startup] texture',t.name||'',error)}stats.textures++}
 async function view(camera,{target=null,objects,casters=null,passes=[],limit=20e3,slice=24}={}){
  const began=performance.now(),wait=new Set()
  let t0=performance.now()
  const serialBatch=[],settled=new Set()
  const batchLimit=slice<=3?4:12
  const rest=async()=>{
   const now=performance.now()
   stats.worst=Math.max(stats.worst,now-t0)
   if(serialBatch.length>=batchLimit&&performance.now()-began<limit){
    const batch=serialBatch.splice(0)
    if(await gate.settle(batch,Math.max(0,limit-(performance.now()-began)))){
     for(const p of batch)settled.add(p)
    }
   }else if(now-t0<slice)return
   await pause();t0=performance.now()
  }
  // One object stands for all with the same material and the same kind of geometry.
  const kinds=new Map(),depths=new Map()
  for(const o of objects)for(const m of Array.isArray(o.material)?o.material:[o.material]){
   if(!m)continue
   const key=m.uuid+variant(o,o.geometry,m)
   if(!kinds.has(key))kinds.set(key,Object.create(o,{material:{value:m}}))
  }
  for(const o of casters||objects)for(const m of Array.isArray(o.material)?o.material:[o.material]){
   if(!m||!o.isMesh||!casters&&!o.castShadow)continue
   const d=twins.for(o,m),k=d.uuid+[m.side,m.shadowSide,m.alphaTest,!!m.map,variant(o,o.geometry,d)]
   if(!depths.has(k))depths.set(k,[Object.create(o,{material:{value:d}}),m])
  }
  stats.objects=kinds.size;shown=[...kinds.values()].map(o=>o.material)
  // Fetch only textures belonging to the selected materials while shaders link.
  if(slice>3)for(const m of shown)for(const t of textures(m))requestPicture(t)
  const start=(list,options)=>{
   try{for(const p of gate.start(list,camera,scene,options)){
    if(gate.serial&&p&&!wait.has(p))serialBatch.push(p)
    wait.add(p)
   }}
   catch(error){
    if(list.length>1)for(const o of list)start([o],options)
    else console.warn('[startup] program',list[0].material?.name||list[0].material?.type,error)
   }
  }
  for(const p of passes){try{for(const q of gate.start([p.object],p.camera,p.scene,{target:p.target}))wait.add(q)}catch(error){console.warn('[startup] pass',error)}await rest()}
  // Neighbouring meshes share lights and render target. Keep the story
  // pass at one material per step so a scrub can interrupt immediately.
  let batch=[]
  for(const o of kinds.values()){
   batch.push(o)
   if(batch.length>=(gate.serial||slice<=3?1:4)){start(batch,{target});batch=[];await rest()}
  }
  if(batch.length){start(batch,{target});await rest()}
  for(const [o,m] of depths.values()){if(o.customDepthMaterial)dress(o.material,m);start([o],{bare:true});await rest()}
  stats.compileMs=Math.round(performance.now()-began);stats.programs=wait.size
  const at=performance.now(),pictures=new Set()
  let walked=0
  for(const o of kinds.values()){
   for(const t of textures(o.material))pictures.add(t)
   if(++walked%32===0)await rest()
  }
  for(const t of pictures){upload(t);await rest()}
  stats.textureMs=Math.round(performance.now()-at)
  const from=performance.now()
  // A linked program can still stall uniform readback behind pending GPU
  // commands. Poll one fence for the whole story, leaving the UI responsive.
  if(slice<=3&&wait.size&&!gate.serial){
   const gl=renderer.getContext?.(),fence=gl?.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
   if(fence)try{
    gl.flush()
    while(performance.now()-from<limit&&gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED)await new Promise(r=>setTimeout(r,8))
   }finally{gl.deleteSync(fence)}
  }
  const pending=[...wait].filter(p=>p&&!settled.has(p))
  const remaining=Math.max(0,limit-(performance.now()-(gate.serial?began:from)))
  stats.open=!pending.length||await gate.settle(pending,gate.serial&&slice>3?Math.max(1800,remaining):remaining)?0:pending.filter(p=>gate.serial||!p.isReady()).length
  stats.waitMs=Math.round(performance.now()-from)
  return stats
 }
 // Pictures that are fetched on demand come after the first pass over the view.
 async function pictures(slice=24){
  const list=new Set();for(const m of shown)for(const t of textures(m))list.add(t)
  let t0=performance.now()
  for(const t of list){upload(t);if(performance.now()-t0>slice){await pause();t0=performance.now()}}
  return list.size
 }
 return {view,pictures,textures,upload,stats}
}
