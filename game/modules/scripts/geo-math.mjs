// Plane geometry for the geographic check. Points are [x,z] in metres, outlines are open rings.
const {abs,min,max,hypot,floor,sqrt}=Math

// Drop a repeated last corner and corners closer than a millimetre.
export function ring(p){
 const out=[]
 for(const q of p){const o=out.at(-1);if(!o||hypot(q[0]-o[0],q[1]-o[1])>.001)out.push([+q[0],+q[1]])}
 while(out.length>1&&hypot(out[0][0]-out.at(-1)[0],out[0][1]-out.at(-1)[1])<.001)out.pop()
 return out
}
export function area(p){let s=0;for(let i=0,j=p.length-1;i<p.length;j=i++)s+=p[j][0]*p[i][1]-p[i][0]*p[j][1];return s/2}
export function box(p,m=0){let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const [x,z] of p){a=min(a,x);b=min(b,z);c=max(c,x);d=max(d,z)}return [a-m,b-m,c+m,d+m]}
export const apart=(a,b)=>a[0]>b[2]||b[0]>a[2]||a[1]>b[3]||b[1]>a[3]
export function centroid(p){
 let s=0,x=0,z=0
 for(let i=0,j=p.length-1;i<p.length;j=i++){const f=p[j][0]*p[i][1]-p[i][0]*p[j][1];s+=f;x+=(p[j][0]+p[i][0])*f;z+=(p[j][1]+p[i][1])*f}
 if(abs(s)<1e-9)return [p.reduce((t,q)=>t+q[0]/p.length,0),p.reduce((t,q)=>t+q[1]/p.length,0)]
 return [x/(3*s),z/(3*s)]
}
export function inside(p,x,z){
 let c=false
 for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[i],[u,v]=p[j];if((b>z)!==(v>z)&&x<(u-a)*(z-b)/(v-b)+a)c=!c}
 return c
}
export function pointSegment(x,z,a,b){
 const dx=b[0]-a[0],dz=b[1]-a[1],t=min(1,max(0,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)))
 return hypot(a[0]+dx*t-x,a[1]+dz*t-z)
}
export function edge(p,x,z){let d=1e9;for(let i=0,j=p.length-1;i<p.length;j=i++)d=min(d,pointSegment(x,z,p[j],p[i]));return d}
// Parameter on a-b where it meets c-d, or null.
export function meet(a,b,c,d){
 const rx=b[0]-a[0],rz=b[1]-a[1],sx=d[0]-c[0],sz=d[1]-c[1],k=rx*sz-rz*sx
 if(abs(k)<1e-12)return null
 const t=((c[0]-a[0])*sz-(c[1]-a[1])*sx)/k,u=((c[0]-a[0])*rz-(c[1]-a[1])*rx)/k
 return t>=0&&t<=1&&u>=0&&u<=1?t:null
}
// Closest distance of a segment to an outline (0 when it touches or lies inside), the point
// on the segment, and the length that runs inside.
export function segmentRing(a,b,p){
 const cuts=[0,1]
 let d=1e9,at=a
 for(let i=0,j=p.length-1;i<p.length;j=i++){
  const t=meet(a,b,p[j],p[i]);if(t!==null)cuts.push(t)
  for(const [q,e] of [[a,pointSegment(a[0],a[1],p[j],p[i])],[b,pointSegment(b[0],b[1],p[j],p[i])]])if(e<d){d=e;at=q}
  const e=pointSegment(p[i][0],p[i][1],a,b)
  if(e<d){
   const dx=b[0]-a[0],dz=b[1]-a[1],s=min(1,max(0,((p[i][0]-a[0])*dx+(p[i][1]-a[1])*dz)/(dx*dx+dz*dz||1)))
   d=e;at=[a[0]+dx*s,a[1]+dz*s]
  }
 }
 cuts.sort((x,y)=>x-y)
 const L=hypot(b[0]-a[0],b[1]-a[1])
 let length=0,mid=null,best=0
 for(let i=1;i<cuts.length;i++){
  const s=(cuts[i-1]+cuts[i])/2,g=(cuts[i]-cuts[i-1])*L
  if(g<1e-6)continue
  const q=[a[0]+(b[0]-a[0])*s,a[1]+(b[1]-a[1])*s]
  if(inside(p,...q)){length+=g;if(g>best){best=g;mid=q}}
 }
 return length?{d:0,at:mid,length}:{d,at,length:0}
}
// Clip a convex polygon by a convex polygon (counter-clockwise or clockwise, both work).
export function clip(sub,by){
 let out=sub
 const s=area(by)<0?-1:1
 for(let i=0,j=by.length-1;i<by.length&&out.length;j=i++){
  const [ax,az]=by[j],[bx,bz]=by[i],f=q=>((bx-ax)*(q[1]-az)-(bz-az)*(q[0]-ax))*s,next=[]
  for(let k=0;k<out.length;k++){
   const p=out[k],q=out[(k+1)%out.length],u=f(p),v=f(q)
   if(u>=0)next.push(p)
   if(u*v<0){const t=u/(u-v);next.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}
  }
  out=next
 }
 return out
}
// Smallest width of a point set: how deep two outlines run into each other.
export function width(points){
 const p=points.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]),h=[]
 const turn=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0])
 for(const pass of [p,p.slice().reverse()]){const n=h.length;for(const q of pass){while(h.length>=n+2&&turn(h.at(-2),h.at(-1),q)<=0)h.pop();h.push(q)}h.pop()}
 if(h.length<3)return 0
 let best=1e9
 for(let i=0;i<h.length;i++){
  const a=h[i],b=h[(i+1)%h.length],L=hypot(b[0]-a[0],b[1]-a[1]);if(L<1e-9)continue
  let far=0;for(const q of h)far=max(far,abs(turn(a,b,q))/L)
  best=min(best,far)
 }
 return best
}
export class Grid{
 constructor(size=16){this.s=size;this.m=new Map()}
 add(b,v){for(let i=floor(b[0]/this.s);i<=floor(b[2]/this.s);i++)for(let j=floor(b[1]/this.s);j<=floor(b[3]/this.s);j++){const k=i*16384+j,l=this.m.get(k);if(l)l.push(v);else this.m.set(k,[v])}}
 at(x,z){return this.m.get(floor(x/this.s)*16384+floor(z/this.s))||[]}
 near(b){
  const i0=floor(b[0]/this.s),i1=floor(b[2]/this.s),j0=floor(b[1]/this.s),j1=floor(b[3]/this.s)
  if(i0===i1&&j0===j1)return this.m.get(i0*16384+j0)||[]
  const out=new Set();for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const l=this.m.get(i*16384+j);if(l)for(const v of l)out.add(v)}
  return out
 }
}
// A polyline moved sideways with mitred corners, positive to the right of travel (z south).
export function parallel(path,offset){
 const n=[]
 for(let i=1;i<path.length;i++){const dx=path[i][0]-path[i-1][0],dz=path[i][1]-path[i-1][1],L=hypot(dx,dz)||1;n.push([-dz/L,dx/L])}
 return path.map((p,i)=>{
  const a=n[max(0,i-1)],b=n[min(n.length-1,i)],k=max(.5,1+a[0]*b[0]+a[1]*b[1])
  return [p[0]+(a[0]+b[0])/k*offset,p[1]+(a[1]+b[1])/k*offset]
 })
}
// The carriageway as convex quads, one per segment.
export function strip(path,w){
 const l=parallel(path,-w/2),r=parallel(path,w/2)
 return path.slice(1).map((_,i)=>[l[i],l[i+1],r[i+1],r[i]])
}
export const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
export const lengthOf=p=>p.reduce((s,q,i)=>i?s+hypot(q[0]-p[i-1][0],q[1]-p[i-1][1]):0,0)
