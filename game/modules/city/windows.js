// Extrude the frame and sill at each actual UV bay from city.py. Each
// instance maps one 512 px repeating unit of the Blender facade to metres.
import {fittedFront} from './sebilj-site.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {houseOpenings} from './house-openings.js'
import {homeHooks} from './homes-hooks.js'
export function windows(city,data){
 if(city.drawn?.('windows','house-openings'))return ()=>{}
 // Retain the existing close-range cutoffs and extend the same 3D window
 // construction to all mapped highway and industrial walls outside the core.
 const wallKeys=new Set()
 const wall=(x,z)=>Math.round(x*4)*65536+Math.round(z*4)
 const detailed=new Set(data.bg)
 for(const id of new Set([...data.highway,...data.industrial])){
  if(detailed.has(id))continue
  const p=city.D.blocks[id][0]
  for(let i=0;i<p.length;i++){
   const a=p[i],b=p[(i+1)%p.length]
   for(const u of [-.11,.11])for(const v of [-.11,.11])
    wallKeys.add(wall((a[0]+b[0])/2+u,(a[1]+b[1])/2+v))
  }
 }
 const {T,scene,chunks,mats}=city
 // Doors and windows of a wall are decided together, before any frame is placed.
 const openings=homeHooks.openings=houseOpenings(city,{rows:homeHooks.rows,dress:homeHooks.dress})
 const panels=[],matrix=new T.Matrix4(),origin=new T.Vector3(),scale=new T.Vector3()
 const turn=new T.Quaternion(),axis=new T.Vector3(0,1,0),colors=new T.Color()
 const material=new T.MeshStandardMaterial({roughness:.6,envMapIntensity:.41})
 material.userData.cityFinish='masonry'
 const modules=['ivory','apricot','blue','pink','cream','white'].map(key=>mats[key])
 const cells=new Map(),custom=new Set()
 // The detached homes with their own second facade in neighborhood.py
 // already have independent doors, sills and windows. Skip buried base walls.
 const loc=(x,z)=>Math.round(x*2)*32768+Math.round(z*2)
 const stucco=new Set(Object.keys(mats).filter(k=>k.startsWith('stucco')).map(k=>mats[k]))
 for(const [mesh] of chunks){
  if(!stucco.has(mesh.material))continue
  const p=mesh.geometry.attributes.position
  for(let i=0;i+2<p.count;i+=3){
   if(p.getY(i)!==p.getY(i+1)||p.getY(i+2)-p.getY(i)<2.4)continue
   const x=(p.getX(i)+p.getX(i+1))*.5,z=(p.getZ(i)+p.getZ(i+1))*.5
   for(const u of [-.16,0,.16])for(const v of [-.16,0,.16])custom.add(loc(x+u,z+v))
  }
 }
 // Shop glass of the base town, by half metre. A house levelled by geo-seat.js
 // has straight wall bays again, and their frames would stand before the glass.
 const shops=new Map()
 for(const [mesh] of chunks){
  if(mesh.material!==mats.vitrine)continue
  const p=mesh.geometry.attributes.position
  for(let i=0;i+2<p.count;i+=3){
   const lo=Math.min(p.getY(i),p.getY(i+1),p.getY(i+2)),hi=Math.max(p.getY(i),p.getY(i+1),p.getY(i+2))
   if(hi-lo<1)continue
   for(let k=0;k<3;k++){
    const a=i+k,b=i+(k+1)%3,ex=p.getX(b)-p.getX(a),ez=p.getZ(b)-p.getZ(a),n=Math.ceil(Math.hypot(ex,ez)*2)
    for(let j=0;j<=n;j++)shops.set(loc(p.getX(a)+ex*j/(n||1),p.getZ(a)+ez*j/(n||1)),[lo,hi])
   }
  }
 }
 const glazed=(x,y,z)=>{
  for(const u of [-.4,0,.4])for(const v of [-.4,0,.4]){
   const g=shops.get(loc(x+u,z+v))
   if(g&&y>g[0]-.2&&y<g[1]+.2)return true
  }
  return false
 }
 const rim=(x,y,z,w,h,d)=>new T.BoxGeometry(w,h,d).translate(x,y,z)
 const unit=mergeGeometries([
  rim(0,.502,.052,1.06,.059,.158),rim(0,-.515,.112,1.132,.06,.286),
  rim(-.485,0,.052,.046,1,.132),rim(.485,0,.052,.046,1,.132),
  rim(0,0,.031,.032,1,.095),rim(0,.264,.032,1,.019,.082)])
 for(const [mesh] of chunks){
  if(!modules.includes(mesh.material))continue
  const {position:p,uv}=mesh.geometry.attributes
  const retained=mesh.geometry.index?.array
  let cursor=0
  for(let i=0;i+5<p.count;i+=6){
   // The district removal pass writes an ordered triangle index. Never
   // reconstruct window frames on faces that were cut out of the mesh.
   if(retained){
    while(cursor<retained.length&&retained[cursor]<i)cursor++
    if(retained[cursor]!==i||retained[cursor+5]!==i+5)continue
   }
   const x=p.getX(i),z=p.getZ(i),base=p.getY(i),dx=p.getX(i+1)-x,dz=p.getZ(i+1)-z
   if(Math.hypot(x,z+248)>275&&Math.hypot(x-327,z+351)>180&&Math.hypot(x+145,z+830)>190&&Math.hypot(x-605,z-1111)>220&&Math.hypot(x-493,z-1006)>158&&!wallKeys.has(wall(x+dx*.5,z+dz*.5)))continue
   // Dressed houses have real windows in a skin 20 cm in front. These sills came out through it.
   if(custom.has(loc(x+dx*.5,z+dz*.5))||openings.dressed(mesh,i/6))continue
   const count=Math.round(Math.abs(uv.getX(i+1)-uv.getX(i))),floors=Math.round(uv.getY(i+2)-uv.getY(i))
   if(count<1||floors<1||p.getY(i+1)!==base||p.getX(i+3)!==x||p.getZ(i+3)!==z)continue
   const w=Math.hypot(dx,dz)/count,h=(p.getY(i+2)-base)/floors
   if(w<1.9||w>5.2||h<2.32||h>4.2)continue
   const pane=w*(mesh.material===mats.pink?310:246)/512
   turn.setFromAxisAngle(axis,-Math.atan2(dz,dx))
   scale.set(pane,h*265/512,1)
   for(let j=0;j<count;j++)for(let k=0;k<floors;k++){
    const t=(j+.5)/count,a=x+dx*t,b=z+dz*t
    // The kiosks of the pizzeria square stand where this wall was taken down (street-building.js).
    if(Math.hypot(a-54,b+162)<8.5)continue
    if(fittedFront(a,b)||openings.hides(mesh,i/6,j,k))continue
    if(k===0&&floors>1&&Math.abs(a)<245&&Math.abs(b+250)<190)continue
    const id=1024*Math.floor(a/50)+Math.floor(b/50)
    origin.set(a,base+h*(k+1-241.5/512),b)
    if(glazed(a,origin.y,b))continue
    if(!cells.has(id))cells.set(id,[])
    cells.get(id).push(matrix.compose(origin,turn,scale).clone())
   }
  }
 }
 for(const list of cells.values()){
  const item=new T.InstancedMesh(unit,material,list.length)
  for(let i=0;i<list.length;i++){
   item.setMatrixAt(i,list[i])
   item.setColorAt(i,colors.setHex([0xe3dfd3,0xdcdad2,0xcdc5bb,0xede9e4][(i*23+i%5)%4]))
  }
  item.receiveShadow=true;item.castShadow=true;item.computeBoundingSphere()
  item.name='Window surrounds';scene.add(item);panels.push(item)
 }
 // The frames above still read the uncut walls. From here on the walls have their doors.
 openings.apply()
 return (x,z,alt)=>{
  openings.prune()
  for(const o of panels){
   const c=o.boundingSphere
   o.visible=alt<106&&(x-c.center.x)**2+(z-c.center.z)**2<(77+c.radius)**2
  }
 }
}
