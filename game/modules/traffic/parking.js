import {previousDeck,oldOpenings} from './bingo-underground.js'
import {addFixture,addPost} from './fixture-lights.js'
import {municipalParking} from './monte-parking.js'
import {boulevardStone} from './paving.js'
// Forecourt of TC Bingo and the open parking level under it. The building is bingo-centre.js.
const {max}=Math
import {DRIFT,MEET,HIFA,railAt} from './bingo-levels.js'
import {bayRows} from './bingo-deep.js'
import {bingoCentre,angle,toWorld as pos,toLocal,garage,columnsU,columnsV,core,stair,lanes,inGarage,forecourtEdge,asphaltAt,masts} from './bingo-centre.js'
// The lane along the front, the forecourt north of the fuel station and the lane to the dock. The
// dark wall at v 11.8 and the concrete wall at u -54.35 part them from the yard of the station.
const rects=[[-61.6,HIFA.wallEnd,0,HIFA.wall-.1],[HIFA.wallEnd,61.6,0,22],[-103.45,-61.6,16.9,17.42],[-98.2,-89.65,-79,16.9]]
// Sheets with an uneven outer edge: [u from, u to, v from, edge(u), height(u,v)].
const roadside=u=>u<-29.4?57:u<-12?57-2.9*(u+29.4)/17.4:54.1
const sink=(u,v)=>.152-.09*max(0,Math.min(1,(v-roadside(u)+1.8)/1.7))
const lot=u=>railAt(u)-.16,sheets=[[-103.45,-61.6,17.42,lot],[-61.6,HIFA.west-.17,HIFA.wall-.1,lot],
 // yard of the station: beside the wash, behind it, and the north end that runs out to the forecourt
 [HIFA.west+.17,-46.5,18.5,roadside,sink],[-46.5,-20,23.2,roadside,sink],[-20,HIFA.wallEnd,HIFA.wall+.2,roadside,sink],[HIFA.wallEnd,-12,22,roadside,sink]]
const onSheet=(u,v)=>sheets.find(([a,b,l,e])=>u>=a&&u<=b&&v>=l&&v<=e(u))
// One asphalt surface up to I ulica. Lawns stood here until the film of May 2026 was read.
const open=[-12,53.2]
// Paving in front of the entrance hall and the north shops. The film shows asphalt up to the
// wall under HIPERMARKET, where cars stand parallel to the front.
const shopWalk=[[-7.3,1.94],[9.1,61.58]]
// Bays of the parking level: [first u, number, v from, v to]. Three between two columns.
const pitch=2.5
// Standing places for the car meet and for shoppers, [x,z,yaw,role], yaw clockwise from north.
// The ring stands outside the drift ellipse (DRIFT in bingo-levels.js) plus a sliding car, on the
// south car park between the row of bays and the rail.
export const crowdPlaces=(()=>{
 const list=[],add=(u,v,U,V,role)=>{const [x,z]=pos(u,v),[X,Z]=pos(U,V);list.push([+x.toFixed(2),+z.toFixed(2),+Math.atan2(X-x,z-Z).toFixed(3),role])}
 for(const [from,to] of [[-150,-30],[30,150]])for(let i=0;i<13;i++){
  // Small steps out of line, two rows, so that it reads as a crowd and not as a fence.
  const a=(from+(to-from)*i/12)*Math.PI/180,out=i%3===1?.95:i%3===2?.3:0
  add(DRIFT.u+(12.1+out)*Math.cos(a),DRIFT.v+(from<0?6.7+out*.3:5.95+out*.3)*Math.sin(a),DRIFT.u,DRIFT.v,'watch')
 }
 for(const [u,v,U,V] of [[1.64,3.5,1.54,0],[4.64,3.8,4.54,0],[7.84,3.4,7.64,0],[10.44,3.7,10.64,0]])add(MEET.u+u,MEET.v+v,MEET.u+U,MEET.v+V,'dance')
 for(const [u,v,U,V] of [[-5.6,3.4,-3.5,0],[-2.2,4.1,-3.5,0],[-3.4,6.4,-3.5,0],[-1,3.2,-5,3.4]])add(u,v,U,V,'shop')
 return list
})()
// Keep the west turning aisle clear of parked vehicles.
export const garageBays=bayRows({columnsU,core,stair,lanes})
export function parking(city){
 const {T,tex,scene,ground,mats={},kit=null}=city
 const municipal=municipalParking(city),centre=bingoCentre(city)
 // The previous cook has the same asphalt except for the two ramp cuts
 // and a stair opening. Fill those three cuts with the same UVs and finish.
 const oldDeck=previousDeck(city)&&city.drawn?.('parking')
 const batch={asphalt:[],path:[],mark:[]},cars=[]
 const paved=(x,z)=>{
  if(Math.abs(x+610)>102||Math.abs(z+921)>121)return municipal.paved(x,z)
  const [u,v]=toLocal(x,z)
  return inGarage(u,v)||rects.some(([a,b,l,r])=>u>=a&&u<=b&&v>=l&&v<=r)||!!onSheet(u,v)||u>=open[0]&&u<=open[1]&&v>=22&&v<=forecourtEdge(u)
 }
 const render=(k,color,texture,finish)=>{
  const g=new T.BufferGeometry(),p=[],uv=[],C=[],ink=new T.Color()
  for(const [u,v,y,col] of batch[k]){
   const [x,z]=pos(u,v)
   p.push(x,ground(x,z)+y,z)
   const scale=k==='path'?3.52:4;uv.push(u/scale,v/scale);ink.setHex(col);C.push(ink.r,ink.g,ink.b)
  }
  for(const [id,a,n] of [['position',p,3],['uv',uv,2],['color',C,3]])g.setAttribute(id,new T.Float32BufferAttribute(a,n))
  g.computeVertexNormals()
  const m=new T.MeshStandardMaterial({vertexColors:true,color,map:tex[texture]||null,
   normalMap:tex[texture+'_nor']||null,roughnessMap:tex[texture+'_rough']||null,
   normalScale:new T.Vector2(.55,.55),roughness:.87,side:T.DoubleSide})
  if(k==='path')Object.assign(m,boulevardStone(T,mats),{roughnessMap:null,color:new T.Color(0x8f908c)})
  m.userData.cityFinish=finish
  const mesh=new T.Mesh(g,m);mesh.receiveShadow=true;mesh.name='TC Bingo / '+k
  if(oldDeck)mesh.userData.live='Bingo ramp infill'
  scene.add(mesh)
 }
 function surface(k,a,b,l,r,h,col){
  const n=Math.ceil((b-a)/2.3),m=Math.ceil((r-l)/2.3)
  const at=(i,j)=>[a+(b-a)*i/n,l+(r-l)*j/m,h,col]
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
   batch[k].push(at(i,j),at(i,j+1),at(i+1,j+1),at(i,j),at(i+1,j+1),at(i+1,j))
  }
 }
 for(const row of rects)surface('asphalt',...row,.152,0xe5ddda)
 for(const [a,b,l,edge,high] of sheets)for(let i=0,n=Math.ceil((b-a)/2.3),w=(b-a)/n;i<n;i++){
  const p=a+w*i,q=p+w,A=edge(p),B=edge(q),m=Math.ceil((A-l)/2),at=(u,e,j)=>{const v=l+(e-l)*j/m;return [u,v,high?high(u,v):.152,0xe5ddda]}
  for(let j=0;j<m;j++)batch.asphalt.push(at(p,A,j),at(p,A,j+1),at(q,B,j+1),at(p,A,j),at(q,B,j+1),at(q,B,j))
 }
 for(let i=0,n=28,w=(open[1]-open[0])/n;i<n;i++){
  // Strips with their own end, so that the edge follows the street and the north wall.
  const a=open[0]+w*i,b=a+w,m=16,A=forecourtEdge(a),B=forecourtEdge(b),at=(u,e,j)=>{const v=22+(max(e,22)-22)*j/m;return [u,v,asphaltAt(u,v),0xe5ddda]}
  for(let j=0;j<m;j++)batch.asphalt.push(at(a,A,j),at(a,A,j+1),at(b,B,j+1),at(a,A,j),at(b,B,j+1),at(b,B,j))
 }
 // Floor of the parking level: ground concrete. Warm, because only blue sky light comes in by day.
 surface('asphalt',garage.u0-.2,garage.u1+.2,garage.v0,0,.152,0xdcc8a4)
 for(const [a,b] of shopWalk){
  surface('path',a,b,0,3.86,.281,0xffffff)
  const n=Math.ceil(b-a)
  for(let j=0;j<n;j++){
   const u=a+(b-a)*j/n,t=a+(b-a)*(j+1)/n-.014
   const A=[u,3.86,.289,0xc7c0b8],B=[t,3.86,.289,0xc7c0b8]
   const P=[u,3.86,.108,0x85817d],Q=[t,3.86,.108,0x85817d]
   batch.path.push(A,P,Q,A,Q,B)
   surface('path',u,t,3.68,3.86,.289,0xd6d2cb)
  }
  for(const u of [a,b]){
   const A=[u,0,.281,0xc7c0b8],B=[u,3.86,.281,0xc7c0b8],P=[u,0,.108,0x85817d],Q=[u,3.86,.108,0x85817d]
   batch.path.push(A,P,Q,A,Q,B)
  }
 }
 const line=(u,v,w,d,col=0xe5deca)=>surface('mark',u,u+w,v,v+d,.17,col)
 const poly=(pts,col=0xe5deca)=>{for(let i=1;i<pts.length-1;i++)batch.mark.push([...pts[0],.17,col],[...pts[i],.17,col],[...pts[i+1],.17,col])}
 // Straight arrow, 4 m long, d=1 points to the street, side lays it along the front.
 const arrow=(u,v,d=1,side=false)=>{
  for(const q of [[[-.08,-2],[.08,-2],[.08,.6],[-.08,.6]],[[-.42,.6],[.42,.6],[0,2]]])poly(q.map(([a,b])=>side?[u+b*d,v+a]:[u+a,v+b*d]))
 }
 // Read in the driver's direction. The inbound approach faces the shops (-v),
 // while both short garage exits face the street (+v).
 const strokes={S:[[0,0,1,.16],[0,.42,1,.16],[0,.84,1,.16],[0,.5,.2,.42],[.8,.08,.2,.42]],T:[[0,.84,1,.16],[.4,0,.2,.9]],
  O:[[0,0,1,.16],[0,.84,1,.16],[0,0,.2,1],[.8,0,.2,1]],P:[[0,0,.2,1],[0,.84,1,.16],[0,.42,1,.16],[.8,.46,.2,.46]]}
 const stop=(u,v,d=1)=>{[...'STOP'].forEach((l,i)=>{for(const [a,b,w,h] of strokes[l]){
  line(u+d*(1.64-i*.86-(a+w*.5)*.7)-w*.35,v+d*(2*b+h)-h,w*.7,h*2)
 }});line(u-1.75,v+2.8*d-.2,3.5,.4)}
 // Rows as the film shows them: a double row beside the umbrellas, a second pair on the island.
 const row=(u,n,v0,v1,taken,turn=2)=>{
  for(let j=0;j<=n;j++)line(u+j*2.6-.045,v0,.09,v1-v0)
  for(let j=0;j<n;j++)if(taken.includes(j))cars.push([...pos(u+2.6*j+1.3,(v0+v1)/2+(v0===8.1?-.17:v0===13.1?.17:0)),angle+(j%turn?Math.PI:0)])
 }
 row(31.2,5,8.1,13,[0,1,3,4]);row(20.4,9,13.1,18,[0,2,3,5,6,8],3);line(20.2,13.02,23.4,.09)
 row(16,10,24.6,29.4,[0,1,2,5,7,8],3);line(16,29.36,26,.09);row(18.6,7,29.5,34.3,[3,5]);
 // Hatched island in front of the umbrellas, clear strip for people on foot.
 for(let i=0;i<8;i++)poly([[13.4+i*.78,13],[13.85+i*.78,13],[13.05+i*.78,20],[12.6+i*.78,20]])
 for(let j=0;j<6;j++)line(-6.4+j*1.02,4.6,.5,3.4)
 // Cars parallel to the front. The film has a car at the exit bay, it stands one bay further.
 for(const u of [-51.6,-36.75,-31.25,-22.32,-16.8]){cars.push([...pos(u,u<-32?2.35:3.3),angle+(u===-36.75?-1:1)*Math.PI/2])}
 // Ways in and out of the parking level.
 for(const [u,d] of [[lanes.entrySouth,-1],[lanes.entryNorth,-1],[lanes.exit,1]]){
  for(const k of [-1,1])for(let j=0;j<5;j++)line(u+k*2.35-.05,1.6+1.5*j,.1,.95,0xe3b44d)
  arrow(u,d>0?7.9:9.8,d);if(u===lanes.exit||u===lanes.entrySouth){arrow(u,d>0?-7.4:-3.4,d);arrow(u,-15.6,d)}
 }
 stop(lanes.exit,-1.1-2.4)
 for(const v of lanes.rear){for(const u of [-54,-28,-19])arrow(u,v,u<lanes.exit?1:-1,true);arrow(lanes.entrySouth,v+8.2,-1);arrow(lanes.exit,v+8.2,1)}
 for(const u of [-54,-28,-19])arrow(u,lanes.front,u<lanes.exit?1:-1,true)
 for(const u of [-56,-33,-20,-4])arrow(u,lanes.back,-1,true)
 garageBays.forEach(([u,n,v0,v1],k)=>{
  for(let j=0;j<=n;j++)line(u+j*pitch-.045,v0,.09,v1-v0,0xd9d5c8)
  // Beside the hall stay the two short bays for the disabled free. Bumpers keep off the rear stair wall.
  if(v1-v0<4.6)for(const j of [0,1])if(v0>-17)batch.mark.push(...[[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]].map(([p,q])=>[u+pitch*(j+p)+(p?-.13:.13),v0+.15+q*(v1-v0-.3),.163,0x2b62a8]))
  for(let j=0;j<n;j++)if(v1-v0>4.6&&(k*5+j*3)%(v0<-33?11:7)<2){
   const s=u+pitch*(j+.5)
   let v=(v0+v1)/2
   if(v0===-32.8)v+=.19
   else if(v0===-37.75)v-=.19
   else if(v0===-49.15&&s>stair[0])v+=.27
   cars.push([...pos(s,v),angle+((k+j)%2?Math.PI:0)])
  }
 })
 // Delivery lane along the south side: dashes and two arrows towards the street.
 for(let j=0;j<11;j++)line(-94.6,-34+j*4.2,.1,1.7)
 arrow(-96.4,-7.6);arrow(-92.6,-5)
 // Right-hand traffic. Leave gaps at both parking aisles and the pump turn.
 // The inbound stop protects the crossing beside the umbrellas, while
 // drivers heading out yield to I ulica at the outer lip of the apron.
 {
  const end=forecourtEdge(5.25)-3.4
  for(const u of [3.55,11.3])for(const [v,l] of [[10,7.8],[24.4,9.7],[40,forecourtEdge(u)-43.4]])line(u,v,.12,l)
  for(let v=10;v<36;v+=3.5)line(7.39,v,.12,1.75)
  line(7.39,38,.12,end-38)
  arrow(9.4,32,-1);arrow(9.4,42,-1);arrow(5.42,25);arrow(5.42,37)
  stop(9.4,25.4,-1)
  line(3.7,end,3.6,.32)
  for(let j=0;j<6;j++){
   const u=3.96+j*.58
   poly([[u-.21,end-.45],[u+.21,end-.45],[u,end-1.18]])
  }
  // Painted lead-in to the south garage bay, no raised separator.
  for(const u of [-13.2,-8.55])for(let j=0;j<4;j++)line(u,9.5+2.9*j,.11,1.5)
  arrow(lanes.entrySouth,17,-1)
 }
 // South bays seen from the fork at 22:44 and from the drone.
 for(let j=0;j<=10;j++){
  const u=-91.6+j*2.68
  line(u,30.8,.096,5.14)
  if(j===10)break
  line(u,35.86,2.68,.088)
  if(![2,8].includes(j))cars.push([...pos(u+1.34,33.37),angle+(j%3?Math.PI:0)])
 }
 // Lower pedestrian connection along the facade, leaving the approach open.
 surface('path',-89.6,-61.75,17.41,20.02,.281,0xffffff)
 for(let j=0;j<9;j++)line(-61.2,20.75+.76*j,2.41,.357)
 if(oldDeck){
  batch.asphalt.length=0
  for(const panel of oldOpenings)
   surface('asphalt',...panel,.152,0xdcc8a4)
  render('asphalt',0xffffff,'asphalt_02','road')
 }else{
  render('asphalt',0xffffff,'asphalt_02','road')
  render('path',0xffffff,'concrete_pavers_02','paved')
  render('mark',0xffffff,'','stripe')
 }
 function level(x,z){
  if(x>-500)return municipal.height(x,z)
  if(!paved(x,z))return 0
  const [u,v]=toLocal(x,z)
  if(u>=-89.6&&u<=-61.75&&v>=17.41&&v<=20.02)return .281
  if(u<open[0]&&v>=22){const s=onSheet(u,v);if(s)return s[4]?s[4](u,v):.152}
  return v>0&&v<3.86&&shopWalk.some(([a,b])=>u>a&&u<b)?.281:asphaltAt(u,v)
 }
 // Car park fittings from the kit (m18): lamp posts along the shop side and trolley shelters at the row ends.
 try{
  if(kit){
   const lamps=[],shelters=[]
   for(const [u,v,power=1] of masts){const [x,z]=pos(u,v);if(paved(x,z)){lamps.push([x,ground(x,z)+level(x,z),z,-angle,1]);addFixture(scene,{x,y:ground(x,z)+7.6,z},0xffe3b4,13,9);addPost(scene,{x,y:ground(x,z)+7.6,z},7.5,power)}}
   for(const [u,v] of [[58.3,9]]){const [x,z]=pos(u,v);if(paved(x,z))shelters.push([x,ground(x,z)+level(x,z),z,-angle,1])}
   // Umbrella café between the two car rows: cream parasols, tables and chairs on the asphalt.
   const seat={cafe_parasol_cream:[],cafe_table_round:[],cafe_chair_alu:[]}
   for(let i=0;i<4;i++)for(let j=0;j<2;j++){
    const u=19.6+i*2.9,v=8.8+j*2.7,put=(name,u,v,yaw)=>{const [x,z]=pos(u,v);seat[name].push([x,ground(x,z)+.152,z,yaw,1])}
    if((i+j)%2===0)put('cafe_parasol_cream',u,v+.1,-angle)
    put('cafe_table_round',u,v-.35,-angle)
    for(let k=0;k<3;k++){const t=k*2.09+i;put('cafe_chair_alu',u+Math.cos(t)*.78,v-.35+Math.sin(t)*.78,-angle-t+Math.PI/2)}
   }
   for(const name in seat)if(kit.has(name))scene.add(kit.field(name,seat[name],{near:name==='cafe_parasol_cream'?[60,160]:[35,90],far:name==='cafe_parasol_cream'?320:130}).group)
   if(kit.has('retail_lamp_post'))scene.add(kit.field('retail_lamp_post',lamps,{near:[80,200],far:420}).group)
   if(kit.has('retail_trolley_shelter'))scene.add(kit.field('retail_trolley_shelter',shelters,{near:[60,160],far:300}).group)
  }
 }catch(e){console.error('[m18]',e)}
 return {paved,level,cars,municipal,gateBlocked:municipal.gateBlocked,centre,headroom:centre.headroom}
}
