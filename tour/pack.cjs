// Transcode the public tour only. Leave the editable Blender assets, game
// bundles, pixel data, indices, skin weights and animation curves untouched.
const fs=require('node:fs'),z=require('node:zlib'),crypto=require('node:crypto')
function compact(glb){
 if(glb.readUInt32LE()!==0x46546c67||glb.readUInt32LE(4)!==2)throw Error('Expected GLB 2')
 const end=20+glb.readUInt32LE(12),doc=JSON.parse(glb.subarray(20,end))
 const start=end+8,done=new Set()
 for(const mesh of doc.meshes)for(const p of mesh.primitives){
  for(const [key,step] of [['POSITION',2048],['NORMAL',1024],['TEXCOORD_0',16384]]){
   const index=p.attributes[key],a=doc.accessors[index]
   if(!a||done.has(index)||a.sparse||a.componentType!==5126||a.bufferView===undefined)continue
   if(a.type!==(key==='TEXCOORD_0'?'VEC2':'VEC3'))continue
   const v=doc.bufferViews[a.bufferView]
   if(v.buffer!==0||v.extensions)continue
   done.add(index)
   const dim=a.type==='VEC2'?2:3,stride=v.byteStride||dim*4
   const offset=start+(v.byteOffset||0)+(a.byteOffset||0)
   const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity]
   for(let i=0;i<a.count;i++)for(let j=0;j<dim;j++){
    const k=offset+i*stride+j*4,old=glb.readFloatLE(k)
    const value=Math.round(old*step)/step
    if(!Number.isFinite(value))throw Error('Invalid GLB vertex')
    glb.writeFloatLE(value,k)
    if(value<lo[j])lo[j]=value
    if(value>hi[j])hi[j]=value
   }
   if(a.min)a.min=lo.slice(0,dim)
   if(a.max)a.max=hi.slice(0,dim)
  }
 }
 const json=Buffer.from(JSON.stringify(doc)),pad=Buffer.alloc((4-json.length%4)%4,32)
 const out=Buffer.concat([glb.subarray(0,20),json,pad,glb.subarray(end)])
 out.writeUInt32LE(out.length,8)
 out.writeUInt32LE(json.length+pad.length,12)
 return out
}
module.exports=(site,payload)=>{
 let old=0,current=0
 for(const [key,file] of Object.entries(payload.files)){
  if(!/^models\d+$|^(player|geo|fine|light)$/.test(key))continue
  const raw=JSON.parse(z.gunzipSync(fs.readFileSync(site+'/'+file.url)))
  let data
  if(typeof raw==='string')data=Buffer.from(raw,'base64')
  else{
   const buffers=[],table=[]
   for(const [name,str] of Object.entries(raw)){
    const bytes=Buffer.from(str,'base64')
    const glb=z.gunzipSync(bytes)
    const packed=z.gzipSync(compact(glb),{level:6})
    const best=packed.length<bytes.length?packed:bytes
    const buffer=require('./mesh-stream.cjs').encode(z.gunzipSync(best),best)
    table.push([name,buffer.length])
    buffers.push(buffer)
   }
   const header=Buffer.from(JSON.stringify(table)),size=Buffer.alloc(4)
   size.writeUInt32LE(header.length)
   data=Buffer.concat([size,header,...buffers])
  }
  if(key==='geo'){
   // Difference-code each quantized component, then separate bytes of
   // equal significance so repeated high bytes compress together.
   const bytes=z.gunzipSync(data),n=bytes.length/16
   if(!Number.isInteger(n))throw Error('Invalid terrain stride')
   const coords=new Int32Array(bytes.buffer,bytes.byteOffset,n*4)
   const planes=Buffer.alloc(bytes.length)
   for(let c=0;c<4;c++){
    let prev=0
    for(let i=0;i<n;i++){
     const value=coords[i*4+c],delta=value-prev
     prev=value
     const word=(delta<<1)^(delta>>31)
     for(let j=0;j<4;j++)planes[(c*4+j)*n+i]=word>>>(8*j)
    }
   }
   data=z.gzipSync(planes,{level:6})
  }
  if(key!=='light'){old+=file.bytes;current+=data.length}
  const hash=crypto.createHash('sha256').update(data).digest('hex').slice(0,16)
  const url='flight-'+key+'-'+hash+'.dat'
  fs.writeFileSync('public/'+url,data)
  payload.files[key]={url,bytes:data.length,binary:true}
 }
 console.log('Tour binary assets (default tier)',old,'=>',current,'bytes')
}
module.exports.compact=compact
