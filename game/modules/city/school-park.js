// Small park between the school and I ulica, the car lane beside the chapel plot and the fence
// towards Školska. Traced from the vertical frame of the drone film, in the school's frame.
// The round fountain with jets that stood here never existed: the park has a dry rock pond.
import {kit,finishOf,plan,place,inside,runs} from './school-kit.js'
import {frame} from './school-block.js'
import {fittings,footprint} from './school-fittings.js'
const {PI,cos,sin,hypot,round,max}=Math
const Q=.184
const ringWalk=[[-25.5,20.6],[-27.6,19.9],[-30.2,17.2],[-30.8,14.6],[-30.1,10.8],[-26.7,7.8],[-25.1,3.8],[-24.6,1.45],[-22.6,1.45],[-23.1,3.8],[-22.6,7.7],[-20.5,10.5],[-18.7,15.3],[-18.6,18.4],[-17.5,22.1],[-13.2,29.7],[-10.4,33.6],[-10.6,35.7],[-12.4,35.9],[-12.4,33.8],[-13.8,30.7],[-17.5,25.7],[-20.6,23.1],[-23,22.1]]
const northWest=[[-25.5,20.6],[-28.2,23.7],[-31.9,26.7],[-34.6,29.9],[-35.5,29],[-32.8,25.2],[-29.3,21.8],[-28,19.8]]
const rim=[[-23.4,18.1],[-25.2,18.2],[-27,16.8],[-28.2,14.4],[-28.1,11.9],[-26.5,10.4],[-24.5,10.2],[-22.9,11.5],[-21.9,14.1],[-22.1,16.7]]
const basin=[[-23.8,17.4],[-25.1,17.5],[-26.7,16.2],[-27.6,14.1],[-27.2,12.4],[-25.7,11.4],[-24.3,11.4],[-23.3,12.6],[-22.6,14.6],[-22.8,16.4]]
const slab=[[-21.8,9.5],[-21.8,6.8],[-18,6.8],[-17.9,9.4]]
const lane=[[-45,1.5],[-45,-5.75],[-22.1,-5.6],[-13.2,-5.3],[-11.45,-5.2],[-11.45,1.45],[-21.7,1.45]]
const lamps=[[-33,12],[-24.4,24.4],[-18.3,10.2],[-14.6,33.9],[-21.8,-4.9]]
// Seats that look at the pond. Their number is an estimate, the film shows one.
const seats=[[-31.8,12.6,-PI/2],[-21.6,19.5,2.25],[-19.5,13.2,PI/2],[-28.7,20.9,3.7]]
const fences=[[[-37.6,34.9],[-31.3,37.4],[-25.2,37.1],[-16.5,35.9],[-12.6,35.9]],[[-10.3,35.5],[-3,34.55],[3.8,33.2]]]
// Before December 2026: a round basin with eight jets, radius 1.41.
export const before={fountain:[-483.54,-725.32,1.41]}
export function preparePark(D){
 const add=(p,name)=>D.blocks.push([p,'school-'+name+'-'+D.blocks.length])
 add(rim.map(p=>place(frame,...p)),'pond')
 for(const line of fences)for(const q of runs(frame,line))add(q,'fence')
 for(const [s,t] of lamps)D.circles.push([...place(frame,s,t),.12])
 for(const [s,t,a] of seats)add(footprint(frame,s,t,a,1.8,.5),'bench')
}
export function parkPaved(x,z){
 const [s,t]=plan(frame,x,z)
 if(s<-46||s>-9||t<-7||t>37)return false
 return !inside(rim,s,t)&&[ringWalk,northWest,slab,lane].some(p=>inside(p,s,t))
}
// Mature trees seen from above. [s, t, height, species]
export const trees=[[-27,2.6,12.5],[-17.3,-7.6,8.8],[-34.2,32.6,7.6,'maple'],[-39.8,20.4,14,'birch'],[-39,8.4,8.6],[-41.2,3.1,5.6],[-22.5,29.4,11,'birch'],[-28.2,28.6,10],
 [-19.6,33.4,8.5],[-33.8,20.5,7.4],[-7.5,32.6,6.4,'spruce'],[-1.6,32.6,6.8,'spruce'],[6,31.8,7.6,'pine'],[11.8,31.6,6.6,'spruce'],[-15.2,33.6,6.5]]
// Trees of the yard and the lawn, same source.
export const yardTrees=[[36.4,6.8,9.8,'pine'],[42.8,6.4,8.6,'pine'],[46.4,7.2,9.6,'pine'],[51.4,6.6,10.2,'pine'],[55.6,6.6,9,'pine'],[60.2,6.8,9.4,'maple'],[32.6,31.2,8.6,'maple'],[27.4,30.6,5,'thuja'],
 [31.8,35.4,6.4,'spruce'],[59.4,33.4,5,'thuja'],[61.3,34.6,5,'thuja'],[55.2,37.2,5,'thuja'],[57,43.6,5,'thuja'],[53.2,45.4,4.6,'thuja'],[56.4,46.8,4.4,'thuja'],[46.5,39.8,3.6,'thuja'],
 [36,-40.2,8.6],[24.6,-43.2,7.2]]
export function schoolPark(city,body,detail){
 const {D}=city,K=kit(city,frame),{g,fine,poly,box,bar,tube,ball,pave,kerb,edge}=K
 let seed=19
 const rnd=()=>(seed=(seed*48271)%2147483647)/2147483647
 pave('asphalt',lane,Q,{skirt:'slabOld'})
 // Broken paving around the pond, its joints follow the pond.
 pave('slabOld',ringWalk,Q-.02,{skirt:'kerb',step:3});pave('slabOld',northWest,Q-.025,{skirt:'kerb',step:3})
 // Pond: gravel bed at ground level, a ring of rough boulders, a few stones and two pipe ends.
 pave('stones',rim,Q+.012,{step:3})
 const rock=(s,y,t,a,b,c,key='rock')=>{
  // A squashed ball with a few fixed dents, never the same twice.
  const n=7,m=5,k=Array.from({length:12},()=>.78+.4*rnd()),turn=rnd()*PI
  const p=(i,j)=>{i%=n;const w=2*PI*i/n+turn,v=PI*j/m,q=j===0||j===m?1:k[(i*3+j*5)%12];return [s+a*q*sin(v)*cos(w),y+b*q*cos(v),t+c*q*sin(v)*sin(w)]}
  for(let i=0;i<n;i++)for(let j=0;j<m-1;j++){
   const o=2*PI*(i+.5)/n+turn,v=PI*(j+.5)/m,out=[sin(v)*cos(o),cos(v),sin(v)*sin(o)]
   if(j===0)poly(key,[p(i,0),p(i,1),p(i+1,1)],out)
   else{poly(key,[p(i,j),p(i,j+1),p(i+1,j+1)],out);poly(key,[p(i,j),p(i+1,j+1),p(i+1,j)],out)}
  }
 }
 const walk=(line,step,job)=>{let left=0;for(let i=0;i<line.length;i++){const [a,b]=line[i],[c,d]=line[(i+1)%line.length],l=hypot(c-a,d-b);for(let u=left;u<l;u+=step)job(a+(c-a)*u/l,b+(d-b)*u/l,i);left=max(0,step-l%step)*.5}}
 const mid=rim.map(([a,b],i)=>[(a+basin[i][0])/2,(b+basin[i][1])/2])
 walk(mid,.52,(s,t)=>{const h=.2+.17*rnd();rock(s+.12*(rnd()-.5),g(s,t)+Q+h*.45,t+.12*(rnd()-.5),.3+.12*rnd(),h,.27+.12*rnd())})
 // The bank is wider on the school side.
 for(let i=0;i<16;i++){const u=i/15,s=-22.7+.55*sin(u*PI)+.3*rnd()-.9*(1-u),t=11+5.6*u;rock(s,g(s,t)+Q+.12,t,.26+.12*rnd(),.2+.1*rnd(),.24+.12*rnd())}
 for(const [s,t,r] of [[-25.6,14.8,.34],[-24.6,13.2,.26],[-25.1,16.2,.22],[-26.3,13.6,.2]])rock(s,g(s,t)+Q+r*.4,t,r*1.2,r*.8,r)
 for(const [s,t] of [[-24.9,14.6],[-25.9,15.2]]){const y=g(s,t)+Q;tube('steel',[[s,y,t],[s,y+.34,t]],.035,8);tube('room',[[s,y+.335,t],[s,y+.342,t]],.027,8)}
 // Concrete table slab with worn blue paint, one bench by the path.
 pave('slab',slab,Q+.03,{skirt:'kerb',step:3});pave('lineBlue',[[-20.9,8.9],[-20.7,7.5],[-19.2,7.6],[-19,8.8]],Q+.036)
 for(const [s,t,a] of [[-34.7,28.1,.93],[-29.6,8.6,2.5],[-19.4,20.4,-1.2]]){
  const y=g(s,t)+(a>.9&&a<1?.1:.02),d=[cos(a),sin(a)],o=[-d[1],d[0]]
  for(const k of [-.68,.68])bar('slabOld',[s+d[0]*k-o[0]*.18,y+.2,t+d[1]*k-o[1]*.18],[s+d[0]*k+o[0]*.18,y+.2,t+d[1]*k+o[1]*.18],.11,.46)
  for(const k of [-.14,0,.14])bar('bench',[s-d[0]+o[0]*k,y+.46,t-d[1]+o[1]*k],[s+d[0]+o[0]*k,y+.46,t+d[1]+o[1]*k],.12,.045)
 }
 // White globe lamps on slim posts, lit at night, and seats round the pond with two bins.
 const fit=fittings(K,city,Q-.02)
 for(const [s,t] of lamps)fit.globe(s,t,3.2)
 for(const [s,t,a] of seats)fit.bench(s,t,a)
 for(const [s,t] of [[-30.6,17.3],[-19.6,17.2]])fit.bin(s,t)
 // Reeds and low irises between the stones make a pond of the ring.
 D.campusBeds??=[]
 for(let i=0;i<26;i++){const a=i*2.4,r=.45+.5*((i*7)%10)/10,s=-25.2+2.1*r*cos(a),t=14.4+2.7*r*sin(a);if(inside(basin,s,t)){const [x,z]=place(frame,s,t);D.campusBeds.push([i%3?2:0,x,g(s,t)+Q,z,.34+.16*rnd(),i])}}
 // Dark iron fence towards Školska, with an open gap where the walk leaves the park.
 for(const line of fences)for(let i=0;i<line.length-1;i++){
  const [a,b]=line[i],[c,d]=line[i+1],l=hypot(c-a,d-b),n=max(1,round(l/2.2)),at=(k,h)=>{const s=a+(c-a)*k/n,t=b+(d-b)*k/n;return [s,g(s,t)+h,t]}
  for(let k=0;k<n;k++){
   bar('slabOld',at(k,.02),at(k+1,.02),.18,.34)
   for(const h of [.36,1.18])bar('brown',at(k,h),at(k+1,h),.035,.035)
   for(const e of k===n-1?[k,k+1]:[k])bar('brown',at(e,0),at(e,1.32),.06)
   fine(()=>{const m=round(l/n/.15);for(let j=1;j<m;j++)bar('brown',at(k+j/m,.2),at(k+j/m,1.28),.016,.016,false)})
  }
 }
 // Thin grass where the crowns shade the lawn.
 D.parkGrasses=[]
 for(const [s,t] of trees)for(let j=0;j<8;j++){
  const r=.5+.9*rnd(),a=j*2.4,p=[s+r*cos(a),t+r*sin(a)],[x,z]=place(frame,...p)
  if(!parkPaved(x,z)&&t>1.6)D.parkGrasses.push([2,x,g(...p)+.024,z,.34+.2*rnd(),a])
 }
 return K.finish(body,detail,finishOf(city),'Prva park')
}
