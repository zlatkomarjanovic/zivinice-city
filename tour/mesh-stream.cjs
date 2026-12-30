// Byte-plane transform of the public GLB, after the existing exporter.
// No rounding or reinterpretation of attributes on the GPU. The decoder
// reconstructs the complete GLB byte for byte, including padding.
const z=require('node:zlib')
function restoreMesh(input){
 const src=new Uint8Array(input),v=new DataView(input)
 if(src.length<8||v.getUint32(0,true)!==0x31565a47)return input
 const count=v.getUint32(4,true),skip=8+count*12
 if(skip>=src.length||!count)throw Error('Bad GLB stream table')
 const file=src.subarray(skip),out=file.slice()
 let last=0
 for(let i=0;i<count;i++){
  const at=8+i*12,start=v.getUint32(at,true),n=v.getUint32(at+4,true),stride=v.getUint32(at+8,true)
  if(!stride||stride>256||start<last||start+n*stride>out.length)throw Error('Bad GLB byte range')
  let j=start
  for(let k=0;k<stride;k++){
   let prev=0
   for(let p=start+k,end=start+n*stride;p<end;p+=stride)out[p]=prev=prev+file[j++]&255
  }
  last=start+n*stride
 }
 return out.buffer
}
function encode(glb,original){
 const json=glb.readUInt32LE(12),base=json+28
 const doc=JSON.parse(glb.subarray(20,20+json)),rows=[]
 for(const v of doc.bufferViews||[]){
  if(v.buffer!==0||v.byteLength<128||![34962,34963].includes(v.target))continue
  const stride=v.byteStride||(v.target===34962?4:2)
  if(stride>256||v.byteLength%stride)continue
  rows.push([base+(v.byteOffset||0),v.byteLength/stride,stride])
 }
 if(!rows.length)return original
 rows.sort((a,b)=>a[0]-b[0])
 const skip=8+12*rows.length,out=Buffer.allocUnsafe(skip+glb.length)
 glb.copy(out,skip)
 out.writeUInt32LE(0x31565a47);out.writeUInt32LE(rows.length,4)
 let last=0
 for(let i=0;i<rows.length;i++){
  const [start,n,stride]=rows[i],at=8+12*i
  if(start<last||start+n*stride>glb.length)return original
  out.writeUInt32LE(start,at);out.writeUInt32LE(n,at+4);out.writeUInt32LE(stride,at+8)
  let j=skip+start
  for(let k=0;k<stride;k++){
   let prev=0
   for(let p=start+k,end=start+n*stride;p<end;p+=stride){out[j++]=glb[p]-prev;prev=glb[p]}
  }
  last=start+n*stride
 }
 const compressed=z.gzipSync(out,{level:6})
 if(compressed.length>=original.length)return original
 if(!Buffer.from(restoreMesh(out.buffer.slice(out.byteOffset,out.byteOffset+out.length))).equals(glb))throw Error('Non-identical GLB')
 return compressed
}
module.exports={encode,restoreMesh}
