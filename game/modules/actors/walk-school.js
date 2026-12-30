// Školska and the Prva school chapel forecourt. See walk-school.md.
import {retire} from './geo-shell.js'
import {soften} from './soft-box.js'
import {place} from './school-kit.js'
import {frame as schoolFrame,shedOutline,archOutline} from './school-block.js'
import {trees as parkTrees,yardTrees} from './school-park.js'
import {thujas,court,level} from './school-chapel.js'
import {AMK,amk,prepareLot} from './school-lot.js'
import {schoolHouses,prepareHouses,housesPaved,clipped} from './school-houses.js'
const {sin,cos,atan2,hypot,min,max,ceil,PI}=Math
const X=0,Z=0,A=0,C=cos(A),S=sin(A)
const world=(u,v)=>[X+C*u-S*v,Z+S*u+C*v]
const local=(x,z)=>[C*(x-X)+S*(z-Z),C*(z-Z)-S*(x-X)]
// Both houses on Školska, the workshop shed, the old house by the park and a map outline in
// the north yard where the film shows only asphalt.
const SHED=238691546,OLD=238691549,NONE=238691543,ids=[238965764,238965762,SHED,OLD,NONE,AMK]
const prepared=new WeakMap()
export function prepareWalkSchool(D,housingData={},corridorData={}){
 if(prepared.has(D))return
 const omit=new Set(),sites=new Map()
 D.blocks.forEach(([points,id],j)=>{
  if(ids.includes(id)){omit.add(j);sites.set(id,points.map(p=>local(...p)))}
 })
 for(const [target,key] of [[housingData,'doors'],[housingData,'links'],[corridorData,'facades']])
  if(target?.[key])target[key]=target[key].filter(q=>!omit.has(q[0]))
 if(D.trees){
  D.trees=D.trees.filter(([x,z])=>!(
    (x> -508&&x< -474&&z> -779&&z< -702)||
    (x> -484&&x< -426&&z> -708&&z< -683)||ofSchool(x,z)))
  // Traced from above in the drone film: park, both yards, the chapel hedge, the street.
  D.trees.push([-502.43,-770.15,9.52],[-479.83,-768.93,7.45],...thujas,...clipped,
   ...[...parkTrees,...yardTrees].map(([s,t,...rest])=>[...place(schoolFrame,s,t),...rest]))
 }
 for(const [id,p] of [[SHED,shedOutline],[OLD,archOutline],[AMK,amk]]){const b=D.blocks.find(q=>q[1]===id);if(b)b[0]=p.map(q=>q.slice())}
 retire(D,NONE);prepareHouses(D);prepareLot(D)
 prepared.set(D,sites)
}
// The grounds of the school and its park in the frame of the building.
function ofSchool(x,z){
 const a=x-schoolFrame.x,b=z-schoolFrame.z,s=a*schoolFrame.c-b*schoolFrame.s,t=a*schoolFrame.s+b*schoolFrame.c
 return s<82&&t<43&&(s> -12?t> -42:s> -44&&t> -8)
}
function contains(p,u,v,r){
 let inPoly=false
 for(let i=0,j=p.length-1;i<p.length;j=i++){
  const [x,z]=p[j],[a,b]=p[i],dx=a-x,dz=b-z
  if((z>v)!==(b>v)&&u<x+(v-z)*dx/dz)inPoly=!inPoly
  const t=min(1,max(0,((u-x)*dx+(v-z)*dz)/(dx*dx+dz*dz||1)))
  if((u-x-t*dx)**2+(v-z-t*dz)**2<r*r)return true
 }
 return inPoly
}
function hidePrevious({chunks=[],mats={}},sites){
 const materials=new Set(['glass','wood','metal','ivory','apricot','pink','white','cream','blue','flat',
 'tile','tileRed','seam','shop','workshop','hall','vitrine','rust','sand','trim','silver','charcoal','skyglass','stone'].map(k=>mats[k]).filter(Boolean))
 const bounds=Array.from(sites.values(),p=>{
  const xs=p.map(q=>q[0]),zs=p.map(q=>q[1])
  return {p,x:min(...xs)-1.22,X:max(...xs)+1.22,z:min(...zs)-1.22,Z:max(...zs)+1.22}
 })
 for(const [m,s] of chunks){
  if(!materials.has(m.material))continue
  const [u,v]=local(s.center.x,s.center.z),r=s.radius
  const possible=bounds.filter(b=>u+r>b.x&&u-r<b.X&&v+r>b.z&&v-r<b.Z)
  if(!possible.length)continue
  const a=m.geometry.attributes.position,p=a.array
  let changed=false
  for(let i=0;i<p.length;i+=9){
   const [x,z]=local((p[i]+p[i+3]+p[i+6])/3,(p[i+2]+p[i+5]+p[i+8])/3)
   for(const b of possible)if(x>b.x&&x<b.X&&z>b.z&&z<b.Z&&contains(b.p,x,z,1.16)){
    p.copyWithin(i+3,i,i+3);p.copyWithin(i+6,i,i+3);changed=true
    break
   }
  }
  if(changed)a.needsUpdate=true
 }
}
export function walkSchool(city){
 const {T,D,scene,ground}=city
 prepareWalkSchool(D)
 const sites=prepared.get(D)
 hidePrevious(city,sites)
 const sections=[],solids=[],surfaces=[]
 const G=(u,v)=>ground(...world(u,v))
 function collider(u,v,w,d,angle=0){
  const c=cos(angle),s=sin(angle)
  const p=[[1,-1],[1,1],[-1,1],[-1,-1]].map(([x,z])=>world(u+(x*c*w-z*s*d)*.5,v+(x*s*w+z*c*d)*.5))
  solids.push(p)
 }
 const mat=(roughness,metalness,finish)=>{
  const m=new T.MeshStandardMaterial({roughness,metalness,side:T.DoubleSide})
  if(finish)m.userData.cityFinish=finish
  return m
 }
 const materials=[mat(.85,0,'masonry'),mat(.4,.52,'metal'),mat(.183,.38,'shopGlass'),mat(.89,0,'paved'),mat(.679,.018)]
 const unit=new T.BoxGeometry(),tube=new T.CylinderGeometry(.5,.5,1,16)
 const scratch=new T.Object3D(),col=new T.Color(),up=new T.Vector3(0,1,0),dir=new T.Vector3()
 function mesh(parent,xyz,uv,colors,m,shadow=true){
  if(!xyz.length)return
  const g=new T.BufferGeometry()
  for(const [name,arr,size] of [['position',xyz,3],['uv',uv,2],['color',colors,3]])if(arr)
   g.setAttribute(name,new T.Float32BufferAttribute(arr,size))
  g.computeVertexNormals()
  const surface=new T.Mesh(g,m)
  surface.castShadow=shadow;surface.receiveShadow=true;parent.add(surface)
 }
 let part
 function section(name,u,v,r){
  const body=new T.Group(),detail=new T.Group()
  body.name=name;detail.name=name+' · detalji'
  for(const g of [body,detail]){
   g.rotation.y=-A;g.position.set(X,0,Z);scene.add(g)
  }
  part={body,detail,x:world(u,v)[0],z:world(u,v)[1],r,batches:new Map(),panels:new Map(),labels:[],st:[]}
  sections.push(part)
 }
 function commit(){
  const {body,detail,batches,panels,labels,st}=part
  for(const {items,k,near,g} of batches.values()){
   const model=new T.InstancedMesh(g,materials[k],items.length)
   items.forEach(([matrix,color],i)=>{model.setMatrixAt(i,matrix);model.setColorAt(i,col.setHex(color))})
   model.castShadow=!near&&k!==2&&k!==3;model.receiveShadow=true
   model.computeBoundingSphere()
   ;(near?detail:body).add(model);soften(T,model,{ground})
  }
  for(const {xyz,rgb,uv,k,near} of panels.values()){
   const m=materials[k].clone()
   m.vertexColors=true
   mesh(near?detail:body,xyz,uv,rgb,m,!near&&k!==3)
  }

  batches.clear();panels.clear();part.labels=null;part.st=null
 }
 function add(t,k,near,g){
  const key=g.id*20+(near?10:0)+k
  if(!part.batches.has(key))part.batches.set(key,{items:[],k,near,g})
  scratch.updateMatrix()
  part.batches.get(key).items.push([scratch.matrix.clone(),t])
 }
 function face(color,points,k=0,near=false){
  const id=k+(near?10:0)
  if(!part.panels.has(id))part.panels.set(id,{xyz:[],rgb:[],uv:[],k,near})
  const {xyz,rgb,uv}=part.panels.get(id)
  col.setHex(color)
  const pt=([u,y,v])=>{xyz.push(u,y,v);rgb.push(col.r,col.g,col.b);uv.push(.37*u+.07*v,.36*y+.26*v)}
  for(let i=1;i<points.length-1;i++){pt(points[0]);pt(points[i]);pt(points[i+1])}
 }
 function frame(u,v,a=0,h=G(u,v)){
  const c=cos(a),s=sin(a)
  const p=(x,y,z)=>[u+c*x-s*z,h+y,v+s*x+c*z]
  function b(t,x,y,z,w,height,d,k=0,near=false,angle=0,pitch=0,roll=0,g=unit){
   scratch.position.set(...p(x,y+height*.5,z))
   scratch.scale.set(w,height,d);scratch.rotation.set(pitch,-a-angle,roll,'YXZ')
   add(t,k,near,g)
  }
  function pipe(t,i,j,d,k=1,near=true){
   const l=p(...i),r=p(...j)
   scratch.position.set(...l.map((x,i)=>(x+r[i])*.5))
   dir.set(r[0]-l[0],r[1]-l[1],r[2]-l[2])
   scratch.scale.set(d,dir.length(),d)
   scratch.quaternion.setFromUnitVectors(up,dir.normalize())
   add(t,k,near,tube)
  }
  const f=(tone,pts,k=0,near=false)=>face(tone,pts.map(r=>p(...r)),k,near)
  return {p,b,pipe,f,h,u,v}
 }

 // Walk 23:55 and 24:12. The paved walk is aligned to the chapel door.
 section('I ulica · prilaz kapelici',-491,-746,48)
 {
  const f=frame(0,0,0,0)
  // The slabs of the forecourt are built with the chapel, this is their walking height.
  surfaces.push([court[0][0],court[1][0],court[0][1],court[2][1],level])
  const wall=(x,z,u,v,style)=>{
   const span=hypot(u-x,v-z),n=ceil(span/2.597),a=atan2(v-z,u-x)
   const at=(i,h)=>{const X=x+(u-x)*i/n,Z=z+(v-z)*i/n;return [X,G(X,Z)+h,Z]}
   const painted=style===0,t=painted?0xcacac1:0x6f5042
   for(let i=0;i<n;i++){
    const a0=at(i,.139),b0=at(i+1,.139)
    f.pipe(t,at(i,.072),at(i,1.495),.074,1,false)
    f.pipe(t,at(i,.275),at(i+1,.275),.047,1,false)
    f.pipe(0x716b60,a0,b0,.196,0,false)
    if(painted){
     for(let j=0;j<13;j++){
      const q=i+j/13,T=1.184+.205*(2*j/13-1)**2
      const y=at(q,T)
      f.b(0xd3d3c9,y[0],y[1]-T+.168,y[2],.039,T,.035,1,true,a)
      f.pipe(t,at(q,T-.04),at(q+1/13,1.144+.205*(2*(j+1)/13-1)**2),.037)
     }
    }else{
     f.pipe(t,at(i,1.12),at(i+1,1.12),.047,1,false)
     f.pipe(t,at(i,1.12),at(i+.127,1.431),.045)
     f.pipe(t,at(i+.127,1.431),at(i+.873,1.431),.044)
     f.pipe(t,at(i+.873,1.431),at(i+1,1.12),.045)
     const corner=at(i,1.485)
     f.b(0x98816b,corner[0],corner[1],corner[2],.094,.037,.091,1,true,a)
     for(let j=1;j<=12;j++)f.pipe(0x7c7267,at(i+j/13,.25),at(i+j/13,1.12),.017)
     for(let j=1;j<=4;j++)f.pipe(0x7c7267,at(i,.255+.173*j),at(i+1,.255+.173*j),.014)
    }
   }
   f.pipe(t,at(n,.076),at(n,1.492),.079,1,false)
   collider((x+u)/2,(z+v)/2,span,.137,a)
  }
  wall(-508.34,-776.97,-506.11,-755.3,0)
  wall(-505.68,-749.9,-505.239,-746.134,0)
  wall(-505.239,-746.134,-481.1,-748,1)
  wall(-504.397,-740.211,-502.72,-725.199,1)
  wall(-502.72,-725.199,-498.437,-709.116,1)
  wall(-498.437,-709.116,-494.731,-704.924,1)
  // Keep the road crossing and the gate clear.
  for(let j=0;j<8;j++){
   const q=frame(-510.296+j*.936,-743.044-j*.071,-.084)
   q.b(0xe3dfd3,0,.092,0,.472,.024,2.931,3)
  }
 }
 commit()
 // OSM 238965764 and 238965762, see school-houses.js. Until December 2026 only the first
 // was built here, with a hipped roof and a faceted street end.
 section('Školska · kuća na zavoju',-452,-694,30)
 schoolHouses(city,part.body,part.detail)
 commit()
 for(const p of solids)D.blocks.push([p,'school-edge-'+D.blocks.length])
 function height(x,z){
  if(x< -512||x> -427||z< -784||z> -683)return 0
  for(const [a,b,c,d,h] of surfaces)if(x>=a&&x<=b&&z>=c&&z<=d)return h
  return housesPaved(x,z)?.17:0
 }
 function tick(x,z,alt=0){
  for(const g of sections){
   const d=hypot(g.x-x,g.z-z)
   g.body.visible=d<g.r+616+alt
   g.detail.visible=d<g.r+147&&alt<159
  }
 }
 return {tick,height,paved:(x,z)=>height(x,z)>0}
}
