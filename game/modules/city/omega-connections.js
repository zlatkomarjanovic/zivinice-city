// Ground connections traced on the actual 128 m street tiles, 8fcbeeeff867bd9e.
// Walk01 t778..791: narrow footways on both sides of the kiosks, lawn under
// trees opposite the hotel and a green site fence. Drone-182: grass courts,
// parking, tree groups. Paths obscured by the slab blocks are estimates.
import {kerbOf} from './road-surface.js'
import {addFixture,addPost} from './fixture-lights.js'
import {kit,inside} from './school-kit.js'
import {at as square} from './konjuh-square.js'

const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t)
const strip=(a,b,w)=>{
 const x=b[0]-a[0],z=b[1]-a[1],t=w/(2*Math.hypot(x,z))
 return [a,b,b,a].map(([u,v],i)=>[u+(i<2?-1:1)*z*t,v+(i<2?1:-1)*x*t])
}
const fork=(u,v)=>[-5.64+.799*u+.6015*v,-498.02-.6015*u+.799*v]

export function omegaConnections(city,material){
 const {T,D,scene}=city,body=new T.Group(),detail=new T.Group()
 body.name='Omega · prilazi';detail.name='Omega · oprema prilaza'
 body.userData.live=detail.userData.live=true
 const {pave,g,kerb,bar,box,fine,tube,ball,ring,finish}=kit(city,{x:0,z:0,s:0,c:1})
 // One outline per surface. The pedestrian query and grass exclusion use the
 // same outlines and the rendered heights. Bounds reject the other streets.
 const pieces=[],paths=[],road=kerbOf(D.roads)
 function lay(p,h=.185,key='slab',walk=true){
  pave(key,p,h,{step:2.6,skirt:'kerb'})
  if(walk){
   const xx=p.map(q=>q[0]),zz=p.map(q=>q[1])
   pieces.push({p,h,x:Math.min(...xx),X:Math.max(...xx),z:Math.min(...zz),Z:Math.max(...zz)})
  }
 }
 function path(a,b,w,h=.185){
  const p=strip(a,b,w)
  lay(p,h)
  paths.push([a,b,w])
  for(const [i,j] of [[0,1],[3,2]])kerb('kerb',[p[i],p[j]],.11,h+.006,-.03)
 }
 const hAt=(x,z)=>{
  if(x< -65||x>193||z< -588||z> -440)return null
  let h=null
  for(const q of pieces)if(x>=q.x&&x<=q.X&&z>=q.z&&z<=q.Z&&inside(q.p,x,z))h=Math.max(h,q.h)
  if(!h)return null
  const gap=road.gap(x,z)
  return gap<0?null:Math.min(h,.135+.067*gap)
 }

 // 238952184 and 238952185: through passage between the two exposed ends.
 // Western spur meets the drive opposite II ulica, eastern one the square.
 lay([[-54.65,-526.24],[-51.12,-527.27],[-58.63,-545.19],[-61.71,-544.16]],.149)
 const A=[-62.5,-532.1],B=[-22.8,-547.5]
 path(A,B,3.25,.183)
 const west=[[-51.46,-527.64],[-41.2,-531.6],[-42.28,-534.39],[-52.54,-530.43]]
 const north=[[-58.63,-545.19],[-48.43,-548.89],[-47.12,-545.44],[-57.32,-541.74]]
 lay(west,.201);lay(north,.201)
 path([-47.35,-530.27],[-50.47,-538.44],2.4,.17)
 path([-54.22,-545.45],[-51.27,-537.07],2.4,.17)
 path([-39.55,-530],[-43,-540.7],3.7,.163)
 path([-48.6,-557.6],[-42,-539.1],3.7,.158)
 path([-53.9,-526.69],[-60.9,-549.1],2.3,.152)
 // The inn is a construction site. Keep the public access on the street
 // side. Give the fenced lot a staging pad, drains and pallets of block.
 lay([fork(17.4,-2.97),fork(19.1,-2.97),fork(19.1,-7.18),fork(17,-6.4),square(16,9.2),square(4.6,8.9)],.179)
 lay([fork(2.4,-2.89),fork(48.9,-2.89),fork(48.9,-2.43),fork(2.4,-2.43)],.153)
 lay([fork(2,-3.1),fork(7.2,-3.1),square(8.3,9.06),square(4.9,8.42)],.164)
 lay([fork(48.85,-7.14),fork(53.2,-7.14),fork(58,-4.7),fork(58,-2.9),fork(48.85,-2.9)],.173)
 lay([[-10,-496.92],fork(2.2,2.65),fork(2.2,4.7),[-13,-493],[-21,-489.3],[-23.5,-488.5],[-24.7,-491.4]],.177)
 lay([fork(40.85,2.69),fork(49.8,2.69),fork(50.7,4.98),fork(40.85,4.68)],.172)
 // Site strip follows the concave walls. No slabs laid across the lawn.
 lay([[-9.4,-552.6],[5.7,-559.3],[9.6,-556.4],[17.9,-547.7],[16.1,-544.7],[7.2,-553.3],[-7.9,-548.7]],.116,'asphalt')
 lay([[-5,-550.4],[9,-555.7],[15.6,-548.4],[3.2,-541.2],[-2.2,-541.9]],.093,'asphalt')
 lay([[19,-540],[22.1,-537.3],[51.6,-564.7],[48.9,-567.9]],.095,'asphalt')
 for(const [x,z] of [[1,-548],[3,-548],[5,-549],[4,-546],[9,-551]]){
  const y=g(x,z)+.097
  box('wood',x-.65,y,z-.48,x+.65,y+.13,z+.48)
  for(let j=0;j<3;j++)box('stone',x-.58,y+.13+j*.29,z-.44,x+.58,y+.41+j*.29,z+.44)
  for(const u of [-.38,.38])box('steel',x+u-.014,y+.13,z-.45,x+u+.014,y+1,z+.45)
 }

 // 238952695. Follow the actual north and south wall vectors. Keep the
 // centre green, with a through path to the existing bay and the kiosk.
 const back=[[-29.12,-460.26],[36.34,-484],[35.29,-486.88],[-30.16,-463.13]]
 const front=[[-24.87,-448.46],[40.95,-472.3],[41.82,-469.85],[-23.99,-446.02]]
 lay(back,.188);lay(front,.184)
 lay([back[3],front[3],[-27.25,-444.76],[-33.34,-461.96]],.171)
 lay([back[2],front[2],[47.25,-471.71],[40.33,-490.26],[34.7,-488.6]],.17)
 path([-23.71,-485.47],[-30.92,-461.58],2.28,.159)
 path([-15.07,-486.55],[-8.47,-469.5],2.25,.161)
 path([12.55,-506.46],[22.82,-479.98],2.75,.168)
 path([-16,-488.91],[40.8,-491.37],2.32,.194)
 path([39.4,-490.7],[38.8,-487.35],2.31,.176)
 path([-30.98,-446.43],[-25.8,-448.2],2.35,.165)
 // Variable width apron between the building and the curved edge of the
 // road. The final point is at the return, not on the painted crossing.
 const edge=[[-24.2,-445.31],[-20.57,-446.6],[15.64,-460.73],[18.25,-461.67],[21.15,-462.71],[24.78,-464.34],[31.96,-466.41],[41.26,-465.89],[44.9,-464.34]]
 lay([[-25.5,-447.1],[41.37,-471.17],[45,-469.34],...edge.slice().reverse()],.153)
 kerb('kerb',edge,.12,.167,.04)
 lay([[43.5,-471.2],[61.85,-477.75],[66.2,-468.52],[54,-464.16],[52.75,-463.38],[45.06,-464.22]],.145)
 path([37.87,-516.33],[46.1,-498.8],2.02,.167)
 lay([[-26.45,-485.21],[-8.34,-495.12],[3.92,-502.44],[6.45,-499.31],[-15.03,-486.14],[-24.83,-481.6]],.176)
 lay([[39.5,-474.91],[41,-469.66],[63.7,-477.24],[63.9,-480.53],[59.9,-481.25]],.157)
 // Eastern loading side. A continuous slab from the staff doors to both
 // corners of the car park, wrapping a central bed rather than a dirt gap.
 const side=[[125.82,-522.18],[133.17,-527.74],[164.02,-490.28],[147.21,-485.95],[139.16,-489.58],[133.32,-503.88]]
 lay(side,.156)
 const bed=[[132.18,-518.52],[133.15,-518.95],[146.66,-502.51],[144.32,-500.72],[138.48,-502.35]]
 lay(bed,.202,'lawn')
 kerb('kerb',[...bed,bed[0]],.15,.244,.08)
 lay([[164,-490.5],[180.1,-504.1],[185.8,-501],[176.22,-494.94],[164.8,-489.6]],.113,'asphalt')
 // South of Omega, finish the empty extension of the marked bays with
 // an access drive and a footway to the bend, keeping vehicle lanes open.
 lay([[146.63,-480.74],[175.21,-490.74],[182.13,-494.08],[188.61,-497.5],[190.61,-481.1],[149.25,-464.47],[146.4,-472.9],[150,-474.35]],.107,'asphalt')
 path([148.04,-468.97],[190.7,-485.68],2.1,.17)
 path([170,-477.45],[166.12,-488.02],2.33,.163)
 lay([[145.8,-470.55],[147.8,-471.4],[151.4,-464.7],[146.6,-463.69]],.122,'asphalt')
 // The round walk before the entrance (OSM way of the park): joined to the slab, with a flower bed,
 // benches and lamps, so that the paths meet something.
 {const O=[91.85,-536.45];lay([[89.4,-532.2],[94.2,-530.4],[93.4,-527.6],[88.2,-529.6]],.17)
  lay(ring(O[0],O[1],3.1,28),.16,'soil',false);kerb('kerb',[...ring(O[0],O[1],3.1,28),ring(O[0],O[1],3.1,28)[0]],.14,.26,.08)
  for(let i=0;i<10;i++){const a=i*Math.PI/5;box('clipped',O[0]+2.2*Math.cos(a)-.24,g(O[0],O[1])+.15,O[1]+2.2*Math.sin(a)-.24,O[0]+2.2*Math.cos(a)+.24,g(O[0],O[1])+.62,O[1]+2.2*Math.sin(a)+.24)}}
 const bay=[150,-474.89],end=[173,-483.51]
 for(let i=0;i<=6;i++){
  const p=mix(bay,end,i*.101),q=[p[0]+1.73,p[1]+4.55]
  pave('line',strip(p,q,.085),.12,{step:1.4})
 }

 // A low brick rim against the planted sections, galvanised bike rails
 // beside the large porch and slatted seats outside the through routes.
 const trees=[
  [-55.1,-539.9,6.6,'linden'],[-34,-550.9,5.5,'redplum'],
  [-25.7,-475.5,7.1,'linden'],[-17.3,-473.1,5.4,'redplum'],
  [-8.7,-478,6.8,'birch'],[2.7,-479.8,8.6,'linden'],[11.3,-485.1,6.7,'redplum'],
  [1.3,-496.6,7.3,'linden'],[8.2,-500.6,6.4,'birch'],[23,-497,6.7,'linden'],
  [32.7,-507.1,7.7,'linden'],[-5,-530.2,6.3,'birch'],
  [5.4,-529.1,7.2,'linden'],[-2.3,-521.6,5.7,'redplum'],
  [136.7,-512.5,4.2,'redplum'],[141.34,-506.9,4.6,'redplum'],
  [155,-467.86,5.8,'linden'],[175.5,-477.13,5.5,'redplum']
 ]
 if(D.trees)for(const p of trees){
  const [x,z]=p
  if(hAt(x,z)!==null&&!inside(bed,x,z))continue
  if(!D.trees.some(([a,b])=>Math.hypot(x-a,z-b)<3.1))D.trees.push(p)
 }
 function bench(x,z,a){
  const c=Math.cos(a),s=Math.sin(a),p=(u,v,h)=>[x+c*u-s*v,g(x,z)+h,z+s*u+c*v]
  for(const k of [-.68,.68]){
   bar('kerb',p(k,-.21,.28),p(k,.21,.28),.14,.53)
   bar('steel',p(k,.22,.46),p(k,.31,.99),.041,.04)
  }
  for(let j=0;j<4;j++)bar('slat',p(-.91,j*.126-.195,.556),p(.91,j*.126-.195,.556),.107,.045)
  for(let j=0;j<3;j++)bar('slat',p(-.91,.23+.016*j,.71+j*.113),p(.91,.23+.016*j,.71+j*.113),.051,.097)
  if(D.circles)for(const u of [-.62,0,.62]){const [a,,b]=p(u,0,0);D.circles.push([a,b,.34])}
 }
 for(const [x,z,a] of [[1,-486.88,-.042],[8,-487.17,-.042],[-12.6,-486.94,-.042],[29.1,-493.05,3.1]]){
  lay(strip([x-1.33,z+.056],[x+1.33,z-.056],2.36),.151)
  bench(x,z,a)
 }
 for(let i=0;i<4;i++){const a=i*Math.PI/2+.6;bench(91.85+4.4*Math.cos(a),-536.45+4.4*Math.sin(a),a+Math.PI/2)}
 for(const [x,z] of [[84.4,-531.5],[99.4,-541.2],[100.4,-556],[80,-554],[109,-522]]){const y=g(x,z);tube('steel',[[x,y,z],[x,y+3.3,z]],.05,8);ball('globe',x,y+3.5,z,.2);addFixture(scene,{x,y:y+3.4,z},0xffe0b4,9.5,3);addPost(scene,{x,y:y+3.4,z});D.circles?.push([x,z,.16])}
 const stand=(x,z)=>{
  for(let i=0;i<4;i++){
   const u=x+.43*i,v=z+.52*i,y=g(u,v)+.16
   tube('steel',[[u-.31,y,v+.25],[u-.31,y+.68,v+.25],[u-.27,y+.74,v+.22],[u+.27,y+.74,v-.22],[u+.31,y+.68,v-.25],[u+.31,y,v-.25]],.028,8)
   if(D.circles)D.circles.push([u,v,.33])
  }
 }
 stand(149,-499.6)
 fine(()=>{
  for(const [x,z] of [[-36,-542.3],[32,-491],[143,-495.5],[182.2,-486.8]]){
   const h=hAt(x,z);if(!h)continue
   pave('steel',ring(x,z,.34,24),h+.006)
   pave('pole',ring(x,z,.29,24),h+.01)
   for(let i=-3;i<=3;i++)box('steel',x-.185,g(x,z)+h+.011,z+i*.06-.009,x+.185,g(x,z)+h+.018,z+i*.06+.009)
  }
 })
 // Intersections are not rectangles. Trim both stone tops and their skirts
 // against the same signed asphalt boundary that drives the engine. Keep
 // the last 3 cm below the road, so quantised tiles never leave a slit.
 const triangles=finish(body,detail,material,'Omega prolazi')
 for(const m of body.children)if(/kerb|slab|line|asphalt|lawn/.test(m.name)){
  m.castShadow=false
  if(!road.none)trim(m.geometry,T,road,city.ground)
 }
 scene.add(body,detail)
 function tick({x,z,y=0}){
  const d=Math.hypot(x-61,z+500)
  body.visible=d<470
  detail.visible=d<205&&Math.abs(y)<55
 }
 return {body,detail,tick,paths,trees,pieces,triangles,height:hAt}
}

function trim(geo,T,road,ground){
 const {position:p,normal:n,uv}=geo.attributes,xyz=[],normals=[],coords=[]
 const emit=v=>{
  xyz.push(v[0],v[1],v[2]);normals.push(v[3],v[4],v[5]);coords.push(v[6],v[7])
 }
 const corners=new Map()
 function read(i){
  const x=p.getX(i),z=p.getZ(i),key=Math.round(x*1000)*1e7+Math.round(z*1000)
  let d=corners.get(key)
  if(d===undefined){d=road.gap(x,z);corners.set(key,d)}
  return [x,p.getY(i),z,n.getX(i),n.getY(i),n.getZ(i),uv.getX(i),uv.getY(i),d]
 }
 for(let i=0;i<p.count;i+=3){
  const q=[read(i),read(i+1),read(i+2)],out=[]
  for(let k=0;k<3;k++){
   const a=q[k],b=q[(k+1)%3]
   if(a[8]>=0)out.push(a)
   if((a[8]>=0)===(b[8]>=0))continue
   let lo=0,hi=1
   for(let j=0;j<7;j++){
    const t=(lo+hi)*.5
    if((road.gap(a[0]+(b[0]-a[0])*t,a[2]+(b[2]-a[2])*t)>=0)===(a[8]>=0))lo=t
    else hi=t
   }
   const v=mix(a,b,(lo+hi)*.5+.03/Math.max(.1,Math.hypot(a[0]-b[0],a[2]-b[2]))*(a[8]>=0?1:-1))
   v[1]=Math.min(v[1],ground(v[0],v[2])+.123)
   out.push(v)
  }
  for(let k=1;k+1<out.length;k++){emit(out[0]);emit(out[k]);emit(out[k+1])}
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
}
