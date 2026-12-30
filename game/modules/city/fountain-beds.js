// The two round planters and five benches exported by city.py, Park furniture /
// Centre, are taken away: neither overhead picture shows a planter here, the
// planting stands in the ring bed (fountain-paths.js). Four benches stand on the
// outer side of the ring path.
import {basinAt} from './civic-garden.js'
const oldBeds=[[54,-302],[51,-290]]
const exportedSeats=[[35,-292],[44,-295],[51,-286],[60,-290],[45,-281]]
export const parkSeats=[-1,1].flatMap(i=>[-1,1].map(j=>basinAt(i*8.45,j*3.5)))
const {sin,cos}=Math
function trim(g,pins,r){
 const p=g.attributes.position,index=g.index?.array,keep=[]
 for(let i=0;i<(index?.length??p.count);i+=3){
  const a=index?index[i]:i,b=index?index[i+1]:i+1,c=index?index[i+2]:i+2
  const x=(p.getX(a)+p.getX(b)+p.getX(c))/3,z=(p.getZ(a)+p.getZ(b)+p.getZ(c))/3
  if(!pins.some(([u,v])=>(x-u)**2+(z-v)**2<r*r))keep.push(a,b,c)
 }
 g.setIndex(keep)
}

export function fountainBeds({T,D,exportParts,scene,kit,ground}){
 if(!exportParts||!D.parts)return
 // Fail closed on a new export. Do not strip similarly named materials
 // belonging to another block, or anything outside the measured sites.
 const keys=['sand','canopy','stripe','gold','wood','metal']
 const base=D.parts.findIndex(([k,n],i)=>k==='sand'&&n===672&&keys.every((a,j)=>D.parts[i+j]?.[0]===a))
 if(base<0)return
 const parts=keys.map((_,i)=>exportParts[base+i]?.geometry)
 if(!parts.every(p=>p?.attributes.position))return
 const [rim,green,white,yellow,wood,legs]=parts
 const p=rim.attributes.position
 if(!oldBeds.every(([x,z])=>{
  for(let i=0;i<p.count;i++)if(Math.abs(p.getX(i)-x-1.65)<.005&&Math.abs(p.getZ(i)-z)<.005)return true
  return false
 }))return
 if(kit?.has?.('prop_bench')){
  const rows=parkSeats.map(([x,z])=>[x,ground(x,z)+.16,z,Math.atan2(44-x,-289-z),1])
  scene.userData.parkSeating=rows
  const field=kit.field('prop_bench',rows,{cell:56,near:[30,76],far:210,placed:true})
  trim(wood,exportedSeats,1.46);trim(legs,exportedSeats,1.46)
  scene.add(field.group)
  for(const [x,,z,yaw] of rows)for(const u of [-.58,0,.58])D.circles.push([x+u*cos(yaw),z-u*sin(yaw),.319])
 }
 // A little more than the outer radius of the stone, so no sliver stays.
 for(const g of [rim,green,white,yellow])trim(g,oldBeds,1.8)
}
