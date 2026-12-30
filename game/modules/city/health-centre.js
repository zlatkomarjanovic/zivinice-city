// JZU Dom zdravlja Živinice (Alije Izetbegovića 17): two L-shaped wings around a closed court.
// Outline: OpenStreetMap relation 7660427, read 24.12.2026. The street wing was in the game as a
// separate yellow building with a shifted outline (alije-2-data.js, id -201231); the wing behind
// it, west of the court, was missing. Look of the west and north sides, the green sheet canopy,
// the hydrant boxes, the grey switch cabinet and the brown fence: press photographs of the city
// administration, 05.11.2018 and 23.08.2019. Storeys of the street wing: Alije survey, 2025.
// Estimated: roof height of the west wing, court side, position of each door, sign lettering
// beyond "...OLOGIJA". See schools.md.
import {healthLinks,healthOffset} from './health-links.js'
export {healthOffset}
import {building,clear} from './street-building.js'
import {addFixture} from './fixture-lights.js'
import {kit,finishOf,turned,place,inside} from './school-kit.js'
const {hypot,atan2,min,max,PI,round,sin,cos}=Math
export const STREET=-201231
export const westWing=[[-1.3,-95.4],[23.7,-24.9],[35.9,-29.2],[15,-87.9],[41.5,-97.3],[37.3,-109]]
export const streetWing=[[23.5,-66],[28,-54.1],[66.4,-68.5],[52,-106.7],[40.3,-102.3],[50.2,-76]]
// Frame of a wall: s runs along it, t points into the open air.
const face=(a,b)=>{const l=hypot(b[0]-a[0],b[1]-a[1]),f=turned(a[0],a[1],atan2(a[1]-b[1],b[0]-a[0]));f.l=l;return f}
export const north=face(westWing[5],westWing[0]),west=face(westWing[0],westWing[1]),south=face(westWing[1],westWing[2]),front=face(streetWing[2],streetWing[3])
const rect=(f,s,S,t,T)=>[[s,t],[S,t],[S,T],[s,T]].map(p=>place(f,...p))
// Lane between the building and the houses, asphalted in 2019, and the yard on the north side.
export const lane=rect(west,-6,west.l+5,.05,7.8),yard=rect(north,-2,north.l+7.6,.05,6.6),court=[[23,-66.6],[49.4,-76.2],[40,-101.4],[40.6,-97.6],[15.4,-88.4]]
export const healthPaved=(x,z)=>healthOffset(x,z)>0||x>-22&&x<72&&z>-124&&z<-18&&!inside(westWing,x,z)&&!inside(streetWing,x,z)&&(inside(lane,x,z)||inside(yard,x,z)||inside(court,x,z))
const car=(f,s,t,along=1,flip=0)=>[...place(f,s,t),(along?atan2(f.c,-f.s):atan2(f.s,f.c))+flip*PI]
export const healthCars=[
 car(west,18.6,1.6),car(west,24.2,1.7,1,1),car(west,52.5,1.6),car(west,60,1.5),
 ...[2.4,5.1,7.8,10.6].map((s,i)=>car(north,s,3.5,0,i%2)),
 ...[6,8.8,14.4,30.2,33,35.8].map((s,i)=>car(front,s,3.5,0,i%3===1?1:0))
]
// Ambulance bays beside the emergency entrance, nose to the wall. Clear of the slab, its posts, the
// hydrant, the lamp post at s 41.4 and the lane of the map, which starts 7.3 m west of the corner. [x, z, yaw]
export const ambulances=[43,45.7].map(s=>{const [x,z]=place(north,s,3.75),[a,b]=place(north,s,2.75);return [x,z,atan2(a-x,z-b)]})
let was=null
export function prepareHealth(D){
 const row=D.blocks.find(b=>b[1]===STREET)
 if(!row||was)return
 was=row[0].map(p=>p.slice());row[0]=streetWing.map(p=>p.slice())
 const on=(x,z)=>inside(westWing,x,z)||healthPaved(x,z)
 D.trees=D.trees.filter(([x,z])=>!on(x,z))
 // Big deciduous trees at the south end of the lane, seen in all views of 2019.
 for(const [s,t,h] of [[79,-3,10.5],[82,3.4,9.6],[80.5,8.6,8.8],[77,-9.6,9.2]])D.trees.push([...place(west,s,t),h])
}
const pvc={type:'ribbon',h:1.55,sill:.95,unit:1.15,frame:'#eceee9'}
export const spec={
 footprint:westWing,name:'Dom zdravlja · zapadno krilo',status:'verified',faces:[8,-125],floors:2,groundHeight:3.7,floorHeight:3.4,plinth:.55,wear:.35,
 note:'Two storeys are visible in the photographs of 2018 and 2019, the roof edge is not.',
 wall:{material:'smooth',color:'#d8cbac',base:'#a39d92',band:{color:'#c8bfab',height:.28,at:'floors'}},
 roof:{type:'flat',parapet:.5,color:'#77736b',flatColor:'#77736b'},
 sides:{
  street:{bays:9,window:pvc,pilasters:{every:1,width:.4,color:'#93ad68'},ac:[[1,1],[2,1],[5,1],[7,1]],downpipes:[3,6],entrance:{bay:7,type:'double',steps:1,color:'#eceee9'}},
  back:{bays:4,window:pvc,wall:{material:'smooth',color:'#d3ccbf'}},
  left:{bays:16,window:pvc,wall:{material:'smooth',color:'#d3ccbf'},pilasters:{every:2,width:.36,color:'#c7bd9f'},ac:[[2,1],[3,1],[5,1],[8,1],[9,1],[12,1],[13,1]],downpipes:[4,10,14]},
  right:{bays:4,window:pvc,wall:{material:'smooth',color:'#d3ccbf'}}}
}
export function healthCentre(city){
 const {T,D,scene}=city
 if(was)clear(city,was,{margin:.4,shell:true})
 const made=building(city,spec),root=new T.Group();root.name='Dom zdravlja · prilazi';const detail=new T.Group();root.add(detail);scene.add(root)
 healthLinks(city,root)
 const flat={x:0,z:0,c:1,s:0},W=kit(city,flat),N=kit(city,north),E=kit(city,west),F=kit(city,front),Q=.11
 // ---- ground
 for(const p of [lane,yard])W.pave('lot',p,Q,{step:4,skirt:'slabOld'})
 W.pave('paving',court,Q-.02,{step:4,skirt:'slabOld'})
 W.pave('paving',rect(west,0,west.l,.05,1.05),Q+.05,{step:4,skirt:'kerb'})
 for(const [f,s,t,r] of [[west,14,4,1.8],[west,38,5,2.3],[west,63,4,1.7],[north,18,4,1.6]]){const p=Array.from({length:14},(_,i)=>{const a=i*PI/7,k=r*(1+.16*sin(i*2.3+s));return place(f,s+k*1.6*cos(a),t+k*.7*sin(a))});W.pave('asphaltMark',p,Q+.008,{step:3})}
 // ---- signs
 const sign=(K,f,text,s,y,t,w,h,ink,ground)=>{
  if(typeof document==='undefined')return
  const cv=document.createElement('canvas');cv.width=1024;cv.height=round(1024*h/w);const c=cv.getContext('2d')
  if(!c?.measureText)return
  c.fillStyle=ground;c.fillRect(0,0,cv.width,cv.height);c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle'
  let n=cv.height*.66;c.font=`bold ${n}px Arial`;const k=cv.width*.92/c.measureText(text).width;if(k<1)c.font=`bold ${n*k}px Arial`
  c.fillText(text,cv.width/2,cv.height*.53)
  const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map,roughness:.55})),[x,z]=place(f,s,t+.055)
  m.name='Dom zdravlja · '+text;m.position.set(x,y,z);m.rotation.y=atan2(f.s,f.c);root.add(m)
  K.box('frame',s-w/2-.03,y-h/2-.03,t,s+w/2+.03,y+h/2+.03,t+.05)
 }
 // Sheet canopy on lattice brackets: corrugated green roof, falling away from the wall.
 const canopy=(K,s,S,depth,high,post)=>{
  const y=K.g((s+S)/2,1)+high,n=max(2,round((S-s)/3))
  K.poly('greenRail',[[s,y,.04],[S,y,.04],[S,y-.34,depth],[s,y-.34,depth]],[0,1,.2]);K.poly('steel',[[s,y-.03,.04],[S,y-.03,.04],[S,y-.37,depth],[s,y-.37,depth]],[0,-1,-.2])
  K.fine(()=>{for(let u=s+.1;u<S;u+=.2)K.bar('greenRail',[u,y+.012,.05],[u,y-.328,depth],.05,.03,false)})
  for(let i=0;i<=n;i++){
   const u=s+.12+(S-s-.24)*i/n
   K.bar('greenDark',[u,y-.06,.05],[u,y-.4,depth-.05],.05,.05);K.bar('greenDark',[u,y-.62,.05],[u,y-.46,depth-.1],.04,.04)
   K.fine(()=>{for(let j=0;j<5;j++){const a=depth*j/5+.06,b=depth*(j+1)/5;K.bar('greenDark',[u,y-.08-.34*a/depth,a],[u,y-.62+.16*b/depth,b],.02,.02,false)}})
   if(post&&i%2===0){K.box('greenDark',u-.05,K.g(u,depth-.15)-.1,depth-.2,u+.05,y-.36,depth-.1);D.circles?.push([...place(K===N?north:front,u,depth-.15),.12])}
  }
  K.bar('greenDark',[s,y-.4,depth-.05],[S,y-.4,depth-.05],.05,.07)
 }
 // ---- north side: canopy, polyclinic sign, emergency entrance under a concrete slab
 canopy(N,12.6,25.2,2.7,3.35,true)
 sign(N,north,'RADIOLOGIJA',28,N.g(28,.5)+3.25,.06,3.4,.62,'#c3272e','#f3f3f0')
 {
  const s=33.6,y=N.g(s,1);N.box('concrete',s-3.4,y+3,0,s+3.4,y+3.26,3.6,'b');for(const u of [s-3.1,s+3.1]){N.box('concrete',u-.13,y-.2,3.1,u+.13,y+3,3.36);D.circles?.push([...place(north,u,3.23),.17])}
  // On the front of the slab: at the wall the slab hid it from everybody who came near.
  sign(N,north,'HITNA POMOĆ',s,y+3.31,3.6,4,.62,'#ffffff','#c3272e')
  // Two flat lamps under the slab and one arm lamp over the sign, so that the entrance is found at night (estimated).
  for(const u of [s-1.5,s+1.5]){N.box('lamp',u-.45,y+2.94,1.7,u+.45,y+3,1.95);const [x,z]=place(north,u,1.82);addFixture(scene,{x,y:y+2.85,z},0xfff0d8,8,2.2)}
  N.bar('steel',[s,y+3.6,3.62],[s,y+3.86,4.2],.035);N.box('lamp',s-.5,y+3.82,4.14,s+.5,y+3.88,4.26);{const [x,z]=place(north,s,4.3);addFixture(scene,{x,y:y+3.8,z},0xfff0d8,6,1.6)}
  N.pave('step',rect(north,s-2,s+2,.05,1.9).map(p=>p),.2,{step:2,skirt:'slabOld'})
 }
 const hydrant=(K,s,t=.02)=>{const y=K.g(s,.5)+.95;K.box('red',s-.36,y,t,s+.36,y+1.05,t+.24);K.fine(()=>{K.bar('white',[s-.13,y+.34,t+.25],[s-.13,y+.72,t+.25],.045,.01,false);K.bar('white',[s+.13,y+.34,t+.25],[s+.13,y+.72,t+.25],.045,.01,false);K.bar('white',[s-.13,y+.53,t+.25],[s+.13,y+.53,t+.25],.045,.01,false)})}
 hydrant(N,38.2);hydrant(E,46.5);hydrant(E,66)
 // ---- west side: deeper stair bay, grey switch cabinet with its folded sheet roof
 {
  const y=E.g(31,.5);E.box('wallCream',27.2,y-.4,0,34.4,y+7.55,.42,'b');E.box('concrete',27.1,y+7.55,0,34.5,y+7.68,.5,'b')
  for(const Y of [y+4.5])for(const u of [28.6,31.4]){E.box('frame',u,Y,.4,u+2,Y+1.6,.46);E.box('glass',u+.06,Y+.06,.45,u+.97,Y+1.54,.475);E.box('glass',u+1.03,Y+.06,.45,u+1.94,Y+1.54,.475)}
  E.box('machine',29,y-.1,.44,31.6,y+2.35,1.75);for(const u of [29.65,30.3,30.95])E.box('pipe',u-.01,y+.05,1.75,u+.01,y+2.25,1.765)
  E.poly('machine',[[28.85,y+2.32,1.95],[31.75,y+2.32,1.95],[31.75,y+2.72,1.5],[28.85,y+2.72,1.5]],[0,.6,.8]);E.box('machine',28.85,y+2.34,.44,31.75,y+2.72,1.5)
  E.fine(()=>{for(let h=.35;h<.95;h+=.09)for(const u of [29.2,30.5])E.box('pipe',u,y+h,1.75,u+.4,y+h+.03,1.77)})
  D.blocks.push([rect(west,28.9,31.7,.4,1.8),'health-cabinet'])
 }
 // Brown slatted fence of the houses across the lane.
 {
  // 8.1 m stood a metre inside the lane of the map (7.3 to 10.9 m); the houses are beyond it.
  const t=11.15
  for(let s=4;s<62;s+=2.4){
   const y=E.g(s,t);E.box('brownRail',s-.05,y-.2,t-.05,s+.05,y+1.35,t+.05)
   for(const h of [.4,1.12])E.bar('brownRail',[s,y+h,t],[s+2.4,E.g(s+2.4,t)+h,t],.05,.04,false)
   E.fine(()=>{for(let u=s+.13;u<s+2.35;u+=.16){const Y=E.g(u,t);E.box('brownRail',u-.05,Y+.2,t-.045,u+.05,Y+1.28,t-.02)}})
  }
  D.blocks.push([rect(west,4,62,t-.08,t+.08),'health-fence'])
 }
 // ---- main entrance of the street wing
 {
  const s=front.l*.5
  sign(F,front,'JZU DOM ZDRAVLJA ŽIVINICE',s,F.g(s,.5)+4.05,.08,7.4,.72,'#1d6b41','#f4f4f0')
  // Ramp with a rail along the wall for wheelchairs and prams (estimated).
  const y=F.g(s+4,.8),f=front;F.poly('step',[[s+2.2,y+.42,.25],[s+2.2,y+.42,1.6],[s+8.2,y+.06,1.6],[s+8.2,y+.06,.25]],[0,1,0]);F.poly('slabOld',[[s+2.2,y+.42,1.6],[s+8.2,y+.06,1.6],[s+8.2,y-.3,1.6],[s+2.2,y-.3,1.6]],[0,0,1])
  F.tube('steel',[[s+2.3,y+1.35,1.55],[s+8.1,y+.98,1.55]],.025,7);for(let k=0;k<4;k++){const u=s+2.4+k*1.87;F.bar('steel',[u,y+.42-.06*(u-s-2.2),1.55],[u,y+1.34-.062*(u-s-2.3),1.55],.035)}
 }
 // The ambulances are vans of the car fleet and stand in the bays below (life.js, ambulance.js).
 for(const [K,n] of [[W,'Dom zdravlja · tlo'],[N,'Dom zdravlja · sjever'],[E,'Dom zdravlja · zapad'],[F,'Dom zdravlja · ulaz']])K.finish(root,detail,finishOf(city),n)
 // street=true: the builder sweeps old dressing off every new wall, these meshes belong there and stay.
 root.traverse(o=>{if(o.isMesh)o.userData.street=true})
 return {built:!!made,root}
}
