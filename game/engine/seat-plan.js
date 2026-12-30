import {gunzipSync} from 'three/addons/libs/fflate.module.js'
import plan from './seat-plan.json' with {type:'json'}

// Reuse final vertex offsets only for the matching town, footprints, relief and source vertices.
// Hash the actual coordinates, including any changes made by prepare* before the mesh loop.
export function layoutStamp(D,ints,relief){
 let a=0x811c9dc5,b=0x243f6a88
 function put(v){a=Math.imul(a^v,16777619);b=Math.imul(b+(v^a),1597334677)}
 // Keep both accumulators in registers for the full mesh scan.
 let first=a,second=b
 for(let i=0;i<ints.length;i++){
  const v=ints[i]
  first=Math.imul(first^v,16777619)
  second=Math.imul(second+(v^first),1597334677)
 }
 a=first;b=second
 for(const v of relief.cm)put(v)
 const f=new Float64Array(1),words=new Uint32Array(f.buffer)
 function point(v){f[0]=v;put(words[0]);put(words[1])}
 for(const [p,id] of D.blocks){
  put(id);put(p.length)
  for(let i=0;i<p.length;i++){point(p[i][0]);point(p[i][1])}
 }
 for(const row of D.grid)for(const h of row)point(h)
 return a+'.'+b
}
export function seatPlan(D,ints,relief,source){
 if(!source||source!==plan.source||!relief?.cm||new URLSearchParams(globalThis.location?.search).get('relief')==='0'||layoutStamp(D,ints,relief)!==plan.stamp)return null
 const raw=atob(plan.packed),bytes=new Uint8Array(raw.length)
 for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
 try{
  const data=gunzipSync(bytes)
  const values=new Float64Array(data.buffer,data.byteOffset,plan.size),parts=[]
  let i=values.byteLength
  function get(){
   let n=0
   for(let shift=0;shift<=28&&i<data.length;shift+=7){
    const b=data[i++];n|=(b&127)<<shift
    if(b<128&&n>=0)return n
   }
   throw Error('Invalid placement run')
  }
  while(i<data.length){
   const part=get(),count=get()
   if(count!==D.parts[part]?.[1]||parts[part])return null
   const from=i
   for(let axis=0;axis<3;axis++){
    let end=0,gap
    while((gap=get())){
     const len=get(),index=get()
     end+=gap-1+len
     if(!len||end>count||!Number.isFinite(values[index]))return null
    }
   }
   parts[part]=from
  }
  return (part,p)=>{
   if(!parts[part]||p.length!==D.parts[part][1]*3)return false
   i=parts[part]
   for(let axis=0;axis<3;axis++){
    let at=axis,gap
    while((gap=get())){
     at+=(gap-1)*3
     const end=at+get()*3,delta=values[get()]
     for(;at<end;at+=3)p[at]+=delta
    }
   }
   return true
  }
 }catch{return null}
}
