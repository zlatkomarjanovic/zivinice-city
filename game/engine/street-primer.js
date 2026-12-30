import * as T from 'three'

// Some drivers finish a pipeline on the first draw, even after a successful
// link. Exercise the real vertex layouts on the HDR target under the cover.
// A zero-area triangle emits no fragments. No live buffers or rows change.
const names=/^(?:street car [0-4]g?|Tyre marks|Tyre smoke and spray|street person|treecards|tree_foot|lawn_\w+|train_black|train_decal)$/
export function streetPrimer(scene,finish=null){
 const group=new T.Group(),used=new Set()
 group.name='Street shader preparation'
 function add(o,m){
  if(!m||!names.test(m.name)||!m.visible)return
  const g=o.geometry
  if(!g.attributes.position||Object.keys(g.morphAttributes).length)return
  const key=m.id+':'+!!o.isInstancedMesh+':'+!!o.instanceColor
  if(used.has(key))return
  // Finish the actual tree colour and depth materials before their first link.
  if(m.name==='treecards'||m.name==='tree_foot')finish?.(o)
  const geo=g.isInstancedBufferGeometry?new T.InstancedBufferGeometry():new T.BufferGeometry()
  if(geo.isInstancedBufferGeometry)geo.instanceCount=1
  for(const [name,a] of Object.entries(g.attributes)){
   const source=a.array,n=a.itemSize
   if(!source||!a.count||a.isInterleavedBufferAttribute||a.isFloat16BufferAttribute)return
   const inst=a.isInstancedBufferAttribute,data=new source.constructor(n*(inst?1:3))
   for(let j=0;j<data.length;j++)data[j]=source[j%n]
   const attr=inst?new T.InstancedBufferAttribute(data,n,a.normalized):new T.BufferAttribute(data,n,a.normalized)
   attr.gpuType=a.gpuType;geo.setAttribute(name,attr)
  }
  if(g.index)geo.setIndex(new T.BufferAttribute(new g.index.array.constructor([0,1,2]),1))
  const mesh=o.isInstancedMesh?new T.InstancedMesh(geo,m,1):o.isSkinnedMesh?new T.SkinnedMesh(geo,m):new T.Mesh(geo,m)
  if(o.isSkinnedMesh){
   mesh.bindMode=T.DetachedBindMode
   mesh.bind(o.skeleton,o.bindMatrix)
  }
  if(o.instanceColor)mesh.setColorAt(0,new T.Color(1,1,1))
  mesh.name=m.name;mesh.receiveShadow=o.receiveShadow;mesh.frustumCulled=false
  mesh.raycast=()=>{}
  group.add(mesh);used.add(key)
 }
 scene.traverse(o=>{
  if(!o.isMesh||o.isBatchedMesh||!o.layers.mask||o.isSkinnedMesh&&(!o.skeleton||o.material?.name!=='street person'))return
  if(Array.isArray(o.material)){for(const m of o.material)add(o,m)}
  else add(o,o.material)
 })
 if(group.children.length)scene.add(group)
 return ()=>{
  group.removeFromParent()
  for(const o of group.children){o.geometry.dispose();if(o.isInstancedMesh)o.dispose()}
  group.clear()
 }
}
