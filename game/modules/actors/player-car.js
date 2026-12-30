// The car the player drives. The first one is the openly licensed BMW M3 (E46),
// taken from its full source model: doors, cabin, brakes and reversing lamps.
// Any street car of fleet.js can follow it, and the hand made M4 stays in the
// row. Every car keeps the contract of m4.js: {root,pose}, wheel pivots on the
// root and a body group that carries roll, pitch, damage and lights.
import * as T from 'three'
import {fit} from './engine/e46-fit.js'
import {finishBody} from './coachwork.js'
import {dressWheel} from './wheel-details.js'
import {currentKit,rolling} from './car-kit.js'
import {useFleet,hasFleet,fleetParts} from './fleet.js'
import {SPECS} from './car-specs.js'
import {m4,bake,heroLook,heroLamps,plateMesh,finishPaint} from './m4.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const {abs,min,max,PI}=Math
function frame(model,chassis){
 const root=new T.Group(),body=new T.Group()
 root.name='Player sedan';Object.assign(root.userData,{model,chassis,status:'estimated'})
 body.name=model;root.add(body)
 return {root,body}
}
// Every connected shell of a mesh, as lists of its corner numbers.
function shells(geo,cook){
 const p=geo.attributes.position,ix=geo.index?geo.index.array:Uint32Array.from({length:p.count},(_,i)=>i),place=new Map(),id=[]
 for(let i=0;i<p.count;i++){
  const k=Math.round(p.getX(i)*2000)+','+Math.round(p.getY(i)*2000)+','+Math.round(p.getZ(i)*2000)
  if(!place.has(k))place.set(k,place.size);id[i]=place.get(k)
 }
 const up=Array.from({length:place.size},(_,i)=>i),top=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i}
 for(let i=0;i<ix.length;i+=3){up[top(id[ix[i]])]=top(id[ix[i+1]]);up[top(id[ix[i+1]])]=top(id[ix[i+2]])}
 const out=new Map(),v=new T.Vector3()
 for(let i=0;i<ix.length;i++){
  const k=top(id[ix[i-i%3]]);let s=out.get(k)
  if(!s)out.set(k,s={list:[],box:new T.Box3()})
  if(cook)(s.offsets??=[]).push(i)
  s.list.push(ix[i]);s.box.expandByPoint(v.fromBufferAttribute(p,ix[i]))
 }
 return [...out.values()]
}
// A mesh with only the given corners of another one.
function cut(mesh,list){
 const size=mesh.geometry.attributes.position.count,seen=new Uint32Array(size),order=[]
 const index=new Uint32Array(list.length)
 for(let i=0;i<list.length;i++){
  const v=list[i]
  if(!seen[v]){order.push(v);seen[v]=order.length}
  index[i]=seen[v]-1
 }
 const geo=new T.BufferGeometry()
 for(const [name,a] of Object.entries(mesh.geometry.attributes)){
  const n=a.itemSize,to=new Float32Array(order.length*n)
  order.forEach((v,i)=>{for(let k=0;k<n;k++)to[i*n+k]=a.getComponent(v,k)})
  geo.setAttribute(name,new T.BufferAttribute(to,n))
 }
 geo.setIndex(new T.BufferAttribute(order.length>65535?index:new Uint16Array(index),1))
 const m=new T.Mesh(geo,mesh.material);m.name=mesh.name;m.castShadow=!mesh.material.transparent;m.receiveShadow=true
 return m
}
// The M3 stands with its axles where the driving model expects their middle.
const SHIFT=.11
// The doors of the source are shells of their own. Their extent in metres,
// before the shift: height, front and rear edge.
const DOOR={y:[.26,1.36],z:[-.86,.6]}
// One draw per moving door for the trim, armrest, latch and speaker.
function trimCard(side,material,skin,cook){
 const parts=[]
 function part(g,color,x,y,z){
  if(g.index)g=g.toNonIndexed()
  g.translate(side*x,y,z+SHIFT)
  const tint=new T.Color(color),colors=new Float32Array(g.attributes.position.count*3)
  for(let i=0;i<colors.length;i+=3)tint.toArray(colors,i)
  g.setAttribute('color',new T.BufferAttribute(colors,3));parts.push(g)
 }
 const pad=(w,h,d,r,c,x,y,z)=>part(new RoundedBoxGeometry(w,h,d,1,r),c,x,y,z)
 // Bridge the empty cavity between the inner card and the curved door shell.
 // Sample in closed-door body coordinates before applying hinge transforms.
 if(skin){
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(side,0,0),.75,.96)
  const panel=new T.Mesh(skin.geometry,skin.material)
  const liner=new T.BoxGeometry(.1,.496,1.15,1,6,10)
  const p=liner.attributes.position,key=doorKey(skin.geometry),saved=fit.liners[side]
  const ready=!cook&&key&&saved?.key===key&&saved.x.length===p.count
  for(let i=0;i<p.count;i++){
   if(ready){p.setX(i,saved.x[i]);continue}
   let x=.749
   if(side*p.getX(i)>0){
    ray.ray.origin.set(0,p.getY(i)+.60,p.getZ(i)-.16+SHIFT)
    x=(ray.intersectObject(panel,false)[0]?.distance??.80)-.002
   }
   p.setX(i,side*x)
  }
  if(cook)cook.liners[side]={key,x:Array.from({length:p.count},(_,i)=>p.getX(i))}
  liner.computeVertexNormals()
  part(liner,0x181b1d,0,.60,-.16)
 }
 pad(.04,.50,1.16,.018,0x16191b,.74,.60,-.16)
 pad(.018,.22,.84,.008,0x303337,.716,.692,-.17)
 pad(.012,.014,.96,.005,0x93989a,.705,.802,-.16)
 pad(.056,.043,.45,.018,0x1b1e21,.691,.632,-.14)
 pad(.026,.033,.14,.012,0xb5b9bc,.694,.741,-.38)
 pad(.045,.087,.55,.018,0x25282b,.703,.432,-.03)
 for(const [r,x,c] of [[.078,.715,0x494c4e],[.07,.712,0x0e1012]])
  part(new T.CircleGeometry(r,24).rotateY(-side*PI/2),c,x,.477,-.56)
 const card=new T.Mesh(mergeGeometries(parts),material)
 card.name='E46 inner trim';card.receiveShadow=card.castShadow=true
 return card
}
// A compact sequence of index ranges preserves the source winding and
// connected-shell order. Changed meshes still go through the full solver.
function doorKey(g){
 let a=19,b=37
 const p=g.attributes.position
 if(!g.index||p.isInterleavedBufferAttribute||!(p.array instanceof Float32Array))return null
 const coords=new Uint32Array(p.array.buffer,p.array.byteOffset,p.array.length)
 for(const array of [coords,g.index.array])for(let i=0;i<array.length;i++){
  a=Math.imul(a^array[i],16777619);b=Math.imul(b^array[i],1597334677)
 }
 return a+'.'+b
}
function splitBody(m,cook){
 const g=m.geometry,key=doorKey(g),data=fit.meshes[m.name]
 if(!cook&&key&&data?.key===key){
  const ix=g.index.array
  return data.parts.map(runs=>{
   let count=0
   for(let i=1;i<runs.length;i+=2)count+=runs[i]
   const dst=new ix.constructor(count)
   for(let i=0,j=0;i<runs.length;i+=2){
    dst.set(ix.subarray(runs[i],runs[i]+runs[i+1]),j)
    j+=runs[i+1]
   }
   return dst
  })
 }
 const parts=[[],[],[]],ranges=[[],[],[]]
 for(const {list,box:{min:a,max:b},offsets} of shells(g,cook)){
  const side=a.x>.42?1:b.x<-.42?-1:0
  const inside=side&&max(abs(a.x),abs(b.x))>.68&&a.y>DOOR.y[0]&&b.y<DOOR.y[1]&&a.z>DOOR.z[0]+SHIFT&&b.z<DOOR.z[1]+SHIFT&&b.z-a.z>.08
  const k=inside?(side<0?0:1):2
  for(const v of list)parts[k].push(v)
  if(cook){
   const r=ranges[k]
   for(const offset of offsets){
    if(r.length&&r.at(-2)+r.at(-1)===offset)r[r.length-1]++
    else r.push(offset,1)
   }
  }
 }
 if(cook)cook.meshes[m.name]={key,parts:ranges}
 return parts
}
// car_e46 LOD0 packs the wheel, hub, dash and gear lever into body_seat.
// Group their indexed triangles at the end once. The driver view can then
// use the working instruments without hiding seats, doors or exterior trim.
function fitDriverView(root,g){
 const ix=g.index?.array
 if(ix?.length!==9495)return
 const start=222,end=2871,controls=ix.slice(start,end)
 ix.copyWithin(start,end)
 const keep=ix.length-controls.length
 ix.set(controls,keep)
 root.userData.driverView=active=>g.setDrawRange(0,active?keep:Infinity)
}
export function e46(cook=null){
 const kit=currentKit(),scene=kit.models.get('car_e46').scene
 const {root,body}=frame('BMW M3','E46'),{own,paint,tailM,revM,headM}=heroLook(0x3f454a),marks={},wheels=[]
 paint.name='M3 anthracite metallic'
 const shell=scene.getObjectByName('LOD0'),tyre=scene.getObjectByName('WHEEL')
 shell.traverse(o=>{if(/^(wheel_|lamp_)/.test(o.name)&&!o.isMesh)marks[o.name]=o.position.clone()})
 const dress=m=>{
  m.material=own(m.material)
  if(m.geometry.attributes.color)m.material.vertexColors=true
  if(!m.material.transparent)m.material.side=T.DoubleSide
  return m
 }
 const hinges=[-1,1].map(side=>{
  const joint=new T.Group();joint.name=side<0?'Driver hinge':'Passenger hinge'
  joint.position.set(side*.84,.6,-.8+SHIFT);body.add(joint);return joint
 })
 const hang=(m,side)=>{const j=hinges[side<0?0:1];m.position.copy(j.position).negate();j.add(m)}
 for(const m of bake(shell)){
  if(/^plate/.test(m.name)){
   m.geometry.computeBoundingBox()
   if(typeof document!=='undefined'){
    const b=m.geometry.boundingBox,z=(b.min.z+b.max.z)/2,plate=plateMesh()
    plate.position.set(0,(b.min.y+b.max.y)/2,z+SHIFT+(z<0?-.006:.006));plate.rotation.y=z<0?PI:0;plate.name='plate';body.add(plate)
   }
   continue
  }
  dress(m);m.geometry.translate(0,0,SHIFT)
  if(m.name==='body_seat')fitDriverView(root,m.geometry)
  if(!/seat|head|tail|rev/.test(m.name)){
   const [left,right,keep]=splitBody(m,cook)
   if(left.length)hang(cut(m,left),-1)
   if(right.length)hang(cut(m,right),1)
   if(keep.length)body.add(cut(m,keep))
  }else body.add(m)
 }
 finishPaint(body,paint,'e46',SHIFT)
 const card=new T.MeshStandardMaterial({name:'M3 door card',vertexColors:true,roughness:.72})
 for(const side of [-1,1])hang(trimCard(side,card,hinges[side<0?0:1].children.find(o=>o.material===paint),cook),side)
 let open=0,angle=0
 root.userData.toggleDoors=()=>{open=open?0:1}
 root.userData.animateDoors=(dt,speed)=>{
  if(abs(speed)>.45)open=0
  angle=min(1,max(0,angle+min(.1,dt)*(open?1.48:-1.95)))
  const swing=angle*angle*(3-2*angle)*1.02
  hinges[0].rotation.y=-swing;hinges[1].rotation.y=swing
 }
 const parts=bake(tyre).map(dress),reach=max(...parts.filter(m=>m.material.name.endsWith('rubber')).map(m=>{m.geometry.computeBoundingBox();return m.geometry.boundingBox.max.y}))
 for(const [name,at] of Object.entries(marks)){
  if(!name.startsWith('wheel_'))continue
  const isFront=name[6]==='F',s=at.x<0?-1:1,pivot=new T.Group(),wheel=new T.Group(),pad=new T.Group(),k=at.y/reach
  pivot.name=(isFront?'Front':'Rear')+(s<0?' left':' right')
  pivot.position.set(at.x,at.y,at.z+SHIFT)
  // The red caliper stays on the knuckle.
  for(const m of parts)(m.name.includes('red')?pad:wheel).add(m.clone())
  wheel.scale.set(s*k,k,k);pad.scale.copy(wheel.scale)
  pivot.add(wheel,pad);root.add(pivot);wheels.push({pivot,wheel,isFront,r:at.y,s})
 }
 if(wheels.length!==4||!hinges[0].children.length)throw Error('car_e46 lacks its wheels or doors')

 const roll=rolling(wheels,marks.wheel_RL.z-marks.wheel_FL.z)
 function pose(car){
  body.rotation.set(car.pitch||0,0,car.roll||0);body.position.y=car.heave||0
  heroLamps(root,car,headM,tailM,revM)
  roll(car)
 }
 return {root,pose}
}
// Fleet models supply red rear lenses but no reverse switch. Pick a point
// inside a broad rear-facing lens triangle. The mirrored clear chambers are
// shaded directly on those lenses, so they follow each body's curvature.
function reversing(body){
 const g=body.geometry,{hub,position:p}=g.attributes,ix=g.index.array
 const region=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),n=new T.Vector3()
 let best=0
 for(let i=0;i<g.groups[0].count;i+=3){
  const j=ix[i]
  if(hub.getW(j)!==5||p.getZ(j)<.5||p.getX(j)<.25)continue
  a.fromBufferAttribute(p,j);b.fromBufferAttribute(p,ix[i+1]);c.fromBufferAttribute(p,ix[i+2])
  b.sub(a);c.sub(a);n.crossVectors(b,c)
  if(n.z<=0||n.z*n.z<n.lengthSq()*.25)continue
  const score=n.z*(a.y<.5?.1:1)
  if(score>best){
   best=score
   region.set(a.x+(b.x+c.x)/3,a.y+(b.y+c.y)/3,0)
  }
 }
 if(!best)return null
 const mat=body.material[0],compile=mat.onBeforeCompile,key=mat.customProgramCacheKey()
 mat.customProgramCacheKey=()=>key+'/reverse1'
 mat.onBeforeCompile=function(shader,renderer){
  compile.call(this,shader,renderer)
  shader.uniforms.reverseRegion={value:region}
  shader.fragmentShader='uniform vec3 reverseRegion;\n'+shader.fragmentShader.replace(
   'totalEmissiveRadiance+=carGlow;',String.raw`
   if(kind==5&&carSite.z>.5){
    vec2 d=abs(vec2(abs(carSite.x),carSite.y)-reverseRegion.xy);
    float clearLamp=1.-smoothstep(.003,.006,length(max(d-vec2(.037,.009),vec2(0.))));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.43,.46,.49)*carTone.a,clearLamp);
    carGlow=mix(carGlow,vec3(2.9,3.3,3.6)*reverseRegion.z,clearLamp);
   }
   totalEmissiveRadiance+=carGlow;`)
 }
 return region
}
// Any car of the street, in any paint: look is the one of the parked or driven original.
export function streetCar(model,title,chassis,tone,look){
 if(!hasFleet(model))throw Error('no street car '+model)
 const parts=fleetParts(model,tone||0x777777,look),{root,body}=frame(title,chassis),z=parts.wheels.map(w=>w.z),mid=(min(...z)+max(...z))/2
 finishBody(parts.body.geometry,model)
 parts.body.geometry.translate(0,0,-mid);body.add(parts.body)
 const reverse=reversing(parts.body)
 // What sits on the roof, such as the light bar of the police.
 for(const o of parts.fittings){o.position.z-=mid;body.add(o)}
 const wheels=parts.wheels.map(({mesh,x,y,z})=>{
  const pivot=new T.Group(),wheel=new T.Group(),isFront=z<mid,s=x<0?-1:1
  pivot.name=(isFront?'Front':'Rear')+(s<0?' left':' right');pivot.position.set(x,y,z-mid)
  dressWheel(mesh.geometry,x,y,model)
  wheel.add(mesh);pivot.add(wheel);root.add(pivot)
  return {pivot,wheel,isFront,r:y,s}
 })
 const roll=rolling(wheels,2*(max(...z)-mid))
 root.userData.look=look||parts.body.material[0]?.userData?.look
 return {root,mid,pose(car){
  body.rotation.set(car.pitch||0,0,car.roll||0);body.position.y=car.heave||0
  if(reverse)reverse.z=car.gear<0?1:0
  parts.lamps(root.userData.night||0,!!car.braking);roll(car)
 }}
}
export const ROW=[
 ['BMW M3 (E46)',e46,'e46'],
 ['BMW 4 (F32)',()=>streetCar('bmw4','BMW 4','F32',0x3b4045),'bmw4'],
 ['VW Golf IV',()=>streetCar('golf4','VW Golf IV','1J',0x16233b),'golf4'],
 ['VW Golf II',()=>streetCar('golf2','VW Golf II','19E',0x7c1218),'golf2'],
 ['VW Passat',()=>streetCar('passat','VW Passat','B5.5',0x6f757a),'passat'],
 ['VW Tiguan',()=>streetCar('tiguan','VW Tiguan','AD1',0xd9dad6),'tiguan'],
 ['Mercedes-Benz E (W212)',()=>streetCar('merc','Mercedes-Benz E','W212',0x0b0c0e),'merc'],
 ['Audi Q7',()=>streetCar('q7','Audi Q7','4M',0x1c1f23),'q7'],
 ['Zastava 101',()=>streetCar('zastava','Zastava 101','101',0xc7b48b),'zastava'],
   ['Fiat Punto',()=>streetCar('punto','Fiat Punto II','Punto',0x274b72),'punto'],
   ['Fiat 126p',()=>streetCar('fiat126','Fiat 126p','126',0xa31a17),'fiat126'],
   ['VW Jetta II',()=>streetCar('jetta','VW Jetta II','Jetta',0x1c3528),'jetta'],
   ['Scania tegljač',()=>streetCar('scania','Scania tegljač','R',0xdddcd6),'scania'],
 ['BMW M4',m4,'m4']
]
// One place in the scene that always holds a complete car. A model that does
// not load is skipped, and the coded M4 needs no asset at all.
//
// Besides the row of own cars it can hold any car of the street:
//   root.userData.key            model of the present car, for car-specs.js
//   root.userData.build(b)       makes a car like b {model,look}, without putting it in
//   root.userData.lift()         takes the present car out and returns it
//   root.userData.put(car)       puts a car in
export function playerCar(first=0){
 const kit=currentKit()
 if(!kit||!useFleet(kit)&&!kit.has('car_e46')){const bare=m4();bare.root.userData.key='m4';return bare}
 const root=new T.Group(),made=new Map()
 root.name='Player car'
 let at=-1,now=null
 function put(car){
  if(now)root.remove(now.root)
  now=car;root.add(car.root)
  car.root.position.set(0,0,0);car.root.rotation.set(0,0,0);car.root.visible=true
  Object.assign(root.userData,{driverView:car.root.userData.driverView,model:car.root.userData.model,chassis:car.root.userData.chassis,title:car.title,key:car.key,own:!car.taken,status:'estimated'})
  return car
 }
 function lift(){const car=now;if(car){root.remove(car.root);root.userData.driverView=undefined;now=null}return car}
 const drop=car=>car.root.traverse(o=>{if(o.isMesh)o.geometry.dispose()})
 function take(i){
  for(let tries=0;tries<ROW.length;tries++){
   const k=((i+tries)%ROW.length+ROW.length)%ROW.length
   try{
    let next=made.get(k)
    if(!next){next=ROW[k][1]();next.title=ROW[k][0];next.key=ROW[k][2]}
    made.set(k,next)
    // Two built cars at most: the present one and the one before it.
    for(const [old,car] of made)if(old!==k&&old!==at){drop(car);made.delete(old)}
    at=k;put(next)
    return ROW[k][0]
   }catch(e){console.error('[cars] '+ROW[k][0]+' did not load, taking the next car',e)}
  }
 }
 take(first)
 if(!now){const bare=m4();bare.root.userData.key='m4';return bare}
 Object.assign(root.userData,{put,lift,drop,
  // The own car, wherever it was left.
  own:true,mine:()=>made.get(at),
  build(b){
   const spec=SPECS[b.model],car=streetCar(b.model,spec?.title||b.model,'',0,b.look)
   car.title=spec?.title||b.model;car.key=b.model;car.look=b.look;car.taken=true
   return car
  }})
 root.userData.nextCar=()=>now?.taken?'':take(at+1)
 root.userData.toggleDoors=()=>now?.root.userData.toggleDoors?.()
 root.userData.animateDoors=(dt,speed)=>now?.root.userData.animateDoors?.(dt,speed)
 return {root,pose(car){if(!now)return;now.root.userData.night=root.userData.night;now.pose(car)}}
}
