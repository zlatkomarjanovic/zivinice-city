// Loads the cooked material library (engine/cook/materials.mjs) into the textures
// that surface.js needs. The small mips of every scan come first, so the town has
// its colours after about 6 MB. Larger mips follow where the camera needs them.
//
//   const lib=await openMaterials({T,renderer,load,size:1024})
//   -> {doc,table,layerLine,arrays:{albedo,normal,surface,noise},atlas,row(name),
//       want(list),step(bytes),stats,dispose()}
//
// load(name)   promise of the bytes of a file (Uint8Array)
// size         largest mip kept in memory, per layer 2.7 MB at 1024, .7 at 512
// want         [[layer,level],...] by importance. level 0 is 1024 px, 1 is 512
// step(bytes)  call once per frame, uploads at most that much (one layer at least).
//              True when something changed
// The table gets the lowest mip of each layer that is really there, the shader
// never samples below it.
import {decodeBC7,decodeBC5,supports} from './surface-arrays.js'
import {zoneStream,scanLoader,matchingZones} from './atlas-zones.js'
import {noiseTexture} from './surface-noise.js'
import {signPatches} from './sign-patches.js'
const block=(w,h=w)=>Math.max(1,w+3>>2)*Math.max(1,h+3>>2)*16

// Each full page is 4 MiB. Keep at most four compressed pages in flight or
// waiting for upload, and expose a new mip only after every page is resident.
// The previous complete mip stays visible throughout the partial uploads.
export function atlasStream(A,half,load,put,commit,lanes=4){
 let level=A.big-1,next=0,done=0,active=0,closed=false
 const pending=[]
 function close(){closed=true;pending.length=0}
 function fail(e){if(!closed)console.error('[materials] atlas',e);close()}
 function fill(){
  while(!closed&&level>=half&&next<A.pages&&active+pending.length<lanes){
   const p=next++,m=level;active++
   Promise.resolve().then(()=>load('a'+String(p).padStart(2,'0')+'.m'+m+'.bin')).then(bytes=>{
    active--
    if(closed)return
    if(bytes.byteLength!==block(A.size>>m))return fail(Error('Incomplete atlas page '+p+' mip '+m))
    pending.push({p,bytes})
   },fail)
  }
 }
 function step(bytes,allowOversize){
  if(closed||!pending.length)return false
  let changed=false
  try{
   while(pending.length){
    const {p,bytes:data}=pending[0]
    if(data.byteLength>bytes&&(!allowOversize||changed))break
    pending.shift();put(level-half,p,1,data);changed=true;bytes-=data.byteLength
    if(++done===A.pages){commit(level-half,level);level--;next=done=0}
   }
  }catch(e){fail(e)}
  fill()
  return changed
 }
 fill()
 return {step,close,busy:()=>closed?0:active+pending.length}
}

export async function openMaterials({T,renderer,load,size=1024,compressed=supports(renderer),aniso=8,zone=null}){
 const gl=renderer.getContext(),read=async f=>JSON.parse(new TextDecoder().decode(await load(f)))
 const doc=await read('materials.json'),{levels,big}=doc,n=doc.layers.length
 // Without block compression the scans are unpacked, four times the memory.
 if(!compressed)size=Math.min(size,256)
 const zoned=matchingZones(doc,zone)
 const scans=zoned?scanLoader(zone,load):null
 const skip=Math.max(0,Math.round(Math.log2(doc.size/size))),stats={layers:n,loaded:0,bytes:0,memory:0}
 const BC7=compressed&&gl.getExtension('EXT_texture_compression_bptc'),BC5=compressed&&gl.getExtension('EXT_texture_compression_rgtc')
 // texSubImage3D consumes the source before returning. All unpacked maps
 // share one staging area instead of allocating a fresh RGBA page per upload.
 let staging=null
 // Storage without data. three only has to bind it, its own upload would want
 // every mip of every layer in memory at once.
 function storage(name,w,count,mips,srgb,two,clamp){
  const t=new T.DataArrayTexture(null,w,w,count),g=gl.createTexture()
  const format=two?(BC5?BC5.COMPRESSED_RED_GREEN_RGTC2_EXT:gl.RGBA8):BC7?srgb?BC7.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:BC7.COMPRESSED_RGBA_BPTC_UNORM_EXT:srgb?gl.SRGB8_ALPHA8:gl.RGBA8
  renderer.state.bindTexture(gl.TEXTURE_2D_ARRAY,g);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,mips,format,w,w,count)
  const P=(k,v)=>gl.texParameteri(gl.TEXTURE_2D_ARRAY,k,v),edge=clamp?gl.CLAMP_TO_EDGE:gl.REPEAT
  P(gl.TEXTURE_WRAP_S,edge);P(gl.TEXTURE_WRAP_T,edge);P(gl.TEXTURE_MAG_FILTER,gl.LINEAR);P(gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  const ext=gl.getExtension('EXT_texture_filter_anisotropic');if(ext)gl.texParameterf(gl.TEXTURE_2D_ARRAY,ext.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(aniso,gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
  const p=renderer.properties.get(t);p.__webglTexture=g;p.__webglInit=true;t.name=name;t.generateMipmaps=false
  for(let m=0;m<mips;m++)stats.memory+=(compressed?block(Math.max(1,w>>m)):(Math.max(1,w>>m))**2*4)*count
  const put=(mip,layer,depth,data,x=0,y=0,width=Math.max(1,w>>mip),height=width)=>{
   renderer.state.bindTexture(gl.TEXTURE_2D_ARRAY,g)
   if(compressed)gl.compressedTexSubImage3D(gl.TEXTURE_2D_ARRAY,mip,x,y,layer,width,height,depth,format,data)
   else{
    const each=block(width,height),length=width*height*4*depth
    if(!staging||staging.length<length)staging=new Uint8Array(length)
    const out=staging.subarray(0,length)
    for(let k=0;k<depth;k++)(two?decodeBC5:decodeBC7)(data.subarray(k*each,(k+1)*each),width,height,out.subarray(k*width*height*4,(k+1)*width*height*4))
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4)
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,mip,x,y,layer,width,height,depth,gl.RGBA,gl.UNSIGNED_BYTE,out)
   }
   stats.bytes+=data.length
  }
  return {t,g,put,w,mips}
 }
 // All of them at once. One after the other they cost a round trip each, behind everything else.
 const files=[doc.table.file,doc.tail,doc.mid,doc.atlas?.pages?doc.atlas.tail:null,doc.noise?.file].map(f=>f?load(f):null)
 const [bytes,tail,mid,atlasTail,noiseData]=await Promise.all(files)
 const cells=new Float32Array(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength))
 const table=new T.DataTexture(cells,doc.table.width,doc.table.height,T.RGBAFormat,T.FloatType);table.name='material table'
 const top=doc.size>>skip,mips=levels-skip
 const maps=[storage('surface albedo',top,n,mips,true,false),storage('surface normal',top,n,mips,false,true),storage('surface roughness',top>>1,n,mips,false,true)]
 // tail and mid: map, mip from large to small, layer.
 let at=0,to=0,until=performance.now()+6
 async function breathe(){
  if(globalThis.scheduler?.yield)await globalThis.scheduler.yield()
  else await new Promise(resolve=>setTimeout(resolve,0))
  until=performance.now()+6
 }
 for(const [k,m] of maps.entries()){
  const side=mip=>Math.max(1,(doc.size>>(k===2?1:0))>>mip)
  const stride=block(side(big)),batch=compressed?n:8
  for(let i=0;i<n;i+=batch){
   const count=Math.min(batch,n-i),c=stride*count
   m.put(big-skip,i,count,mid.subarray(to,to+c));to+=c
   if(!compressed&&performance.now()>=until)await breathe()
  }
  for(let mip=big+1;mip<levels;mip++){const c=block(side(mip))*n;m.put(mip-skip,0,n,tail.subarray(at,at+c));at+=c}
 }
 const line=doc.table.layerLine*doc.table.width*4,have=new Uint8Array(n).fill(big-skip)
 let gone=false
 const mark=k=>{cells[line+k*8+7]=have[k];table.needsUpdate=true}
 for(let k=0;k<n;k++)mark(k)

 // The atlas has four pages at most in one go, small mips first as well.
 let atlas=null,pages=null,patch=null
 if(doc.atlas?.pages){
  const A=doc.atlas,half=size<1024?1:0,s=storage('surface pictures',A.size>>half,A.pages,A.levels-half,true,false,true);atlas=s.t
  const d=atlasTail;let o=0
  for(let m=A.big;m<A.levels;m++){
   const c=block(A.size>>m)
   // Tail pages are consecutive within each mip. As with the scan maps,
   // send one compressed 3D slice per level. Keep CPU decoding incremental.
   const batch=compressed?A.pages:1
   for(let p=0;p<A.pages;p+=batch){
    const length=c*batch
    s.put(m-half,p,batch,d.subarray(o,o+length));o+=length
    if(!compressed&&performance.now()>=until)await breathe()
   }
  }
  const g=s.g,base=v=>{renderer.state.bindTexture(gl.TEXTURE_2D_ARRAY,g);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_BASE_LEVEL,v)}
  base(A.big-half)
  const commit=(level,m)=>{base(level);stats.atlas=m}
  patch=signPatches(doc,half,s.put)
  patch?.resident(A.big)
  const upload=patch?(m,p,count,data)=>{s.put(m,p,count,data);patch.resident(m+half,p)}:s.put
  pages=zoned?zoneStream(zone,half,load,upload,commit):atlasStream(A,half,load,upload,commit,half?2:4)
 }
 let noise
 if(doc.noise){const d=noiseData;noise=noiseTexture(T,{data:d,size:doc.noise.size,layers:doc.noise.layers})}else noise=noiseTexture(T)

 // ---- larger mips on demand ----------------------------------------------------
 let list=doc.layers.map((_,k)=>[k,2]),open=0
 const ready=[],asked=new Set()
 function pull(){
  while(open<6&&ready.length<6){
   // First what is missing for the wishes, one level after the other.
   const next=list.find(([k,level])=>{const now=have[k]+skip;return now>Math.max(level,skip)&&!asked.has(k)})
   if(!next)return
   const [k]=next,level=have[k]+skip-1;asked.add(k);open++
   const job=scans?scans(k,level):load('l'+String(k).padStart(2,'0')+'.m'+level+'.bin')
   job.then(d=>{ready.push([k,level,d])},e=>{console.error('[materials] layer',k,e);list=list.filter(w=>w[0]!==k);asked.delete(k)}).finally(()=>{open--;if(!gone)pull()})
  }
 }
 function step(limit=3e6){
  let done=false
  const end=compressed?Infinity:performance.now()+4
  while(ready.length&&(!done||ready[0][2].length<=limit)){
   const [k,level,d]=ready.shift();let o=0
   for(const [i,m] of maps.entries()){const c=block((doc.size>>(i===2?1:0))>>level);m.put(level-skip,k,1,d.subarray(o,o+c));o+=c}
   have[k]=level-skip;asked.delete(k);mark(k);limit-=d.length;stats.loaded++;done=true
   if(!compressed&&performance.now()>=end)break
  }
  if(done&&open<6)pull()
  // A zoned pair becomes 5 MiB of RGBA. Never decode multiple pairs in
  // the same turn, or add one on top of a full turn of surface scans.
  if(pages?.step(compressed?limit:0,!done))done=true
  if(!done&&limit>0&&patch?.step(Math.min(limit,compressed?524288:65536)))done=true
  if(staging&&!open&&!ready.length&&!pages?.busy()&&!patch?.busy())staging=null
  return done
 }
 pull()
 const names=new Map(doc.rows.map(r=>[r.name,r.id]))
 return {doc,table,layerLine:doc.table.layerLine,arrays:{albedo:maps[0].t,normal:maps[1].t,surface:maps[2].t,noise},atlas,stats,step,
  row:name=>names.get(name),want(wishes){list=[...wishes,...doc.layers.map((_,k)=>[k,2])];pull()},
  zoneFocus:pages?.focus,busy:()=>open+ready.length+(pages?.busy()||0),signsReady:()=>patch?.busy(),level:k=>have[k]+skip,
  dispose(){gone=true;staging=null;pages?.close();patch?.close();for(const m of maps)gl.deleteTexture(m.g);if(atlas)gl.deleteTexture(renderer.properties.get(atlas).__webglTexture);table.dispose();noise.dispose()}}
}
