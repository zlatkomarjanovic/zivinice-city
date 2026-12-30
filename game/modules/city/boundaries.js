// A legal boundary does not by itself imply a physical fence.
import {inTurns} from './engine/in-turns.js'
import {yardClear} from './m18-clearance.js'
import {kerbOf} from './road-surface.js'
import {gardenTiles} from './home-gardens.js'
import {dressHomesSteps} from './homes-dress.js'
import {onPaving} from './paved-mask.js'
import {homeHooks} from './homes-hooks.js'
import {softBox,roundBar} from './soft-box.js'
export function boundaries(city,allFences,lines,paved){return inTurns(city,boundariesSteps(city,allFences,lines,paved))}
export function* boundariesSteps(city,allFences,lines,paved){
 const {T,scene,D,ground}=city
 const fences=allFences.filter(Array.isArray),extra=allFences.find(f=>f&&f.houses)
 try{const d=yield* dressHomesSteps(city,extra?.houses,homeHooks.data,{paved,gardenTiles,fences});if(d)homeHooks.dress=d}catch(e){console.error('[houses]',e)}
 const outline=[]
 if(!city.drawn?.('boundaries')){
 const rails=[],posts=[],caps=[],axis=new T.Vector3(0,1,0),m=new T.Object3D()
 const roads=[]
 const marks=new Map(),key=(x,z)=>Math.floor(x/16)*2048+Math.floor(z/16)
 for(const [kind,w,pts] of D.roads){
  if(kind!=='road'&&kind!=='path')continue
  for(let i=1;i<pts.length;i++){
   const [x,z]=pts[i-1],[u,v]=pts[i],d=w/2+.24
   roads.push([x,z,u-x,v-z,d*d])
   for(let a=Math.floor((Math.min(x,u)-d)/16);a<=Math.floor((Math.max(x,u)+d)/16);a++)
    for(let b=Math.floor((Math.min(z,v)-d)/16);b<=Math.floor((Math.max(z,v)+d)/16);b++){
     const k=a*2048+b
     if(!marks.has(k))marks.set(k,[])
     marks.get(k).push(roads.at(-1))
    }
  }
 }
 // The street centre lines alone miss flared junctions, notably the
 // 6.4 m kerb return by Monte. Include the final rounded road outline.
 const kerb=kerbOf(D.roads)
 const clear=(x,z)=>kerb.gap(x,z)>.29&&!paved(x,z)&&!onPaving(x,z)&&!scene.userData.walks?.paved(x,z)&&!(marks.get(key(x,z))||[]).some(([u,v,dx,dz,r2])=>{
  const t=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1)))
  return (x-u-t*dx)**2+(z-v-t*dz)**2<r2
 })
 function beam(a,b,w,color){
  const delta=b.clone().sub(a)
  m.position.lerpVectors(a,b,.5);m.scale.set(w,delta.length(),w)
  m.quaternion.setFromUnitVectors(axis,delta.normalize());m.updateMatrix()
  ;(w>.07?posts:rails).push([m.matrix.clone(),color])
  // A flat cap closes the hollow section of the post.
  if(w>.07){m.position.copy(b);m.scale.set(.094,.018,.094);m.updateMatrix();caps.push([m.matrix.clone(),color])}
 }
 yield
 for(const path of fences)for(let i=1;i<path.length;i++){
  const [x,z]=path[i-1],[u,v]=path[i],n=Math.ceil(Math.hypot(u-x,v-z)/2.39)
  // The fences of the first cook still cross the M-18, those tiles are cleared while they load.
  if(!city.oldTiles&&!yardClear(x,z,u,v)&&n===1)continue
  const pt=(j,y)=>{const a=x+(u-x)*j/n,b=z+(v-z)*j/n;return new T.Vector3(a,ground(a,b)+y,b)}
  const post=j=>beam(pt(j,-.14),pt(j,1.43),.078,0x474e4b)
  let last=-2
  for(let j=0;j<n;j++){
   const a=pt(j+.5,0)
   if(!city.oldTiles&&!yardClear(pt(j,0).x,pt(j,0).z,pt(j+1,0).x,pt(j+1,0).z))continue
   if(Math.abs(a.x)>3999||Math.abs(a.z)>2999||![0,.25,.5,.75,1].every(t=>{const p=pt(j+t,0);return clear(p.x,p.z)}))continue
   // End every clipped run on a post, including one that ends midway
   // because the following span would cross a sidewalk.
   if(last!==j-1)post(j)
   post(j+1)
   last=j
   for(const h of [.167,.759,1.321])beam(pt(j,h),pt(j+1,h),.036,0x68746f)
   for(let k=1;k<10;k++)beam(pt(j+k/10,.156),pt(j+k/10,1.351),.019,0x555f5d)
  }
 }
 const steel=new T.MeshStandardMaterial({roughness:.59,metalness:.36}),color=new T.Color()
 // Round bars and rails, square posts with broken edges.
 for(const [list,geometry] of [[rails,roundBar(T,1,8)],[posts,softBox(T,.078,1.57,.078)],[caps,softBox(T,.094,.018,.094)]]){
  const group=new T.InstancedMesh(geometry,steel,list.length)
  list.forEach(([mat,c],i)=>{group.setMatrixAt(i,mat);group.setColorAt(i,color.setHex(c))})
  group.name='Ograde · OSM';group.receiveShadow=true;scene.add(group)
 }
 }
 if(!lines?.length)return
 for(const [[x,z],[u,v]] of lines){
  const n=Math.ceil(Math.hypot(u-x,v-z)/2.5)
  for(let i=0;i<n;i++)for(const j of [i,i+1]){
   const a=x+(u-x)*j/n,b=z+(v-z)*j/n
   outline.push(a,ground(a,b)+.315,b)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(outline,3))
 const overlay=new T.LineSegments(g,new T.LineBasicMaterial({color:0xffc348,toneMapped:false}))
 overlay.name='Granice parcela · pregled';scene.add(overlay)
}
