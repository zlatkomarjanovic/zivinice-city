// Decoded pictures leave the memory of the page once they are on the graphics card.
//
// three.js keeps the picture of every texture for as long as the texture lives. The town
// has about 1 GB of them, as pixels, next to the same pixels on the card. They are only
// needed again when the graphics context was lost, or when somebody uploads them a second
// time. So the compressed form is kept instead: the address of the file, the bytes from
// the model, or a PNG that a worker makes of a drawn sign.
//
//   const store=pictureStore(renderer,scene)
//   origin.set(picture,load)    load() gives a promise of the same picture again
//   store.tidy()                looks for uploaded pictures and releases them one by one
//   store.stats                 {released,MB,kept,again}
//
// The place of the picture is taken by a canvas of 32 by 32 pixels that reports the old
// size: three asks for width and height, and street-building-build.js draws a scan small
// to measure its colour. dataReady is the switch that three itself asks before it reads
// pixels: false means that the storage is made and the picture follows.
// A canvas that its module still holds and draws again comes back by itself.
//
// Number fields (the baked daylight, the tree atlas, generated paving) go the same way when
// they have a megabyte or more: they stay as deflated bytes outside of the page's memory.
//
// Some modules drop their pixels themselves after the upload (tree-cards.js). Then nothing is
// left for a lost graphics context: bushes came back as black sheets. The store takes these
// over too. Bitmaps are found through origin, number fields must be shown to it before
// their upload:   store.guard(textures)
//   store.naked()               textures that would stay empty after a lost context
const WORKER=`const c=new OffscreenCanvas(1,1),x=c.getContext('bitmaprenderer');let job=Promise.resolve()
onmessage=({data:[id,b]})=>{job=job.then(async()=>{try{c.width=b.width;c.height=b.height;x.transferFromImageBitmap(b);postMessage([id,await c.convertToBlob({type:'image/png'})])}catch{postMessage([id,null])}})}`
import {unread} from './lazy-picture.js'
const MB=1048576
// Where a decoded picture came from. Filled by those who decode (app.js, kit.js).
export const origin=new WeakMap()
// Deflate a large array in a worker, and the way back. The browser packs in the thread that
// writes: on the page the tree atlas took 6.8 s of a busy start.
const PACKER=`const jobs=new Map()
onmessage=async({data:[id,part]})=>{let j=jobs.get(id);if(!j){const p=new CompressionStream('deflate-raw');jobs.set(id,j={w:p.writable.getWriter(),out:new Response(p.readable).blob()})}
 if(part){j.w.write(part).catch(()=>{});return}
 jobs.delete(id);try{await j.w.close();postMessage([id,await j.out])}catch{postMessage([id,null])}}`
let packer=null,packs=0
const packing=new Map()
function away(){
 if(packer!==null||typeof Worker==='undefined'||typeof document==='undefined')return packer
 try{
  const url=URL.createObjectURL(new Blob([PACKER],{type:'text/javascript'}))
  packer=new Worker(url);URL.revokeObjectURL(url)
  packer.onmessage=({data:[id,blob]})=>{packing.get(id)?.(blob);packing.delete(id)}
  packer.onerror=()=>{packer=false;for(const f of packing.values())f(null);packing.clear()}
 }catch{packer=false}
 return packer
}
export async function squeeze(data,pause){
 const worker=away()
 if(worker){
  const id=++packs,b=new Uint8Array(data.buffer,data.byteOffset,data.byteLength),done=new Promise(ok=>packing.set(id,ok))
  for(let at=0;at<b.length;at+=1<<18){const part=b.slice(at,at+(1<<18));worker.postMessage([id,part],[part.buffer]);await pause(0)}
  worker.postMessage([id,null])
  const blob=await done;if(blob)return blob
  throw Error('The packer did not answer')
 }
 const pipe=new CompressionStream('deflate-raw'),out=new Response(pipe.readable).blob(),w=pipe.writable.getWriter(),b=new Uint8Array(data.buffer,data.byteOffset,data.byteLength)
 for(let at=0;at<b.length;at+=1<<18){await w.write(b.slice(at,at+(1<<18)));await pause(0)}
 await w.close();return out
}
export async function unfold(blob,Kind){return new Kind(await new Response(blob.stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())}
export function pictureStore(renderer,scene,{least=64*64,heavy=1<<20,pause=ms=>new Promise(r=>setTimeout(r,ms))}={}){
 const gone=new WeakMap(),failed=new WeakSet(),since=new WeakMap(),spare=new WeakMap()
 const stats={released:0,MB:0,kept:0,again:0,asleep:0}
 let worker=null,ids=0,busy=false,guarding=null
 const asked=new Map()
 function pack(bitmap){
  if(!worker){
   const url=URL.createObjectURL(new Blob([WORKER],{type:'text/javascript'}))
   worker=new Worker(url);URL.revokeObjectURL(url)
   worker.onmessage=({data:[id,blob]})=>{asked.get(id)?.(blob);asked.delete(id)}
   worker.onerror=()=>{for(const f of asked.values())f(null);asked.clear()}
  }
  return new Promise(ok=>{const id=++ids;asked.set(id,ok);worker.postMessage([id,bitmap],[bitmap])})
 }
 // Everything that is drawn with this source, also through another view of it.
 // live: something that can be drawn uses it. Objects on no layer are in the tiles (identity.js).
 function* materials(f){
  let live=true
  const see=t=>{if(t?.isTexture&&!t.isRenderTargetTexture&&t.source)f(t,live)}
  const done=new Set(),hidden=[]
  const look=o=>{
   for(const m of Array.isArray(o.material)?o.material:[o.material]){
    if(!m||done.has(m))continue
    done.add(m)
    for(const k in m)see(m[k])
    const u=renderer.properties.get(m).uniforms||m.uniforms
    if(u)for(const k in u){const v=u[k]?.value;if(Array.isArray(v)&&v.length<33)v.forEach(see);else see(v)}
   }
  }
  const stack=[scene]
  while(stack.length){
   const o=stack.pop()
   if(o.layers.mask===0)hidden.push(o);else look(o)
   for(const child of o.children)stack.push(child)
   yield
  }
  see(scene.environment);see(scene.background)
  live=false;for(const o of hidden){look(o);yield}
 }
 function each(f){for(const _ of materials(f)){}}
 async function collect(f){
  let at=performance.now(),n=0
  for(const _ of materials(f))if(++n%64===0&&performance.now()-at>=1.4){await pause(8);at=performance.now()}
 }
 const uploaded=s=>renderer.properties.get(s).__version===s.version
 const picture=i=>typeof ImageBitmap!=='undefined'&&i instanceof ImageBitmap?1:typeof HTMLCanvasElement!=='undefined'&&i instanceof HTMLCanvasElement?2:ArrayBuffer.isView(i?.data)&&i.data.byteLength>=heavy?3:0
 const bytes=(i,kind)=>kind===3?i.data.byteLength:i.width*i.height*4
 const chained=t=>t.mipmaps?.length>1
 const closed=i=>picture(i)===1&&!i.width
 // Its owner dropped it: a closed bitmap, or a field without numbers.
 const dropped=t=>chained(t)?closed(t.mipmaps[0]):closed(t.source.data)||t.source.data?.data===null
 function small(image){
  const c=document.createElement('canvas');c.width=c.height=32
  if(!image.width)return c
  const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(image,0,0,32,32)
  const {width,height}=image
  Object.defineProperties(c,{width:{value:width},height:{value:height}})
  return c
 }
 // A row of pictures, one for every mip.
 function releaseChain(texture,views){
  const {source,mipmaps}=texture,n=mipmaps.length,loads=mipmaps.map(m=>origin.get(m))
  const again=()=>Promise.all(loads.map(load=>load().then(b=>{origin.set(b,load);return b})))
  const size=mipmaps.reduce((sum,m)=>sum+m.width*m.height*4/MB,0)
  // three takes the size of the storage from the first one and reads no pixels.
  const stand=mipmaps.map((m,i)=>({width:m.width||1<<n-1-i,height:m.height||1<<n-1-i}))
  for(const m of mipmaps)m.close()
  release(source,again,{size,put:levels=>{for(const t of views)t.mipmaps=levels;return levels[0]}})
  for(const t of views)t.mipmaps=stand
 }
 function release(source,load,chain=null){
  const image=source.data,kind=picture(image)||3,entry={load,canvas:kind===2?new WeakRef(image):kind===3&&image.data?new WeakRef(image.data):null,waiting:null}
  const size=chain?chain.size:image.data===null?0:bytes(image,kind)/MB
  source.data=kind===3?{...image,data:null}:small(image)
  if(kind===1&&!chain)image.close()
  gone.set(source,entry);stats.released++;stats.MB+=size
  const back=data=>{
   delete source.dataReady;delete source.needsUpdate;source.dataReady=true
   source.data=chain?chain.put(data):data;gone.delete(source);stats.released--;stats.MB-=size
  }
  Object.defineProperty(source,'dataReady',{configurable:true,set(){},get(){
   // three has made the storage and wants the pixels.
   // The canvas or field that its module still holds is the one it will draw on again.
   const own=entry.canvas?.deref()
   entry.waiting??=(own?Promise.resolve(kind===3?{...source.data,data:own}:own):load()).then(data=>{
    if(gone.get(source)!==entry)return
    if(!data)throw Error('empty picture')
    back(data);stats.again++
    // Views with another sampler have storage of their own. After dispose each of them
    // is filled again, not only the first one that is drawn.
    const views=[];each(t=>{if(t.source===source&&!views.includes(t))views.push(t)})
    for(const t of views)t.dispose()
    for(const t of views)t.needsUpdate=true
    // These uploads are not drawings of its owner: it may be given away again.
    since.set(source,source.version-1)
    if(kind===1&&!chain)origin.set(data,load)
   }).catch(error=>{entry.waiting=null;console.warn('[startup] picture could not be loaded again',error?.message||error)})
   return false
  }})
  // The module that drew the canvas has drawn something new on it.
  Object.defineProperty(source,'needsUpdate',{configurable:true,set(value){
   if(value!==true)return
   const canvas=entry.canvas?.deref()
   if(canvas){back(kind===3?{...source.data,data:canvas}:canvas);failed.add(source)}
   source.version++
  }})
 }
 async function tidy(canPack=()=>true){
  if(busy)return stats
  busy=true
  try{
   await guarding
   const sources=new Set(),used=new Set()
   const chains=new Map()
   await collect((t,live)=>{
    if(live)used.add(t.source)
    if(t.isVideoTexture||t.layerUpdates?.size)return
    if(chained(t)){
     let views=chains.get(t.source)
     if(!views)chains.set(t.source,views=new Set())
     views.add(t)
    }else sources.add(t.source)
   })
   for(const [s,views] of chains){
    const t=views.values().next().value
    if(!gone.has(s)&&uploaded(s)&&t.mipmaps.every(m=>picture(m)===1&&origin.has(m))){releaseChain(t,views);await pause(12)}
   }
   stats.kept=0
   // First what its owner has dropped already: it could not come back until then.
   for(const s of sources)if(!unread(s)&&!gone.has(s)&&uploaded(s)){
    const load=closed(s.data)?origin.get(s.data):s.data?.data===null&&spare.get(s)
    if(load)release(s,load)
   }
   for(const s of sources){
    // Looking at a picture that nobody has needed yet would paint it (lazy-picture.js).
    if(unread(s))continue
    const i=s.data,kind=picture(i)
    if(!kind||gone.has(s)||failed.has(s)||i.isConnected||bytes(i,kind)<least*4)continue
    // Drawn more than twice: a clock, a map, a counter. It stays.
    const drawn=s.version-(since.get(s)||0)
    // Never on the card, and only on objects that the tiles replaced: nobody will miss it.
    const asleep=!uploaded(s)&&!used.has(s)
    if(!uploaded(s)&&!asleep||drawn>3&&kind===2||drawn>1&&kind===3){stats.kept+=bytes(i,kind)/MB;continue}
    let load=origin.get(i)
    // Bitmap copies and PNG readback compete with the next frame on the GPU.
    // Keep releasing reloadable textures when the player resumes.
    if(!load&&!canPack())continue
    if(!load&&kind===3){
     const version=s.version,data=i.data,Kind=data.constructor,blob=await squeeze(data,pause).catch(()=>null)
     if(!blob){failed.add(s);continue}
     if(s.version!==version||s.data!==i||i.data!==data)continue
     const {data:_,...rest}=i
     load=async()=>({...rest,data:await unfold(blob,Kind)})
    }else if(!load){
     const version=s.version,blob=await createImageBitmap(i,{premultiplyAlpha:'none',colorSpaceConversion:'none'}).then(pack).catch(()=>null)
     if(!blob){failed.add(s);continue}
     // Somebody drew on it in the meantime.
     if(s.version!==version||s.data!==i)continue
     load=async()=>{
      const b=await createImageBitmap(blob,{premultiplyAlpha:'none',colorSpaceConversion:'none'})
      if(kind===1)return b
      const c=document.createElement('canvas');c.width=b.width;c.height=b.height
      c.getContext('2d',{willReadFrequently:true}).drawImage(b,0,0);b.close();return c
     }
    }
    if(asleep)stats.asleep++
    release(s,load);await pause(12)
   }
  }finally{
   // Both helpers go home when nothing waits, the next round opens them again.
   if(!asked.size&&worker){worker.terminate();worker=null}
   if(!packing.size&&packer){packer.terminate();packer=null}
   busy=false}
  return stats
 }
 // For fields whose owner forgets them at the upload. Takes hold of them at once and packs
 // them bit by bit while the programs link.
 function guard(textures){return guarding=hold(textures)}
 async function hold(textures){
  const list=[];for(const t of textures)if(picture(t.source?.data)===3&&!spare.has(t.source))list.push([t.source,t.source.data,t.source.data.data])
  for(const [s,i,data] of list){
   const Kind=data.constructor,{data:_,...rest}=i,blob=await squeeze(data,pause).catch(()=>null)
   if(blob)spare.set(s,async()=>({...rest,data:await unfold(blob,Kind)}))
  }
 }
 function naked(){
  const out=new Set()
  each(t=>{if(!unread(t.source)&&dropped(t)&&!gone.has(t.source)&&uploaded(t.source))out.add(t.name||t.constructor.name+' '+(t.source.data?.width||'')+(chained(t)?' chain of '+t.mipmaps.length:''))})
  return [...out]
 }
 return {tidy,guard,naked,stats,released:t=>gone.has(t.source)}
}
