import {zones} from './atlas-zone-data.js'
import {inflate} from './gzip.js'

// Every 128 m square indexes the pages used by both tile LODs and their instances.
// Shared pages are fetched once. Prioritize along the route and on both sides of
// a boundary, including the destination of a jump without covering the gap.
export function pageOrder(x,z,vx=0,vz=0){
 if(!(Math.max(Math.abs(x),Math.abs(z))<=10000)){x=134;z=-288}
 const rank=new Float32Array(zones.packs.length).fill(Infinity)
 const lead=Math.hypot(vx,vz)>120?0:4
 const visit=(x,z,r,penalty)=>{
  for(let i=Math.floor((x-r)/128);i<=Math.floor((x+r)/128);i++){
   const dx=Math.max(0,x-(i+1)*128,i*128-x)
   for(let j=Math.floor((z-r)/128);j<=Math.floor((z+r)/128);j++){
    let bits=zones.cells[i*65536+j]|0
    if(!bits)continue
    const dz=Math.max(0,z-(j+1)*128,j*128-z),d=dx*dx+dz*dz+penalty
    while(bits){
     const k=31-Math.clz32(bits&-bits)
     if(d<rank[k])rank[k]=d
     bits&=bits-1
    }
   }
  }
 }
 visit(x,z,720,0)
 if(lead&&(vx*vx+vz*vz)>1)visit(x+lead*vx,z+lead*vz,180,96*96)
 for(let p=0;p<rank.length;p++)if(zones.horizon&(1<<p))rank[p]=Math.min(rank[p],256*256)
 return Array.from(rank.keys()).sort((i,j)=>rank[i]-rank[j]||i-j)
}

export function zoneSource(city,desk,position,count){
 if(!desk?.bring||!globalThis.ZV_HOST||city.v!==zones.city)return null
 const packs=typeof __PAINT__==='undefined'?null:__PAINT__?.packs
 const url=name=>packs?.[name]?.[0]||globalThis.ZV_HOST+'/w/'+name
 async function read([name,bytes],expected){
  bytes=packs?.[name]?.[1]??bytes
  const raw=await desk.bring(url(name),{bytes})
  const data=new Uint8Array(await inflate(raw))
  if(data.byteLength!==expected)throw Error('Short texture pack '+name)
  count(bytes)
  return data
 }
 // The file desk only retains compressed bytes. It coalesces any immediate demand.
 function ahead(list,lanes=1){desk.ahead?.(list.map(([name])=>url(name)),{lanes,priority:'low'}).catch(()=>{})}
 return {position,read,ahead}
}

// The same scan layer files are used by the labs and as a fallback after a
// failed transfer. The live town requests level 2 in groups of eight.
export function scanLoader(source,load){
 const groups=new Map(),stride=256*256*2+128*128
 // Start the shared scan packs and atlas pairs during the material-table
 // fetch. Even the compact profile needs all of them. Only compressed
 // bytes occupy the desk until a decoder actually requests that page.
 if(source.ahead){
  source.ahead(zones.scans,2)
  if(source.position)source.ahead(pageOrder(...source.position).map(p=>zones.packs[p][0]),2)
 }
 return (k,level)=>{
  const file='l'+String(k).padStart(2,'0')+'.m'+level+'.bin'
  if(level!==2)return load(file)
  const group=k>>3,row=zones.scans[group]
  let item=groups.get(group)
  if(!item){
   item={job:source.read(row,row[2]),left:row[2]/stride}
   groups.set(group,item)
  }
  if(!--item.left)groups.delete(group)
  const offset=(k&7)*stride
  return item.job.then(d=>d.subarray(offset,offset+stride),()=>load(file))
 }
}

export function matchingZones(doc,source){
 return source&&doc.hash===zones.library&&doc.atlas?.pages===zones.packs.length
}

// Keep full compressed BC7 pages intact. The GPU has a single base level for
// the entire array, so never switch it while any layer is missing. The city
// centre alone references all 22 pages through the highly shared kit library.
export function zoneStream(source,half,load,put,commit){
 const pending=[],count=zones.packs.length,lanes=half?2:(globalThis.navigator?.deviceMemory||4)>=6?8:4
 const small=512*512,pairSize=small+1024*1024,fullSize=2048*2048
 const todo=zones.packs.flatMap(([pair,full],p)=>half?[{p,k:0,file:pair}]:[{p,k:0,file:pair},{p,k:1,file:full}])
 const left=[count,count],order=new Uint8Array(count)
 let active=0,closed=false,cell='',base=3
 function focus(x,z,vx=0,vz=0){
  if(!todo.length||!Number.isFinite(x)||!Number.isFinite(z))return
  const key=Math.floor(x/32)+','+Math.floor(z/32)+','+Math.round(vx/8)+','+Math.round(vz/8)
  if(key===cell)return
  cell=key
  pageOrder(x,z,vx,vz).forEach((p,i)=>order[p]=i)
  todo.sort((a,b)=>a.k-b.k||order[a.p]-order[b.p])
 }
 function close(){closed=true;pending.length=todo.length=0}
 function fail(e){if(!closed)console.error('[materials] zone',e);close()}
 async function get({p,k,file}){
  try{
   const d=await source.read(file,k?fullSize:pairSize)
   return k?[d]:[d.subarray(0,small),d.subarray(small)]
  }catch{
   const part=m=>load('a'+String(p).padStart(2,'0')+'.m'+m+'.bin')
   return Promise.all(k?[part(0)]:[part(2),part(1)])
  }
 }
 function fill(){
  while(!closed&&todo.length&&active+pending.length<lanes){
   const item=todo.shift()
   active++
   get(item).then(data=>{
    active--
    if(!closed)pending.push({...item,data})
   },fail)
  }
 }
 function step(bytes,oversize){
  if(closed)return false
  let changed=false
  try{
   while(pending.length){
    const {k,p,data}=pending[0],size=k?fullSize:pairSize
    if(bytes<size&&(!oversize||changed))break
    pending.shift()
    for(let i=0;i<data.length;i++){
     const m=k?0:2-i
     if(data[i].byteLength!==(2048>>m)**2)throw Error('Incomplete atlas page '+p)
     put(m-half,p,1,data[i])
    }
    bytes-=size;changed=true
    left[k]--
    if(!left[0]&&base===3){base=1;commit(1-half,1)}
    if(!left[0]&&!left[1]&&base===1){base=0;commit(0,0)}
   }
  }catch(e){fail(e)}
  fill()
  return changed
 }
 focus(...source.position)
 fill()
 // Keep compressed bytes moving while the GPU drains decoded pages.
 // Both queues share the file desk, which coalesces direct requests.
 if(!half)source.ahead?.(todo.filter(row=>row.k===1).map(row=>row.file),2)
 return {focus,step,close,busy:()=>closed?0:active+pending.length}
}
