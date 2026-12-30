import * as T from 'three'
// Keeps shader compilation out of the frame.
// three links a program the moment an object is first drawn and then waits for
// it, which froze the game for up to 9.4 s. Chrome links in parallel when nobody
// asks for the result, so the rule is: start the program early, never touch it
// before the driver reports that it is done.
//
// programGate(renderer)            compiles known objects ahead (used by city.js)
// installGate(renderer,{scene})    guards a scene of ordinary three.js objects
//
// three 0.180 internals used: renderer.properties.get(material) holds
// currentProgram, programs, uniforms and __version; renderer.renderLists.get(scene,0)
// is the list whose finish() runs after culling and before the shadow maps.
const flat=(list,f)=>{for(let k=0;k<list.length;k++)f(list[k])}
const linked=p=>p.programs?[...p.programs.values()]:p.currentProgram?[p.currentProgram]:[]

// A parallel completion query can stay false after a real link has
// completed. Probe LINK_STATUS only on a stale program, outside render().
export function linkProbe(gl,grace=10000){
 const since=new WeakMap(),verified=new WeakSet()
 return (p,now)=>{
  if(verified.has(p)||p.isReady())return true
  if(!p.program||!gl?.getProgramParameter)return false
  const start=since.get(p)
  if(start===undefined){since.set(p,now);return false}
  if(now-start<grace||gl.isContextLost?.())return false
  since.set(p,now)
  if(!gl.getProgramParameter(p.program,gl.LINK_STATUS))return false
  verified.add(p)
  return true
 }
}

export function programGate(renderer){
 const gl=renderer.getContext?.()
 const serial=!!gl?.getExtension&&!gl.getExtension('KHR_parallel_shader_compile')
 // A fresh driver may still be linking the whole city after ten seconds.
 // LINK_STATUS blocks the main thread until the program actually finishes.
 const probe=linkProbe(gl,30000)
 const small=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
 // compile() walks through the whole scene for its lamps, every time. They stay the
 // same for half a second, and the walk took more time than the compilation.
 let lamps=[],from=null,at=-1e9
 const lit=scene=>{
  const now=performance.now()
  if(from!==scene||now-at>500){lamps=[];from=scene;at=now;scene.traverseVisible(o=>{if(o.isLight)lamps.push(o)})}
  return lamps
 }
 // compile() reads the current target for colour space and tone mapping, so the
 // target of the real draw has to be bound. bare: no fog and no environment, as
 // three does for shadow maps.
 function start(objects,camera,scene,{target=null,bare=false}={}){
  const before=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),mip=renderer.getActiveMipmapLevel(),{fog,environment}=scene
  if(bare){scene.fog=null;scene.environment=null;target??=small}
  renderer.setRenderTarget(target)
  const lights=lit(scene);scene.traverseVisible=f=>flat(lights,f)
  try{renderer.compile({traverse:f=>flat(objects,f),traverseVisible(){}},camera,scene)}
  finally{
   delete scene.traverseVisible
   if(bare){scene.fog=fog;scene.environment=environment}
   renderer.setRenderTarget(before,face,mip)
  }
  // All programs of a material: two pass glass has one for each side.
  const wait=[]
  flat(objects,o=>flat(Array.isArray(o.material)?o.material:[o.material],m=>wait.push(...linked(renderer.properties.get(m)))))
  return wait
 }
 // Resolves when every program is linked and its uniform list has been read.
 // Bound driver readback by time. Cached programs may share a turn, a slow
 // driver still yields immediately after its first expensive readback.
 async function settle(programs,limit=60e3){
  const until=performance.now()+limit,left=[...new Set(programs)]
  // The city also uses this path before the render gate is installed.
  // Let the driver drain the link batch before the first uniform query.
  if(serial&&left.length&&limit>0&&gl.fenceSync){
   const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
   if(fence)try{
    gl.flush()
    while(gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED){
     if(performance.now()>=until)return false
     await new Promise(r=>setTimeout(r,8))
    }
   }finally{gl.deleteSync(fence)}
  }
  while(left.length&&performance.now()<until){
   const end=performance.now()+1.5
   let count=0
   for(let k=left.length;k--;)if(!left[k]||probe(left[k],end-1.5)){
    const p=left[k];left[k]=left[left.length-1];left.pop()
    if(p){
     p.getUniforms();p.getAttributes()
     if(++count>=6||performance.now()>=end)break
    }
   }
   if(left.length){
    if(count&&globalThis.scheduler?.yield)await globalThis.scheduler.yield()
    else await new Promise(r=>setTimeout(r,count?0:4))
   }
  }
  return left.length===0
 }
 return {start,settle,serial,prepare:(objects,camera,scene,options)=>settle(start(objects,camera,scene,options)),dispose:()=>small.dispose()}
}

// What makes three choose another program for the same material.
export function variant(o,g,m){
 const morph=g.morphAttributes,first=morph.position||morph.normal||morph.color
 return (o.isInstancedMesh?1:0)|(o.isInstancedMesh&&o.instanceColor?2:0)|(o.morphTexture?4:0)|(o.isBatchedMesh?8:0)|(o.isBatchedMesh&&o.colorTexture?16:0)|(o.isSkinnedMesh?32:0)
  |(m.vertexColors===true&&g.attributes.color?.itemSize===4?64:0)|(g.attributes.tangent&&(m.normalMap||m.anisotropy>0)?128:0)
  |(morph.position?256:0)|(morph.normal?512:0)|(morph.color?1024:0)|((first?.length||0)<<12)
}
// Whether the program three has at hand for this material is one for this kind of object. The
// dark glass of the Bezistan is on instanced and on single windows: the one was linked, three
// took the other and the page stood still for 1.4 s.
// Programs are also made for a target: one for the screen has tone mapping and another colour
// space than one for a picture that the lens still works on.
function suits(p,o,space){
 return (p.outputColorSpace===undefined||space===undefined||p.outputColorSpace===space)&&(p.instancing===undefined||p.instancing===!!o.isInstancedMesh&&!!p.skinning===!!o.isSkinnedMesh&&!!p.batching===!!o.isBatchedMesh&&!!p.instancingColor===!!(o.isInstancedMesh&&o.instanceColor))
}
// The depth programs three picks for shadow maps. They are shared by key, so a
// prototype material with the same settings links them for everybody.
export function depthTwins(){
 const depth=new Map()
 return {
  for(o,m){
   if(o.customDepthMaterial)return o.customDepthMaterial
   const side=m.shadowSide??[T.BackSide,T.FrontSide,T.DoubleSide][m.side],cut=m.alphaToCoverage?.5:m.alphaTest
   const key=[side,cut>0,m.map?.channel??-1,m.alphaMap?.channel??-1,!!m.displacementMap,m.wireframe,variant(o,o.geometry,m)].join()
   if(!depth.has(key))depth.set(key,new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:m.map??null,alphaMap:m.alphaMap??null,alphaTest:cut??0,displacementMap:m.displacementMap??null,wireframe:m.wireframe,side}))
   return depth.get(key)
  },
  dispose(){for(const d of depth.values())d.dispose()}
 }
}
// Guards one scene. An object whose program is not linked yet is left out of the
// frame and queued. A material that was visible before and has changed keeps
// drawing with its old program until the new one is linked.
//   scene      the scene to guard; post-processing scenes stay untouched
//   prepare    optional (objects,camera,scene,target) that starts compilation,
//              default is renderer.compile against the target of the last frame
//   flight     how many materials may link at the same time (gate.flight, may change)
//   shadows    also hold back shadows of objects whose depth program is missing
//   load       how much new geometry may go to the card in one frame, in vertices (see
//              weight). The rest of it follows in the next frames, nearest first.
// Returns {enabled, stats, prepare(object), settle(), release()}. Leave enabled
// false (or await settle after the first frame) while a loading cover hides the
// scene. Set enabled to false around a single render call that must be complete
// at once, such as a photo or a map tile: every render call of the scene is
// guarded, except nested ones (mirrors that render from onBeforeRender).
// Limits: an object that casts a shadow from outside the picture is not in the
// render list, so its depth program can still block once: call prepare(object)
// when it is added. A changed number of lights changes every program at once.
// What the first draw of a geometry costs. For morph targets three reads every vertex of
// every shape on the processor and packs a texture: the faces of six people took 1 to 4 s.
export function weight(g){
 const n=g.attributes.position?.count||0,m=g.morphAttributes
 return n*(1+4*((m.position?.length||0)+(m.normal?.length||0)+(m.color?.length||0)))
}
export function installGate(renderer,{scene,prepare=null,flight=3,shadows=true,enabled=true,load=400e3}={}){
 const own=programGate(renderer),queue=new Map(),linking=[],held=[],muted=[],waiters=[]
 const gl=renderer.getContext?.()
 // Without parallel link status three reports ready immediately. Read
 // attributes in a separate task after GPU completion even during startup.
 const serial=own.serial
 const prepared=new WeakSet(),probe=linkProbe(gl)
 let fence=null,fenceTime=0
 const done=list=>{
  for(const p of list)if(linking.includes(p)||!prepared.has(p)&&!p.isReady())return false
  return true
 }
 let known=new WeakMap(),pending=new WeakMap(),life={}
 const stats={completed:0,skipped:0,later:0,queued:0,linking:0,linked:0,held:0,worst:0}
 let sent=new WeakSet(),room=0
 const twins=depthTwins(),render=renderer.render
 // A new context has no programs at all.
 const restored=()=>{fence=null;life={};known=new WeakMap();pending=new WeakMap();sent=new WeakSet();queue.clear();linking.length=0}
 renderer.domElement.addEventListener('webglcontextrestored',restored)
 let camera=null,target=null,space,list=null,timer=0,depthOf=null,inside=false
 const gate={enabled,load,flight,playing:false,stats,prepare:adopt,settle,release,
  get draining(){return serial&&!gate.playing&&!!(timer||linking.length)}
 }
 // The transparent two pass draw bumps the version twice per frame by itself.
 const twice=m=>m.transparent&&m.side===T.DoubleSide&&m.forceSinglePass===false
 function ready(o,g,m,z){
  const p=renderer.properties.get(m);let r=known.get(m);const kind=variant(o,g,m)
  if(r&&r.version===m.version&&r.kinds.has(kind))return true
  if(r?.next){
   // The old program is of no use to a kind of object that never had one.
   if(!done(r.next.programs))return r.kinds.has(kind)&&hold(r,p,m)
   // Swap in the finished program with the uniforms that belong to it.
   Object.assign(p,r.next.state);p.__version=r.next.version
   // The version of two pass glass counts up with every draw and says nothing.
   if(r.next.version!==r.version&&!twice(m))r.kinds.clear()
   r.version=r.next.version;r.kinds.add(r.next.kind);r.next=null;stats.linked++
   if(r.version===m.version&&r.kinds.has(kind))return true
  }
  if(!r){
   // Drawn before the gate was installed, compiled ahead by somebody else, or asked for here.
   const mine=pending.get(m)
   if(mine&&!done(mine.programs))return false
   if(!p.currentProgram||!mine&&(!done(linked(p))||!suits(p,o,space))){ask(o,g,m,z,kind);return false}
   pending.delete(m)
   known.set(m,r={version:m.version,kinds:new Set([mine?mine.kind:kind]),next:null,old:null})
   if(r.kinds.has(kind))return true
  }
  if(twice(m)){r.version=m.version;if(r.kinds.has(kind))return true}
  ask(o,g,m,z,kind)
  return r.version!==m.version&&r.kinds.has(kind)?hold(r,p,m):false
 }
 // three compares material.version with the version it compiled. Showing it the
 // old number for one frame keeps the old program in use.
 function hold(r,p,m){
  if(r.version===m.version||p.__version===undefined||!r.kinds.size)return false
  held.push(m,m.version);m.version=p.__version;stats.held++
  return true
 }
 function ask(o,g,m,z,kind){
  const q=queue.get(m)
  if(!q)queue.set(m,{object:o,z,kind});else if(z<q.z){q.object=o;q.z=z;q.kind=kind}
 }
 // A single heavy one always goes when it is the first of its frame.
 function fits(g){
  if(sent.has(g))return true
  const w=weight(g)
  if(w>room&&room<gate.load){stats.later++;return false}
  room-=w;sent.add(g);return true
 }
 function filter(items){
  let n=0
  for(let k=0;k<items.length;k++){
   const i=items[k],o=i.object,m=i.material,g=i.geometry,s=o.zvPassed
   // Nothing about this one has changed since it was let through.
   if(s&&s.m===m&&s.v===m.version&&s.g===g&&s.c===o.instanceColor&&s.life===life){if(n!==k)items[n]=i;n++;continue}
   const version=m.version
   if(ready(o,g,m,i.z)&&fits(g)){
    if(n!==k)items[n]=i;n++
    // Not one that is held on its old program for this frame.
    if(m.version===version&&known.get(m)?.version===version){if(s){s.m=m;s.v=version;s.g=g;s.c=o.instanceColor;s.life=life}else o.zvPassed={m,v:version,g,c:o.instanceColor,life}}
   }
   else{
    stats.skipped++
    // Whoever keeps a simpler version of this object draws that one for now (fleet.js).
    o.zvLeft=performance.now()
    if(shadows&&i.object.castShadow){i.object.castShadow=false;muted.push(i.object)}
   }
  }
  items.length=n
 }
 function attach(){
  const l=renderer.renderLists?.get(scene,0)
  if(!l||l===list)return
  list=l;const finish=l.finish
  l.finish=function(){
   finish.call(this)
   if(!gate.enabled||!camera)return
   stats.skipped=stats.later=0;room=gate.load
   filter(this.opaque);filter(this.transmissive);filter(this.transparent)
   if(queue.size&&!timer)timer=setTimeout(flush,0)
  }
 }
 renderer.render=function(world,eye){
  if(world!==scene||inside)return render.call(this,world,eye)
  inside=true;camera=eye;target=renderer.getRenderTarget();space=target?target.isXRRenderTarget?target.texture.colorSpace:T.LinearSRGBColorSpace:renderer.outputColorSpace;attach()
  try{return render.call(this,world,eye)}
  finally{
   for(let k=0;k<held.length;k+=2)held[k].version=held[k+1]
   held.length=0
   for(const o of muted)o.castShadow=true
   muted.length=0;camera=null;eyes=eye;inside=false
  }
 }
 let eyes=null
 // Runs in a task of its own between two frames.
 function flush(){
  timer=0
  const t0=performance.now()
  // In play, poll a single marker before asking the driver for attributes.
  // Reading them immediately after submission can stall the first walk.
  if(fence){
   if(gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED&&performance.now()-fenceTime<1800){timer=setTimeout(flush,8);return}
   gl.deleteSync(fence);fence=null
  }
  let completed=0,submitted=false
  for(let k=linking.length;k--;)if(gate.playing?linking[k].isReady():probe(linking[k],t0)){
   const p=linking.splice(k,1)[0]
   p.getUniforms();p.getAttributes();prepared.add(p);stats.completed++
   if(++completed>=(gate.playing?3:12)||performance.now()-t0>=(gate.playing?1.2:4))break
  }
  // Avoid copying and sorting the entire backlog while every link slot is busy.
  const next=linking.length>=gate.flight||!eyes?[]:queue.size>1?[...queue].sort((a,b)=>a[1].z-b[1].z):queue
  for(const [m,q] of next){
   if(linking.length>=gate.flight||performance.now()-t0>4)break
   queue.delete(m)
   const p=renderer.properties.get(m),r=known.get(m),before=r?{...p}:null
   const cam=eyes;if(!cam)break
   const proxy=Object.create(q.object,{material:{value:m}})
   try{prepare?prepare([proxy],cam,scene,target):own.start([proxy],cam,scene,{target})}
   catch(error){console.warn('[gate] could not prepare '+(m.name||m.type),error);continue}
   const program=p.currentProgram
   if(!program)continue
   const programs=linked(p)
   if(before){
    // Keep the running program in place until the new one is linked.
    r.next={programs,kind:q.kind,version:m.version,state:{...p}}
    for(const k in p)if(!(k in before))delete p[k]
    Object.assign(p,before)
   }
   if(shadows&&q.object.isMesh&&(q.object.castShadow||q.object.userData?.farCaster||q.object.customDepthMaterial))try{
    depthOf=Object.create(q.object,{material:{value:twins.for(q.object,m)}})
    programs.push(...own.start([depthOf],cam,scene,{bare:true}))
   }catch{}
   if(!before)pending.set(m,{programs,kind:q.kind})
   for(const p of programs)if(!prepared.has(p)&&!linking.includes(p)){
    if(!gate.playing&&!serial&&p.isReady())continue
    linking.push(p);submitted=true
   }
  }
  if(submitted&&(gate.playing||serial)&&gl?.fenceSync){
   fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
   if(fence){fenceTime=performance.now();gl.flush()}
  }
  stats.queued=queue.size;stats.linking=linking.length;stats.worst=Math.max(stats.worst,performance.now()-t0)
  if(queue.size||linking.length)timer=setTimeout(flush,gate.playing?8:2)
  else for(const f of waiters.splice(0))f()
 }
 // Compiles everything below an object that is about to join the scene, also what
 // the camera does not see yet. Resolves when it is linked.
 function adopt(object){
  object.traverse(o=>{if(o.material&&o.geometry)for(const m of Array.isArray(o.material)?o.material:[o.material])ready(o,o.geometry,m,0)})
  // hold() is only for render calls.
  if(!inside){for(let k=0;k<held.length;k+=2)held[k].version=held[k+1];held.length=0}
  if(queue.size&&!timer)timer=setTimeout(flush,0)
  return settle()
 }
 // Resolves when nothing is queued or linking. Draw one frame before calling it.
 function settle(){return queue.size||linking.length||timer?new Promise(r=>waiters.push(r)):Promise.resolve()}
 function release(){if(fence)gl.deleteSync(fence);renderer.render=render;renderer.domElement.removeEventListener('webglcontextrestored',restored);gate.enabled=false;clearTimeout(timer);twins.dispose();own.dispose()}
 return gate
}
