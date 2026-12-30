// Collapse the actual exported nodes into shared primitive templates plus TRS.
// The town supplies the texture array. Keep millimetre precision on offsets.
import {readFileSync,writeFileSync} from 'node:fs'
import {Matrix4,Vector3,Quaternion,Matrix3} from 'three'
import assert from 'node:assert/strict'
import {gzipSync} from 'node:zlib'
const path='../Deliverables/Sculta 100/'
const spec=JSON.parse(readFileSync(path+'models.json'))
const library=[],photos=[],shapes=new Map(),shades={roof:410,slate:409,wood:485,wall:411,brick:415,iron:401,foundation:403,glass:337,sill:411,dark:401,leaf:411,honey:352,curtain:411}
for(const [id,row] of spec.entries()){
 const b=readFileSync(path+'kuca-'+String(id+1).padStart(3,'0')+'.glb')
 assert.equal(b.readUInt32LE(8),b.length)
 const offset=20+b.readUInt32LE(12),j=JSON.parse(b.subarray(20,offset))
 function read(i){
  const a=j.accessors[i],v=j.bufferViews[a.bufferView]
  const C=({5126:Float32Array,5123:Uint16Array,5125:Uint32Array})[a.componentType]
  return new C(b.buffer,b.byteOffset+offset+8+v.byteOffset+(a.byteOffset||0),a.count*({VEC3:3,VEC2:2,SCALAR:1})[a.type])
 }
 const local=[],ids=new Map(),parts=[]
 let triangles=0
 for(const node of j.nodes){
  const name=node.name.split('_')[0],p=j.meshes[node.mesh].primitives[0]
  assert(node.extras.sculta.watertight&&node.extras.sculta.non_manifold_edges===0)
  const mat=j.materials[p.material],code=shades[mat.name],a=p.attributes
  const pos=read(a.POSITION),normal=read(a.NORMAL),ix=read(p.indices)
  assert(code&&pos.length===normal.length&&ix.every(v=>v<pos.length/3))
  if(mat.pbrMetallicRoughness.baseColorTexture)assert.equal(read(a.TEXCOORD_0).length,pos.length/3*2)
  const key=a.POSITION+'/'+p.indices
  let ref=ids.get(key)
  if(ref===undefined){
   const shape=[Array.from(pos,v=>Math.round(v*1e5)),Array.from(normal,v=>Math.round(v*1e4)),Array.from(ix)]
   const tag=JSON.stringify(shape)
   if(!shapes.has(tag))shapes.set(tag,library.push(shape)-1)
   ref=shapes.get(tag);ids.set(key,ref)
  }
  triangles+=ix.length/3
  const scale=new Vector3(...(node.scale||[1,1,1])),rot=new Quaternion(...(node.rotation||[0,0,0,1]))
  const m=new Matrix4().compose(new Vector3(...(node.translation||[0,0,0])),rot,scale)
  const q=new Matrix3().getNormalMatrix(m)
  const tint=mat.pbrMetallicRoughness.baseColorFactor.slice(0,3).map(v=>Math.min(202,Math.round(128*Math.pow(v,.4545))))
  if(['wood','glass','brick'].includes(mat.name))tint.fill(128)
  if(mat.name==='roof')tint.splice(0,3,107,98,93)
  const detail=/^(course|hinge|clip|weatherstrip|latch|bus|tail|rib|hook|flower|fold|handle|letter|lamp|porchlight|quoin|slat|spindle|mullion)$/.test(name)
  const solid=/^(masonry|gable|foot|balcony|landing|step|tiles|stack|post|soffit|dormer)$/.test(name)
  const level=solid?0:detail?2:1
  const values=[ref,code,level,...tint]
  for(let r=0;r<3;r++){
   for(let c=0;c<4;c++)values.push(Math.round(m.elements[c*4+r]*1e5))
   for(let c=0;c<3;c++)values.push(Math.round(q.elements[c*3+r]*1e5))
  }
  assert(values.every(Number.isFinite))
  local.push(values)
 }
 local.sort((a,b)=>(a[1]===337)-(b[1]===337)||a[2]-b[2])
 photos.push({...row,parts:local.flat(),triangles})
}
const text=JSON.stringify({library,models:photos})
console.log(library.length,'templates',photos.length,'homes',text.length,gzipSync(text).length,Math.min(...photos.map(p=>p.triangles)),Math.max(...photos.map(p=>p.triangles)))
writeFileSync('.venv/house-library.json',text)
