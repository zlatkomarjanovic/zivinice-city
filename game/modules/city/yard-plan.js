// The plots of the family houses: one plan for fences, gates, drives, gardens and the things in them.
//
// Before, three modules drew their own fences around the same house and none knew the others
// (homes.js at the gate, homes-dress.js in front, home-gardens.js behind). Now a plot is the
// ground around a house up to the back of the footway, half way to the neighbours, and an
// estimated depth. Two plots share one line, so a boundary carries one fence and no two plots
// overlap. A fence opens where a drive or a walk crosses it.
// Plots are estimates from houses and streets, not the land register. Everything is drawn from the
// number of the house, so a plot is the same on every visit.
//
//   const plan=yardPlan({D,housing,ground,kerb,walks,sites,kind,fixed})
//   plan.yard(i)   {lines:[{kind,a,b,gate,front}],items:[{name,x,z,yaw,scale}],slabs:[{pts,mat}],trees,spots,cars}
const {hypot,floor,ceil,min,max,abs,round,sin,cos,atan2,PI}=Math
const rngOf=id=>{let s=(Math.abs(id)*2246822519+7717)>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
const inside=(p,x,z)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[i],[u,v]=p[j];if((b>z)!==(v>z)&&x<(u-a)*(z-b)/(v-b)+a)c=!c}return c}
const near=(a,b,c,d,x,z)=>{const u=c-a,v=d-b,t=max(0,min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));return [a+u*t,b+v*t]}
const wallDist=(p,x,z)=>{let d=1e9;for(let i=0,j=p.length-1;i<p.length;j=i++){const q=near(...p[j],...p[i],x,z);d=min(d,hypot(q[0]-x,q[1]-z))}return d}
function hull(p){
 const q=p.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]),side=(l)=>{const h=[];for(const c of l){while(h.length>1){const [a,b]=h.slice(-2);if((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])<=0)h.pop();else break}h.push(c)}h.pop();return h}
 return [...side(q),...side(q.reverse())]
}
// Nearest points of two outlines.
function gapOf(A,B){
 let best={d:1e9}
 for(const [P,Q,flip] of [[A,B,0],[B,A,1]])for(const [x,z] of P){
  if(inside(Q,x,z))return {d:0}
  for(let i=0,j=Q.length-1;i<Q.length;j=i++){const q=near(...Q[j],...Q[i],x,z),d=hypot(q[0]-x,q[1]-z);if(d<best.d)best=flip?{d,a:q,b:[x,z]}:{d,a:[x,z],b:q}}
 }
 return best
}
// Keeps the side n.x<=c of a convex outline. Each corner carries the tag of the edge that starts there.
function clip(p,nx,nz,c,tag){
 const out=[]
 for(let i=0;i<p.length;i++){
  const a=p[i],b=p[(i+1)%p.length],da=nx*a.x+nz*a.z-c,db=nx*b.x+nz*b.z-c
  if(da<=0)out.push(a)
  if((da<0&&db>0)||(da>0&&db<0)){const t=da/(da-db),q={x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,tag:da<0?tag:a.tag};out.push(q)}
 }
 return out
}
const REACH=34
const FRONT=[['fence_metal',.28],['fence_wrought',.15],['fence_blockwall',.15],['fence_timber',.16],['fence_chainlink',.08],['plant_hedge_1m',.1],['',.08]]
const SIDE=[['fence_chainlink',.44],['fence_timber',.2],['fence_planks',.14],['plant_hedge_1m',.07],['',.15]] // drawn only where sparse() lets a plot be closed
const BACK=[['fence_chainlink',.4],['fence_timber',.22],['fence_planks',.38]]
const draw=(l,r)=>{for(const [k,w] of l)if((r-=w)<0)return k;return l.at(-1)[0]}
import {onPaving} from './paved-mask.js'
import {yardClear} from './m18-clearance.js'
export const unitOf=k=>k==='plant_hedge_1m'||k==='gate_wicket'?1:k==='gate_sliding'?4:k==='gate_swing'?3.6:2.5

export function yardPlan({D,housing,ground,kerb,walks,sites,has=()=>true,fixed=[],paved=()=>false,posts=()=>[]}){
 let count=-1,polys,hulls,box,cells,roads,ways,plots,done,fixedCells,woods,postCells
 const C=32,key=(a,b)=>a*8192+b,site=new Set(sites)
 const put=(m,o,x0,z0,x1,z1)=>{for(let a=floor(x0/C);a<=floor(x1/C);a++)for(let b=floor(z0/C);b<=floor(z1/C);b++){const k=key(a,b);if(!m.has(k))m.set(k,[]);m.get(k).push(o)}}
 const seek=(m,x0,z0,x1,z1)=>{const s=new Set();for(let a=floor(x0/C);a<=floor(x1/C);a++)for(let b=floor(z0/C);b<=floor(z1/C);b++)for(const o of m.get(key(a,b))||[])s.add(o);return s}
 const linksOf=new Map(),doorOf=new Map()
 for(const r of housing.links)(linksOf.get(r[0])||linksOf.set(r[0],[]).get(r[0])).push(r)
 for(const r of housing.doors)doorOf.set(r[0],r)
 // The outlines are read again when a later module has added buildings.
 function index(){
  if(D.blocks.length===count)return
  count=D.blocks.length;plots=new Map();done=new Map();cells=new Map();roads=new Map();ways=new Map();fixedCells=new Map();postCells=new Map();for(const q of posts())put(postCells,q,q.x,q.z,q.x,q.z);polys=[];hulls=[];box=[]
  woods=new Map();for(const t of [...D.trees,...D.circles])put(woods,t,t[0],t[1],t[0],t[1])
  const open=new Set(D.openSites),gone=D.retired||new Set()
  D.blocks.forEach(([q,id],i)=>{
   let p=q;if(p.length>2&&p[0][0]===p.at(-1)[0]&&p[0][1]===p.at(-1)[1])p=p.slice(0,-1)
   polys[i]=p;if(p.length<3||open.has(id)||gone.has(id))return
   const h=hull(p);if(h.length<3)return
   hulls[i]=h;const xs=p.map(q=>q[0]),zs=p.map(q=>q[1]);box[i]=[min(...xs),min(...zs),max(...xs),max(...zs)];put(cells,i,...box[i])
  })
  for(const [kind,w,p,,bridge] of D.roads){if(bridge)continue;for(let k=1;k<p.length;k++){const [a,b]=p[k-1],[c,d]=p[k];put(roads,{a,b,c,d,w,kind},min(a,c),min(b,d),max(a,c),max(b,d))}}
  const way=(i,x,z,X,Z,w,car)=>put(ways,{i,x,z,X,Z,w,car},min(x,X)-3,min(z,Z)-3,max(x,X)+3,max(z,Z)+3)
  for(const [i,x,z,a,step,rx,rz,w,,,f] of housing.links){const ex=x+cos(a)*step,ez=z+sin(a)*step;way(i,x,z,ex,ez,w,!!(f&4));way(i,ex,ez,rx,rz,w,!!(f&4))}
  for(const p of fixed)for(let k=1;k<p.length;k++){const [a,b]=p[k-1],[c,d]=p[k];put(fixedCells,{a,b,c,d},min(a,c)-1,min(b,d)-1,max(a,c)+1,max(b,d)+1)}
 }
 const taken=(x,z)=>paved(x,z)||onPaving(x,z)||!!globalThis.__groundTaken?.(x,z)||!!globalThis.__streetClaimed?.(x,z)
 // The line between two houses, the same from both sides: n points from i to j.
 function between(i,j){
  if(i>j){const l=between(j,i);return l&&{nx:-l.nx,nz:-l.nz,c:-l.c}}
  const g=gapOf(hulls[i],hulls[j]);if(g.d>REACH)return null
  if(g.d>.5){const nx=(g.b[0]-g.a[0])/g.d,nz=(g.b[1]-g.a[1])/g.d;return {nx,nz,c:nx*(g.a[0]+g.b[0])/2+nz*(g.a[1]+g.b[1])/2}}
  // Attached houses: across the direction in which they overlap least.
  let best=null;const p=polys[i]
  let L=0,ax=1,az=0;for(let a=0,b=p.length-1;a<p.length;b=a++){const x=p[a][0]-p[b][0],z=p[a][1]-p[b][1],l=hypot(x,z);if(l>L){L=l;ax=x/l;az=z/l}}
  for(const [nx,nz] of [[ax,az],[-az,ax]]){
   const A=hulls[i].map(q=>q[0]*nx+q[1]*nz),B=hulls[j].map(q=>q[0]*nx+q[1]*nz),a0=min(...A),a1=max(...A),b0=min(...B),b1=max(...B),o=min(a1,b1)-max(a0,b0),s=a0+a1<b0+b1?1:-1
   if(!best||o<best.o)best={o,nx:nx*s,nz:nz*s,c:s*(min(a1,b1)+max(a0,b0))/2}
  }
  return best
 }
 function plot(i){
  if(plots.has(i))return plots.get(i)
  const h=hulls[i];if(!h){plots.set(i,null);return null}
  const [x0,z0,x1,z1]=box[i],cx=(x0+x1)/2,cz=(z0+z1)/2,r=rngOf(D.blocks[i][1]||i)
  // The street in front: that of the own walk, else the nearest.
  let f=null,fd=1e9;const link=linksOf.get(i)?.[0]
  const segs=[...seek(roads,x0-REACH,z0-REACH,x1+REACH,z1+REACH)]
  for(const s of segs){if(s.kind!=='road'||s.w<3)continue;const q=near(s.a,s.b,s.c,s.d,link?link[5]:cx,link?link[6]:cz),d=hypot(q[0]-(link?link[5]:cx),q[1]-(link?link[6]:cz))-s.w/2;if(d<fd){fd=d;f=s}}
  let fx=0,fz=1
  if(f){const l=hypot(f.c-f.a,f.d-f.b)||1,tx=(f.c-f.a)/l,tz=(f.d-f.b)/l,q=near(f.a,f.b,f.c,f.d,cx,cz),s=(q[0]-cx)*-tz+(q[1]-cz)*tx>0?1:-1;fx=-tz*s;fz=tx*s}
  else{const e=doorOf.get(i);if(e){fx=cos(e[3]);fz=sin(e[3])}}
  const sx=-fz,sz=fx,U=h.map(q=>(q[0]-cx)*sx+(q[1]-cz)*sz),V=h.map(q=>(q[0]-cx)*fx+(q[1]-cz)*fz)
  const u0=min(...U)-5-r()*5,u1=max(...U)+5+r()*5,v0=min(...V)-12-r()*13,v1=max(...V)+(f&&fd<26?26:7)
  const at=(u,v,tag)=>({x:cx+sx*u+fx*v,z:cz+sz*u+fz*v,tag})
  let p=[at(u0,v0,'back'),at(u1,v0,'side'),at(u1,v1,f&&fd<26?'far':'open'),at(u0,v1,'side')]
  const reach=[min(...p.map(q=>q.x)),min(...p.map(q=>q.z)),max(...p.map(q=>q.x)),max(...p.map(q=>q.z))],around=[...seek(cells,...reach)].filter(j=>j!==i)
  // Sheds and garages without a door of their own belong to the nearest house and are no neighbours.
  const small=j=>{const [a,b,c,d]=box[j];return (c-a)*(d-b)<62&&!linksOf.has(j)&&!doorOf.has(j)}
  const own=[],others=[]
  for(const j of around){
   if(small(j)&&!small(i)){
    const d=gapOf(h,hulls[j]).d;let mine=d<16
    if(mine)for(const k of seek(cells,box[j][0]-d,box[j][1]-d,box[j][2]+d,box[j][3]+d))if(k!==j&&k!==i&&!small(k)&&gapOf(hulls[k],hulls[j]).d<d-1e-6){mine=false;break}
    if(mine){own.push(j);continue}
   }
   others.push(j)
  }
  for(const j of others){const l=between(i,j);if(l)p=clip(p,l.nx,l.nz,l.c,j);if(p.length<3)break}
  // The nearest point of every piece of street. Where the next piece carries on past the end of one,
  // the end says nothing about the direction of the kerb: only the piece beside the house counts.
  const feet=p.length>2?segs.map(s=>{
   let best={d:1e9};for(let a=0,b=h.length-1;a<h.length;b=a++)for(const [x,z] of [h[a],near(...h[b],...h[a],s.a,s.b),near(...h[b],...h[a],s.c,s.d)]){const q=near(s.a,s.b,s.c,s.d,x,z),d=hypot(q[0]-x,q[1]-z);if(d<best.d)best={d,x,z,q}}
   best.end=hypot(best.q[0]-s.a,best.q[1]-s.b)<.05?[s.a,s.b]:hypot(best.q[0]-s.c,best.q[1]-s.d)<.05?[s.c,s.d]:null;return {s,best}
  }).filter(f=>f.best.d<=REACH):[]
  for(const {s,best} of feet){
   if(best.end&&s.kind==='road'&&feet.some(o=>o.s!==s&&o.s.kind==='road'&&[[o.s.a,o.s.b],[o.s.c,o.s.d]].some(e=>hypot(e[0]-best.end[0],e[1]-best.end[1])<.5)&&(o.best.d<best.d-.01||!o.best.end&&o.best.d<best.d+.3||feet.findIndex(f=>f.s===o.s)<feet.findIndex(f=>f.s===s)&&abs(o.best.d-best.d)<=.01)))continue
   if(best.d>REACH||best.d<.1)continue
   const nx=(best.q[0]-best.x)/best.d,nz=(best.q[1]-best.z)/best.d;let set=s.kind==='rail'?4.2:s.kind==='river'?2.2:s.kind==='path'?.55:.95
   if(s.kind==='road'&&walks){
    // Behind the footway where there is one.
    const l=hypot(s.c-s.a,s.d-s.b)||1,tx=(s.c-s.a)/l,tz=(s.d-s.b)/l
    for(const o of [-6,0,6]){const X=best.q[0]+tx*o-nx*s.w/2,Z=best.q[1]+tz*o-nz*s.w/2;for(let g=.4;g<5;g+=.3)if(walks.paved(X-nx*g,Z-nz*g))set=max(set,g+.45)}
   }
   p=clip(p,nx,nz,nx*best.q[0]+nz*best.q[1]-s.w/2-set,s.kind==='road'?'street':s.kind)
   if(p.length<3)break
  }
  if(p.length<3)p=null
  const P=p&&{i,p,cx,cz,fx,fz,sx,sz,own,others,near:[i,...own,...others],hasStreet:!!f&&fd<26}
  plots.set(i,P);return P
 }
 const holds=(p,x,z,m=0)=>{for(let k=0;k<p.length;k++){const a=p[k],b=p[(k+1)%p.length],l=hypot(b.x-a.x,b.z-a.z);if(l<.01)continue;if(((b.z-a.z)*(x-a.x)-(b.x-a.x)*(z-a.z))/l<m)return false}return true}
 const built=(P,x,z,m)=>{for(const j of P.near){const b=box[j];if(x<b[0]-m||x>b[2]+m||z<b[1]-m||z>b[3]+m)continue;if(inside(polys[j],x,z)||wallDist(polys[j],x,z)<m)return true}return false}
 function yard(i){
  index()
  if(done.has(i))return done.get(i)
  const out={lines:[],items:[],slabs:[],trees:[],spots:[],cars:[],beds:[],vines:[]};done.set(i,out)
  const P=plot(i),id=D.blocks[i][1]||i
  if(!P||taken(P.cx,P.cz)||abs(P.cx)>3950||abs(P.cz)>2950)return out
  const r=rngOf(id*3+11),{p,cx,cz,fx,fz,sx,sz}=P
  // Neighbours in the same street lean to the same kind of fence.
  const block=rngOf(floor(cx/70)*131+floor(cz/70)*7919+5)(),fence=[draw(FRONT,r()<.45?block:r()),draw(SIDE,r()),draw(BACK,r())]
  const X0=min(...p.map(q=>q.x)),X1=max(...p.map(q=>q.x)),Z0=min(...p.map(q=>q.z)),Z1=max(...p.map(q=>q.z))
  // Closed plots belong to the dense quarters, the scattered houses at the edge lie mostly open.
  let houses=0;for(const j of seek(cells,cx-70,cz-70,cx+70,cz+70))if(site.has(j))houses++
  const closed=min(1,houses/34),whole=[r(),r(),r()][0]<.4+.42*closed,
   // A plot is fenced all the way round or not at all. Three separate throws left single sides standing.
   shut={front:whole,side:whole,back:whole}
  const front=shut.front?fence[0]:'',side=shut.side?fence[1]:'',back=shut.back?fence[2]:''
  const paths=[...seek(ways,X0-14,Z0-14,X1+14,Z1+14)],mapped=[...seek(fixedCells,X0-14,Z0-14,X1+14,Z1+14)],around=P.others.filter(j=>site.has(j)),doors=[...P.near.flatMap(j=>[...(linksOf.get(j)||[]).map(l=>[l[1]+cos(l[3])*.5,l[2]+sin(l[3])*.5]),...(doorOf.has(j)?[[doorOf.get(j)[1]+cos(doorOf.get(j)[3])*.5,doorOf.get(j)[2]+sin(doorOf.get(j)[3])*.5]]:[])])]
  // Poles and signs in the line keep a gap, things keep half a metre.
  const postsNear=[...seek(postCells,X0-14,Z0-14,X1+14,Z1+14)]
  const bad=(x,z,tag,Q)=>built(P,x,z,.22)||Q&&built(Q,x,z,.22)||kerb.gap(x,z)<.35||walks?.paved(x,z)||taken(x,z)||postsNear.some(q=>hypot(q.x-x,q.z-z)<.3)||doors.some(q=>hypot(q[0]-x,q[1]-z)<.75)
   ||paths.some(w=>{const q=near(w.x,w.z,w.X,w.Z,x,z);return hypot(q[0]-x,q[1]-z)<w.w*.4+.05})||mapped.some(s=>{const q=near(s.a,s.b,s.c,s.d,x,z);return hypot(q[0]-x,q[1]-z)<1})
   // Loose ends of two neighbours close to each other: one fence is enough.
   ||tag!=='street'&&around.some(j=>{if(j>i||j===tag)return false;const o=plot(j);return !!o&&o.p.some((a,k)=>{const b=o.p[(k+1)%o.p.length],q=near(a.x,a.z,b.x,b.z,x,z);return hypot(q[0]-x,q[1]-z)<.9})})
  const links=linksOf.get(i)||[],gates=[]
  const runs=[]
  // ---- fences. The house with the lower number was there first: what it has built is not built again.
  const older=[];for(const j of seek(cells,X0-22,Z0-22,X1+22,Z1+22))if(j<i&&site.has(j))for(const l of yard(j).lines)if(max(l.a[0],l.b[0])>X0-9&&min(l.a[0],l.b[0])<X1+9&&max(l.a[1],l.b[1])>Z0-9&&min(l.a[1],l.b[1])<Z1+9)older.push(l)
  const there=(x,z,ux,uz)=>runs.some(l=>{const q=near(...l.a,...l.b,x,z),d=hypot(q[0]-x,q[1]-z);return d<.6&&min(hypot(x-l.a[0],z-l.a[1]),hypot(x-l.b[0],z-l.b[1]))>.7&&abs((l.b[0]-l.a[0])*ux+(l.b[1]-l.a[1])*uz)/l.len>.9})||older.some(l=>{const q=near(...l.a,...l.b,x,z),d=hypot(q[0]-x,q[1]-z);if(d>.75)return false;const u=l.b[0]-l.a[0],v=l.b[1]-l.a[1];return d<(abs(u*ux+v*uz)/(hypot(u,v)||1)>.88?.75:.28)})
  function edge(a,b,tag,kind,Q=null){
   const L=hypot(b.x-a.x,b.z-a.z);if(L<.8)return
   const ux=(b.x-a.x)/L,uz=(b.z-a.z)/L,cut=[]
   for(const w of paths){
    const dx=w.X-w.x,dz=w.Z-w.z,l=hypot(dx,dz);if(l<.05)continue
    const k=ux*dz-uz*dx;if(abs(k)<l*.12)continue
    const t=((w.x-a.x)*dz-(w.z-a.z)*dx)/k,s=((w.x-a.x)*uz-(w.z-a.z)*ux)/k
    if(s<-.6/l||s>1+.6/l||t<-2||t>L+2)continue
    const half=min(3,(w.car?max(1.75,w.w/2+.2):max(.55,w.w/2+.1))/max(.35,abs(k)/l));cut.push({t,half,w})
   }
   // A house without a mapped walk gets its wicket opposite the door.
   if(tag==='street'&&!links.length&&!gates.length){
    const e=doorOf.get(i),x=e?e[1]+cos(e[3])*1.2:cx+fx*2,z=e?e[2]+sin(e[3])*1.2:cz+fz*2,t=(x-a.x)*ux+(z-a.z)*uz
    if(t>1&&t<L-1){const X=a.x+ux*t,Z=a.z+uz*t,l=hypot(X-x,Z-z);let free=l<24;for(let k=1;k<l&&free&&e;k+=.6)free=!built(P,x+(X-x)*k/l,z+(Z-z)*k/l,.45)&&!taken(x+(X-x)*k/l,z+(Z-z)*k/l)
     if(free){cut.push({t,half:.55,w:{i,car:false,made:true}});if(e&&l>1){const nx=-(Z-z)/l*.5,nz=(X-x)/l*.5;out.slabs.push({pts:[[x-nx,z-nz],[x+nx,z+nz],[X+nx,Z+nz],[X-nx,Z-nz]],mat:'path'});paths.push({i,x,z,X,Z,w:1})}}}
   }
   const N=max(2,ceil(L/.35)),ok=[]
   for(let k=0;k<=N;k++){const t=L*k/N;ok.push(!cut.some(c=>abs(c.t-t)<c.half)&&!there(a.x+ux*t,a.z+uz*t,ux,uz)&&!bad(a.x+ux*t,a.z+uz*t,tag,Q))}
   const add=(t0,t1)=>{if(t1-t0>.7)runs.push({a:[a.x+ux*t0,a.z+uz*t0],b:[a.x+ux*t1,a.z+uz*t1],kind,front:tag==='street',len:t1-t0})}
   // Ends of an opening lie exactly at the gate.
   let from=-1
   const snap=(t,s)=>{for(const c of cut){const e=c.t+s*c.half;if(abs(e-t)<L/N+.02)return max(0,min(L,e))}return t}
   if(kind)for(let k=0;k<=N+1;k++){if(ok[k]&&k<=N){if(from<0)from=k}else if(from>=0){add(snap(L*from/N,1),snap(L*(k-1)/N,-1));from=-1}}
   if(tag==='street')for(const c of cut)if(c.w.i===i&&!gates.some(g=>g.w===c.w||hypot(g.a[0]-a.x-ux*(c.t-c.half),g.a[1]-a.z-uz*(c.t-c.half))<1.4)&&c.t-c.half>.1&&c.t+c.half<L-.1){
    const q0=[a.x+ux*(c.t-c.half),a.z+uz*(c.t-c.half)],q1=[a.x+ux*(c.t+c.half),a.z+uz*(c.t+c.half)]
    if(![q0,q1,[(q0[0]+q1[0])/2,(q0[1]+q1[1])/2]].some(q=>built(P,...q,.15)||kerb.gap(...q)<.3||older.some(l=>{const e=near(...l.a,...l.b,...q);return hypot(e[0]-q[0],e[1]-q[1])<.5})))gates.push({w:c.w,a:q0,b:q1,car:c.w.car})
   }
  }
  for(let k=0;k<p.length;k++){
   const a=p[k],b=p[(k+1)%p.length],tag=a.tag
   if(typeof tag==='number'){
    if(!site.has(tag)){edge(a,b,tag,side);continue}
    const o=plot(tag),q=o?.p.findIndex(e=>e.tag===i)
    if(!o||q<0){edge(a,b,tag,side);continue}
    if(tag<i)continue
    // The line as far as either plot needs it.
    const L=hypot(b.x-a.x,b.z-a.z);if(L<.05)continue
    const ux=(b.x-a.x)/L,uz=(b.z-a.z)/L,T=[0,L];for(const e of [o.p[q],o.p[(q+1)%o.p.length]])T.push((e.x-a.x)*ux+(e.z-a.z)*uz)
    const q0=min(T[2],T[3]),q1=max(T[2],T[3]),piece=(lo,hi)=>edge({x:a.x+ux*lo,z:a.z+uz*lo},{x:a.x+ux*hi,z:a.z+uz*hi},tag,side,o)
    if(q0>L+.2||q1<-.2){piece(0,L);piece(q0,q1)}else piece(min(0,q0),max(L,q1))
   }else if(tag==='street')edge(a,b,tag,front)
   else if(tag!=='far'&&tag!=='open')edge(a,b,tag,tag==='rail'||tag==='river'?'fence_chainlink':back)
  }
  // Leftovers that hang on nothing go.
  const touch=(q,o)=>hypot(q[0]-o.a[0],q[1]-o.a[1])<.5||hypot(q[0]-o.b[0],q[1]-o.b[1])<.5
  const kept=runs.filter(o=>o.len>4||built(P,...o.a,.7)||built(P,...o.b,.7)||gates.some(g=>touch(o.a,g)||touch(o.b,g))||runs.some(q=>q!==o&&(touch(o.a,q)||touch(o.b,q))))
  // The last look at every panel: not on a footway, through no other fence and beside none.
  function stands({a,b}){
   const u=b[0]-a[0],v=b[1]-a[1],L=hypot(u,v),n=max(2,ceil(L/.2)),all=[...older,...out.lines]
   for(let k=0;k<=n;k++)if(walks?.paved(a[0]+u*k/n,a[1]+v*k/n))return false
   return !all.some(o=>{
    const s=o.b[0]-o.a[0],t=o.b[1]-o.a[1],l=hypot(s,t),k=u*t-v*s
    if(abs(k)>1e-6){const p=((o.a[0]-a[0])*t-(o.a[1]-a[1])*s)/k,q=((o.a[0]-a[0])*v-(o.a[1]-a[1])*u)/k;if(min(p,1-p)*L>.2&&min(q,1-q)*l>.2)return true}
    if(abs(u*s+v*t)<.93*L*l)return false
    let m=0;for(let k=0;k<=5;k++){const e=near(...o.a,...o.b,a[0]+u*k/5,a[1]+v*k/5);if(hypot(e[0]-a[0]-u*k/5,e[1]-a[1]-v*k/5)<.72)m++}
    return m/6*L>.95
   })
  }
  for(const o of kept){
   const unit=unitOf(o.kind),n=max(1,round(o.len/unit))
   for(let k=0;k<n;k++){const q=t=>[o.a[0]+(o.b[0]-o.a[0])*t,o.a[1]+(o.b[1]-o.a[1])*t];const l={kind:o.kind,a:q(k/n),b:q((k+1)/n),front:o.front,house:i};if(stands(l))out.lines.push(l)}
  }
  // Single panels that hang on nothing go.
  out.lines=out.lines.filter(l=>out.lines.concat(older).some(o=>o!==l&&[l.a,l.b].some(q=>{const e=near(...o.a,...o.b,...q);return hypot(e[0]-q[0],e[1]-q[1])<.4}))||built(P,...l.a,.85)||built(P,...l.b,.85)||gates.some(g=>touch(l.a,g)||touch(l.b,g)))
  const fenced=out.lines.some(o=>o.front)
  if(fenced)for(const g of gates){
   const w=hypot(g.b[0]-g.a[0],g.b[1]-g.a[1]),yaw=atan2(-(g.b[1]-g.a[1]),g.b[0]-g.a[0])
   if(!(g.car&&r()<.35))out.lines.push({kind:g.car?r()<.6?'gate_sliding':'gate_swing':'gate_wicket',a:g.a,b:g.b,gate:true,house:i,w})
   for(const q of [g.a,g.b])out.items.push({name:'gate_pillar',x:q[0],z:q[1],yaw})
  }
  // ---- things. u runs along the long wall of the house, v away from the street.
  const h=polys[i];let L=0,ax=sx,az=sz
  for(let a=0,b=h.length-1;a<h.length;b=a++){const x=h[a][0]-h[b][0],z=h[a][1]-h[b][1],l=hypot(x,z);if(l>L){L=l;ax=x/l;az=z/l}}
  if(abs(ax*sx+az*sz)<.7)[ax,az]=[-az,ax]
  if(ax*sx+az*sz<0){ax=-ax;az=-az}
  const bx=az,bz=-ax,world=(u,v)=>[cx+ax*u+bx*v,cz+az*u+bz*v],loc=(x,z)=>[(x-cx)*ax+(z-cz)*az,(x-cx)*bx+(z-cz)*bz]
  const H=h.map(q=>loc(...q)),hu0=min(...H.map(q=>q[0])),hu1=max(...H.map(q=>q[0])),hv0=min(...H.map(q=>q[1])),hv1=max(...H.map(q=>q[1]))
  const Q=p.map(q=>loc(q.x,q.z)),pu0=min(...Q.map(q=>q[0])),pu1=max(...Q.map(q=>q[0])),pv0=min(...Q.map(q=>q[1])),pv1=max(...Q.map(q=>q[1]))
  const YAW=atan2(bx,bz) // local +z of a model looks away from the street
  const used=[],walls=[...older,...out.lines].map(l=>({a:l.a,b:l.b}))
  const onWay=(x,z,m)=>paths.some(w=>{const q=near(w.x,w.z,w.X,w.Z,x,z);return hypot(q[0]-x,q[1]-z)<w.w/2+m})
  function fits(u,v,w,d,{wall=.35,edge=.45,slope=.35}={}){
   for(const q of used)if(abs(q[0]-u)<(q[2]+w)/2&&abs(q[1]-v)<(q[3]+d)/2)return false
   const nu=max(1,ceil(w/1.1)),nv=max(1,ceil(d/1.1));let lo=1e9,hi=-1e9
   for(let a=0;a<=nu;a++)for(let b=0;b<=nv;b++){
    const [x,z]=world(u+w*(a/nu-.5),v+d*(b/nv-.5))
    if(!holds(p,x,z,edge)||built(P,x,z,wall)||onWay(x,z,.25))return false
    const g=ground(x,z);lo=min(lo,g);hi=max(hi,g);if(hi-lo>slope)return false
   }
   // No fence through it either: the lines cross the plot only where a neighbour was first.
   for(const l of walls){const [a,b]=l.uv??=[loc(...l.a),loc(...l.b)],n=5;for(let k=0;k<=n;k++)if(abs(a[0]+(b[0]-a[0])*k/n-u)<w/2+.3&&abs(a[1]+(b[1]-a[1])*k/n-v)<d/2+.3)return false}
   const [x,z]=world(u,v);if(postsNear.some(q=>hypot(q.x-x,q.z-z)<hypot(w,d)/2+.5))return false
   for(const [a,b] of [[0,0],[-.5,-.5],[.5,-.5],[-.5,.5],[.5,.5]]){const [X,Z]=world(u+a*w,v+b*d);if(kerb.gap(X,Z)<.5||walks?.paved(X,Z)||taken(X,Z))return false}
   for(const [a,b] of seek(woods,x-w,z-w,x+w,z+w)){const [tu,tv]=loc(a,b);if(abs(tu-u)<w/2+.35&&abs(tv-v)<d/2+.35)return false}
   return true
  }
  // The best free place by a score, lower is better.
  function seekPlace(w,d,score,o={}){
   let best=null,cost=1e9
   for(let v=o.from??hv1+d/2;v<=(o.to??pv1-d/2);v+=o.step||.9)for(let u=pu0+w/2;u<=pu1-w/2;u+=o.step||.9){const s=score(u,v);if(s<cost&&fits(u,v,w,d,o)){best=[u,v];cost=s}}
   if(best)used.push([best[0],best[1],w+(o.air??.5),d+(o.air??.5)])
   return best
  }
  const set=(name,q,turn=0,scale=1)=>{if(!q||!has(name))return;const [x,z]=world(...q);out.items.push({name,x,z,yaw:YAW+turn,scale})}
  const spot=(act,u,v,turn=0)=>{const [x,z]=world(u,v);if(holds(p,x,z,.2)&&!built(P,x,z,.3)&&!taken(x,z))out.spots.push({x,z,yaw:PI-(YAW+turn),act})}
  const deep=pv1-hv1,mid=(hu0+hu1)/2,village=kerb.gap(cx,cz)>14||r()<.4
  // A car on a drive that is long enough.
  for(const l of links)if(l[10]&4){
   const ex=l[1]+cos(l[3])*l[4],ez=l[2]+sin(l[3])*l[4],q=hypot(l[5]-ex,l[6]-ez);if(q<7.2||r()>.42)continue
   const dx=(l[5]-ex)/q,dz=(l[6]-ez)/q,x=ex+dx*2.9,z=ez+dz*2.9;out.cars.push([x,z,atan2(dx,-dz)])
   const [u,v]=loc(x,z);used.push([u,v,5,5]);out.spots.push({x:x-dz*1.5,z:z+dx*1.5,yaw:atan2(dz,dx),act:'washcar'})
  }
  // Behind the house: the terrace under vines at the wall, the work corner, washing, beds, fruit.
  if(deep>2.4){
   if(r()<.5){
    const q=seekPlace(3.6,3.2,(u,v)=>abs(u-mid)+v*3,{wall:.3})
    if(q){set('yard_pergola',q);if(r()<.75){set('yard_vine',q);const [x,z]=world(...q);out.vines.push([x,z,YAW])}set('yard_table_set',q);const s=world(...q),c=(a,b)=>[s[0]+ax*a+bx*b,s[1]+az*a+bz*b];out.slabs.push({pts:[c(-1.9,-1.8),c(1.9,-1.8),c(1.9,1.8),c(-1.9,1.8)],mat:'terrace'});spot('sit',q[0],q[1]+1.2,PI)
     if(r()<.55){const g=seekPlace(1.7,1.2,(u,v)=>abs(hypot(u-q[0],v-q[1])-3.6));if(g){set('yard_grill',g);spot('grill',g[0],g[1]+1.1,PI)}}}
   }else if(r()<.6){const q=seekPlace(2.6,2.4,(u,v)=>abs(u-mid)+v*2);if(q){set('yard_table_set',q);spot('sit',q[0],q[1]+1.1,PI)}}
   if(r()<.42){const q=seekPlace(3.4,2.9,(u,v)=>-v*1.2-abs(u-mid));if(q){set('yard_shed',q,PI);if(r()<.5){const w=seekPlace(2.6,.9,(u,v)=>hypot(u-q[0],v-q[1]),{air:.1});if(w){set('yard_firewood',w,PI);spot('chop',w[0],w[1]-1.6,0)}}}}
   else if(r()<.65){const q=seekPlace(2.6,.8,(u,v)=>v*4+abs(u-hu0),{wall:.08,step:.5});if(q){set('yard_firewood',q);spot('chop',q[0],q[1]+1.7,PI)}}
   if(r()<.42){const q=seekPlace(4.6,1.6,(u,v)=>abs(v-hv1-5)+abs(u-mid)*.3);if(q){set('yard_clothesline',q);spot('hang',q[0]-1,q[1]-1,0)}}
   if(r()<(village?.78:.5)){
    const across=1+floor(r()*2),rows=3+floor(r()*4)
    let q=null;for(const [m,n] of [[across,rows],[1,rows],[1,3],[1,2]]){q=seekPlace(3.1*m+.3,1.15*n+.3,(u,v)=>-v+abs(u-mid)*.4,{slope:1.1});if(!q)continue
     const rows=[],[gx,gz]=world(...q);let crop=floor(r()*6);out.beds.push({x:gx,z:gz,yaw:YAW,m,rows});for(let a=0;a<n;a++){if(r()<.6)crop=floor(r()*6);rows.push(crop);for(let b=0;b<m;b++)set('yard_bed_soil',[q[0]+(b-(m-1)/2)*3.1,q[1]+(a-(n-1)/2)*1.15],r()<.5?PI:0)}
     spot('dig',q[0]-3.1*m/2-.6,q[1],PI/2);break}
    // Retain the open ground next to the beds and the seeded layout
    // of the remaining yard, without inventing a structure on it.
    if(q&&r()<.28)seekPlace(3.2,5.2,(u,v)=>hypot(u-q[0],v-q[1]))
    if(r()<.35)set('yard_compost',seekPlace(1.4,1.4,(u,v)=>-v-abs(u-mid)))
   }
   if(village&&r()<.16)set('yard_coop',seekPlace(3,2.2,(u,v)=>-v-abs(u-mid)*.6),PI)
   if(r()<.06)set('yard_well',seekPlace(1.8,1.8,(u,v)=>abs(v-hv1-6)))
   if(r()<.16){const t=r()<.45,q=t?seekPlace(3.8,3.8,(u,v)=>abs(v-hv1-6)):seekPlace(3,2.4,(u,v)=>abs(v-hv1-6));if(q){set(t?'yard_trampoline':'yard_swing',q);spot('play',q[0]+2.4,q[1],PI/2)}}
   // Fruit trees stand in a row, mostly plums.
   const kinds=r()<.62?['tree_plum_a','tree_plum_b']:r()<.8?['tree_apple_a','tree_apple_b']:['tree_walnut_a'],many=r()<.25?0:1+floor(r()*(village?6:3));let first=null
   for(let k=0;k<many;k++){
    const q=seekPlace(3.2,3.2,(u,v)=>first?abs(hypot(u-first[0],v-first[1])-3.9*k)+(abs(v-first[1])<.6?0:3):-v*.6+abs(u-pu0-3)*.5,{edge:.2,slope:1.4,air:.2,wall:1.6});if(!q)break;first??=q
    const [x,z]=world(...q);out.trees.push([kinds[k%kinds.length],x,z,r()*6.28,.72+r()*.34])
   }
  }
  // Beside and before the house.
  const wallside={wall:.06,step:.5,from:pv0+.3,to:hv0-.2,air:.1}
  if(r()<.4){const q=seekPlace(1.7,.7,(u,v)=>-v*4+abs(u-mid),wallside);if(q){set('yard_bench',q,PI);spot('sit',q[0],q[1],PI)}}
  if(r()<.55){const n=2+floor(r()*3),q=seekPlace(n*.8,.8,(u,v)=>v+abs(u-mid)*.2,{edge:.3,from:pv0+.4,to:hv0-.4,air:.2,slope:.8});if(q)for(let k=0;k<n;k++)set('plant_rose_a',[q[0]+(k-(n-1)/2)*.8,q[1]],r()*6,.8+r()*.3)}
  if(r()<.17)set('yard_doghouse',seekPlace(1.5,1.9,(u,v)=>-abs(u-mid)*.6+abs(v-hv0),{from:pv0+1,to:pv1-1,step:1}),PI)
  if(r()<.3)set('yard_barrel',seekPlace(.7,.7,(u,v)=>v*3-abs(u-mid),{wall:.06,step:.5,air:.1}))
  if(r()<.14)set('yard_wheelbarrow',seekPlace(.9,1.6,(u,v)=>v+abs(u-hu1),{step:1}),r()*6)
  const gate=gates[0]
  if(gate&&r()<.5){const [gu,gv]=loc(...gate.b);set('yard_bin',seekPlace(.7,.7,(u,v)=>hypot(u-gu,v-gv),{from:pv0,to:hv0,step:.5,edge:.25,air:.1}),PI)}
  {const e=links[0]||doorOf.get(i);if(e&&r()<.5){const [u,v]=loc(e[1]+cos(e[3])*1.7,e[2]+sin(e[3])*1.7);spot('sweep',u+.9,v,PI)}}
  // Offline additions use the same collision and clearance tests, after the permanent layout.
  out.lines=out.lines.filter(l=>yardClear(...l.a,...l.b))
  out.items=out.items.filter(q=>q.name!=='gate_pillar'||yardClear(q.x,q.z))
  D.captureGarden?.({i,seekPlace,world,YAW,mid,hu0,hu1,deep,p,gates,bad,stands,there,fenced})
  return out
 }
 return {yard,plot:i=>{index();return plot(i)},sites}
}
