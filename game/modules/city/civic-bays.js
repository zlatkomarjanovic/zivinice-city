// Oslobođenja, north side. Surveyed road nodes and 7 m carriageway.
// Groups and gaps follow the overhead photo. Individual bays are estimates.
const pitch=2.61
const rows=[[-27.05,5,[0,1,3,4]],[-4.9,2,[0,1]],[6.1,7,[0,1,2,4,6]]]
export const streetCars=[]
const groups=rows.map(([start,count,used])=>{
 const angle=start<0?.3618:.36776,c=Math.cos(angle),s=Math.sin(angle)
 const at=(u,v)=>[110.6+c*(start+u)-s*(3.5+v),-270.16-s*(start+u)-c*(3.5+v)]
 const local=(x,z)=>[(x-110.6)*c-(z+270.16)*s-start,-(x-110.6)*s-(z+270.16)*c-3.5]
 const w=count*pitch
 for(const i of used)streetCars.push([...at((i+.5)*pitch+.051*Math.sin(3*i+start),2.7+.082*Math.cos(2*i)),-angle+(i%3?0:Math.PI)+.014*Math.sin(i)])
 return {at,local,angle,w,count}
})
const rise=(u,v,w)=>.144+.136*Math.max(0,Math.min(1,v/.31,Math.max(1-u/.31,1-(w-u)/.31,(v-5.16)/.49)))
export function bayHeight(x,z,margin=0){
 if(x<77||x>138||z< -293||z> -259)return 0
 for(const {local,w} of groups){
  const [a,b]=local(x,z)
  if(a>=-margin&&a<=w+margin&&b>=-margin&&b<=5.65+margin)
   return rise(a,b,w)
 }
 return 0
}
// Split only the triangles meeting a bay. The visual sheet and the walk
// collider consume exactly the same vertices and millimetre heights.
export function fitBays(plan){
 for(const {local,w} of groups){
  const distance=([x,z])=>{
   const [u,v]=local(x,z)
   return [u,w-u,v,5.65-v]
  }
  for(const key of ['edge','tile']){
   const src=plan[key],out=[]
   function emit(p){
    for(let i=2;i<p.length;i++)out.push(p[0],p[i-1],p[i])
   }
   for(let i=0;i<src.length;i+=3){
    let p=src.slice(i,i+3)
    if(p.every(([x])=>x<78)||p.every(([x])=>x>137)||p.every(([,z])=>z> -259)||p.every(([,z])=>z< -293)){emit(p);continue}
    for(let d=0;d<4&&p.length;d++){
     if(p.every(q=>distance(q)[d]>=0))continue
     if(p.every(q=>distance(q)[d]<=0)){emit(p);p=[];break}
     const inside=[],outside=[]
     let a=p.at(-1),h=distance(a)[d]
     for(const b of p){
      const k=distance(b)[d]
      if((h<0)!==(k<0)){
       const t=h/(h-k),q=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
       inside.push(q);outside.push(q)
      }
      ;(k<0?outside:inside).push(b)
      a=b;h=k
     }
     emit(outside);p=inside
    }
   }
   plan[key]=out
  }
 }
 plan.curb=plan.curb.filter(([x,z])=>!bayHeight(x,z,.08))
 plan.drain=plan.drain.filter(([x,z])=>!bayHeight(x,z,.32))
 for(const {at,w,count} of groups){
  const line=[0,.31,...Array.from({length:count*3-1},(_,j)=>(j+1)*pitch/3),w-.31,w]
  const depth=[0,.31,1.27,2.31,3.35,4.38,5.16,5.65]
  const p=(u,v)=>[...at(u,v),rise(u,v,w)]
  for(let i=1;i<line.length;i++)for(let j=1;j<depth.length;j++){
   const a=p(line[i-1],depth[j-1]),b=p(line[i],depth[j-1]),c=p(line[i],depth[j]),d=p(line[i-1],depth[j])
   plan.edge.push(a,b,c,a,c,d)
  }
 }
}
export function stripeBays(box,ground){
 for(const {at,count,angle} of groups){
  for(let i=1;i<count;i++)for(let j=0;j<5;j++){
   const [x,z]=at(i*pitch,.715+j*.921)
   box(x,z,ground(x,z)+.153,.081,.925,.004,-angle,0xbcb9ac)
  }
  for(let i=0;i<count;i++){
   const [x,z]=at((i+.5)*pitch,4.79)
   box(x,z,ground(x,z)+.145,1.54,.172,.105,-angle,0x837f74,'curb')
  }
 }
}
