import {vehicleGrid,pathGrid} from './pedestrian-grid.js'
import {flatCells} from './flat-cells.js'
import {settings} from './hud-settings.js'
import {parkingClearance} from './engine/parking-clearance.mjs'
import {isBelow} from './bingo-deep.js'
import {yardFences} from './yard-clearance-data.js'
import {parkedLOD} from './parked-lod.js'
import {nearView} from './near-view.js'
import {walkers} from './crowd.js'
import {kerbCars} from './kerb-cars.js'
import {motorRoutes,trafficFlow,SHARE} from './traffic.js'
import {guests} from './traffic-guests.js'
import {YARDS} from './traffic-visits.js'
import {flow,parkingRate,meet,presence,crowd,crowdNames} from './day-plan.js'
import {laneOffset} from './traffic-graph.js'
import {ambulances} from './health-centre.js'
import {ambulanceLook,ambulanceFittings} from './ambulance.js'
import {streetFleet,fleetCar,fleetSize,hasFleet,chance} from './fleet.js'
import {playerCar} from './player-car.js'
import {createCar} from './driving.mjs'
import {netPeople} from './net-people.js'
import {openLook} from './net-look.js'
import {ROW} from './player-car.js'
import {groundGrip} from './car-physics.js'
import {rollLift} from './car-bodies.js'
import {carWorld,driveSpec} from './car-world.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const {sin,cos,PI,hypot,abs,floor}=Math
const clamp=T.MathUtils.clamp
const colors=[0x237792,0x9b3630,0xc7cace,0x303f4c,0xe3dfd6,0x526052,0x4c596c,0xacaa96]
const black=0x172128,glass=0x294554,white=0xf2f6ee,rim=0xa7b3bb,red=0xe53026
function sculpt(){
 let shapes=[]
 function add(geo,c,x,y,z,rot=0,axis='x'){
  if(geo.index)geo=geo.toNonIndexed()
  geo.deleteAttribute('uv');geo.computeVertexNormals()
  if(axis==='x')geo.rotateX(rot);else geo.rotateZ(rot)
  geo.translate(x,y,z)
  const color=new T.Color(c),a=new Float32Array(geo.attributes.position.count*3)
  for(let i=0;i<a.length;i+=3)color.toArray(a,i)
  geo.setAttribute('color',new T.BufferAttribute(a,3));shapes.push(geo)
 }
 function box(c,x,y,z,w,h,d,r=0){add(new T.BoxGeometry(w,h,d),c,x,y,z,r)}
 function oval(c,x,y,z,w,h,d){let g=new T.SphereGeometry(1,9,6);g.scale(w,h,d);add(g,c,x,y,z)}
 function finish(){
  const mesh=new T.Mesh(mergeGeometries(shapes),new T.MeshStandardMaterial({roughness:.54,metalness:.11,vertexColors:true,side:T.DoubleSide}))
  mesh.castShadow=false;mesh.receiveShadow=true;return mesh
 }
 return {add,box,oval,finish}
}
function distantCar(paint){
 const {box,finish}=sculpt()
 box(paint,0,.574,0,1.83,.712,4.46)
 box(glass,0,1.14,.22,1.59,.509,2.62)
 box(paint,0,1.415,.24,1.47,.078,2.36)
 for(const s of [-1,1]){
  box(white,.585*s,.67,-2.25,.419,.096,.07)
  box(red,.585*s,.78,2.244,.446,.116,.06)
  for(const z of [-1.18,1.48])box(black,s*.837,.298,z,.217,.59,.613)
 }
 return finish()
}
function auto(paint,bus=false){
 const {add,box,oval,finish}=sculpt(),wide=bus?1.19:.91,axle=bus?3.17:1.33,r=bus?.46:.335
 if(bus){
  box(paint,0,1.66,0,2.4,2.6,10.25);box(glass,0,2.06,0,2.43,1.31,10.29)
  for(let j=-4;j<5;j++)box(black,0,2.06,j,2.445,1.32,.062)
  box(white,0,3,0,2.44,.13,10.29)
 }
 for(let s of [-1,1])for(let a of [-axle,axle]){
  for(let [col,sz,offset] of [[0x171a1e,1,0],[rim,.65,.027],[0x485057,.45,.038],[rim,.2,.048]])
   add(new T.CylinderGeometry(r*sz,r*sz,.2,16),col,s*(wide+offset),r,a,PI/2,'z')
 }
 return finish()
}
// The player's sedan uses separate suspension, steering knuckles and tire meshes.
function sedan(tone=0x356986,traffic=false){
 const root=new T.Group(),body=new T.Group(),wheels=[]
 root.name='Player sedan';root.add(body)
 const paint=tone, edge=new T.Color(paint).lerp(new T.Color(0xb5c6d0),.129).getHex(), dark=0x131b24
 const shell=sculpt(),windows=sculpt(),tail=sculpt(),reverse=sculpt()
 const {box,add,oval}=shell
 function panel(batch,color,a,b,c,d){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c,...a,...c,...d],3))
  batch.add(g,color,0,0,0)
 }
 function band(batch,color,a,b){
  for(let i=1;i<a.length;i++)panel(batch,color,a[i-1],a[i],b[i],b[i-1])
 }
 // Height, half width, front, rear. Narrow upper shoulder and swept hood.
 function loop(y,w,f,r){
  return [[w-.31,y,r],[w-.109,y,r-.047],[w-.03,y,r-.137],[w,y,r-.262],
   [w,y,f+.258],[w-.06,y,f+.117],[w-.19,y,f+.037],[w-.41,y,f]]
 }
 const sides=[[.163,.846,-2.234,2.177],[.245,.884,-2.266,2.214],[.41,.918,-2.265,2.219],
  [.616,.924,-2.212,2.177],[.759,.923,-2.152,2.162],[.84,.907,-1.94,2.118],
  [.945,.869,-1.225,2.084],[.985,.847,-1.13,1.99]]
 const colors=[dark,paint,paint,paint,edge,paint,paint]
 for(const sign of [-1,1]){
  const profile=sides.map(row=>loop(...row).map(([x,y,z])=>[x*sign,y,z]))
  for(let j=1;j<profile.length;j++){
   const a=profile[j-1],b=profile[j]
   // Cut tire clearance out of the lower doors and quarter panels.
   if(j<=4){
    band(shell,colors[j-1],a.slice(0,4),b.slice(0,4))
    band(shell,colors[j-1],a.slice(4),b.slice(4))
    const arch=p=>Math.sqrt(Math.max(0,.39**2-Math.max(0,p[3][1]-.335)**2))
    const span=p=>{
     const [x,y,z]=p[3],h=arch(p)
     return [z,1.48+h,1.48-h,-1.18+h,-1.18-h,p[4][2]].map(u=>[x,y,u])
    }
    const lo=span(a),hi=span(b)
    for(let i of [0,2,4])panel(shell,colors[j-1],lo[i],lo[i+1],hi[i+1],hi[i])
   }else band(shell,colors[j-1],a,b)
  }
  for(const axle of [-1.18,1.48]){
   for(let i=-1;i<16;i++){
    const point=(i,r)=>[.931*sign,.335+Math.sin(i*PI/15)*r,axle+Math.cos(i*PI/15)*r]
    panel(shell,paint,point(i,.374),point(i+1,.374),point(i+1,.397),point(i,.397))
   }
  }
  const bottom=[sign*.84,.99,-1.12],rear=[sign*.84,.99,1.536]
  const frontRoof=[sign*.67,1.411,-.342],rearRoof=[sign*.67,1.424,1.012]
  panel(windows,glass,bottom,rear,rearRoof,frontRoof)
  panel(shell,paint,rearRoof,rear,[sign*.842,.99,1.824],[sign*.623,1.443,1.143])
  panel(shell,dark,[sign*.849,.985,.189],[sign*.849,.985,.299],[sign*.68,1.421,.299],[sign*.68,1.421,.195])
  panel(shell,edge,[sign*.849,.985,-1.145],[sign*.849,.985,-1.077],[sign*.674,1.429,-.272],[sign*.674,1.429,-.355])
  for(const z of [.076,1.094]){
   box(dark,sign*.902,.847,z,.026,.045,.19)
   box(edge,sign*.918,.846,z,.023,.026,.164)
  }
  box(dark,sign*.922,.241,.138,.018,.063,1.85)
  oval(dark,sign*.942,1.035,-.694,.158,.072,.093)
  oval(paint,sign*.959,1.058,-.706,.151,.057,.089)
  oval(rim,sign*.961,1.043,-.627,.102,.045,.014)
  // Recessed rear lamps, chrome exhaust and front running lights.
  box(0x581019,sign*.556,.772,2.16,.485,.128,.039)
  box(0xbd2423,sign*.556,.786,2.185,.453,.044,.018)
  tail.box(red,sign*.542,.792,2.197,.422,.025,.012)
  tail.box(red,sign*.749,.765,2.197,.028,.078,.012)
  reverse.box(white,sign*.432,.741,2.196,.17,.019,.012)
  box(red,sign*.63,.337,2.232,.201,.027,.01)
  for(const x of [.56,.679]){
   add(new T.CylinderGeometry(.055,.055,.136,20),rim,sign*x,.224,2.202,PI/2)
   add(new T.CylinderGeometry(.046,.046,.14,20),black,sign*x,.224,2.204,PI/2)
  }
  box(black,sign*.582,.668,-2.173,.395,.135,.067)
  box(white,sign*.578,.679,-2.214,.371,.031,.012)
 }
 for(let i=1;i<sides.length;i++){
  const a=loop(...sides[i-1]),b=loop(...sides[i])
  for(const n of [0,7]){
   const [x,y,z]=a[n],[X,Y,Z]=b[n]
   panel(shell,colors[i-1],[-x,y,z],[x,y,z],[X,Y,Z],[-X,Y,Z])
  }
 }
 box(dark,0,.347,.04,1.57,.395,3.72)
 box(paint,0,.963,.423,1.678,.044,3.104)
 box(black,0,.406,-2.256,1.031,.268,.03)
 for(let i=0;i<5;i++)box(0x4b5458,0,.317+i*.041,-2.277,1.008,.01,.008)
 panel(windows,glass,[-.833,.986,-1.124],[.833,.986,-1.124],[.667,1.416,-.34],[-.667,1.416,-.34])
 panel(windows,glass,[-.84,.986,1.819],[.84,.986,1.819],[.623,1.444,1.143],[-.623,1.444,1.143])
 box(paint,0,1.432,.394,1.351,.052,1.499)
 box(edge,0,1.458,.394,1.28,.009,1.436)
 box(dark,0,1.416,1.209,.414,.037,.033)
 tail.box(red,0,1.418,1.234,.395,.019,.018)
 for(let i=0;i<7;i++)box(0x385563,0,1.04+i*.046,1.748-i*.068,1.275,.005,.005)
 box(dark,0,.579,2.208,.534,.153,.029)
 box(white,0,.58,2.226,.496,.113,.016)
 box(0x2753a7,-.219,.58,2.238,.044,.11,.009)
 box(0x121921,0,.261,2.207,.94,.142,.051)
 for(let i=-2;i<=2;i++)box(black,i*.18,.226,2.234,.018,.107,.055)
 add(new T.CylinderGeometry(.052,.052,.038,24),rim,0,.782,2.16,PI/2)
 add(new T.CylinderGeometry(.035,.035,.04,24),dark,0,.782,2.164,PI/2)
 box(0x15191b,0,.432,-2.281,.562,.145,.022)
 box(white,0,.432,-2.294,.511,.106,.009)
 box(0x13447f,.228,.432,-2.301,.046,.104,.007)
 for(let k=0;k<11;k++){
  box(0x303034,-.199+k*.036,.435,-2.302,.016,.052,.004)
  if(traffic)box(0x303034,-.171+k*.036,.58,2.236,.016,.058,.005)
 }
 for(let s of [-1,1]){
  box(0x151d21,.596*s,.385,-2.237,.236,.085,.028)
  box(0xa7b3bb,.61*s,.389,-2.254,.181,.016,.009)
  box(0xb9cbd9,s*.583,.681,-2.222,.367,.019,.009)
  for(const x of [.474,.638])add(new T.CylinderGeometry(.044,.044,.026,12),0xced8da,s*x,.654,-2.216,PI/2)
  box(0x2b3438,s*.928,.518,.174,.009,.604,.012)
  box(0x647480,s*.928,.676,.138,.012,.015,1.728)
 }
 const metal=shell.finish(),canopy=windows.finish(),lamp=tail.finish(),back=reverse.finish()
 metal.castShadow=true;metal.material.metalness=.26;metal.material.roughness=.31
 canopy.material.roughness=.16;canopy.material.metalness=.32
 lamp.material.emissive.set(0xff1a08);back.material.emissive.set(0xffffff)
 body.add(metal,canopy,lamp,back)
 // Use original fictional plate lettering. Build only in the browser.
 if(!traffic&&typeof document!=='undefined'){
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=64
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#ecede3';ctx.fillRect(0,0,256,64)
  ctx.fillStyle='#15191c';ctx.font='bold 51px monospace';ctx.textAlign='center';ctx.fillText('ZV  3D',128,50)
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
  const plate=new T.Mesh(new T.PlaneGeometry(.438,.109),new T.MeshStandardMaterial({map}))
  plate.position.set(.024,.58,2.236);body.add(plate)
 }
 for(const sign of [-1,1]){
  const tire=sculpt()
  for(const [r,width,c] of [[.335,.196,0x15191b],[.321,.224,0x202325],[.233,.226,rim],[.213,.229,dark],[.161,.231,0x66696d],[.071,.249,rim],[.043,.255,black]])
   tire.add(new T.CylinderGeometry(r,r,width,36),c,0,0,0,PI/2,'z')
  for(let i=0;i<10;i++){
   const a=i*PI/5
   tire.box(rim,sign*.122,.135*cos(a),.135*sin(a),.021,.19,.028,a+.19)
  }
  const mesh=tire.finish()
  for(const axle of [-1.18,1.48]){
   const pivot=new T.Group(),wheel=mesh.clone()
   pivot.position.set(sign*.808,.335,axle)
   pivot.add(wheel);root.add(pivot);wheels.push({pivot,wheel,front:axle<0})
  }
 }
 if(traffic){
  // Bake parked and traffic vehicles down to a single draw each.
  root.updateMatrixWorld(true)
  const pieces=[]
  root.traverse(o=>{if(o.isMesh)pieces.push(o.geometry.clone().applyMatrix4(o.matrixWorld))})
  const skin=new T.MeshStandardMaterial({roughness:.29,metalness:.32,vertexColors:true,side:T.DoubleSide,envMapIntensity:1.15})
  const car=new T.Mesh(mergeGeometries(pieces),skin)
  car.receiveShadow=true
  return car
 }
 function pose(car){
  body.rotation.set(car.pitch,0,car.roll)
  lamp.material.emissiveIntensity=car.braking?3.4:.08
  back.material.emissiveIntensity=car.gear<0?1.8:0
  for(const {pivot,wheel,front} of wheels){
   pivot.position.y=.335+car.twist*Math.sign(pivot.position.x)*(front?1:-1)
   if(front)pivot.rotation.y=-car.steer
   if(front||car.handbrake<.65)wheel.rotation.x=car.wheelAngle
  }
 }
 return {root,pose}
}
// Static road lookup avoids scanning the city every substep. Return a higher
// surface for bridge decks, and zero away from asphalt.
// Blender triangulates the road independently from the 20 m terrain grid.
// Sample the rendered deck directly beneath each tire, including bridges.
export function roadHeight(meshes,terrain){
 if(!meshes.length)return terrain
 const Kind=meshes.every(p=>p instanceof Float32Array)?Float32Array:Float64Array,cells=flatCells(9,Kind),cell=(x,z)=>x*10000+z,row=new Kind(9)
 for(const p of meshes)for(let i=0;i+8<p.length;i+=9){
  const x=p[i],z=p[i+2],u=p[i+3],v=p[i+5],a=p[i+6],b=p[i+8]
  if(abs((u-x)*(b-z)-(a-x)*(v-z))<1e-7)continue
  for(let k=0;k<9;k++)row[k]=p[i+k]
  const triangle=cells.row(row)
  for(let j=floor(Math.min(x,u,a)/12);j<=floor(Math.max(x,u,a)/12);j++)
   for(let k=floor(Math.min(z,v,b)/12);k<=floor(Math.max(z,v,b)/12);k++){
    cells.add(cell(j,k),triangle)
   }
 }
 cells.close()
 const {data:p,list,from}=cells
 return (x,z)=>{
  const at=cells.find(cell(floor(x/12),floor(z/12)))
  let height=-Infinity
  if(at>=0)for(let e=from[at];e<from[at+1];e++){
   const i=list[e]*9
   const X=p[i],Z=p[i+2],u=p[i+3]-X,v=p[i+5]-Z,a=p[i+6]-X,b=p[i+8]-Z
   const det=u*b-a*v,dx=x-X,dz=z-Z,t=(dx*b-dz*a)/det
   if(t<-.00001||t>1.00001)continue
   const q=(dz*u-dx*v)/det
   if(q>=-.00001&&t+q<=1.00001)
    height=Math.max(height,(1-q-t)*p[i+1]+t*p[i+4]+q*p[i+7])
  }
  return height===-Infinity?terrain(x,z):height+.012
 }
}
function roadSurface(roads,margin=0){
 const cells=new Map(),id=(x,z)=>x*10000+z
 for(const [kind,width,points,,bridge] of roads){
  if(kind!=='road')continue
  for(let n=1;n<points.length;n++){
   const [x,z]=points[n-1],[X,Z]=points[n],dx=X-x,dz=Z-z,r=width*.5+margin
   const segment={x,z,dx,dz,inv:1/(dx*dx+dz*dz||1),r2:r*r,h:bridge?.31:.15}
   for(let a=floor((Math.min(x,X)-r)/32);a<=floor((Math.max(x,X)+r)/32);a++)
    for(let b=floor((Math.min(z,Z)-r)/32);b<=floor((Math.max(z,Z)+r)/32);b++){
     const key=id(a,b)
     if(!cells.has(key))cells.set(key,[])
     cells.get(key).push(segment)
    }
  }
 }
 return (x,z)=>{
  const bucket=cells.get(id(floor(x/32),floor(z/32)))
  if(!bucket)return 0
  let h=0
  for(const e of bucket){
   const u=x-e.x,v=z-e.z,t=clamp((u*e.dx+v*e.dz)*e.inv,0,1)
   if((u-e.dx*t)**2+(v-e.dz*t)**2<=e.r2)h=Math.max(h,e.h)
  }
  return h
 }
}
// Four-axis rectangle test. Parked bus and traffic have different extents.
function overlaps(x,z,a,b,own){
 const dx=b.x-x,dz=b.z-z,W=own?own.width-.002:1.018,L=own?own.length-.003:2.377
 if(dx*dx+dz*dz>(b.length+L+.83)**2)return false
 const s=sin(a),k=cos(a),S=sin(b.yaw),K=cos(b.yaw)
 const cross=abs(s*K-k*S),dot=abs(s*S+k*K)
 return abs(dx*k+dz*s)<W+b.width*dot+b.length*cross&&
  abs(dx*s-dz*k)<L+b.width*cross+b.length*dot&&
  abs(dx*K+dz*S)<b.width+W*dot+L*cross&&
  abs(dx*S-dz*K)<b.length+W*cross+L*dot
}
function human(i){
 const g=new T.Group(),skin=[0xbe8965,0xe3b595,0xaa7550,0xf0c7ab][i%4],shirt=[0x89433b,0x354b5a,0xf1e2d0,0x9f7952,0x3f6060,0x557898,0x99778c][i%7],pants=[0x283344,0x4b5259,0x31323a][i%3]
 let {box,oval,finish}=sculpt()
 oval(shirt,0,1.16,0,.232,.344,.146);oval(pants,0,.933,0,.189,.128,.134)
 oval(skin,0,1.573,-.027,.119,.154,.124);oval(skin,0,1.426,0,.076,.12,.075)
 oval(i%3?0x382c24:0x745537,0,1.666,-.009,.13,.092,.134)
 if(i%2)oval(0x512e20,0,1.53,.069,.124,.156,.087)
 oval(skin,0,1.55,-.148,.023,.031,.022);g.add(finish())
 for(let side of [-1,1]){
  let leg=sculpt()
  leg.oval(pants,0,-.205,0,.096,.28,.102);leg.oval(pants,0,-.586,0,.074,.254,.075);leg.oval(0x2f2e30,0,-.827,-.037,.08,.066,.149)
  let l=leg.finish();l.position.set(side*.096,.88,0);g.add(l)
  let arm=sculpt()
  arm.oval(shirt,0,-.129,0,.081,.211,.093);arm.oval(skin,0,-.435,-.032,.052,.165,.059);arm.oval(skin,0,-.592,-.06,.051,.085,.048)
  let m=arm.finish();m.position.set(side*.216,1.359,-.02);m.rotation.z=side*.097;g.add(m)
 }
 return g
}
export function populate({D,neighbours,scene,ground,blocked,cam,roadMeshes=[],span,parking,hardstanding=()=>0,footHeight=()=>0,liftGetter=()=>0,
 pole=()=>false,stopDistance=()=>Infinity,walkable,junction,schools=[],night=()=>0,rules,models,offence=()=>{},plan,lights,barrier,hour=()=>12}){
 // Instanced fleet of the cooked cars, or single meshes in the offline tools.
 const street=models?.pooled?streetFleet(scene):null
 const cars=models?.cars||colors.map(c=>sedan(c,true)),people=colors.map((_,i)=>human(i))
 const {root:vehicle,pose}=playerCar();scene.add(vehicle);vehicle.visible=false
 const circle=new T.CircleGeometry(1,24);circle.rotateX(-PI/2)
 const ao=new T.MeshBasicMaterial({color:0x16171b,opacity:.33,transparent:true,depthWrite:false})
 function shade(o,w,l){let s=new T.Mesh(circle,ao);s.position.y=.031;s.scale.set(w,1,l);o.add(s);return s}
 shade(vehicle,1.19,2.66)
 const path=(pts,w,name)=>{
  let total=0
  const seg=[]
  for(let i=1;i<pts.length;i++){
   const [x,z]=pts[i-1],[a,b]=pts[i],dx=a-x,dz=b-z,len=hypot(dx,dz)
   if(len<.05)continue
   seg.push({x,z,dx:dx/len,dz:dz/len,len,start:total});total+=len
  }
  // Callers on the hot path hand in an array to be filled.
  function sample(u,side=0,out=[0,0,0]){
   u=clamp(u,0,total)
   // Same segment as a linear search for the first end past u, by halving.
   let i=0,j=seg.length-1
   while(i<j){const m=(i+j)>>1;if(seg[m].start+seg[m].len>=u)j=m;else i=m+1}
   const e=seg[i]
   out[0]=e.x+(u-e.start)*e.dx-side*e.dz;out[1]=e.z+(u-e.start)*e.dz+side*e.dx;out[2]=Math.atan2(e.dx,-e.dz)
   return out
  }
  return {sample,total,w,name,seg}
 }
 const routes=motorRoutes(rules?models?.lanes||D.roads:span?.routes||D.roads,path,rules)
 function road(px,pz,theta){
  if(parking?.municipal?.paved(px,pz)&&!collision(px,pz,theta))return [px,pz,theta]
  let best=Infinity,result
  // Rank by the cheapest possible spawn before any wheel or body probes.
  const sx=sin(theta),cz=cos(theta),local=48
  // Most landings have a clear lane within a block. Allocate and sort only
  // those candidates first. A nonnegative shift cannot improve a lower bound.
  function search(lo,hi){
   const candidates=[]
   for(const r of routes)for(const e of r.seg){
    const dx=px-e.x,dz=pz-e.z,u=clamp(dx*e.dx+dz*e.dz,0,e.len)
    const ax=e.x+u*e.dx-px,az=e.z+u*e.dz-pz
    if(abs(ax)>hi||abs(az)>hi)continue
    const offset=hypot(ax,az),dot=e.dx*sx-e.dz*cz,dist=offset+(1-abs(dot))*5.5
    if(dist>lo&&dist<=hi)candidates.push({r,e,u,offset,dot,dist})
   }
   candidates.sort((a,b)=>a.dist-b.dist)
   for(const {r,e,u,offset,dot,dist} of candidates){
    if(dist>=best)break
    if(span&&offset<9&&abs(span.auto(e.x+u*e.dx,e.z+u*e.dz,Math.atan2(e.dx,-e.dz))-liftGetter())>2.1)continue
    const sign=r.oneWay||dot>0?1:-1
    // An occupied parking spot should move the spawn a few metres along
    // the same street before considering a more distant segment.
    for(const shift of [0,-6,6,-12,12]){
     if(dist+abs(shift)>=best)break
     const [x,z,a]=r.sample(u+e.start+shift,r.oneWay?laneOffset(r.w,true):sign*laneOffset(r.w,false)),yaw=a+(sign<0?PI:0)
     if(!collision(x,z,yaw)){best=dist+abs(shift);result=[x,z,yaw];break}
    }
   }
  }
  search(-Infinity,local)
  if(best>local)search(local,best)
  return result||[47,-246,1.217]
 }
 const surface=roadSurface(D.roads),parkedCars=[],roaming=[],traffic=[]
 // Parked cars around a point, from cells filled once per car. A cell holds
 // every car that can touch anything inside of it.
 const bayCells=new Map(),nobody=[]
 const bayKey=(i,j)=>i*8192+j
 function fileCar(b){
  for(let i=floor((b.x-9)/16);i<=floor((b.x+9)/16);i++)for(let j=floor((b.z-9)/16);j<=floor((b.z+9)/16);j++){
   const k=bayKey(i,j)
   if(!bayCells.has(k))bayCells.set(k,[])
   bayCells.get(k).push(b)
  }
 }
 const parkedAt=(x,z)=>bayCells.get(bayKey(floor(x/16),floor(z/16)))||nobody
 scene.userData.motionSources={player:vehicle,traffic}
 Object.defineProperty(scene.userData,'rolling',{configurable:true,enumerable:false,get:()=>fleet?.view}) // sky-lights.js
 const pavement=(x,z)=>parking?.level(x,z)||hardstanding(x,z)
 const drivable=roadHeight(roadMeshes,(x,z)=>ground(x,z)+(surface(x,z)||.125))
 const flatDeck=(x,z)=>{
  const at=drivable(x,z),p=pavement(x,z)
  return p?Math.max(at,ground(x,z)+p):at
 }
 const deck=span?(x,z)=>span.road(x,z,liftGetter(),flatDeck):flatDeck
 const mine=driveSpec(vehicle.userData.key)
 let fleet=null
 // Loose, pushed and left cars, and the hits between all of them: car-world.js.
 const world=carWorld({scene,street,cars,blocked,pole,span,liftGetter,parkedAt,roaming,traffic,vehicle,shade,view:()=>fleet?.view||nobody,
  align:(...a)=>align(...a),deck:(x,z)=>deck(x,z)})
 const wrecks=world.wrecks,offRoad=(x,z)=>surface(x,z)>0||pavement(x,z)>0
 // Asphalt, gravel path or grass, and what the weather does to it (scene.userData.weather).
 const tracks=pathGrid(D.roads||[])
 const under={}
 let trackX=1e9,trackZ=0,track=false
 const surfaceAt=(x,z,road)=>{
  if(!road&&abs(x-trackX)+abs(z-trackZ)>.5){trackX=x;trackZ=z;track=tracks(x,z)}
  const w=scene.userData.weather?.values;return groundGrip(road?'asphalt':track?'gravel':'grass',w?.wet,w?.snow,under)
 }
 // Other players (net-people.js): their cars are solid like those of the street.
 let friends=null
 const friendCars=[]
 const car=createCar({surface:surfaceAt,probe:world.probe,strike:world.strike,cars:(h,b,c)=>{world.clash(h,b,c);friends?.clash(h,b,c,liftGetter())},onRoad:offRoad,ground:deck,spec:mine})
 world.fitOut(car)
 const plainReset=car.reset
 car.reset=(x,z,yaw)=>{car.use(driveSpec(vehicle.userData.key));plainReset(x,z,yaw);return car}
 function collision(x,z,yaw){
  if(world.probe(x,z,yaw))return true
  for(const list of [parkedAt(x,z),roaming,traffic,wrecks])for(const b of list){
   if(!b.disabled&&abs((b.level||0)-liftGetter())<1.75&&overlaps(x,z,yaw,b,car.spec))return true
  }
  return false
 }
 function nearVehicle(x,z,b){
  const dx=x-b.x,dz=z-b.z,k=cos(b.yaw),s=sin(b.yaw)
  return abs(dx*k+dz*s)<b.width+.55&&abs(dx*s-dz*k)<b.length+.55
 }
 function exitPoint(x,z,yaw){
  // Driver's door first, then passenger side, then the ends of the car.
  const s=sin(yaw),k=cos(yaw),w=car.spec.width+.83,l=car.spec.length+.82
  const obstacles=[...parkedAt(x,z),...roaming,...traffic,...wrecks,...friendCars].filter(b=>!b.disabled)
  for(const [side,along] of [[-w,0],[w,0],[-w,-1.35],[w,-1.35],[0,-l],[0,l]]){
   const X=x+side*k+along*s,Z=z+side*s-along*k
   if(!blocked(X,Z)&&!obstacles.some(b=>nearVehicle(X,Z,b)))return [X,Z]
  }
  return null
 }
 // left: the record of a car the player left, it stands on its own axles.
 function align(o,x,z,yaw,level,left){
  const h=level??(span?.auto(x,z,yaw)||0)
  const tyre=!span||o===vehicle?deck:(a,b)=>span.road(a,b,h,flatDeck)
  const s=sin(yaw),c=cos(yaw)
  const player=o===vehicle,own=player?car.spec:left?.car?driveSpec(left.model):null
  if(player&&car.airborne){
   // Airborne attitude is a function of the arc, not the road below.
   o.position.set(x,car.rideHeight+rollLift(car.over,car.spec.width),z)
   o.rotation.set(car.airPitch,-yaw,car.airRoll+(car.over||0),'YXZ')
   car.twist=0
   return
  }
  const f=own?own.base/2:1.18,r=own?own.base/2:1.48,halfF=own?own.width*.79:.808,halfR=halfF
  const lf=tyre(x+f*s-halfF*c,z-f*c-halfF*s)
  const rf=tyre(x+f*s+halfF*c,z-f*c+halfF*s)
  const lr=tyre(x-r*s-halfR*c,z+r*c-halfR*s)
  const rr=tyre(x-r*s+halfR*c,z+r*c+halfR*s)
  const front=(lf+rf)*.5,rear=(lr+rr)*.5
  const pitch=Math.atan((front-rear)/(f+r))
  const roll=Math.atan((rf+rr-lf-lr)/(2*(halfF+halfR))*cos(pitch))
  const height=(r*front+f*rear)/(f+r)
  o.position.set(x,height+(player?car.airLift+rollLift(car.over,car.spec.width):0),z)
  o.rotation.set(pitch,-yaw,roll+(player?car.over||0:0),'YXZ')
  if(o===vehicle){
   // A twisted surface needs opposite travel at diagonal corners.
   car.twist=clamp((rf+lr-lf-rr)*.25,-.095,.095)
  }
 }
 function parked(o,x,z,yaw,bus=false){
  if(street&&o.userData.fleet)return parkFleet(o.userData.fleet.model,o.userData.fleet.look,x,z,yaw,bus,o.children)
  if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
  const extent=o.geometry.boundingBox.getSize(new T.Vector3())
  parkedCars.push({node:o,x,z,yaw,bus,vx:0,vz:0,level:span?.auto(x,z,yaw)||0,width:bus?1.25:clamp(extent.x*.455,.82,1.12),length:bus?5.15:extent.z*.5})
  fileCar(parkedCars.at(-1))
  align(o,x,z,yaw);scene.add(o);shade(o,1.09,2.36)
  return parkedCars.at(-1)
 }
 const seat=new T.Object3D()
 // Two wheels on the asphalt, two in the grass. align() only knows roads.
 function standOnVerge(o,x,z,yaw){
  const s=sin(yaw),c=cos(yaw),wheel=(u,v)=>{const X=x+s*u+c*v,Z=z-c*u+s*v;return ground(X,Z)+(surface(X,Z)>0?.125:.078)}
  const lf=wheel(1.3,-.78),rf=wheel(1.3,.78),lr=wheel(-1.3,-.78),rr=wheel(-1.3,.78)
  o.position.set(x,(lf+rf+lr+rr)/4,z)
  o.rotation.set(Math.atan((lf+rf-lr-rr)/5.2),-yaw,Math.atan((rf+rr-lf-lr)/3.12),'YXZ')
 }
 function parkFleet(model,look,x,z,yaw,bus=false,fittings,verge){
  const size=fleetSize(model),level=span?.auto(x,z,yaw)||0
  const b={model,look:look||undefined,x,z,yaw,bus,vx:0,vz:0,level,width:bus?1.25:clamp(size.x*.455,.82,1.12),length:bus?5.15:size.z*.5}
  if(verge)standOnVerge(seat,x,z,yaw)
  else align(seat,x,z,yaw,level)
  seat.updateMatrix()
  b.matrix=seat.matrix.clone();b.y=seat.position.y
  // Light bars and other loose fittings stay ordinary meshes.
  if(fittings?.length){
   b.extra=new T.Group();b.extra.position.copy(seat.position);b.extra.rotation.copy(seat.rotation)
   b.extra.add(...fittings);scene.add(b.extra)
  }
  parkedCars.push(b);fileCar(b);street.park(b)
  return b
 }
 // The bay decides which car stands in it, the same one on every visit.
 const localMix=Object.entries(SHARE).flatMap(([n,k])=>['truck','bus'].includes(n)?[]:Array(k).fill(n))
 // Synthetic test streets supply their own fence geometry. The live city
 // defaults to the complete surveyed yard boundary set.
 const bayFits=parkingClearance(D.poles,blocked,parking?.fences??yardFences)
 function resident(i,x,z,yaw,verge){
  const covered=isBelow(x,z)
  if(!street){
   const o=cars[i%Math.min(cars.length,8)]
   if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
   if(bayFits(x,z,yaw,o.geometry.boundingBox.getSize(new T.Vector3()),covered))return parked(o.clone(),x,z,yaw)
   return
  }
  let model=localMix[floor(chance(x*1.7,z*2.3)*localMix.length)]
  if(!bayFits(x,z,yaw,fleetSize(model),covered)){
   model='clio'
   if(!bayFits(x,z,yaw,fleetSize(model),covered))return
  }
  parkFleet(model,null,x,z,yaw,false,null,verge)
 }
 parked(street?fleetCar('bus',0xb62b2d):auto(0xb62b2d,true),-47,184,1.46,true)
 if(parking?.municipal){
  for(const [x,z,yaw,i] of parking.municipal.cars){
   if(street){resident(i,x,z,yaw);continue}
   const o=cars[i%cars.length].clone()
   o.userData.civicLot=true
   parked(o,x,z,yaw)
  }
 }else for(let j=0;j<5;j++)resident(j+4,30+j*2.95,-349-j*.9,2.78)
 for(const [j,p] of (parking?.cars||[]).entries())resident((j*3+1)%8,...p)
 // Fleet vans with belt and light bar at the emergency entrance.
 if(street&&parking?.cars)try{for(const [i,[x,z,yaw]] of ambulances.entries())parkFleet('van',ambulanceLook(i),x,z,yaw,false,ambulanceFittings(T))}catch(e){console.error('[fix2] ambulances',e)}
 // The first of them belong to the car meet at Bingo and are there only after dark.
 const meetCars=[]
 for(const [i,[node,x,z,yaw]] of (models?.parked||[]).entries()){const b=parked(node,x,z,yaw);if(node.userData.lit)b.lit=node.userData.lit;if(i<(models.meetCars||0))meetCars.push(b)}
 const evening=presence(meetCars.length,{order:i=>i*2%5})
 function comeOrGo(i,on){
  const b=meetCars[i];if(b.gone)return
  b.away=!on;b.disabled=!on
  if(b.row!==undefined)street.show(b,on);else if(b.node)b.node.visible=on
  if(b.extra)b.extra.visible=on
 }
 if(models?.showcar)roaming.push(models.showcar)
 const view=nearView(cam,scene)
// People on the zebras, seen by the drivers of the next frame.
 const crossers=[]
 // Trees, fences and lamps are all there with the first frame, not earlier.
 let kerbs=!street||!walkable
 function fillKerbs(){
  kerbs=true
  const reach=(x,z)=>parkedAt(x,z).some(b=>hypot(b.x-x,b.z-z)<(b.bus?7.4:5.1))
  const near=(x,z)=>parkedAt(x,z).some(b=>hypot(b.x-x,b.z-z)<2.15)
  // Reserve the whole swept approach behind a footway, not just the final bay.
  const clearBay=(x,z,yaw,nx,nz,reach,turned)=>{
   const extra=turned?Math.max(0,reach-2.3):0
   return bayFits(x-nx*extra*.5,z-nz*extra*.5,turned?Math.atan2(nx,-nz):yaw,{x:1.84,z:4.5+extra},false,true)
  }
  const list=kerbCars({roads:D.roads,path,blocked,pole,walkable,ground,taken:near,clearBay,level:(x,z)=>reach(x,z)||pavement(x,z)>0||!!span?.auto(x,z,0),limit:scene.userData.webBudget?170:330})
  list.forEach(([x,z,yaw],i)=>resident(i,x,z,yaw,i>=list.marked))
  scene.userData.kerbCars=list
  try{models?.pave?.(list.drives)}catch(e){console.error('[traffic] drives',e)}
 }
 const drawParking=street?()=>{if(!kerbs)try{fillKerbs()}catch(e){console.error('[traffic] kerbs',e)};street.draw(cam,view)}:parkedLOD(scene,parkedCars,cars,models?.farCars,cam,view)
 // Shoppers and spectators of the forecourt (traffic-guests.js), drawn with the people of the town.
 const solid=(x,z)=>!!blocked(x,z)||!!pole(x,z)
 const company=guests({solid,bays:YARDS[0].bays,showcar:models?.showcar,height:(x,z)=>(span?.land||ground)(x,z)+Math.max(.15,footHeight(x,z)||0),
  parked:()=>parkedCars.filter(b=>!b.bus&&abs(b.x+600)<120&&abs(b.z+915)<100)})
 if(neighbours){
  const town=neighbours;neighbours=Object.create(town)
  neighbours.update=(list,...rest)=>{for(const a of company.people)if(view.person(a))list.push(a);if(friends)for(const a of friends.actors)list.push(a);return town.update(list,...rest)}
 }
 // No emergency pull-off onto a footway or into pedestrians.
 function shoulderBlocked(x,z){
  if(!walkable||walkable(x,z)||pavement(x,z)>0||span?.blocked?.(x,z,0)||footHeight(x,z)>.15)return true
  if(touches(parkedAt(x,z),x,z,0))return true
  for(const a of walkersOnFoot.shown)if(abs(a.x-x)<1.2&&abs(a.z-z)<1.2)return true
  return false
 }
 fleet=trafficFlow({shoulderBlocked,inSight:view.vehicle,roads:rules?models?.lanes||D.roads:span?.routes||D.roads,rules,plan,lights,barrier,scene,cars,farCars:models?.farCars||!street&&colors.map(distantCar),street,align,stopDistance,night,span,blocked,
  obstacles:[wrecks,roaming,crossers,company.walking,friendCars],liftGetter,traffic,nearVehicle,overlaps,size:()=>car.spec,flow:()=>flow(hour())*settings.values.traffic/100,
  lots:{solid,parked:()=>parkedCars,rate:name=>parkingRate(name,hour()),onPark:(c,yard,bay,early)=>company.arrive(c,yard,bay,early,hour()),
   gate:parking?.municipal?.gateBlocked&&models?{blocked:parking.municipal.gateBlocked,call:(x,z)=>{models.guest=[x,z]}}:null}})
 // Values for the ears (sound-game.js): cars near, the last horn, people by place and hour.
 fleet.sound.crowd=place=>crowd(place,hour(),night());fleet.sound.places=crowdNames
 function touches(list,x,z,level){
  for(let i=0;i<list.length;i++){
   const b=list[i]
   if(abs(b.x-x)<7&&abs(b.z-z)<7&&!b.disabled&&abs((b.level||0)-level)<1.55&&nearVehicle(x,z,b))return true
  }
  return false
 }
 const moving=vehicleGrid()
 let indexed=false
 function nearCar(x,z,level=span?.grade?.(x,z)||0){
  return touches(parkedAt(x,z),x,z,level)||touches(roaming,x,z,level)||touches(indexed?moving.at(x,z):fleet.view,x,z,level)||touches(wrecks,x,z,level)||!!friends?.near(x,z,level)
 }
 // Pedestrian rigs and their shadow both follow the local embankment.
 const pedLanes=roadSurface(D.roads.filter(([k])=>k==='road'||k==='rail').map(([k,w,...row])=>['road',k==='rail'?w+.6:w,...row]),.335)
 const walkersOnFoot=walkers({inSight:view.person,parkedAt,scene,D,neighbours,cam,ground:span?.land||ground,footHeight,walkable,schools,blocked,pole,
  lane:(x,z)=>junction?.paved(x,z)?!junction.isFootway(x,z):pedLanes(x,z),extraPaths:junction?.footpaths,span,nearCar,path,offence,car,liftGetter,road:(x,z)=>surface(x,z)||.125,traffic,friendCars,roaming,crossers,sound:fleet.sound})
 function restore(){
  world.clear();fleet.reset();walkersOnFoot.reset();company.reset()
  for(const b of [...parkedCars,...roaming]){
   if(b.away&&!b.gone)continue
   if(b.disabled&&b.row!==undefined)street.show(b,true)
   b.disabled=b.gone=b.away=false
   if(b.node)b.node.visible=true
   if(b.extra)b.extra.visible=true
  }
  car.reset(car.x,car.z,car.yaw)
 }
 let parkedM4=false
 function leaveCar(keep){
  // A car of the garage goes over to the street, where it can be pushed and taken again.
  if(vehicle.userData.lift){parkedM4=false;return keep?world.leave(car):null}
  parkedM4=keep
  if(!keep)return null
  car.airborne=false;car.airLift=0;car.speed=car.u=car.v=0;car.drifting=false
  align(vehicle,car.x,car.z,car.yaw);pose(car)
  return null
 }
 let onFoot=false,swinging=null
 // ---- the world of the others (net-play.js) ----
 // What the player sits in: the same number for everybody, whoever drives it later.
 const seatNow={serial:0,id:'',from:null,own:true}
 const sit=(id,from,own)=>{seatNow.serial++;seatNow.id=id||'';seatNow.from=from;seatNow.own=own}
 function taken(b){
  if(!b)return
  const first=b.from||b,still=!first.actor&&!first.netCar&&first.look&&!first.car
  sit(b.netId||first.netId,b.netId||!still?null:[first.x,first.z],b.car&&b.car===vehicle.userData.mine?.())
 }
 function dropCar(id){
  for(let i=wrecks.length-1;i>=0;i--)if(id&&wrecks[i].netId===id){
   const w=wrecks[i];wrecks.splice(i,1);scene.remove(w.node)
   if(!w.car)w.node.geometry.dispose();else if(w.car!==vehicle.userData.mine?.())vehicle.userData.drop?.(w.car)
  }
 }
 // A car that another player left standing. Anybody can take it.
 function strangerCar(d){
  if(![d.x,d.z,d.yaw].every(Number.isFinite)||typeof d.m!=='string')return
  dropCar(d.id)
  const look=openLook(d.l,d.m),size=driveSpec(hasFleet(d.m)?d.m:'m4'),level=d.y>-90&&d.y-ground(d.x,d.z)>1.3?d.y-ground(d.x,d.z):span?.auto(d.x,d.z,d.yaw)||0
  const row=look&&hasFleet(d.m)?null:ROW.find(r=>r[2]===d.m);if(!row&&!look)return
  const w=world.detach({x:d.x,z:d.z,yaw:d.yaw,model:d.m,look,length:size.length,width:size.width,level,bus:d.m==='bus',node:row?new T.Mesh(new T.BufferGeometry()):null})
  if(row){
   const own=row[1]();own.title=row[0];own.key=row[2];scene.remove(w.node);w.node=own.root;w.car=own;w.left=true;scene.add(own.root);align(own.root,w.x,w.z,w.yaw,w.level,w)
  }
  w.netId=d.id;w.netCar=true;w.from=null
 }
 // Somebody took a parked car: the place is empty here too, and full again after a while.
 function hideParked(x,z,gone){
  for(const b of parkedCars){
   if(abs(b.x-x)>.6||abs(b.z-z)>.6||gone&&b.disabled||!gone&&!b.netGone)continue
   b.netGone=b.disabled=b.gone=gone
   if(b.node)b.node.visible=!gone
   if(b.row!==undefined)street?.show(b,!gone)
   if(b.extra)b.extra.visible=!gone
  }
  if(gone)for(let i=wrecks.length-1;i>=0;i--){const f=wrecks[i].from;if(f&&!wrecks[i].netId&&abs(f.x-x)<.6&&abs(f.z-z)<.6){wrecks[i].netId='gone';dropCar('gone')}}
 }
 // A car taken from the street is drawn by a program of its own. A grain of one lies under the
 // player at first, so that the program is linked before the first car is taken. The grain leaves
 // the scene but keeps its materials, or the program would go with them.
 let grain,grains=0
 function rehearse(dt,x,z){
  if(!grain){if(!hasFleet('golf4'))return;grain=fleetCar('golf4',0x777777);grain.scale.setScalar(.002);grain.frustumCulled=false;grain.name='Rehearsal';scene.add(grain)}
  grain.position.set(x,ground(x,z)-.4,z);grains+=dt
  if(grains>60)scene.remove(grain)
 }
 // The own car the same way: its paint, cabin and pictures went to the card only when the player
 // got in, and the game stood still for that long.
 let warming=0,culled=null
 function warmOwn(dt,x,z,driving){
  if(warming<0)return false
  if(!driving&&!parkedM4&&warming<20){
   if(!culled){culled=[];vehicle.traverse(o=>{if(o.frustumCulled){culled.push(o);o.frustumCulled=false}})}
   warming+=dt;vehicle.scale.setScalar(.002);vehicle.position.set(x,ground(x,z)-.4,z);return true
  }
  warming=-1;vehicle.scale.setScalar(1);for(const o of culled||[])o.frustumCulled=true;culled=null
  return false
 }
 function syncCar(x,z,yaw){
  if(warming>=0)warmOwn(0,x,z,true)
  vehicle.visible=true
  align(vehicle,car.sx-car.x+x,car.sz-car.z+z,car.syaw-car.yaw+yaw)
 }
 function tick(t,dt,x,z,yaw,driving,air){
  if(grains<=60)rehearse(dt,x,z)
  const tiny=warmOwn(dt,x,z,driving)
  vehicle.visible=driving||parkedM4||tiny;onFoot=!driving&&!air
  vehicle.userData.night=night()
  vehicle.userData.animateDoors?.(dt,vehicle.visible?car.speed:1)
  swinging?.car?.root.userData.animateDoors?.(dt,driving?1:0)
  if(driving){align(vehicle,car.sx-car.x+x,car.sz-car.z+z,car.syaw-car.yaw+yaw);pose(car)}
  world.move(dt,offRoad)
  cam?.updateMatrixWorld?.()
  view.update()
  drawParking()
  const now=hour(),dark=night(),inView=(a,b)=>(a-x)**2+(b-z)**2<170**2&&view.person({x:a,z:b,y:cam?cam.position.y-1:0})
  evening.step(dt,now,meet(now,dark),i=>inView(meetCars[i].x,meetCars[i].z),comeOrGo)
  models?.evening?.(dt,now,dark,inView)
  try{company.step(dt,{x,z,hour:now,night:dark,seen:inView,cars:fleet.view,driver:driving&&!air?{x,z,yaw,speed:abs(car.speed)}:null})}catch(e){console.error('[traffic] guests',e)}
  fleet.tick(dt,x,z,yaw,driving,air)
  if(fleet.view.length>12){moving.build(fleet.view);indexed=true}
  try{walkersOnFoot.tick(dt,x,z,yaw,driving,air,car.speed)}finally{indexed=false}
 }
 function endRehearsal(){
  // The initial shader gate drained. Keep material references, release the
  // temporary draw calls instead of redrawing both cars for 20 to 60 seconds.
  if(grain)scene.remove(grain)
  grains=Infinity
  if(warming>=0&&!parkedM4){warmOwn(0,0,0,true);vehicle.visible=false}
 }
 return {syncCar,endRehearsal,car,road,collision,nearCar,hasGarage:!!vehicle.userData.lift,
  // Another car in place of the present one, only while it stands still.
  nextCar(){
   if(!vehicle.visible||warming>=0||Math.abs(car.speed)>.4||!vehicle.userData.nextCar)return ''
   const title=vehicle.userData.nextCar();if(!title)return ''
   car.reset(car.x,car.z,car.yaw);pose(car);return title
  },
  // Any car of the street within three metres of a player on foot. takeCar puts it under him.
  carNear:(x,z,reach)=>world.nearest(x,z,reach),
  takeCar(x,z,reach){const b=world.nearest(x,z,reach);if(!b)return null;const at=world.take(b);if(at)taken(b);car.warm=!!at?.warm;return at},
  ownCar(){const mine=vehicle.userData.mine?.(),w=wrecks.find(w=>w.car===mine);world.own();car.use(driveSpec(vehicle.userData.key));sit(w?.netId,null,true)},carHint:(x,z)=>onFoot?world.hint(x,z):'',
  get carTitle(){return vehicle.userData.title||vehicle.userData.model||''},exitPoint,leaveCar,tick,restore,
  join(o){
   friends=netPeople({scene,cam,neighbours,ground,align,vehicle,night,boxes:friendCars,level:(a,b,c)=>span?.auto(a,b,c)||0,wall:(a,b)=>!!blocked(a,b)||!!span?.blocked(a,b,0),...o,seen:a=>view.person(a)})
   // Being hit by the car of another player is like being hit by any other.
   const near=walkersOnFoot.carsAt
   walkersOnFoot.carsAt=(a,b)=>{const l=near(a,b);for(const q of friendCars)if((q.x-a)**2+(q.z-b)**2<144)l.push({x:q.x,z:q.z,yaw:q.yaw,vx:q.vx,vz:q.vz,hw:q.width,hl:q.length,y:ground(q.x,q.z)+.125+q.level,tall:q.bus?2.9:0,speed:q.speed,own:false});return l}
   return friends
  },
  seat(){const u=vehicle.userData;return Object.assign(seatNow,{key:u.key,model:u.key,look:vehicle.children.find(c=>c.userData.look)?.userData.look||null})},
  nameSeat(id){seatNow.id=id;seatNow.from=null},
  leftCar:()=>wrecks[wrecks.length-1]?.left?wrecks[wrecks.length-1]:null,
  dropCar,strangerCar,hideParked,strangers:()=>wrecks.filter(w=>w.netCar).map(w=>w.netId),
  toggleDoors(){
   if(vehicle.visible&&warming<0){if(Math.abs(car.speed)<.4)vehicle.userData.toggleDoors?.();return}
   // On foot the doors of the car beside the player.
   const b=world.nearest(car.x,car.z,4);b?.car?.root.userData.toggleDoors?.();if(b?.car)swinging=b
  },
  traffic:fleet.view,sound:fleet.sound,company,vehicle,
  inView:(a,b)=>hypot(a-cam.position.x,b-cam.position.z)<190&&view.person({x:a,z:b,y:ground(a,b)}),
  // Everybody on foot near the player, the people of the cars included.
  get walkers(){return company.people.length?[...walkersOnFoot.shown,...company.people]:walkersOnFoot.shown},conversation:(x,z)=>walkersOnFoot.conversation(x,z)||(onFoot?world.hint(x,z):''),talk:walkersOnFoot.talk,crowd:walkersOnFoot,honk:walkersOnFoot.honk,wrecks}
}
