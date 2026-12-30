// Fittings of the school grounds: benches, bins, lamps that burn, racks, tree pits, gates.
// Every one stands on the ground at its place. K is a kit of school-kit.js, s and t its plan.
import {place} from './school-kit.js'
import {addFixture,addPost} from './fixture-lights.js'
const {cos,sin,PI,hypot,max,round,atan2}=Math
export function fittings(K,city,floor=.184){
 const {g,box,bar,tube,ball,poly,pave,kerb,fine,ring}=K,D=city.D
 const F=(s,t,a)=>{const c=cos(a),e=sin(a);return (u,v)=>[s+u*c-v*e,t+u*e+v*c]}
 const up=(p,y)=>[p[0],y,p[1]]
 // Timber bench with a back, cast legs. It faces the direction a+90 degrees (v positive).
 function bench(s,t,a=0,{back=true,long=1.8,h=floor}={}){
  const P=F(s,t,a),y=g(s,t)+h,L=long/2
  for(const u of [-L+.22,L-.22]){
   bar('iron',up(P(u,.2),y),up(P(u,.17),y+.43),.05,.06);bar('iron',up(P(u,-.2),y),up(P(u,-.17),y+.43),.05,.06);bar('iron',up(P(u,-.22),y+.42),up(P(u,.22),y+.42),.05,.05)
   if(back)bar('iron',up(P(u,-.2),y+.42),up(P(u,-.33),y+.92),.05,.045)
  }
  for(const v of [-.17,-.055,.06,.175])bar('bench',up(P(-L,v),y+.465),up(P(L,v),y+.465),.095,.038)
  if(back)for(const [v,q] of [[-.255,.6],[-.285,.73],[-.31,.86]])bar('bench',up(P(-L,v),y+q),up(P(L,v),y+q),.032,.1)
 }
 function bin(s,t,h=floor,key='greenDark'){
  const y=g(s,t)+h
  tube('iron',[[s,y,t],[s,y+.1,t]],.12,10);tube(key,[[s,y+.1,t],[s,y+.78,t]],.21,14);tube('iron',[[s,y+.78,t],[s,y+.83,t]],.225,14)
  fine(()=>tube('room',[[s,y+.831,t],[s,y+.834,t]],.15,14))
 }
 // Opal globe on a slim post, as the school has them in its beds.
 function globe(s,t,high=3.3,h=floor,power=1){
  const y=g(s,t)+h
  tube('slabOld',[[s,y-.25,t],[s,y+.05,t]],.17,12);tube('iron',[[s,y,t],[s,y+.4,t]],.078,8);tube('iron',[[s,y+.4,t],[s,y+high,t]],.045,8);tube('iron',[[s,y+high-.02,t],[s,y+high+.05,t]],.1,10);ball('lamp',s,y+high+.24,t,.22)
  glow(s,t,y+high+.24,7.5,2.1*power,high)
 }
 // Street lamp of the car parks: post, arm, flat head. a: direction of the arm.
 function mast(s,t,a,high=6.2,arms=1,h=floor){
  const y=g(s,t)+h
  tube('slabOld',[[s,y-.25,t],[s,y+.12,t]],.2,12);tube('steel',[[s,y,t],[s,y+.8,t]],.085,10);tube('steel',[[s,y+.8,t],[s,y+high,t]],.055,10)
  for(let i=0;i<arms;i++){
   const w=a+i*PI,x=cos(w),z=sin(w),q=(d,k)=>[s+x*d,y+high+k,t+z*d]
   tube('steel',[q(0,-.05),q(.35,.18),q(1.05,.24)],.035,7);bar('machine',q(.95,.245),q(1.62,.27),.25,.08);bar('lamp',q(1.02,.2),q(1.56,.222),.19,.02)
   glow(s+x*1.3,t+z*1.3,y+high+.15,11,3.4,high)
  }
 }
 function glow(s,t,y,radius,power,post=0,hex=0xffe3bd){
  const [x,z]=place(K.f,s,t),p={x,y:y+(K.lift?.()||0),z}
  addFixture(city.scene,p,hex,radius,power);if(post)addPost(city.scene,p,post,power)
 }
 // Row of bent pipes for bicycles.
 function rack(s,t,a,n=6,h=floor){
  const P=F(s,t,a),y=g(s,t)+h
  for(let i=0;i<n;i++){const u=i*.7;tube('steel',[up(P(u,-.4),y),up(P(u,-.4),y+.7),up(P(u,-.28),y+.82),up(P(u,.28),y+.82),up(P(u,.4),y+.7),up(P(u,.4),y)],.024,7)}
  for(const v of [-.4,.4])bar('steel',up(P(-.15,v),y+.02),up(P(n*.7-.55,v),y+.02),.05,.03)
 }
 // Square opening in the paving with a stone rim. Trees never come straight out of concrete.
 function pit(s,t,r=.72,h=floor){
  const q=[[s-r,t-r],[s+r,t-r],[s+r,t+r],[s-r,t+r]]
  pave('earth',q,h+.02,{step:1});kerb('kerb',[...q,q[0]],.12,h+.07,-.06)
  if(D.campusBeds)for(const [a,b] of [[-.4,-.35],[.38,-.3],[.05,.42]]){const [x,z]=place(K.f,s+a*r/.72,t+b*r/.72);D.campusBeds.push([2,x,g(s+a,t+b)+h,z,.32,s+a])}
 }
 // Long planter of concrete with shrubs.
 function trough(s,t,a,long=2.4,h=floor){
  const P=F(s,t,a),y=g(s,t)+h,L=long/2
  for(const [u,v,U,V] of [[-L,-.36,L,-.28],[-L,.28,L,.36],[-L,-.28,-L+.08,.28],[L-.08,-.28,L,.28]]){
   const c=[P(u,v),P(U,v),P(U,V),P(u,V)];K.prism('slabOld',c,y,y+.52)
  }
  poly('earth',[P(-L+.08,-.28),P(L-.08,-.28),P(L-.08,.28),P(-L+.08,.28)].map(p=>up(p,y+.44)),[0,1,0])
  if(D.campusBeds)for(let i=0;i<round(long/.55);i++){const p=P(-L+.35+i*.55,0),[x,z]=place(K.f,...p);D.campusBeds.push([i%3===1?2:0,x,g(...p)+h+.42,z,.5+.12*sin(i*3+s),i+s])}
 }
 // Two glazed notice boards on posts.
 function board(s,t,a,h=floor){
  const P=F(s,t,a),y=g(s,t)+h
  for(const u of [-.75,.75])bar('iron',up(P(u,0),y-.1),up(P(u,0),y+2.05),.06)
  const w=(key,u,U,k,H,v,V)=>K.prism(key,[P(u,v),P(U,v),P(U,V),P(u,V)],y+k,y+H,{bottom:true})
  w('iron',-.8,.8,.85,1.95,-.05,.05);w('cork',-.74,.74,.91,1.89,.05,.058);w('redCap',-.9,.9,2.05,2.1,-.18,.22)
  fine(()=>{for(let i=0;i<8;i++){const u=-.66+(i%4)*.35,k=.97+(i>>2)*.46;w(i%3?'white':'yellow',u,u+.26,k,k+.38,.058,.064)}})
 }
 // Leaf of a gate between two points, frame of square pipe with upright bars.
 function leaf(key,a,b,{low=.12,high=1.6,gap=.12,h=floor}={}){
  const y0=g(...a)+h,y1=g(...b)+h,l=hypot(b[0]-a[0],b[1]-a[1]),n=max(2,round(l/gap)),q=(k,y)=>[a[0]+(b[0]-a[0])*k,y0+(y1-y0)*k+y,a[1]+(b[1]-a[1])*k]
  for(const y of [low,(low+high)*.5,high])bar(key,q(0,y),q(1,y),.045,.05)
  for(const k of [0,1])bar(key,q(k,low-.03),q(k,high+.03),.055)
  fine(()=>{for(let i=1;i<n;i++)bar(key,q(i/n,low),q(i/n,high),.022,.022,false)})
 }
 const turnTo=(s,t,S,Tt)=>atan2(Tt-t,S-s)-PI/2
 return {bench,bin,globe,mast,glow,rack,pit,trough,board,leaf,turnTo}
}
// Footprint of a bench or a trough for collision, in world metres.
export const footprint=(f,s,t,a,w,d)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>{const u=i*w/2,v=j*d/2;return place(f,s+u*cos(a)-v*sin(a),t+u*sin(a)+v*cos(a))})
