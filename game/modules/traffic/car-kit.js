// Bridge between the Blender car_ kit assets and the game's vehicle consumers.
// A car becomes one Mesh with a merged geometry (paint, glass, dark trim, bright
// metal, head and tail lenses as geometry groups) so it can still be instanced,
// cloned and dented by the traffic and impact code. Wheels from car_wheel_std
// are merged in at the wheel markers of the body asset.
import * as T from 'three'
import {carFinishes} from './car-finishes.js'

let kit=null
const geoCache=new Map(),matCache=new Map()
export function useKit(k){if(k!==kit){kit=k;geoCache.clear();matCache.clear()}}
export const currentKit=()=>kit
export const hasCar=model=>!!kit&&kit.has('car_'+model)&&kit.has('car_wheel_std')

// One interpolated steering and suspension sample for all driven wheels.
export function rolling(wheels,span){
 return car=>{
  const t=Math.tan(car.wheelsAt??car.steer??0)
  for(const {pivot,wheel,isFront,r,s} of wheels){
   const i=(isFront?0:2)+(s>0?1:0)
   pivot.position.y=r+(car.drop?.[i]??(car.twist||0)*s*(isFront?1:-1))
   if(isFront)pivot.rotation.y=-Math.atan(t/(1-pivot.position.x*t/span))
   wheel.rotation.x=car.turns?.[i]??(isFront?car.wheelAngle:car.wheelAngleR??(car.handbrake>=.65?wheel.rotation.x:car.wheelAngle))??0
  }
 }
}

const CLASSES=['paint','glass','dark','metal','head','tail']
function classify(mat){
 const n=((Array.isArray(mat)?mat[0]:mat).name||'').split('|')[0]
 if(n==='car_paint')return 0
 if(n==='glass_car'||n==='glass')return 1
 if(n==='car_head')return 4
 if(n==='car_tail'||n==='car_reverse')return 5
 if(n==='chrome'||n==='steel'||n==='aluminium')return 3
 return 2
}
// Older cars carry road dirt: paint darkens towards the sills.
const age={golf2:.85,golf4:.55,golf6:.35,astra:.3,clio:.3,passat:.3,octavia:.2,merc:.25,van:.5,truck:.6,bus:.35,police:.05}

function merge(model,lod){
 const key=model+':'+lod
 if(geoCache.has(key))return geoCache.get(key)
 const buckets=CLASSES.map(()=>({p:[],n:[],c:[],i:[]}))
 const dirt=age[model]||0,v=new T.Vector3(),nm=new T.Matrix3(),col=new T.Color()
 function add(geometry,material,matrix,tint){
  const cls=classify(material),b=buckets[cls]
  const pos=geometry.attributes.position,nor=geometry.attributes.normal,base=b.p.length/3
  nm.getNormalMatrix(matrix)
  const m0=Array.isArray(material)?material[0]:material
  col.copy(m0.color||col.set(0xffffff))
  for(let k=0;k<pos.count;k++){
   v.fromBufferAttribute(pos,k).applyMatrix4(matrix);b.p.push(v.x,v.y,v.z)
   v.fromBufferAttribute(nor,k).applyMatrix3(nm).normalize();b.n.push(v.x,v.y,v.z)
   const ao=geometry.attributes.color?.getX(k)??1
   if(cls===0||cls===1){
    // Paint and glass are tinted by the shared material, vertices only add dirt.
    const y=b.p[b.p.length-2],f=cls===0&&dirt?1-dirt*.42*Math.max(0,1-y/.62)**1.6:1
    b.c.push(ao*f,ao*f*(.5+.5*f),ao*f*(.3+.7*f))
   }else b.c.push(ao*col.r,ao*col.g,ao*col.b)
  }
  const flip=matrix.determinant()<0
  const ix=geometry.index
  const n=ix?ix.count:pos.count
  for(let k=0;k<n;k+=3){
   const a=ix?ix.getX(k):k,c=ix?ix.getX(k+1):k+1,d=ix?ix.getX(k+2):k+2
   if(flip)b.i.push(base+a,base+d,base+c);else b.i.push(base+a,base+c,base+d)
  }
 }
 const parts=kit.meshes('car_'+model,lod)
 for(const {geometry,material,matrix} of parts)add(geometry,material,matrix)
 if(!lod)carFinishes(model,buckets)
 // Wheels at the markers of the full detail body.
 const ref=kit.get('car_'+model,0),wheelAt=[],lamp={},ranges=[]
 ref.traverse(o=>{
  if(o.name.startsWith('wheel_'))wheelAt.push(o.position.clone())
  if(o.name==='lamp_headR')lamp.head=o.position.clone()
  if(o.name==='lamp_tailR')lamp.tail=o.position.clone()
 })
 const wl=Math.min(lod,2)
 const wheel=kit.meshes('car_wheel_std',wl)
 const M=new T.Matrix4(),rotation=new T.Quaternion(),scale=new T.Vector3()
 for(const p of wheelAt){
  const s=p.x<0?-1:1,k=Math.abs(p.y||.31)/.31
  scale.set(s*k,k,k)
  for(const w of wheel){
   const id=classify(w.material),start=buckets[id].i.length
   add(w.geometry,w.material,M.compose(p,rotation,scale).multiply(w.matrix))
   if(lod===0)ranges.push({id,start,end:buckets[id].i.length,p})
  }
 }
 const geo=new T.BufferGeometry(),P=[],N=[],C=[],I=[]
 let start=0,off=0
 for(const [ci,b] of buckets.entries()){
  for(const x of b.p)P.push(x)
  for(const x of b.n)N.push(x)
  for(const x of b.c)C.push(x)
  for(const x of b.i)I.push(x+off)
  geo.addGroup(start,b.i.length,ci);start+=b.i.length;off+=b.p.length/3
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(P,3))
 geo.setAttribute('normal',new T.Float32BufferAttribute(N,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(C,3))
 geo.setIndex(I)
 geo.computeBoundingBox();geo.computeBoundingSphere()
 const out={geo:geo.toNonIndexed(),lamp}
 geo.dispose()
 // Re-derive groups for the non-indexed copy.
 out.geo.clearGroups();let s0=0
 for(const [ci,b] of buckets.entries()){out.geo.addGroup(s0,b.i.length,ci);s0+=b.i.length}
 if(ranges.length)out.geo.userData.axles=ranges.map(({id,start,end,p})=>{
  const offset=out.geo.groups[id].start
  return {start:start+offset,end:end+offset,x:p.x,y:p.y,z:p.z}
 })
 out.geo.computeBoundingBox();out.geo.computeBoundingSphere()
 geoCache.set(key,out)
 return out
}

function materials(paint,lod,model){
 const key=paint+':'+lod+':'+model
 if(matCache.has(key))return matCache.get(key)
 const old=(age[model]||0)>.4
 const common={vertexColors:true,envMapIntensity:1.15,side:T.FrontSide}
 const set=[
  new T.MeshPhysicalMaterial({...common,color:paint,metalness:old?.39:.69,roughness:old?.36:.23,clearcoat:old?.64:1,clearcoatRoughness:old?.19:.072,name:'car paint'}),
  new T.MeshPhysicalMaterial({...common,color:0x0e171c,metalness:.05,ior:1.52,roughness:.087,transparent:true,side:T.FrontSide,opacity:lod?.81:.52,depthWrite:lod!==0,envMapIntensity:1.58,name:'car glass'}),
  new T.MeshStandardMaterial({...common,side:T.DoubleSide,roughness:.62,metalness:.05,name:'car trim'}),
  new T.MeshStandardMaterial({...common,side:T.DoubleSide,roughness:.26,metalness:.92,envMapIntensity:1.4,name:'car metal'}),
  new T.MeshStandardMaterial({...common,color:0xdfe9f2,roughness:.2,metalness:.3,emissive:0x9fb4c8,emissiveIntensity:.35,name:'car headlamp'}),
  new T.MeshStandardMaterial({...common,color:0xa8161c,roughness:.3,metalness:.1,emissive:0xff1a0c,emissiveIntensity:.3,name:'car tail lamp'})
 ]
 set[4].side=set[5].side=T.DoubleSide
 if(lod>=2)for(const m of set)m.envMapIntensity*=.9
 matCache.set(key,set)
 return set
}

// A drawable car with its geometry shared between every use.
export function kitCar(model,paint,lod=0){
 const {geo,lamp}=merge(model,lod)
 const mesh=new T.Mesh(geo,materials(paint,lod,model))
 mesh.castShadow=lod<2;mesh.receiveShadow=true;mesh.name=model
 mesh.userData.lamp=lamp;mesh.userData.status='estimated'
 return mesh
}

// Soft contact shadow texture shared by all cars.
let blob=null
export function contactShadow(){
 if(blob||typeof document==='undefined')return blob
 const c=document.createElement('canvas');c.width=c.height=64
 const g=c.getContext('2d'),r=g.createRadialGradient(32,32,2,32,32,31)
 r.addColorStop(0,'rgba(0,0,0,.95)');r.addColorStop(.55,'rgba(0,0,0,.55)');r.addColorStop(1,'rgba(0,0,0,0)')
 g.fillStyle=r;g.fillRect(0,0,64,64)
 blob=new T.CanvasTexture(c);blob.colorSpace=T.SRGBColorSpace
 return blob
}
