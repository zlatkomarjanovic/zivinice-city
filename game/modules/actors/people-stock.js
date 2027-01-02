import * as T from 'three'
import {poseLibrary,unpack,JOINTS,CORNERS} from './people-pose.js'
import {decodeBC7} from './engine/surface-arrays.js'

// The wardrobe of the town: who exists, and which of them are in memory.
// Nothing is loaded at the start except the list and the motion. A person
// arrives when somebody with that body comes into sight, three files at a time.
//   small file  2500 and 700 triangles, a compressed atlas of 512 x 256 and
//               64 far pictures below it: 0.25 MB of corners and 0.35 MB of
//               picture on the graphics card
//   near files  the body of 8000 triangles, colours and normals as WebP. Only
//               for the skinned walkers. Twelve of them are kept, 14 MB each.
// Files: people/bake.py. Every person has one layer in both arrays for good.
export const MIDDLE_ROW=0,ROWS=[16,5]
const LEVELS=8,SIDE=512,NEAR_KEPT=12
const block=s=>Math.max(1,s+3>>2)**2*16
const TAIL=Array.from({length:LEVELS},(_,m)=>block(SIDE>>m)).reduce((a,b)=>a+b)

export function readMesh(b,at){
 const v=new DataView(b.buffer,b.byteOffset),corners=v.getUint32(at,true),count=v.getUint32(at+4,true)
 const data=b.slice(at+8,at+8+corners*24),from=at+8+corners*24
 return {corners,count,data,index:new Uint16Array(b.slice(from,from+count*2).buffer),end:from+Math.ceil(count/2)*4}
}
// Triangles written out corner by corner, 24 bytes each.
function lay(mesh,out,row,rows){
 const from=new Uint32Array(mesh.data.buffer),n=Math.min(mesh.count,rows*CORNERS)
 for(let i=0;i<n;i++){const a=mesh.index[i]*6,b=(row*CORNERS+i)*6;for(let k=0;k<6;k++)out[b+k]=from[a+k]}
}
export function nearGeometry(b){
 const {corners,data,index}=readMesh(b,0),g=new T.BufferGeometry()
 const pos=new Float32Array(corners*3),nor=new Int8Array(corners*3),wear=new Float32Array(corners*2),uv=new Uint16Array(corners*2),joint=new Uint8Array(corners*4),weight=new Uint8Array(corners*4)
 const v=new DataView(data.buffer)
 for(let i=0;i<corners;i++){
  const o=i*24
  for(let k=0;k<3;k++){pos[3*i+k]=v.getInt16(o+2*k,true)/15000;nor[3*i+k]=v.getInt8(o+6+k)}
  wear[2*i]=data[o+9];wear[2*i+1]=v.getUint16(o+10,true)/256
  uv[2*i]=v.getUint16(o+12,true);uv[2*i+1]=v.getUint16(o+14,true)
  for(let k=0;k<4;k++){joint[4*i+k]=data[o+16+k];weight[4*i+k]=data[o+20+k]}
 }
 g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3,true))
 g.setAttribute('uv',new T.BufferAttribute(uv,2,true));g.setAttribute('garment',new T.BufferAttribute(wear,2))
 g.setAttribute('skinIndex',new T.BufferAttribute(joint,4));g.setAttribute('skinWeight',new T.BufferAttribute(weight,4,true))
 g.setIndex(new T.BufferAttribute(index,1))
 g.boundingSphere=new T.Sphere(new T.Vector3(0,.95,0),1.25);g.boundingBox=new T.Box3(new T.Vector3(-.8,0,-.8),new T.Vector3(.8,2,.8))
 return g
}
// Online the files are on a host of their own (production.cjs sets ZV_HOST).
const loadFile=async url=>{const r=await fetch((globalThis.ZV_HOST||'')+url);if(!r.ok)throw Error('Missing '+url);return new Uint8Array(await r.arrayBuffer())}

export function peopleStock(doc,{renderer=null,load=loadFile,limit=doc.people.length,small=false,material=()=>null}={}){
 const poses=doc.poseLib||=poseLibrary(doc),people=doc.people.map((p,index)=>({...p,index,lib:poses.rigs[p.set],female:p.set==='f'||p.set==='g',layer:-1,state:0,near:null}))
 const size=Math.min(limit,people.length),rows=ROWS[0]+ROWS[1],width=CORNERS*3
 const stats={people:people.length,layers:size,loaded:0,near:0,bytes:0,memory:size*(TAIL+width*rows*8)+poses.texture.image.data.byteLength}
 const flesh=new T.DataArrayTexture(new Uint32Array(renderer?0:width*rows*2*size),width,rows,size)
 flesh.format=T.RGIntegerFormat;flesh.type=T.UnsignedIntType;flesh.internalFormat='RG32UI';flesh.unpackAlignment=4
 const skins=new T.DataArrayTexture(null,SIDE,SIDE,size);skins.colorSpace=T.SRGBColorSpace
 let gl=null,BC7=null,skinTexture,fleshTexture
 // Both arrays are filled layer by layer, which three.js does only for whole mips.
 function open(){
  gl=renderer.getContext();BC7=renderer.extensions.get('EXT_texture_compression_bptc')
  const make=(t,levels,format,w,h,linear)=>{
   const g=gl.createTexture(),A=gl.TEXTURE_2D_ARRAY,P=(k,v)=>gl.texParameteri(A,k,v)
   renderer.state.bindTexture(A,g);gl.texStorage3D(A,levels,format,w,h,size)
   P(gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);P(gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
   P(gl.TEXTURE_MAG_FILTER,linear?gl.LINEAR:gl.NEAREST);P(gl.TEXTURE_MIN_FILTER,linear?gl.LINEAR_MIPMAP_LINEAR:gl.NEAREST)
   const ext=linear&&gl.getExtension('EXT_texture_filter_anisotropic');if(ext)gl.texParameterf(A,ext.TEXTURE_MAX_ANISOTROPY_EXT,4)
   const p=renderer.properties.get(t);p.__webglTexture=g;p.__webglInit=true;t.generateMipmaps=false;t.version=0
   return g
  }
  skinTexture=make(skins,LEVELS,BC7?BC7.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:gl.SRGB8_ALPHA8,SIDE,SIDE,true)
  fleshTexture=make(flesh,1,gl.RG32UI,width,rows,false)
 }
 if(renderer)open()
 function put(layer,corners,picture){
  if(!gl){flesh.image.data.set(corners,layer*corners.length);return}
  const A=gl.TEXTURE_2D_ARRAY
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4)
  renderer.state.bindTexture(A,fleshTexture)
  gl.texSubImage3D(A,0,0,0,layer,width,rows,1,gl.RG_INTEGER,gl.UNSIGNED_INT,corners)
  renderer.state.bindTexture(A,skinTexture)
  let at=0
  for(let m=0;m<LEVELS;m++){
   const s=SIDE>>m,data=picture.subarray(at,at+=block(s))
   if(BC7)gl.compressedTexSubImage3D(A,m,0,0,layer,s,s,1,BC7.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT,data)
   else gl.texSubImage3D(A,m,0,0,layer,s,s,1,gl.RGBA,gl.UNSIGNED_BYTE,decodeBC7(data,s,s))
  }
 }
 // Wishes of this frame: the nearest person without a body goes first.
 const wishes=[],requests=people.map(p=>({p,frame:-1,distance:0,near:false})),ready=[]
 let running=0,layers=0,clock=0,loadingNear=0
 const byDistance=(a,b)=>a.distance-b.distance
 function wish(p,distance,near=false){
  if(p.state===9)return
  // Multiple people can share one outfit. Keep one record per outfit,
  // including when a frame is skipped because all download slots are busy.
  const q=requests[p.index]
  if(q.frame!==clock){
   q.frame=clock;q.distance=distance;q.near=near;wishes.push(q)
  }else{
   if(distance<q.distance)q.distance=distance
   if(near)q.near=true
  }
 }
 async function fetchBody(p){
  p.state=1
  try{
   const b=await load(p.files[0]);stats.bytes+=b.length
   const mid=readMesh(b,0),far=readMesh(b,mid.end),corners=new Uint32Array(width*rows*2)
   lay(mid,corners,0,ROWS[0]);lay(far,corners,ROWS[0],ROWS[1])
   ready.push(()=>{p.layer=layers++;put(p.layer,corners,b.subarray(far.end));p.state=2;stats.loaded++})
  }catch(e){p.state=9;console.error('[people] '+p.id,e)}
 }
 const picture=async(url,w,h)=>{
  const blob=new Blob([await load(url)],{type:'image/webp'})
  stats.bytes+=blob.size
  return createImageBitmap(blob,{...w&&{resizeWidth:w,resizeHeight:h,resizeQuality:'high'},premultiplyAlpha:'none',colorSpaceConversion:'none'})
 }
 async function fetchNear(p){
  loadingNear++;p.near={state:1,used:clock}
  try{
   const [body,colour,normal]=await Promise.all([load(p.files[1]),picture(p.files[2],...small?[1024,512]:[]),picture(p.files[3],...small?[512,256]:[])])
   stats.bytes+=body.length
   const texture=(image,space)=>{
    const t=new T.Texture(image);t.flipY=false;t.colorSpace=space;t.anisotropy=8;t.premultiplyAlpha=false
    t.minFilter=T.LinearMipmapLinearFilter;t.needsUpdate=true;return t
   }
   const map=texture(colour,T.SRGBColorSpace),normalMap=texture(normal,T.NoColorSpace)
   Object.assign(p.near,{state:2,geometry:nearGeometry(body),map,normalMap,material:material(map,normalMap)})
   stats.near++
  }catch(e){p.near={state:9,used:clock};console.error('[people] '+p.id+' near',e)}
  finally{loadingNear--}
 }
 function release(p){
  const n=p.near;p.near=null;stats.near--
  n.geometry.dispose();n.map.dispose();n.normalMap.dispose();n.material?.dispose();n.map.image?.close?.();n.normalMap.image?.close?.()
 }
 // Once per frame, after everybody has said who is wanted.
 function tend(inUse=()=>false){
  clock++
  // One upload in a frame, so that arriving in a full street does not stutter.
  ready.shift()?.()
  if(running<3&&wishes.length){
   if(wishes.length>1)wishes.sort(byDistance)
   let rank=0,held=stats.near+loadingNear
   for(const {p,near:wanted} of wishes){
    // Only the closest bodies are worth 14 MB, whoever else is around.
    const near=wanted&&rank++<NEAR_KEPT-2&&(p.near||held<NEAR_KEPT)
    if(near&&p.near?.state===2)p.near.used=clock
    if(running>=3)continue
    let job=null
    if(p.state===0&&layers+ready.length+running<size)job=fetchBody(p)
    else if(near&&p.state===2&&!p.near){held++;job=fetchNear(p)}
    if(job){running++;job.finally(()=>running--)}
   }
  }
  wishes.length=0
  if(stats.near>=NEAR_KEPT){
   let old=null
   for(const p of people)if(p.near?.state===2&&clock-p.near.used>90&&(!old||p.near.used<old.near.used)&&!inUse(p))old=p
   if(old)release(old)
  }
 }
 return {doc,people,poses,flesh,skins,wish,tend,stats,joints:JOINTS,touch:p=>{if(p.near)p.near.used=clock},busy:()=>running+ready.length,
  has:p=>p.state===2,full:()=>layers>=size}
}
export const parsePeople=data=>{
 const doc=data.find?.(r=>r.kind==='people')||data
 if(!doc.people?.length)throw Error('No street people in rigs data')
 return doc
}
export {unpack}
