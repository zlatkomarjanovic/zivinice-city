// Where streets meet, and which painted lines may run there.
//
// The base mesh (city.py) paints every road on its own: two edge lines on each road of 5 m
// and more, a dashed centre line from 6.5 m. It knows nothing of the other roads, so the
// lines run on across the mouths of side streets and through whole junctions, and the
// smallest lane has the edge lines of a main road.
//
//   roadArea(roads)       the carriageways as strips, asked by road-overrides.js, roadkit.js,
//                         test-road-marks.mjs and geo-check.mjs alike
//   paintedEdges(roads)   the narrow streets that keep their edge lines
//   baseLines(roads)      tells for a triangle of the base mesh which line of which road it is
//   cutLines(...)         the rows for roadEdges() that end the lines before a junction
const {min,max,abs,hypot,floor,ceil,round,tan,acos,sqrt}=Math
const CELL=32,at=(i,j)=>i*8192+j
// Room between the end of a line and the crossing carriageway. The mouth of a street has round
// corners, so its edge line stops about a metre earlier; a yard entrance has nearly none.
export const GAP=1,LANE=.3
const gapOf=w=>w>=4.7?GAP:LANE
import {kerbs} from './road-surface.js'
const areas=new WeakMap()
// Per list of roads: keep, the narrow streets with painted edges, and moved(x,z), whether the
// asphalt there was shifted. fitRoads() writes it, roadkit.js asks.
export const edged=new WeakMap()

export function roadArea(roads){
 if(areas.get(roads)?.count===roads.length)return areas.get(roads).area
 const list=[],grid=new Map(),nodes=new Map()
 const key=p=>round(p[0]*10)+','+round(p[1]*10)
 roads.forEach((r,i)=>{
  if(r[0]!=='road'||r[2].length<2)return
  const p=r[2],row={i,w:r[1],h:r[1]/2,path:p,bridge:!!r[4]}
  list[i]=row
  p.forEach((q,k)=>{const n=key(q);if(!nodes.has(n))nodes.set(n,[]);nodes.get(n).push([row,k])})
 })
 // Two roads that end in the same point and go straight on are one street in two pieces. The
 // straightest pair wins, a wider road rather goes on as a wide one. Only two arms are always
 // one street, however sharp the bend.
 const joined=new Map(),shared=new Set(),caps=new Map()
 for(const arms of nodes.values()){
  if(arms.length<2)continue
  for(const [a] of arms)for(const [b] of arms)if(a!==b)shared.add(a.i*65536+b.i)
  const ends=arms.filter(([r,k])=>k===0||k===r.path.length-1).map(([r,k])=>{
   const p=r.path[k],q=r.path[k?k-1:1],l=hypot(q[0]-p[0],q[1]-p[1])||1
   return {r,p,x:(q[0]-p[0])/l,z:(q[1]-p[1])/l}
  })
  const pairs=[]
  for(let a=0;a<ends.length;a++)for(let b=a+1;b<ends.length;b++){
   const A=ends[a],B=ends[b],bend=acos(max(-1,min(1,-(A.x*B.x+A.z*B.z))))*57.3
   if(A.r!==B.r&&(arms.length===2||bend<50))pairs.push([bend+8*abs(A.r.w-B.r.w),A,B])
  }
  const used=new Set(),through=arms.filter(([r,k])=>k>0&&k<r.path.length-1).map(([r,k])=>[r.path[k+1][0]-r.path[k-1][0],r.path[k+1][1]-r.path[k-1][1]])
  for(const [,A,B] of pairs.sort((a,b)=>a[0]-b[0])){
   if(used.has(A)||used.has(B))continue
   used.add(A).add(B)
   if(arms.length>2)through.push([A.x-B.x,A.z-B.z])
   for(const [u,v] of [[A,B],[B,A]]){const k=u.r.i*65536+v.r.i;if(!joined.has(k))joined.set(k,[]);joined.get(k).push(u.p)}
  }
  // A side street ends along the axis of the street it opens into, also when it comes in askew.
  // Else a corner of its square end would reach the far side of that street.
  for(const e of ends)if(through.length&&!used.has(e)){
   const [x,z]=through[0],l=hypot(x,z)||1,side=(-z*e.x+x*e.z)/l
   if(abs(side)>.2)caps.set(e.r.i*2+(e.p!==e.r.path[0]),[e.p[0],e.p[1],-z/l*Math.sign(side),x/l*Math.sign(side)])
  }
 }
 const strips=[]
 for(const r of list){
  if(!r)continue
  const p=r.path
  for(let k=1;k<p.length;k++){
   const [x,z]=p[k-1],[X,Z]=p[k],L=hypot(X-x,Z-z);if(L<.01)continue
   const dx=(X-x)/L,dz=(Z-z)/L
   // In a bend the outer corner between two straight pieces belongs to the road as well.
   const turn=q=>{if(!q)return 0;const l=hypot(q[2]-q[0],q[3]-q[1]);if(l<.01)return 0;const c=max(-1,min(1,((q[2]-q[0])*dx+(q[3]-q[1])*dz)/l));return min(r.h,r.h*tan(acos(c)/2))}
   strips.push({r,x,z,dx,dz,L,e0:turn(k>1&&[...p[k-2],x,z]),e1:turn(p[k+1]&&[X,Z,...p[k+1]]),first:k===1,last:k===p.length-1,
    c0:k===1&&caps.get(r.i*2)||null,c1:k===p.length-1&&caps.get(r.i*2+1)||null})
  }
 }
 for(const s of strips){
  const m=s.r.h+6,X=s.x+s.dx*s.L,Z=s.z+s.dz*s.L
  for(let i=floor((min(s.x,X)-m)/CELL);i<=floor((max(s.x,X)+m)/CELL);i++)for(let j=floor((min(s.z,Z)-m)/CELL);j<=floor((max(s.z,Z)+m)/CELL);j++){
   const k=at(i,j),l=grid.get(k);if(l)l.push(s);else grid.set(k,[s])
  }
 }
 const near=(x,z)=>grid.get(at(floor(x/CELL),floor(z/CELL)))||[]
 // May road a be cut by a strip of road b beside this point? A bridge has nothing to do with the
 // street below. 'on' means b is the same street going on.
 function relation(a,s,x,z){
  const b=s.r;if(a===b)return null
  const k=a.i*65536+b.i
  if((a.bridge||b.bridge)&&!shared.has(k))return null
  const on=joined.get(k)
  return on&&on.some(p=>hypot(p[0]-x,p[1]-z)<a.h+b.h+4)?'on':'cross'
 }
 // Metres from both ends of a strip to a point beside it, negative beyond the end.
 const from=(s,x,z,u)=>s.c0?(x-s.c0[0])*s.c0[2]+(z-s.c0[1])*s.c0[3]:u
 const to=(s,x,z,u)=>s.c1?(x-s.c1[0])*s.c1[2]+(z-s.c1[1])*s.c1[3]:s.L-u
 // How deep a point of road a lies in the carriageway of another one, in metres, 0 when free.
 // more widens that carriageway. back lengthens a street that ends here, so the far half of a
 // T junction counts too.
 function depth(x,z,a,{more=0,back=0}={}){
  // A round corner belongs to the junction, not to one of its streets.
  const c=kerbs.get(roads)?.corner(x,z)??9
  let best=c<more?more-c:0
  for(const s of near(x,z)){
   const u=(x-s.x)*s.dx+(z-s.z)*s.dz,v=abs(-(x-s.x)*s.dz+(z-s.z)*s.dx)
   if(v>=s.r.h+more)continue
   const p=from(s,x,z,u)+(s.first?back:s.e0),q=to(s,x,z,u)+(s.last?back:s.e1);if(p<=0||q<=0)continue
   if(a){const how=relation(a,s,x,z);if(!how||how==='on')continue}
   best=max(best,min(s.r.h+more-v,s.first?p:9,s.last?q:9))
  }
  return best
 }
 const area={list,strips,near,relation,depth,from,to}
 areas.set(roads,{count:roads.length,area})
 return area
}

// Streets under 6.5 m that keep their painted edges. The town paints edge lines on streets that
// carry through traffic, a housing street has plain asphalt. The map has no tag for it, so this is
// an estimate from the network: a street with a name that leads from one main street to another
// (I ulica, II. ulica, Rudarska, Pasage Gogica, Mese Selimovica), and the one-way links between
// two main roads. Roads of 6.5 m and more are not asked, they keep every line.
export function paintedEdges(roads,rules=[]){
 const wide=6.5,keep=new Set(),at=new Map(),key=p=>round(p[0]*10)+','+round(p[1]*10)
 roads.forEach((r,i)=>{if(r[0]==='road')for(const p of r[2]){const k=key(p);if(!at.has(k))at.set(k,new Set());at.get(k).add(i)}})
 const main=p=>[...at.get(key(p))||[]].some(i=>roads[i][1]>=wide)
 const done=new Set()
 roads.forEach((r,i)=>{
  if(r[0]!=='road'||r[1]>=wide||r[1]<4.7||done.has(i))return
  if(rules[i]?.dir&&main(r[2][0])&&main(r[2].at(-1)))keep.add(i)
  if(!r[3])return
  const part=[i],meets=[];done.add(i)
  for(let k=0;k<part.length;k++)for(const p of roads[part[k]][2]){
   if(main(p))meets.push(p)
   for(const j of at.get(key(p)))if(!done.has(j)&&roads[j][3]===r[3]&&roads[j][1]<wide&&roads[j][1]>=4.7){done.add(j);part.push(j)}
  }
  if(meets.some(a=>meets.some(b=>hypot(a[0]-b[0],a[1]-b[1])>100)))for(const j of part)keep.add(j)
 })
 return keep
}

// Repeats the line painting of city.py on the original centrelines and notes every corner in
// millimetres, as the mesh stores them. Returns find(x,z of three corners in metres), which gives
// {road, side: -1 left, 0 centre, 1 right, d: metres along the road per corner} or null for
// everything else that has the paint material (parking bays, kiosks).
export function baseLines(roads){
 const size=1<<19,mask=size-1,X=new Int32Array(size),Z=new Int32Array(size),own=new Int32Array(size).fill(-1),D=new Float32Array(size)
 const slot=(x,z)=>(Math.imul(x,73856093)^Math.imul(z,19349663))>>>7&mask
 const put=(x,z,o,d)=>{x=round(x*1000);z=round(z*1000);let k=slot(x,z);while(own[k]>=0)k=k+1&mask;X[k]=x;Z[k]=z;own[k]=o;D[k]=d}
 roads.forEach(([kind,w,path],r)=>{
  if(kind!=='road'||w<5)return
  const p=[path[0]]
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i],n=ceil(hypot(a[0]-b[0],a[1]-b[1])/9)
   for(let j=1;j<=n;j++)p.push([a[0]+(b[0]-a[0])*(j/n),a[1]+(b[1]-a[1])*(j/n)])
  }
  const dirs=p.slice(1).map((b,i)=>{const a=p[i],l=max(.001,hypot(a[0]-b[0],a[1]-b[1]));return [-(b[1]-a[1])/l,(b[0]-a[0])/l]})
  const off=(j,s)=>{const u=dirs[max(0,j-1)],v=dirs[min(dirs.length-1,j)],x=(u[0]+v[0])/2,z=(u[1]+v[1])/2,f=s/max(.47,x*x+z*z);return [p[j][0]+x*f,p[j][1]+z*f]}
  let d=0
  for(let j=0;j<p.length;j++){
   if(j)d+=hypot(p[j][0]-p[j-1][0],p[j][1]-p[j-1][1])
   for(const l of [-1,1])for(const e of [-.067,.067]){const q=off(j,l*w/2+e);put(q[0],q[1],r*3+l+1,d)}
   if(w<6.5||j+1===p.length)continue
   const long=hypot(p[j+1][0]-p[j][0],p[j+1][1]-p[j][1])
   for(const s of [-.075,.075]){
    const a=off(j,s),b=off(j+1,s)
    for(const t of [.22,.7])put(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,r*3+1,d+long*t)
   }
  }
 })
 function hits(x,z,out){
  x=round(x*1000);z=round(z*1000);out.length=0
  for(const [a,b] of around){
   for(let k=slot(x+a,z+b);own[k]>=0;k=k+1&mask)if(X[k]===x+a&&Z[k]===z+b)out.push(k)
   if(out.length&&a===0&&b===0)break
  }
  return out
 }
 const A=[],B=[],C=[]
 return (ax,az,bx,bz,cx,cz)=>{
  for(const u of hits(ax,az,A))for(const v of hits(bx,bz,B))if(own[u]===own[v]&&abs(D[u]-D[v])<9.1)for(const w of hits(cx,cz,C))
   if(own[w]===own[u]&&abs(D[u]-D[w])<9.1)return {road:floor(own[u]/3),side:own[u]%3-1,d:[D[u],D[v],D[w]]}
  return null
 }
}
const around=[[0,0]];for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)if(a||b)around.push([a,b])

// Takes the triangles of a paint mesh in their final place and returns the rows for roadEdges():
// what is left of each line outside the junctions. owner(i) gives the line of triangle i, rowOf
// the pieces of road area that a road of the base mesh has become. A centre line gives way to a
// real street, also where that one ends at it, but not to a yard entrance at the side.
export function cutLines(a,area,owner,rowOf){
 const rows=[],runs=new Map(),stats={edge:[0,0],centre:[0,0]}
 const metres=(o,s)=>o.side?s/.134:s/.15,kind=o=>o.side?'edge':'centre'
 for(let i=0;i<a.length;i+=9){
  const o=owner(i/9);if(!o)continue
  const p=[0,3,6].map(k=>[a[i+k],a[i+k+2]]),at=([s,t])=>{const r=1-s-t;return [p[0][0]*s+p[1][0]*t+p[2][0]*r,p[0][1]*s+p[1][1]*t+p[2][1]*r]}
  const size=q=>{let s=0;const w=q.map(at);for(let k=2;k<w.length;k++)s+=(w[k-1][0]-w[0][0])*(w[k][1]-w[0][1])-(w[k][0]-w[0][0])*(w[k-1][1]-w[0][1]);return abs(s)/2}
  // The long side of the triangle runs along the line.
  let lx=0,lz=0,ll=0;for(const [u,v] of [[0,1],[1,2],[2,0]]){const x=p[v][0]-p[u][0],z=p[v][1]-p[u][1],l=hypot(x,z);if(l>ll)lx=x/l,lz=z/l,ll=l}
  const mx=(p[0][0]+p[1][0]+p[2][0])/3,mz=(p[0][1]+p[1][1]+p[2][1])/3,self=rowOf(o.road,mx,mz)
  stats[kind(o)][0]+=metres(o,size([[1,0],[0,1],[0,0]]))
  let polys=[[[1,0],[0,1],[0,0]]],cut=false
  const strips=new Set();for(const [x,z] of [...p,[mx,mz]])for(const s of area.near(x,z))strips.add(s)
  for(const s of strips){
   if(!polys.length)break
   const u=(mx-s.x)*s.dx+(mz-s.z)*s.dz,v=abs(-(mx-s.x)*s.dz+(mz-s.z)*s.dx)
   if(v>s.r.h+GAP+ll||u<-s.r.h-ll||u>s.L+s.r.h+ll||rowOf.same?.(o.road,s.r))continue
   const how=area.relation(self,s,mx,mz);if(!how)continue
   const gap=how==='on'?-.15:gapOf(s.r.w)*abs(lx*s.dz-lz*s.dx),wide=s.r.h+gap
   // A street that ends at the centre line takes the whole dash with it, not half its width.
   const over=o.side?0:s.r.w>=4.7?.3:-.3,e0=s.first?over:s.e0,e1=s.last?over:s.e1
   const planes=[
    ([x,z])=>wide-(-(x-s.x)*s.dz+(z-s.z)*s.dx),([x,z])=>wide+(-(x-s.x)*s.dz+(z-s.z)*s.dx),
    ([x,z])=>area.from(s,x,z,(x-s.x)*s.dx+(z-s.z)*s.dz)+e0,([x,z])=>area.to(s,x,z,(x-s.x)*s.dx+(z-s.z)*s.dz)+e1]
   const next=[]
   for(const poly of polys){
    let rest=poly;const free=[]
    for(const f of planes){
     const [out,inn]=split(rest,q=>f(at(q)))
     if(out.length>2)free.push(out)
     rest=inn;if(rest.length<3)break
    }
    if(rest.length<3||size(rest)<2e-4)next.push(poly)
    else{cut=true;next.push(...free.filter(q=>size(q)>2e-4))}
   }
   polys=next
  }
  const range=q=>{const d=q.map(([s,t])=>o.d[0]*s+o.d[1]*t+o.d[2]*(1-s-t));return [min(...d),max(...d)]}
  const id=o.road*3+o.side+1;if(!runs.has(id))runs.set(id,[])
  for(const q of polys)runs.get(id).push({i,o,q,cut,r:range(q),l:metres(o,size(q))})
  if(cut&&!polys.length)rows.push([i/3,[]])
 }
 // What is left between two mouths is only worth painting when it still reads as a line.
 const keep=new Map()
 for(const [id,list] of runs){
  list.sort((u,v)=>u.r[0]-v.r[0])
  for(let k=0;k<list.length;){
   let end=list[k].r[1],n=k+1,cut=list[k].cut
   while(n<list.length&&list[n].r[0]<end+.05){end=max(end,list[n].r[1]);cut||=list[n].cut;n++}
   const drop=cut&&end-list[k].r[0]<(id%3===1?1:1.5)
   for(;k<n;k++){const t=list[k];if(!drop)stats[kind(t.o)][1]+=t.l;if(!t.cut&&!drop)continue;if(!keep.has(t.i))keep.set(t.i,[]);if(!drop)keep.get(t.i).push(t.q)}
  }
 }
 for(const [i,polys] of keep){const out=[];for(const q of polys)for(let k=2;k<q.length;k++)out.push(q[0],q[k-1],q[k]);rows.push([i/3,out])}
 return {rows:rows.sort((u,v)=>u[0]-v[0]),stats}
}
// A convex polygon in shares of its triangle, cut by a line: [the part below zero, the part above].
function split(poly,f){
 const out=[],inn=[],v=poly.map(f)
 for(let i=0;i<poly.length;i++){
  const j=(i+1)%poly.length,a=poly[i],b=poly[j]
  if(v[i]>=0)inn.push(a);if(v[i]<=0)out.push(a)
  if(v[i]*v[j]<0){const t=v[i]/(v[i]-v[j]),q=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];inn.push(q);out.push(q)}
 }
 return [v.every(x=>x>=0)?[]:out,v.every(x=>x<=0)?[]:inn]
}
