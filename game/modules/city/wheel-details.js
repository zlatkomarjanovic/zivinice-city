// Local wheel-space millwork for drivable cars. Append to the existing opaque
// range so the studs rotate with the hub, without extra draws or materials.
import * as T from 'three'
const {min,max,hypot,sin,cos,PI}=Math
const four=new Set(['zastava','fiat126','punto','golf2','jetta','clio','astra','felicia'])
const truck=new Set(['van','truck','bus','scania'])
export function dressWheel(geometry,x,radius,model){
 const {position:p,hub:h}=geometry.attributes,side=x<0?-1:1
 let cap=-Infinity,edge=-Infinity,tyre=-Infinity,r=Infinity
 for(let i=0;i<p.count;i++){
  const y=p.getY(i),z=p.getZ(i),s=y*y+z*z,u=p.getX(i)*side
  if(h.getW(i)===6){
   tyre=max(tyre,u);if(s>radius*radius*.20)r=min(r,s)
  }else{
   if(s<radius*radius*.06)cap=max(cap,u)
   if(s>radius*radius*.23)edge=max(edge,u)
  }
 }
 if(!Number.isFinite(tyre))return
 const lug=truck.has(model)?8:four.has(model)?4:5
 r=min(Math.sqrt(r),radius*.78)
 cap=max(tyre-.034,min(tyre+.012,Number.isFinite(cap)?cap:tyre-.014))
 edge=max(tyre-.021,min(tyre+.005,edge))
 const pts=[],tri=[]
 function ring(u,R,sections,tone,y=0,z=0){
  const a=pts.length
  for(let j=0;j<sections;j++){
   const q=side*j*PI*2/sections
   pts.push([side*u,y+R*cos(q),z+R*sin(q),tone,cos(q),sin(q)])
  }
  return a
 }
 function bridge(a,b,n){
  for(let j=0;j<n;j++){
   const k=(j+1)%n
   tri.push(a+j,b+j,a+k,b+j,b+k,a+k)
  }
 }
 function button(y,z,size,n,coat){
  const base=ring(cap-.019,size*1.08,n,.27,y,z),top=ring(cap+.009,size,n,coat,y,z)
  bridge(top,base,n)
  for(let j=1;j<n-1;j++)tri.push(top,top+j,top+j+1)
 }
 // Turned lip, centre cover and a pattern of raised, hexagonal fasteners.
 const bead=ring(edge,r-.012,28,.42),outer=ring(edge+.002,r+.002,28,.82)
 bridge(bead,outer,28)
 button(0,0,r*.164,14,.43)
 for(let j=0;j<lug;j++){
  const a=j*PI*2/lug
  button(r*.26*cos(a),r*.26*sin(a),r*.047,6,.76)
 }
 const n=p.count,cut=geometry.groups[0].count,ix=geometry.index.array
 for(const [name,attr] of Object.entries(geometry.attributes)){
  const size=attr.itemSize,arr=new attr.array.constructor((n+pts.length)*size)
  arr.set(attr.array)
  const at=new T.BufferAttribute(arr,size,attr.normalized)
  for(let j=0;j<pts.length;j++){
   const [u,y,z,c,ny,nz]=pts[j],k=n+j
   if(name==='position')at.setXYZ(k,u,y,z)
   else if(name==='normal')at.setXYZ(k,side*.968,ny*.25,nz*.25)
   else if(name==='tone')at.setXYZW(k,c,c,c,.96)
   else if(name==='hub')at.setXYZW(k,0,0,0,3)
  }
  geometry.setAttribute(name,at)
 }
 const index=new (n+pts.length>=65535?Uint32Array:Uint16Array)(ix.length+tri.length)
 index.set(ix.subarray(0,cut))
 for(let j=0;j<tri.length;j++)index[cut+j]=tri[j]+n
 index.set(ix.subarray(cut),cut+tri.length)
 geometry.setIndex(new T.BufferAttribute(index,1))
 geometry.groups[0].count+=tri.length
 for(let k=1;k<geometry.groups.length;k++)geometry.groups[k].start+=tri.length
 geometry.userData.fasteners=lug
}
