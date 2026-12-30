// One place decides the openings of an ordinary house wall.
//
// The base mesh (city.py) paints one window per bay on every wall and, in the middle of the
// town, also hangs a flat board with a blue square on each wall over 6 m: up to ten "doors" per
// building, on every side, and with an odd number of bays right on top of a window. windows.js
// then put a frame with a sill across that board. Here every wall gets one plan:
//
//   - a building has one entrance, on the wall where its garden walk ends or else on the wall
//     that faces the street, and a larger one also a plain door at the back;
//   - a door wins over a window. It stands in the pier between two windows where there is room,
//     otherwise its bay has no window: that piece of the painted wall becomes plain plaster;
//   - the wall is really cut open, the door stands 6 cm behind its face, with reveals, a trim,
//     a threshold and as many steps as the ground needs.
//
// Houses dressed by homes-dress.js have their own doors and windows in a second skin 20 cm in
// front of the base wall. There only the boards go, and no window frame is placed, because its
// sill would come out through the skin.
//
//   houseOpenings(city,{rows,dress})  makes the plan: covers(), hides(), apply()
//   openingFaults(state)              measures the finished scene, for the test and geo-check
const {min,max,abs,hypot,floor,ceil,round,cos,sin,atan2,PI}=Math

// ---- what is painted on one bay of one storey --------------------------------------------------
// Window with its border and sill in parts of the bay, from the left and from below, and the
// plain plaster beside it: everything left of `lo` and right of `hi`.
export const PAINTED={
 ivory:{win:[.235,.228,.778,.815],lo:.2,hi:.8},
 apricot:{win:[.235,.228,.778,.815],lo:.2,hi:.8},
 cream:{win:[.235,.228,.778,.815],lo:.2,hi:.8},
 white:{win:[.235,.228,.778,.815],lo:.2,hi:.8},
 blue:{win:[.17,.11,.868,.815],lo:.16,hi:.875},
 pink:{win:[.104,.11,.93,.815],lo:.1,hi:.935},
 // A shed has a ribbon window under the roof and bare sheet below it.
 workshop:{win:[.068,.53,.952,.815],below:.5}
}
const keyOf=mats=>{const m=new Map(Object.entries(mats).map(([k,v])=>[v,k]));return x=>m.get(x)}

// Vertices of a part that reach the screen. Some modules hide the rest with a draw range.
const drawn=g=>g.index?g.attributes.position.count:min(g.attributes.position.count,g.drawRange.start+g.drawRange.count)
// Every painted wall that is still drawn: a quad of six vertices, a and b below, then up.
export function* facadeWalls(chunks,mats){
 const name=keyOf(mats)
 for(const [mesh] of chunks){
  const key=name(mesh.material);if(!PAINTED[key]||mesh.visible===false)continue
  const {position:p,uv}=mesh.geometry.attributes,ix=mesh.geometry.index?.array,seen=ix?new Set():null
  if(ix)for(let i=0;i<ix.length;i+=3)if(ix[i]!==ix[i+1])seen.add(floor(ix[i]/6))
  for(let q=0,n=drawn(mesh.geometry);q*6+5<n;q++){
   if(seen&&!seen.has(q))continue
   const i=q*6,x=p.getX(i),z=p.getZ(i),lo=p.getY(i),dx=p.getX(i+1)-x,dz=p.getZ(i+1)-z,L=hypot(dx,dz),hi=p.getY(i+2)
   // Triangles folded away by another module, roofs and slopes are no walls.
   if(L<.003||hi-lo<.003||abs(p.getY(i+1)-lo)>.01||abs(p.getX(i+3)-x)>.001||abs(p.getZ(i+3)-z)>.001)continue
   yield {mesh,key,q,x,z,lo,hi,dx:dx/L,dz:dz/L,L,u0:uv.getX(i),u1:uv.getX(i+1),v0:uv.getY(i),v1:uv.getY(i+2)}
  }
 }
}
// The boards of the base mesh: a leaf of 1.38 x 2.28 m and a pane of 0.90 x 1.01 m.
export function* baseBoards(chunks,mats){
 for(const [mesh] of chunks){
  const leaf=mesh.material===mats.wood
  if(!leaf&&mesh.material!==mats.glass)continue
  const p=mesh.geometry.attributes.position,ix=mesh.geometry.index?.array,seen=ix?new Set():null
  if(ix)for(let i=0;i<ix.length;i+=3)if(ix[i]!==ix[i+1])seen.add(floor(ix[i]/6))
  for(let q=0,n=drawn(mesh.geometry);q*6+5<n;q++){
   if(seen&&!seen.has(q))continue
   let a=1e9,b=-1e9,c=1e9,d=-1e9,e=1e9,f=-1e9
   for(let i=q*6;i<q*6+6;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);a=min(a,x);b=max(b,x);c=min(c,y);d=max(d,y);e=min(e,z);f=max(f,z)}
   const w=hypot(b-a,f-e),h=d-c
   if(leaf?abs(w-1.38)<.04&&abs(h-2.28)<.06:abs(w-.9)<.04&&abs(h-1.01)<.05)yield {mesh,q,leaf,x:(a+b)/2,z:(e+f)/2,lo:c,hi:d,w}
  }
 }
}

// ---- which building a wall belongs to ------------------------------------------------------------
export function houseIndex(D,size=24){
 const cells=new Map(),box=D.blocks.map(([p],i)=>{
  let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const [x,z] of p){a=min(a,x);b=max(b,x);c=min(c,z);d=max(d,z)}
  for(let u=floor(a/size);u<=floor(b/size);u++)for(let v=floor(c/size);v<=floor(d/size);v++){const k=u*8192+v,l=cells.get(k);if(l)l.push(i);else cells.set(k,[i])}
  return [a,c,b,d]
 })
 return (x,z,skip=-1)=>{
  for(const i of cells.get(floor(x/size)*8192+floor(z/size))||[]){
   const b=box[i];if(i===skip||x<b[0]||x>b[2]||z<b[1]||z>b[3])continue
   const p=D.blocks[i][0];let inside=false
   for(let k=0,j=p.length-1;k<p.length;j=k++){const [a,c]=p[k],[u,v]=p[j];if((c>z)!==(v>z)&&x<(u-a)*(z-c)/(v-c)+a)inside=!inside}
   if(inside)return i
  }
  return -1
 }
}
// Building and outward side of a wall. The order of a and b in the mesh gives (-dz, dx).
function owner(w,houseAt){
 const mx=w.x+w.dx*w.L/2,mz=w.z+w.dz*w.L/2
 for(const d of [.3,.08])for(const s of [1,-1]){const i=houseAt(mx+w.dz*d*s,mz-w.dx*d*s);if(i>=0)return [i,-w.dz*s,w.dx*s]}
 return [-1,-w.dz,w.dx]
}

// ---- measuring the finished scene ------------------------------------------------------------------
// Doors against windows on the same wall, by position along the wall and height. It knows nothing
// of the plan: painted windows come from the texture coordinates that are really on the wall, frames
// from the instances, doors from the boards still in the mesh and from the placed door models.
export function openingFaults({T,D,scene,chunks,mats,dress}){
 const houseAt=houseIndex(D),grid=new Map(),put=(x,z,o)=>{const k=floor(x/4)*8192+floor(z/4),l=grid.get(k);if(l)l.push(o);else grid.set(k,[o])}
 const stats={painted:0,frames:0,doors:0}
 for(const w of facadeWalls(chunks,mats)){
  const {win}=PAINTED[w.key],su=(w.u1-w.u0)/w.L,sv=(w.v1-w.v0)/(w.hi-w.lo);if(abs(su)<1e-6||abs(sv)<1e-6)continue
  let house
  for(let m=floor(min(w.u0,w.u1)-1e-4);m<max(w.u0,w.u1);m++)for(let n=floor(min(w.v0,w.v1)-1e-4);n<max(w.v0,w.v1);n++){
   const a=[(m+win[0]-w.u0)/su,(m+win[2]-w.u0)/su].sort((a,b)=>a-b),b=[(n+win[1]-w.v0)/sv,(n+win[3]-w.v0)/sv].sort((a,b)=>a-b)
   const s0=max(0,a[0]),s1=min(w.L,a[1]),y0=max(w.lo,w.lo+b[0]),y1=min(w.hi,w.lo+b[1])
   if(s1-s0<.04||y1-y0<.04)continue
   house??=owner(w,houseAt)
   stats.painted++
   const s=(s0+s1)/2,x=w.x+w.dx*s,z=w.z+w.dz*s
   put(x,z,{kind:'painted',x,z,dx:w.dx,dz:w.dz,half:(s1-s0)/2,lo:y0,hi:y1,house:house[0]})
  }
 }
 const poking=[],m=new T.Matrix4(),v=new T.Vector3(),k=new T.Vector3(),q=new T.Quaternion(),ax=new T.Vector3()
 scene.traverse(o=>{
  if(o.name!=='Window surrounds')return
  for(let i=0;i<o.count;i++){
   o.getMatrixAt(i,m);m.decompose(v,q,k);ax.set(1,0,0).applyQuaternion(q);if(k.x<.01)continue
   stats.frames++
   const w={kind:'frame',x:v.x,z:v.z,dx:ax.x,dz:ax.z,half:k.x*.566,lo:v.y-k.y*.545,hi:v.y+k.y*.532}
   w.house=houseAt(v.x+ax.z*.3,v.z-ax.x*.3);if(w.house<0)w.house=houseAt(v.x-ax.z*.3,v.z+ax.x*.3)
   put(w.x,w.z,w);if(w.house>=0&&dress?.has(w.house))poking.push(w)
  }
 })
 const doors=[]
 for(const b of baseBoards(chunks,mats))if(b.leaf)doors.push({kind:'board',x:b.x,z:b.z,half:b.w/2,lo:b.lo,hi:b.hi})
 scene.traverse(o=>{for(const d of o.userData?.houseDoors||[])doors.push({kind:'door',x:d.x,z:d.z,half:d.w/2,lo:d.y,hi:d.y+d.h})})
 stats.doors=doors.length
 const faults=[]
 for(const d of doors){
  let worst=null,framed=false
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const w of grid.get((floor(d.x/4)+a)*8192+floor(d.z/4)+b)||[]){
   const rx=d.x-w.x,rz=d.z-w.z,along=abs(rx*w.dx+rz*w.dz),off=abs(rx*w.dz-rz*w.dx)
   if(off>.35)continue
   const over=min(d.half+w.half-along,2*min(d.half,w.half)),tall=min(d.hi,w.hi)-max(d.lo,w.lo)
   if(over>.03&&tall>.05&&w.kind==='frame')framed=true
   if(over>.03&&tall>.05&&(!worst||over*tall>worst.area))worst={window:w.kind,over,tall,area:over*tall,house:w.house}
  }
  if(worst)faults.push({...worst,framed,door:d.kind,x:d.x,z:d.z})
 }
 return {faults,poking,doors,stats}
}

// ---- the plan ----------------------------------------------------------------------------------------
// Doors by name: width and height of the hole, and the colour of the leaf from far away.
export const DOORS={
 house_door_entry_a:{w:1,h:2.1,leaf:0xe9e9e5},
 house_entry_pvc_brown:{w:1,h:2.1,leaf:0x5d3c27},
 house_door_entry_b:{w:1,h:2.1,leaf:0x5f3f29},
 house_door_entry_c:{w:1,h:2.1,leaf:0x3a3f44},
 house_entry_double_timber:{w:1.36,h:2.2,leaf:0x5b4030},
 house_entry_double_glass:{w:1.5,h:2.2,leaf:0x3b444b},
 house_entry_double_white:{w:1.5,h:2.2,leaf:0xb9c0c3}
}
const HOME=['house_door_entry_a','house_entry_pvc_brown','house_door_entry_b','house_door_entry_c','house_entry_double_timber']
const FLATS=['house_entry_double_glass','house_entry_double_white','house_entry_double_timber']
const STEP=.17,TREAD=.3,DEEP=.15
// Modules with a facade of their own in front of the painted wall. A door is only planned
// where nothing of theirs stands before it.
const FRONTS=/industrial sites|^Oslobođenja/
// Rendered wall colours of the painted textures, for the reveals.
const RENDER={ivory:0xefdcc4,apricot:0xecb088,blue:0xb0c7cc,pink:0xe0a598,cream:0xe8d18b,white:0xeeece3,workshop:0xa3aca6}
const saltOf=id=>abs(typeof id==='number'?id:[...String(id)].reduce((s,c)=>s*31+c.charCodeAt(0)|0,7))*1259%997

export function houseOpenings(city,{rows=null,dress=null}={}){
 const {T,D,scene,chunks,mats,ground}=city,houseAt=houseIndex(D)
 const walls=[...facadeWalls(chunks,mats)],boards=[...baseBoards(chunks,mats)],near=new Map()
 const cell=(x,z)=>floor(x/2)*16384+floor(z/2)
 for(const w of walls){
  [w.house,w.nx,w.nz]=owner(w,houseAt)
  w.mx=w.x+w.dx*w.L/2;w.mz=w.z+w.dz*w.L/2;w.dressed=w.house>=0&&!!dress?.has(w.house)
  w.count=round(abs(w.u1-w.u0));w.floors=round(w.v1-w.v0)
  // Only a wall with whole bays and storeys can be planned.
  w.whole=w.count>0&&w.floors>0&&abs(abs(w.u1-w.u0)-w.count)<.01&&abs(w.v1-w.v0-w.floors)<.01&&abs(w.u0-round(w.u0))<.01&&abs(w.v0-round(w.v0))<.01
  const k=cell(w.mx,w.mz),l=near.get(k);if(l)l.push(w);else near.set(k,[w])
 }
 const wallAt=(x,z,r=.2)=>{
  let best=null,d=r
  for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const w of near.get(cell(x+i*2,z+j*2))||[]){const e=hypot(w.mx-x,w.mz-z);if(e<d){d=e;best=w}}
  return best
 }
 // Plaster facades of neighborhood.py: 9 cm in front, with their own doors.
 const second=new Set(),name=keyOf(mats)
 for(const [mesh] of chunks){
  if(!String(name(mesh.material)).startsWith('stucco'))continue
  const p=mesh.geometry.attributes.position
  for(let i=0;i+2<p.count;i+=3)if(p.getY(i)===p.getY(i+1)&&p.getY(i+2)-p.getY(i)>=2.4){
   const x=(p.getX(i)+p.getX(i+1))/2,z=(p.getZ(i)+p.getZ(i+1))/2,w=wallAt(x,z,.3);if(w)w.second=true,second.add(w.house)
  }
 }
 // ---- candidates: walls that had a board, and walls where a garden walk ends ----
 const houses=new Map(),want=w=>{let h=houses.get(w.house);if(!h)houses.set(w.house,h={i:w.house,id:D.blocks[w.house][1],walls:new Map(),length:0,floors:0});return h}
 const able=w=>w&&w.house>=0&&!w.dressed&&!second.has(w.house)&&w.whole&&(w.hi-w.lo)/w.floors>=2.32
 for(const b of boards){if(!b.leaf)continue;const w=wallAt(b.x,b.z);if(able(w))want(w).walls.set(w,null)}
 for(const r of [...rows?.links||[],...rows?.doors||[]]){
  const link=r.length>8
  if(dress?.has(r[0])||link&&(r[10]&1)||second.has(r[0]))continue
  let best=null,d=.4
  for(const w of walls)if(w.house===r[0]&&able(w)&&w.nx*cos(r[3])+w.nz*sin(r[3])>.9){
   const s=(r[1]-w.x)*w.dx+(r[2]-w.z)*w.dz,off=abs((r[1]-w.x)*w.dz-(r[2]-w.z)*w.dx);if(s>.6&&s<w.L-.6&&off<d){d=off;best=[w,s]}
  }
  if(best)want(best[0]).walls.set(best[0],{s:best[1],garage:link&&!!(r[10]&4)})
 }
 for(const w of walls){const h=houses.get(w.house);if(h){h.length+=w.L;h.floors=max(h.floors,w.floors)}}
 // ---- which wall looks at the street ----
 const segs=new Map(),sk=(x,z)=>floor(x/32)*8192+floor(z/32)
 for(const [kind,width,pts] of D.roads)if(kind==='road'||kind==='path')for(let i=1;i<pts.length;i++){
  const [a,b]=pts[i-1],[c,d]=pts[i],s=[a,b,c-a,d-b,width/2,kind==='path'?3:0]
  for(let u=floor((min(a,c)-24)/32);u<=floor((max(a,c)+24)/32);u++)for(let v=floor((min(b,d)-24)/32);v<=floor((max(b,d)+24)/32);v++){const k=u*8192+v,l=segs.get(k);if(l)l.push(s);else segs.set(k,[s])}
 }
 const street=(x,z,nx,nz)=>{
  let best=60
  for(const [a,b,c,d,half,extra] of segs.get(sk(x,z))||[]){
   const t=max(0,min(1,((x-a)*c+(z-b)*d)/(c*c+d*d||1))),rx=a+c*t-x,rz=b+d*t-z,l=hypot(rx,rz)||.01
   best=min(best,max(0,l-half)+extra+9*(1-(rx*nx+rz*nz)/l))
  }
  return best
 }
 const covers=()=>{
  const tris=[];scene.updateMatrixWorld?.(true)
  scene.traverse(o=>{
   if(!o.isMesh)return
   let own=false;for(let p=o;p;p=p.parent)if(FRONTS.test(p.name||'')){own=true;break}
   if(own&&o.geometry?.attributes?.position)tris.push(o)
  })
  return tris
 }
 let fronts=null
 const M=new T.Matrix4(),ball=new T.Sphere(),ray=new T.Ray(),A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3(),hit=new T.Vector3()
 const covered=(x,y,z,w)=>{
  fronts??=covers();ray.direction.set(-w.nx,0,-w.nz)
  for(const o of fronts){
   const p=o.geometry.attributes.position,ix=o.geometry.index,n=ix?ix.count:p.count
   // Glass, posts and cladding of these fronts are mostly instanced.
   if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere()
   for(let q=0;q<(o.isInstancedMesh?o.count:1);q++){
   if(o.isInstancedMesh){o.getMatrixAt(q,M);M.premultiply(o.matrixWorld)}else M.copy(o.matrixWorld)
   ball.copy(o.geometry.boundingSphere).applyMatrix4(M)
   if(hypot(ball.center.x-x,ball.center.z-z)>ball.radius+2)continue
   for(let i=0;i+2<n;i+=3){
    A.fromBufferAttribute(p,ix?ix.getX(i):i).applyMatrix4(M);B.fromBufferAttribute(p,ix?ix.getX(i+1):i+1).applyMatrix4(M);C.fromBufferAttribute(p,ix?ix.getX(i+2):i+2).applyMatrix4(M)
    if(min(A.x,B.x,C.x)>x+2||max(A.x,B.x,C.x)<x-2||min(A.z,B.z,C.z)>z+2||max(A.z,B.z,C.z)<z-2)continue
    for(const h of [.5,1.2,1.9])for(const s of [-.5,0,.5]){
     ray.origin.set(x+w.nx*1.5-w.nz*s,y+h,z+w.nz*1.5+w.nx*s)
     if(ray.intersectTriangle(A,B,C,false,hit)&&hit.distanceTo(ray.origin)<1.44)return true
    }
   }}
  }
  return false
 }
 // Pavements, roads and the paved boulevard lie up to 23 cm above the ground that ground() knows.
 // Only their triangles beside a planned wall are kept, as x, y, z of three corners.
 let slabs=null
 const paving=()=>{
  const cells=new Set(),grid=new Map(),v=[0,1,2].map(()=>new T.Vector3())
  for(const h of houses.values())for(const w of h.walls.keys())for(let s=0;s<=w.L;s+=1)for(const o of [.2,1])cells.add(cell(w.x+w.dx*s+w.nx*o,w.z+w.dz*s+w.nz*o))
  scene.traverse(o=>{
   if(!o.isMesh||o.isInstancedMesh||!o.geometry?.attributes?.position)return
   if(o.name!=='Footways'&&o.material!==mats.road&&!/^Bulevar/.test(o.name||o.parent?.name||''))return
   const p=o.geometry.attributes.position,ix=o.geometry.index,n=ix?ix.count:p.count
   for(let i=0;i+2<n;i+=3){
    for(let j=0;j<3;j++)v[j].fromBufferAttribute(p,ix?ix.getX(i+j):i+j).applyMatrix4(o.matrixWorld)
    const [a,b,c]=v,cross=(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x)
    if(abs(cross)<.001||max(a.y,b.y,c.y)-min(a.y,b.y,c.y)>1.5)continue
    let row=null
    for(let u=floor(min(a.x,b.x,c.x)/2);u<=floor(max(a.x,b.x,c.x)/2);u++)for(let t=floor(min(a.z,b.z,c.z)/2);t<=floor(max(a.z,b.z,c.z)/2);t++){
     const k=u*16384+t;if(!cells.has(k))continue
     row??=[a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z,cross];const l=grid.get(k);if(l)l.push(row);else grid.set(k,[row])
    }
   }
  })
  return grid
 }
 const surface=(x,z)=>{
  slabs??=paving();const g=ground(x,z);let y=g
  for(const [ax,ay,az,bx,by,bz,cx,cy,cz,d] of slabs.get(cell(x,z))||[]){
   const u=((x-ax)*(cz-az)-(z-az)*(cx-ax))/d,v=((bx-ax)*(z-az)-(bz-az)*(x-ax))/d
   if(u<-.01||v<-.01||u+v>1.01)continue
   const h=ay+(by-ay)*u+(cy-ay)*v;if(h<g+.45)y=max(y,h)
  }
  return y
 }
 // Highest and lowest ground in front of a door, over the width of its step.
 const land=(w,s,half,out)=>{let lo=1e9,hi=-1e9;for(const a of [-half,0,half])for(const b of [.05,.4,out]){const x=w.x+w.dx*(s+a)+w.nx*b,z=w.z+w.dz*(s+a)+w.nz*b;lo=min(lo,ground(x,z));hi=max(hi,surface(x,z))}return [lo,hi]}
 // Where on the wall. fixed: a garden walk ends there.
 function stand(w,type,fixed,salt){
  const d=DOORS[type],{win}=PAINTED[w.key],bay=w.L/w.count,need=d.w/2+.12,flip=w.u1<w.u0
  const clash=s=>{const list=[];if(w.key==='workshop')return list;for(let j=0;j<w.count;j++){const a=(j+(flip?1-win[2]:win[0]))*bay,b=(j+(flip?1-win[0]:win[2]))*bay;if(s+need>a&&s-need<b)list.push(j)}return list}
  let s=fixed??w.L/2
  if(fixed==null&&clash(s).length&&w.count>2&&salt%2)for(const side of salt%4<2?[1,-1]:[-1,1]){const t=w.L/2+side*bay/2;if(!clash(t).length){s=t;break}}
  if(fixed==null)s=max(d.w/2+.4,min(w.L-d.w/2-.4,s))
  return [s,clash(s)]
 }
 const doors=[],byWall=new Map()
 const tryDoor=(h,w,type,fixed,role)=>{
  const d=DOORS[type],salt=saltOf(h.id);if(w.L<d.w+.8)return null
  const [s,bays]=stand(w,type,fixed,salt),x=w.x+w.dx*s,z=w.z+w.dz*s
  if(fixed==null)for(const f of [.5,1.2])if(houseAt(x+w.nx*f,z+w.nz*f,w.house)>=0)return null
  const [lo,hi]=land(w,s,d.w/2+.15,.8),storey=(w.hi-w.lo)/w.floors
  const y=max(w.lo+.02,hi+.05),scale=min(1,(storey-.1-(y-w.lo))/d.h)
  // More than five steps would need a railing and a landing. Another wall is the better place.
  if(scale<.9||y-lo>.88)return null
  if(covered(x,y,z,w))return null
  // The step has to stay off the carriageway.
  return {house:h.i,id:h.id,type,role,x,z,y,s,w:d.w,h:d.h*scale,scale,nx:w.nx,nz:w.nz,yaw:atan2(w.nx,w.nz),wall:w,bays,lo,hi,fixed:fixed!=null,key:w.key,salt}
 }
 const keep=d=>{doors.push(d);byWall.set(d.wall,d)}
 for(const h of houses.values()){
  const salt=saltOf(h.id),flats=h.floors>2,shed=[...h.walls.keys()].every(w=>w.key==='workshop')
  const list=[...h.walls].map(([w,row])=>({w,row,score:(row?-100:0)+street(w.mx+w.nx,w.mz+w.nz,w.nx,w.nz)-min(w.L,12)*.15})).sort((a,b)=>a.score-b.score)
  const front=shed?'house_door_entry_c':flats?FLATS[salt%FLATS.length]:HOME[salt%HOME.length]
  let main=null
  for(const {w,row} of list){main=tryDoor(h,w,front,row?.s,'front');if(main)break}
  if(!main)continue
  keep(main)
  // A second entrance far from the first on long buildings, a plain steel door at the back.
  const more=h.length>150?3:h.length>58?2:h.length>34?1:0
  for(const {w} of list){
   if(doors.filter(d=>d.house===h.i).length>more)break
   if(byWall.has(w)||doors.some(d=>d.house===h.i&&hypot(d.x-w.mx,d.z-w.mz)<9))continue
   const back=w.nx*main.nx+w.nz*main.nz<.5,d=tryDoor(h,w,back||shed?'house_door_entry_c':front,null,back?'back':'front')
   if(d)keep(d)
  }
 }
 const leave=new Map();for(const d of doors)leave.set(d.wall.mesh.id+'/'+d.wall.q,d)
 return {
  walls,doors,boards,houses,
  // Is the wall at x,z behind the second skin of a dressed house?
  dressed:(mesh,q)=>wallIs(mesh,q)?.dressed===true,
  // Has the window of bay j in storey k been left out for a door?
  hides:(mesh,q,j,k)=>{const d=k===0&&leave.get(mesh.id+'/'+q);return !!d&&d.bays.includes(j)},
  apply(){this.root=apply(city,{doors,boards});return this.root},
  // Street houses, station and yards are built after the doors and take walls of the base mesh away.
  // Called once when the town is complete: a door whose wall is gone goes with it. Shop fronts and
  // hall cladding are put up later too. Behind them the recess stays closed by its far leaf, while
  // steps, letter box and leaf are taken away, or the steps would lead to a blind wall.
  prune(){
   const root=this.root;if(!root||root.userData.pruned)return 0
   root.userData.pruned=true
   const {mesh,ranges}=root.userData.doorways,ix=mesh.geometry.index,lost=new Set(),hidden=new Set(),list=root.userData.houseDoors
   const left=[...facadeWalls(chunks,mats)]
   fronts=null
   list.forEach((d,i)=>{
    // The wall above the door is what is left when only a trim or an awning was taken.
    if(!left.some(w=>w.lo<=d.y+d.h+.02&&w.hi>d.y+d.h+.05&&abs((d.x-w.x)*w.dz-(d.z-w.z)*w.dx)<.02&&(d.x-w.x)*w.dx+(d.z-w.z)*w.dz>-.01&&(d.x-w.x)*w.dx+(d.z-w.z)*w.dz<w.L+.01))lost.add(i)
    else if(covered(d.x,d.y,d.z,d)){lost.add(i);hidden.add(i)}
   })
   for(const i of lost){ix.array.fill(0,ranges[i][hidden.has(i)?2:0],ranges[i][1])
    for(const f of root.userData.fields)f.hide?.((x,z)=>hypot(x-list[i].x,z-list[i].z)<.05)}
   if(lost.size)ix.needsUpdate=true
   root.userData.houseDoors=list.filter((_,i)=>!lost.has(i))
   return lost.size
  }
 }
 function wallIs(mesh,q){
  if(!wallIs.map){wallIs.map=new Map();for(const w of walls)wallIs.map.set(w.mesh.id+'/'+w.q,w)}
  return wallIs.map.get(mesh.id+'/'+q)
 }
}

// ---- cutting the base mesh ---------------------------------------------------------------------------
// A bay without its window. Left of the window the paint stays as it is, the rest is laid with the
// plain strip at the right end of the bay, back and forth, so no seam shows in the render.
function plainBay({lo,hi}){
 const out=[[0,lo,0,lo]],seg=1-hi-.004;let x=lo
 for(let k=0;x<hi-1e-6;k++){const e=min(hi,x+seg),d=e-x;out.push([x,e,...(k%2?[hi+seg,hi+seg-d]:[hi,hi+d])]);x=e}
 out.push([hi,1,hi,1]);return out
}
// New quads for a wall with a door: [s0,s1,y0,y1,u at s0,u at s1,v at y0,v at y1].
export function cutWall(w,door){
 const out=[],bay=w.L/w.count,storey=(w.hi-w.lo)/w.floors,sign=w.u1>w.u0?1:-1,top=door.y+door.h
 const a=door.s-door.w/2,b=door.s+door.w/2,vAt=y=>w.v0+(y-w.lo)/storey,ground=w.lo+storey,style=PAINTED[w.key]
 const cols=[]
 for(let j=0;j<w.count;j++){
  const blank=door.bays.includes(j)&&style.lo!==undefined
  // Tile coordinate runs against s on a wall whose picture is mirrored.
  const pieces=blank?plainBay(style):[[0,1,0,1]]
  for(const [p,q,f,g] of pieces){
   const s0=(j+(sign>0?p:1-q))*bay,s1=(j+(sign>0?q:1-p))*bay,tile=sign>0?w.u0+j:w.u0-j-1
   cols.push([s0,s1,tile+(sign>0?f:g),tile+(sign>0?g:f)])
  }
  if(w.floors>1)out.push([j*bay,(j+1)*bay,ground,w.hi,w.u0+sign*j,w.u0+sign*(j+1),vAt(ground),w.v1])
 }
 for(const [s0,s1,u0,u1] of cols){
  const mid=s=>u0+(u1-u0)*(s-s0)/(s1-s0),marks=[s0,...[a,b].filter(s=>s>s0+1e-4&&s<s1-1e-4),s1]
  for(let k=1;k<marks.length;k++){
   const p=marks[k-1],q=marks[k],hole=p>=a-1e-4&&q<=b+1e-4,spans=hole?[[w.lo,door.y],[top,ground]]:[[w.lo,ground]]
   for(const [y0,y1] of spans)if(y1-y0>.002)out.push([p,q,y0,y1,mid(p),mid(q),vAt(y0),vAt(y1)])
  }
 }
 return out
}
function rebuild(T,mesh,drop,add){
 const g=mesh.geometry,old=g.index?.array,names=Object.keys(g.attributes),count=old?g.attributes.position.count:drawn(g),extra=add.reduce((n,a)=>n+a.quads.length*6,0)
 // Without an index the dropped faces leave the arrays, with one they leave the index.
 const stay=[];if(!old)for(let q=0;q*6<count;q++)if(!drop.has(q))stay.push(q)
 const base=old?count:stay.length*6
 for(const n of names){
  const a=g.attributes[n],size=a.itemSize,arr=new a.array.constructor((base+extra)*size)
  if(old)arr.set(a.array.subarray(0,count*size));else stay.forEach((q,k)=>arr.set(a.array.subarray(q*6*size,(q*6+6)*size),k*6*size))
  let at=base*size
  for(const {wall:w,quads} of add){
   // Corners a and b below, d and c above. Everything but the texture is blended between them.
   const c=[0,1,5,2].map(k=>(w.q*6+k)*size)
   for(const [s0,s1,y0,y1,u0,u1,v0,v1] of quads)for(const [s,y,u,v] of [[s0,y0,u0,v0],[s1,y0,u1,v0],[s1,y1,u1,v1],[s0,y0,u0,v0],[s1,y1,u1,v1],[s0,y1,u0,v1]]){
    const e=s/w.L,f=(y-w.lo)/(w.hi-w.lo)
    if(n==='uv'){arr[at++]=u;arr[at++]=v;continue}
    for(let k=0;k<size;k++){const p=a.array[c[0]+k],q=a.array[c[1]+k],r=a.array[c[2]+k],t=a.array[c[3]+k];arr[at++]=(p*(1-e)+q*e)*(1-f)+(r*(1-e)+t*e)*f}
   }
  }
  g.setAttribute(n,new T.BufferAttribute(arr,size,a.normalized))
 }
 if(old){
  const kept=[];for(let i=0;i<old.length;i+=3)if(!drop.has(floor(old[i]/6)))kept.push(old[i],old[i+1],old[i+2])
  for(let i=0;i<extra;i++)kept.push(base+i)
  g.setIndex(new T.BufferAttribute(base+extra>65535?new Uint32Array(kept):new Uint16Array(kept),1))
 }
 // fuel.js shortens parts of the town and leaves a draw range behind that would hide the new pieces.
 g.setDrawRange(0,Infinity)
 // The outline of the part has not grown. A box made earlier stays right as well.
}

// ---- the doors themselves ------------------------------------------------------------------------------
function apply(city,{doors,boards}){
 const {T,scene,kit,pbr}=city,edits=new Map(),edit=m=>{let e=edits.get(m);if(!e)edits.set(m,e={drop:new Set(),add:[]});return e}
 for(const b of boards)edit(b.mesh).drop.add(b.q)
 for(const d of doors){const e=edit(d.wall.mesh);e.drop.add(d.wall.q);e.add.push({wall:d.wall,quads:cutWall(d.wall,d)})}
 for(const [mesh,{drop,add}] of edits)rebuild(T,mesh,drop,add)
 if(!doors.length)return null
 if(kit?.models?.has('house_door_entry_a'))models(T,kit,pbr)
 const root=new T.Group();root.name='House entrances'
 root.userData.houseDoors=doors.map(({house,id,type,role,x,z,y,w,h,s,nx,nz,lo,fixed})=>({house,id,type,role,x,z,y,w,h,s,nx,nz,lo,fixed}))
 const make=doorways(T,pbr,doors);root.add(make.mesh);root.userData.houseDoors.forEach((d,i)=>d.steps=make.steps[i])
 root.userData.doorways=make;root.userData.fields=[]
 // Near doors are instances of the kit. Beyond their range the coloured leaf at the back of the
 // recess, a part of the one mesh above, is all that is drawn.
 const q=new T.Quaternion(),up=new T.Vector3(0,1,0)
 for(const type of new Set(doors.map(d=>d.type))){
  const list=doors.filter(d=>d.type===type).map(d=>[d.x,d.y,d.z,d.yaw,1,new T.Matrix4().compose(new T.Vector3(d.x,d.y,d.z),q.setFromAxisAngle(up,d.yaw),new T.Vector3(1,d.scale,1))])
  // Beyond 90 m the coloured leaf in the doorway mesh is all that can be seen of a door.
  const field=kit.field(type,list,{cell:64,near:[26,60],far:90,castShadow:false});root.userData.fields.push(field);root.add(field.group)
 }
 scene.add(root);return root
}

// Box with texture coordinates in metres, as the scans expect.
function box(T,w,h,d,x,y,z){
 const g=new T.BoxGeometry(w,h,d).translate(x,y,z),p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv
 for(let i=0;i<p.count;i++)abs(n.getX(i))>.5?uv.setXY(i,p.getZ(i),p.getY(i)):abs(n.getY(i))>.5?uv.setXY(i,p.getX(i),p.getZ(i)):uv.setXY(i,p.getX(i),p.getY(i))
 return g
}
function join(T,list){
 const g=new T.BufferGeometry();let n=0,m=0;for(const a of list){n+=a.attributes.position.count;m+=a.index.count}
 const pos=new Float32Array(n*3),nor=new Float32Array(n*3),uv=new Float32Array(n*2),ix=new Uint16Array(m);let v=0,k=0
 for(const a of list){pos.set(a.attributes.position.array,v*3);nor.set(a.attributes.normal.array,v*3);uv.set(a.attributes.uv.array,v*2);for(const i of a.index.array)ix[k++]=i+v;v+=a.attributes.position.count}
 g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(new T.BufferAttribute(ix,1));return g
}
// Doors the kit does not have: the entry door in brown PVC and three with two leaves. They stand
// like the kit doors, x along the wall, the face of the wall at z=0, the leaf 6 to 14 cm behind it.
function models(T,kit,pbr){
 if(kit.models.has('house_entry_pvc_brown'))return
 const pane=pbr.get('glass_dark',{opacity:1}),steel=pbr.get('steel'),stone=pbr.get('plaster_white',{color:'#f0ece2'})
 const level=parts=>{const r=new T.Group();for(const [m,list] of parts)if(list.length){const o=new T.Mesh(join(T,list),m);o.castShadow=o.receiveShadow=true;r.add(o)}r.updateMatrixWorld(true);return r}
 const add=(name,levels)=>{const scene=new T.Group();scene.name=name;scene.add(...levels);scene.updateMatrixWorld(true);kit.models.set(name,{scene,levels})}
 const brown=pbr.get('pvc_white',{color:0x5d3c27}),from=kit.models.get('house_door_entry_a')
 add('house_entry_pvc_brown',from.levels.map(l=>{
  const c=l.clone();c.traverse(o=>{if(o.isMesh)o.material=o.material.userData?.pbr==='pvc_white'||o.material.name==='pvc_white'?brown:/^house_glass/.test(o.material.name||'')?pane:o.material});return c
 }))
 const double=(name,W,H,frame,panel,glazed)=>{
  const make=full=>{
   const f=[],p=[],g=[],s=[],t=[],B=(l,...a)=>l.push(box(T,...a)),leaf=(W-.12)/2
   // Frame, 6 cm wide, and a light above the leaves on the glazed ones.
   for(const x of [-1,1])B(f,.06,H,.09,x*(W/2-.03),H/2,-.1);B(f,W-.12,.06,.09,0,H-.03,-.1)
   const top=H-.06
   for(const side of [-1,1]){
    const c=side*(leaf/2+.002),stile=glazed?.075:.095,w=leaf-.006
    if(!full){B(glazed?g:p,w,top-.02,.03,c,top/2+.01,-.095)
     if(glazed){B(f,w,.3,.05,c,.16,-.092);for(const e of [-1,1])B(f,.07,top-.02,.05,c+e*(w/2-.035),top/2+.01,-.092)}else B(g,w-.24,.62,.036,c,1.52,-.094)
     continue}
    for(const e of [-1,1])B(f,stile,top-.02,.05,c+e*(w/2-stile/2),top/2+.01,-.092)
    B(f,w-2*stile,stile,.05,c,top-stile/2,-.092);B(f,w-2*stile,glazed?.12:.2,.05,c,glazed?.07:.11,-.092)
    const x=w-2*stile
    if(glazed){
     B(f,x,.07,.05,c,.92,-.092);B(g,x,.79,.012,c,.505,-.096);B(g,x,top-stile-.955,.012,c,(top-stile+.955)/2,-.096)
     // Upright pull handle on both leaves, a closer rail on the lower pane.
     B(s,.028,.62,.028,side*.075,1.18,-.012);for(const y of [.93,1.43])B(s,.02,.02,.06,side*.075,y,-.04)
     if(side>0)B(s,x,.04,.02,c,.5,-.075)
    }else{
     // Two raised panels below, a small light with one glazing bar above.
     B(f,x,.09,.05,c,.78,-.092);B(f,x,.08,.05,c,1.24,-.092)
     for(const [y,h] of [[.475,.52],[1.01,.37]]){B(p,x,h,.022,c,y,-.102);B(p,x-.09,h-.09,.036,c,y,-.095);B(f,x-.15,h-.15,.05,c,y,-.091)}
     B(g,x,top-stile-1.28,.012,c,(top-stile+1.28)/2,-.1);B(f,x,.026,.034,c,(top-stile+1.28)/2,-.092)
    }
   }
   if(full){
    // Cover strip where the leaves meet, a lever with its plate, a letter slot in the fixed leaf.
    B(f,.05,top-.03,.03,0,top/2,-.06)
    if(!glazed){B(s,.042,.23,.008,.075,1.05,-.063);B(s,.018,.018,.05,.075,1.09,-.04);B(s,.12,.018,.018,.12,1.09,-.018);B(s,.25,.06,.008,-leaf/2-.002,1.24,-.063);B(s,.2,.012,.014,-leaf/2-.002,1.25,-.059)}
   }
   B(t,W-.1,.022,.25,0,.011,-.1)
   return level([[frame,f],[panel,p],[pane,g],[steel,s],[stone,t]])
  }
  add(name,[make(true),make(false)])
 }
 const wood=c=>pbr.get('wood_painted',{color:c}),alu=c=>pbr.get('metal_painted',{color:c})
 double('house_entry_double_timber',1.36,2.2,wood('#5b4030'),wood('#6d4c37'),false)
 double('house_entry_double_glass',1.5,2.2,alu('#3a3f44'),alu('#2d3135'),true)
 double('house_entry_double_white',1.5,2.2,pbr.get('pvc_white'),pbr.get('pvc_white'),true)
}

// Is a strip of the ground floor free of windows and corners?
function freeAt(w,d,s,half){
 if(s-half<.1||s+half>w.L-.1)return false
 const {win}=PAINTED[w.key],bay=w.L/w.count,flip=w.u1<w.u0
 for(let j=0;j<w.count;j++)if(!d.bays.includes(j)&&s+half>(j+(flip?1-win[2]:win[0]))*bay&&s-half<(j+(flip?1-win[0]:win[2]))*bay)return false
 return true
}
// Reveals, trim, threshold, steps, a letter box and the far leaf of every door in one mesh.
function doorways(T,pbr,doors){
 const pos=[],nor=[],uv=[],col=[],index=[],steps=[],ranges=[],c=new T.Color()
 for(const d of doors){
  const from=index.length;ranges.push([from,from])
  const w=d.wall,tx=w.dx,tz=w.dz,{nx,nz}=d,P=(s,y,o)=>[d.x+tx*s+nx*o,y,d.z+tz*s+nz*o]
  // Wall paint and white plaster share one scan, the vertex colour makes the difference.
  const tone=(hex,k=1.75)=>{c.setHex(hex);return [c.r*k,c.g*k,c.b*k]}
  const quad=(a,b,e,f,n,u,v,t)=>{
   const o=pos.length/3;pos.push(...a,...b,...e,...f);for(let i=0;i<4;i++){nor.push(...n);col.push(...t)}
   uv.push(0,0,u,0,u,v,0,v)
   const p=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],q=[e[0]-a[0],e[1]-a[1],e[2]-a[2]],front=(p[1]*q[2]-p[2]*q[1])*n[0]+(p[2]*q[0]-p[0]*q[2])*n[1]+(p[0]*q[1]-p[1]*q[0])*n[2]>0
   index.push(...front?[o,o+1,o+2,o,o+2,o+3]:[o,o+2,o+1,o,o+3,o+2])
  }
  // Box against the wall: s0..s1 along it, y0..y1, from o0 out to o1.
  const block=(s0,s1,y0,y1,o0,o1,t,below=false)=>{
   quad(P(s0,y0,o1),P(s1,y0,o1),P(s1,y1,o1),P(s0,y1,o1),[nx,0,nz],s1-s0,y1-y0,t)
   quad(P(s0,y1,o0),P(s1,y1,o0),P(s1,y1,o1),P(s0,y1,o1),[0,1,0],s1-s0,o1-o0,t)
   for(const [s,k] of [[s0,-1],[s1,1]])quad(P(s,y0,o0),P(s,y0,o1),P(s,y1,o1),P(s,y1,o0),[tx*k,0,tz*k],o1-o0,y1-y0,t)
   if(below)quad(P(s0,y0,o0),P(s1,y0,o0),P(s1,y0,o1),P(s0,y0,o1),[0,-1,0],s1-s0,o1-o0,t.map(v=>v*.6))
  }
  const h=d.w/2,y=d.y,top=y+d.h,wall=tone(RENDER[d.key]),leaf=tone(DOORS[d.type].leaf,1.5)
  for(const k of [-1,1])quad(P(k*h,y,0),P(k*h,y,-DEEP),P(k*h,top,-DEEP),P(k*h,top,0),[-tx*k,0,-tz*k],DEEP,d.h,wall.map(v=>v*.93))
  quad(P(-h,top,0),P(h,top,0),P(h,top,-DEEP),P(-h,top,-DEEP),[0,-1,0],d.w,DEEP,wall.map(v=>v*.8))
  quad(P(-h,y,-DEEP),P(h,y,-DEEP),P(h,top,-DEEP),P(-h,top,-DEEP),[nx,0,nz],d.w,d.h,leaf)
  // The painted windows have a pale border, the door gets the same as a real band.
  if(d.key!=='workshop'){const b=.085,t=tone(0xf4ead6);block(-h-b,-h,y,top+b,0,.02,t,true);block(h,h+b,y,top+b,0,.02,t,true);block(-h,h,top,top+b,0,.02,t,true)}
  // Threshold and steps. The upper slab ends level with the bottom of the door, each step below it
  // is one tread longer, the last goes into the ground.
  ranges.at(-1)[2]=index.length
  const grey=tone(0xa7a59f,1.2),sill=y-.005,wide=h+.16,rise=max(0,sill-d.lo),n=max(1,ceil((rise-.02)/STEP)),each=rise/n,list=[]
  const front=rise<.12?.2:.62
  quad(P(-h,sill,-DEEP),P(h,sill,-DEEP),P(h,sill,0),P(-h,sill,0),[0,1,0],d.w,DEEP,grey)
  for(let k=0;k<n;k++){
   const t=sill-each*k,o0=k?front+TREAD*(k-1):0,o1=front+TREAD*k,s=wide+.1*k
   block(-s,s,d.lo-.3,t,o0,o1,grey);list.push([t,o1])
  }
  steps.push(list);ranges.at(-1)[1]=index.length
  // Letter box beside the door of a house, nothing on it: no names and no numbers are invented.
  if(d.role==='front'&&d.key!=='workshop'&&d.salt%3){
   const s=[1,-1].map(k=>k*(d.salt%2?1:-1)*(h+.36)).find(s=>freeAt(w,d,d.s+s,.2));if(s===undefined)continue // no room beside the door
   const dark=tone([0x4a4e52,0x6b3b2c,0x59645b][d.salt%3],1.5)
   block(s-.14,s+.14,y+1.22,y+1.56,0,.1,dark,true);block(s-.155,s+.155,y+1.56,y+1.585,0,.13,dark,true);block(s-.1,s+.1,y+1.47,y+1.485,.1,.103,tone(0x15171a,1))
   ranges.at(-1)[1]=index.length
  }
 }
 const g=new T.BufferGeometry()
 for(const [n,a,k] of [['position',pos,3],['normal',nor,3],['uv',uv,2],['color',col,3]])g.setAttribute(n,new T.Float32BufferAttribute(a,k))
 g.setIndex(index);g.computeBoundingSphere()
 const m=pbr.get('plaster_white',{scale:1.0003});m.vertexColors=true
 const mesh=new T.Mesh(g,m);mesh.name='House doorways';mesh.receiveShadow=true;mesh.castShadow=false
 return {mesh,steps,ranges}
}
