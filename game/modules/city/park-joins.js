import {frontages,frontageHeight} from './frontage-detail.js'
import {point} from './alije-data.js'
import {brickPaving} from './brick-paving.js'
import {at,HIGH} from './konjuh-square.js'
import {ways,GYM} from './konjuh-park.js'
import {parkFields} from './culture.js'
import {KERBS,onBustPath,onPaving,inSteps} from './lily-park.js'
import {lily,azimuth} from './walk-centre.js'
// Short connections between the surveyed paved areas. Blend the relative
// grade at the square and the absolute elevation of the rubber mat.
const walkEnd=(m,d)=>{const {x,z}=point(m,d);return [x,z]}
export const joins=[
 [at(56.5,6.5),ways[0][2],2.46],
 [ways[0].at(-1),parkFields.gym.at(-9.05,1.34),1.86],
 // Tie the 35.8 m park walk into the gap between the shelter and kiosk.
 [walkEnd(98.55,-14.14),walkEnd(98.55,-9.12),1.72],
 [walkEnd(98.55,-9.12),walkEnd(99.63,-5.21),1.72]
]
// The narrow end of the pharmacy faces a 7 m carriageway. Preserve the
// lane envelope, use the full remaining shoulder and turn into the Monte yard.
export const pharmacyWalk=[[11.646,-248.51],[11.93,-247.51],[13.33,-247.94],[8.65,-261.77],[7.26,-263.32],[3.77,-262.19],[2.45,-262.73],[.74,-267.08],[-1.49,-266.43],[.67,-260.56],[2.61,-259.36],[7.094,-260.805]]
function byPharmacy(x,z){
 let hit=false
 for(let i=0,j=pharmacyWalk.length-1;i<pharmacyWalk.length;j=i++){
  const [a,b]=pharmacyWalk[i],[c,d]=pharmacyWalk[j]
  if((b>z)!==(d>z)&&x<a+(z-b)*(c-a)/(d-b))hit=!hit
 }
 return hit
}
export function parkJoins(city){
 const {T,ground,scene,pbr}=city
 const root=new T.Group(),pts=[],tex=[],ix=[],strips=[]
 root.userData.live=true;root.name='Trg veterana policije · park · vježbalište'
 scene.add(root)
 const updateFront=frontages(city,root)
 const pharmacy=new T.Group()
 pharmacy.name='HT Eronet · apoteka i veza sa dvorištem';root.add(pharmacy)
 brickPaving(city,{area:pharmacyWalk,parent:pharmacy,height:(x,z)=>ground(x,z)+.317,dir:[-4.54,-12.27],edge:{width:.08,drop:.18}})
 const matY=ground(GYM.x,GYM.z)+.217
 joins.forEach(([[x,z],[X,Z],w],j)=>{
  const l=Math.hypot(X-x,Z-z),n=Math.ceil(l/.48),c=(X-x)/l,s=(Z-z)/l
  const lift=(a,b,t)=>j>=2?.32:j?.317+(matY-ground(a,b)-.317)*t:HIGH+.014+.098*t
  // Flare at the memorial. Leave the pinch by the shelter at full 1.72 m.
  const width=t=>j===2?w+1.18*(1-t)*(1-t):w
  strips.push({x,z,c,s,l,width,lift})
  for(let i=0;i<=n;i++){
   const t=i/n
   for(const r of [-width(t)/2,width(t)/2]){
    let a=x+c*l*t-s*r,b=z+s*l*t+c*r
    const k=pts.length/3
    // Same mitre at the elbow for both strips, even on uneven ground.
    if((j===2&&i===n)||(j===3&&i===0)){
     const [[x0,z0],[x1,z1]]=joins[j===2?3:2]
     const L=Math.hypot(x1-x0,z1-z0),C=(x1-x0)/L,S=(z1-z0)/L
     const d=r/(1+C*c+S*s)
     a=joins[3][0][0]-(s+S)*d;b=joins[3][0][1]+(c+C)*d
    }
    pts.push(a,ground(a,b)+lift(a,b,t),b);tex.push(t*l*.68,r*.68)
    if(i&&r>0)ix.push(k-3,k-2,k-1,k-1,k-2,k)
   }
  }
 })
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('uv',new T.Float32BufferAttribute(tex,2));g.setIndex(ix);g.computeVertexNormals()
 const path=new T.Mesh(g,pbr?.has('paver_grey')?pbr.get('paver_grey',{detail:1.02}):new T.MeshStandardMaterial({color:0xa9a59c,roughness:.92}))
 path.receiveShadow=true;root.add(path)
 // Flush warm guide lights following the surveyed kerbs, never crossing the bust walk.
 const c=Math.cos(azimuth),s=Math.sin(azimuth),rows=[]
 for(const line of KERBS)for(let i=1;i<line.length;i++){
  const [a,b]=line[i-1],[u,v]=line[i],l=Math.hypot(u-a,v-b),n=Math.floor(l/4)
  for(let k=0;k<n;k++){
   const t=(k+.5)/n,h=a+t*(u-a),r=b+t*(v-b)
   if(onBustPath(h,r))continue
   const x=lily[0]+h*c+r*s,z=lily[1]-h*s+r*c
   rows.push([x,ground(x,z)+.336,z,azimuth-Math.atan2(v-b,u-a)])
  }
 }
 // Two rows of inset stone beside the existing concrete curb. Walk
 // the survey polylines on the paved side, skipping the memorial stairs,
 // the route to the bust and cuts where a second path meets this one.
 const trim=[],unit=new T.Object3D(),uphill=new T.Vector3(),axis=new T.Vector3(1,0,0)
 for(const line of KERBS)for(let i=1;i<line.length;i++){
  const [a,b]=line[i-1],[u,v]=line[i],l=Math.hypot(u-a,v-b),dx=(u-a)/l,dz=(v-b)/l,n=Math.ceil(l/.49)
  for(let k=0;k<n;k++){
   const h=a+(k+.5)*(u-a)/n,r=b+(k+.5)*(v-b)/n
   for(const side of [-1,1]){
    if(onPaving(h+side*dz*.19,r-side*dx*.19))continue
    const U=h-side*dz*.19,V=r+side*dx*.19
    if(!onPaving(U,V)||onBustPath(U,V)||inSteps(U,V))continue
    const x=lily[0]+U*c+V*s,z=lily[1]-U*s+V*c,ex=dx*c+dz*s,ez=dz*c-dx*s
    const rise=ground(x+ex*.5,z+ez*.5)-ground(x-ex*.5,z-ez*.5)
    unit.position.set(x,ground(x,z)+.301,z)
    unit.quaternion.setFromUnitVectors(axis,uphill.set(ex,rise,ez).normalize())
    unit.scale.set(l/n-.008,.018,.231)
    unit.updateMatrix()
    trim.push([unit.matrix.clone(),k%5===0?0x96715a:k%2?0xcfb482:0xc9ae81])
   }
  }
 }
 const edge=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.86}),trim.length)
 edge.name='Ljiljan · kamena intarzija uz staze'
 trim.forEach(([q,k],i)=>{edge.setMatrixAt(i,q);edge.setColorAt(i,new T.Color(k))})
 edge.receiveShadow=true;root.add(edge)
 const led=new T.MeshStandardMaterial({color:0xdad2ae,emissive:0xffb75b,roughness:.26,emissiveIntensity:0})
 const m=new T.InstancedMesh(new T.BoxGeometry(.256,.018,.076),led,rows.length)
 rows.forEach(([x,y,z,a],i)=>m.setMatrixAt(i,new T.Matrix4().makeRotationY(a).setPosition(x,y,z)))
 root.add(m)
 function height(x,z){
  if(x< -138&&x> -201&&z< -640&&z> -703)return frontageHeight(x,z)
  if(x> -2&&x<14&&z> -268&&z< -247&&byPharmacy(x,z))return .317
  if(x< -35||x> -10||z< -631||z> -368)return 0
  for(const q of strips){
   const a=x-q.x,b=z-q.z,t=(a*q.c+b*q.s)/q.l
   if(t>=0&&t<=1&&Math.abs(b*q.c-a*q.s)<=q.width(t)/2)return q.lift(x,z,t)
  }
  return 0
 }
 return {root,height,tick(x,z,n){updateFront(x,z,n);pharmacy.visible=Math.abs(x)<135&&Math.abs(z+257)<135;path.visible=Math.abs(x+26)<180&&Math.abs(z+492)<294;edge.visible=m.visible=Math.abs(x)<132&&Math.abs(z+416)<132;led.emissiveIntensity=1.8*n}}
}
