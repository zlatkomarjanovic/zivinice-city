// Same sampler and corner test in the offline cook and in fallback mode.
import plan from './verge-plan.json' with {type:'json'}
import {hash as stamp} from './cook/ledger.js'
const {min,max,floor,hypot,abs}=Math
 // Deterministic hash in [0,1).
export const hash=(a,b=0,c=0)=>{let h=Math.imul(a|0,374761393)+Math.imul(b|0,668265263)+Math.imul(c|0,1274126177);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296}
export const inside=(x,z)=>abs(x)<3900&&abs(z)<2900
 // Walk a polyline at a spacing. fn(x,z,dx,dz,distanceAlong) may return a new spacing.
export function walkPath(path,start,step,fn){
  let d=start,acc=0
  for(let s=1;s<path.length;s++){
   const [x,z]=path[s-1],[X,Z]=path[s],len=hypot(X-x,Z-z)
   if(len<.01)continue
   const dx=(X-x)/len,dz=(Z-z)/len
   while(d<acc+len){
    const t=d-acc,r=fn(x+dx*t,z+dz*t,dx,dz,d)
    d+=typeof r==='number'?r:step
   }
   acc+=len
  }
 }
export function roadWays(D){
 const ways=[]
 D.roads.forEach((r,i)=>{if(r[0]==='road'&&!r[4]&&r[2].length>1)ways.push({i,w:r[1],path:r[2],name:r[3]||''})})
 return ways
}
export function roadGrid(ways,kerb){
 const segGrid=new Map(),G=32
 for(const way of ways){
  const p=way.path
  for(let s=1;s<p.length;s++){
   const [x,z]=p[s-1],[X,Z]=p[s]
   for(let a=floor((min(x,X)-2)/G);a<=floor((max(x,X)+2)/G);a++)for(let b=floor((min(z,Z)-2)/G);b<=floor((max(z,Z)+2)/G);b++){
    const k=a*4096+b;if(!segGrid.has(k))segGrid.set(k,[]);segGrid.get(k).push([way,x,z,X,Z])
   }
  }
 }
 const crossesOther=(x,z,self)=>{
  if(kerb.corner(x,z)<.15)return true
  const i=floor(x/G),j=floor(z/G)
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const [way,x0,z0,x1,z1] of segGrid.get((i+a)*4096+j+b)||[]){
   if(way===self)continue
   const dx=x1-x0,dz=z1-z0,l2=dx*dx+dz*dz;if(l2<.01)continue
   const t=max(0,min(1,((x-x0)*dx+(z-z0)*dz)/l2))
   if(hypot(x0+dx*t-x,z0+dz*t-z)<way.w*.5+.8)return true
  }
  return false
 }
 return {segGrid,G,crossesOther}
}

export const VERGE_STEP=1.8
export function roadSignature(ways,kerb){
 if(!kerb.corners?.length)return ''
 const paths=stamp(JSON.stringify(ways.map(r=>[r.i,r.w,r.path])))
 return paths+'.'+stamp(JSON.stringify(kerb.corners))
}
// Each road starts on a byte boundary, so a floating point difference at
// the very last sample cannot shift subsequent roads.
export function precomputedCuts(ways,kerb,source=plan){
 if(!source.signature||source.signature!==roadSignature(ways,kerb))return null
 try{
  const data=atob(source.bits)
  if(stamp(data)!==source.checksum||data.length<2*ways.length)return null
  let cursor=2*ways.length
  for(let i=0;i<ways.length;i++){
   const count=data.charCodeAt(2*i)+256*data.charCodeAt(2*i+1)
   ways[i].start=cursor
   ways[i].count=count
   cursor+=Math.ceil(count/4)
  }
  if(cursor!==data.length)return null
  return (way,j)=>j>=way.count?-1:(data.charCodeAt(way.start+(j>>2))>>((j&3)*2))&3
 }catch{return null}
}
