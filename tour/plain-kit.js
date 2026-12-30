// GLBs exported by the static Blender kit use contiguous, aligned float
// and normalized ushort streams. Reference those streams directly. Anything
// outside this narrow format is still handled by GLTFLoader.
function plainKit(T,buffer){
 const view=new DataView(buffer)
 if(view.getUint32(0,true)!==0x46546c67)return
 const n=view.getUint32(12,true),base=n+28
 const g=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,n)))
 if(g.textures||g.skins||g.animations||g.extensionsRequired||g.cameras||!g.meshes||g.buffers.length!==1)return
 if(g.nodes.some(o=>o.matrix||o.rotation||o.scale||o.extensions))return
 if(g.materials?.some(m=>m.extensions||m.alphaMode==='MASK'))return
 if(g.bufferViews.some(b=>b.byteStride||b.extensions)||g.accessors.some(a=>a.sparse||a.bufferView==null||![5126,5123].includes(a.componentType)))return
 const keys={POSITION:'position',NORMAL:'normal',TEXCOORD_0:'uv',TEXCOORD_1:'uv1',COLOR_0:'color'}
 const sizes={VEC2:2,VEC3:3,VEC4:4,SCALAR:1}
 const attrs=g.accessors.map(a=>{
  const size=sizes[a.type],Type=a.componentType===5126?Float32Array:Uint16Array
  const bytes=base+(g.bufferViews[a.bufferView].byteOffset||0)+(a.byteOffset||0)
  return new T.BufferAttribute(new Type(buffer,bytes,size*a.count),size,!!a.normalized)
 })
 const materials=new Map()
 function paint(id,colors,normals){
  const k=id+':'+colors+':'+normals
  if(materials.has(k))return materials.get(k)
  const m=g.materials?.[id]||{},p=m.pbrMetallicRoughness||{},c=p.baseColorFactor||[1,1,1,1]
  const mat=new T.MeshStandardMaterial({
   name:m.name||'',side:m.doubleSided?T.DoubleSide:T.FrontSide,
   color:new T.Color().fromArray(c),opacity:c[3],transparent:m.alphaMode==='BLEND',
   depthWrite:m.alphaMode!=='BLEND',flatShading:!normals,vertexColors:colors,
   emissive:new T.Color().fromArray(m.emissiveFactor||[0,0,0]),
   metalness:p.metallicFactor??1,roughness:p.roughnessFactor??1
  })
  materials.set(k,mat)
  return mat
 }
 const meshes=[]
 for(const m of g.meshes){
  const pieces=[]
  for(const p of m.primitives){
   if(p.targets||p.extensions||(p.mode??4)!==4)return
   const geo=new T.BufferGeometry()
   for(const [key,i] of Object.entries(p.attributes)){
    if(!keys[key])return
    geo.setAttribute(keys[key],attrs[i])
   }
   if(p.indices!=null)geo.setIndex(attrs[p.indices])
   const a=g.accessors[p.attributes.POSITION]
   if(a.min&&a.max){
    geo.boundingBox=new T.Box3(new T.Vector3().fromArray(a.min),new T.Vector3().fromArray(a.max))
    geo.boundingSphere=geo.boundingBox.getBoundingSphere(new T.Sphere())
   }
   pieces.push([geo,paint(p.material,!!geo.attributes.color,!!geo.attributes.normal)])
  }
  meshes.push(pieces)
 }
 function node(i){
  const o=g.nodes[i],parts=meshes[o.mesh]
  const obj=parts?.length===1?new T.Mesh(...parts[0]):parts?new T.Group():new T.Object3D()
  if(parts?.length>1)for(const [j,p] of parts.entries()){
   const child=new T.Mesh(...p)
   child.name=(g.meshes[o.mesh].name||'mesh')+(j?'_'+j:'')
   obj.add(child)
  }
  obj.name=o.name||g.meshes[o.mesh]?.name||''
  if(o.translation)obj.position.fromArray(o.translation)
  if(o.extras)obj.userData={...o.extras}
  for(const j of o.children||[])obj.add(node(j))
  return obj
 }
 const scene=new T.Group(),root=g.scenes[g.scene??0]
 if(root.extras)scene.userData={...root.extras}
 for(const i of root.nodes||[])scene.add(node(i))
 return {scene}
}
