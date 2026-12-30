// Parcel fences respect the carriageway, unlike crash rails on bridge decks.
// Index only the neighbourhood of the highway. No whole-city nearest search.
import {axis} from './m18-axis.js'
const bins=new Map(),cell=(x,z)=>Math.floor(x/32)*4096+Math.floor(z/32)
for(let i=1;i<axis.length;i++){
 const [x,z]=axis[i-1],[a,b]=axis[i],dx=a-x,dz=b-z,len=dx*dx+dz*dz
 const e={x,z,dx,dz,len}
 for(let u=Math.min(x,a)-24;u<=Math.max(x,a)+56;u+=32)
 for(let v=Math.min(z,b)-24;v<=Math.max(z,b)+56;v+=32){
  const k=cell(u,v)
  if(!bins.has(k))bins.set(k,[])
  bins.get(k).push(e)
 }
}
// Skip all work on far tiles, including those with no district edits.
export function touchesM18({x0,z0,x1,z1}){
 for(let x=x0-32;x<=x1+32;x+=32)for(let z=z0-32;z<=z1+32;z+=32)
  if(bins.has(cell(x,z)))return true
 return false
}
export function edgeGap(x,z){
 const list=bins.get(cell(x,z))
 if(!list)return Infinity
 let d=Infinity
 for(const e of list){
  const u=x-e.x,v=z-e.z,t=Math.min(1,Math.max(0,(u*e.dx+v*e.dz)/e.len))
  d=Math.min(d,(u-e.dx*t)**2+(v-e.dz*t)**2)
 }
 return Math.sqrt(d)-4
}
export function yardClear(x,z,X=x,Z=z){
 // Measure the complete segment including long returns and post caps.
 const len=Math.hypot(X-x,Z-z)
 if(len<10&&edgeGap(x,z)>8+len)return true
 const n=Math.max(1,Math.ceil(len/.5))
 for(let i=0;i<=n;i++)if(edgeGap(x+(X-x)*i/n,z+(Z-z)*i/n)<7.65)return false
 return true
}
export function clearPerimeter(sets){
 // Prototype numbers are only enabled for the matching city cook.
 let removed=0
 for(const s of sets){
  const p=s.proto
  if(!(p===42||p===43||p>=60&&p<=69||p===130))continue
  const m=s.matrix,start=removed
  for(let i=0;i<m.length;i+=12){
   const x=m[i+9],z=m[i+11]
   if(edgeGap(x,z)>17)continue
   const a=p===68?-1.8:p===130?-.5:p<60?-.5:0
   const b=p===68?1.8:p===67?4:p===69?1:p===66?0:p===130||p<60?.5:2.5
   const dx=m[i+(p<60?3:0)],dz=m[i+(p<60?5:2)]
   if(!yardClear(x+dx*a,z+dz*a,x+dx*b,z+dz*b)){m.fill(0,i,i+9);removed++}
  }
  // Remove whole instances from each spatial cell and its collision stream.
  if(removed===start)continue
  let n=0
  for(let j=0;j<s.first.length-1;j++){
   const first=s.first[j],end=s.first[j+1]
   s.first[j]=n
   for(let k=first;k<end;k++){
    const i=k*12
    if(!m[i]&&!m[i+1]&&!m[i+2])continue
    if(n!==k){m.copyWithin(n*12,i,i+12);s.tint.copyWithin(n*4,k*4,k*4+4)}
    n++
   }
  }
  s.first[s.first.length-1]=s.count=n
  s.matrix=m.subarray(0,n*12)
  s.tint=s.tint.subarray(0,n*4)
 }
 return removed
}
