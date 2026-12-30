import {createHash} from 'node:crypto'
import {Matrix4,Vector3,Quaternion} from 'three'

const component = new Map([[Float32Array,5126],[Uint8Array,5121],[Uint16Array,5123],[Uint32Array,5125]])
const identity = new Matrix4()
const clamp = x=>Math.min(1,Math.max(0,x))
function transformUV(src,fn){
 const a=new Float32Array(src.length)
 for(let i=0;i<src.length;i+=2){
  const [u,v]=fn(src[i],src[i+1])
  a[i]=u;a[i+1]=v
 }
 return a
}

// Separate documents let a game stream a single district or building without
// installing a texture server, image decoder plugin or geometry codec.
export function documentFor(name,materialFor,read){
 const doc={asset:{version:'2.0',generator:'Živinice City'},scene:0,scenes:[{name,nodes:[]}],nodes:[],meshes:[],accessors:[],bufferViews:[],buffers:[],materials:[],textures:[],samplers:[],images:[]}
 const binary=[],images=new Map(),samplers=new Map(),textures=new Map(),materials=new Map(),meshes=new Map(),extensions=new Set()
 let length=0
 function view(a,target){
  const b=Buffer.from(a.buffer,a.byteOffset,a.byteLength)
  const id=doc.bufferViews.push({buffer:0,byteOffset:length,byteLength:b.length,target})-1
  binary.push(b);length+=b.length
  if(length%4){const pad=4-length%4;binary.push(Buffer.alloc(pad));length+=pad}
  return id
 }
 function attribute(a,n,target,bounds=false,normalized){
  if(!a.length||a.length%n||!component.has(a.constructor))throw Error('Invalid attribute '+name)
  const data={bufferView:view(a,target),componentType:component.get(a.constructor),count:a.length/n,type:['','SCALAR','VEC2','VEC3','VEC4'][n],normalized}
  if(bounds){
   data.min=Array(n).fill(Infinity);data.max=Array(n).fill(-Infinity)
   for(let i=0;i<a.length;i++){
    const j=i%n
    data.min[j]=Math.min(data.min[j],a[i]);data.max[j]=Math.max(data.max[j],a[i])
   }
  }
  return doc.accessors.push(data)-1
 }
 function addImage(bytes,mimeType,wrapS=10497,wrapT=10497,key){
  const hash=key??createHash('sha256').update(bytes).digest('hex')
  if(!images.has(hash))images.set(hash,doc.images.push({bufferView:view(bytes),mimeType})-1)
  const source=images.get(hash),sam=wrapS+':'+wrapT
  if(!samplers.has(sam))samplers.set(sam,doc.samplers.push({wrapS,wrapT,magFilter:9729,minFilter:9987})-1)
  const ID=source+':'+sam
  if(!textures.has(ID))textures.set(ID,doc.textures.push({source,sampler:samplers.get(sam)})-1)
  return textures.get(ID)
 }
 const getMat=async id=>{
  if(!materials.has(id)){
   const m=await materialFor(id,addImage)
   for(const e of Object.keys(m.material.extensions||{}))extensions.add(e)
   materials.set(id,{...m,index:doc.materials.push(m.material)-1})
  }
  return materials.get(id)
 }
 function addNode(node){
  doc.scenes[0].nodes.push(doc.nodes.length);doc.nodes.push(node)
 }
 function instancing(q){
  const {count}=q
  const data=q.transforms||read(q.matrices,count*16)
  const position=new Float32Array(3*count),rotation=new Float32Array(4*count),scale=new Float32Array(3*count)
  const M=new Matrix4(),v=new Vector3(),r=new Quaternion(),s=new Vector3()
  for(let i=0;i<count;i++){
   M.fromArray(data,i*16)
   if(q.local)M.multiply(q.local)
   M.decompose(v,r,s)
   if(!Number.isFinite(r.w))r.identity()
   v.toArray(position,3*i);r.normalize().toArray(rotation,4*i);s.toArray(scale,3*i)
  }
  const attrs={TRANSLATION:attribute(position,3,34962,true),ROTATION:attribute(rotation,4,34962),SCALE:attribute(scale,3,34962)}
  if(q.instanceColors||q.colors!=null)attrs._COLOR_0=attribute(q.instanceColors||read(q.colors,count*3),3,34962)
  extensions.add('EXT_mesh_gpu_instancing')
  return {EXT_mesh_gpu_instancing:{attributes:attrs}}
 }
 async function add(q,geometry,title){
  if(q.line){
   const a=read(q.pos[0],q.pos[1]*3)
   const material=doc.materials.push({pbrMetallicRoughness:{baseColorFactor:[...q.color.map(clamp),clamp(q.opacity??1)],metallicFactor:0},alphaMode:q.opacity<1?'BLEND':'OPAQUE',extensions:{KHR_materials_unlit:{}}})-1
   extensions.add('KHR_materials_unlit')
   addNode({name:title,mesh:doc.meshes.push({primitives:[{attributes:{POSITION:attribute(a,3,34962,true)},mode:q.pairs?1:3,material}]})-1})
   return
  }
  const key=q.geometry?Symbol():q.geo+':'+(q.groups?JSON.stringify(q.groups):q.mat)
  if(!meshes.has(key)){
   const g=geometry(q),primitives=[]
   const common={POSITION:attribute(g.pos,3,34962,true)}
   if(g.nor){
    const n=new Float32Array(g.nor)
    for(let j=0;j<n.length;j+=3){
     const l=Math.sqrt(n[j]**2+n[j+1]**2+n[j+2]**2)
     if(l<1e-9){n[j]=0;n[j+1]=1;n[j+2]=0}
     else{n[j]/=l;n[j+1]/=l;n[j+2]/=l}
    }
    common.NORMAL=attribute(n,3,34962)
   }
   if(g.col){
    const c=new Float32Array(g.col)
    for(let j=0;j<c.length;j++)c[j]=clamp(c[j])
    common.COLOR_0=attribute(c,3,34962)
   }
   for(const [start,count,id] of q.groups??[[0,g.index.length,q.mat]]){
    if(!count)continue
    const m=await getMat(id),attrs={...common}
    const hasMap=m.material.pbrMetallicRoughness?.baseColorTexture||m.material.normalTexture||m.material.occlusionTexture||m.material.pbrMetallicRoughness?.metallicRoughnessTexture||m.material.emissiveTexture
    if(g.uv||hasMap){
     const primary=g.uv||new Float32Array(g.pos.length/3*2)
     attrs.TEXCOORD_0=attribute(transformUV(primary,m.uv),2,34962)
     if(m.uv1)attrs.TEXCOORD_1=attribute(transformUV((!m.uv1FromPrimary&&g.uv1)||primary,m.uv1),2,34962)
    }
    primitives.push({attributes:attrs,indices:attribute(g.index.subarray(start,start+count),1,34963),material:m.index})
   }
   meshes.set(key,doc.meshes.push({primitives})-1)
  }
  const node={mesh:meshes.get(key),name:title}
  if(q.count)node.extensions=instancing(q)
  else if(q.m&&!identity.equals(new Matrix4().fromArray(q.m)))node.matrix=Array.from(q.m)
  addNode(node)
 }
 function finish(){
  if(extensions.size)doc.extensionsUsed=[...extensions]
  if(extensions.has('EXT_mesh_gpu_instancing'))doc.extensionsRequired=['EXT_mesh_gpu_instancing']
  for(const key of ['images','samplers','textures'])if(!doc[key].length)delete doc[key]
  doc.buffers=[{byteLength:length}]
  const json=Buffer.from(JSON.stringify(doc)),size=(json.length+3)&~3
  const header=Buffer.alloc(20+size+8,32)
  const word=(at,v)=>header.writeUInt32LE(v,at)
  word(0,0x46546c67);word(4,2);word(8,header.length+length);word(12,size);word(16,0x4e4f534a)
  json.copy(header,20);word(20+size,length);word(24+size,0x004e4942)
  return Buffer.concat([header,...binary])
 }
 return {add,finish}
}
