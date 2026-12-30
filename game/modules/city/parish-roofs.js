// neighborhood.py adds a complete gable above the city.py hip. Both generators
// choose their materials independently. Check the full set on both sides.
import {fittedEave} from './engine/party-eaves.js'
export function dropInnerRoofs({chunks,mats}){
 const fine=new Set([mats.olderTile,mats.orangeTile,mats.slateTile].filter(Boolean))
 const plain=new Set([mats.tile,mats.rust].filter(Boolean))
 if(!fine.size||!plain.size)return 0
 for(const [m,sphere] of chunks){
  if(!fine.has(m.material)&&m.material!==mats.metal&&m.material!==mats.bark)continue
  if(sphere?.center&&Math.hypot(sphere.center.x-242,sphere.center.z+204)>sphere.radius+8)continue
  const p=m.geometry.attributes.position,a=p.array
  for(let j=0;j<a.length;j+=3){
   const x=fittedEave(a[j],a[j+1],a[j+2])
   if(a[j]!==x){a[j]=x;p.needsUpdate=true}
  }
 }
 const key=(x,z)=>Math.floor(x/16)*8192+Math.floor(z/16)
 function collect(materials){
 const cells=new Map()
 for(const [m] of chunks)if(materials.has(m.material)){
  const a=m.geometry.attributes.position.array
  for(let i=0;i<a.length;i+=9){
   const t=[a[i],a[i+2],a[i+3],a[i+5],a[i+6],a[i+8],(a[i+1]+a[i+4]+a[i+7])/3]
   // The porch uses the same tiles. It cannot replace a main roof.
   if(Math.abs((t[2]-t[0])*(t[5]-t[1])-(t[4]-t[0])*(t[3]-t[1]))<4)continue
   const x0=Math.min(t[0],t[2],t[4]),x1=Math.max(t[0],t[2],t[4]),z0=Math.min(t[1],t[3],t[5]),z1=Math.max(t[1],t[3],t[5])
   for(let u=Math.floor(x0/16);u<=Math.floor(x1/16);u++)for(let v=Math.floor(z0/16);v<=Math.floor(z1/16);v++){const k=u*8192+v;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(t)}
  }
 }
 return cells
 }
 function suppress(materials,cells,tolerance){
 if(!cells.size)return 0
 const covered=(x,y,z)=>(cells.get(key(x,z))||[]).some(([a,b,c,d,e,f,h])=>{
  if(Math.abs(h-y)>tolerance)return false
  const p=(c-a)*(z-b)-(d-b)*(x-a),q=(e-c)*(z-d)-(f-d)*(x-c),r=(a-e)*(z-f)-(b-f)*(x-e)
  return p>=0&&q>=0&&r>=0||p<=0&&q<=0&&r<=0
 })
 let gone=0
 for(const [m] of chunks)if(materials.has(m.material)){
  const p=m.geometry.attributes.position,a=p.array
  let changed=false
  for(let i=0;i<a.length;i+=9){
   // The factory row also uses rust on the chimney sides and caps.
   // Suppress pitched facets only and ignore previously collapsed faces.
   if(Math.abs((a[i+3]-a[i])*(a[i+8]-a[i+2])-(a[i+6]-a[i])*(a[i+5]-a[i+2]))<1)continue
   if(Math.max(a[i+1],a[i+4],a[i+7])-Math.min(a[i+1],a[i+4],a[i+7])<.15)continue
   const x=(a[i]+a[i+3]+a[i+6])/3,y=(a[i+1]+a[i+4]+a[i+7])/3,z=(a[i+2]+a[i+5]+a[i+8])/3
   if(!covered(x,y,z))continue
   let all=true
   for(let j=i;j<i+9;j+=3)if(!covered(.2*x+.8*a[j],y,.2*z+.8*a[j+2])){all=false;break}
   if(!all)continue
   a.copyWithin(i+3,i,i+3);a.copyWithin(i+6,i,i+3);changed=true;gone++
  }
  if(changed)p.needsUpdate=true
 }
 return gone
 }
 // The factory row already owns its ridge, skylights, eaves and chimney.
 const row=new Set([mats.rowRed,mats.rowWarm,mats.rowBrown].filter(Boolean))
 const extras=row.size?suppress(fine,collect(row),6):0
 return extras+suppress(plain,collect(fine),3.3)
}
