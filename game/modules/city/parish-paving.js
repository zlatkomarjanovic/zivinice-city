// A small planar arrangement of the church walks and service lane. Crossing
// edges split the surface once, with stone taking priority over asphalt.
// Adjacent strips use identical edge samples, including at T junctions.
import {inTurns} from './engine/in-turns.js'
const eps=1e-6
const uniq=values=>values.sort((a,b)=>a-b).filter((v,i,a)=>!i||v-a[i-1]>eps)
const level={paved:.181,drive:.154}
// The drive meets the street of the map at this point. Its asphalt runs out level with it.
const JOINT=[26.922,70.218],STREET=.138
export const lift=(key,u,v)=>key==='drive'?STREET+(level.drive-STREET)*Math.min(1,Math.hypot(u-JOINT[0],v-JOINT[1])/7):level[key]
// The bends were straight pieces with corners. A spline through the same points gives a curve
// with a step of about two metres, the width changes with it. Short garden paths stay as laid.
export function smoothPath([key,...p]){
 if(key!=='drive'||p.length<4)return [key,...p]
 const out=[p[0]],at=i=>p[Math.max(0,Math.min(p.length-1,i))]
 for(let i=0;i+1<p.length;i++){
  const [a,b,c,d]=[at(i-1),at(i),at(i+1),at(i+2)],n=Math.max(1,Math.round(Math.hypot(c[0]-b[0],c[1]-b[1])/2.1))
  // Centripetal tangents: no loops where long and short pieces meet.
  const g=(q,r)=>Math.max(1e-6,Math.hypot(r[0]-q[0],r[1]-q[1])**.5),t1=g(a,b),t2=g(b,c),t3=g(c,d)
  for(let k=1;k<=n;k++){
   const t=k/n,h=[0,1,2].map(j=>{
    const m1=i?((b[j]-a[j])/t1-(c[j]-a[j])/(t1+t2)+(c[j]-b[j])/t2)*t2:c[j]-b[j],m2=i+2<p.length?((c[j]-b[j])/t2-(d[j]-b[j])/(t2+t3)+(d[j]-c[j])/t3)*t2:c[j]-b[j]
    return (2*t**3-3*t*t+1)*b[j]+(t**3-2*t*t+t)*m1+(3*t*t-2*t**3)*c[j]+(t**3-t*t)*m2
   })
   out.push(k===n?c:h)
  }
 }
 return [key,...out]
}
// A path is a list of [u,v,half width] with an optional key in front of it.
export function parishPaving(walks,paths){
 const regions=[],events=[],edges=[]
 function polygon(key,points){
  const border=[]
  for(let j=0;j<points.length;j++){
   let [a,b]=points[j],[x,z]=points[(j+1)%points.length]
   events.push(a)
   if(Math.abs(x-a)<eps)continue
   if(x<a){[a,x]=[x,a];[b,z]=[z,b]}
   const m=(z-b)/(x-a),c=b-m*a
   const e={a,x,m,c,at:u=>m*u+c}
   // Keep patches compact on steeply slanting edges.
   const n=Math.ceil(Math.hypot(x-a,z-b)/(a<-9&&b<-8?.5:3))
   for(let k=1;k<n;k++)events.push(a+(x-a)*k/n)
   for(const side of edges){
    if(Math.abs(side.m-m)<eps)continue
    const u=(side.c-c)/(m-side.m)
    if(u>Math.max(a,side.a)+eps&&u<Math.min(x,side.x)-eps)events.push(u)
   }
   border.push(e);edges.push(e)
  }
  regions.push({key,border})
 }
 for(const [u,v,w,d] of walks)polygon('paved',[[u-w/2,v-d/2],[u+w/2,v-d/2],[u+w/2,v+d/2],[u-w/2,v+d/2]])
 function ribbon(path,key){
  const bearing=(p,q)=>Math.atan2(q[1]-p[1],q[0]-p[0])
  let prior
  for(const [j,p] of path.entries()){
   const a=j?bearing(path[j-1],p):bearing(p,path[1])
   const b=j+1<path.length?bearing(p,path[j+1]):a
   const w=p[2]/Math.cos((a-b)*.5)
   const row=[-1,1].map(s=>[p[0]-s*w*Math.sin((a+b)*.5),p[1]+s*w*Math.cos((a+b)*.5)])
   if(prior)polygon(key,[prior[0],prior[1],row[1],row[0]])
   prior=row
  }
 }
 for(const [key,...path] of paths)ribbon(path,key)
 const cuts=uniq(events),bands=[]
 const columns=cuts.map(u=>{
  const samples=uniq(edges.filter(e=>u>=e.a-eps&&u<=e.x+eps).map(e=>e.at(u)))
  const values=[]
  for(let j=0;j<samples.length;j++){
   const v=samples[j],next=samples[j+1]
   values.push(v)
   if(j+1===samples.length)break
   const count=Math.ceil((next-v)/(u<-9&&v<-8?.5:3))
   for(let k=1;k<count;k++)values.push(v+(next-v)*k/count)
  }
  return values.map(v=>[u,v])
 })
 for(let j=1;j<cuts.length;j++){
  const a=cuts[j-1],b=cuts[j],u=(a+b)*.5,marks=[]
  for(const {key,border} of regions){
   const sides=border.filter(e=>e.a<u&&u<e.x).sort((p,q)=>p.at(u)-q.at(u))
   for(const [i,edge] of sides.entries())marks.push({edge,key,sign:i%2?-1:1,v:edge.at(u)})
  }
  marks.sort((p,q)=>p.v-q.v)
  const count={paved:0,drive:0},spans=[]
  for(let i=0;i<marks.length;){
   const {edge,v}=marks[i]
   while(i<marks.length&&marks[i].v-v<eps){const mark=marks[i++];count[mark.key]+=mark.sign}
   if(i===marks.length)break
   const key=count.paved?'paved':count.drive?'drive':null
   if(!key)continue
   const prev=spans.at(-1)
   if(prev?.key===key&&prev.end===edge)prev.end=marks[i].edge
   else spans.push({key,start:edge,end:marks[i].edge})
  }
  bands.push(spans)
 }
 function height(u,v){
  if(u<cuts[0]-eps||u>cuts.at(-1)+eps)return 0
  let l=0,r=bands.length-1
  while(l<r){
   const m=(l+r)>>>1
   if(cuts[m+1]<u)l=m+1
   else r=m
  }
  function probe(j){
   let h=0
   for(const {key,start,end} of bands[j])if(v>=start.at(u)-eps&&v<=end.at(u)+eps)h=Math.max(h,lift(key,u,v))
   return h
  }
  let h=probe(l)
  if(l&&u<cuts[l]+eps)h=Math.max(h,probe(l-1))
  if(l+1<bands.length&&u>cuts[l+1]-eps)h=Math.max(h,probe(l+1))
  return h
 }
 function* buildSteps(ground,emit,rise=null){
  const boundary=new Map(),ids=new Map()
  for(const col of columns)for(const p of col)ids.set(p,ids.size+1)
  const xyz=([u,v],h)=>[u,ground(u,v)+(rise&&h>0?rise(u,v):0)+(h===level.drive?lift('drive',u,v):h),v]
  function edge(a,b,h){
   if(a===b)return
   const i=ids.get(a),j=ids.get(b),k=i<j?i*(ids.size+1)+j:j*(ids.size+1)+i
   const first=boundary.get(k)
   if(!first)boundary.set(k,{a,b,h,base:-.081})
   else if(first.h===h)boundary.delete(k)
   else{first.base=Math.min(first.h,h);first.h=Math.max(h,first.h)}
  }
  for(let j=0;j<bands.length;j++)for(const {key,start,end} of bands[j]){
   if(!(j&7))yield
   const h=level[key]
   const column=i=>columns[i].filter(([,v])=>v>=start.at(cuts[i])-eps&&v<=end.at(cuts[i])+eps)
   const left=column(j),right=column(j+1)
   for(const line of [left,right])for(let i=1;i<line.length;i++)edge(line[i-1],line[i],h)
   edge(left[0],right[0],h);edge(left.at(-1),right.at(-1),h)
   let i=0,k=0
   while(i+1<left.length||k+1<right.length){
    const a=left[i],b=right[k]
    const stepLeft=k+1===right.length||i+1<left.length&&Math.abs(left[i+1][1]-b[1])<=Math.abs(right[k+1][1]-a[1])
    const c=stepLeft?left[++i]:right[++k]
    emit(key,xyz(a,h),xyz(c,h),xyz(b,h))
   }
  }
  // Concrete keeps its upright edge. The asphalt of the drive has no kerb in the film: it runs
  // out into the grass over a hand's breadth, without a step.
  let count=0
  for(const {a,b,h,base} of boundary.values()){
   if(!(count++&127))yield
   const du=b[0]-a[0],dv=b[1]-a[1],l=Math.hypot(du,dv)
   if(h!==level.drive||l<1e-4){emit('curb',xyz(a,h),xyz(b,h),xyz(b,base),xyz(a,base));continue}
   let n=[-dv/l,du/l]
   const m=[(a[0]+b[0])/2,(a[1]+b[1])/2]
   if(height(m[0]+n[0]*.05,m[1]+n[1]*.05)>0)n=[-n[0],-n[1]]
   const out=p=>{const q=[p[0]+n[0]*.32,p[1]+n[1]*.32];return [q[0],ground(...q)-.03,q[1]]},A=xyz(a,h),B=xyz(b,h)
   // Counter clockwise from above.
   if(n[1]*du-n[0]*dv>0)emit('driveEdge',A,out(a),out(b),B);else emit('driveEdge',B,out(b),out(a),A)
  }
 }
 return {height,buildSteps,build:(...args)=>inTurns(null,buildSteps(...args))}
}
