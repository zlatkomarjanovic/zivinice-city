// Once the streamed town has replaced the base meshes their visual arrays have no
// owner on screen. Keep bounds for spatial queries and leave live library models,
// instance pools and arrays shared with them intact. Never detach array buffers.
export function releaseBase({scene,chunks,kit,exportParts},replacer){
 if(!replacer.stats.indexed)return 0
 const candidates=new Set(),base=new Set(exportParts)
 for(const [mesh] of chunks){
  if(base.has(mesh)&&mesh.userData.cooked!==undefined&&mesh.layers.mask===0&&mesh.isMesh&&
    !mesh.isInstancedMesh&&!mesh.isSkinnedMesh&&!mesh.isBatchedMesh&&mesh.geometry?.isBufferGeometry)
   candidates.add(mesh)
 }
 if(!candidates.size)return 0
 const shared=new Set(),buffers=new Set()
 function each(g,visit){
  if(g.index)visit(g.index)
  for(const key in g.attributes){
   // Deferred normal and color are accessors. Access would build a full extra array.
   const a=Object.getOwnPropertyDescriptor(g.attributes,key)?.value
   if(a)visit(a)
  }
  for(const list of Object.values(g.morphAttributes))for(const a of list)visit(a)
 }
 const keep=o=>{
  const g=o.geometry
  if(!g?.isBufferGeometry||shared.has(g))return
  shared.add(g)
  each(g,a=>{if(a.array)buffers.add(a.array.buffer)})
 }
 scene.traverse(o=>{if(!candidates.has(o))keep(o)})
 for(const model of kit?.models?.values()||[]){
  model.scene?.traverse(keep)
  for(const level of model.levels||[])level?.traverse?.(keep)
 }
 let n=0,write=0
 for(const row of chunks){
  const mesh=row[0],g=mesh.geometry
  if(!candidates.has(mesh)){chunks[write++]=row;continue}
  if(shared.has(g))continue
  let used=false
  each(g,a=>{if(buffers.has(a.array?.buffer))used=true})
  if(used)continue
  // A module may still hold a position array itself for road height. Do not
  // mutate its contents. The geometry keeps its original box and sphere.
  g.dispose()
  g.attributes={}
  g.index=null
  g.morphAttributes={}
  n++
 }
 chunks.length=write
 return n
}

// The same for everything else that the tiles have replaced: signs, shops, fences, footways.
// They stay in the scene for their modules, but nobody draws them (identity.js took them off
// every layer), so their corners were 300 MB without a reader. Called again now and then,
// because some modules add objects late. Instance sets are left alone: their owners write
// into them. An array that something else still uses stays. A few milliseconds at a time.
//   trap   for tests: the arrays stay, whoever reads one of them is told with its stack
const freed=new WeakSet()
export async function releaseCooked({scene,kit},{trap=null,pause=()=>new Promise(r=>setTimeout(r,8)),slice=3}={}){
 const stats={meshes:0,MB:0},candidates=[],buffers=new Set(),shared=new Set()
 const own=(g,k)=>{const d=Object.getOwnPropertyDescriptor(g.attributes,k);return d&&('value' in d?d.value:null)}
 function each(g,visit){
  if(g.index)visit(g.index)
  for(const k of Object.keys(g.attributes)){const a=own(g,k);if(a)visit(a)}
  for(const list of Object.values(g.morphAttributes))for(const a of list)visit(a)
 }
 // Reading a lean buffer (lean-buffer.js) would calculate it again. It shares nothing.
 const array=a=>a.lean?null:(a.data||a).array
 const keep=o=>{
  const g=o.geometry
  if(!g?.isBufferGeometry||shared.has(g))return
  shared.add(g);each(g,a=>{const b=array(a)?.buffer;if(b)buffers.add(b)})
 }
 const hidden=o=>(o.isMesh||o.isLine||o.isPoints)&&o.userData.cooked!==undefined&&o.layers.mask===0&&!o.isInstancedMesh&&!o.isSkinnedMesh&&!o.isBatchedMesh&&o.geometry?.isBufferGeometry
 // Budget discovery as well as disposal. The scene and model libraries
 // together can contain many more objects than the eventual disposal list.
 let from=performance.now(),checks=0
 const stack=[]
 for(const model of kit?.models?.values()||[]){
  if(model.scene)stack.push(model.scene)
  for(const level of model.levels||[])if(level?.isObject3D)stack.push(level)
 }
 // Library roots are processed first. Keep their geometry even when hidden.
 while(stack.length){
  const o=stack.pop()
  keep(o)
  if(o.children)for(const child of o.children)stack.push(child)
  if(!(++checks%96)&&performance.now()-from>=slice){await pause();from=performance.now()}
 }
 stack.push(scene)
 while(stack.length){
  const o=stack.pop()
  if(hidden(o)){if(!freed.has(o.geometry))candidates.push(o)}else keep(o)
  for(const child of o.children)stack.push(child)
  if(!(++checks%96)&&performance.now()-from>=slice){await pause();from=performance.now()}
 }
 const counted=new Set()
 for(const o of candidates){
  if(performance.now()-from>slice){await pause();from=performance.now()}
  const g=o.geometry
  // Given back or changed in the meantime.
  if(!hidden(o)||trap&&freed.has(g))continue
  if(freed.has(g)||shared.has(g))continue
  let used=false
  each(g,a=>{if(buffers.has(array(a)?.buffer))used=true})
  if(used)continue
  freed.add(g)
  each(g,a=>{const b=array(a)?.buffer;if(b&&!counted.has(b)){counted.add(b);stats.MB+=b.byteLength/1048576}})
  stats.meshes++
  if(trap){
   for(const k of Object.keys(g.attributes)){const a=own(g,k);if(a)Object.defineProperty(g.attributes,k,{configurable:true,enumerable:true,get(){trap(k);return a},set(v){Object.defineProperty(g.attributes,k,{value:v,writable:true,configurable:true,enumerable:true})}})}
   continue
  }
  // Bounds are asked for later by culling and by the crash rules. Without corners they
  // could not be made any more.
  if(own(g,'position')){if(!g.boundingSphere)g.computeBoundingSphere();if(!g.boundingBox)g.computeBoundingBox()}
  // Who asks for the corners all the same finds a mesh without triangles, not an error.
  const p=own(g,'position'),none=p&&!p.isInterleavedBufferAttribute?new p.constructor(new p.array.constructor(0),p.itemSize,p.normalized):null
  g.dispose()
  g.attributes=none?{position:none}:{}
  g.index=null;g.morphAttributes={};g.setDrawRange(0,0)
 }
 return stats
}
