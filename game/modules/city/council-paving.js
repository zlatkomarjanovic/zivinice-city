// Pavement in front of Gradska uprava (Walk01 seconds 368 to 405): grey
// interlocking pavers with one red band, a concrete kerb and separate blocks
// with yellow heads. The imported sheet had a strip at 28 cm and a pocket at
// 18 cm here, so a step of ten centimetres ran along the whole house.
import {brickPaving,kerbBlocks} from './brick-paving.js'
import {GREY,RED} from './fountain-paths.js'
// Same frame as council.js: u along the street to the south, v to the road.
const A=1.24,C=Math.cos(A),S=Math.sin(A),SHIFT=7,X=-2.18+SHIFT*C,Z=-335.3+SHIFT*S
const FROM=-38.2,TO=31.72
export const councilPoint=(u,v)=>[X+C*u-S*v,Z+S*u+C*v]
const local=(x,z)=>[(x-X)*C+(z-Z)*S,(z-Z)*C-(x-X)*S]
// Outer face of the kerb as the pedestrian sheet has it.
export const kerbLine=u=>u<13.4?5.33-(u-13.4)*.0074:5.33+(u-13.4)*.0475
const level=v=>.2+.08*Math.min(1,Math.max(0,(v-3.2)/1.7))
export function councilPaving(x,z){
 if(x<-30||x>30||z>-290||z<-385)return 0
 const [u,v]=local(x,z)
 return u>FROM&&u<TO&&v>-.35&&v<kerbLine(u)?level(v):0
}
// Before the sheet is drawn: lower it under the new stones and take its granite
// border and kerb stones away. Called from roundMonte, which app.js runs first.
export function levelCouncil(plan){
 const inside=([x,z])=>{if(x<-30||x>30||z>-290||z<-385)return false;const [u,v]=local(x,z);return u>FROM-.2&&u<TO+.2&&v>1&&v<7}
 const split=(p,out)=>{
  // Long triangles would bridge the bend of the cross fall.
  const l=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),e=[l(p[0],p[1]),l(p[1],p[2]),l(p[2],p[0])],k=e.indexOf(Math.max(...e))
  if(e[k]<1.1)return void out.push(...p.map(([x,z])=>[x,z,level(local(x,z)[1])-.045]))
  const a=p[k],b=p[(k+1)%3],c=p[(k+2)%3],m=[(a[0]+b[0])/2,(a[1]+b[1])/2]
  split([a,m,c],out);split([m,b,c],out)
 }
 const tile=[],edge=[]
 for(let i=0;i<plan.tile.length;i+=3){const p=plan.tile.slice(i,i+3);if(p.every(inside))split(p,tile);else tile.push(...p)}
 for(let i=0;i<plan.edge.length;i+=3){const p=plan.edge.slice(i,i+3);if(!p.every(inside))edge.push(...p)}
 plan.tile=tile;plan.edge=edge
 plan.curb=plan.curb.filter(q=>!inside(q))
}
// The town model has a baked kerb of black and yellow stones along the old strip
// (materials charcoal and yellow in mesh.bin). The film shows single blocks.
function retireKerb({D,exportParts,ground}){
 let gone=0
 if(exportParts)for(const [i,[key]] of D.parts.entries()){
  const g=(key==='yellow'||key==='charcoal')&&exportParts[i]?.geometry
  if(!g)continue
  const p=g.attributes.position,index=g.index?.array,n=index?.length??p.count,keep=[]
  for(let k=0;k<n;k+=3){
   const t=[0,1,2].map(j=>index?index[k+j]:k+j),x=(p.getX(t[0])+p.getX(t[1])+p.getX(t[2]))/3,z=(p.getZ(t[0])+p.getZ(t[1])+p.getZ(t[2]))/3
   if(Math.abs(x)<45&&z< -285&&z> -390){
    const [u,v]=local(x,z)
    if(u>FROM-1&&u<TO+1&&v>3&&v<7&&p.getY(t[0])<ground(x,z)+.6){gone++;continue}
   }
   keep.push(...t)
  }
  if(keep.length<n)g.setIndex(keep)
 }
 return gone
}
export function layCouncilPaving(city,parent){
 const kerb=retireKerb(city)
 const {T,ground,D}=city,height=(x,z)=>ground(x,z)+level(local(x,z)[1])
 const outer=[];for(let u=TO;u>FROM;u-=1.4)outer.push(councilPoint(u,kerbLine(u)))
 outer.push(councilPoint(FROM,kerbLine(FROM)))
 const area=[councilPoint(FROM,0),councilPoint(TO,0),...outer]
 const made=brickPaving(city,{name:'Gradska uprava / pločnik',area,height,dir:[C,S],from:councilPoint(0,0),field:GREY,bands:[[3.6,4.7,RED]],cell:.8,parent,
  edge:{width:.2,color:0xa8a296,drop:.22,skip:(x,z)=>local(x,z)[1]<.3},covers:[[...councilPoint(-8.6,3.15),A]],
  shade:(x,z)=>{const [u,v]=local(x,z);return Math.abs(u)<30.4?1-.24*Math.exp(-Math.max(0,v)*2.2):1}})
 const list=[]
 for(let u=-36.8;u<31;u+=1.78){const v=kerbLine(u)-.17,p=councilPoint(u,v);list.push([...p,A+(u<13.4?0:.047)]);D.circles.push([...p,.3])}
 const blocks=kerbBlocks(city,list,height,'Gradska uprava / graničnici')
 for(const o of blocks)parent.add(o)
 return {made,blocks,kerb,limits:[[made.group,330],...blocks.map(o=>[o,150])]}
}
