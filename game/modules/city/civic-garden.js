import {meadow} from './meadow.js'
// Municipal planting strips. The fountain centre and council footprint anchor
// the overhead reference. Bed boundaries and individual planting are estimated.
import {boxwood} from './park-details.js'
import {Batch} from './street-building-geo.js'
import {inset} from './brick-paving.js'
import {lawnRings,squareKind,fountainPaths} from './fountain-paths.js'
const {cos,sin}=Math
// Orthogonal to the surveyed council frontage, aligned to its return.
export const gardenYaw=Math.PI/2-1.24
const c=cos(gardenYaw),s=sin(gardenYaw)
export const basinAt=(u,v)=>[44+c*u+s*v,-289-s*u+c*v]
export const councilLawn=(x,z)=>Math.abs((x-38.3)*c-(z+322)*s+1.76)<4.42&&Math.abs((x-38.3)*s+(z+322)*c)<9.5
const local=(x,z)=>[c*(x-44)-s*(z+289),s*(x-44)+c*(z+289)]
// Until 23 December 2026 four beds stood in the corners with two gaps of six
// metres along the axes, inner edge 9.2,5.4 to 7.1,8.6. The overhead frame shows
// the lawns on the four sides and the paths on the diagonals.
const plantings=[],hedges=[]
for(const i of [-1,1])for(const j of [-1,1])
 plantings.push([...basinAt(i*10.95,j*5.1),i*j>0?1:0,.61],[...basinAt(i*5.4,j*10.95),2,.47])
// One long hedge along the wing of Monte, short rows on the opposite side.
hedges.push([...basinAt(-8.6,11.62),gardenYaw,27],[...basinAt(-3.3,-11.4),gardenYaw,5],[...basinAt(.7,-11.4),gardenYaw,5])
function rounded(poly){
 const curve=[]
 for(let j=0;j<poly.length;j++){
  const [x,z]=poly[j],a=poly[(j+poly.length-1)%poly.length],b=poly[(j+1)%poly.length]
  // Only the real corners are rounded, the arc along the ring path stays.
  const u=[x-a[0],z-a[1]],v=[b[0]-x,b[1]-z],l=Math.hypot(...u),m=Math.hypot(...v)
  if((u[0]*v[0]+u[1]*v[1])/l/m>.93){curve.push([x,z]);continue}
  const k=Math.min(.45,l*.45,m*.45)
  for(let i=0;i<=6;i++){
   const t=i/6,s=1-t
   curve.push([x-u[0]/l*k*s*s+v[0]/m*k*t*t,z-u[1]/l*k*s*s+v[1]/m*k*t*t])
  }
 }
 return curve
}
const shapes=lawnRings().map(p=>rounded(p.map(q=>basinAt(...q))))
// Kind of ground in the fountain square: stone, bed, path or lawn, null outside.
export const square=(x,z)=>x>25&&x<63&&z> -308&&z< -270?squareKind(...local(x,z)):null
export const lawn=(x,z)=>square(x,z)==='lawn'
// Small triangles follow the ground, long ones would cut through it.
function fine(tri,out=[]){
 const l=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),e=[l(tri[0],tri[1]),l(tri[1],tri[2]),l(tri[2],tri[0])],k=e.indexOf(Math.max(...e))
 if(e[k]<2.6){out.push(tri);return out}
 const a=tri[k],b=tri[(k+1)%3],c=tri[(k+2)%3],m=[(a[0]+b[0])/2,(a[1]+b[1])/2]
 fine([a,m,c],out);return fine([m,b,c],out)
}
export function garden({T,D,scene,ground,kit,pbr,reduced}){
 const verge=new Batch(T,[0,0]),turf=new Batch(T,[0,0]),scan=pbr?.maps?.('grass_lawn')
 const at=(x,z,d)=>[x,ground(x,z)+d,z]
 const point=(x,z)=>at(x,z,.249)
 const up=[0,1,0],root=new T.Group()
 root.name='Gradski park · vrtne staze'
 scene.add(root)
 const grass=meadow(T,root,scene.userData.surfaceTime,reduced,plantings)
 let seed=1483
 const sample=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(const poly of shapes){
  const outer=inset(poly,-.12)
  const index=T.ShapeUtils.triangulateShape(poly.map(p=>new T.Vector2(...p)),[])
  const tris=index.flatMap(tri=>fine(tri.map(i=>poly[i]))).map(tri=>tri.map(q=>point(...q)))
  for(const tri of tris)turf.poly(tri,scan?0x85c57f:0x44522e,up)
  grass.bed(tris)
  for(let j=0;j<poly.length;j++){
   const k=(j+1)%poly.length,a=poly[j],b=poly[k],rim=(q,d)=>at(...outer[q===a?j:k],d)
   verge.quad(at(...a,.266),at(...b,.266),rim(b,.266),rim(a,.266),j%2?0xaea99b:0xb5b0a5,up)
   verge.quad(rim(a,.266),rim(b,.266),rim(b,.128),rim(a,.128),0x8b887e)
   verge.quad(at(...a,.266),at(...a,.191),at(...b,.191),at(...b,.266),0x777769)
  }

 }
 const tufts=fountainPaths({T,scene,ground,pbr},root,basinAt)
 const add=(batch,color,props={})=>{
  const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.95,...props})
  const o=batch.mesh(mat,{shadow:false})
  o.name=color;o.receiveShadow=true;root.add(o);return o
 }
 add(verge,'Vrtni rub')
 // Use the same mottling on shared vertices and fade under the crowns.
 for(let i=0;i<turf.p.length;i+=3){
  const m=turf
  const x=m.p[i],z=m.p[i+2]
  let k=1+.115*sin(2.1*x+.8*z)+.072*sin(5.12*z-x)
  for(const [a,b,,r] of plantings){
   const d=(a-x)**2+(b-z)**2
   if(d<20)k*=1-.52*Math.exp(-d/(r*r*9))
  }
  for(let j=i;j<i+3;j++)m.c[j]*=k
 }
 if(scan)for(let j=0;j<turf.uv.length;j++)turf.uv[j]/=scan.size
 const green=add(turf,'Travnjak',scan?{map:scan.col,normalMap:scan.nor,normalScale:new T.Vector2(.53,.53),roughnessMap:scan.arm,aoMap:scan.arm,aoMapIntensity:.51}:{} )
 const rows=[[],[],[]]
 for(const [x,z,i,k] of plantings){
  rows[i].push([x,ground(x,z)+.231,z,2.87*x,k])
  D.circles.push([x,z,.23])
 }
 for(const [i,id] of ['tree_plane_b','tree_linden_b','tree_linden_a'].entries())
  if(kit?.has?.(id))scene.add(kit.field(id,rows[i],{cell:96,near:[108,198],far:327,shadowFar:118,placed:true}).group)
 let foliage
 {
  const shrubs=[]
  for(const [x,z,rot,count] of hedges){
   for(let i=0;i<count;i++){
    const a=x+.66*i*cos(rot),b=z-.66*i*sin(rot)
    if(lawn(a,b))shrubs.push([a,ground(a,b)+.25,b,rot,.6+.163*sample()])
   }
  }
  foliage=boxwood(T,root,shrubs,scene.userData.surfaceTime)
 }
 return (d,x=44,z=-289,h=0)=>{
  root.visible=d<305*305;foliage.visible=d<80*80;tufts.visible=d<95*95;green.visible=root.visible
  if(root.visible)grass.update(x,z,h)
 }
}
