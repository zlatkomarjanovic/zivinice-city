// Room for the M-18 embankment. The slope was drawn 10 to 20 m wide on both sides,
// through 40 houses: their ground floors stood up to 2.4 m deep in grass and the house
// dressing was lifted off its shell. footings() returns a factor for the bank height,
// 1 in the open and 0 at a wall.
import {inside,edgeDistance,area} from './street-building-geo.js'
const {min,max,abs,floor,hypot}=Math
const NEAR=30,CELL=24,GAP=.3,RUN=3.2,VERGE=1.2

export function footings(D,path){
 const near=new Map(),cells=new Map(),key=(i,k)=>i*8192+k
 const spread=(map,box,reach,row)=>{
  for(let i=floor((box[0]-reach)/CELL);i<=floor((box[2]+reach)/CELL);i++)for(let k=floor((box[1]-reach)/CELL);k<=floor((box[3]+reach)/CELL);k++){
   const id=key(i,k);if(!map.has(id))map.set(id,[]);map.get(id).push(row)
  }
 }
 for(let j=1;j<path.length;j++){
  const [a,b]=path[j-1],[c,d]=path[j]
  spread(near,[min(a,c),min(b,d),max(a,c),max(b,d)],NEAR,1)
 }
 // A street that climbs the bank beside a house keeps its full width at one height.
 const lanes=new Map(),deck=new Set(path)
 for(const [kind,w,line,,bridge] of D.roads||[]){
  if(kind!=='road'||bridge||line.some(q=>deck.has(q)))continue
  for(let j=1;j<line.length;j++){
   const [a,b]=line[j-1],[c,d]=line[j],box=[min(a,c),min(b,d),max(a,c),max(b,d)]
   if(near.has(key(floor((a+c)/2/CELL),floor((b+d)/2/CELL)))||near.has(key(floor(a/CELL),floor(b/CELL)))||near.has(key(floor(c/CELL),floor(d/CELL))))spread(lanes,box,w/2+VERGE,[a,b,c-a,d-b,w/2])
  }
 }
 for(const [p,id] of D.blocks){
  // HIFA (238964241) stands on its own bench at the level of the road
  if(!p||p.length<3||id===238964241||D.openSites?.includes(id))continue
  const xs=p.map(q=>q[0]),zs=p.map(q=>q[1]),box=[min(...xs),min(...zs),max(...xs),max(...zs)]
  if(!near.has(key(floor((box[0]+box[2])/2/CELL),floor((box[1]+box[3])/2/CELL)))||abs(area(p))<12)continue
  spread(cells,box,GAP+RUN,[p,...box])
 }
 // outer: metres from the shoulder. Where a wall stands closer than the full run, the
 // slope gets steeper, so that the shoulder itself never sinks.
 const room=(x,z,outer)=>{
  const list=cells.get(key(floor(x/CELL),floor(z/CELL)))
  if(!list)return 1
  let e=1e9
  for(const [p,x0,z0,x1,z1] of list){
   if(max(x0-x,x-x1,z0-z,z-z1)>GAP+RUN)continue
   if(inside(p,x,z))return 0
   e=min(e,edgeDistance(p,x,z))
  }
  if(e>=GAP+RUN)return 1
  const run=min(RUN,max(.4,outer+e-GAP))
  let t=min(1,max(0,(e-GAP)/run))
  if(t>0&&t<1)for(const [a,b,dx,dz,half] of lanes.get(key(floor(x/CELL),floor(z/CELL)))||[]){
   const u=min(1,max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1))),off=hypot(a+u*dx-x,b+u*dz-z)-half
   if(off<VERGE)t=max(t,min(1,1-off/VERGE)*min(1,(e-GAP)/.3))
  }
  return t*t*(3-2*t)
 }
 room.near=(x,z)=>cells.has(key(floor(x/CELL),floor(z/CELL)))
 return room
}
