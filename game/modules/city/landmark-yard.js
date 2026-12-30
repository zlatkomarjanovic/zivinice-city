// Ground around Dom zdravlja and the two secondary schools: what lay empty between the buildings and
// the streets. Plan from three sources (see schools.md): the drone photograph of the campus of March
// 2024 (AER), the press photographs of the lanes at Dom zdravlja (DZ, 2018 and 2019) and the notes of
// the street survey of September 2025 (SV: "public building set back about 30 m behind a car park",
// entrance between 456 and 480 m). Everything marked (est.) is a plausible fill, not a record.
import {kit,finishOf,turned,place,plan,inside,runs} from './school-kit.js'
import {westWing,streetWing,north,west,front,healthPaved} from './health-centre.js'
import {hallPaved} from './school-hall.js'
import {hedgeLine} from './nature-hedge.js'
import {addPost} from './fixture-lights.js'
const {hypot,atan2,PI,sin,cos,round,min,max}=Math
const flat={x:0,z:0,c:1,s:0},Q=.17,OVER=.324
const quad=(f,s,S,t,T)=>[[s,t],[S,t],[S,T],[s,T]].map(p=>place(f,...p))
const many=(f,pts)=>pts.map(p=>place(f,...p))
// Car park between the street wing and the block to the south. s runs along the wall, t away from it.
export const lotFrame=turned(28,-54.1,atan2(14.4,38.4))
const L=lotFrame
export const lot=many(L,[[2,4.6],[44,4.6],[45.45,31.4],[45.6,36.4],[36.4,36.4],[36,35.3],[2,35.3]])
// The drive climbs onto the raised pavement of the street and crosses it, 453 to 459 m, clear of the
// street lamp at (92.7,-38.5) and of the pavilion south of it.
const drive=many(L,[[45.45,31.4],[57,31.4],[57,36.4],[45.6,36.4]])
const islands=[many(L,[[7.4,14.9],[9,14.9],[9,25.1],[7.4,25.1]]),many(L,[[36.5,14.9],[38.1,14.9],[38.1,25.1],[36.5,25.1]])]
const lotWalk=quad(L,.2,45,.05,2.2),link=[many(L,[[2,29],[2,30.3],[-7.4,29.8],[-7.6,28.5]]),many(L,[[-7.6,28.5],[-7.4,29.8],[-10.6,28],[-10.6,26.8]]),many(L,[[-10.6,26.8],[-10.6,28],[-16,28],[-16,26.8]])]
const forecourt=quad(front,-.5,41,.05,6.1)
// Parking along the lane north of the building (DZ: a long row of cars on that side).
const upper=quad(north,-13.4,4.4,13,18.3)
// Mese Selimovica, north side: cars nose to the houses (AER). S runs with the street.
const S=turned(140,-113,.367),kerbside=[quad(S,4,17.2,-9.3,-3.9),quad(S,20.4,33,-9.3,-3.9)]
const garageYard=[[216,-24.6],[243.5,-31.2],[245.5,-26.5],[234.5,-21],[231.6,-21.2],[216.6,-17.4]]
const trail=[[[250.6,-61],[251.4,-62],[262.6,-74.5],[261.6,-75.2]],[[261.6,-75.2],[262.6,-74.5],[266.4,-87.6],[265,-87.6]]]
const kiosk=turned(251.9,-46.6,.32),shed=turned(190.6,-92.6,.308)
const paving=[lotWalk,...link,forecourt,upper,...kerbside,garageYard,...trail]
const near=(x,z)=>x>-25&&x<275&&z>-150&&z<0
export const yardPaved=(x,z)=>{
 if(!near(x,z)||inside(westWing,x,z)||inside(streetWing,x,z))return false
 if(inside(lot,x,z))return !islands.some(p=>inside(p,x,z))
 return inside(drive,x,z)||paving.some(p=>inside(p,x,z))
}
// No generated house yard may use this ground (yard-plan.js asks).
const whole=[many(L,[[-4,0],[58,0],[58,38.4],[36,38.4],[36,36.4],[-4,36.4]]),forecourt,upper,...kerbside,garageYard,
 [[104,-86],[117,-100],[138,-106.5],[157,-114],[196,-126],[204,-133],[247,-140],[290,-142],[290,-86],[268,-86],[252,-40],[262,-39],[262,-36.4],[216,-25.6],[178,-16],[150,-12],[130,-24],[118,-56]]]
export const taken=(x,z)=>x>-30&&x<295&&z>-145&&z<-10&&(whole.some(p=>inside(p,x,z))||healthPaved(x,z)||inside(westWing,x,z)||inside(streetWing,x,z)||hallPaved(x,z))
{const before=globalThis.__groundTaken;globalThis.__groundTaken=(x,z)=>taken(x,z)||!!before?.(x,z)}

// ---- parked cars [x, z, yaw]
let seed=9137
const rnd=()=>(seed=(seed*48271)%2147483647)/2147483647
const stalls=[],bay=(f,s,t)=>stalls.push([f,s,t])
for(let i=0;i<16;i++)bay(L,4.25+i*2.5,7.1)
for(let i=0;i<11;i++){bay(L,10.3+i*2.5,17.5);bay(L,10.3+i*2.5,22.5)}
for(let i=0;i<12;i++)bay(L,4.25+i*2.5,32.8)
for(let i=0;i<7;i++)bay(north,-11.9+i*2.5,15.7)
for(const a of [4,20.4])for(let i=0;i<5;i++)bay(S,a+1.3+i*2.5,-6.6)
export const yardCars=[...stalls.filter(()=>rnd()<.56).map(([f,s,t])=>[...place(f,s,t),atan2(f.s,f.c)+(rnd()<.35?PI:0)+(rnd()-.5)*.05]),[221.5,-21.8,1.2],[226.6,-24.4,1.35]]

// ---- trees and solids
const wall=[[178,-16.9],[216,-26.5],[262,-37.4]],rail=[[141.8,-107.2],[154,-111.4]]
export const yardTrees=[
 ...[[8.2,17.4],[8.2,23],[37.3,17.4],[37.3,23]].map(([s,t])=>[...place(L,s,t),6.4,'linden']),
 ...[[4,3.4,6.8],[17,3.4,7.2],[30,3.4,6.6],[43,3.4,7]].map(([s,t,h])=>[...place(L,s,t),h,'maple']),
 [...place(L,-1,33),8.4,'spruce'],[...place(L,-4.4,34.4),9.4,'spruce'],[29.8,-79.5,7.4,'linden'],[37,-87.4,6.2,'birch'],
 // lawn between the car park of the school and its low wing, and the dark spruces behind the path (AER)
 [147.4,-105.2,8.6,'maple'],[143.8,-101,6.8,'linden'],[151,-90.4,10.4,'spruce'],[151.2,-85.6,9.2,'spruce'],[152.4,-95.4,8.4,'spruce'],
 // blossoming plum and spruces beside the workshops, single spruce on the back lawn (AER)
 [152.8,-32.4,5.4,'redplum'],[153.6,-38.4,8.6,'spruce'],[150.4,-28.4,7.8,'spruce'],[181.6,-37.4,6.6,'spruce'],
 // scrub on the fallow land east of the annex (AER, single plants est.)
 ...[[256,-53,3.4],[259.5,-48,2.8],[265,-57,3.8],[271,-50,3],[276,-63,4.2],[283,-54,3.2],[290,-68,3.6],[272,-79,3],[256,-79,4.4],[297,-58,4],[305,-72,3.4],[285,-78,2.8]].map(q=>[...q,'plum'])
]
let done=null
export function prepareLandmarkYard(D){
 if(done===D)return
 done=D
 D.trees=D.trees.filter(([x,z])=>!yardPaved(x,z)&&!inside(quad(shed,-6,6,-2.5,2.5),x,z));D.trees.push(...yardTrees.map(t=>t.slice()))
 for(const [f,p,id] of [[flat,wall,'wall'],[flat,rail,'rail']])runs(f,p,id==='wall'?.22:.12).forEach((q,i)=>D.blocks.push([q,'landmark-'+id+'-'+i]))
 D.blocks.push([quad(shed,-5.2,5.2,-1.45,1.45),'landmark-shed'],[quad(kiosk,-2.7,2.7,-1.7,1.7),'landmark-kiosk'])
}
const lamps=[[...place(L,8.2,20),L.s,L.c],[...place(L,37.3,20),-L.s,-L.c]],poles=[[123.4,-57.2],[121.9,-54.6],[125,-59.8]]

export function landmarkYard(city){
 const {T,D,scene,ground}=city,assets=city.kit,root=new T.Group(),detail=new T.Group();root.name='Dom zdravlja i srednje škole · okućnice';root.add(detail);scene.add(root)
 const W=kit(city,flat),C=kit(city,L),stripe=(f,s,t,l=2.4)=>W.pave('line',quad(f,s-.05,s+.05,t-l,t+l),Q+.012,{step:9})
 const blob=(f,s,t,r,k)=>W.pave('asphaltMark',Array.from({length:14},(_,i)=>{const a=i*PI/7,e=r*(1+.17*sin(i*2.1+s));return place(f,s+e*cos(a)*k,t+e*sin(a))}),Q+.008,{step:3})
 // ---- paving
 W.pave('lot',lot,Q,{step:4,skirt:'kerb'});W.pave('lot',drive,(x,z)=>ground(x,z)+Q+(OVER-Q)*min(1,max(0,(plan(L,x,z)[0]-46.5)/2)),{step:1,skirt:'kerb'})
 W.pave('paving',lotWalk,Q+.01,{step:3,skirt:'kerb'});for(const p of link)W.pave('paving',p,Q-.03,{step:3,skirt:'slabOld'})
 W.pave('paving',forecourt,Q,{step:3,skirt:'kerb'});W.pave('lot',upper,Q,{step:4,skirt:'slabOld'});for(const p of kerbside)W.pave('lot',p,Q,{step:4,skirt:'slabOld'})
 W.pave('gravel',garageYard,.1,{step:3,skirt:'dirt'});for(const p of trail)W.pave('dirt',p,.06,{step:2,skirt:'dirt'})
 for(const p of islands){W.pave('lawn',p,Q+.1,{step:3,skirt:'kerb'});W.kerb('kerb',[...p,p[0]],.12,Q+.13)}
 for(let i=0;i<17;i++)stripe(L,3+i*2.5,7.1);for(let i=0;i<12;i++)for(const t of [17.5,22.5])stripe(L,9.05+i*2.5,t);W.pave('line',quad(L,9,36.5,19.95,20.05),Q+.012,{step:9})
 for(let i=0;i<13;i++)stripe(L,3+i*2.5,32.7);for(let i=0;i<8;i++)stripe(north,-13.1+i*2.5,15.6);for(const a of [4,20.4])for(let i=0;i<6;i++)stripe(S,a+.05+i*2.5,-6.6)
 for(const [s,t,r,k] of [[14,12.4,1.7,1.7],[31,27.6,2,1.4],[41,15,1.8,.8],[22,28,1.3,2]])blob(L,s,t,r,k)
 blob(north,-5,15.4,1.5,1.4);blob(S,10,-6.4,1.4,1.5)
 // drain grates and the wheel stops of the row towards the building (est.)
 C.fine(()=>{for(const [s,t] of [[20,12.2],[24,27.8]]){const y=C.g(s,t)+Q+.014;C.box('anthracite',s-.3,y,t-.2,s+.3,y+.012,t+.2)}for(let i=0;i<16;i++){const s=4.25+i*2.5,y=C.g(s,5)+Q;C.box('concrete',s-.8,y,4.86,s+.8,y+.11,5)}})
 // ---- grounds of the school: boundary wall behind the polytunnels, rail along the street
 for(let i=0;i<wall.length-1;i++){
  const [a,b]=[wall[i],wall[i+1]],l=hypot(b[0]-a[0],b[1]-a[1]),n=round(l/3),f=turned(...a,-atan2(b[1]-a[1],b[0]-a[0])),K=kit(city,f)
  for(let j=0;j<n;j++){const s=l*j/n,e=l*(j+1)/n,y=K.g((s+e)/2,0);K.box('concrete',s,y-.35,-.09,e-.015,y+1.12,.09,'b');K.box('slabOld',s,y+1.12,-.13,e,y+1.19,.13);K.fine(()=>K.box('slabOld',s-.12,y-.3,-.12,s+.12,y+1.12,.12,'b'))}
  K.finish(root,detail,finishOf(city),'SŠ ogradni zid')
 }
 for(let i=0;i<5;i++){
  const p=k=>[rail[0][0]+(rail[1][0]-rail[0][0])*k/5,rail[0][1]+(rail[1][1]-rail[0][1])*k/5],y=(v,h)=>[v[0],W.g(...v)+h,v[1]],a=p(i),b=p(i+1)
  W.tube('greenRail',[y(a,-.1),y(a,1.35)],.035,6);if(i===4)W.tube('greenRail',[y(b,-.1),y(b,1.35)],.035,6)
  for(const h of [.18,1.28])W.bar('greenRail',y(a,h),y(b,h),.04,.04,false)
  W.fine(()=>{for(let e=1;e<17;e++){const v=[a[0]+(b[0]-a[0])*e/17,a[1]+(b[1]-a[1])*e/17];W.bar('greenRail',y(v,.18),y(v,1.28),.016,.016,false)}})
 }
 // three bare flag poles at the plaza (AER)
 for(const [x,z] of poles){const y=W.g(x,z);W.box('concrete',x-.22,y-.2,z-.22,x+.22,y+.18,z+.22,'b');W.tube('white',[[x,y+.15,z],[x,y+7.4,z]],.045,10);W.ball('steel',x,y+7.44,z,.07);W.fine(()=>W.tube('steel',[[x+.06,y+1.2,z],[x+.06,y+7.3,z]],.006,6));D.circles?.push([x,z,.24])}
 // blue-grey sheet store between the hall and Gimnazija, painted hut beside the annex (AER)
 {
  const K=kit(city,shed),y=K.g(0,0)+.1;K.box('concrete',-5.1,y-.6,-1.35,5.1,y+.05,1.35,'b')
  for(const t of [-1.4,1.4])for(let i=0;i<26;i++)K.box('seamDark',-5.2+i*.4,y+.05,t<0?-1.45+(i%2)*.035:1.41,-4.8+i*.4,y+2.5,t<0?-1.41:1.45-(i%2)*.035,'tb')
  K.box('blue',-5.2,y+.05,-1.42,-5.14,y+2.5,1.42);K.box('blue',5.14,y+.05,-1.42,5.2,y+2.5,1.42)
  K.sheet('greySheet',[[-5.35,y+2.72,-1.6],[5.35,y+2.72,-1.6],[5.35,y+2.5,1.6],[-5.35,y+2.5,1.6]],{pitch:.4,soffit:'steel'})
  K.fine(()=>{for(const s of [-1.1,.1]){K.box('steel',s,y+.1,1.45,s+1.1,y+2.2,1.48);K.box('anthracite',s+(s<0?.95:.08),y+1,1.48,s+(s<0?1.02:.15),y+1.25,1.51)}})
  K.finish(root,detail,finishOf(city),'SŠ limena ostava')
  const H=kit(city,kiosk),h=H.g(0,0)+.08;H.box('concrete',-2.75,h-.5,-1.75,2.75,h+.06,1.75,'b');H.box('pink',-2.6,h+.06,-1.6,2.6,h+2.5,1.6,'b');H.box('roofWine',-2.62,h+.06,-1.62,2.62,h+.7,1.62,'tb')
  H.sheet('anthracite',[[-2.9,h+2.76,-1.95],[2.9,h+2.76,-1.95],[2.9,h+2.5,1.95],[-2.9,h+2.5,1.95]],{pitch:.35,soffit:'steel'})
  H.box('anthracite',-2.1,h+.1,1.6,-1.2,h+2.1,1.66);H.box('frame',-.5,h+1,1.6,1.7,h+2,1.65);H.box('glass',-.43,h+1.06,1.64,1.63,h+1.94,1.67);H.finish(root,detail,finishOf(city),'SŠ kućica')
 }
 // ---- court of Dom zdravlja: lawn, two paths stay paved around it (est.)
 W.pave('lawn',[[26,-71.5],[42,-77.6],[35.4,-93.6],[21.4,-85.6]],.16,{step:3,skirt:'kerb'})
 W.finish(root,detail,finishOf(city),'Okućnice · tlo');C.finish(root,detail,finishOf(city),'Dom zdravlja · parking')

 // ---- furniture of the kit
 if(assets?.has){
  const add=(name,rows,o)=>{if(!assets.has(name)||!rows.length)return;try{root.add(assets.field(name,rows,{far:260,shadowFar:90,...o}).group)}catch(e){console.error('[landmark-yard] '+name,e)}}
  const at=(f,s,t,yaw,up=0)=>{const [x,z]=place(f,s,t);return [x,ground(x,z)+up,z,yaw,1]},face=f=>atan2(f.s,f.c)
  const benches=[at(L,11,1,face(L),Q),at(L,24,1,face(L),Q),at(L,37,1,face(L),Q),[31.4,ground(31.4,-70.4)+.09,-70.4,face(L)+PI,1]]
  add('prop_bench',benches);for(const b of benches)D.circles?.push([b[0],b[2],.55])
  const bins=[at(L,13,1.1,0,Q),at(L,39,1.1,0,Q),at(front,17.4,1,0,Q)];add('prop_bin',bins);for(const b of bins)D.circles?.push([b[0],b[2],.3])
  const racks=[at(front,38.4,1.4,face(front),Q)];add('prop_bike_rack',racks)
  const boxes=[0,1.6].map(k=>at(west,71+k,1.1,face(west),Q-.02));add('prop_container_1100',boxes);for(const b of boxes)D.circles?.push([b[0],b[2],.7])
  add('prop_light_cobra',lamps.map(([x,z,dx,dz])=>[x,ground(x,z)+Q+.1,z,atan2(dx,dz),.9]),{far:420})
  add('prop_sign_parking',[at(L,50.2,37,face(L)+PI/2,.05)])
 }
 for(const [x,z] of lamps){D.circles?.push([x,z,.2]);addPost(scene,{x,y:ground(x,z),z},6.5,2.4)}
 try{
  const line=(f,s,t,S,Z,h)=>[...place(f,s,t),...place(f,S,Z),.7,h]
  hedgeLine(city,[line(L,3,3.7,15.6,3.7,.75),line(L,18.4,3.7,28.6,3.7,.75),line(L,31.4,3.7,41.6,3.7,.75),[128,-61.5,138.6,-65,.7,.7],[143,-108.2,153,-111.6,.8,1.1],line(front,1,.7,4.6,.7,.8)],'Okućnice · živica')
 }catch(e){console.error('[landmark-yard] živica',e)}
 root.traverse(o=>{if(o.isMesh)o.userData.street=true})
 return {root}
}
