// The town side of the railway station: what lies between Željeznička, the bus station and
// the blank gable. Sources: Street View "3 Željeznička", image of September 2025 (looked at,
// nothing stored), the satellite picture of 2026 and Drone.mp4 1:12 to 1:28. There is no
// square, no canopy, no clock and no name board: a worn gravel car park, an asphalt lane to
// the store, a weedy strip with short timber posts, poles and wires, trees and two sheds.
// Frame of STATION.md. Places are read from the pictures to about a metre.
import {noise} from './station-kit.js'
// Smooth field between the points of the noise, so that no square of the ground shows.
const soft=(x,y,k=0)=>{const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,u=a*a*(3-2*a),v=b*b*(3-2*b);return (noise(i,j,k)*(1-u)+noise(i+1,j,k)*u)*(1-v)+(noise(i,j+1,k)*(1-u)+noise(i+1,j+1,k)*u)*v}
const {hypot,abs,max,min,round,ceil,atan2,cos,sin,PI}=Math
const shadeOf=(c,k)=>{const f=s=>min(255,round((c>>s&255)*k))<<s;return f(16)|f(8)|f(0)}
const inPoly=(p,u,v)=>{let h=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[j],[c,d]=p[i];if((b>v)!==(d>v)&&u<(c-a)*(v-b)/(d-b)+a)h=!h}return h}
// Convex pieces: [outline, height above the terrain, look, colour].
export const TOWN=[
 [[[-13,-56.3],[-8.8,-56.8],[-7.2,-50.2],[-14,-47]],.05,'asph',0x8b867c],
 [[[-14,-47],[-7.2,-50.2],[13.6,-27.1],[9.5,-23.5]],.05,'asph',0x8b867c],
 [[[9.5,-23.5],[13.6,-27.1],[15.25,-29],[15.25,-21.4],[13.5,-21.4]],.05,'asph',0x868177],
 [[[-13,-56.3],[-14,-47],[-19,-42.5],[-30,-43],[-30,-54.2]],.05,'asph',0x8f8a80],
 [[[-30,-43],[-19,-42.5],[-5.4,-33.5],[-7,-21.4],[-27.5,-21.4],[-30,-36]],.05,'grav',0xa29a8b],
 [[[-25.2,-21.4],[-17.6,-21.4],[-16.8,1],[-25.4,1]],.05,'grav',0x9a917f],
 [[[-30,-41.5],[-30,-36],[-49,-30.6],[-50,-34.4],[-36,-39.6]],.05,'grav',0x9a917f]
]
export const VERGE=[[[-19,-42.5],[-14,-47],[-1,-34],[-5.4,-33.5]],[[-5.4,-33.5],[-1,-34],[9.5,-23.5],[13.5,-21.4],[-7,-21.4]]]
export function townHeight(u,v){
 if(u< -50||u>15.3||v>1.05||v< -57)return 0
 for(const [p,h] of TOWN)if(inPoly(p,u,v))return h
 return 0
}
// Where cars stand: [u, v, heading in the frame as du, dv].
const ROW=[[-19,-42.5],[.834,.552]]
export const CARS=[
 ...[2.2,5.1,8,10.9,13.8].map(t=>[ROW[0][0]+ROW[1][0]*t-.552*2.9,ROW[0][1]+ROW[1][1]*t+.834*2.9,.552,-.834]),
 [-21.4,-25.6,1,.05],[-22,-28.9,1,.05],[-22.6,-32.2,-1,-.05],[-23.3,-35.4,1,.05],[-23.9,-38.7,1,.05],
 [-9.2,-24.2,-1,0],[-23.6,-7.2,.06,1],[-21.2,-52.6,1,-.13],[-26.4,-51.9,1,-.13]
]
// Solid things for the walker: [u, v, radius].
export const TIMBER=[-12.6,-44.7,9.7],CONCRETE=[-13.9,-45.6,8.4]
export const FAR=[[-27.4,-32.6,9.8],[-31.5,-54.9,9.4]]
export const SHEDS={timber:[-38.8,-42.2,4.8,3.4],lean:[-2.85,-19.2,2.0,3.5]}
const post=j=>{const t=1.2+j*2.45;return [-14+.707*t-.5,-47+.707*t+.5]}
export const POSTS=Array.from({length:12},(_,j)=>post(j)).filter((_,j)=>j!==4&&j!==9)
export const solids=()=>[
 ...POSTS.map(([u,v])=>[u,v,.13]),...[TIMBER,CONCRETE,...FAR].map(([u,v])=>[u,v,.2]),[-19.3,-41.9,.07],
 ...[-1.6,0,1.6].map(k=>[SHEDS.timber[0]+k,SHEDS.timber[1],1.75]),...[-.9,.9].map(k=>[SHEDS.lean[0],SHEDS.lean[1]+k,.95])
]

export function stationTown(K,g,worn=[]){
 const {box,bar,rope,face,detail,tiled}=K
 for(const [p,h,key,color] of TOWN)K.ground(key,color,g,p,h,{step:1.1,skirt:.18,tone:(u,v)=>shadeOf(color,.84+.14*soft(u*.3,v*.3)+.1*soft(u*.11+3,v*.13,2)+.035*noise(round(u*3),round(v*3)))})
 // The apron of the bus station and the way over the tracks, in the shape of the map.
 for(const t of worn){
  const v=(t[0][1]+t[1][1]+t[2][1])/3,area=(t[1][0]-t[0][0])*(t[2][1]-t[0][1])-(t[2][0]-t[0][0])*(t[1][1]-t[0][1])
  if(abs(area)<.02)continue
  const key=v>-1?'grav':'asph',color=v>-1?0x9b9483:0x868278
  K.ground(key,color,g,area>0?t:[t[0],t[2],t[1]],.135,{step:2.4,tone:(u,v)=>shadeOf(color,.86+.13*soft(u*.22,v*.22)+.08*soft(u*.09,v*.09,4))})
 }
 for(const p of VERGE)K.ground('grass',0x6a7147,g,p,.035,{step:.8,tone:(u,v)=>shadeOf(soft(u*.7,v*.7)>.7?0x67603f:0x4b5930,.84+.24*soft(u*.9,v*.9,3))})
 // Short timber posts that keep the cars off the weeds, none of them quite upright.
 POSTS.forEach(([u,v],j)=>{const y=g(u,v),h=.55+.25*noise(j,3);bar('wood',shadeOf(0x74685a,.8+.35*noise(j,9)),[u,v,y-.2],[u+(noise(j)-.5)*.12,v+(noise(j,1)-.5)*.12,y+h],.075,7,.07)})
 // Poles: concrete tube and tarred timber side by side at the end of the strip.
 const tops=[]
 const pole=([u,v,h],timber)=>{
  const y=g(u,v),a=timber?.06:0,top=[u+a,v+.02,y+h]
  bar(timber?'wood':'cast',timber?0x7a6b5a:0xa9a79f,[u,v,y-.3],top,timber?.14:.155,10,timber?.095:.1)
  if(timber){bar('wood',0x6d6052,[u-.75,v,y+h-.45],[u+.85,v,y+h-.42],.05,4)
   detail(()=>{for(const k of [-.68,-.3,.42,.78])bar('flat',0xd9d6cc,[u+k,v,y+h-.4],[u+k,v,y+h-.24],.04,7,.028)})
  }else{
   bar('sheet',0x3a3a38,[u+.17,v,y+.1],[u+.17,v,y+h-.6],.035,6)
   detail(()=>{for(const k of [2.1,4.3,6.4])box('sheet',0x3a3a38,u,v,y+k,.37,.37,.05,{open:''})})
  }
  tops.push(top)
 }
 pole(CONCRETE,false);pole(TIMBER,true);for(const p of FAR)pole(p,true)
 const wire=(a,b,sag,r=.011)=>rope('flat',0x1f1e1d,a,b,r,sag,9)
 const [con,tim,far,road]=tops,off=(p,a,h)=>[p[0]+a,p[1],p[2]-h]
 for(const k of [-.68,-.3,.42,.78]){wire(off(tim,k,.24),off(far,k,.24),.55);wire(off(far,k,.24),off(road,k,.24),.6)}
 wire(off(con,0,.2),off(tim,0,.9),.08,.02);wire(off(tim,0,.7),[-3.95,-20.9,6.0],.45,.014);wire(off(con,0,.5),[-8.9,-21.22,8.4],.4,.012)
 // No stopping sign at the near corner of the strip.
 {
  const [u,v]=[-19.3,-41.9],y=g(u,v),n=[.18,-.98]
  bar('sheet',0x8b8e8d,[u,v,y-.2],[u,v,y+2.75],.03,8)
  const disc=(r,k,c)=>bar('flat',c,[u+n[0]*k,v+n[1]*k,y+2.45],[u+n[0]*(k+.02),v+n[1]*(k+.02),y+2.45],r,20)
  disc(.3,.035,0xb3282b);disc(.235,.062,0x1f4f9a)
  const s=[n[1],-n[0]],m=.095
  for(const w of [1]){const a=[u+n[0]*m-s[0]*.17*w,v+n[1]*m-s[1]*.17*w,y+2.62],b=[u+n[0]*m+s[0]*.17*w,v+n[1]*m+s[1]*.17*w,y+2.28];bar('flat',0xb3282b,a,b,.026,4)}
  box('flat',0x24559e,u+n[0]*.05,v+n[1]*.05,y+1.86,.5,.02,.22,{r:.18,open:''})
 }
 // Black lean-to at the town end of the north west wall: boards, ribbed sheet, a gap for a door.
 {
  const [u,v,w,d]=SHEDS.lean,y=min(g(u-w/2,v),g(u+w/2,v))-.1,x0=u-w/2+.05,x1=u+w/2,a=v-d/2,b=v+d/2,H=2.05
  const side=(p,q,h0,h1,o)=>face('wood',0x37302a,[[...p,y],[...q,y],[...q,y+h1],[...p,y+h0]],o)
  side([x1,a],[x1,b],H,H,[1,0,0]);side([x0,a],[x1,a],H+.55,H,[0,-1,0]);side([x0,b],[x1,b],H+.55,H,[0,1,0])
  face('wood',0x241f1b,[[x1+.012,v-.5,y+.1],[x1+.012,v+.42,y+.1],[x1+.012,v+.42,y+1.9],[x1+.012,v-.5,y+1.9]],[1,0,0])
  const roof=(k,c,o)=>face('rib',c,[[x0,a-.2,y+H+.62-k],[x0,b+.2,y+H+.62-k],[x1+.32,b+.2,y+H-.02-k],[x1+.32,a-.2,y+H-.02-k]],o)
  roof(0,0x6e6157,[.3,0,1]);roof(.05,0x3a332d,[-.3,0,-1])
  face('rib',0x5b5048,[[x1+.32,a-.2,y+H-.07],[x1+.32,b+.2,y+H-.07],[x1+.32,b+.2,y+H-.02],[x1+.32,a-.2,y+H-.02]],[1,0,0])
 }
 // Timber shed under grey felt with maroon doors towards the lane.
 {
  const [u,v,w,d]=SHEDS.timber,y=min(...[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>g(u+a*w/2,v+b*d/2)))-.12,x0=u-w/2,x1=u+w/2,a=v-d/2,b=v+d/2,H=2.45,R=3.55
  const c=0x4b3f34
  face('wood',c,[[x0,a,y],[x1,a,y],[x1,a,y+H],[x0,a,y+H]],[0,-1,0]);face('wood',c,[[x0,b,y],[x1,b,y],[x1,b,y+H],[x0,b,y+H]],[0,1,0])
  for(const [x,o] of [[x0,-1],[x1,1]])face('wood',shadeOf(c,.92),[[x,a,y],[x,b,y],[x,b,y+H],[x,v,y+R],[x,a,y+H]],[o,0,0])
  for(const s of [-1,1]){
   const e=v+s*(d/2+.3),q=y+H-.3*(R-H)/(d/2)+.06
   face('flat',0x77756f,[[x0-.25,v,y+R+.06],[x1+.25,v,y+R+.06],[x1+.25,e,q],[x0-.25,e,q]],[0,s*.5,1])
   face('timber',0x2d2722,[[x0-.25,v,y+R-.02],[x1+.25,v,y+R-.02],[x1+.25,e,q-.08],[x0-.25,e,q-.08]],[0,-s*.5,-1])
   face('timber',0x38302a,[[x0-.25,e,q-.08],[x1+.25,e,q-.08],[x1+.25,e,q],[x0-.25,e,q]],[0,s,0])
   for(const [x,o] of [[x0-.25,-1],[x1+.25,1]])face('timber',0x38302a,[[x,v,y+R-.06],[x,e,q-.1],[x,e,q+.01],[x,v,y+R+.07]],[o,0,0])
  }
  for(const k of [0,1]){const p=u-1.18+k*1.2;box('timber',0x6b2a2c,p+.58,b+.03,y+.14,1.14,.05,2.0,{open:'b'});for(const h of [.35,1.7])box('sheet',0x2b2826,p+.58,b+.062,y+h,1.0,.014,.06,{open:'b'})}
 }
}
