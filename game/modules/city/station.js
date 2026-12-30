import {coveredStation} from './engine/rail-plan.js'
import {inTurns} from './engine/in-turns.js'
import {stationKit} from './station-kit.js'
import {stationHouse,MAIN,LOW,ARCADE,PORCH,WALK,BENCHES} from './station-house.js'
import {stationYard,yardHeight,ballastTone,STORE,SHED,POLES,PILES,WAGON} from './station-yard.js'
import {railHead,railDip,trainUnit,showLevel,CONSIST,crossingKit} from './train-model.js'
import {stationTown,townHeight,solids,CARS,TOWN} from './station-town.js'
// ŽFBiH, Živinice. OSM metres X east / Z south. See STATION.md.
const STATION=944846880, angle=Math.atan2(-19.32,-21.38),c=Math.cos(angle),s=Math.sin(angle)
const world=(u,v)=>[-66.15+c*u+s*v,231.94+s*u-c*v]
const local=(x,z)=>[(x+66.15)*c+(z-231.94)*s,(x+66.15)*s-(z-231.94)*c]
const {sin,cos,PI,hypot,abs,min,max}=Math
const clamp=(x,a,b)=>min(b,max(a,x))
function inside(u,v,pad=0){
 return u>=-14.53-pad&&u<=14.5+pad&&v<=pad&&v>=-9.02-pad||
   u>=-14.53-pad&&u<=-3.31+pad&&v<=pad&&v>=-21.36-pad
}
// Before 23 December 2026 the track side was an invented platform 85 m long and .39 m
// high with a steel canopy. The owner's film shows none of it. Old height, for the record:
export const OLD_PLATFORM={u:[-40.1,45.4],v:[-.08,5.48],height:.39}
// Outline of what a walker cannot enter. The film shows deeper eaves and walls on the
// town side of the low wing than the map, and an arcade that is open towards the track.
const OUTLINE=[[MAIN.w0,MAIN.v0],[MAIN.w1,MAIN.v0],[MAIN.w1,LOW.v0],[LOW.w1,LOW.v0],[LOW.w1,LOW.v1],[ARCADE.to,LOW.v1],[ARCADE.to,ARCADE.back],
 [ARCADE.from,ARCADE.back],[ARCADE.from,LOW.v1],[PORCH.to,LOW.v1],[PORCH.to,PORCH.back],[MAIN.w0+.32,PORCH.back],[MAIN.w0+.32,MAIN.v1],[MAIN.w0,MAIN.v1]]
export function prepareStation(D,housingData={},corridorData={}){
 for(const own of [STATION,STORE,SHED]){
  const id=D.blocks.findIndex(q=>q[1]===own)
  if(id<0)continue
  for(const k of ['links','doors'])if(housingData[k])housingData[k]=housingData[k].filter(q=>q[0]!==id)
  if(corridorData.facades)corridorData.facades=corridorData.facades.filter(q=>q[0]!==id)
  if(own===STATION)D.blocks[id][0]=OUTLINE.map(q=>world(...q))
 }
 for(const item of corridorData.major||[])if(item.osm==='way/'+STATION){
  item.model='existing landmark'
  item.view=[...world(-10.6,-46.9),angle]
 }
}
// Retire only the old mass within the two wings. Keep every block index stable.
function retire({chunks=[],mats={}}){
 const worn=[]
 const allowed=new Set(['flat','white','pink','blue','cream','apricot','ivory','metal','wood','glass','vitrine','tile','sand','workshop','hall','rust'].map(k=>mats[k]))
 for(const [mesh,b] of chunks){
  // The mapped footpath ran as a pale strip through the car park. The paving of the bus
  // station and the way over the tracks were bright white: they come back as asphalt and gravel.
  const foot=mesh.material===mats.path
  if(!foot&&!allowed.has(mesh.material)||hypot(b.center.x+66.15,b.center.z-231.94)>b.radius+(foot?110:66))continue
  const p=mesh.geometry.attributes.position,a=p.array
  let changed=false
  for(let i=0;i<a.length;i+=9){
   const x=(a[i]+a[i+3]+a[i+6])/3,z=(a[i+2]+a[i+5]+a[i+8])/3
   const [u,v]=local(x,z)
   // The mapped path under the ramp of the footbridge.
   if(foot&&x<-84&&x>-97&&z>270.5&&z<283&&abs((x+94.6)*.637+(z-280.1)*.771)<2);
   else if(foot&&u>-30&&u<105&&v>-72&&v<56&&!townHeight(u,v)&&!(u>-27&&u<-14&&v<.4))worn.push([0,3,6].map(k=>local(a[i+k],a[i+2+k])))
   else if(foot?!(u>-30&&u<105&&v<.4&&v>-72):!inside(u,v,1.32)&&!(u>17.9&&u<33&&v>-18.3&&v<-3.5)&&!(u>48.4&&u<63.7&&v>-6.6&&v<5.8))continue
   a.copyWithin(i+3,i,i+3);a.copyWithin(i+6,i,i+3);changed=true
  }
  if(changed)p.needsUpdate=true
 }
 return worn
}

// Match both ends of each mapped way. A missing connection must never
// become an invented straight segment through the surrounding blocks.
function railLine(D,ground,span){
 const links=[[-2439.7,-3000],[-1680.4,-2302.73],[-1655.92,-2269.68],[207.87,507.08],[393.06,824.32],
 [485.58,996.08],[504.26,1019.47],[584.9,1095.62],[624.92,1124.28],[921.95,1193.53],[930.96,1193.3],
 [1108.89,1144.08],[1138.94,1127.87],[1276.51,1041.88],[1799.19,880.04],[4000,1984.248]]
 const close=(a,b)=>hypot(a[0]-b[0],a[1]-b[1])<.02
 const lines=D.roads.filter(q=>q[0]==='rail').map(q=>q[2]),path=[]
 for(let i=1;i<links.length;i++){
  const a=links[i-1],b=links[i]
  const edge=lines.find(q=>close(q[0],a)&&close(q.at(-1),b)||close(q[0],b)&&close(q.at(-1),a))
  if(!edge)return null
  const q=close(edge[0],a)?edge:edge.slice().reverse()
  path.push(...q.slice(i===1?0:1))
 }
 const edges=[]
 let total=0,stationDistance=0
 const gates=[]
 const roadSegments=[]
 for(const [kind,w,path,,bridge] of D.roads)if(kind==='road'&&!bridge){
  for(let j=1;j<path.length;j++){
   const [u,v]=path[j-1],[x,z]=path[j],l=hypot(u-x,v-z)
   if(l>.01)roadSegments.push({u,v,w,l,x:(x-u)/l,z:(z-v)/l})
  }
 }
 for(let i=1;i<path.length;i++){
  const [x,z]=path[i-1],[a,b]=path[i],l=hypot(a-x,b-z)
  if(l<.01)continue
  const dx=(a-x)/l,dz=(b-z)/l
  if(close([x,z],[-76.41,240.31]))stationDistance=total
  const edge={x,z,l,dx,dz,at:total}
  edges.push(edge)
  // At-grade roads only. Reject bridge intersections via their active deck.
  for(const r of roadSegments){
   const det=dx*r.z-dz*r.x
   if(abs(det)<.22)continue
   const p=((r.u-x)*r.z-(r.v-z)*r.x)/det,q=((r.u-x)*dz-(r.v-z)*dx)/det
   if(p<-.001||p>l+.001||q<-.001||q>r.l+.001)continue
   const X=x+p*dx,Z=z+p*dz
   if(span.height(X,Z)-(span.grade?.(X,Z)||0)>.25||gates.some(o=>abs(o.d-total-p)<1))continue
   gates.push({x:X,z:Z,d:total+p,w:r.w,ux:r.x,uz:r.z,dx,dz,det})
  }
  total+=l
 }
 const dip=railDip(gates)
 D.railDip=dip
 function sample(d,out){
  let i=0,j=edges.length
  while(j-i>1){
   const k=(i+j)>>1
   if(edges[k].at>d)j=k
   else i=k
  }
  const e=edges[i],t=d-e.at
  out.x=e.x+t*e.dx;out.z=e.z+t*e.dz
  // The origin of every model is the head of the rail (rail.js, bridges.js).
  const lift=span.height(out.x,out.z)
  out.y=ground(out.x,out.z)+lift+railHead(lift,dip(out.x,out.z))
  return out
 }
 return {sample,total,gates,stationDistance}
}

export function station(city,span){return inTurns(city,stationSteps(city,span))}
export function* stationSteps(city,span){
 const {T,D,scene,ground}=city
 const worn=retire(city)
 yield
 const line=railLine(D,ground,span)
 const white=0xe5e5dd,ink=0x2b3537,iron=0x495254,steel=0xaeb6b4,stone=0xa49b89
 const blue=0x164377,yellow=0xe2b637,red=0xaf3031,black=0x242423
 const solid=new T.MeshStandardMaterial({roughness:.77,envMapIntensity:.51})
 const metal=new T.MeshStandardMaterial({roughness:.476,metalness:.63,envMapIntensity:.67})
 const panes=new T.MeshStandardMaterial({roughness:.181,metalness:.56,envMapIntensity:1.25})
 solid.userData.cityFinish='masonry';metal.userData.cityFinish='metal';panes.userData.cityFinish='shopGlass'
 const glow=new T.MeshBasicMaterial({toneMapped:false})
 const tex=city.tex||{}
 const platform=new T.MeshStandardMaterial({
  map:tex.concrete_pavers_02||null,normalMap:tex.concrete_pavers_02_nor||null,
  roughnessMap:tex.concrete_pavers_02_rough||null,roughness:.94,
  normalScale:new T.Vector2(.55,.55),envMapIntensity:.44
 })
 platform.userData.cityFinish='paved'
 const block=new T.BoxGeometry(),drum=new T.CylinderGeometry(.5,.5,1,16)
 const heap=new T.IcosahedronGeometry(.55,0)
 const tmp=new T.Object3D(),color=new T.Color()
 function builder(parent){
  const batches=new Map()
  function box(x,z,y,w,d,h,tone,k='wall',r=0,lean=0,roll=0){
   tmp.position.set(x,y+h*.5,z)
   tmp.scale.set(w,h,d);tmp.rotation.set(lean,r,roll,'YXZ');tmp.updateMatrix()
   if(!batches.has(k))batches.set(k,[])
   batches.get(k).push([tmp.matrix.clone(),tone])
  }
  box.flush=()=>{
   for(const [k,list] of batches){
    const mat={metal,wheel:metal,tube:metal,glass:panes,lit:glow,paving:platform}[k]||solid
    const geo=k==='wheel'||k==='tube'?drum:k==='coal'||k==='flower'?heap:block
    const m=new T.InstancedMesh(geo,mat,list.length)
    for(let i=0;i<list.length;i++){
     m.setMatrixAt(i,list[i][0]);m.setColorAt(i,color.setHex(list[i][1]))
    }
    m.name=parent.name+' '+k
    m.castShadow=k==='wall';m.receiveShadow=k!=='lit'
    m.computeBoundingSphere()
    parent.add(m)
   }
   batches.clear()
  }
  return box
 }
 const lettering=new Map()
 function sign(root,name,x,z,y,w,h,r=0){
  if(!lettering.has(name)){
   const el=document.createElement('canvas');el.width=1024;el.height=192
   const p=el.getContext('2d')
   p.fillStyle='#12375f';p.fillRect(0,0,1024,192)
   p.strokeStyle='#edf3f1';p.lineWidth=5;p.strokeRect(11,11,1002,170)
   p.fillStyle='#f4f3e7';p.textAlign='center';p.textBaseline='middle';p.font='700 133px Arial'
   p.fillText(name,512,105,955)
   const map=new T.CanvasTexture(el)
   map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
   lettering.set(name,new T.MeshStandardMaterial({map,roughness:.57,emissiveMap:map,emissive:0x757575}))
  }
  const plate=new T.Mesh(new T.PlaneGeometry(w,h),lettering.get(name))
  plate.name=name;plate.position.set(x,y,z);plate.rotation.y=r;root.add(plate)
 }

 yield
 // In this frame the trackside wall is z=0. The recess follows the
 // original return at vertex 3 of OpenStreetMap way 944846880.
 const house=new T.Group(),X=-66.15,Z=231.94,H=ground(X,Z)
 house.name='Željeznička stanica Živinice'
 house.position.set(X,H,Z);house.rotation.y=-angle
 scene.add(house)
 const put=builder(house)
 const g=(u,v)=>ground(...world(u,v))-H
 // Object frame uses right-handed Z, opposite the platform coordinate v.
 const b=(u,v,y,w,d,h,t,k,r=0,lean=0,roll=0)=>put(u,-v,y,w,d,h,t,k,r,lean,roll)
 // The building and the yard on the track side come from the film (station-house.js,
 // station-yard.js). The town side comes from Street View and the satellite (station-town.js).
 const shell=stationKit(city,house,'Stanična zgrada'),yard=stationKit(city,house,'Stanično dvorište')
 const cooked=coveredStation(city,worn)
 if(city.stationSamples)city.stationSamples.worn=worn
 if(!cooked){stationHouse(shell,g);shell.commit()}
 const town=stationKit(city,house,'Stanica, strana prema gradu')
 if(!cooked){
  try{stationTown(town,g,worn)}catch(e){console.error('[station]',e)}
  town.commit()
 }
 for(const [u,v,r] of solids())D.circles.push([...world(u,v),r])
 const cars=CARS.map(([u,v,a,b])=>[...world(u,v),Math.atan2(c*a+s*b,c*b-s*a)])
 const stock=stationYard(city,yard,g,{ground,world,place:local,angle,scene,cooked})
 D.ballast=(x,z)=>ballastTone(...local(x,z))
 yield
 // Grass blades and shoes read paved triangles from the chunks; this copy is never drawn.
 stock.bed.push(...TOWN.flatMap(([p])=>p.slice(2).map((q,j)=>[p[0],p[j+1],q,q])))
 if(stock.bed.length){
  const q=stock.bed.flatMap(q=>[0,1,2,0,2,3].flatMap(k=>{const [x,z]=world(...q[k]);return [x,ground(x,z)+.045,z]})),h=new T.BufferGeometry()
  h.setAttribute('position',new T.Float32BufferAttribute(q,3));h.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(q.length/3*2),2))
  h.computeVertexNormals();h.computeBoundingSphere()
  const copy=new T.Mesh(h,city.mats?.path);copy.name='Tucanik, hodna ploha';copy.visible=false;copy.userData.replaced=true
  city.chunks?.push([copy,h.boundingSphere,false])
 }
 for(const u of ARCADE.pillars)D.circles.push([...world(u,LOW.v1-.235),.27])
 for(const u of BENCHES)D.circles.push([...world(u,-.72),.42])
 for(const [u,v,q] of POLES)D.circles.push([...world(u,v),q+.04])
 for(const [u,v,w,d] of PILES)for(const k of [-1,1])D.circles.push([...world(u+k*w*.25,v),min(w,d)*.42])
 // The generic dressing of houses (homes-dress.js) would put brick, shutters and garden
 // beds over the surveyed walls. Its test takes the middle of an outline.
 const others=city.excludeHouse
 city.excludeHouse=(x,z)=>{
  const [u,v]=local(x,z)
  return u>-14&&u<64&&v>-24&&v<7||!!others?.(x,z)
 }
 function height(x,z){
  if(abs(x-X)>96||abs(z-Z)>96)return 0
  const [u,v]=local(x,z)
  // Level floors of the arcade and the porch, the walk before them, then the yard.
  if(v>=PORCH.back&&v<=-1.03&&u>=MAIN.w0&&u<=PORCH.to)return PORCH.floor-g(u,v)
  if(v>=ARCADE.back&&v<=-1.03&&u>=PORCH.to&&u<=LOW.w1)return ARCADE.floor-g(u,v)
  if(u>=WALK[0]&&u<=WALK[1]&&v>=WALK[2]&&v<=WALK[3])return WALK[4]
  const town=townHeight(u,v)
  if(town)return town
  return yardHeight(u,v)
 }
 const crossing=v=>-17.82+(v-5.48)*.135
 for(let j=0;j<109;j++){
  const v=5.48+(j+.5)*.22,u=crossing(v)
  b(u,v,g(u,v)-.023,2.554,.211,.147,j%3?0x766854:0x867962,'detail',-.134)
 }
 for(const v of [5.13,29.89]){
  const u=crossing(v)-1.574,y=g(u,v)
  b(u,v,y,.091,.091,2.468,steel,'metal')
  for(const k of [-1,1]){
   b(u,v,y+2.274,1.377,.072,.141,white,'detail',0,0,k*.612)
   for(const l of [-1,1])b(u+.476*l,v,y+2.274+.332*l*k,.225,.083,.142,red,'detail',0,0,k*.612)
  }
  D.circles.push([...world(u,v),.111])
 }
 for(const side of [-1,1]){
  const x=side*32,v=10.303,y=g(x,v)
  b(x,v,y-.11,.589,.634,.605,stone)
  b(x,v,y+.478,.181,.181,4.654,steel,'tube')
  b(x,v,y+3.824,.365,.652,1.793,black)
  for(let i=0;i<3;i++){
   const h=y+4.024+i*.489
   b(x-.234*side,v,h,.314,.273,.15,i===0?0x9ebb79:0x343639,i===0?'lit':'tube',0,0,PI/2)
   b(x-.345*side,v,h+.248,.389,.413,.047,iron)
  }
  for(let i=0;i<12;i++)b(x+.265*side,v,y+.645+i*.293,.054,.41,.059,iron)
  for(const k of [-1,1])b(x+.265*side,v+.186*k,y+.5,.043,.047,3.611,iron)
  D.circles.push([...world(x,v),.287])
 }
 put.flush()
 const gates=line?.gates||[]
 yield
 // Beside these the visitor sees the track from close by (rail.js adds screws and stones).
 D.railNear=[[-76.41,240.31,95],...gates.map(g=>[g.x,g.z,40])]
 const places=[]
 function place(name,x,z,tx,tz,pitch=.088){
  places.push([name,x,z,Math.atan2(tx-x,z-tz),pitch])
 }
 place('Željeznička stanica · ulaz',...world(-17.4,-30.6),...world(-8.9,-21),.17)
 place('Željeznička · prilaz',...world(-12.2,-52.4),...world(-9.4,-21),.1)
 place('Peron · Živinice',...world(20.6,2.1),...world(-3,-1.4),.05)
 for(const gate of gates){
  const {x,z,w,ux,uz,dx,dz}=gate
  const root=new T.Group()
  root.name='Pružni prijelaz'
  root.position.set(x,ground(x,z),z);root.rotation.y=-Math.atan2(uz,ux)
  const q=builder(root),armLength=w*.56+.46
  gate.root=root;gate.arms=[];gate.lights=[]
  gate.offset=max(6.8,(w*.5+3.14)/abs(gate.det))
  const yaw=Math.atan2(dx*uz-dz*ux,dx*ux+dz*uz)
  // Inset steel through the road cut where the ballast renderer stops.
  for(const k of [-1,1]){
   const offset=k*.72
   q(sin(yaw)*offset,cos(yaw)*offset,.141,.984*(w+2.4)/abs(gate.det),.074,.036,0x98928a,'metal',yaw)
  }
  const kit=crossingKit(city,gate,root,q,yaw,ground)
  for(const k of [-1,1]){
   const a=-k*gate.offset,t=k*(w*.5+.536),px=x+a*ux-t*uz,pz=z+a*uz+t*ux
   const y=(span.surface?.(px,pz,0)??ground(px,pz))-root.position.y
   if(kit)kit.post(k,a,t,y)
   else{
    q(a,t,y-.125,.771,.603,.326,stone)
    q(a,t,y+.198,.571,.466,.945,0x61686b)
    q(a,t,y+.846,.575,.47,.165,yellow)
    q(a+.46*k,t,y+.108,.092,.092,3.11,iron,'tube')
    q(a+.46*k,t,y+1.897,.137,1.124,.556,black)
    for(const j of [-1,1]){
     q(a+.373*k,t,y+2.866,.089,1.391,.144,white,'wall',0,j*.522)
     for(const l of [-1,1])q(a+.359*k,t+l*.484,y+2.851-j*l*.279,.116,.244,.168,red,'wall',0,j*.522)
    }
   }
   const pivot=new T.Group(),stick=builder(pivot)
   pivot.position.set(a,y+1.173,t);root.add(pivot)
   stick(0,-k*armLength*.5,-.05,.05,armLength,.1,white)
   for(let j=.42;j<armLength-.2;j+=.8)stick(0,-k*(j+.2),-.053,.056,.4,.106,red)
   stick(0,-k*(armLength-.06),.05,.06,.09,.07,red)
   for(const l of [-1,1]){
    stick(l*.075,k*.3,-.03,.018,.86,.07,iron,'metal')
    stick(l*.075,k*.66,-.17,.07,.2,.34,iron)
   }
   stick.flush();gate.arms.push([k,pivot])
   for(const j of [-1,1]){
    const light=new T.Mesh(new T.CircleGeometry(.18,14),new T.MeshBasicMaterial({color:0x481d1c,toneMapped:false}))
    light.position.set(a+.365*k,y+2.187,t+.254*j);light.rotation.y=-k*PI/2
    root.add(light);gate.lights.push([j,light])
   }
  }
  kit?.house()
  q.flush()
  scene.add(root)
  if(abs(x+620.56)<1){
   place('Pružni prijelaz · Oskova',x+ux*17-uz*4.43,z+uz*17+ux*4.43,x,z)
  }
 }
 yield
 // Reuse the locomotive and wagon geometry across the whole line.
 // The local car axis +X points down the track, wheels sit at +/-0.72 m.
 const pine=0x235443,emerald=0x29604c,coal=0x28282a,orange=0xd8a839
 function unit(loco,paint){
  const root=new T.Group(),p=builder(root)
  root.name=loco?'ŽFBH 661':'Otvoreni teretni vagon'
  const half=loco?9.15:6.16,axle=loco?5.62:4.34
  p(0,0,.948,half*2,2.778,.341,ink)
  p(0,0,1.259,half*2,2.917,.157,loco?pine:paint)
  for(const k of [-1,1]){
   p(k*(half+.173),0,.817,.415,.36,.347,black)
   for(const j of [-1,1]){
    p(k*(half+.116),j*.966,.844,.294,.273,.287,black)
    p(k*(half+.273),j*.966,.81,.069,.393,.357,iron)
   }
   p(axle*k,0,.524,loco?4.365:2.951,2.047,.446,ink)
   for(const off of loco?[-1.681,0,1.681]:[-.893,.893]){
    for(const j of [-1,1]){
     // A cylinder's long axis is local Y before the quarter turn.
     p(axle*k+off,j*.723,.375,.903,.903,.154,black,'wheel',0,PI/2)
     p(axle*k+off,j*.815,.401,.84,.84,.101,steel,'wheel',0,PI/2)
     p(axle*k+off,j*.871,.405,.692,.692,.094,ink,'wheel',0,PI/2)
     p(axle*k+off,j*1.142,.327,.235,.038,.227,0x655848,'metal')
     p(axle*k+off,j*.993,.33,.354,.261,.292,0x4e4c48,'metal')
    }
   }
   for(const j of [-1,1]){
    p(axle*k,j*1.024,.517,loco?4.048:2.377,.13,.157,iron)
    for(const o of [-.468,.468])p(axle*k+o,j*1.078,.598,.194,.182,.268,steel,'tube')
   }
  }
  if(loco){
   p(0,0,.25,5.16,2.28,.783,0x323737)
   p(-2.308,0,1.399,12.189,1.821,2.576,pine)
   p(-2.308,0,3.956,12.201,1.902,.153,0x2b4338)
   p(4.995,0,1.398,2.646,2.714,2.789,emerald)
   p(5.046,0,4.183,2.953,2.933,.154,0x324439)
   p(7.245,0,1.393,2.153,1.78,1.344,pine)
   p(7.245,0,2.7,2.172,1.79,.111,ink)
   for(const j of [-1,1]){
    p(4.94,j*1.37,2.969,2.113,.072,.929,black)
    p(4.94,j*1.412,3.033,1.968,.055,.788,0x68848b,'glass')
    p(4.92,j*1.458,3.011,.065,.077,.861,ink)
    p(6.33,j*.628,3.001,.093,1.082,.892,black)
    p(6.381,j*.628,3.066,.054,.957,.756,0x647a83,'glass')
    p(4.969,j*1.371,2.037,2.64,.08,.217,yellow)
    p(-2.321,j*.925,2.038,12.151,.069,.221,yellow)
    p(7.248,j*.901,2.038,2.126,.073,.223,yellow)
    p(8.339,j*.295,2.231,.105,.336,.339,iron,'metal')
    p(8.402,j*.295,2.268,.077,.251,.254,0xfff3bd,'lit')
    p(6.391,j*.628,3.154,.022,.036,.633,black,'metal',0,-j*.44)
    p(6.423,j*.628,3.769,.039,.903,.04,black,'metal')
    p(8.783,j*1.32,1.316,.062,.051,.984,yellow,'metal')
    p(8.584,j*1.318,2.274,.439,.058,.063,yellow,'metal')
    p(8.984,j*.852,2.274,.061,.946,.063,yellow,'metal')
    p(8.984,j*.416,1.347,.067,.063,.981,yellow,'metal')
    p(-5.839,j*.939,1.868,3.328,.046,.092,0xdeac43)
    p(-2.243,j*.939,3.933,12.029,.054,.084,0xbb9d58)
    p(8.296,j*.434,2.026,.124,.861,.233,yellow)
    p(8.979,j*.897,.838,.218,.139,.159,0xf17041,'lit')
    p(-9.174,j*.907,.946,.099,.162,.154,red)
    p(-2.322,j*1.384,2.379,12.961,.041,.053,yellow,'metal')
    for(let i=0;i<15;i++){
     const x=-8.621+i*.908
     p(x,j*1.38,1.359,.037,.039,1.046,yellow,'metal')
     if(i<13)p(x+.348,j*.943,2.383,.031,.03,1.377,ink,'metal')
    }
    for(const u of [-6.782,-1.485,2.616]){
     p(u,j*.971,2.649,1.548,.047,.883,black)
     for(let n=0;n<7;n++)p(u,j*.997,2.724+n*.116,1.523,.04,.032,iron,'metal')
    }
    for(const k of [-1,1])for(let i=0;i<4;i++){
     p(k*8.614,j*1.207,.409+i*.262,.744,.447,.073,steel,'metal')
    }
    sign(root,'ŽFBH  661',4.973,j*1.397,2.58,1.914,.393,j===1?0:PI)
   }
   for(const x of [-6.834,-5.126,-3.423])p(x,0,4.076,1.318,1.318,.179,ink,'tube')
   p(-.31,0,4.081,.627,.722,.229,black)
  }else{
   for(const j of [-1,1]){
    p(0,j*1.342,1.399,12.274,.134,1.928,paint)
    p(0,j*1.344,3.29,12.407,.189,.127,0x654636)
    p(j*6.062,0,1.409,.136,2.611,1.946,paint)
    for(let k=-5;k<=5;k++)p(k*1.167,j*1.452,1.442,.105,.113,1.881,0x6f4838)
    p(0,j*1.459,1.467,12.206,.09,.127,0x623e2d)
    p(-3.97,j*1.451,1.846,1.466,.028,.574,0x463c36)
    for(let k=0;k<4;k++)p(-3.96,j*1.484,1.904+k*.105,1.195-.117*k,.028,.04,0xc1b39e)
   }
   p(0,0,2.837,11.983,2.599,.366,coal)
   for(let i=0;i<22;i++){
    p(-5.337+(i%8)*1.478,.68*sin(i*2.392),2.967,1.157,1.044,.54+.276*cos(i),i%2?0x303031:0x272729,'coal',i)
   }
  }
  p.flush()
  return {root,half,axle,levels:null}
 }
 yield
 // The modelled train of train-model.js; the boxes above stay for a build without the kit.
 const speed=11.84,templates=new Map()
 const template=kind=>{
  if(!templates.has(kind))templates.set(kind,trainUnit(city,kind)||unit(kind==='loco',kind==='long'?0x87523f:0x784a36))
  return templates.get(kind)
 }
 const consist=[]
 for(const kind of CONSIST){
  const {half}=template(kind),before=consist.at(-1)
  consist.push({kind,gap:before?before.gap+template(before.kind).half+half+(template(kind).levels?0:.55):0})
 }
 const tail=consist.at(-1),NOSE=template('loco').half
 const distance=tail.gap+template(tail.kind).half+10,stage=(line?.total||1)+distance+80
 const trains=[],interval=stage/max(1,Math.round(stage/1790))
 const perPass=interval/speed
 let last=0,phase=0
 if(line)for(let i=0;i<Math.round(stage/interval);i++){
  const train={cars:[],offset:interval*i,visible:false}
  for(const {kind,gap} of consist){
   const {root,half,axle,levels}=template(kind)
   const mesh=root.parent?root.clone():root
   mesh.visible=false;scene.add(mesh)
   train.cars.push({mesh,half,axle,gap,active:false,levels:!!levels})
  }
  trains.push(train)
 }
 const v1={},v2={},v3={}
 const wrap=(a,b)=>a-Math.floor(a/b)*b
 function callTrain(x,z){
  if(!line)return
  let d=hypot(x-X,z-Z)<55?line.stationDistance:null
  for(const gate of gates)if(hypot(x-gate.x,z-gate.z)<35)d=gate.d
  if(d!==null)phase=d-line.stationDistance-last*speed
 }
 function tick(x,z,alt=0,t=0){
  last=t
  const away=(x-X)**2+(z-Z)**2+alt**2
  house.visible=away<900**2
  shell.close.visible=yard.close.visible=town.close.visible=away<95**2
  for(const m of stock.wagons)m.visible=away<900**2
  for(const m of stock.near)m.visible=away<170**2
  if(!line)return
  const advance=line.stationDistance+speed*(t-12)+phase
  for(const train of trains){
   const head=wrap(advance+train.offset+40,stage)-40
   line.sample(head,v3)
   const see=(x-v3.x)**2+(z-v3.z)**2+alt**2<1210**2
   if(!see&&!train.visible)continue
   train.visible=see
   for(const car of train.cars){
    const d=head-car.gap,obj=car.mesh
    car.active=obj.visible=see&&d>=-car.half&&d<=line.total+car.half
    if(!car.active)continue
    // Distance to the nearest point of the car decides how much of it is drawn.
    line.sample(d-car.axle,v1);line.sample(d+car.axle,v2)
    const a=v2.x-v1.x,b=v2.z-v1.z,len=hypot(a,b)
    car.x=(v2.x+v1.x)*.5;car.z=(v2.z+v1.z)*.5
    car.dx=a/len;car.dz=b/len
    car.y=(v1.y+v2.y)/2
    obj.position.set(car.x,car.y,car.z)
    obj.rotation.set(0,-Math.atan2(b,a),Math.atan2(v2.y-v1.y,len),'YXZ')
    if(car.levels)showLevel(obj,max(0,hypot(x-car.x,z-car.z,alt)-car.half))
   }
  }
  for(const gate of gates){
   const off=wrap(advance-gate.d+interval*.5,interval)-interval*.5
   const approach=(off+NOSE)/speed,clear=(distance-off)/speed
   const warning=approach> -10.3&&clear> -4.32
   let level=clamp(min((approach+7.45)/3.82,(clear+4.32)/3.4),0,1)
   level=level*level*(3-2*level)
   gate.warning=warning;gate.closed=level>.74
   const off2=(x-gate.x)**2+(z-gate.z)**2+alt**2
   gate.root.visible=off2<410**2
   if(gate.models&&gate.root.visible)for(const m of gate.models)showLevel(m,Math.sqrt(off2),[26,80])
   for(const [k,arm] of gate.arms)arm.rotation.x=k*(1-level)*PI*.5
   for(const [j,light] of gate.lights)light.material.color.setHex(warning&&sin(t*PI*2.18)*j>=0?0xff3c18:0x481d1c)
  }
 }
 function stopDistance(x,z,yaw){
  let best=Infinity
  for(const g of gates){
   if(!g.warning||abs(x-g.x)>82||abs(z-g.z)>82)continue
   const dir=sin(yaw)*g.ux-cos(yaw)*g.uz
   if(abs(dir)<.78)continue
   const dx=g.x-x,dz=g.z-z
   if(abs(dx*g.uz-dz*g.ux)>g.w*.5+.8)continue
   const s=(dx*g.ux+dz*g.uz)*Math.sign(dir)-g.offset-1.2
   if(s>=-1)best=min(best,s)
  }
  return best
 }
 function blocked(x,z,r=0){
  for(const gate of gates)if(gate.closed&&abs(x-gate.x)<22+r&&abs(z-gate.z)<22+r){
   const u=(x-gate.x)*gate.ux+(z-gate.z)*gate.uz,v=(z-gate.z)*gate.ux-(x-gate.x)*gate.uz
   if(abs(abs(u)-gate.offset)<.195+r&&abs(v)<=gate.w*.5+.64+r&&u*v<gate.offset*(r+.51))return true
  }
  if(abs(x-X)<170&&abs(z-Z)<170){
   // The parked strings. Their buffers touch, so nobody steps through between two wagons.
   const [u,v]=local(x,z)
   if(abs(v-22)<5)for(const p of stock.poses){
    const a=(u-p.u)*cos(p.r)+(v-p.v)*sin(p.r),b=(v-p.v)*cos(p.r)-(u-p.u)*sin(p.r)
    if(abs(a)<WAGON/2+r&&abs(b)<1.5+r)return true
   }
  }
  const car=trainAt(x,z,r)
  return !!car&&car.y-ground(car.x,car.z)<=3.45
 }
 // The car of a moving train over this point, or null. r widens its outline.
 // speed in m/s with the direction (dx,dz) for whoever wants to know what a hit means.
 function trainAt(x,z,r=0){
  for(const train of trains)if(train.visible)for(const car of train.cars){
   if(!car.active||abs(x-car.x)>14+r||abs(z-car.z)>14+r)continue
   const a=x-car.x,b=z-car.z
   if(abs(a*car.dx+b*car.dz)<car.half+.32+r&&abs(b*car.dx-a*car.dz)<1.515+r)return car
  }
  return null
 }
 tick(X,Z,1.7,0)
 return {places,cars,tick,blocked,stopDistance,height,trains,gates,paved:(x,z)=>height(x,z)>0,callTrain,trainAt,speed,
   length:line?.total||0,gateCount:gates.length,perPass}
}
