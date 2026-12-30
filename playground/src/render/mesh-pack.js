// The smaller files of mesh-pack.mjs in the browser: ?pack=1 takes them, ?pack=0 does not,
// without either the constant decides. The usual files stay listed as `plain` and are fetched
// when a small one does not arrive, cannot be unpacked or the browser has no decoder.
//
//   const packs=meshPack(desk)
//   packs.use(window.WORLD)      puts the small files in the places of the usual ones
//   await packs.open(s)          the bytes of the original file, null: take the usual way
//
// Two kinds come out of the gzip: GLBs with EXT_meshopt_compression, which GLTFLoader reads
// with the MeshoptDecoder of three (kit.js, player.js), and the container of
// mesh-pack-codec.js, which becomes the original file again, byte for byte, in a worker.
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {unpackBytes} from './mesh-pack-codec.js'
import {inflate,nativeInflate} from './gzip.js'
export const PACKED=true
export {MeshoptDecoder}

// Keep workers across short gaps between downloads. A one-off conversion
// has no next file and releases its worker immediately.
// One network batch is independent of the main thread until every GLB is ready.
// Limit the number of concurrent streams inside a worker as well.
async function expandBatch({data,rows},inflateFile,unpackFile){
 const result=new Array(rows.length)
 let cursor=0
 async function decode(){
  while(cursor<rows.length){
   const i=cursor++,[offset,n,packed]=rows[i]
   const raw=await inflateFile(data.slice(offset,offset+n))
   result[i]=packed?unpackFile(raw):raw
  }
 }
 await Promise.all([decode(),decode(),decode()])
 return result
}
function workshop(count=2,unpack=true,more=null,batch=false){
 const line=[],free=[];let alive=0,refused=false,idle=0
 const code=()=>batch?'const expand='+expandBatch+';const unpack='+unpackBytes+';const inflate='+nativeInflate+';onmessage=async e=>{try{const list=await expand(e.data,inflate,unpack);postMessage(list,list)}catch(x){postMessage(String(x))}}':'const unpack='+(unpack?unpackBytes:'b=>b')+';const inflate='+nativeInflate+';const more='+(more||'b=>[b,[b]]')+';onmessage=async e=>{try{postMessage(...more(unpack(await inflate(e.data))))}catch(x){postMessage(String(x))}}'
 function open(){
  const url=URL.createObjectURL(new Blob([code()],{type:'text/javascript'}))
  try{const w=new Worker(url);alive++;return w}finally{URL.revokeObjectURL(url)}
 }
 const close=w=>{w.terminate();alive--}
 const release=()=>{idle=0;for(const w of free.splice(0))close(w)}
 function next(){
  if(idle){clearTimeout(idle);idle=0}
  while(!refused&&line.length&&(free.length||alive<count)){
   let w;try{w=free.pop()||open()}catch{refused=true;break}
   const job=line.shift()
   w.onmessage=e=>{
    // Do not pin the previous request or its compressed bytes during idle time.
    w.onmessage=w.onmessageerror=w.onerror=null
    // Some engines expose gzip on the page but not in dedicated workers.
    if(e.data==='gzip-unavailable'){close(w);refused=true;job.no(Error(e.data));next();return}
    if(typeof e.data==='string')job.no(Error(e.data));else job.ok(e.data)
    free.push(w);next()
   }
   w.onmessageerror=w.onerror=e=>{e.preventDefault?.();close(w);refused=true;job.no(Error(e.message||'Worker failed'));next()}
   try{w.postMessage(job.bytes)}catch(e){close(w);refused=true;job.no(e)}
  }
  if(refused)for(const job of line.splice(0))job.no(Error('No worker'))
  if(free.length){
   if(more||refused)release()
   else idle=setTimeout(release,1200)
  }
 }
 const here=async bytes=>batch?expandBatch(bytes,inflate,unpackBytes):unpack?unpackBytes(await inflate(bytes)):inflate(bytes)
 return bytes=>refused||typeof Worker==='undefined'?here(bytes):new Promise((ok,no)=>{line.push({bytes,ok,no});next()}).catch(error=>{if(refused)return here(bytes);throw error})
}
// The page's own thread unzips what it is asked to unzip, and the first picture waits for it.
let unzip=null
export const gunzip=bytes=>(unzip??=workshop(3,false))(bytes)
const needsDecoder=bytes=>{
 const v=new DataView(bytes);if(bytes.byteLength<20||v.getUint32(0,true)!==0x46546c67)return false
 return new TextDecoder().decode(new Uint8Array(bytes,20,v.getUint32(12,true))).includes('"EXT_meshopt_compression"')
}
export function meshPack(desk,query=new URLSearchParams(globalThis.location?.search||'')){
 const on=query.has('pack')?query.get('pack')!=='0':PACKED
 const state={on,files:0,bytes:0,failed:[]};let work=null,batches=null
 const grouped=typeof Worker==='function'&&(globalThis.navigator?.deviceMemory||8)>=6&&
   (globalThis.navigator?.hardwareConcurrency||4)>=6
 // For the console and for QA: how many small files came and which did not.
 if(on)globalThis.meshPack=state
 function use(bundle){
  const packed=bundle?.packed;if(!packed)return
  bundle.packed=null;if(!on)return
  const swap=(into,from)=>{for(const [k,s] of Object.entries(from))if(s?.url&&into?.[k])into[k]={...s,plain:into[k]}}
  const {kit={},...rest}=packed;swap(bundle.kit,kit);swap(bundle,rest)
  for(const group of bundle.kitBundles||[]){
   if(grouped)group.decode=group.rows.map(([key,start,len])=>[start,len,!!bundle.kit[key]?.plain])
   for(const [key,start,len] of group.rows){
    const item=bundle.kit[key]
    if(item?.url&&item.bytes===len){item.batch=group;item.offset=start}
   }
  }
  delete bundle.kitBundles
 }
 // more: text of a function for the worker, bytes => [answer, what to hand over].
 async function open(s,more){
  if(!s?.plain&&!s?.batch)return null
  try{
   let body
   if(s.batch){
    const g=s.batch
    // Three attempts with time for the size. Giving a batch up after 15 s made a slow line
    // load every model of it once more, one by one.
    g.pending??=desk.bring(g.url,{bytes:g.bytes}).catch(()=>null)
    const data=await g.pending
    if(data&&g.decode&&!more){
    g.expanded??=(batches??=workshop(2,true,null,true))({data,rows:g.decode}).catch(()=>null)
    const list=await g.expanded,i=g.decode.findIndex(([offset])=>offset===s.offset)
    const bytes=list?.[i]
    if(bytes){
     list[i]=null
     delete s.batch
     if(s.plain){
      if(needsDecoder(bytes)){if(!MeshoptDecoder.supported)throw Error('No meshopt decoder');await MeshoptDecoder.ready}
      state.files++;state.bytes+=s.bytes
     }
     return bytes
    }
   }
   if(data)body=data.slice(s.offset,s.offset+s.bytes)
    delete s.batch
    if(!s.plain)return body?await gunzip(body):null
   }
   if(!body)body=await desk.bring(s.url,{bytes:s.bytes})
   const size=body.byteLength,bytes=await (more?workshop(1,true,more):work??=workshop())(body)
   if(!more&&needsDecoder(bytes)){if(!MeshoptDecoder.supported)throw Error('No meshopt decoder');await MeshoptDecoder.ready}
   state.files++;state.bytes+=size
   return bytes
  }catch(error){state.failed.push(s.url);console.warn('[pack] the usual file instead of',s.url,error);return null}
 }
 return {use,open,state}
}
