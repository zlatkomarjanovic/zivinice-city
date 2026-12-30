// Rooms behind the glass of Prva osnovna: classrooms, corridors, stairs. Real floors, walls,
// ceilings and furniture, so that a look through a window meets a room and not a dark sheet.
// Nobody filmed the inside: division, colours and furniture are an estimate after the usual
// school of the seventies (half high oil paint, green board, rows of tubes). status: 'estimate'
import {place} from './school-kit.js'
import {addFixture} from './fixture-lights.js'
const {hypot,max,min,round,floor}=Math
export const status='estimate'
// F: a wall of school-kit.js. The rooms lie on its inner side, u along the wall.
// spec: y and Y floor and ceiling, deep, cuts: borders along u, use: one letter for each room,
// c classroom, h corridor, s stairs, o office. Capital letter: the lamps burn at night.
export function rooms(K,city,F,{y,Y,deep=6,skin=.34,cuts,use}){
 const {poly,bar,fine}=K,{W,out,d}=F,back=[-out[0],0,-out[2]],side=[d[0],0,d[1]],anti=[-d[0],0,-d[1]]
 const flat=(key,u,U,h,H,o,n=out)=>poly(key,[W(u,h,o),W(U,h,o),W(U,H,o),W(u,H,o)],n)
 const plate=(key,u,U,h,o,O,n)=>poly(key,[W(u,h,o),W(U,h,o),W(U,h,O),W(u,h,O)],n)
 const cross=(key,u,h,H,o,O,n)=>poly(key,[W(u,h,o),W(u,h,O),W(u,H,O),W(u,H,o)],n)
 const block=(key,u,U,h,H,o,O)=>{flat(key,u,U,h,H,max(o,O));flat(key,u,U,h,H,min(o,O),back);plate(key,u,U,H,o,O,[0,1,0]);plate(key,u,U,h,o,O,[0,-1,0]);cross(key,u,h,H,o,O,anti);cross(key,U,h,H,o,O,side)}
 const f=-skin,b=-deep,lamps=[]
 for(let i=0;i+1<cuts.length;i++){
  const u=cuts[i]+.06,U=cuts[i+1]-.06,kind=(use[i]||'c').toLowerCase(),lit=use[i]!==kind,wide=U-u,dado=y+1.35
  plate(kind==='c'||kind==='o'?'roomFloor':'roomTile',u,U,y,f,b,[0,1,0]);plate('roomCeil',u,U,Y,f,b,[0,-1,0])
  flat('roomLow',u,U,y,dado,b);flat('roomWall',u,U,dado,Y,b)
  for(const [q,n] of [[u,side],[U,anti]]){cross('roomLow',q,y,dado,f,b,n);cross('roomWall',q,dado,Y,f,b,n)}
  // Inner face under and beside the windows closes the room towards the front.
  // A door with a light above it in the back wall, a second one in long corridors.
  for(const q of wide>8&&kind==='h'?[u+1.4,u+wide*.62]:[kind==='s'?u+wide/2-.5:U-1.5]){
   flat('door',q,q+.95,y,y+2.05,b+.02);flat('frame',q-.07,q,y,y+2.12,b+.025);flat('frame',q+.95,q+1.02,y,y+2.12,b+.025);flat('frame',q,q+.95,y+2.05,y+2.12,b+.025)
  }
  if(kind==='c'){
   // Green board on the left wall of the room, sponge rail, teacher's desk, three rows of desks.
   const m=(f+b)/2,q=u+.03
   cross('frame',q,y+.92,y+2.18,m-1.75,m+1.75,side);cross('board',q+.012,y+.98,y+2.12,m-1.68,m+1.68,side)
   block('deskTop',u+.95,u+1.5,y+.7,y+.75,m-.7,m+.7)
   fine(()=>{
    block('pipe',u+1,u+1.04,y,y+.7,m-.66,m+.66)
    for(let a=u+2.5;a<U-.7;a+=1.25)for(const o of [f-1,m,b+1.05]){
     block('deskTop',a,a+.5,y+.7,y+.735,o-.6,o+.6)
     for(const e of [-.52,.52])bar('pipe',W(a+.25,y,o+e),W(a+.25,y+.7,o+e),.035,.035,false)
     for(const e of [-.3,.3]){block('deskTop',a+.62,a+.98,y+.43,y+.46,o+e-.18,o+e+.18);block('deskTop',a+.96,a+.985,y+.62,y+.84,o+e-.18,o+e+.18);bar('pipe',W(a+.8,y,o+e),W(a+.8,y+.43,o+e),.03,.03,false)}
    }
    for(let k=0;k<3;k++)flat(['white','yellow','lineBlue'][k%3],u+1.1+k*.75,u+1.6+k*.75,y+1.55,y+2.2,b+.015)
   })
  }
  if(kind==='h'){
   // Coat hooks, benches and a notice board along the back wall.
   const a=u+wide*.32,z=min(U-1.8,a+3)
   if(z>a+1){flat('cork',a,z,y+1.3,y+2.1,b+.02);fine(()=>{for(let k=0;a+.2+k*.42<z-.3;k++)flat(k%4?'white':'yellow',a+.15+k*.42,a+.42+k*.42,y+1.42+(k%3)*.1,y+1.78+(k%3)*.1,b+.03)
    block('bench',a,z,y+.42,y+.47,b+.05,b+.4);for(const e of [a+.15,z-.2])block('pipe',e,e+.05,y,y+.42,b+.08,b+.36)})}
  }
  if(kind==='s'){
   // The courtyard stairwell is only 2.4 m deep. Fit both flights and the
   // landing behind the reveal, including the rail when details appear.
   const n=9,h=(Y-y)/(2*n),t=min(.3,(wide-1.2)/n),start=u+.16,end=start+n*t
   const near=min(f-.11,b+3.0),far=b+.1,mid=(near+far)*.5
   for(let k=0;k<n;k++){
    block('step',start+k*t,start+(k+1)*t,y+k*h,y+(k+1)*h,far,mid-.045)
    block('step',end-(k+1)*t,end-k*t,y+(n+k)*h,y+(n+k+1)*h,mid+.045,near)
   }
   block('step',end,U-.08,y+n*h-.14,y+n*h,far,near)
   fine(()=>{
    bar('pipe',W(start,y+.95,mid),W(end,y+n*h+.95,mid),.05,.05)
    for(let k=0;k<=n;k+=3)bar('pipe',W(start+k*t,y+k*h,mid),W(start+k*t,y+k*h+.95,mid),.025,.025,false)
   })
  }
  if(kind==='o'){
   for(let k=0;k*1<min(4,floor(wide-.6));k++)block(k%2?'deskTop':'roomLow',u+.3+k,u+1.25+k,y,y+1.9,b+.05,b+.45)
   fine(()=>block('deskTop',u+.8,min(U-.4,u+2.4),y+.71,y+.75,f-1.9,f-1.1))
  }
  // Rows of tubes under the ceiling. Dark rooms have them too, they just do not burn.
  const across=deep>4?[f+(b-f)*.28,f+(b-f)*.72]:[(f+b)/2],along=max(1,round(wide/2.7))
  for(const o of across)for(let k=0;k<along;k++){
   const m=u+wide*(k+.5)/along,L=min(.62,wide/along*.4)
   block('steel',m-L,m+L,Y-.09,Y-.02,o-.13,o+.13)
   plate(lit?'lampIn':'lampOff',m-L+.03,m+L-.03,Y-.095,o-.1,o+.1,[0,-1,0]);flat(lit?'lampIn':'lampOff',m-L+.03,m+L-.03,Y-.095,Y-.05,o+.132)
  }
  if(lit)for(let k=0;k<max(1,round(wide/6));k++)lamps.push(W(u+wide*(k+.5)/max(1,round(wide/6)),Y-.5,(f+b)/2))
 }
 // up: the lift of the building with the raised bank is part of what the kit draws.
 const lift=K.lift?.()||0
 for(const p of lamps){const [x,z]=place(K.f,p[0],p[2]);addFixture(city.scene,{x,y:p[1]+lift,z},0xfff0d2,max(5.5,deep*1.25),2.1)}
 return lamps.length
}
// A lamp outside: the glowing glass is drawn by the caller, here is its light.
export function shine(K,city,s,y,t,{radius=8,power=2.2,hex=0xffe2b4}={}){const [x,z]=place(K.f,s,t);addFixture(city.scene,{x,y:y+(K.lift?.()||0),z},hex,radius,power)}
