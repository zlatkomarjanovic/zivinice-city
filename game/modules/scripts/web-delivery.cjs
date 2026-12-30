const sharp=require('sharp'),z=require('node:zlib')
const unpack=s=>z.gunzipSync(Buffer.from(s,'base64'))
const pack=b=>z.gzipSync(b,{level:5}).toString('base64')

// Replace only embedded, opaque color photos in single-buffer GLBs.
// Preserve accessor offsets within each aligned view and all mesh data.
async function photos(encoded){
 const b=unpack(encoded),n=b.readUInt32LE(12)
 if(b.toString('ascii',0,4)!=='glTF')return encoded
 const g=JSON.parse(b.subarray(20,20+n)),bin=b.subarray(n+28)
 if(g.buffers.length!==1||g.extensionsUsed?.includes('EXT_meshopt_compression'))return encoded
 const colors=new Set(g.materials?.map(m=>g.textures?.[m.pbrMetallicRoughness?.baseColorTexture?.index]?.source))
 const changes=new Map()
 for(const [i,img] of (g.images||[]).entries()){
  const v=g.bufferViews[img.bufferView]
  if(!colors.has(i)||!v||v.byteLength<64000)continue
  const start=v.byteOffset||0,src=sharp(bin.subarray(start,start+v.byteLength))
  if((await src.metadata()).hasAlpha&&!(await src.stats()).isOpaque)continue
  const data=await src.resize(1024,1024,{fit:'inside',withoutEnlargement:true}).jpeg({quality:86,chromaSubsampling:'4:4:4'}).toBuffer()
  if(data.length<v.byteLength){changes.set(v,data);img.mimeType='image/jpeg'}
 }
 if(!changes.size)return encoded
 const parts=[]
 let len=0
 for(const v of g.bufferViews){
  const start=v.byteOffset||0,data=changes.get(v)||bin.subarray(start,start+v.byteLength)
  v.byteOffset=len;v.byteLength=data.length
  const pad=Buffer.alloc((4-data.length%4)%4)
  parts.push(data,pad);len+=data.length+pad.length
 }
 g.buffers[0].byteLength=len
 const json=Buffer.from(JSON.stringify(g)),size=Math.ceil(json.length/4)*4
 const head=Buffer.alloc(28+size,32)
 b.copy(head,0,0,20);head.writeUInt32LE(head.length+len,8);head.writeUInt32LE(size,12)
 json.copy(head,20);head.writeUInt32LE(len,size+20);head.writeUInt32LE(0x004e4942,size+24)
 return pack(Buffer.concat([head,...parts]))
}
module.exports=async payload=>{
 for(const key of ['monte_studio','duhan']){
  if(payload.kit[key])payload.kit[key]=await photos(payload.kit[key])
 }
 const rigs=JSON.parse(unpack(payload.rigs))
 for(const r of rigs)if(r.lod1){
  const {color,...mesh}=r.lod1
  Object.assign(r,mesh);delete r.lod1
 }
 payload.rigs=pack(JSON.stringify(rigs))
}
