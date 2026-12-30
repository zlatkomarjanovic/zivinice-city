// Markanova stanica. Walk01 t1328: transverse bays at the north setback.
// t1385 and t1396: full-depth two-tone blocks from bakery to baby centar.
// t1408: shoulder and drives south of the shops. Bay occupation, stone size
// and the position of the material change are estimates, in metres.
const {sin,cos,min,max,abs,PI,hypot}=Math
const A=-.071,C=cos(A),S=sin(A),X=-508.82,Z=-843.56
export const markanovaPoint=(u,v)=>[X+u*C-v*S,Z+u*S+v*C]
const local=(x,z)=>[(x-X)*C+(z-Z)*S,(z-Z)*C-(x-X)*S]
const clamp=t=>min(1,max(0,t))
const north=23.97,pitch=2.517,end=north+pitch*6
// Intersect the actual road borders with each stone row. Do not assume
// a parallel road and shop wall, particularly at the rounded west end.
function rim(row,axis,sign){
 const [,w,points]=row
 const p=points.map(q=>local(...q))
 const edges=[]
 for(let i=1;i<p.length;i++){
  const a=p[i-1],b=p[i],d=b[axis]-a[axis]
  if(abs(d)<.01)continue
  const k=(b[1-axis]-a[1-axis])/d
  edges.push({lo:min(a[axis],b[axis]),hi:max(a[axis],b[axis]),k,b:a[1-axis]-k*a[axis]+sign*(w/2+.025)*hypot(1,k)})
 }
 return t=>{
  let best=Infinity,h
  for(const e of edges){
   const r=max(e.lo-t,t-e.hi,0)
   if(r<best){best=r;h=e.k*t+e.b}
  }
  return h
 }
}
export function shopStreet({T,D,ground,scene,tex={}},lanes){
 let bakery
 const west=rim(lanes[878],1,1),top=rim(lanes[210],0,1)
 // The two sections meet along a shared row. No joint across either shop threshold.
 const bend=-1.6
 const rowStart=v=>west(v)+max(0,2.3-v)*.55
 const turn=rowStart(bend)
 // Return the checker into the six metre radius of the ADITEX shop.
 // The old straight edge left the dark foundation exposed outside the wall.
 const corner=[[0,6],[.18,4.51],[.66,3.21],[1.73,1.87],[2.91,.88],[4.45,.23],[6,0]]
 const rounded=v=>{
  for(let j=1;j<corner.length;j++){
   const [a,u]=corner[j-1],[b,w]=corner[j]
   if(v<=b)return .12+u+(w-u)*(v-a)/(b-a)
  }
  return .12
 }
 const east=v=>v<0?40.2:v<6?rounded(v):v<42?.12:v<48?1.9:-2.45
 const lip=(u,v)=>.313-.042*clamp((u+2.4)/2.4)*clamp((v-1)/4)*clamp((42-v)/3)
 function surface(u,v){
  if(v<bend)return u>=turn&&u<=40.2&&v>=top(u)
  if(v>53||u<rowStart(v))return false
  if(v<3.1&&u>=north-.17&&u<=40.2)return true
  return u<=east(v)
 }
 function height(x,z){
  if(x<X-12||x>X+43||z<Z-11||z>Z+54)return bakery.height(x,z)
  const [u,v]=local(x,z)
  return surface(u,v)?lip(u,v):0
 }
 function walkable(x,z){
  if(bakery.height(x,z))return bakery.foot(x,z)
  if(!height(x,z))return false
  const [u,v]=local(x,z)
  return !(u>=north&&u<=end&&v<2.5||u> -3.5&&v>42&&v<48)
 }
 const root=new T.Group()
 root.name='Markanova · Pekara i Baby centar';root.userData.live=true;scene.add(root)
 const pos=[],uv=[],colors=[],ix=[],tints=new Map()
 function quad(points,tone,reverse=false){
  const i=pos.length/3
  if(!tints.has(tone))tints.set(tone,new T.Color(tone).multiplyScalar(tex.concrete_pavers_02?1.8:1).toArray())
  const tint=tints.get(tone)
  for(const [u,v,rise=0] of points){
   const [x,z]=markanovaPoint(u,v)
   pos.push(x,ground(x,z)+lip(u,v)+rise,z)
   uv.push(v/3.2,-u/2.64);colors.push(...tint)
  }
  if(reverse)ix.push(i,i+1,i+2,i,i+2,i+3)
  else ix.push(i,i+2,i+1,i,i+3,i+2)
 }
 // Checker pairs stay at street scale. The last course is scribed to the
 // kerb, avoiding both a grass slot and the old overhang at the road.
 const field=(i,j)=>i%2===0&&j%2===0?0x777673:0xb7afa4
 function strip(a,b,l,r,tone){
  const n=max(1,Math.ceil((b-a)/.4))
  for(let j=0;j<n;j++){
   const v=a+(b-a)*j/n,w=a+(b-a)*(j+1)/n
   const m=max(1,Math.ceil(max(r-l(v),r-l(w))/.33))
   for(let i=0;i<m;i++){
    const right=r-i*.33,left=right-.33
    const p=[[max(left,l(v)),v],[max(right,l(v)),v],[max(right,l(w)),w],[max(left,l(w)),w]]
    if(p[0][0]!==p[1][0]||p[2][0]!==p[3][0])quad(p,tone(i,j))
   }
   quad([[l(v),v],[l(w),w],[l(w),w,-.305],[l(v),v,-.305]],0x878583)
   if(a>=42)quad([[r,v],[r,w],[r,w,-.305],[r,v,-.305]],0x878583,true)
  }
 }
 strip(bend,0,rowStart,40.2,field)
 strip(0,42,rowStart,.12,field)
 // Extend the existing grid and cut the last stone to the wall.
 for(let j=0;j<15;j++){
  const a=j*.4,b=a+.4,p=rounded(a),q=rounded(b)
  for(let k=0,l=.12;l<p;k++,l+=.33){
   const r=l+.33
   quad([[l,a],[min(p,r),a],[min(q,r),b],[min(q,l),b]],field(k+1,j))
  }
 }
 strip(0,3.1,()=>north-.17,40.2,field)
 strip(42,48,rowStart,1.9,field)
 strip(48,53,rowStart,-2.45,()=>0x928d84)
 // The north edge follows II. ulica even where the bay row turns away.
 const N=Math.ceil((40.2-turn)/.4)
 for(let i=0;i<N;i++){
  const u=turn+(40.2-turn)*i/N,w=turn+(40.2-turn)*(i+1)/N
  for(let j=0;j<8;j++){
   const line=(x,k)=>[x,bend+(top(x)-bend)*k/8]
   quad([line(u,j+1),line(w,j+1),line(w,j),line(u,j)],field(i,j))
  }
  quad([[u,top(u)],[w,top(w)],[w,top(w),-.305],[u,top(u),-.305]],0x878583,true)
 }
 // Close the exposed ends of the paving and the two returns by the drives.
 for(const [a,b,v] of [[rowStart(53),-2.45,53],[-2.45,1.9,48],[.12,1.9,42],[north-.17,40.2,3.1]]){
  quad([[a,v],[b,v],[b,v,-.305],[a,v,-.305]],0x878583,v===42)
 }
 const geo=new T.BufferGeometry()
 for(const [key,data,size] of [['position',pos,3],['color',colors,3],['uv',uv,2]])geo.setAttribute(key,new T.Float32BufferAttribute(data,size))
 geo.setIndex(ix);geo.computeVertexNormals()
 // Reuse the scan already loaded by Markanova. Do not wake the deferred
 // procedural texture generator when a car first approaches the shops.
 const paver=new T.MeshStandardMaterial({vertexColors:true,map:tex.concrete_pavers_02||null,
  normalMap:tex.concrete_pavers_02_nor||null,normalScale:new T.Vector2(.49,.49),
  roughnessMap:tex.concrete_pavers_02_rough||null,roughness:.88})
 paver.userData.cityFinish='paved'
 const apron=new T.Mesh(geo,paver);apron.receiveShadow=true;root.add(apron)
 // Each bay gets a broken-in white divider. No painted boundary across
 // the shop walk. Keep a separate 1.8 m foot route behind the south row.
 const items=[],tmp=new T.Object3D()
 function part(u,v,w,d,h,rise,col){
  const [x,z]=markanovaPoint(u,v)
  tmp.position.set(x,ground(x,z)+lip(u,v)+rise+h/2,z)
  tmp.rotation.y=-A;tmp.scale.set(w,h,d);tmp.updateMatrix()
  items.push([tmp.matrix.clone(),col])
 }
 for(let j=0;j<=6;j++){
  const u=north+j*pitch
  for(let i=0;i<7;i++)part(u,-2.5+.76*i,.09,.759,.008,.005,0xe0dccf)
  part(u,-2.89,.43,.09,.008,.005,0xe0dccf)
 }
 for(const v of [42.3,45,47.7])for(let i=0;i<7;i++)part(-3.18+.7*i,v,.694,.087,.008,.005,0xdad6cc)
 // Slotted rain channels at the doors and collars at the tree positions.
 for(const [u,v,w] of [[-.66,17.67,1.61],[-1.49,26.58,1.84],[-5.77,16.86,1.04],[-5.19,49.29,1.04]]){
  const d=u< -3?1.04:.19
  part(u,v,d,w,.015,0,0x555553)
  for(let i=0;i<w-.05;i+=.077)part(u,v-w/2+i+.041,d-.046,.032,.011,.015,0x888783)
 }
 const detail=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.77}),items.length)
 items.forEach(([m,col],i)=>{detail.setMatrixAt(i,m);detail.setColorAt(i,new T.Color(col))})
 detail.receiveShadow=true;root.add(detail)
 const cars=[]
 const occupied=[...D.trees,...D.props,...(D.poles||[]).map(q=>[q.x,q.z])].filter(([x,z])=>abs(x-X)<48&&abs(z-Z)<55)
 function car(u,v,yaw){
  const [x,z]=markanovaPoint(u,v),a=yaw-A
  if(occupied.some(([p,q])=>abs((p-x)*cos(a)+(q-z)*sin(a))<1.32&&abs((p-x)*sin(a)-(q-z)*cos(a))<2.75))return
  cars.push([x,z,a])
 }
 for(const j of [1,2,5])car(north+(j+.5)*pitch,-.39,j===2?0:PI)
 car(-.81,43.65,PI/2)
 bakery=bosna(T,scene,ground,paver,lanes[83],D)
 cars.push(...bakery.cars)
 function tick(x,z,alt=0){
  const d=hypot(x-X-10,z-Z-20,alt)
  root.visible=d<345;detail.visible=d<155
  bakery.root.visible=hypot(x+383,z+490,alt)<290
 }
 tick(0,0)
 return {height,walkable,paved:(x,z)=>height(x,z)>0,cars,tick}
}

// Walk01 t1655 and walk-centre.js. Adjacent shop walls step back from
// the Bosna sign. Keep their uninterrupted walk behind the parked car.
function bosna(T,scene,ground,paver,road,D){
 const x0=-382.86,z0=-490.46,a=2.13,c=cos(a),s=sin(a)
 const world=(u,v)=>[x0+c*u+s*v,z0-s*u+c*v]
 const frame=(x,z)=>[(x-x0)*c-(z-z0)*s,(x-x0)*s+(z-z0)*c]
 const [,width,points]=road
 let kerb
 for(let i=1;i<points.length;i++){
  const [u,v]=frame(...points[i-1]),[U,V]=frame(...points[i])
  if(u*U>0||abs(U-u)<.01||max(abs(u),abs(U))>180)continue
  const k=(V-v)/(U-u),b=v-k*u-width*.5*hypot(1,k)-.04
  if(b>4&&b<8)kerb=t=>b+k*t
 }
 const root=new T.Group();root.name='I ulica · Pekara Bosna';root.userData.live=true
 if(!kerb)return {root,cars:[],height:()=>0,foot:()=>false}
 const v0=u=>u< -3.35?-1.27:u>3.35?-1.46:.015
 const rise=v=>.215+.088*clamp((v-.12)/1.95)
 function height(x,z){
  if(abs(x-x0)>20||abs(z-z0)>21)return 0
  const [u,v]=frame(x,z)
  return u>=-15&&u<=19.3&&v>=v0(u)&&v<=kerb(u)?rise(v):0
 }
 const cars=[],at=world(-.28,3.22)
 const free=![...D.props,...D.trees,...(D.poles||[]).map(p=>[p.x,p.z])].some(([x,z])=>hypot(x-at[0],z-at[1])<2.95)
 if(free)cars.push([...at,PI*.5-a])
 function foot(x,z){
  const [u,v]=frame(x,z)
  return !free||abs(u+.28)>2.82||abs(v-3.22)>1.14
 }
 const pts=[],uv=[],colors=[],idx=[]
 for(const [l,r] of [[-15,-3.35],[-3.35,3.35],[3.35,19.3]]){
  const n=Math.ceil((r-l)/.8),start=pts.length/3,h=v0((l+r)/2)
  for(let i=0;i<=n;i++){
   const u=l+(r-l)*i/n
   for(let j=0;j<=9;j++){
    const v=h+(kerb(u)-h)*j/9,[x,z]=world(u,v)
    pts.push(x,ground(x,z)+rise(v),z);uv.push(u/3.2,v/2.64)
    const shade=(j===0?.48:j===9?.54:.64)+.045*sin(i*.351+j*.216)
    colors.push(shade,shade*.973,shade*.925)
    if(i&&j){const t=start+i*10+j;idx.push(t-11,t-10,t,t-11,t,t-1)}
   }
  }
 }
 const g=new T.BufferGeometry()
 for(const [key,data,size] of [['position',pts,3],['uv',uv,2],['color',colors,3]])g.setAttribute(key,new T.Float32BufferAttribute(data,size))
 g.setIndex(idx);g.computeVertexNormals()
 const m=new T.Mesh(g,paver);m.receiveShadow=true;root.add(m);scene.add(root)
 return {root,cars,height,foot}
}
