// Convert the classic city material table directly to core glTF 2.0. No atlas,
// external URIs, custom shaders or WebP extensions are required by the reader.
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import sharp from 'sharp'

const wrap={repeat:10497,mirror:33648,clamp:33071}
const clamp=x=>Math.max(0,Math.min(1,x))
const srgb=x=>x<=0.0031308?12.92*x:1.055*x**(1/2.4)-0.055
const linearToSrgb=Uint8Array.from({length:256},(_,i)=>Math.round(255*srgb(i/255)))
const excluded=/^(fff35461833d124e|b357eba1d2b4669a)/
const fileKey=t=>t.file.split('/').at(-1)

// Two photographic overlays do not travel with the public project. Use the
// underlying plaster and cast bronze from culture.js and city-memorial.js.
function portable(m,textures){
 const image=m.map!=null&&fileKey(textures[m.map])
 if(!excluded.test(image))return m
 if(image.startsWith('fff354'))return {...m,map:null,color:[0.552011,0.552011,0.47932]}
 const noise=textures.findIndex(t=>t.name==='city-memorial:canvas map'&&t.data==='Uint8Array')
 return {...m,map:null,bumpMap:null,color:[.116971,.107023,.102242],roughness:.62,
  metalness:.64,roughnessMap:noise<0?null:noise}
}

function mapping(m,key,flip){
 const [sx,sy,tx,ty]=m.transforms?.[key]??[...(m.repeat??[1,1]),...(m.offset??[0,0])]
 const c=Math.cos(m.rotation||0),s=Math.sin(m.rotation||0)
 return (u,v)=>[sx*(c*u+s*v)+tx,(flip?1:0)+(flip?-1:1)*(sy*(c*v-s*u)+ty)]
}

async function encode(file,{invertGreen,flipPixels,convertColor,bump,maxTextureSize}){
 const bytes=await readFile(file)
 const original=sharp(bytes)
 const {width,height,format,hasAlpha}=await original.metadata()
 const resize=Math.max(width,height)>maxTextureSize
 const jpeg=format==='jpeg'&&!hasAlpha
 if(!invertGreen&&!flipPixels&&!convertColor&&!resize&&!bump&&(jpeg||format==='png'))
  return [bytes,jpeg?'image/jpeg':'image/png']
 if(resize)original.resize(maxTextureSize,maxTextureSize,{fit:'inside',withoutEnlargement:true})
 if(flipPixels)original.flip()
 if(bump||invertGreen||convertColor){
  const {data,info}=await original.toColourspace('srgb').ensureAlpha().raw().toBuffer({resolveWithObject:true})
  const {width:w,height:h}=info
  if(bump){
   const z=(x,y)=>data[((y+h)%h*w+(x+w)%w)*4]
   const rgb=Buffer.alloc(w*h*3)
   for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++){
    const dx=bump*w*(z(x-1,y)-z(x+1,y))/510,dy=bump*h*(z(x,y-1)-z(x,y+1))/510
    const k=127.5/Math.hypot(dx,dy,1)
    rgb[i++]=Math.round(127.5+k*dx)
    rgb[i++]=Math.round(127.5+k*dy)
    rgb[i++]=Math.round(127.5+k)
   }
   return [await sharp(rgb,{raw:{width:w,height:h,channels:3}}).png().toBuffer(),'image/png']
  }
  for(let i=0;i<data.length;i+=4){
   if(invertGreen)data[i+1]=255-data[i+1]
   if(convertColor)for(let c=0;c<3;c++)data[i+c]=linearToSrgb[data[i+c]]
  }
  const converted=sharp(data,{raw:{width:w,height:h,channels:4}})
  if(!hasAlpha)converted.removeAlpha()
  return [await converted.png().toBuffer(),'image/png']
 }
 if(jpeg)return [await original.jpeg({quality:96,chromaSubsampling:'4:4:4'}).toBuffer(),'image/jpeg']
 return [await original.png().toBuffer(),'image/png']
}

// Shared CPU image cache, per-document texture indices. addImage receives bytes,
// MIME type, wrapS, wrapT and a content/sampler key. It returns a texture index.
export function createMaterials(scene,rawDir,{maxTextureSize=Infinity}={}){
 const {textures,materials}=scene,cache=new Map()
 return async function getMaterial(id,addImage){
  const m=portable(materials[id],textures)
  const name=(m.key||m.name||m.family||'material-'+id).split('/').at(-1)
  const pbr={baseColorFactor:[...(m.color??[1,1,1]).map(clamp),clamp(m.opacity??1)],
   roughnessFactor:clamp(m.roughness??1),metallicFactor:clamp(m.metalness??0)}
  const material={name,pbrMetallicRoughness:pbr,doubleSided:m.side!=='front'}
  if(m.alphaTest>0){material.alphaMode='MASK';material.alphaCutoff=clamp(m.alphaTest)}
  else if(m.transparent||m.opacity<1)material.alphaMode='BLEND'
  if(m.emissive?.some(x=>x>0))material.emissiveFactor=m.emissive.map(x=>clamp(x*(m.emissiveIntensity??1)))
  const result={material,uv:(u,v)=>[u,v]}
  const flips=[]
  async function slot(key){
   const tex=textures[m[key]]
   if(!tex||excluded.test(fileKey(tex)))throw Error('Missing or restricted texture for '+name+' '+key)
   const secondary=!!m.transforms?.[key]&&!m.channels?.[key]
   const channel=secondary?1:(m.channels?.[key]??0)
   if(flips[channel]===undefined){
    flips[channel]=!!tex.flip
    result[channel?'uv1':'uv']=mapping(m,key,tex.flip)
    if(secondary)result.uv1FromPrimary=true
   }
   const flipPixels=flips[channel]!==!!tex.flip
   // Reflect the tangent-space Y component when the exported UV frame is reflected.
   const invertGreen=key==='normalMap'&&flips[channel]
   const convertColor=(key==='map'||key==='emissiveMap')&&tex.srgb===false
   const bump=key==='bumpMap'?(m.bumpScale??1):0
   const options={invertGreen,flipPixels,convertColor,bump,maxTextureSize}
   const imageKey=[fileKey(tex),+invertGreen,+flipPixels,+convertColor,bump,maxTextureSize].join(':')
   if(!cache.has(imageKey))cache.set(imageKey,encode(resolve(rawDir,tex.file),options))
   const [buf,mime]=await cache.get(imageKey)
   const [ws,wt]=(tex.wrap??['repeat','repeat']).map(k=>wrap[k]??10497)
   const index=await addImage(buf,mime,ws,wt,imageKey+':'+ws+':'+wt)
   return channel?{index,texCoord:channel}:{index}
  }
  if(m.map!=null)pbr.baseColorTexture=await slot('map')
  if(m.normalMap!=null)material.normalTexture={...await slot('normalMap'),scale:m.normalScale?.[0]??1}
  else if(m.bumpMap!=null&&m.bumpScale!==0)material.normalTexture=await slot('bumpMap')
  if(m.metalnessMap!=null&&m.metalnessMap!==m.roughnessMap)throw Error('Expected shared ORM map for '+name)
  if(m.roughnessMap!=null)pbr.metallicRoughnessTexture=await slot('roughnessMap')
  if(m.aoMap!=null)material.occlusionTexture={...await slot('aoMap'),strength:clamp(m.aoMapIntensity??1)}
  if(m.emissiveMap!=null)material.emissiveTexture=await slot('emissiveMap')
  return result
 }
}
