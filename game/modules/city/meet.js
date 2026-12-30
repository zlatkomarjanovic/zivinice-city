import {vehicle} from './vehicle.js'
import {useKit} from './car-kit.js'
import {useFleet,hasFleet,fleetCar} from './fleet.js'
import {meet,presence} from './day-plan.js'
import {angle,toWorld as pos,DRIFT,MEET} from './bingo-levels.js'
import {grassMask} from './nature.js'
import {driveSheet} from './kerb-cars.js'

const {hypot,cos,sin,atan2,PI}=Math
// Dipped beams on the asphalt in front of a car, in the frame of the car (front is -z). The street
// materials know the lamps of the town only, so the light on the ground is a sheet of its own.
export function beamSheet(reach=15){
 const position=[],color=[],index=[],W=12,N=18
 for(let j=0;j<=N;j++)for(let i=0;i<=W;i++){
  const d=(j/N)**1.5*reach,z=-2.05-d,x=(i/W-.5)*(3.4+d*.62)
  let k=0
  for(const s of [-.64,.64])k+=Math.exp(-(((x-s*(1+d*.05))/(.55+d*.17))**2))
  k*=Math.min(1,d/1.1)*Math.exp(-d/6.2)*(1-(d/reach)**3)*(1-Math.min(1,Math.abs(i/W-.5)*2)**6)
  position.push(x,.03,z);color.push(k,k*.93,k*.8)
  if(i<W&&j<N){const a=j*(W+1)+i;index.push(a,a+1,a+W+2,a,a+W+2,a+W+1)}
 }
 return {position,color,index}
}
// The first eight entries are indexed by position in life.js. Later entries
// are used for traffic and the council parking mix.
const roster=[['golf2',0x912526],['passat',0x698295],['golf6',0x405159],['golf7',0xe8e7e4],
 ['x1',0x315878],['q5',0x9fa7ab],['x6',0x242833],['tiguan',0xd0c7b4],
 ['golf4',0x2b4a3c],['octavia',0xb9bdc0],['merc',0x1f2328],['clio',0xc8c3b4],['astra',0x6d1f26],['van',0xe6e4de],['truck',0xd8d6cc],['bus',0xb9322d]]
export function motorPool({T,scene,ground,tex={},kit,facts,tileFacades,leaves},lanes,network,mall){
 if(kit)useKit(kit)
 const apron=[]
 // With the cooked fleet asset every level of every model is one instanced
 // draw (fleet.js). The merged single cars remain for the offline tools.
 const pooled=useFleet(kit),make=(n,c)=>pooled&&hasFleet(n)?fleetCar(n,c):vehicle(T,n,c)
 const parked=[],cars=roster.map(([n,c])=>make(n,c)),farCars=pooled?null:roster.map(([n,c])=>vehicle(T,n,c,true))
 // Middle level of detail for the 35 to 95 m band, read by traffic.js.
 if(!pooled)cars.mid=roster.map(([n,c])=>vehicle(T,n,c,false,1))
 if(kit){
  // Finished cars join the in-game library; the raw paint-less assets stay out of it.
  for(let i=kit.entries.length-1;i>=0;i--)if(kit.entries[i].id.startsWith('car_'))kit.entries.splice(i,1)
  for(const [n,c] of roster.slice(8))kit.register({id:'vehicle_'+n,title:{golf4:'VW Golf IV R32',octavia:'Škoda Octavia',merc:'Mercedes-Benz E (W212)',clio:'Renault Clio',astra:'Opel Astra GTC',van:'Fiat Ducato',truck:'Kamion',bus:'Gradski autobus'}[n],group:'Vozila',status:'estimated',build:()=>vehicle(T,n,c)})
 }
 const line=[['e46',0x274b72],['golf4',0x16233b],['e34',0x7c1218],['bmw4',0xd9dad6],['golf2',0x14523e]].map(([n,c],i)=>pooled&&hasFleet(n)?[n,c]:[['italia',0xc11115],['huracan',0xf59019],['q8',0x404652],['x6',0x172739],['golf2',0x14523e]][i])
 for(const [j,[model,col]] of line.entries()){
  const pair=pos(MEET.u+MEET.step*j,MEET.v)
  parked.push([make(model,col),...pair,angle+PI+.18])
 }
 // Some of the owners leave their lamps on. The sheet of light belongs to the car and goes with it.
 const beamGeometry=new T.BufferGeometry(),beamData=beamSheet()
 beamGeometry.setAttribute('position',new T.Float32BufferAttribute(beamData.position,3));beamGeometry.setAttribute('color',new T.Float32BufferAttribute(beamData.color,3));beamGeometry.setIndex(beamData.index)
 const beamMaterial=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,toneMapped:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
 const lit=[]
 const lampValue={value:0}
 function lamps(car){
  car.userData.lit=lampValue
  const beam=new T.Mesh(beamGeometry,beamMaterial);beam.name='Meet beams';beam.renderOrder=1;beam.visible=false;beam.userData.beam=true;car.add(beam)
  lit.push({beam,car})
 }
 for(const j of [0,2,3])try{lamps(parked[j][0])}catch(e){console.error('[meet] lamps',e)}
 let burning=-1
 function burn(night){
  if(Math.abs(night-burning)<.004)return
  burning=night;beamMaterial.opacity=.1*night;lampValue.value=Math.min(.98,night)
  for(const {beam,car} of lit){
   beam.visible=night>.02
   for(const m of [].concat(car.material||[]))if(m.userData?.single)m.userData.single.carState.value.z=Math.min(.98,night)
  }
 }
 const places=[]
 const view=(name,[x,z],[a,b],pitch)=>places.push([name,x,z,atan2(a-x,z-b),pitch])
 view('Bingo · Susret auta',pos(MEET.u+9.94,MEET.v+9.18),pos(MEET.u+5.94,MEET.v+.72),-.067)
 view('Bingo · Drift',pos(DRIFT.u-11.3,DRIFT.v-6.6),pos(DRIFT.u,DRIFT.v),.018)
 // Marked cars, roadside speed monitors and a light bar wired to the
 // enforcement loop. Keep patrol vehicles clear of the through lanes.
 const flash=[]
 for(const [j,[x,z,q,w]] of network.checks.entries()){
  const side=j%2?-1:1,d=side*(w/2+2.27)
  const X=x+cos(q)*d,Z=z+sin(q)*d
  // Asphalt lay-by follows the slope with tapered entries. Reserve the
  // shoulder only on the side of the patrol, then fade it into gravel.
  const pt=(k,h)=>{
   const lat=side*(w*.5-.07+h*(1-Math.max(0,Math.abs(k)-6)/4))
   const u=x+k*sin(q)+lat*cos(q),v=z-k*cos(q)+lat*sin(q)
   return [u,ground(u,v)+.149,v]
  }
  for(let k=-10;k<10;k++)for(let l=0;l<4;l++){
   const a=pt(k,l),b=pt(k+1,l),c=pt(k+1,l+1),e=pt(k,l+1)
   apron.push(...a,...b,...c,...c,...e,...a)
  }
  const cruiser=make('police',0xf4f4f2)
  parked.push([cruiser,X,Z,q+(side<0?PI:0)])
  const bars=[]
  for(const f of [-1,1]){
   const m=new T.Mesh(new T.BoxGeometry(.39,.082,.205),new T.MeshBasicMaterial({color:0x135cc4}))
   m.position.set(f*.36,1.568,.055);cruiser.add(m);bars.push(m)
  }
  flash.push({x,z,bars,cruiser})
  const a=X+sin(q)*5,b=Z-cos(q)*5,base=ground(a,b)
  for(const [width,h,depth,col,H] of [[.086,2.16,.086,0x838b91,1.05],[.445,.823,.352,0xe4e3d9,2.143],[.449,.276,.366,0x13191c,2.281]]){
   const part=new T.Mesh(new T.BoxGeometry(width,h,depth),new T.MeshStandardMaterial({color:col,metalness:.35,roughness:.47}))
   part.position.set(a,base+H,b);part.rotation.y=-q;part.castShadow=true;scene.add(part)
  }
  if(j===2)view('M-18 · Radar',[x-53*sin(q),z+53*cos(q)],[X,Z],.042)
 }
 const pad=new T.BufferGeometry(),uv=[]
 for(let j=0;j<apron.length;j+=3)uv.push(apron[j]/4,apron[j+2]/4)
 pad.setAttribute('position',new T.Float32BufferAttribute(apron,3))
 pad.setAttribute('uv',new T.Float32BufferAttribute(uv,2));pad.computeVertexNormals()
 const surface=new T.MeshStandardMaterial({color:0x777674,side:T.DoubleSide,roughness:.91,map:tex.asphalt_02||null})
 surface.userData.cityFinish='road'
 const bay=new T.Mesh(pad,surface);bay.receiveShadow=true;scene.add(bay)
 const {abs}=Math,{u:du,v:dv,a:da,b:db}=DRIFT,curve=t=>pos(du+da*cos(t),dv+db*sin(t))
 // Project the rubber tracks onto the actual sloping car park.
 const tracks=[],skid=new T.MeshBasicMaterial({color:0x19191b,transparent:true,opacity:.35,side:T.DoubleSide,depthWrite:false})
 for(const f of [-1,1])for(let j=0;j<132;j++){
  const left=j*2*PI/132,right=(j+1)*2*PI/132
  const p=(t,n)=>{
   const [x,z]=pos(du+(da+f*.86+n)*cos(t),dv+(db+f*.86+n)*sin(t))
   return [x,ground(x,z)+.168,z]
  }
  const a=p(left,-.099),b=p(right,-.099),d=p(left,.099),e=p(right,.099)
  tracks.push(...a,...d,...b,...d,...e,...b)
 }
 const ring=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(tracks,3))
 const marks=new T.Mesh(ring,skid);scene.add(marks)
 const drift=make(pooled&&hasFleet('e46')?'e46':'golf7',0x1866ab)
 const showcar={node:drift,x:0,z:0,yaw:0,vx:0,vz:0,width:.93,length:2.13,level:0,disabled:false}
 scene.add(drift);drift.castShadow=false
 try{lamps(drift)}catch(e){console.error('[meet] lamps',e)}
 const puff=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial({color:0xcdd0d0,transparent:true,opacity:.058,depthWrite:false}),16)
 puff.frustumCulled=false;scene.add(puff)
 const shadow=new T.Mesh(new T.CircleGeometry(1,20).rotateX(-PI/2),new T.MeshBasicMaterial({color:0x0b1015,transparent:true,opacity:.49,depthWrite:false}))
 shadow.scale.set(1.12,1,2.21);scene.add(shadow)
 let t=.46,rate=0,clock=0,share=0
 // One drifting car, only while the meet is on (day-plan.js). It is not there by day.
 // The first call decides at once, later it comes and goes while nobody looks at the place.
 const here=presence(1)
 function evening(dt,hour,night,seen=()=>false){
  share=meet(hour,night)
  here.step(dt,hour,share,()=>seen(showcar.x,showcar.z),(i,on)=>{rate=0;showcar.disabled=!on})
 }
 // A traffic car in front of the boom of the council lot: life.js leaves its place here.
 const pool={guest:null,competing:false};let yielded=false
 const dummy=new T.Object3D(),centre=pos(du,dv)
 function tick(dt,px,pz,alt,night,driving=false){
  if(pool.guest)mall?.municipal?.tick(0,...pool.guest,true)
  pool.guest=null
  mall?.municipal?.tick(dt,px,pz,driving)
  clock+=dt;burn(night||0)
  for(const {x,z,bars,cruiser} of flash){
   const near=hypot(px-x,pz-z)<76&&cruiser.visible
   for(const [i,m] of bars.entries())m.material.color.setHex(near&&((clock*7|0)+i)%2===1?(night>.3?0x649aff:0x3394ff):0x0e3683)
  }
  const visible=abs(px-centre[0])<235&&abs(pz-centre[1])<235&&alt<150
  marks.visible=visible
  // After a reset of the game an absent car stays absent.
  if(pool.competing&&!showcar.disabled){showcar.disabled=true;yielded=true;rate=0}
  if(yielded&&!pool.competing&&hypot(px-centre[0],pz-centre[1])>16){
   yielded=false;showcar.disabled=!here.on[0]
  }
  if(!here.on[0]||yielded)showcar.disabled=true
  drift.visible=puff.visible=shadow.visible=visible&&!showcar.disabled
  if(!drift.visible)return
  const [a,b]=curve(t+.47),approach=hypot(px-a,pz-b)
  // It rolls to a stop when the meet is over and somebody still looks on.
  const goal=share>=.5?Math.min(1,Math.max(0,(approach-4.85)/4)):0
  rate+=(goal-rate)*(1-Math.exp(-dt*(goal<rate?11:1.6)))
  if(rate<.002&&!goal)rate=0
  const omega=rate*6.7/hypot(da*sin(t),db*cos(t))
  t+=omega*dt
  const [x,z]=curve(t),[u,v]=curve(t+.005)
  const yaw=atan2(u-x,z-v)+.48*rate
  showcar.speed=6.7*rate;Object.assign(showcar,{x,z,yaw,vx:(u-x)*200*omega,vz:(v-z)*200*omega})
  const y=ground(x,z)+mall.level(x,z)
  drift.position.set(x,y,z);drift.rotation.set(.008,-yaw,.043*rate,'YXZ')
  shadow.position.set(x,y+.013,z);shadow.rotation.y=-yaw
  puff.visible=rate>.15&&alt<32&&approach<70
  if(!puff.visible)return
  puff.material.opacity=.057*rate*(1-.78*night)
  for(let i=0;i<16;i++){
   const phase=(clock*1.55+i/16)%1,at=t-phase*.694
   const [A,B]=curve(at),side=i%2?1:-1
   const dir=yaw+phase*.74
   dummy.position.set(A-1.85*sin(dir)+side*.75*cos(dir),y+.17+phase*.51,B+1.85*cos(dir)+side*.75*sin(dir))
   dummy.scale.setScalar(.14+.47*phase);dummy.updateMatrix();puff.setMatrixAt(i,dummy.matrix)
  }
  puff.instanceMatrix.needsUpdate=true
 }
 tick(0,...centre,1,0)
 // Short paved ways for the cars that stand in front of houses (kerb-cars.js).
 function pave(list){
  if(!list?.length)return null
  const s=driveSheet(list,ground),g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(s.position,3));g.setAttribute('uv',new T.Float32BufferAttribute(s.uv,2));g.computeVertexNormals()
  const mesh=new T.Mesh(g,surface);mesh.name='Kerb drives';mesh.receiveShadow=true;mesh.userData.live=true
  // The static apron is already in the tiles. Parking choices can change
  // its live mask and vertex count, defeating name-and-bounds matching.
  if(!tileFacades||!facts?.rest?.meet?.includes('wovn96.n3189q')||!leaves?.('meet','prilazi kućama su u pločicama'))scene.add(mesh)
  // Grass, ground contacts and shoes share the exact triangulated outline,
  // even after the car leaves and an empty paved bay remains.
  scene.userData.driveMask=grassMask([[mesh]],{paved:surface})
  scene.userData.renewDrives?.()
  return mesh
 }
 // Do not route through traffic through the controlled parking aisle.
 // Retain indices for the map's one-way rules and speed limits.
 if(mall?.municipal)lanes=lanes.map(way=>mall.municipal.service(way)?['parking',...way.slice(1)]:way)
 return Object.assign(pool,{cars,farCars,parked,meetCars:line.length,lanes,tick,evening,pave,places,showcar,pooled})
}
