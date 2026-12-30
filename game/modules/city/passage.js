import {addFixture} from './fixture-lights.js'
// OSM way 238953638 lies entirely within the footprint of way 238953781,
// connecting service roads on opposite faces. The opening follows this
// mapped alignment. Headroom, finishes and light fixtures are estimates.
import {cutWall} from './wall-cut.js'
const block=238953781
const origin=[114.85,-259.21],end=[118.2,-245.74]
const length=Math.hypot(end[0]-origin[0],end[1]-origin[1])
const dx=(end[0]-origin[0])/length,dz=(end[1]-origin[1])/length
const across=([x,z])=>(x-origin[0])*dz-(z-origin[1])*dx
const along=([x,z])=>(x-origin[0])*dx+(z-origin[1])*dz
const left=across([113.2,-258.62]),right=left+3.6
const height=3.022
const original=new WeakMap()

export function passageHeadroom(x,z){
 const u=across([x,z]),v=along([x,z])
 return u>left-.3&&u<right+.3&&v>-.85&&v<length+1.2?2.85:Infinity
}

// The original polygon is retained separately for upper-storey cladding.
// The collision grid and minimap read the two ground-level polygons.
function clip(ring,u,sign){
 const out=[]
 for(let i=0;i<ring.length;i++){
  const a=ring[i],b=ring[(i+1)%ring.length]
  const f=(across(a)-u)*sign,t=(across(b)-u)*sign
  if(f>=0)out.push(a)
  if(f*t<0)out.push(a.map((v,j)=>v+(b[j]-v)*f/(f-t)))
 }
 return out
}
export function preparePassage(D,housingData,corridorData){
 if(original.has(D))return original.get(D)
 const idx=D.blocks.findIndex(([,id])=>id===block)
 if(idx===-1)return null
 const ring=D.blocks[idx][0]
 if(ring.length!==30||Math.abs(across(ring[14])-left)>.01||
  !D.roads.some(([k,w,p])=>k==='road'&&Math.abs(w-3.6)<.01&&p.length===2&&
    p.every((pt,j)=>Math.abs(across(pt))<.01&&Math.abs(along(pt)-(1-j)*length)<.01)))return null
 const west=clip(ring,left,-1),east=clip(ring,right,1)
 const edges=[west,east].map((p,i)=>p.filter(pt=>Math.abs(across(pt)-(i?right:left))<1e-6)
  .map(along).sort((a,b)=>a-b))
 if(edges.some(values=>values.length!==2||Math.abs(values[1]-values[0]-length)>.4))return null
 const info={idx,ring,edges,west,east}
 original.set(D,info)
 D.blocks[idx]=[west,block]
 D.blocks.push([east,block])
 return info
}
export function upperStoreys(D,id){
 return id===block?original.get(D)?.ring:null
}

export function passage({T,D,scene,ground,chunks,mats}){
 const info=original.get(D)
 if(!info)return null
 if(info.group)return info.group
 const {ring,edges}=info
 const centre=ring.reduce(([x,z],[a,b])=>[x+a/ring.length,z+b/ring.length],[0,0])
 const base=ground(...centre)
 const c={x:origin[0],z:origin[1],y:base,nx:dx,nz:dz,w:2,radius:18,h:height,bottom:-2,
  planes:[[0,0,-1,2.5],[0,0,1,length+2.5],[0,1,0,height],[0,-1,0,2],[1,0,0,right],[-1,0,0,-left]]}
 // Restrict the cut to shell masonry, plinth and ground-floor fixtures.
 // Keep the street surface, pillars, upper windows and roof intact.
 const materials=new Set(['apricot','flat','metal','vitrine','sand','wood'].map(k=>mats[k]).filter(Boolean))
 const group=new T.Group()
 group.name='Prolaz · Oslobođenja'
 group.userData.recut=0
 for(const [mesh,sphere] of chunks){
  if(!materials.has(mesh.material)||Math.hypot(sphere.center.x-c.x,sphere.center.z-c.z)>sphere.radius+19)continue
  const old=mesh.geometry,replacement=cutWall(T,old,c)
  if(!replacement)continue
  mesh.geometry=replacement
  old.dispose()
  group.userData.recut++
 }
 group.position.set(c.x,base,c.z)
 group.rotation.y=Math.atan2(dx,dz)
 const parts=[],lights=[]
 const unit=new T.BoxGeometry()
 const matrix=new T.Matrix4(),d=new T.Object3D()
 function add(rgb,x,y,z,w,h,l,rot=0,lit=false){
  d.position.set(x,y,z);d.scale.set(w,h,l);d.rotation.set(0,rot,0);d.updateMatrix()
  ;(lit?lights:parts).push([matrix.copy(d.matrix).clone(),rgb])
 }
 const mid=(left+right)/2
 const first=(edges[0][0]+edges[1][0])*.5,last=(edges[0][1]+edges[1][1])*.5
 const angle=Math.atan2(edges[0][0]-edges[1][0],right-left)
 // The portals meet two slightly skewed façades. Spandrels follow the
 // original walls, the tunnel sides follow the axis of the driveway.
 const offset=Math.max(edges[0][0],edges[1][0]),limit=Math.min(edges[0][1],edges[1][1])
 add(0x968e7c,mid,height+.049,(offset+limit)/2,3.64,.134,limit-offset)
 for(const [j,edge] of [first,last].entries()){
  const a=j?-.19:.19
  add(0x958b7b,mid,height+.059,edge+a,3.655,.154,.393,angle)
  add(0xc4b69e,mid,height+.083,edge-a*.31,3.76,.207,.178,angle)
  add(0x514d46,mid,height-.022,edge-a*.77,3.74,.035,.037,angle)
 }
 for(const [side,u] of [[-1,left],[1,right]]){
  const [a,b]=edges[side===1?1:0]
  const m=(a+b)/2,l=b-a
  add(0x9d9586,u+.087*side,1.42,m,.184,3.28,l+.013)
  add(0x595750,u-.007*side,.43,m,.047,.751,l+.014)
  add(0x726859,u-.015*side,.832,m,.05,.046,l+.025)
  add(0x484846,u-.042*side,.193,m,.145,.148,l+.05)
  for(let j=1;j<8;j++)add(0x716a62,u-.009*side,1.92,a+j*l/8,.014,2.13,.023)
  for(const z of [a+.11,b-.11]){
   add(0xafa68d,u-.025*side,1.505,z,.132,3.015,.236)
   add(0x464846,u-.063*side,.70,z,.12,1.13,.279)
   for(const y of [.419,.869])add(0xdfb762,u-.079*side,y,z,.12,.101,.307)
  }
 }
 for(const f of [.18,.5,.82]){
  const z=first+(last-first)*f
  add(0x4d504b,mid,height-.069,z,1.21,.116,.18)
  add(0xffe7bb,mid,height-.13,z,1.079,.023,.098,0,true)
  const source=group.localToWorld(new T.Vector3(mid,height-.19,z))
  addFixture(scene,source,0xffe8c8,5.45,2.95,.54)
  add(0x746e62,mid+.57,height-.041,z,1.19,.04,.049)
 }
 for(const [items,material] of [[parts,new T.MeshStandardMaterial({roughness:.88})],
   [lights,new T.MeshBasicMaterial({toneMapped:false,color:new T.Color(2.42,2.42,2.42)})]]){
  const m=new T.InstancedMesh(unit,material,items.length)
  const tint=new T.Color()
  items.forEach(([transform,rgb],i)=>{
   m.setMatrixAt(i,transform);m.setColorAt(i,tint.setHex(rgb))
  })
  m.receiveShadow=m.castShadow=items===parts
  group.add(m)
 }
 info.group=group
 scene.add(group)
 return group
}
