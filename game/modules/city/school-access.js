// Survey frame in school-block.js. Order of portals follows the local owner's
// correction. Dimensions of the rear vestibule and fittings are estimates.
import {kit,finishOf,inside,place,plan,runs} from './school-kit.js'
import {frame,size} from './school-block.js'
import {schoolFence} from './school-yard.js'
import {shine} from './school-rooms.js'

const rails=[[[75.9,8.64],[76.8,10.15]],[[79.2,13.75],[81.5,16.3],[87,19.3]]]
// Back edge of the actual Skolska footway in the school's frame (sidewalks.json).
// Tuck the apron 24 cm beneath the outer pavers so tile rounding cannot open a crack.
const walkEdge=[[-10.3,36.61],[-6.015,35.793],[-6.105,35.252],[-6.06,35.08],[-5.91,35],
 [-2.92,34.609],[3.67,33.29],[3.88,33.385],[4.01,33.89],[6.79,33.37],[9.86,33.02],[11.02,32.99],[12.18,32.95],
 [15.32,33.12],[17.39,33.325],[19.47,33.52],[21.54,33.73],[24.28,34.18],
 [27.71,34.99],[27.92,34.8],[33,36.34],[40,38.98],[47.93,43.3],[55.34,47.35],
 [55.45,47.58],[55.24,47.94],[59.1,50.91],[61.88,53.24],[62.22,52.87],[62.5,52.95]]
const {west,east,south}=size.wing
const threshold=[[west,south-.04],[east-.04,south-.04],[east-.04,29.04],[23.9,29.04],
 ...schoolFence,...walkEdge.slice().reverse().map(([s,t])=>[s,t+.24])]
// From the old asphalt (184 mm), pass under the sliding gate rail,
// then climb to just below the 280 mm pavers. Collision uses this same grade.
const apron=t=>.193+.076*Math.max(0,Math.min(1,(t-29.42)/3.44))
const connector=[[73.6,9.05],[79.9,9.05],[81.95,10.45],[86.55,10.45],[84.2,13.03],[79.15,13.5],[76.2,12.8],[73.6,12.8]]
const sidePath=[[-24.86,-5.3],[-22.28,-5.3],[-22.28,-13.62],[-15.25,-13.62],[-15.25,-16.75],[-24.86,-16.75]]
const forecourt=[[20.31,-16.72],[28.28,-16.72],[28.28,-22.1],[20.31,-22.1]]
const boundary=[[-24.85,-17],[-15,-17],[-15,-20.9]]
const outside=[connector,sidePath,forecourt]
const hall=[[4.87,.04],[4.87,-1.34],[3.48,-1.34],[3.48,-4.78],[8.51,-4.78],[8.51,-1.34],[7.09,-1.34],[7.09,.04]]
export function prepareAccess(D){
 for(const line of [...rails,boundary])for(const poly of runs(frame,line,.16))D.blocks.push([poly,'school-access-'+D.blocks.length])
 D.blocks.push([[[21.57,-16.7],[21.57,-17.61],[27.02,-17.61],[27.02,-16.7]].map(p=>place(frame,...p)),'school-staff-porch'])
 for(const [s,t,r] of [[17.35,29.38,.22],[21.6,29.38,.22],[76.8,10.15,.115],[79.2,13.75,.115]])D.circles.push([...place(frame,s,t),r])
}
export function schoolAccess(city){
 const {scene,T,ground}=city,body=new T.Group(),detail=new T.Group()
 body.name='Prva · prilazi i predvorje'
 detail.name='Prva · okovi i oprema'
 scene.add(body,detail)
 const K=kit(city,frame),{g,box,bar,poly,pave,tube,fine,kerb}=K
 // The park wing's fitted camera datum is lifted with the Oskova bank.
 // Use that datum for the heads and the paving height for each sill.
 const riseAtWing=kit(city,frame).seat(10,0)
 const west=size.annex.s[0]
 for(const [a,b] of [[-10.35,-7.45],[-5,-1.8],[-.1,2.3]]){
  const h=g(west,(a+b)/2)+.18
  const opening={u:a,U:b,Y:8+riseAtWing,rise:1.15}
  const band=K.archLine(opening),rim=K.archLine(opening,-.155)
  const at=([t,y],s)=>[west+s,y,t]
  for(let i=1;i<band.length;i++){
   const A=band[i-1],B=band[i],C=rim[i],E=rim[i-1]
   poly('soffit',[A,B,C,E].map(v=>at(v,-.089)),[-1,0,0])
   poly('spandrel',[at(A,-.089),at(B,-.089),at(B,.033),at(A,.033)],[0,-1,0])
   poly('strip',[at(E,-.089),at(C,-.089),at(C,.011),at(E,.011)],[0,1,0])
  }
  const y=opening.Y-opening.rise
  for(const t of [a-.079,b+.079]){
   box('soffit',west-.088,h,t-.077,west+.023,y,t+.077)
   box('strip',west-.138,y-.125,t-.129,west+.034,y,t+.129)
   box('slabOld',west-.123,h-.168,t-.119,west+.047,h+.417,t+.119)
  }
  box('step',west-.408,h-.115,a,west+.056,h+.028,b)
  box('iron',west-.39,h+.029,a+.041,west-.365,h+.039,b-.041)
  const c=(a+b)*.5
  box('iron',west-.13,y+1.374,c-.418,west+.01,y+1.529,c+.418)
  box('lamp',west-.139,y+1.392,c-.361,west-.13,y+1.487,c+.361)
 }
 // Ribbon windows on the second floor of the long west wing. Add thin
 // returns and exposed sill flashing to the measured spans.
 for(const [a,b] of [[3.6,5.3],[7.9,9.4],[11.7,13.5],[16,17.9],[20.6,22.6],[25.3,27.2]]){
  const s=size.wing.west
  for(const [h,H] of [[5.9,7.5],[9.45,10.85]]){
   const y=h+riseAtWing,Y=H+riseAtWing
   for(const t of [a-.054,b+.054])box('infill',s-.077,y-.06,t-.05,s+.01,Y+.074,t+.05)
   box('infill',s-.074,Y+.001,a-.103,s+.01,Y+.097,b+.103)
   box('sillDark',s-.173,y-.096,a-.126,s+.01,y-.058,b+.126)
  }
 }
 // Two recessed glazed door sets under the western arches facing the chapel.
 // Set behind the 380 mm reveal. Keep the third porch as the existing entry.
 for(const t of [-3.4,1.1]){
  const h=g(-11.3,t)+.18
  box('slabOld',-11.48,h-.126,t-1.01,-10.35,h+.01,t+1.01)
  box('room',-10.46,h,t-.92,-10.38,h+2.31,t+.92)
  for(const k of [-1,1]){
   const m=t+k*.439
   box('glass',-10.486,h+.39,m-.42,-10.46,h+2.14,m+.42)
   box('sillDark',-10.505,h,m-.42,-10.465,h+.39,m+.42)
   box('steel',-10.59,h+.83,t+k*.1-.018,-10.49,h+1.21,t+k*.1+.018)
  }
  for(const j of [-.89,0,.89])box('frame',-10.53,h,t+j-.04,-10.45,h+2.3,t+j+.04)
  for(const j of [.36,2.14,2.28])box('frame',-10.53,h+j-.046,t-.92,-10.45,h+j+.046,t+.92)
  box('pipe',-11.01,7.82+riseAtWing,t-.38,-10.83,7.89+riseAtWing,t+.38)
  box('lamp',-10.99,7.78+riseAtWing,t-.36,-10.85,7.82+riseAtWing,t+.36)
 }
 const level=.224
 // Extend the entrance apron to the pavement of Školska. The sides splay
 // as the sidewalk curves. No strip of lawn between gate and pavement.
 const grade=(s,t)=>g(s,t)+apron(t)
 pave('slab',threshold,grade,{step:1.35,skirt:'kerb'})
 for(const p of outside)pave('slab',p,level,{step:1.15,skirt:'kerb'})
 for(const [s,t,w] of [[17.6,30,3.8],[21,-21.85,6.8],[79.3,11.14,2.4]]){
  const grate=(a,b)=>g(a,b)+(t===30?apron(b):level)+.006
  pave('iron',[[s,t],[s+w,t],[s+w,t+.136],[s,t+.136]],grate,{step:.8})
  fine(()=>{for(let u=s+.043;u<s+w;u+=.064)bar('steel',[u,grate(u,t)+.005,t],[u,grate(u,t+.13)+.005,t+.13],.018,.01)})
 }
 // Narrow expansion joints. They sit flush with the slabs.
 const joint=(s,t)=>grade(s,t)+.004
 for(const [t,end] of [[30.75,24.49],[32.35,25.38]])
  pave('strip',[[west,t],[end,t],[end,t+.018],[west,t+.018]],joint,{step:.94})
 for(let i=1;i<=9;i++){
  const s=west+(east-west)*i/9
  const k=walkEdge.findIndex(q=>q[0]>s),[a,b]=walkEdge[k-1],[c,d]=walkEdge[k]
  const t=b+(s-a)*(d-b)/(c-a)
  for(const [u,v] of [[south,30.75],[30.768,32.35],[32.368,t]])
   pave('strip',[[s,u],[s+.014,u],[s+.014,v],[s,v]],joint,{step:.94})
 }
 // A flush course of kerbstones closes the concrete against the pavers of Školska.
 for(let i=1;i<walkEdge.length;i++){
  const [a,b]=walkEdge[i-1],[c,d]=walkEdge[i],l=Math.hypot(c-a,d-b);if(l<.05||a>24.3)continue
  const x=(d-b)/l*.13,z=-(c-a)/l*.13;pave('kerb',[[a,b-.02],[c,d-.02],[c+x,d-.02+z],[a+x,b-.02+z]],(s,t)=>grade(s,t)+.005,{step:1.2})
 }
 // The lane between the chapel and old house ends in an apron with a
 // planting edge. Keep the mature tree on the right and the lane open.
 kerb('kerb',[[-22.23,-5.62],[-22.23,-13.57],[-15.2,-13.57]],.11,.29)
 kerb('kerb',[[-24.91,-5.78],[-24.91,-8.67]],.11,.28)
 const up=([s,t],h)=>[s,g(s,t)+h,t]
 for(const chain of [...rails,boundary]){
  const yard=chain===boundary
  for(let i=1;i<chain.length;i++){
   const [a,b]=chain[i-1],[c,d]=chain[i],n=Math.ceil(Math.hypot(c-a,d-b)/1.85)
   const p=j=>[a+(c-a)*j/n,b+(d-b)*j/n]
   for(let j=0;j<n;j++){
    const A=p(j),B=p(j+1)
    for(const h of [.48,1.11])tube('steel',[up(A,h),up(B,h)],.029,8)
    for(const r of j+1===n?[A,B]:[A])tube('iron',[up(r,-.08),up(r,1.19)],.043,8)
    if(yard)fine(()=>{for(let k=1;k<12;k++)bar('picket',up(p(j+k/12),.27),up(p(j+k/12),1.18),.026)})
   }
  }
 }
 // A sliding gate parked parallel to the fence beyond the east opening.
 for(const p of [rails[0][1],rails[1][0]]){
  bar('yellow',up(p,.08),up(p,1.73),.122)
  bar('steel',up(p,1.73),up(p,1.78),.154)
 }
 const gate=u=>[79.36+u*2.13,13.69+u*2.36]
 for(const h of [.36,1.55])bar('yellow',up(gate(0),h),up(gate(1),h),.051)
 for(let j=0;j<=22;j++)bar('yellow',up(gate(j/22),.34),up(gate(j/22),1.58),.027)
 // Teachers' entrance. The second recess was a blind wall. Build a
 // projecting glazed vestibule against it with a sidelight and transom.
 const fy=g(24,-17)+.244
 box('slab',21.18,fy-.34,-18.1,27.3,fy,-16.7)
 box('iron',21.48,fy+2.53,-18.36,27.12,fy+2.65,-16.68)
 box('soffit',21.53,fy+2.5,-18.32,27.05,fy+2.53,-16.73)
 for(const s of [21.68,26.92])box('spandrel',s-.1,fy,-17.62,s+.1,fy+2.5,-16.7)
 const W=K.wall('frame',[26.86,-17.62],[21.74,-17.62],fy,fy+2.5,[
  {u:.08,U:2.56,y:fy+.64,Y:fy+2.41},{u:2.68,U:5.05,y:fy,Y:fy+2.41}])
 K.window(W,{u:.08,U:2.56,y:fy+.64,Y:fy+2.41},{pattern:2,cross:.77,room:.62,curtain:['curtain',.07,.35]})
 K.window(W,{u:2.68,U:5.05,y:fy,Y:fy+2.41},{pattern:1,cross:.86,sill:'',room:.62})
 for(const s of [22.86,23.12])tube('steel',[[s,fy+.85,-17.5],[s,fy+.85,-17.7],[s,fy+1.37,-17.7],[s,fy+1.37,-17.5]],.019)
 box('lamp',22.25,fy+2.44,-18.17,23.74,fy+2.5,-17.95);shine(K,city,23,fy+2.3,-18.3,{radius:9,power:2.6})
 // Keep the original canopy datum, including the terrain lift at the river.
 const lift=K.seat(10,0),floor=5.2,rise=(floor-g(8,7)-.18)/3
 box('slab',2.58,4.24,-5.02,9.38,floor,.009)
 box('soffit',2.58,7.82,-5.02,9.38,7.96,-.03)
 for(const s of [2.58,9.2])box('spandrel',s,4.24,-5.02,s+.18,7.83,.01)
 box('spandrel',2.72,4.24,-5.02,9.23,7.83,-4.91)
 box('frame',2.58,7.22,-.31,9.38,7.32,0)
 for(const x of [2.61,3.72,4.79,7.17,8.24,9.34])box('frame',x-.044,floor,-.31,x+.044,7.25,-.19)
 for(const [a,b] of [[2.63,4.8],[7.16,9.32]]){
  box('frame',a,4.24,-.28,b,5.53,-.21)
  box('glass',a,5.53,-.265,b,7.235,-.249)
 }
 // Two central leaves folded inwards, including the inside pull rails.
 for(const s of [4.79,7.17]){
  for(const y of [5.22,7.12])box('frame',s-.04,y,-1.32,s+.04,y+.09,-.29)
  box('frame',s-.04,5.31,-1.32,s+.04,7.12,-1.24)
  box('glass',s-.011,5.31,-1.24,s+.011,7.12,-.31)
  const u=s+(s<6?.11:-.11)
  tube('steel',[[s,6,-1.12],[u,6,-1.12],[u,6.65,-1.12],[s,6.65,-1.12]],.018)
 }
 // Two inner doors, a glazed notice case and a bench against each wall.
 for(const s of [4.98,5.99]){
  box('frame',s,floor,-4.9,s+.99,7.43,-4.83)
  box('glass',s+.07,5.64,-4.82,s+.92,7.34,-4.8)
  const u=s<5?s+.84:s+.15
  tube('steel',[[u,6.1,-4.81],[u,6.1,-4.71],[u,6.43,-4.71],[u,6.43,-4.81]],.017)
 }
 box('iron',3.01,6.25,-4.9,4.69,7.29,-4.8)
 box('bench',3.06,6.3,-4.8,4.64,7.24,-4.78)
 fine(()=>{for(let i=0;i<10;i++){
  const s=3.13+i%5*.295,y=6.36+Math.floor(i/5)*.42
  box(i===3?'yellow':'white',s,y,-4.778,s+.23,y+.33,-4.77)
  for(let j=1;j<=5;j++)box('strip',s+.025,y+.3-j*.035,-4.769,s+.201,y+.308-j*.035,-4.767)
 }})
 for(const s of [2.91,8.63]){
  for(const t of [-4,-1.66])box('iron',s,5.2,t,s+.39,5.62,t+.053)
  for(let i=0;i<4;i++)box('bench',s+.104*i,5.62,-4.14,s+.104*i+.09,5.67,-1.42)
 }
 for(const t of [-3.55,-1.66,1.12,4.68]){
  const y=t<0?7.82:7.52
  box('steel',5.07,y-.07,t-.17,6.9,y,t+.17)
  box('lamp',5.12,y-.09,t-.14,6.85,y-.07,t+.14);shine(K,city,6,y-.35,t,{radius:9,power:2.6})
 }
 K.finish(body,detail,finishOf(city),'Prva ulazi')
 function height(x,z){
  if(x< -495||x> -367||z< -771||z> -693)return 0
  const [s,t]=plan(frame,x,z)
  if(t<0&&inside(hall,s,t))return floor+lift-ground(x,z)
  if(s>0&&s<12.86&&t>=0&&t<=7.61){
   const i=Math.ceil(Math.max(0,s-12.2,t-6.95)/.33)
   return floor+lift-i*rise-ground(x,z)
  }
  if(s>21.18&&s<27.3&&t>=-18.1&&t<=-16.7)return fy-ground(x,z)
  if(t>29&&inside(threshold,s,t))return apron(t)
  return outside.some(p=>inside(p,s,t))?level:0
 }
 function tick(x,z,alt){
  const d=Math.hypot(x+437,z+745)
  body.visible=d<350+alt
  detail.visible=d<120&&alt<85
 }
 return {tick,height}
}
