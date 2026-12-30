// The plot around Omega Home: access from both streets, bays, paving, lawns, ramp cut.
// The photographs of 2024 and 2025 show the plot before its paving, so the layout follows the
// plot line and the ramp of the plans and the site picture of the developer (estimate).
import {inside} from './school-kit.js'
import {cutWall} from './wall-cut.js'
import {frame,BASE,local,ramp,rampLevel,inRamp,ground as foot} from './omega-home-data.js'
const {min,max,hypot,abs,round,ceil,PI}=Math
const south=22.8
// East edge of the pavement of II krajiške and south edge of the one of Školska, in the plan frame.
const west=t=>t>-3.6?-22.2+(t+3.6)*.326:-22.2+(t+3.6)*.27
const paving=[
 // Square in front of the shops, north of the ramp.
 [[west(-11.8),-11.8],[-10,-11.8],[-6.5,-11.4],[-5,-15.7],[2.35,-16],[2.35,-12.33],[-1.2,-12.33],[-1.2,-10.85],[-4.1,-10.85],[-4.1,-9.87],[-7.65,-9.87],[-7.65,.1],[5.53,.1],[5.53,1.3],[ramp.west,1.3],[west(1.3),1.3]],
 // Passage and the strip along the south and east walls.
 [[west(8.15),8.15],[5.53,8.15],[5.53,14.8],[28.35,14.8],[28.35,8.35],[50.2,8.35],[50.2,-13.35],[52.7,-13.35],[52.7,10.8],[30.8,10.8],[30.8,17.3],[west(17.3),17.3]],
 // Path to both stairs in the north.
 [[2.35,-15.7],[15.4,-15.7],[15.4,-16.4],[52.7,-16.4],[52.7,-13.35],[27.85,-13.35],[27.85,-12.4],[20.85,-12.4],[20.85,-13.35],[2.35,-13.35]]
]
const drive=[[west(17.3),17.3],[30.8,17.3],[30.8,10.8],[52.7,10.8],[52.7,-16.4],[45.6,-16.4],[45.9,-26.4],[53,-21.4],[53.6,-17],[58,-9],[58,12],[56.6,south],[west(south),south]]
// Lowered crossings over the pavements to the carriageway.
const crossings=[[[west(17.6)-3.7,17.6],[west(17.6)+.1,17.6],[west(south)+.1,south],[west(south)-3.7,south]],[[46.9,-29.25],[53.1,-24.85],[53,-21.4],[45.9,-26.4]],[[ramp.west-7.7,1.6],[ramp.west,1.55],[ramp.west,7.9],[ramp.west-5.6,7.9]]]
const lawns=[[[west(-11)+1.2,-11],[-12.4,-11],[-12.4,-4.4],[west(-4.4)+1.2,-4.4]],[[54,-20.4],[61,-15.6],[58.6,-9.6],[54.4,-16.6]],[[west(south)+.6,south+.12],[56.4,south+.12],[56,24.6],[west(24.6)+.8,24.6]]]
export const bays={from:31.4,pitch:2.55,count:8,head:10.95,mouth:15.7}
// s, t and turn of the parked cars. Three bays stay free.
export const parked=[[0,0],[1,PI],[3,0],[4,0],[6,PI]].map(([i,a])=>[bays.from+bays.pitch*(i+.5),(bays.head+bays.mouth)/2+.1,a])
// Level of the plot above 0.00 of the building: flat along the walls, falling east with the
// land and down to the old ground at the edges. g is the ground of the town, same datum.
const distance=(s,t)=>{
 if(inside(foot,s,t))return 0
 let d=1e9
 foot.forEach(([a,b],i)=>{const [c,e]=foot[(i+1)%foot.length],x=c-a,z=e-b,k=min(1,max(0,((s-a)*x+(t-b)*z)/(x*x+z*z)));d=min(d,hypot(s-a-k*x,t-b-k*z))})
 return d
}
export const plot=(s,t,g)=>{
 const wall=s<16?-.17:-.17-.42*min(1,(s-16)/30)
 const land=g+.07,fall=wall-.105*max(0,distance(s,t)-1.4)
 // Beside the bays the two planes meet in a soft hollow, so that painted lines stay straight.
 const k=.4*min(1,max(0,(s-20)/8)),h=k&&max(0,k-abs(land-fall))/k
 return max(land,fall)+h*h*k/4
}
const hit=(list,s,t)=>list.some(p=>inside(p,s,t))
// Asphalt of a crossing, from the plot down to the edge of the carriageway.
const wedge=(i,s,t,g)=>{
 const out=i===1?1-((s-49.5)*-.58+(t+23.9)*.81+1.25)/2.5:(west(t)+.1-s)/3
 return i===2?max(g+.18-.07*max(0,min(1,(ramp.west-3.4-s)/2)),s>ramp.west-.4?-.1:-9):g+.18-.07*max(0,min(1,out*1.6-.6))
}
// Surface above the ground of the town at a place, or null. 0.10 m kerbs carry the paving.
export function surface(s,t,g){
 // The slab over the ramp behind its parapet is closed, so only the way below it is a floor.
 if(inRamp(s,t))return rampLevel(s)
 if(hit(paving,s,t)||hit(lawns,s,t))return plot(s,t,g)+.1
 if(inside(drive,s,t))return plot(s,t,g)
 const i=crossings.findIndex(p=>inside(p,s,t))
 if(i>=0)return Math.max(wedge(i,s,t,g),g+.1)
 return null
}
let level=()=>0
const near=(x,z)=>{const [s,t]=local(x,z);return s> -30&&s<64&&t> -30&&t<26?[s,t]:null}
export function height(x,z){
 const p=near(x,z);if(!p)return null
 const g=level(x,z)-BASE,h=surface(...p,g)
 return h===null?null:h-g
}
export function paved(x,z){
 const p=near(x,z);if(!p)return false
 return inRamp(...p)||hit(paving,...p)||inside(drive,...p)||hit(crossings,...p)
}
export function surround(city,{K,far}){
 level=city.ground
 const {pave,poly,box,bar,g}=K,{T}=city,lev=(s,t)=>plot(s,t,g(s,t)),up=(s,t)=>lev(s,t)+.1
 // Take the ground of the town out of the open part of the ramp.
 const a=[ramp.west,ramp.n],b=[ramp.cut+.1,ramp.s],mid=[(a[0]+b[0])/2,(a[1]+b[1])/2],[x,z]=K.at(...mid)
 const c={x,z,y:BASE,nx:frame.s,nz:frame.c,radius:14,h:3,bottom:-3,planes:[[1,0,0,(b[0]-a[0])/2],[-1,0,0,(b[0]-a[0])/2],[0,0,1,(b[1]-a[1])/2],[0,0,-1,(b[1]-a[1])/2],[0,1,0,.9],[0,-1,0,3]]}
 far.userData.cut=0
 for(const [mesh,sphere] of city.chunks||[]){
  if(hypot(sphere.center.x-x,sphere.center.z-z)>sphere.radius+16)continue
  const next=cutWall(T,mesh.geometry,c)
  if(next){mesh.geometry.dispose();mesh.geometry=next;far.userData.cut++}
 }
 for(const p of paving)pave('paving',p,up,{step:2.5})
 // Fine enough for the painted bay lines to lie on it.
 pave('asphalt',drive,lev,{step:1.25})
 for(const p of lawns)pave('lawn',p,(s,t)=>up(s,t)+.05,{step:2.5})
 // The pavement of the town lies 0.15 m above the carriageway: a short wedge over it.
 for(const [i,p] of crossings.entries())pave('asphalt',p,(s,t)=>wedge(i,s,t,g(s,t)),{step:1})
 // Kerbs: along every edge between paving, lawn and the drive.
 const rim=(line,h=.13,w=.12,close=false)=>{
  const pts=close?[...line,line[0]]:line
  for(let i=0;i<pts.length-1;i++){
   const [a,b]=pts[i],[c,d]=pts[i+1],n=max(1,ceil(hypot(c-a,d-b)/2))
   for(let k=0;k<n;k++){const p=[a+(c-a)*k/n,b+(d-b)*k/n],q=[a+(c-a)*(k+1)/n,b+(d-b)*(k+1)/n];bar('kerb',[p[0],lev(...p)+h/2-.15,p[1]],[q[0],lev(...q)+h/2-.15,q[1]],w,h+.3,k===0||k===n-1)}
  }
 }
 rim([[west(17.3)+.3,17.3],[30.8,17.3],[30.8,10.8],[52.7,10.8],[52.7,-16.4],[45.6,-16.4]])
 rim([[west(south)+.3,south],[56.6,south],[58,12],[58,-9],[53.6,-17],[53,-21.4]])
 rim([[45.6,-16.4],[45.9,-26]]);for(const p of lawns)rim(p,.17,.1,true)
 // Low walls where the paving stands above the old ground.
 const rest=(line)=>{for(let i=0;i<line.length-1;i++){const [a,b]=line[i],[c,d]=line[i+1],n=ceil(hypot(c-a,d-b)/2);for(let k=0;k<n;k++){const p=[a+(c-a)*k/n,b+(d-b)*k/n],q=[a+(c-a)*(k+1)/n,b+(d-b)*(k+1)/n];bar('kerb',[p[0],up(...p)-.35,p[1]],[q[0],up(...q)-.35,q[1]],.16,.76,true)}}}
 rest([[-10,-11.8],[-6.5,-11.4],[-5,-15.7],[15.4,-15.7],[15.4,-16.4],[45.6,-16.4]]);rest([[west(-11.8)+.4,-11.8],[-10,-11.8]])
 // Edges of the paving beside the way down, closed as far as the walls of the ramp.
 rest([[ramp.west-6.3,1.43],[ramp.west+.12,1.43]]);rest([[ramp.west-4.3,8.02],[ramp.west+.12,8.02]])
 // Marked bays.
 const line=(p,q,w=.1)=>{const l=hypot(q[0]-p[0],q[1]-p[1]),x=-(q[1]-p[1])/l*w/2,z=(q[0]-p[0])/l*w/2,n=ceil(l/.6)
  for(let k=0;k<n;k++){const m=[p[0]+(q[0]-p[0])*k/n,p[1]+(q[1]-p[1])*k/n],r=[p[0]+(q[0]-p[0])*(k+1)/n,p[1]+(q[1]-p[1])*(k+1)/n];poly('line',[[m[0]-x,m[1]-z],[m[0]+x,m[1]+z],[r[0]+x,r[1]+z],[r[0]-x,r[1]-z]].map(([s,t])=>[s,lev(s,t)+.022,t]),[0,1,0])}}
 for(let i=0;i<=bays.count;i++){const s=bays.from+bays.pitch*i;line([s,bays.head],[s,bays.mouth])}
 // Step slabs before the doors that lie above the path, apron of the parking door in the east.
 for(const [s,S,t,U] of [[17.2,19.5,-14.9,-13.35],[29.1,31.4,-14.9,-13.35],[21.2,23,-13.4,-12.4]])box('plinth',s,-1.2,t,S,0,U,'b')
 {const n=-4.1,s=.75,e=lev(54.6,-1.7)+.13;poly('ramp',[[50.2,.0,n],[54.6,e,n],[54.6,e,s],[50.2,0,s]],[0,1,0]);for(const [t,d] of [[n,-1],[s,1]])poly('ramp',[[50.2,-1.4,t],[54.6,-1.4,t],[54.6,e,t],[50.2,0,t]],[0,0,d])}
 return 0
}
