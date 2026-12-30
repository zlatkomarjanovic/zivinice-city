// Seats buildings in the cut terrain. The underpass cut (highway.js) and the lowered
// Oskova banks (mobility.js) change height within one house by up to 3.7 m. Applied
// to every vertex, they sheared 63 buildings. Here a building moves as one body, by
// the cut at the centre of its footprint, which is also where homes-dress.js takes its
// floor height. Only the foundation ring follows the local ground.
import {seatPlan} from './engine/seat-plan.js'
import {oskova} from './mobility.js'
import {streetCut} from './highway.js'
import {inside,edgeDistance} from './street-building-geo.js'
import {fitBaseShells} from './refit-lots.js'
import {middle} from './geo-shell.js'
const {hypot,min,max,floor}=Math

// Materials that lie on the ground. They keep the cut per vertex.
const land=new Set(['grass','park','yard','plaza','square','forest','pitch','path','road','stripe','water','rail','field'])
// roofs overhang their walls by about a metre
const EAVES=1.5,CELL=32
// A post, a sill or a porch roof has fewer triangles than this, a house has more.
const SMALL=24

export function seats(D,ground){
 const fit=fitBaseShells(D)
 const cut=(x,z)=>oskova(x,z)+streetCut(x,z)
 const cells=new Map(),shift=new Array(D.blocks.length),beside=[]
 const key=(x,z)=>floor(x/CELL)*4096+floor(z/CELL)
 const enter=(ring,here,open)=>{
  const xs=ring.map(q=>q[0]),zs=ring.map(q=>q[1])
  for(let a=floor((min(...xs)-EAVES)/CELL);a<=floor((max(...xs)+EAVES)/CELL);a++)for(let b=floor((min(...zs)-EAVES)/CELL);b<=floor((max(...zs)+EAVES)/CELL);b++){
   const k=a*4096+b
   if(!cells.has(k)){if(!open)continue;cells.set(k,[])}
   cells.get(k).push([ring,here])
  }
 }
 D.blocks.forEach(([p],i)=>{
  if(!p?.length)return
  const ring=[...new Map(p.map(q=>[q[0]+','+q[1],q])).values()],[cx,cz]=middle(ring),here=cut(cx,cz)
  if(!here&&!ring.some(q=>cut(q[0],q[1]))){beside.push(ring);return}
  shift[i]=here
  enter(ring,here,true)
 })
 // A neighbour on level ground has to be known too, or its eaves go down with the next house.
 for(const ring of beside)enter(ring,0,false)
 // The move of the building at a point, undefined where none stands.
 function at(x,z,reach=0){
  const list=cells.get(key(x,z))
  if(!list)return
  let best=reach,found
  for(const [ring,here] of list){
   if(inside(ring,x,z))return here
   if(!reach)continue
   const d=edgeDistance(ring,x,z)
   if(d<best){best=d;found=here}
  }
  return found
 }
 // Small parts beside a wall move in one piece. Face by face, a post lost the sides that
 // look away from the house and a porch roof the corner that lies further out.
 function whole(P,near){
  const root=near.map((_,i)=>i),seen=new Map(),find=i=>{while(root[i]!==i)i=root[i]=root[root[i]];return i}
  near.forEach(([i],n)=>{
   for(let k=i;k<i+9;k+=3){
    const v=P[k]+','+P[k+1]+','+P[k+2],m=seen.get(v)
    if(m===undefined)seen.set(v,n);else root[find(n)]=find(m)
   }
  })
  const parts=new Map()
  near.forEach((t,n)=>{const r=find(n);if(parts.has(r))parts.get(r).push(t);else parts.set(r,[t])})
  for(const part of parts.values()){
   const known=part.find(t=>t[1]!==undefined)
   // Two attached houses can share the corners of a wall. Those faces stay with their own house.
   if(part.length>SMALL||part.every(t=>t[1]!==undefined&&(t[2]||t[1]===part[0][1])))continue
   let bottom=1e9,top=-1e9,x=0,z=0
   for(const [i] of part)for(let k=i;k<i+9;k+=3){const h=P[k+1]-ground(P[k],P[k+2])+cut(P[k],P[k+2]);bottom=min(bottom,h);top=max(top,h);x+=P[k]/part.length/3;z+=P[k+2]/part.length/3}
   // steps and low walls lie on the ground, everything else hangs on the house
   const own=top>2?at(x,z,EAVES+.5)??known?.[1]:bottom>.3?known?.[1]:undefined
   for(const t of part){t[1]=own;t[4]=own!==undefined&&bottom<0}
  }
 }
 function graded(P,i,move,foundation,low,foot){
  if(foot){
   for(let k=i;k<i+9;k+=3){const c=cut(P[k],P[k+2]);P[k+1]+=P[k+1]<ground(P[k],P[k+2])-c?min(move,c):move}
   return
  }
  for(let k=i;k<i+9;k+=3){
   const y=P[k+1],a=P[k],b=P[k+2]
   P[k+1]=y+move
   // Only the lower edge of an upright foundation reaches underground.
   if(!foundation||y>=low+.01)continue
   const here=ground(a,b)
   if(y>=here-cut(a,b)-.4)continue
   let bottom=here
   for(const d of [2,5,8])bottom=min(bottom,ground(a+d,b),ground(a-d,b),ground(a,b+d),ground(a,b-d))
   P[k+1]=min(P[k+1],bottom-.3)
  }
 }
 let plan=null
 return {
  terrain:name=>land.has(name),
  shift:i=>shift[i]||0,
  // Heights of one base mesh part, three vertices per triangle.
  prepare:(ints,relief,source)=>!!(plan=seatPlan(D,ints,relief,source)),
  place(P,name,part,record){
   if(land.has(name)){
    // the street cut follows in cutSurface, after the ground is refined
    for(let i=0;i<P.length;i+=3)P[i+1]+=oskova(P[i],P[i+2])
    return
   }
   if(!record&&plan?.(part,P))return
   fit(P,name)
   const near=[]
   for(let i=0;i<P.length;i+=9){
    const x=(P[i]+P[i+3]+P[i+6])/3,z=(P[i+2]+P[i+5]+P[i+8])/3
    if(!cells.has(key(x,z))){
     for(let k=i;k<i+9;k+=3)P[k+1]+=cut(P[k],P[k+2])
     continue
    }
    // A wall stands on the outline. Step back along its normal, into its own house,
    // so that two attached houses do not share a wall.
    const ax=P[i+3]-P[i],ay=P[i+4]-P[i+1],az=P[i+5]-P[i+2],bx=P[i+6]-P[i],by=P[i+7]-P[i+1],bz=P[i+8]-P[i+2]
    const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx,flat=hypot(nx,nz),upright=flat>hypot(nx,ny,nz)*.7
    const low=min(P[i+1],P[i+4],P[i+7]),high=low>ground(x,z)-cut(x,z)+2
    let move
    if(upright)move=at(x-nx/flat*.25,z-nz/flat*.25)
    move??=at(x,z,high?EAVES:0)
    near.push([i,move,upright,low])
   }
   if(name!=='flat')whole(P,near)
   for(const [i,move,upright,low,foot] of near){
    if(move===undefined){
     for(let k=i;k<i+9;k+=3)P[k+1]+=cut(P[k],P[k+2])
     continue
    }
    const foundation=name==='flat'&&upright
    record?.(i,move,foundation,foot)
    graded(P,i,move,foundation,low,foot)
   }
  },
  // Stored heights of the facades, doors and entrance paths were taken on the uncut
  // ground. They move with their building.
  rows(housing,corridor){
   const lift=(list,index)=>{for(const r of list||[])if(r[0]!=null&&r[index]!=null&&shift[r[0]])r[index]+=shift[r[0]]}
   lift(corridor?.facades,3);lift(housing?.doors,4);lift(housing?.links,8)
  }
 }
}
