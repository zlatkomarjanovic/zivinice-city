import {previousDeck} from './bingo-underground.js'
// TC Bingo, measured in the drone film of May 2026 (frames 383 to 397), the walk film and
// photographs of the opening day. Local frame of parking.js: +u north along the front, +v out to
// the street, h over the terrain at the middle of the front. One unit is one metre.
//
// Known: outline, storey heights, window positions, signs, roof, open ground floor on columns with
// two entries signed ULAZ U GARAŽU. Assumed: everything deeper than the first column row (the hall
// runs to the rear wall, bay layout, second stair, pipes, lights, the figure 2,2 m on the limit
// sign) and which bay is the exit. The forecourt falls 1.4 m from I ulica to the front
// (bingo-levels.js).
import {addFixture} from './fixture-lights.js'
import {landmarkKit} from './landmark-kit.js'

const {min,max,abs,ceil,floor,hypot,PI,cos,sin}=Math
import {origin,angle,toWorld,toLocal} from './bingo-levels.js'
export {origin,angle,toWorld,toLocal}
export const mallId=835820898
// Four small houses of the footprint data stand where the film of May 2026 shows asphalt and parked
// cars (frames 383 to 397): on the forecourt, twice in the delivery lane, on the gravel lot beside it.
export const strayHouses=[-31240,-101971,-190019,-113980]
// The tower said "Bingo" on the photographs of 2019, the film of 2026 reads BTC ŽIVINICE.
export const towerText='BTC ŽIVINICE',towerTextBefore='Bingo'

// ---- layout shared with parking.js and the tests ----
export const garage={u0:-61.45,u1:8.65,v0:-76.6,v1:0,ceiling:4,beam:3.55,band:3.2}
export const columnsU=[-55.9,-47.75,-39.6,-31.5,-23.2,-15]
export const columnsV=[-.36,-11.9,-21.3,-28.2,-37.5,-44.6,-53.8,-60.9,-70.1]
const half=.26
// Lamp posts read from frame 386. The two beside the way in stood 1.1 and 2.2 m north of the
// middle there, but the mapped road runs through that place, so they are moved to 3.1.
export const masts=[[3.1,12.7],[3.1,26.7],[19.4,11.6],[26.1,23.7],[38.4,23.7],[56,4.9],
 // South car park: the film shows no masts there by day, these three are an estimate. The lot is
 // the place of the evening meet and lay in the dark. The third value is the strength.
 [-76.2,22.2,1.7],[-61.4,51.6,1.7],[-89.6,48.6,1.7]]
// The lift and stair core with the glazed entrance hall.
export const core=[-7,0,-12.2,-.12]
// Second stair at the rear, beside the last but one aisle.
export const stair=[2,8.65,-54.1,-49.2]
export const lanes={entrySouth:-10.9,entryNorth:5.2,exit:-43.7,front:-8.6,back:-24.6,rear:[-41,-57.35,-73.5]}
const rectRing=(a,b,l,r)=>[[a,l],[b,l],[b,r],[a,r]]
export const outline=[[-89.6,-77.7],[81.8,-77.9],[81.7,-27.1],[61.7,-27.1],[61.7,0],[8.95,0],[8.95,-76.9],
 [-61.7,-76.9],[-61.7,16.4],[-89.7,16.4]]
export const solidsOf=()=>{
 const a=[]
 for(const u of columnsU)for(const v of columnsV)a.push(rectRing(u-half,u+half,v-half,v+half))
 a.push(rectRing(core[0]-.1,core[1]+.1,core[2]-.1,core[3]+.12))
 // Pylon beside the entrance, foot of the black screen, stair annex on the south side.
 a.push(rectRing(.1,1.95,-.6,2.1),rectRing(-29.7,-27,-.2,2),rectRing(-92.75,-89.66,-73,-66),rectRing(-91,-89.66,-31.5,-27.3))
 for(const v of columnsV.slice(2))a.push(rectRing(.94,1.46,v-half,v+half))
 a.push(rectRing(...stair))
 for(const line of [northWall,railing])line.slice(1).forEach(([c,d],i)=>{const [p,q]=line[i],l=hypot(c-p,d-q),x=-(d-q)/l*.15,z=(c-p)/l*.15;a.push([[p-x,q-z],[c-x,d-z],[c+x,d+z],[p+x,q+z]])})
 return a
}
// Continuation behind the JYSK storefront. A design estimate: the survey
// confirms the shop and entry positions but not the internal layout.
export const eastHall={start:8.65,end:61.35,front:-12.8,back:-76.6}
export function underShop(u,v,pad=0){return u>=eastHall.start-pad&&u<eastHall.end+pad&&v>eastHall.back-pad&&v<eastHall.front+pad}
export function inGarage(u,v,pad=0){return underShop(u,v,pad)||u>garage.u0-pad&&u<garage.u1+pad&&v>garage.v0-pad&&v<=garage.v1+pad}
// Clear height over the terrain for the driving camera. Infinity outside.
export function headroomAt(u,v,current=0){
 if(underShop(u,v,.25))return 3.35
 if(u<-61.7||u>9.1||v>2.9||v<garage.v0)return Infinity
 if(v>-.75)return u>-29.7&&u<1.9||u>1.9&&v>-.3?2.55:v>.2?Infinity:2.85
 return 3.35
}

// Outer edge of the asphalt: 3.75 m from the axis of I ulica, then the mouth of the north lane and
// the concrete wall that holds the lane (frame 383).
export const northWall=[[41.84,31.8],[55.75,19.9],[66,10.3],[76.2,1.5]]
export const railing=[[-92.5,50.1],[-82,50.95],[-64.5,53.4],[-57.5,54.3],[-54.35,54.6]]
// Open way in between the island of the fuel station and the north lane, no kerb there.
export const mouth=[1,38]
const edge=[[-12,53.85],[.6,51.3],[20.2,46.35],[33,44.8],[38,44.65],[41.7,40.5],[41.9,31.45],[53.6,21.45]]
export const forecourtEdge=u=>{for(let i=1;i<edge.length;i++)if(u<=edge[i][0]){const [a,b]=edge[i-1],[c,d]=edge[i];return b+(d-b)*(max(u,a)-a)/(c-a)}return 0}

// Height of the asphalt over the terrain, it runs down to the carriageway in the mouth.
export const asphaltAt=(u,v)=>v<40||u<mouth[0]||u>mouth[1]?.152:.152-.095*max(0,min(1,(v-forecourtEdge(u)+1.6)/1.5))

// ---- small mesh kit: one merged mesh per finish and distance group ----
function kitOf(T){
 const batches=new Map(),ink=new T.Color(),tint=new Map()
 const rgb=h=>{let c=tint.get(h);if(!c){ink.setHex(h);tint.set(h,c=[ink.r,ink.g,ink.b])}return c}
 let near=false
 const batch=k=>{const id=k+(near?'|near':'');let b=batches.get(id);if(!b)batches.set(id,b={k,near,p:[],n:[],c:[],t:[]});return b}
 function tri(b,A,B,D,n,c,t){
  // Winding follows the wanted normal, so an outline may be written in any direction.
  const x=(B[1]-A[1])*(D[2]-A[2])-(B[2]-A[2])*(D[1]-A[1]),y=(B[2]-A[2])*(D[0]-A[0])-(B[0]-A[0])*(D[2]-A[2]),z=(B[0]-A[0])*(D[1]-A[1])-(B[1]-A[1])*(D[0]-A[0])
  if(hypot(x,y,z)<1e-7)return
  const flip=x*n[0]+y*n[1]+z*n[2]<0,q=flip?[A,D,B]:[A,B,D],w=t&&(flip?[t[0],t[2],t[1]]:t)
  q.forEach((p,i)=>{
   b.p.push(...p);b.n.push(...n);b.c.push(...(c.length===3&&c[0].length?c[i]:c))
   if(w)b.t.push(...w[i])
   else{
    const ax=abs(n[0]),ay=abs(n[1]),az=abs(n[2])
    b.t.push(...(ay>ax&&ay>az?[p[0],p[2]]:ax>az?[p[2],p[1]]:[p[0],p[1]]))
   }
  })
 }
 const unit=v=>{const l=hypot(...v)||1;return v.map(q=>q/l)}
 // Flat quad facing n, optional texture corners.
 function quad(k,col,a,b,c,d,n,t){const g=batch(k),q=rgb(col);n=unit(n);tri(g,a,b,c,n,q,t&&[t[0],t[1],t[2]]);tri(g,a,c,d,n,q,t&&[t[0],t[2],t[3]])}
 // Box given by its limits. skip: letters of the faces nobody sees (w e u-faces, b t h-faces, s f v-faces).
 function box(k,col,u0,u1,h0,h1,v0,v1,skip=''){
  const P=(i,j,l)=>[i?u1:u0,j?h1:h0,l?v1:v0]
  if(!skip.includes('w'))quad(k,col,P(0,0,0),P(0,0,1),P(0,1,1),P(0,1,0),[-1,0,0])
  if(!skip.includes('e'))quad(k,col,P(1,0,0),P(1,0,1),P(1,1,1),P(1,1,0),[1,0,0])
  if(!skip.includes('b'))quad(k,col,P(0,0,0),P(1,0,0),P(1,0,1),P(0,0,1),[0,-1,0])
  if(!skip.includes('t'))quad(k,col,P(0,1,0),P(1,1,0),P(1,1,1),P(0,1,1),[0,1,0])
  if(!skip.includes('s'))quad(k,col,P(0,0,0),P(1,0,0),P(1,1,0),P(0,1,0),[0,0,-1])
  if(!skip.includes('f'))quad(k,col,P(0,0,1),P(1,0,1),P(1,1,1),P(0,1,1),[0,0,1])
 }
 // Faces of the building. a runs along the wall, d is the distance in front of it.
 const face={
  front:v=>({at:(a,h,d)=>[a,h,v+d],n:[0,0,1],a:[1,0,0]}),
  back:v=>({at:(a,h,d)=>[a,h,v-d],n:[0,0,-1],a:[1,0,0]}),
  south:u=>({at:(a,h,d)=>[u-d,h,a],n:[-1,0,0],a:[0,0,1]}),
  north:u=>({at:(a,h,d)=>[u+d,h,a],n:[1,0,0],a:[0,0,1]})
 }
 // Sheet with a thickness: outline and holes in the plane of the wall, from d0 out to d1.
 function slab(k,col,F,pts,d0,d1,holes=[],edge=col){
  const V=p=>new T.Vector2(p[0],p[1]),area=l=>l.reduce((s,p,i)=>{const q=l[(i+1)%l.length];return s+p[0]*q[1]-q[0]*p[1]},0)
  const A=area(pts)>0?pts:pts.slice().reverse(),H=holes.map(h=>area(h)<0?h:h.slice().reverse())
  const all=[...A,...H.flat()],g=batch(k),c=rgb(col)
  for(const f of T.ShapeUtils.triangulateShape(A.map(V),H.map(h=>h.map(V))))tri(g,...f.map(i=>F.at(...all[i],d1)),F.n,c)
  if(abs(d1-d0)>1e-6)for(const ring of [A,...H])ring.forEach((p,i)=>{
   const q=ring[(i+1)%ring.length],l=hypot(q[0]-p[0],q[1]-p[1]);if(l<1e-6)return
   const na=(q[1]-p[1])/l,nh=-(q[0]-p[0])/l
   quad(k,edge,F.at(...p,d0),F.at(...q,d0),F.at(...q,d1),F.at(...p,d1),[F.a[0]*na,nh,F.a[2]*na])
  })
 }
 // Part of a convex outline between a0 and a1.
 const cut=(pts,a0,a1)=>{
  let l=pts
  for(const [k,s] of [[a0,1],[a1,-1]]){
   const o=[]
   l.forEach((p,i)=>{
    const q=l[(i+1)%l.length],x=s*(p[0]-k),y=s*(q[0]-k)
    if(x>=0)o.push(p)
    if(x>=0!==y>=0){const t=x/(x-y);o.push([k,p[1]+(q[1]-p[1])*t])}
   })
   l=o
  }
  return l
 }
 // Composite cassettes: separate sheets with an open joint over a dark ground.
 function cassettes(col,F,pts,step,{d=.09,gap=.022,windows=[],row=0,seed=0}={}){
  const us=pts.map(p=>p[0]),hs=pts.map(p=>p[1]),a=min(...us),b=max(...us),lo=min(...hs),hi=max(...hs)
  let J=[a,b,...windows.flatMap(w=>[w[0],w[1]])]
  for(let u=a+step;u<b-.3;u+=step)if(!J.some(q=>abs(q-u)<step*.42))J.push(u)
  J=[...new Set(J)].sort((x,y)=>x-y)
  slab('flat',0x1c1d1c,F,pts,0,.02,windows.map(w=>[[w[0],w[2]],[w[1],w[2]],[w[1],w[3]],[w[0],w[3]]]).filter(h=>h.every(p=>p[1]<hi-1e-3&&p[1]>lo+1e-3)))
  for(let i=0;i<J.length-1;i++){
   const l=J[i],r=J[i+1],w=windows.find(q=>q[0]<=l+1e-6&&q[1]>=r-1e-6)
   let bands=w?[[lo,w[2]],[w[3],hi]]:[[lo,hi]]
   if(row)bands=bands.flatMap(([x,y])=>x<row-.4&&y>row+.4?[[x,row],[row,y]]:[[x,y]])
   for(const [x,y] of bands){
    if(y-x<.06)continue
    let q=cut(pts,l+gap/2,r-gap/2)
    q=cut(q.map(p=>[p[1],p[0]]),x+gap/2,y-gap/2).map(p=>[p[1],p[0]])
    if(q.length<3)continue
    // Sheets from different batches never match exactly.
    const t=1+.035*sin((i+seed)*12.9898+x*3.1)
    const m=[16,8,0].reduce((s,k)=>s|min(255,Math.round((col>>k&255)*t))<<k,0)
    slab('panel',m,F,q,.02,d)
   }
  }
 }
 function tube(k,col,a,b,r,sides=6){
  const d=unit([b[0]-a[0],b[1]-a[1],b[2]-a[2]]),up=abs(d[1])>.9?[1,0,0]:[0,1,0]
  const x=unit([d[1]*up[2]-d[2]*up[1],d[2]*up[0]-d[0]*up[2],d[0]*up[1]-d[1]*up[0]]),y=[d[1]*x[2]-d[2]*x[1],d[2]*x[0]-d[0]*x[2],d[0]*x[1]-d[1]*x[0]]
  const at=(p,i)=>{const t=2*PI*i/sides,c=cos(t)*r,s=sin(t)*r;return [p[0]+x[0]*c+y[0]*s,p[1]+x[1]*c+y[1]*s,p[2]+x[2]*c+y[2]*s]}
  for(let i=0;i<sides;i++){const t=2*PI*(i+.5)/sides;quad(k,col,at(a,i),at(b,i),at(b,i+1),at(a,i+1),[x[0]*cos(t)+y[0]*sin(t),x[1]*cos(t)+y[1]*sin(t),x[2]*cos(t)+y[2]*sin(t)])}
 }
 function geometry(b){
  const g=new T.BufferGeometry()
  for(const [id,a,n] of [['position',b.p,3],['normal',b.n,3],['color',b.c,3],['uv',b.t,2]])g.setAttribute(id,new T.Float32BufferAttribute(a,n))
  g.computeBoundingSphere();g.computeBoundingBox()
  return g
 }
 return {quad,box,slab,cassettes,tube,face,batches,geometry,detail:f=>{near=true;f();near=false}}
}

// ---- signs, one atlas at 140 px per metre ----
// face: wall, a0 a1 h0 h1: limits on it, d: distance in front, bg: board colour (none: free letters)
const green='#1d6b45'
export const signList=[
 {f:'wing',a0:-88.1,a1:-86.46,h0:9.65,h1:11.4,d:.32,art:'mark',bg:'#17603d',fg:'#ffffff'},
 {f:'wing',a0:-86.15,a1:-80.25,h0:9.15,h1:11.4,d:.3,t:'Bingo',fg:'#1b7a49',font:'900',deep:1},
 {f:'side',a0:12.6,a1:15.1,h0:10.2,h1:11.1,d:.2,t:'Bingo',fg:'#1b7a49',font:'900'},
 {f:'wing',a0:-66.5,a1:-63.5,h0:9.25,h1:10.75,d:.25,t:'pepco',bg:'#2a6fd0',fg:'#ffffff',font:'700'},
 {f:'wing',a0:-66.5,a1:-63.5,h0:7.5,h1:9,d:.25,t:'JYSK',bg:'#12235c',fg:'#ffffff',font:'900',art:'goose'},
 {f:'front',a0:-52.4,a1:-42.65,h0:4.8,h1:5.82,d:.2,t:'HIPERMARKET',fg:'#14553a',font:'900',deep:1},
 {f:'screen',a0:-28.7,a1:-22.3,h0:7.9,h1:8.8,d:.1,t:'TELEFUNKEN',fg:'#d8242c',font:'900',deep:1},
 {f:'screen',a0:-28.8,a1:-23.2,h0:6.4,h1:7.3,d:.1,t:'SHARP',fg:'#d8242c',font:'900',deep:1},
 {f:'screen',a0:-28.9,a1:-22.7,h0:5.1,h1:6,d:.1,t:'INVICTUS',fg:'#f1f1ee',font:'900',deep:1},
 {f:'screen',a0:-20,a1:-16.3,h0:7.75,h1:8.45,d:.1,t:'s.Oliver',fg:'#f1f1ee',font:'700',deep:1},
 {f:'screen',a0:-15.6,a1:-14.1,h0:7.35,h1:8.85,d:.1,art:'disc',fg:'#d5405a'},
 {f:'screen',a0:-13.35,a1:-9.3,h0:7.4,h1:8.9,d:.18,t:'OPTIKA',bg:'#f3f4f2',fg:'#20222c',font:'700',art:'optic'},
 {f:'screen',a0:-8.75,a1:-6.1,h0:7.6,h1:8.9,d:.18,bg:'#f0f0ec',fg:'#a9a7a0',art:'script'},
 {f:'screen',a0:-5.4,a1:-.1,h0:7.5,h1:8.85,d:.18,t:'ZLATARA “ENA”',sub:'srebro • satovi',bg:'#191a18',fg:'#e6cf8c',font:'700'},
 {f:'screen',a0:-17.2,a1:-11,h0:5.35,h1:6.25,d:.1,t:'INTERSAN',fg:'#f1f1ee',font:'900',deep:1},
 {f:'screen',a0:-10.2,a1:-6.9,h0:5.4,h1:6.1,d:.1,t:'Vitapur',fg:'#c9cbc8',font:'400',deep:1},
 {f:'screen',a0:-5.65,a1:-.2,h0:5.4,h1:6.87,d:.18,t:'PLAVA LAB',sub:'POLIKLINIKA',bg:'#f3f5f6',fg:'#2b5b8f',font:'700',art:'lab'},
 {f:'screen',a0:-4.2,a1:-.2,h0:4.2,h1:4.72,d:.1,t:'Faradis & co',fg:'#f1f1ee',font:'700',art:'dot'},
 {f:'screen',a0:-4.35,a1:-.3,h0:3.1,h1:3.95,d:.1,t:'SKYTEC',fg:'#5cb8ea',font:'900',art:'star'},
 {f:'screen',a0:-12.4,a1:-7.4,h0:2.98,h1:3.52,d:.12,t:'ULAZ U GARAŽU',bg:'#16181a',fg:'#f2f2f0',font:'700',art:'entry'},
 {f:'pylon',a0:.45,a1:1.75,h0:7.8,h1:9.2,d:.06,art:'mark',fg:'#2c8a5a'},
 {f:'tower',a0:2.35,a1:4,h0:13.9,h1:16.2,d:.08,art:'btc',fg:'#f2f2f0'},
 {f:'tower',a0:4.2,a1:8.6,h0:14.7,h1:15.32,d:.08,t:towerText,fg:'#f4f4f2',font:'900',deep:1},
 {f:'tower',a0:2.6,a1:8.15,h0:8,h1:8.8,d:.08,t:'LC WAIKIKI',fg:'#5f7df0',font:'900',deep:1},
 {f:'tower',a0:3.2,a1:5.4,h0:5.45,h1:6.9,d:.16,t:'dm',bg:'#f4f3ee',fg:'#23306b',font:'italic 700',art:'dm'},
 {f:'tower',a0:6.2,a1:8.3,h0:5.5,h1:6.9,d:.16,t:'D',sub:'DEICHMANN',bg:'#0d7a4a',fg:'#ffffff',font:'900'},
 {f:'tower',a0:2.4,a1:8.45,h0:4.05,h1:5.1,d:.14,t:'SR | SPORT REALITY',bg:'#1c62b8',fg:'#ffffff',font:'italic 900'},
 {f:'tower',a0:4.2,a1:8.65,h0:3.36,h1:3.88,d:.14,t:'ULAZ U GARAŽU',bg:'#16181a',fg:'#f2f2f0',font:'700',art:'entry'},
 {f:'front',a0:19.3,a1:22.8,h0:3.15,h1:4.55,d:.3,t:'JYSK',bg:'#12235c',fg:'#ffffff',font:'900',art:'goose'},
 // Boards under the ceiling of the parking level. in: read on the way in, out: on the way out.
 ...[['A',-6],['B',-27.6],['C',-44],['D',-60.3]].map(([t,v])=>({f:'in',v,a0:-12.3,a1:-9.5,h0:2.94,h1:3.36,d:.03,t:'PARKING '+t,bg:'#1d4f9c',fg:'#ffffff',font:'700'})),
 ...[-22,-38.2,-54.6,-70.8].map(v=>({f:'out',v,a0:-45,a1:-42.4,h0:2.94,h1:3.36,d:.03,t:'IZLAZ',bg:'#1c6b41',fg:'#ffffff',font:'900'})),
 {f:'out',v:-54.1,a0:4.4,a1:6.2,h0:2.4,h1:2.7,d:.04,t:'IZLAZ',bg:'#1f8a4c',fg:'#ffffff',font:'700'},
 {f:'out',v:-12.2,a0:-4.4,a1:-2.6,h0:2.45,h1:2.75,d:.04,t:'TRŽNI CENTAR',bg:'#1f8a4c',fg:'#ffffff',font:'700'},

]
const DENS=140
export function packSigns(list,W=4096){
 let x=0,y=0,row=0
 const out=[...list].sort((a,b)=>(b.h1-b.h0)-(a.h1-a.h0))
 for(const s of out){
  const w=ceil((s.a1-s.a0)*DENS)+8,h=ceil((s.h1-s.h0)*DENS)+8
  if(x+w>W){x=0;y+=row;row=0}
  s.px=[x+4,y+4,w-8,h-8];x+=w;row=max(row,h)
 }
 const need=y+row
 return {list:out,W,H:need<=1024?1024:2048,need}
}
function paint(ctx,s){
 const [x,y,w,h]=s.px,circle=(a,b,r)=>{ctx.beginPath();ctx.arc(a,b,r,0,2*PI)}
 const word=(t,a,b,W,H,col,font='700')=>{
  ctx.fillStyle=col;ctx.textAlign='left';ctx.textBaseline='alphabetic'
  ctx.font=`${font} 200px Arial, Helvetica, sans-serif`
  const m=ctx.measureText(t),up=m.actualBoundingBoxAscent??144,dn=m.actualBoundingBoxDescent??0,L=m.actualBoundingBoxLeft??0,R=m.actualBoundingBoxRight??m.width
  // The letters fill the measured rectangle, the way the film shows them.
  const sy=H/(up+dn),sx=min(W/(L+R),sy*1.45)
  ctx.save();ctx.translate(a+(W-(L+R)*sx)/2+L*sx,b+up*sy);ctx.scale(sx,sy);ctx.fillText(t,0,0);ctx.restore()
 }
 ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip()
 if(s.bg){ctx.fillStyle=s.bg;ctx.fillRect(x-4,y-4,w+8,h+8)}
 const pad=s.bg?h*.2:0
 let a=x+pad*.8,W=w-pad*1.6
 const path=(pts,col)=>{ctx.fillStyle=col;ctx.beginPath();pts.forEach(([p,q],i)=>ctx[i?'lineTo':'moveTo'](x+p*w,y+q*h));ctx.closePath();ctx.fill()}
 if(s.art==='mark'){
  // The company mark: three slanted strokes that read as a B or a 3.
  path([[.2,.14],[.86,.14],[.6,.45],[.42,.45],[.56,.27],[.14,.27]],s.fg)
  path([[.38,.4],[.84,.4],[.66,.64],[.5,.64],[.58,.53],[.3,.53]],s.fg)
  path([[.7,.52],[.86,.52],[.5,.9],[.12,.9],[.2,.78],[.46,.78]],s.fg)
 }else if(s.art==='btc'){
  path([[.5,.0],[.62,.05],[.2,1],[.04,.98]],'#e9e9e6')
  path([[.46,.04],[.95,.1],[.6,.42],[.4,.34]],'#c23a35');path([[.42,.4],[.8,.4],[.45,.78],[.28,.72]],'#d9893f');path([[.7,.34],[1,.2],[.7,.5]],'#efefec')
 }else if(s.art==='disc'){ctx.fillStyle=s.fg;circle(x+w/2,y+h/2,w*.48);ctx.fill();ctx.strokeStyle='#f3dfe2';ctx.lineWidth=w*.035;circle(x+w/2,y+h/2,w*.4);ctx.stroke()
 }else if(s.art==='script'){
  // Lettering that cannot be read in any reference stays a grey stroke.
  ctx.strokeStyle=s.fg;ctx.lineWidth=h*.05;ctx.beginPath();for(let i=0;i<=40;i++){const t=i/40;ctx[i?'lineTo':'moveTo'](x+w*(.16+.68*t),y+h*(.5+.13*sin(t*21)*(1-.4*t)))}ctx.stroke()
 }else if(s.art==='entry'){
  const r=h*.4,m=y+h/2;a=x+h*2.1;W=w-h*4.3
  ctx.fillStyle='#c8202a';circle(x+h*.5,m,r);ctx.fill();ctx.fillStyle='#fff';ctx.fillRect(x+h*.22,m-h*.07,h*.56,h*.14)
  // The height limit is on the sign, its figure cannot be read: 2,2 m is an estimate.
  const ring=(c,f)=>{ctx.fillStyle='#fff';circle(c,m,r);ctx.fill();ctx.strokeStyle='#c8202a';ctx.lineWidth=h*.09;circle(c,m,r*.88);ctx.stroke();f(c)}
  ring(x+h*1.5,c=>{word('2,2',c-h*.2,m-h*.11,h*.4,h*.22,'#16181a','900');ctx.fillStyle='#16181a';for(const k of [-1,1]){ctx.beginPath();ctx.moveTo(c-h*.09,m+k*h*.27);ctx.lineTo(c+h*.09,m+k*h*.27);ctx.lineTo(c,m+k*h*.16);ctx.fill()}})
  ring(x+w-h*1.5,c=>word('20',c-h*.2,m-h*.16,h*.4,h*.32,'#16181a','900'))
  ctx.fillStyle='#2467c0';circle(x+w-h*.5,m,r);ctx.fill();ctx.fillStyle='#fff';const q=x+w-h*.5;ctx.fillRect(q-h*.05,m-h*.05,h*.1,h*.27);ctx.beginPath();ctx.moveTo(q-h*.17,m-h*.02);ctx.lineTo(q+h*.17,m-h*.02);ctx.lineTo(q,m-h*.27);ctx.fill()
  word(s.t,a,y+h*.27,W,h*.46,s.fg,s.font)
 }else{
  if(s.art==='goose'){
   ctx.strokeStyle=s.fg;ctx.lineWidth=h*.075;ctx.beginPath();ctx.arc(x+h*.42,y+h*.3,h*.13,PI*.9,PI*2.2);ctx.bezierCurveTo(x+h*.62,y+h*.5,x+h*.3,y+h*.55,x+h*.42,y+h*.84);ctx.stroke();a=x+h*.68;W=w-h*.86
  }
  if(s.art==='star'){const c=x+h*.5,m=y+h/2;ctx.strokeStyle=s.fg;ctx.lineWidth=h*.12;circle(c,m,h*.4);ctx.stroke();ctx.fillStyle=s.fg;ctx.beginPath();for(let i=0;i<10;i++){const r=i%2?h*.12:h*.3,t=PI*i/5-PI/2;ctx.lineTo(c+cos(t)*r,m+sin(t)*r)}ctx.fill();a=x+h*1.12;W=w-h*1.15}
  if(s.art==='dot'){ctx.fillStyle=s.fg;circle(x+h*.45,y+h/2,h*.4);ctx.fill();ctx.fillStyle='#22241f';circle(x+h*.45,y+h/2,h*.16);ctx.fill();a=x+h*1.05;W=w-h*1.05}
  if(s.art==='optic'){ctx.strokeStyle='#2b62b4';ctx.lineWidth=h*.05;circle(x+h*.5,y+h*.45,h*.26);ctx.stroke();ctx.fillStyle='#b62d3a';ctx.fillRect(x+h*.95,y+h*.74,w-h*1.2,h*.1);a=x+h*.95;W=w-h*1.2}
  if(s.art==='lab'){ctx.fillStyle='#4e8fd0';for(let i=0;i<3;i++)ctx.fillRect(x+h*(.2+.14*i),y+h*(.62-.16*i),h*.1,h*(.2+.16*i));a=x+h*.78;W=w-h*.98}
  if(s.art==='dm'){ctx.fillStyle='#c8202a';ctx.fillRect(x+w*.18,y+h*.78,w*.42,h*.05);ctx.fillStyle='#e8b32c';ctx.fillRect(x+w*.4,y+h*.85,w*.42,h*.05)}
  if(s.t){
   const sub=s.sub?h*.26:0,top=s.bg?h*(s.sub?.14:s.art==='optic'?.2:.24):0,H=h-(s.bg?top*2:0)-sub-(s.art==='optic'?h*.14:0)
   word(s.t,a,y+top,W,H,s.fg,s.font)
   if(s.sub)word(s.sub,a+W*.1,y+h-top-h*.15,W*.8,h*.15,s.fg,'400')
  }
 }
 ctx.restore()
}
function signTexture(T,pack){
 if(typeof document==='undefined')return null
 const c=document.createElement('canvas');c.width=pack.W;c.height=pack.H
 const ctx=c.getContext?.('2d')
 if(!ctx?.measureText||!ctx.bezierCurveTo)return null
 for(const s of pack.list)paint(ctx,s)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
 return t
}
// One solar module, 1.05 by 1.7 m, repeated along the strips.
function solarTexture(T){
 if(typeof document==='undefined')return null
 const c=document.createElement('canvas');c.width=128;c.height=208
 const g=c.getContext?.('2d');if(!g?.measureText)return null
 g.fillStyle='#b9bec2';g.fillRect(0,0,128,208);g.fillStyle='#20242c';g.fillRect(4,4,120,200)
 g.fillStyle='#363c47';for(let i=1;i<6;i++)g.fillRect(4+i*20,4,1,200);for(let i=1;i<10;i++)g.fillRect(4,4+i*20,120,1)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8
 return t
}

// The strips lie on every second slope of the folded roof. u0,u1, then pairs of v.
export const solar=[
 [-86.5,-84.4,-77,15.4],[-83.3,-81.2,-77,15.4],[-73,-70.9,-74,15.4],[-68.2,-66.1,-74,14.6],[-65.3,-63.2,-74,-34.4],[-65.3,-63.2,-30,-1],
 [-60.2,-58.1,-76,-37],[-60.2,-58.1,-32,-1],[-50,-47.9,-10,-1],[-50,-47.9,-35,-14],[-50,-47.9,-66,-39],[-50,-47.9,-76.5,-68],
 [-39.6,-37.5,-72,-1],[-37.1,-35,-72,-1],[-34.5,-32.4,-31,-1],[-34.5,-32.4,-73,-35],[-31.3,-29.2,-31,-1],[-31.3,-29.2,-73,-35],[-28.3,-26.2,-31,-1],[-28.3,-26.2,-73,-35],
 [-17,-14.9,-18,-1],[-17,-14.9,-37,-24],[-17,-14.9,-55,-39],[-17,-14.9,-64,-58],[-17,-14.9,-76,-66]]
export const solarNorth=[[8.2,12.4,-14,-1.4],[8.2,12.4,-27,-15.4],[5.2,9.4,-71,-44],[12.4,16.6,-50,-45],[12.4,16.6,-73,-53],
 [31.6,37.9,-71,-1.4],[41.4,45.6,-6,-1.4],[41.4,45.6,-14,-9],[41.4,47.7,-72,-17]]
const foldS=[[-89.6,12.75],[-80,13.42],[-66,12.7],[-47.5,13.42],[-35.2,12.7],[-14,13.42],[-.5,12.75]]
const foldN=[[-.5,16.05],[14,16.62],[28,15.95],[49,16.62],[61.7,16.05]]
const heightOn=(f,u)=>{for(let i=1;i<f.length;i++)if(u<=f[i][0]){const [a,b]=f[i-1],[c,d]=f[i];return b+(d-b)*(u-a)/(c-a)}return f.at(-1)[1]}

// Take the building of district.py and the invented house on the forecourt out of the base mesh.
export function clearOld(city){
 let gone=0
 for(const [mesh] of city.chunks||[]){
  const g=mesh.geometry,a=g?.attributes?.position
  if(!a||mesh.userData.replaced)continue
  if(!g.boundingSphere)g.computeBoundingSphere()
  const s=g.boundingSphere;if(hypot(s.center.x+620,s.center.z+920)>s.radius+20||s.radius>130)continue
  let all=a.count>0
  for(let i=0;i<a.count&&all;i++){const [u,v]=toLocal(a.getX(i),a.getZ(i));all=u>-97&&u<84&&v>-81&&v<19.6}
  if(all){mesh.visible=false;mesh.userData.replaced=true;gone++}
 }
 // Their collision goes in prepareBingo (bingo-cross.js), here the shells leave the base mesh.
 const rows=(city.D?.blocks||[]).filter(b=>strayHouses.includes(b[1]))
 if(city.chunks&&rows.length)landmarkKit(city).retire(rows.map(([p])=>{
  const q=p.map(([x,z])=>toLocal(x,z)),u=q.map(a=>a[0]),v=q.map(a=>a[1])
  return [...origin,angle,min(...u)-1.2,max(...u)+1.2,min(...v)-1.2,max(...v)+1.2]
 }),-.5)
 return gone
}
export function prepareRing(D){
 const row=D.blocks?.find(r=>r[1]===mallId)
 if(row)row[0]=[...outline.slice(0,6),[8.95,eastHall.front],[eastHall.end,eastHall.front],[eastHall.end,-76.9],...outline.slice(7)].map(p=>toWorld(...p))
 for(const p of solidsOf())D.blocks?.push([p.map(q=>toWorld(...q)),0])
 for(const m of masts)D.circles?.push([...toWorld(...m),.3])
}

export function bingoCentre(city){
 const {T,scene,ground,D,pbr}=city
 const base=ground(...origin),land=(u,v)=>ground(...toWorld(u,v))-base
 const retired=clearOld(city)
 if(D?.blocks)prepareRing(D)
 const K=kitOf(T),{box,quad,slab,cassettes,tube,face,detail}=K
 const F=face.front(0),R=(a,b,c,d)=>[[a,c],[b,c],[b,d],[a,d]]
 const taupe=0xa9a496,taupeLow=0xa39c8b,white=0xc9c8be,black=0x1b1c1a,deep=0x0f100f,GR=0x1f5b41,GRlow=0x1a4a37
 const foot=-1.1

 // ---- closed shell: rear, sides, roof ----
 const rear=face.back(-77.7),north=face.north(61.7),side=face.south(-89.65),N2=face.north(81.75)
 const sheet=0xc6c8c5
 slab('sheet',sheet,rear,R(-89.65,-.5,foot,13.5),0,0);slab('sheet',sheet,rear,R(-.5,81.75,foot,16.75),0,0)
 slab('sheet',sheet,N2,R(-77.7,-27.1,foot,16.75),0,0)
 slab('render',white,north,R(-27.1,0,foot,16.6),0,0)
 slab('render',white,F,R(-.5,1.95,13.3,16.55),0,0)
 slab('flat',black,face.front(-27.1),R(61.7,81.75,foot,15.4),0,0);slab('sheet',sheet,face.front(-27.1),R(61.7,81.75,15.4,16.75),0,.05)
 // South face: green field over the loading dock, four strips, white sheet between them.
 const dock=[-53,-32]
 const strips=[[-24,-22.2],[-20,-18],[-15.9,-14.1],[-11.9,-10.1]]
 // Cut the cladding into the wall. Separate coplanar paint layers fight
 // for depth after tile quantisation, especially at oblique angles.
 const southField=R(-52.8,-25.2,6.5,13.3)
 slab('sheet',sheet,side,R(-77.7,16.4,foot,13.4),0,0,[R(dock[0],dock[1],foot+.05,3.6),southField,...strips.map(([a,b])=>R(a,b,4.2,13.3))])
 slab('panel',0x25694a,side,southField,0,.085)
 for(const [i,[a,b]] of strips.entries())slab('panel',0x25694a,side,R(a,b,4.2,13.3),0,.085,i<3?[R(a+.35,b-.35,5.9,7.2)]:[])
 for(const [a,b] of strips.slice(0,3)){const m=(a+b)/2;quad('glass',0x2b3439,[-89.66,5.9,m-.6],[-89.66,5.9,m+.6],[-89.66,7.2,m+.6],[-89.66,7.2,m-.6],[-1,0,0]);box('panel',0xe8e8e2,-89.82,-89.6,5.8,5.9,m-.68,m+.68)}
 // Joints of the sandwich sheets, drawn close up only.
 detail(()=>{
  for(let h=1;h<13;h+=1.1){for(const [a,b] of [[-77.6,-53],[-32,16.3]])if(h<6.5||a>-40)for(const [c,d] of a<-60?[[a,b]]:[[-25.1,-24.1],[-22.1,-20.1],[-17.9,-16],[-14,-12],[-10,11.5]])box('flat',0x9b9e9b,-89.656,-89.65,h,h+.012,c,d,'ebtsf')}
  for(let h=1;h<13;h+=1.1)box('flat',0x9b9e9b,-89.6,-.5,h,h+.012,-77.706,-77.7,'webtf')
  for(let h=1;h<16;h+=1.1)box('flat',0x9b9e9b,-.5,81.7,h,h+.012,-77.706,-77.7,'webtf')
 })
 // Wrapped goods beside the dock, as in frame 383.
 for(const [i,[v,h,col]] of [[-30.9,1.5,0xdfe3e4],[-29.4,1.2,0x6f9fc4],[-27.9,1.7,0xc9b48e]].entries()){const g=land(-90.4,v)+.15;box('flat',0x9a7a4e,-91,-89.8,g,g+.14,v-.55,v+.55,'b');box('panel',col,-90.95,-89.85,g+.14,g+h,v-.5,v+.5,'b')}
 // Goods in the open, Drone.mp4 377 and 381 s (May 2026): coloured crates beside the stair annex, sacks,
 // cartons and blue bales under the canopy, wrapped pallets by the strips, wall lamps, pallets at the
 // far corner, a lamp pole. Which goods and how high is read, their exact places are estimated.
 {
  const load=(u,v,w,d,h,col,layers=1)=>{const g=land(u,v)+.02;box('flat',0x9a7a4e,u-w/2,u+w/2,g,g+.14,v-d/2,v+d/2,'b');for(let i=0;i<layers;i++){const k=i%2*.02;box('panel',col,u-w/2+.03+k,u+w/2-.03-k,g+.15+i*(h-.15)/layers,g+.13+(i+1)*(h-.15)/layers,v-d/2+.03+k,v+d/2-.03-k,i?'b':'b')}}
  for(const [i,[u,v,h,col]] of [[-90.5,-64.9,2.1,0xb23327],[-90.5,-63.9,1.8,0xd8742a],[-90.5,-62.9,2.2,0x2f7d4a],[-91.6,-64.7,1.5,0xd8742a],[-91.6,-63.6,1.2,0xb23327]].entries())load(u,v,.8,.9,h,col,Math.round(h/.3))
  for(const [u,v,h,col,n] of [[-91.2,-59.6,1.4,0xd9d3c4,5],[-91.2,-58.2,1.1,0xd9d3c4,4],[-90.6,-56.6,1.7,0xb48a58,4],[-92,-56.4,1.2,0xb48a58,3],[-91.2,-54.8,1.5,0x3f6f9e,2],[-92.4,-47.8,1.1,0xe2e5e4,1],[-92.4,-42.6,1.4,0xb48a58,4],[-92.4,-37.4,1,0x3f6f9e,2],[-91,-33.4,1.6,0xe2e5e4,1]])load(u,v,1.05,1.15,h,col,n)
  for(const [u,v,h] of [[-92.6,-30.6,1.3],[-92.6,-29.2,1],[-92.4,-27.8,1.4],[-90.7,-26.4,1.5],[-90.7,-25.1,.9]])load(u,v,1,1.1,h,0x3d78ad,2)
  for(let i=0;i<9;i++){const g=land(-90.6,-75)+.02;box('flat',0xa98a5c,-91.2,-90,g+i*.15,g+i*.15+.11,-75.8,-74.6,'b')}
  for(const [u,v] of [[-91.9,-75.9],[-92.2,-74.8]])load(u,v,.9,.9,.95,0xe6e6e0,1)
  for(const v of [-8,1.6,10.6]){box('panel',0x5c6163,-89.95,-89.65,4.2,4.42,v-.16,v+.16);box('panel',0xe8e4d2,-89.93,-89.7,4.17,4.2,v-.12,v+.12)}
  for(const v of [-3.4,6.2]){box('panel',0xa7abaa,-89.74,-89.65,2.7,3.3,v-.4,v+.4);detail(()=>{for(let k=0;k<5;k++)box('flat',0x6f7473,-89.76,-89.74,2.75+k*.11,2.79+k*.11,v-.36,v+.36)})}
  const g=land(-97.2,-20);tube('metal',0x9ea3a3,[-97.2,g-.2,-20],[-97.2,g+8,-20],.085);tube('metal',0x9ea3a3,[-97.2,g+7.95,-20],[-95.8,g+8.15,-20],.045);box('panel',0xb7bcbc,-95.9,-95.2,g+8.08,g+8.2,-20.13,-19.87)
 }
 // Stair annex and the dock with its canopy on tie rods.
 box('sheet',0xd2d4d2,-92.7,-89.6,foot,8,-73,-66,'eb');box('panel',0x8c8f8d,-92.8,-89.6,8,8.12,-73.1,-65.9)
 const DK=[[dock[0],foot],[dock[1],foot],[dock[1],3.6],[dock[0],3.6]]
 quad('concrete',0x6f7069,[-83,foot,DK[0][0]],[-83,foot,DK[1][0]],[-83,3.6,DK[1][0]],[-83,3.6,DK[0][0]],[-1,0,0])
 for(const v of dock)quad('concrete',0x6a6b65,[-89.65,foot,v],[-83,foot,v],[-83,3.6,v],[-89.65,3.6,v],[0,0,v<-40?1:-1])
 quad('concrete',0x4e4f4b,[-89.65,3.6,dock[0]],[-83,3.6,dock[0]],[-83,3.6,dock[1]],[-89.65,3.6,dock[1]],[0,-1,0])
 box('concrete',0x8b8a82,-89.4,-83,foot,.62,dock[0],dock[1],'eb')
 for(let i=0;i<4;i++){const v=-50.2+i*5.1;box('panel',0xb8bcbb,-83.1,-82.95,.62,3.3,v-1.5,v+1.5);detail(()=>{for(let k=1;k<6;k++)box('flat',0x8d9190,-83.13,-83.08,.62+k*.45,.65+k*.45,v-1.5,v+1.5)})}
 box('panel',0xd6d8d5,-93.5,-89.6,4.5,4.66,-61,-32);box('flat',0x7a7d7b,-93.45,-89.6,4.38,4.5,-61,-60.8);box('flat',0x7a7d7b,-93.45,-89.6,4.38,4.5,-32.2,-32)
 detail(()=>{for(let i=0;i<8;i++){const v=-60+i*3.85;tube('metal',0xb7bab8,[-93.2,4.66,v],[-89.66,6.35,v],.022);box('flat',0x7a7d7b,-93.4,-89.6,4.4,4.5,v-.05,v+.05)}})

 // Roof: shallow folds, so that the strips catch the light on every second slope as in the film.
 const deck=(f,v0,v1,k='roof')=>{for(let i=1;i<f.length;i++){const [a,p]=f[i-1],[b,q]=f[i];quad(k,0xc6cac9,[a,p,v0],[b,q,v0],[b,q,v1],[a,p,v1],[p-q,b-a,0])}}
 const wingCut=(a,b)=>{const l=foldS.filter(p=>p[0]>a&&p[0]<b);return [[a,heightOn(foldS,a)],...l,[b,heightOn(foldS,b)]]}
 deck(foldS,-77.6,0);deck(wingCut(-89.6,-61.75),0,16.3);deck(foldN,-77.6,0);deck([[61.7,16.05],[81.7,16.5]],-77.6,-27.15)
 // Step between the two roofs, with the flues and pilasters of frame 386.
 slab('render',white,face.south(-.5),R(-77.6,0,12.4,16.5),0,0)
 for(let i=0;i<9;i++){const v=-3-i*8.3;box('render',0xbdbcb3,-.62,-.5,12.6,15.9,v-.12,v+.12,'e')}
 detail(()=>{for(const v of [-2,-5.6,-9,-10.6,-14,-22,-25,-38])box('flat',0x5d605d,-.56,-.5,15.3,15.62,v-.45,v+.45,'e')})
 // Copings.
 const cope=(a,b,c,d,h,col=0x55595a)=>box('panel',col,a,b,h-.3,h+.1,c,d)
 cope(-89.78,-.5,-77.85,-77.55,13.5,0xb9bcba);cope(-.5,81.85,-77.85,-77.55,16.75,0xb9bcba);cope(-89.78,-89.5,-77.8,16.5,13.4);cope(-89.7,-61.6,16.3,16.55,13.4);cope(-61.75,-61.5,0,16.5,13.4)
 cope(-61.7,.2,-.12,.16,13.45);cope(9,61.8,-.2,.12,16.6,0xb9bcba);cope(61.6,61.85,-27.1,.1,16.6,0xb9bcba);cope(61.7,81.85,-27.2,-26.95,16.75,0xb9bcba);cope(81.65,81.9,-77.8,-27,16.75,0xb9bcba);cope(-.62,-.4,-77.6,0,16.5,0xc9cbc8)
 // Solar strips: two modules wide, a hand over the sheet.
 const strip=(f,u0,u1,v0,v1)=>{
  const a=heightOn(f,u0)+.16,b=heightOn(f,u1)+.16,n=(u1-u0)/1.05,m=(v1-v0)/1.7
  quad('solar',0xffffff,[u0,a,v0],[u1,b,v0],[u1,b,v1],[u0,a,v1],[a-b,u1-u0,0],[[0,0],[n,0],[n,m],[0,m]])
  quad('flat',0x787d80,[u0,a-.1,v1],[u1,b-.1,v1],[u1,b,v1],[u0,a,v1],[0,0,1]);quad('flat',0x787d80,[u0,a-.1,v0],[u0,a-.1,v1],[u0,a,v1],[u0,a,v0],[-1,0,0])
 }
 for(const q of solar)strip(foldS,...q)
 for(const q of solarNorth)strip(foldN,...q)
 const onRoof=(f,u,v,a,b,h,col,k='panel')=>{const y=heightOn(f,u);box(k,col,u-a,u+a,y-.05,y+h,v-b,v+b,'b')}
 // Snow guards across the slope and the smoke vents between them.
 for(const [u,f,to] of [[-77,foldS,14],[-54,foldS,-2],[-43.5,foldS,-2],[-21.4,foldS,-2],[-7,foldS,-2],[21,foldN,-3],[54.5,foldN,-3]])for(let v=-73,i=0;v<to;v+=4.4,i++){
  const y=min(heightOn(f,u-2.4),heightOn(f,u+2.4)),z=max(heightOn(f,u-2.4),heightOn(f,u+2.4)),s=heightOn(f,u+2.4)>heightOn(f,u-2.4)
  const L=s?y:z,r=s?z:y
  if(i%2===0)onRoof(f,u+(i%4?1.9:-1.9),v+2.2,.62,1.1,.42,0xc4c8c8)
  quad('flat',0x9ba09e,[u-2.4,L+.1,v],[u+2.4,r+.1,v],[u+2.4,r+.02,v+.22],[u-2.4,L+.02,v+.22],[0,1,.3])
 }
 // Standing seams, close range only.
 detail(()=>{
  const seam=(f,a,b,v0,v1)=>{for(let u=a+.5;u<b;u+=1){const y=heightOn(f,u);quad('roof',0xc3c7c6,[u-.02,y,v0],[u,y+.05,v0],[u,y+.05,v1],[u-.02,y,v1],[-1,.4,0]);quad('roof',0xc3c7c6,[u+.02,y,v0],[u,y+.05,v0],[u,y+.05,v1],[u+.02,y,v1],[1,.4,0])}}
  seam(foldS,-89.6,-61.7,-77.5,16.2);seam(foldS,-61.7,-.6,-77.5,-.2);seam(foldN,-.4,61.6,-77.5,-.3)
 })
 // Blue dome over the inner court: white kerb, three rings of flat panes, light ribs.
 {
  const cu=4.7,cv=-29,r=4.3,y=heightOn(foldN,cu),n=16,ring=[[4.3,.62],[3.95,2.1],[2.85,3.5],[1.05,4.35]]
  for(let i=0;i<n;i++){
   const t=2*PI*i/n,q=2*PI*(i+1)/n,m=(t+q)/2,at=(R,h,w)=>[cu+cos(w)*R,y+h,cv+sin(w)*R]
   quad('render',0xdedfda,at(r+.12,-.3,t),at(r+.12,-.3,q),at(r+.12,.6,q),at(r+.12,.6,t),[cos(m),0,sin(m)])
   for(let j=0;j<3;j++){
    const [a,b]=ring[j],[c,d]=ring[j+1]
    quad('dome',(i*7+j*3)%11===0?0x86a6c6:[0x1d467d,0x24528c,0x1a3f72][(i+j)%3],at(a,b,t),at(a,b,q),at(c,d,q),at(c,d,t),[cos(m)*(d-b),a-c,sin(m)*(d-b)])
    tube('metal',0x9fb0c0,at(a,b,t),at(c,d,t),.045,4);tube('metal',0x9fb0c0,at(a,b,t),at(a,b,q),.04,4)
   }
   quad('dome',0x2a5a96,at(1.05,4.35,t),at(1.05,4.35,q),at(0,4.55,m),at(0,4.55,m),[0,1,0])
  }
 }
 // Machines: the cluster behind the step, fans on the north roof, vents.
 box('panel',0xdadcd9,-7.2,-1.2,12.9,14.7,-71,-63,'b')
 detail(()=>{for(let i=0;i<5;i++)box('flat',0x33373a,-7.24,-7.2,13.35,14.4,-70.5+i*1.5,-69.4+i*1.5);for(let i=0;i<4;i++)box('panel',0xc9ccca,-6.4+i*1.35,-5.4+i*1.35,14.7,15.3,-69.5,-65)})
 for(const [u,v] of [[2.4,-12.8],[24.6,-6],[24.8,-15],[20.3,-22],[50.6,-6.9]]){const y=heightOn(foldN,u);box('panel',0xcfd2d0,u-.32,u+.32,y,y+.9,v-.32,v+.32,'b');box('panel',0xb4b8b7,u-.6,u+.6,y+.9,y+1.12,v-.6,v+.6)}
 for(const [u,v] of [[-8.6,-2.9],[-83.8,-22],[-61,-40],[-4,-30]]){const y=heightOn(foldS,u);box('panel',0xd6d8d5,u-.45,u+.45,y,y+1,v-.45,v+.45,'b')}

 // ---- south wing ----
 const W=face.front(16.4),back1=face.north(-61.7)
 slab('flat',black,W,R(-89.65,-61.7,foot,13.4),0,0);slab('flat',black,back1,R(0,16.4,foot,13.4),0,0)
 for(let i=0;i<=25;i++){const u=-89.55+i*1.112;if(u>-61.7)break;box('flat',0x353834,u-.03,u+.03,foot,13.2,16.4,16.55,'sb')}
 for(let i=1;i<15;i++){const v=i*1.112;box('flat',0x2b2d2b,-61.7,-61.55,foot,13.2,v-.03,v+.03,'wb')}
 detail(()=>{for(let i=0;i<139;i++){const u=-89.45+i*.2;box('flat',0x2a2c29,u-.035,u+.035,foot,13.1,16.4,16.445,'sbt')}for(let i=0;i<80;i++){const v=.2+i*.2;box('flat',0x2a2c29,-61.7,-61.655,foot,13.1,v-.035,v+.035,'wbt')}})
 // Pale corner board with a dark rim, wraps round to the south face.
 slab('flat',0x2a2c2a,W,R(-89.75,-79.62,7.42,13.3),0,.2);slab('panel',0xb6b7b2,W,R(-89.6,-79.75,7.55,13.18),.2,.24)
 slab('flat',0x2a2c2a,side,R(11.6,16.62,7.42,13.3),0,.12);slab('panel',0xb6b7b2,side,R(11.75,16.5,7.55,13.18),.12,.16)
 // Small yellow notice at the corner. Its text is not readable in the film.
 box('panel',0xd9c325,-89.2,-88.75,2.2,3,16.42,16.5)

 // ---- HIPERMARKET section ----
 const windows=[[-59.95,-58.85,9,11.7,1,0],[-54.35,-53.2,7.6,10.55,0,1],[-47.65,-46.6,10.6,13.37,1,1],[-42,-40.9,11.85,13.33,0,0],[-44.35,-43.25,7.6,9.17,0,1],
  [-37.6,-36.45,9.17,11.9,0,1],[-33.05,-31.97,7.65,9.2,1,2],[-25.3,-24.05,10.5,13.4,0,0],[-17.5,-16.3,11.8,13.3,0,1],[-9.6,-8.5,10.35,13.3,1,1],[-6.25,-4.8,11.8,13.3,0,0],[-.5,.8,10.45,13.3,0,1]]
 // Windows at the eave or on the dark line are kept a finger inside the field, so that every opening is a hole.
 const holes=windows.map(([a,b,c,d,f,p])=>[a,b,max(c,7.66),min(d,13.34),f,p])
 const field=[[-61.7,7.6],[1.9,7.6],[1.9,13.4],[-61.7,13.4]]
 cassettes(taupe,F,field,1.16,{windows:holes})
 for(const [a,b,c,d,f,p] of holes){
  // Deep box frame that stands out from the sheet, pane set back into it.
  const rim=f?0xa7ab3a:0x20242a,t=.11
  for(const q of [R(a,b,c,c+t),R(a,b,d-t,d),R(a,a+t,c+t,d-t),R(b-t,b,c+t,d-t)])slab('panel',rim,F,q,-.3,.17)
  const pane=[0xb9b83c,0x9db4c4,0xb6bb86][p]
  quad('window',pane,[a+t,c+t,-.18],[b-t,c+t,-.18],[b-t,d-t,-.18],[a+t,d-t,-.18],[0,0,1])
 }
 box('flat',0x191b1a,-61.7,1.9,7.3,7.62,0,.14,'s')
 slab('sheet',0xd3d3cb,F,R(-61.7,-29.2,3.2,7.33),-.34,.1)
 detail(()=>{for(let u=-57.6;u<-30;u+=4.1)box('flat',0x9c9c95,u-.008,u+.008,3.2,7.3,.1,.104,'sbt')})
 slab('flat',deep,F,R(-29.2,1.9,2.9,7.33),-.34,.02)

 // ---- black screen with the shop signs, in front of the open gallery ----
 {
  const top=9,P=[[-29.7,top],[-29.7,.05],[-28,.05],[-22.6,2.92],[.1,2.92],[.1,top]]
  slab('flat',0x20221e,F,P,.05,1.72)
  const low=u=>u<-28?.05:u<-22.6?.05+(u+28)/5.4*2.87:2.92
  for(let i=0;i<=99;i++){const u=-29.62+i*.3;if(u>.05)break;box('flat',0x33362f,u-.035,u+.035,low(u),top,1.72,1.98,'s')}
  // Dark green band at the foot, rail along the top.
  slab('panel',GRlow,F,[[-24.9,1.75],[-22.6,2.95],[.1,2.95],[.1,4.05],[-20.6,4.05]],1.98,2.03)
  box('flat',0x2d2f2c,-29.75,.12,top-.05,top+.06,1.7,2.05);detail(()=>{for(let u=-29;u<0;u+=.6)box('flat',0x30332f,u-.02,u+.02,top,top+.42,1.8,1.86);box('flat',0x30332f,-29.7,.1,top+.4,top+.45,1.78,1.88)})
  slab('panel',GR,F,R(-32,-29.7,7.35,9.2),.05,2.1);slab('panel',0x174330,F,R(-31.7,-30,7.65,8.9),2.1,2.11)
 }
 // Pylon with the mark and the rain pipe.
 slab('panel',0x1a1d1b,F,R(.1,1.95,foot,9.75),-.5,2.1);tube('metal',0xa8acaa,[2.02,-.2,2.2],[2.02,9.6,2.2],.055)

 // ---- green tower over the north entry ----
 {
  const P=R(1.95,9.05,3.3,16.5),O=R(2.25,6.45,9.1,12)
  slab('panel',GR,F,P,0,2.7,[O])
  quad('flat',0x121312,[2.25,9.1,.05],[6.45,9.1,.05],[6.45,12,.05],[2.25,12,.05],[0,0,1])
  quad('panel',0xb9b7ae,[2.3,9.6,.1],[3.2,9.6,.1],[3.2,12,.1],[2.3,12,.1],[0,0,1]);quad('panel',0x8e8c84,[4.7,9.6,.1],[5.1,9.6,.1],[5.1,12,.1],[4.7,12,.1],[0,0,1])
  box('panel',0xb4b7b4,2.25,6.45,9.1,9.2,0,2.66);detail(()=>{box('metal',0x9ea3a2,2.25,6.45,10.1,10.16,2.4,2.46);for(let i=0;i<5;i++)tube('metal',0x9ea3a2,[2.4+i,9.2,2.43],[2.4+i,10.1,2.43],.02,5)})
  // Louvre slot beside it.
  slab('flat',deep,F,R(9.05,10,3.85,14.1),0,2.2);detail(()=>{for(let h=3.95;h<14;h+=.2)box('flat',0x2b2d2b,9.07,9.98,h,h+.05,2.2,2.32)})
  // Cheeks of the entry and its height bars.
  box('panel',GRlow,8.75,9.05,foot,3.3,-.3,2.7,'bt')
  const bar=(a,b,h,v)=>{const n=8;for(let i=0;i<n;i++)tube('panel',i%2?0xf0f0ec:0xc62b2c,[a+(b-a)*i/n,h,v],[a+(b-a)*(i+1)/n,h,v],.06,8);for(const u of [a+.4,b-.4])tube('metal',0x8c9090,[u,h,v],[u,3.3,v],.012,4)}
  bar(2.3,8.5,2.72,2.3);bar(-12.5,-7.5,2.62,1.2)
 }

 // ---- north half ----
 const terrace=[14,35.3,9.15,12.1],band=[44.6,57,9.3,11.9]
 const baseLine=[[12,.1],[17.7,5],[47.6,5],[48.7,4.67],[52.7,.1]]
 slab('render',white,F,[[9,16.6],[9,foot],[12,foot],...baseLine,[52.7,foot],[61.7,foot],[61.7,16.6]],-.35,0,[R(terrace[0],terrace[1],terrace[2],terrace[3]),R(...band)])
 // Black base zone with shop windows set back 25 cm.
 const glassU=[[19,25.4],[26.7,35.6],[36.6,41.8]],door=[42.9,44.6]
 slab('flat',0x1f211f,F,[[12,foot],...baseLine,[52.7,foot]],-.35,.1,[...glassU.map(([a,b])=>R(a,b,.42,2.85)),R(...door,.12,3.05)])
 for(const [a,b] of [...glassU,door]){
  const h0=a===door[0]?.12:.42,h1=a===door[0]?3.05:2.85,n=max(1,Math.round((b-a)/2.1))
  quad('pane',0xffffff,[a,h0,-.18],[b,h0,-.18],[b,h1,-.18],[a,h1,-.18],[0,0,1])
  for(let i=0;i<=n;i++){const u=a+(b-a)*i/n;box('flat',0x2c2f30,u-.035,u+.035,h0,h1,-.24,-.1)}
  box('flat',0x2c2f30,a,b,h1-.08,h1,-.24,-.1);box('flat',0x2c2f30,a,b,h0,h0+.09,-.24,-.1)
 }
 // Shop behind the glass.
 const room=(a,b,h0,h1,v0,v1,wall,floorCol,ceil)=>{
  quad('room',wall,[a,h0,v0],[b,h0,v0],[b,h1,v0],[a,h1,v0],[0,0,1]);quad('room',wall,[a,h0,v0],[a,h0,v1],[a,h1,v1],[a,h1,v0],[1,0,0]);quad('room',wall,[b,h0,v0],[b,h0,v1],[b,h1,v1],[b,h1,v0],[-1,0,0])
  quad('room',floorCol,[a,h0,v0],[b,h0,v0],[b,h0,v1],[a,h0,v1],[0,1,0]);quad('room',ceil,[a,h1,v0],[b,h1,v0],[b,h1,v1],[a,h1,v1],[0,-1,0])
 }
 room(18.4,45.4,.12,3.4,-8,-.36,0x8f8b80,0x6d675c,0x9d9b93)
 for(let u=20.5;u<44;u+=3)for(const v of [-2.4,-5.2])box('light',0xffffff,u-.6,u+.6,3.33,3.38,v-.08,v+.08,'t')
 for(let i=0;i<9;i++){const u=20+i*2.75;box('room',[0x5d6f86,0x8a7a63,0x74685a,0x55606b][i%4],u,u+1.9,.12,1.5+(i%3)*.25,-3.4,-2.7,'b');box('room',[0xb9b4a6,0x9aa7b4,0xc1a98a][i%3],u+.1,u+1.8,1.5+(i%3)*.25,1.85+(i%3)*.25,-3.3,-2.8,'b')}
 for(let i=0;i<13;i++)box('room',[0x82796a,0x6f7f8e,0xa0927b][i%3],18.6+i*2.05,20.3+i*2.05,.12,2.5,-7.9,-7.3,'b')
 // Taupe fields with their slanted ends, slots and the long upper window.
 const upperBack=[[41.2,16.45],[45.7,11.95],[57,11.95],[57,16.45]]
 cassettes(taupe,F,upperBack,1.16,{seed:3});cassettes(taupe,F,R(58.9,61.7,11.95,16.45),1.4,{seed:5})
 cassettes(taupeLow,F,[[48.4,9.25],[54.2,3.15],[57,3.15],[57,9.25]],1.16,{seed:7});cassettes(taupeLow,F,R(58.6,61.65,3.15,9.25),1.52,{seed:9})
 cassettes(taupeLow,face.north(61.7),R(-3.2,0,3.15,9.25),1.6,{seed:2});cassettes(taupe,face.north(61.7),R(-3.2,0,11.95,16.45),1.6,{seed:4})
 for(const [a,b,c,d] of [[57,58.9,11.95,16.45],[57,58.6,4.75,9.25]]){slab('flat',deep,F,R(a,b,c,d),0,.02);detail(()=>{for(let h=c+.08;h<d;h+=.19)box('flat',0x34372f,a+.02,b-.02,h,h+.05,.02,.1)})}
 room(band[0]-.3,band[1]+.3,band[2]-.2,band[3]+.3,-5,-.36,0x6b3f33,0x4a3a30,0x8b7d6c)
 for(let u=46;u<56.6;u+=2.6)box('light',0xffffff,u-.7,u+.7,12.13,12.18,-2.1,-1.95,'t')
 for(let i=0;i<5;i++)box('room',[0xa2442f,0x7c5b3c,0x8c8a80][i%3],45.4+i*2.3,46.8+i*2.3,9.1,10.4,-3.8,-3,'b')
 quad('pane',0xffffff,[band[0],band[2],-.16],[band[1],band[2],-.16],[band[1],band[3],-.16],[band[0],band[3],-.16],[0,0,1])
 for(let i=0;i<=11;i++){const u=band[0]+(band[1]-band[0])*i/11;box('flat',0x24272a,u-.035,u+.035,band[2],band[3],-.22,-.06)}
 for(const h of [band[2],band[3]-.08])box('flat',0x24272a,band[0],band[1],h,h+.08,-.22,-.06)
 box('panel',0xd9dad5,band[0]-.05,band[1]+.05,band[2]-.05,band[2],-.2,.1)

 // Rib screen, terrace and the green frame round it.
 const ribs=[[10,13.6],[10,2.67],[14.5,2.67],[14.9,3.36],[23.15,7.4],[23.15,9.15],[14,9.15],[14,12.1],[31,12.1],[32.5,13.6]]
 slab('flat',0x20221e,F,ribs,0,2.55)
 slab('panel',GR,F,[[31,12.1],[35.3,12.1],[35.3,9.15],[23.15,9.15],[23.15,7.4],[36.5,7.4],[36.5,13.6],[32.5,13.6]],0,2.72)
 {
  const low=u=>u<14.5?2.67:u<14.9?3.36:min(9.15,3.36+(u-14.9)*(7.4-3.36)/8.25)
  for(let i=0;i<76;i++){
   const u=10.05+i*.3;if(u>32.2)break
   if(u<14)box('flat',0x33362f,u-.035,u+.035,low(u),13.6,2.55,2.7,'s')
   else{if(u<23.1)box('flat',0x33362f,u-.035,u+.035,low(u),9.15,2.55,2.7,'s');box('flat',0x33362f,u-.035,u+.035,12.1+max(0,u-31),13.6,2.55,2.7,'s')}
  }
  // Open lattice above, cut off along the slanted end.
  const end=u=>u<33.4?13.6:13.6+(u-33.4)*(16.4-13.6)/(38.05-33.4)
  for(let i=0;i<28;i++){const u=9.84+i*1.034;box('flat',0x232523,u-.04,u+.04,end(u),16.5,2.45,2.6);if(i%3===0)box('flat',0x232523,u-.03,u+.03,16.35,16.45,0,2.5)}
  for(const [h,b] of [[14.85,35.4],[16.5,38.1],[13.62,33.4]])box('flat',0x232523,9.8,b,h-.05,h+.05,2.44,2.62)
  tube('flat',0x232523,[33.4,13.6,2.53],[38.1,16.45,2.53],.07,4)
 }
 {
  const [a,b,c,d]=terrace,v=-6
  quad('concrete',0x9a978e,[a,c,v],[b,c,v],[b,c,2.5],[a,c,2.5],[0,1,0]);quad('render',0xdeddd6,[a,d,v],[b,d,v],[b,d,0],[a,d,0],[0,-1,0]);quad('render',0xc7c5bc,[a,d-.001,0],[b,d-.001,0],[b,d-.001,2.5],[a,d-.001,2.5],[0,-1,0])
  for(const u of [a,b])quad('render',0x4a4b47,[u,c,v],[u,c,0],[u,d,0],[u,d,v],[u===a?1:-1,0,0])
  room(a,b,c,d,-11,v,0x8d8172,0x6a5b49,0xa29a8c)
  quad('pane',0xffffff,[a,c,v],[b,c,v],[b,d,v],[a,d,v],[0,0,1])
  for(let i=0;i<=11;i++){const u=a+(b-a)*i/11;box('flat',0x202324,u-.04,u+.04,c,d,v-.05,v+.06)}
  for(const u of [22,29])box('flat',0x2a2c2b,u-.2,u+.2,c,d,1.4,1.8,'bt')
  // Glass balustrade.
  quad('rail',0xaec0c4,[a,c+.06,2.45],[b,c+.06,2.45],[b,c+.95,2.45],[a,c+.95,2.45],[0,0,1]);box('metal',0xb9bdbd,a,b,c+.95,c+1,2.42,2.48)
  detail(()=>{for(let u=a+.05;u<=b;u+=1.52)box('metal',0x9da2a2,u-.02,u+.02,c,c+.95,2.42,2.48)})
  for(let i=0;i<8;i++)for(const w of [-3.6,.6])box('light',0xffffff,a+1.4+i*2.6-.09,a+1.4+i*2.6+.09,d-.03,d-.002,w-.09,w+.09,'t')
  // Café furniture of the opening photographs, simplified.
  detail(()=>{for(let i=0;i<7;i++){const u=a+1.6+i*2.9;box('flat',0x5d4a37,u-.4,u+.4,c+.72,c+.76,-.4,.4);tube('flat',0x2a2b2a,[u,c,0],[u,c+.72,0],.035,5);for(const k of [-1,1]){box('flat',0x33352f,u+k*.75-.22,u+k*.75+.22,c+.42,c+.48,-.22,.22);box('flat',0x33352f,u+k*.93-.03,u+k*.93+.03,c+.45,c+.9,-.22,.22)}}})
 }
 // Plinth and rain pipes.
 box('concrete',0x86857e,52.9,61.75,foot,.75,0,.05,'sb');box('concrete',0x86857e,61.7,61.75,foot,.7,-27.1,.05,'wb')
 for(const [u,h] of [[61.4,11.9]])tube('metal',0xbfc2c0,[u,.2,.17],[u,h,.17],.05)
 for(let i=0;i<9;i++)tube('metal',0xb5b8b6,[-85+i*20,-.6,-77.82],[-85+i*20,i<5?13.2:16.4,-77.82],.06,5)

 // ---- open parking level ----
 {
  const {u0,u1,v0,ceiling:c,beam}=garage,conc=0x8f8c83
  // Light from outside dies away towards the back, painted into the vertices as a quiet base.
  quad('concrete',0x625f58,[-61.7,c,v0],[u1+.3,c,v0],[u1+.3,c,-.3],[-61.7,c,-.3],[0,-1,0])
  const wallBand=(a,b)=>{ // back wall with a painted foot
   quad('concrete',0x8a8880,[a,.95,v0],[b,.95,v0],[b,c,v0],[a,c,v0],[0,0,1]);quad('concrete',0x3f5a4c,[a,foot,v0],[b,foot,v0],[b,.95,v0],[a,.95,v0],[0,0,1])
  }
  wallBand(-61.7,u1+.3)
  for(const [u,n,v0] of [[-61.7,1,garage.v0],[u1+.28,-1,eastHall.front]]){quad('concrete',0x86847c,[u,.95,v0],[u,.95,0],[u,c,0],[u,c,v0],[n,0,0]);quad('concrete',0x3f5a4c,[u,foot,v0],[u,foot,0],[u,.95,0],[u,.95,v0],[n,0,0])}
  for(const u of columnsU)for(const v of columnsV){
   box('concrete',conc,u-half,u+half,foot,c,v-half,v+half,'bt')
   box('concrete',0x9a978d,u-.42,u+.42,beam-.02,beam+.03,v-.42,v+.42)
   if(v<-5&&v>-22)for(const [k,h] of [[0,.2],[1,.55],[2,.9]])box('flat',k%2?0x1f201e:0xd9b52e,u-half-.012,u+half+.012,land(u,v)+.12+h-.18,land(u,v)+.12+h+.17,v-half-.012,v+half+.012,'bt')
  }
  for(const v of columnsV.slice(2))box('concrete',conc,.94,1.46,foot,c,v-half,v+half,'bt')
  // Columns of the rear hall carry one yellow band instead of the stripes of the front rows.
  for(const u of [...columnsU,1.2])for(const v of columnsV.slice(3))box('flat',0xd9b52e,u-half-.012,u+half+.012,.55,.95,v-half-.012,v+half+.012,'bt')
  // Second stair: plastered box, steel door and wired pane towards the aisle.
  {
   const [a,b,l,r]=stair
   quad('render',0xb9b8b0,[a,foot,l],[a,foot,r],[a,c,r],[a,c,l],[-1,0,0]);quad('render',0xb9b8b0,[a,foot,r],[b,foot,r],[b,c,r],[a,c,r],[0,0,1]);quad('render',0xb9b8b0,[a,foot,l],[b,foot,l],[b,c,l],[a,c,l],[0,0,-1])
   box('panel',0x7d2f2a,4.7,5.9,foot,2.3,l-.05,l+.01,'e');quad('window',0xb5c0c0,[5.45,1.2,l-.06],[5.7,1.2,l-.06],[5.7,2,l-.06],[5.45,2,l-.06],[0,0,-1]);box('metal',0xb9bdbd,4.85,4.95,1.05,1.15,l-.12,l-.05)
   box('panel',0xb8231f,7,7.3,.9,1.6,l-.2,l)
  }
  for(const u of [...columnsU,1.2])box('concrete',0x7d7a72,u-.2,u+.2,beam,c,v0,-.35,'t')
  for(const v of columnsV.slice(1))box('concrete',0x7d7a72,-61.7,u1+.3,beam+.1,c,v-.16,v+.16,'t')
  // Core: plastered sides, glazed hall towards the forecourt, a lit inner door to the garage.
  const [a,b,l,r]=core
  quad('render',0xb9b8b0,[a,foot,l],[a,foot,r],[a,c,r],[a,c,l],[-1,0,0]);quad('render',0xb9b8b0,[b,foot,l],[b,foot,r],[b,c,r],[b,c,l],[1,0,0]);quad('render',0xb9b8b0,[a,foot,l],[b,foot,l],[b,c,l],[a,c,l],[0,0,-1])
  box('panel',0x5f6664,-4.6,-2.4,foot,2.35,l-.05,l+.01,'e');quad('window',0xb5c0c0,[-4.45,.2,l-.06],[-2.55,.2,l-.06],[-2.55,2.2,l-.06],[-4.45,2.2,l-.06],[0,0,-1]);box('flat',0x2b2e2d,-3.53,-3.47,.15,2.25,l-.08,l-.05)
  room(a+.12,b-.12,.1,2.95,-11.8,-.2,0xb7b2a5,0x8f8a7e,0xc4c1b6)
  for(let i=0;i<4;i++)box('light',0xffffff,a+1,b-1,2.88,2.93,-2-i*2.6-.07,-2-i*2.6+.07,'t')
  // Escalators at the back of the hall.
  for(const u of [-5.4,-2.6]){quad('room',0x3a3d3e,[u,.12,-4.2],[u+1.2,.12,-4.2],[u+1.2,2.9,-9],[u,2.9,-9],[0,.86,.5]);for(const k of [0,1.2])quad('room',0x9ba4a6,[u+k,.12,-4.2],[u+k,1,-4.2],[u+k,2.94,-7.6],[u+k,2.9,-9],[k?1:-1,0,0])}
  quad('pane',0xffffff,[a,.1,r],[b,.1,r],[b,2.9,r],[a,2.9,r],[0,0,1])
  for(const u of [a,-5.4,-4.4,-3.5,-2.6,-1.6,b])box('flat',0x2a2d2e,u-.04,u+.04,.05,2.92,r-.06,r+.07);box('flat',0x2a2d2e,a,b,2.2,2.28,r-.06,r+.07)
  // Services under the ceiling: sprinkler mains and branches, cable tray, rain pipes from the roof.
  detail(()=>{
   tube('panel',0xa93328,[-61.5,3.44,-7],[a-.2,3.44,-7],.055,8);tube('panel',0xa93328,[-61.5,3.44,-26.4],[u1,3.44,-26.4],.055,8);tube('panel',0xa93328,[-61.4,3.44,-26.4],[-61.4,3.44,-7],.055,8)
   for(let u=-59;u<8;u+=4.1){tube('panel',0xa93328,[u,3.5,-32],[u,3.5,-13],.022,5);if(u<a-1)tube('panel',0xa93328,[u,3.5,-12.4],[u,3.5,-1.2],.022,5)}
   for(const [v,e] of [[-10.4,a-.3],[-22.9,u1]]){box('metal',0x9da19f,-61.6,e,3.42,3.45,v-.15,v+.15);for(const k of [-.15,.14])box('metal',0x9da19f,-61.6,e,3.45,3.51,v+k,v+k+.01);for(let u=-60;u<e;u+=2.05)tube('metal',0x7b7f7d,[u,3.45,v],[u,c,v],.008,4)}
   for(const u of [-47.3,-22.75]){tube('metal',0xb9bcba,[u,foot,-12.35],[u,3.7,-12.35],.075,8);tube('metal',0xb9bcba,[u,3.7,-12.35],[u,3.7,-32.8],.075,8)}
   for(const v of lanes.rear){tube('panel',0xa93328,[-61.5,3.44,v+1.6],[u1,3.44,v+1.6],.055,8);for(let u=-59;u<8;u+=4.1)tube('panel',0xa93328,[u,3.5,v-3],[u,3.5,v+8],.022,5);box('metal',0x9da19f,-61.6,u1,3.42,3.45,v-1.75,v-1.45);for(const k of [-1.75,-1.46])box('metal',0x9da19f,-61.6,u1,3.45,3.51,v+k,v+k+.01)}
   // Extract duct over the last aisle.
   box('metal',0xa9adab,-58,6,3.2,3.62,-76.2,-75.4)
   for(let i=0;i<16;i++){const v=-1.4-i*4.6;box('metal',0xa4a8a6,-61.7,-61.62,1.6,1.66,v-1.8,v+1.8)}
  })
 }
 // Low concrete wall towards the lane north of the forecourt, steps with the ground.
 northWall.slice(1).forEach(([c,d],i)=>{
  const [a,b]=northWall[i],L=hypot(c-a,d-b),n=ceil(L/3),x=(c-a)/L,z=(d-b)/L
  for(let k=0;k<n;k++){
   const p=k/n*L+.01,q=(k+1)/n*L-.01,A=[a+x*p,b+z*p],B=[a+x*q,b+z*q],h=max(land(...A),land(...B))+.95,w=.13,o=[-z*w,x*w]
   const e=min(land(...A),land(...B))-.6,c4=[[A[0]-o[0],A[1]-o[1]],[B[0]-o[0],B[1]-o[1]],[B[0]+o[0],B[1]+o[1]],[A[0]+o[0],A[1]+o[1]]]
   c4.forEach((p1,m)=>{const p2=c4[(m+1)%4],m1=[(p1[0]+p2[0])/2-(A[0]+B[0])/2,0,(p1[1]+p2[1])/2-(A[1]+B[1])/2];quad('concrete',0x8b887e,[p1[0],e,p1[1]],[p2[0],e,p2[1]],[p2[0],h,p2[1]],[p1[0],h,p1[1]],m1)})
   quad('concrete',0x9a978d,...c4.map(p=>[p[0],h,p[1]]),[0,1,0])
  }
 })
 // Tube railing between the south car park and the pavement of I ulica.
 railing.slice(1).forEach(([c,d],i)=>{
  const [a,b]=railing[i],n=Math.round(hypot(c-a,d-b)/2.3),at=k=>{const u=a+(c-a)*k/n,v=b+(d-b)*k/n;return [u,land(u,v)+.1,v]}
  for(let k=0;k<=n;k++){
   const p=at(k);tube('panel',0x6f7a72,p,[p[0],p[1]+1.05,p[2]],.03,6)
   if(k<n){const q=at(k+1);for(const h of [.4,.72,1.05])tube('panel',0x6f7a72,[p[0],p[1]+h,p[2]],[q[0],q[1]+h,q[2]],h>1?.028:.02,6)}
  }
 })
 // Lamps of the parking level, terrace, entries and dock. Those inside also burn by day.
 const lamps=[]
 const lamp=(u,h,v,long,by=1,r=8.4,p=7,hex=0xf1f4ec)=>{
  lamps.push([u,v]);if(long)box('light',0xffffff,...(long>0?[u-.72,u+.72]:[u-.06,u+.06]),h,h+.07,...(long>0?[v-.06,v+.06]:[v-.72,v+.72]),'t')
  const [x,z]=toWorld(u,v);addFixture(scene,{x,y:base+h,z},hex,r,p,by)
 }
 for(let i=0;i<9;i++)lamp(-58.6+i*5.9,3.4,lanes.front,1)
 for(let i=0;i<11;i++)lamp(-58.6+i*6.3,3.4,lanes.back,1)
 for(let i=0;i<8;i++)lamp(-56+i*7.1,3.42,-16.6,1,.6,7,3.4)
 for(const v of lanes.rear)for(let i=0;i<8;i++)lamp(-57+i*8.6,3.4,v,1,1,10.4,7.6)
 for(const v of [-32.8,-49.2,-65.5])for(let i=0;i<5;i++)lamp(-51.6+i*13.2,3.42,v,1,.6,9,3.2)
 for(const v of [-3.6,-14.4])lamp(lanes.entrySouth,3.42,v,-1)
 for(const u of [-19,-3.5])lamp(u,2.85,1.1,1,0,5.4,2.2,0xffe6bd)
 for(let i=0;i<4;i++)lamp(17+i*5.2,12,-1,0,.15,6,2.4,0xffe2b8)
 for(const u of [22,30.5,39,43.7])lamp(u,2.9,.9,0,0,4.6,1.7,0xfff0d4)
 for(const v of [-56,-46,-37])lamp(-91.4,4.35,v,-1,0,6.5,2.2)


 const headroom=(x,z)=>headroomAt(...toLocal(x,z))
 if(previousDeck(city)&&city.drawn?.('bingo-centre')){
  K.batches.clear()
  return {base,land,retired,lamps,headroom}
 }
 // ---- materials and meshes ----
 const night=()=>scene.userData.lightState?.[17]||0
 const std=o=>new T.MeshStandardMaterial({vertexColors:true,metalness:0,...o})
 const scan=(name,means,o)=>{
  if(!pbr?.has?.(name))return std({roughness:o.rough??.85})
  // The odd scale keeps this copy apart from the shared one, which reads no vertex colours.
  const m=pbr.get(name,{scale:o.scale*1.0009,normalScale:o.normal,metalness:0,roughness:1})
  m.vertexColors=true;if(m.map)m.color.setRGB(1/means[0],1/means[1],1/means[2])
  return m
 }
 const solarMap=solarTexture(T),pack=packSigns(signList.map(s=>({...s}))),signMap=signTexture(T,pack)
 const mats={
  render:scan('plaster_white',[.407,.366,.351],{scale:1,normal:.14}),
  concrete:scan('concrete',[.173,.163,.146],{scale:1.2,normal:.6}),
  sheet:std({roughness:.55}),panel:std({roughness:.46}),flat:std({roughness:.62}),roof:std({roughness:.5}),metal:std({roughness:.38,metalness:1}),
  solar:std({roughness:.3,envMapIntensity:.45,map:solarMap||null,color:solarMap?0xffffff:0x232a3a}),
  dome:std({roughness:.07,envMapIntensity:1.3}),
  window:std({roughness:.12,emissive:0xd8c98c,emissiveIntensity:.02}),
  rail:std({roughness:.06,transparent:true,opacity:.34,depthWrite:false,side:T.DoubleSide}),
  pane:std({color:0x59645f,roughness:.06,transparent:true,opacity:.22,depthWrite:false}),
  room:new T.MeshBasicMaterial({vertexColors:true}),
  light:std({color:0xe9ece6,emissive:0xf4f3e6,emissiveIntensity:1.2,roughness:.5}),
  sign:new T.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:0,map:signMap,emissiveMap:signMap,emissive:signMap?0xffffff:0,emissiveIntensity:.05,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
 }
 mats.pane.userData.cityFinish='foyerGlass';mats.render.userData.cityFinish??='masonry'
 for(const k in mats)mats[k].name='bingo-'+({light:'emissive-light',sign:'emissive-sign',window:'emissive-window'}[k]||k)
 // Signs: boards get a body, free letters a dark return behind the lit face.
 const planes={front:F,wing:W,side,screen:face.front(1.98),pylon:face.front(2.1),tower:face.front(2.7)}
 for(const s of pack.list){
  const P=s.f==='in'?face.front(s.v):s.f==='out'?face.back(s.v):s.f==='left'?face.south(s.u):s.f==='right'?face.north(s.u):s.f==='floor'?{at:(a,h,d)=>[a,.152-3+d,-h],n:[0,1,0],a:[1,0,0]}:planes[s.f],[x,y,w,h]=s.px,t=[[x/pack.W,1-(y+h)/pack.H],[(x+w)/pack.W,1-(y+h)/pack.H],[(x+w)/pack.W,1-y/pack.H],[x/pack.W,1-y/pack.H]]
  // Read from the other side the first letter lies at the greater u.
  if(s.f==='out'||s.f==='right')t.splice(0,4,t[1],t[0],t[3],t[2])
  if(s.bg){slab('flat',0x2a2c2c,P,R(s.a0,s.a1,s.h0,s.h1),0,s.d-.004)}
  const put=(d,col)=>quad('sign',col,P.at(s.a0,s.h0,d),P.at(s.a1,s.h0,d),P.at(s.a1,s.h1,d),P.at(s.a0,s.h1,d),P.n,t)
  if(s.deep)for(const k of [.1,.07,.035])put(s.d-k,0x4a4a48)
  put(s.d,0xffffff)
 }
 const root=new T.Group();root.name='TC Bingo';root.position.set(origin[0],base,origin[1]);root.rotation.y=-angle
 const fine=new T.Group(),lod=new T.LOD();lod.name='TC Bingo / detail';lod.addLevel(fine,0);lod.addLevel(new T.Group(),240);root.add(lod)
 for(const b of K.batches.values()){
  const mesh=new T.Mesh(K.geometry(b),mats[b.k]);mesh.name='TC Bingo / '+b.k+(b.near?' detail':'')
  const clear=['pane','rail','sign','light','room'].includes(b.k)
  mesh.castShadow=!clear&&!b.near;mesh.receiveShadow=!clear
  if(b.k==='pane')mesh.renderOrder=1
  if(b.k==='sign')mesh.renderOrder=2
  ;(b.near?fine:root).add(mesh)
 }
 K.batches.clear()
 // Every shared material follows the night factor through the first mesh that draws it.
 const follow=(k,f)=>root.traverse(o=>{if(o.material===mats[k])o.onBeforeRender=()=>f(night())})
 follow('sign',n=>{mats.sign.emissiveIntensity=.05+.85*n})
 follow('light',n=>{mats.light.emissiveIntensity=1.1+.7*n})
 follow('window',n=>{mats.window.emissiveIntensity=.02+.3*n})
 follow('room',n=>{mats.room.color.setScalar(.62-.12*n)})
 scene.add(root)
 return {root,base,land,retired,lamps,pack,mats,headroom:(x,z,current)=>headroomAt(...toLocal(x,z),current)}
}
