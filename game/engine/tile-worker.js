// Fetches, unzips and decodes one tile and hands back buffers that go to the
// graphics card as they are. Runs in a worker; city.js falls back to calling
// unpack() on the main thread when a browser refuses workers.
//   in   {id,url} or {id,bytes}, {abort:id}, with edits for edit-tile.js where something was changed
//   out  {id,state:'decoding'}, then {id,tile} or {id,error,status}
import {lotSeam,bankSeam} from './lot-seam.js'
import {churchCut} from './church-cut.js'
import {seatPartyEaves} from './party-eaves.js'
import {seatCrossRoof,seatWingTrim,fitWingPeaks} from './cross-roof.js'
import {seatCourtRoof} from './court-seat.js'
import {retireTitaPanels} from './tita-panels.js'
import {streetSeams} from './street-seams.js'
import {clearHallApproach,liftBosanskaRails} from './civic-clearance.js'
import {retireBingoBasement} from './bingo-deck.js'
import {clearPerimeter} from '../m18-clearance.js'
import {decodeTile,ROW,ROW_FULL} from './format.js'
import {swapHouses,retireParts} from './house-parts.js'
import {editTile} from './edit-tile.js'
import {solidOf} from '../parkour-tile.js'
import {inflate} from './gzip.js'
export {inflate}
const CELLS=16

const empty=()=>{const b=new Float32Array(CELLS*6);for(let c=0;c<CELLS;c++)b.set([1e9,1e9,1e9,-1e9,-1e9,-1e9],c*6);return b}
// Flat arrays instead of the JSON objects: the main thread culls every frame
// and must not chase pointers. Neighbouring ranges of one cell become one.
//   part  Uint32 x 2 per range: first index, count
//   flag  Uint8 x 4 per range: cell, small, two sided, casts a shadow
//   list  one entry per class: [cls, first range, end range, cell mask, casts]
export function layout(head,vertex){
 const parts=head.parts.map(p=>({cls:p.cls||0,cell:p.cell||0,small:p.small&&p.cls!==3?1:0,two:p.two?1:0,cast:p.cast===false||p.cast===0?0:1,i0:p.i0,ni:p.ni,box:p.box})).filter(p=>p.ni>0)
 parts.sort((a,b)=>a.cls-b.cls||a.two-b.two||a.cell-b.cell||a.small-b.small||a.i0-b.i0)
 const out=[],cells=empty(),box=[1e9,1e9,1e9,-1e9,-1e9,-1e9],list=[]
 let whole=null
 for(const p of parts){
  // A file without boxes is still drawn, only culled as one piece.
  const b=p.box||(whole??=measure(head,vertex))
  for(let k=0;k<3;k++){
   box[k]=Math.min(box[k],b[k]);box[k+3]=Math.max(box[k+3],b[k+3])
   cells[p.cell*6+k]=Math.min(cells[p.cell*6+k],b[k]);cells[p.cell*6+k+3]=Math.max(cells[p.cell*6+k+3],b[k+3])
  }
  const last=out.at(-1)
  if(last&&last.cls===p.cls&&last.two===p.two&&last.cell===p.cell&&last.small===p.small&&last.cast===p.cast&&last.i0+last.ni===p.i0)last.ni+=p.ni
  else out.push({...p})
 }
 const part=new Uint32Array(out.length*2),flag=new Uint8Array(out.length*4)
 let mask=0
 out.forEach((p,k)=>{
  part[k*2]=p.i0;part[k*2+1]=p.ni
  flag[k*4]=p.cell;flag[k*4+1]=p.small;flag[k*4+2]=p.two;flag[k*4+3]=p.cast
  if(list.at(-1)?.[0]!==p.cls)list.push([p.cls,k,k,0,0])
  const c=list.at(-1);c[2]=k+1;c[3]|=1<<p.cell;c[4]|=p.cast;mask|=1<<p.cell
 })
 return {part,flag,list,cells,mask,box:new Float32Array(box)}
}
function measure(head,vertex){
 const p=new Uint16Array(vertex),b=[1e9,1e9,1e9,-1e9,-1e9,-1e9]
 for(let k=0;k<head.verts;k++)for(let c=0;c<3;c++){const v=head.base[c]+p[k*12+c]*(c===1&&head.stepY||head.step);if(v<b[c])b[c]=v;if(v>b[c+3])b[c+3]=v}
 return b
}
// Instance rows as 3 x 4 column-major matrices (12 floats) and four tint bytes,
// sorted into groups of 32 m so that the main thread culls and sorts groups.
//   first  Uint32 per group and one more: where its rows begin
//   bound  Float32 x 7 per group: box around the origins of its rows, then the
//          largest scale. A unit cube may stand for a slab of 28 m.
export function placements(head,rows){
 return (head.sets||[]).filter(s=>s.count>0&&rows).map(s=>{
  const stride=s.full?ROW_FULL:ROW,dv=new DataView(rows,s.off,s.count*stride),matrix=new Float32Array(s.count*12),tint=new Uint8Array(s.count*4)
  const px=s.full?12:0,pz=s.full?44:8,places=new Map()
  for(let k=0;k<s.count;k++){
   const key=Math.floor(dv.getFloat32(k*stride+pz,true)/32)*65536+Math.floor(dv.getFloat32(k*stride+px,true)/32),l=places.get(key)
   if(l)l.push(k);else places.set(key,[k])
  }
  const groups=[...places].sort((a,b)=>a[0]-b[0]),first=new Uint32Array(groups.length+1),bound=new Float32Array(groups.length*7),order=new Uint32Array(s.count)
  let at=0;groups.forEach(([,l],g)=>{first[g]=at;for(const k of l)order[at++]=k});first[groups.length]=at
  for(let k=0;k<s.count;k++){
   const o=order[k]*stride,m=k*12,f=i=>dv.getFloat32(o+i*4,true)
   if(s.full)for(let r=0;r<3;r++)for(let c=0;c<4;c++)matrix[m+c*3+r]=f(r*4+c)
   else{
    const scale=f(4),c=Math.cos(f(3))*scale,n=Math.sin(f(3))*scale
    matrix[m]=c;matrix[m+2]=-n;matrix[m+4]=scale;matrix[m+6]=n;matrix[m+8]=c
    matrix[m+9]=f(0);matrix[m+10]=f(1);matrix[m+11]=f(2)
   }
   const t=o+(s.full?48:20);for(let i=0;i<4;i++)tint[k*4+i]=dv.getUint8(t+i)
  }
  for(let g=0;g<groups.length;g++){
   const b=g*7;bound[b]=bound[b+1]=bound[b+2]=Infinity;bound[b+3]=bound[b+4]=bound[b+5]=-Infinity
   for(let m=first[g]*12;m<first[g+1]*12;m+=12){
    for(let c=0;c<3;c++){const v=matrix[m+9+c];if(v<bound[b+c])bound[b+c]=v;if(v>bound[b+3+c])bound[b+3+c]=v}
    for(let c=0;c<9;c+=3){const v=Math.hypot(matrix[m+c],matrix[m+c+1],matrix[m+c+2]);if(v>bound[b+6])bound[b+6]=v}
   }
  }
  return {proto:s.proto,count:s.count,cast:s.cast===false||s.cast===0?0:1,box:s.box?new Float32Array(s.box):null,matrix,tint,first,bound}
 })
}
// Only for the 8fcbeeeff867bd9e cook (old-cook.js sets edits.streetLots). Retire the guessed garden
// structures before drawing or extracting support surfaces. A lamp on
// II. ulica occupied the crossing street despite passing the kerb check.
// Keep its enamel, housing and emissive head on the same updated pivot.
export function streetLots(sets){
 const result=[]
 for(const set of sets){
  if(set.proto===141)continue
  result.push(set)
  if(set.proto===151||set.proto===152){
   // Free the bench and litter bin from the chain-link fence. The seat
   // has its own slab at the back of the walk, clear of the kerb ramp.
   const bench=set.proto===151,m=set.matrix
   for(let i=0;i<m.length;i+=12)if(Math.hypot(m[i+9]+(bench?348.58:347.609),m[i+11]+(bench?786.06:785.39))<.04){
    m[i+9]=bench?-350.541:-349.239
    m[i+10]=bench?5.38:5.393
    m[i+11]=bench?-785.876:-785.035
    let g=0;while(set.first[g+1]<=i/12)g++
    for(let a=0;a<3;a++){
     const j=7*g+a
     set.bound[j]=Math.min(set.bound[j],m[i+9+a]);set.bound[j+3]=Math.max(set.bound[j+3],m[i+9+a])
    }
   }
   continue
  }
  if(set.proto!==47&&set.proto!==48)continue
  const {matrix:m,first,bound}=set
  for(let i=0;i<m.length;i+=12){
   if(Math.hypot(m[i+9]+344.06725,m[i+11]+780.26954)>.025)continue
   const yaw=-2.17580141,c=Math.cos(yaw),s=Math.sin(yaw)
   m[i]=m[i+8]=c;m[i+2]=-s;m[i+6]=s
   m[i+9]=-339.13226;m[i+10]=5.40660;m[i+11]=-776.85694
   let g=0
   while(first[g+1]<=i/12)g++
   for(let a=0;a<3;a++){
    const j=7*g+a,v=m[i+9+a]
    bound[j]=Math.min(bound[j],v);bound[j+3]=Math.max(bound[j+3],v)
   }
  }
 }
 return result
}
// Group interior triangles at the end of each far draw range. A covered
// block only needs its perimeter to bridge mismatched neighbour outlines.
export function splitPerimeter(t){
 const v=new Uint16Array(t.vertex),ix=t.wide?new Uint32Array(t.index):new Uint16Array(t.index)
 const counts=new Uint32Array(t.part.length/2),scratch=new ix.constructor(ix.length)
 for(let k=0;k<counts.length;k++){
  const cell=t.flag[k*4],x=(t.i*4+(cell&3))*128+64-t.base[0],z=(t.j*4+(cell>>2))*128+64-t.base[2]
  const inner=a=>Math.abs(v[a*12]*t.step-x)<48&&Math.abs(v[a*12+2]*t.step-z)<48
  const start=t.part[k*2],end=start+t.part[k*2+1]
  let edge=start,n=0
  for(let j=start;j<end;j+=3){
   const a=ix[j],b=ix[j+1],c=ix[j+2]
   if(inner(a)&&inner(b)&&inner(c)){scratch[n++]=a;scratch[n++]=b;scratch[n++]=c}
   else{ix[edge++]=a;ix[edge++]=b;ix[edge++]=c}
  }
  counts[k]=edge-start
  ix.set(scratch.subarray(0,n),edge)
 }
 return counts
}
export async function unpack(bytes,edits=null){
 const raw=await inflate(bytes),t0=performance.now(),decoded=decodeTile(raw)
 clearHallApproach(decoded)
 liftBosanskaRails(decoded)
 retireBingoBasement(decoded)
 retireTitaPanels(decoded)
 seatCourtRoof(decoded)
 seatPartyEaves(decoded)
 const wing=seatCrossRoof(decoded),trimPeaks=fitWingPeaks(decoded)
 const {head,vertex,index,wide,rows,changed}=swapHouses(edits?.streetLots?lotSeam(decoded):churchCut(streetSeams(bankSeam(decoded))),edits?.houses)
 let list=index,big=wide
 // Index 65535 restarts a primitive in WebGL 2, so a tile that uses it needs
 // 32 bit indices.
 if(!wide&&head.verts>65535){list=new Uint32Array(new Uint16Array(index)).buffer;big=true}
 const tile={i:head.i,j:head.j,level:head.level,base:head.base,step:head.step,stepY:head.stepY||head.step,verts:head.verts,tris:head.tris,vertex,index:list,wide:big,
  protos:head.protos||null,...layout(head,vertex),sets:placements(head,rows)}
 if(wing)seatWingTrim(tile.sets)
 trimPeaks?.(tile.sets)
 // Keep the row bounds conservative after the ridge and gutters move.
 if(wing||trimPeaks)for(const s of tile.sets)if(s.proto===143||s.proto===95||s.proto===96){
  for(let g=0;g+1<s.first.length;g++)for(let i=s.first[g];i<s.first[g+1];i++){
   for(let k=0;k<3;k++){
    const v=s.matrix[i*12+9+k],j=g*7+k
    s.bound[j]=Math.min(s.bound[j],v);s.bound[j+3]=Math.max(s.bound[j+3],v)
   }
  }
 }
 if(edits?.m18)tile.removedFences=clearPerimeter(tile.sets)
 retireParts(tile.sets,changed)
 if(edits?.streetLots)tile.sets=streetLots(tile.sets)
 if(edits)tile.edited=editTile(tile,edits)
 if(tile.level===2)tile.perimeter=splitPerimeter(tile)
 tile.ms=performance.now()-t0
 return tile
}
export function transfers(tile){
 const out=[tile.vertex,tile.index,tile.part.buffer,tile.flag.buffer,tile.cells.buffer,tile.box.buffer]
 if(tile.perimeter)out.push(tile.perimeter.buffer)
 for(const s of tile.sets){out.push(s.matrix.buffer,s.tint.buffer,s.first.buffer,s.bound.buffer);if(s.box)out.push(s.box.buffer)}
 return out
}
const running=new Map()
async function work({id,url,bytes,priority,edits}){
 const stop=new AbortController();running.set(id,stop)
 try{
  if(!bytes){
   const res=await fetch(url,{signal:stop.signal,priority:priority||'auto'})
   if(!res.ok)throw Object.assign(Error('HTTP '+res.status),{status:res.status})
   bytes=await res.arrayBuffer()
  }
  if(stop.signal.aborted)return
  const size=bytes.byteLength;postMessage({id,state:'decoding',size})
  const tile=await unpack(bytes,edits)
  if(stop.signal.aborted)return
  postMessage({id,tile},transfers(tile))
 }catch(error){
  if(!stop.signal.aborted)postMessage({id,error:String(error?.message||error),status:error?.status||0})
 }finally{running.delete(id)}
}
// The same tile as something to climb on (parkour-tile.js). In: {solid,bytes,edits,fences} and once {protos}.
let shapes=null
async function firm({solid,bytes,edits,fences}){
 try{const s=solidOf(await unpack(bytes,edits),await shapes,fences);postMessage({solid,shape:s},[s.tris.buffer,s.kind.buffer,s.start.buffer,s.list.buffer])}
 catch(error){postMessage({solid,error:String(error?.message||error)})}
}
if(typeof WorkerGlobalScope!=='undefined'&&globalThis instanceof WorkerGlobalScope)globalThis.onmessage=({data})=>{
 if(data.abort!==undefined){running.get(data.abort)?.abort();running.delete(data.abort)}
 else if(data.protos)shapes=unpack(data.protos).catch(()=>null)
 else if(data.solid!==undefined)firm(data)
 else work(data)
}
