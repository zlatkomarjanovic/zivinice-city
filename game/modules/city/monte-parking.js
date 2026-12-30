// Municipal lot north of Monte. u follows the south aisle of the surveyed
// service loop, v runs up its three northbound aisles. Review points 71/73
// locate the booms. Bay spacing, equipment and occupancy are estimates.
const angle=Math.atan2(5.2,15.96),c=Math.cos(angle),s=Math.sin(angle)
const pos=(u,v)=>[19.21+c*u-s*v,-338.41-s*u-c*v]
const level=.209
export const gates=[
 // centreline x,z and unit vector across the lane, from pivot to tip
 // Off the public walk, centred in the entry aisles (the first visitor
 // route crosses u=-7.1 at v=36.97). Keep the reader clear of the bays.
 [...pos(-7.1,36.97),s,c,2.05],[...pos(34.8,.57),-c,s,2.12]
]
// Drone.mp4 03:02.3 to 03:03.2 shows the two planted medians and kerbs.
// Architecture/grad7 and the owner's overhead view locate the five long
// rows, end bays and narrow planted return at #78. Count and offsets are
// estimates constrained by the service aisles and the gate clearances.
const areas=[[-3.12,38.4,-3.05,36.4],[-7.54,-3.12,6,36.4],[38.4,44.05,6.99,34],
 [-16.8,17,36.4,44.56],[-16.8,-7.54,34.7,36.4],[31.6,38.2,-6.5,-3.05],[19.65,30.54,-8.46,-3.05]]
const beds=[[8.37,1.78,3.75,31.55],[26.05,2.05,3.75,31.55],[20.9,2.5,-8.46,-3.05],[29.05,2.98,-8.46,-3.05]]
const local=(x,z)=>[(x-19.21)*c-(z+338.41)*s,-(x-19.21)*s-(z+338.41)*c]
export function municipalParking({T,scene,ground,tex={},D,kit}){
 const group=new T.Group(),cars=[],arms=[]
 group.name='Monte / parking';group.userData.street=true
 scene.add(group)
 const service=([kind,width,pts])=>kind==='road'&&width===5&&pts.some(([x,z])=>Math.hypot(x-7.78,z+374.02)<.3)
 function height(x,z){
  if(x< -15||x>61||z< -396||z> -332)return 0
  const [u,v]=local(x,z)
  for(const [a,b,d,e] of areas)if(u>=a&&u<=b&&v>=d&&v<=e){
   for(const [centre,width,lo,hi] of beds)
    if(Math.abs(u-centre)<width*.5&&v>=lo&&v<=hi)return level+.115
   return level
  }
  for(const [a,b,h,k,w] of gates){
   if(Math.abs((x-a)*h+(z-b)*k)<w+.61&&Math.abs((x-a)*k-(z-b)*h)<3.45)return level-.009
  }
  return 0
 }
 const paved=(x,z)=>height(x,z)>0
 const ink=new T.Color(),positions=[],uv=[],asphaltTint=[],colors=[],faces=[]
 const mesh=(buf,mat,parent=group)=>{
  const geo=new T.BufferGeometry()
  for(const [name,data,n] of buf)geo.setAttribute(name,new T.Float32BufferAttribute(data,n))
  if(!geo.attributes.normal)geo.computeVertexNormals()
  const m=new T.Mesh(geo,mat)
  m.receiveShadow=true;parent.add(m);return m
 }
 function panel(frame,u,v,width,depth,height,tint,road=false){
  const nx=Math.ceil(width/1.4),ny=Math.ceil(depth/1.4)
  ink.setHex(tint)
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)for(const [a,b] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
   const r=u+width*(i+a)/nx,t=v+depth*(j+b)/ny,[x,z]=frame(r,t)
   if(road){
    positions.push(x,ground(x,z)+height,z);uv.push((x*c-z*s)/4,(-x*s-z*c)/4)
    // Vary the shared asphalt locally, especially along the kerbs and
    // dark wheel tracks. Use world metres so adjoining panels agree.
    const [U,V]=local(x,z)
    const lane=Math.min(Math.abs(U),Math.abs(U-16.8),Math.abs(U-35.3))
    const edge=Math.min(Math.abs(U-8.37),Math.abs(U-26.05))
    const track=.15*Math.exp(-2*(lane-.79)**2)
    const dirt=V>3&&V<32?.31*Math.exp(-.22*edge*edge):0
    const a=.97+.024*Math.sin(.72*x-.28*z)+.027*Math.sin(1.13*z+.3*x)-track-dirt
    // Oil below the engines of the parked cars, seen from above as dark spots.
    const bay=Math.min(Math.abs(U-6.6),Math.abs(U-10.2),Math.abs(U-24.2),Math.abs(U-27.9)),spot=V>4&&V<31?Math.exp(-3*bay*bay)*Math.max(0,Math.sin(V*2.4+U*3.1))**6*.2:0
    // Neutral grey, the lot was a little yellow before.
    const k=.9*(a-spot)
    asphaltTint.push(k,k,k*.99)
   }
   else {faces.push(x,ground(x,z)+height,z);colors.push(ink.r,ink.g,ink.b)}
  }
 }
 const stone=0xaaa9a1,white=0xe1ddd1,red=0xb52f27,dark=0x30353a
 for(const [a,b,d,e] of areas)panel(pos,a,d,b-a,e-d,level,0,true)
 // The car park paving follows the local height field. Keep the painted
 // areas in the same frame, with separate batches for paint and concrete.
 const solids={p:[],n:[],t:[]},cube=new T.BoxGeometry().toNonIndexed()
 function box(dest,x,y,z,w,h,d,tint,dx=1,dz=0){
  const p=cube.attributes.position,n=cube.attributes.normal
  ink.setHex(tint)
  for(let i=0;i<p.count;i++){
   dest.p.push(x+p.getX(i)*w*dx-p.getZ(i)*d*dz,y+p.getY(i)*h,z+p.getX(i)*w*dz+p.getZ(i)*d*dx)
   dest.n.push(n.getX(i)*dx-n.getZ(i)*dz,n.getY(i),n.getX(i)*dz+n.getZ(i)*dx)
   dest.t.push(ink.r,ink.g,ink.b)
  }
 }
 const finish=new T.MeshStandardMaterial({vertexColors:true,roughness:.60,metalness:.12})
 function boxes(b,parent){
  const m=mesh([['position',b.p,3],['normal',b.n,3],['color',b.t,3]],finish,parent)
  m.castShadow=true
 }
 const rows=[
  [4.92,4.15,[3,1,-1,6,8,10,5,12,4,9]],
  [11.85,4.15,[0,10,4,2,-1,7,3,1,10,2]],
  [22.45,4.15,[-1,8,10,7,11,3,5,12,9,-1]],
  [29.66,4.15,[7,2,9,1,9,-1,4,0,2,5]],
  [41.11,7.45,[5,10,1,11,-1,12,7,9,0,2]]
 ]
 // Preserve the branch to the eastern footway at v=5.6. The opposite
 // side has a clear service lane alongside the council wall.
 for(const u of [1.7,15.1,33.65]){
  panel(pos,u-.27,2.25,.54,.41,level+.013,dark)
  for(let j=0;j<8;j++)panel(pos,u-.23+j*.062,2.28,.023,.35,level+.017,0x81817c)
 }
 for(const [row,[u,start,vehicles]] of rows.entries()){
  for(let j=0;j<=vehicles.length;j++){
   const v=start+2.62*j
   panel(pos,u-2.47,v-.041,4.94,.082,level+.014,j%3?0xccc8be:white)
   if(j===vehicles.length||vehicles[j]<0)continue
   const reverse=(j%4===0)!==Boolean(row%2)
   const heading=Math.PI*.5-angle+(reverse?Math.PI:0)
   cars.push([...pos(u+.047*Math.cos(2*j+u),v+1.31+.065*Math.sin(j+u)),heading+.022*Math.cos(u+j),vehicles[j]])
  }
 }
 // Move the generic tree seeds inside the north stalls to the planted
 // verge. Retain the same tree records and keep gaps in the canopies.
 for(const tree of [...(D?.trees||[]),...(D?.memorialTrees||[])]){
  if(tree[0]< -13||tree[0]>28||tree[1]< -389||tree[1]> -369)continue
  const [u,v]=local(tree[0],tree[1])
  if(u< -13.3||u>17.2||v<39||v>44.7)continue
  const [x,z]=pos(u,45.68+(v-39)*.32)
  tree[0]=x;tree[1]=z
 }
 function crossRow(u,v,spacing,vehicles){
  for(let i=0;i<=vehicles.length;i++){
   panel(pos,u+i*spacing-.042,v-2.45,.084,4.9,level+.014,white)
   if(i===vehicles.length||vehicles[i]<0)continue
   const a=-angle+(i%3?0:Math.PI)
   cars.push([...pos(u+(i+.5)*spacing,v+.06*Math.cos(i)),a+.017*Math.cos(i+u),vehicles[i]])
  }
 }
 crossRow(-12.84,41.96,2.47,[4,10,1,-1,7,8,6,12,0,-1,9,5])
 crossRow(22.23,-5.77,2.624,[3,10])
 const plantings=[],turf=[],tuv=[],blades=[],bladeColors=[]
 for(const [i,[u,width,lo,hi]] of beds.entries()){
  const start=u-width*.5,end=u+width*.5,n=Math.ceil(hi-lo),step=(hi-lo)/n
  const kerb=(a,b,w,d)=>{
   const [x,z]=pos(a,b)
   box(solids,x,ground(x,z)+level+.062,z,w,.15,d,stone,c,-s)
  }
  for(const v of [lo+.065,hi-.065])kerb(u,v,width,.13)
  for(let j=0;j<n;j++){
   const a=lo+j*step,b=a+step
   for(const t of [start+.065,end-.065])kerb(t,(a+b)*.5,.13,step-.009)
   for(const [r,v] of [[start,a],[end,a],[end,b],[start,a],[end,b],[start,b]]){
    const [x,z]=pos(r,v)
    turf.push(x,ground(x,z)+level+.109,z)
    tuv.push(r*.36,v*.36)
   }
   // Short, sparse clumps and seed heads along the edge, not a hedge.
   for(let k=0;k<12;k++){
    const h=i*183+j*13+k,r=u+.34*width*Math.sin(h*9.2),v=a+.19+.62*(.5+.5*Math.sin(h*27))
    const [x,z]=pos(r,v),y=ground(x,z)+level+.106
    const w=.033*Math.cos(h),d=.033*Math.sin(h)
    blades.push(x-w,y,z-d,x+w,y,z+d,x+.046*Math.sin(h),y+.055+.064*Math.abs(Math.cos(h*7)),z+.018)
    bladeColors.push(.043,.07,.015,.06,.092,.018,.24,.296,.076)
   }
  }
  if(i<2)for(let j=0;j<6;j++){
   const [x,z]=pos(u+.09*Math.sin(3*j+i),lo+2.25+j*(hi-lo-4.5)/5)
   plantings.push([x,ground(x,z)+level+.076,z,i+2.39*j,.62+.055*Math.sin(i+4*j)])
  }
 }
 const lawn=new T.MeshStandardMaterial({map:tex.grass_ground||null,color:tex.grass_ground?0xcbca97:0x67703a,roughness:.96,normalMap:tex.grass_ground_nor||null})
 lawn.userData.cityFinish='grass'
 mesh([['position',turf,3],['uv',tuv,2]],lawn)
 const shoots=mesh([['position',blades,3],['color',bladeColors,3]],new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.94}))
 if(kit?.has?.('tree_linden_b')){
  const field=kit.field('tree_linden_b',plantings,{cell:128,near:[54,138],far:355,shadowFar:76,placed:true})
  group.add(field.group)
  for(const [x,,z] of plantings)D?.circles?.push([x,z,.14])
 }
 const liveStart=group.children.length
 for(const [x,z,dx,dz,w] of gates){
  const frame=(u,v)=>[x+dx*u+dz*v,z+dz*u-dx*v]
  // Slight overlap at the south apron, kept below the main paving.
  panel(frame,-w-.61,-3.45,2*w+1.22,6.90,level-.009,0,true)
  const station=(u,v,y,W,H,L,t)=>{
   const [a,b]=frame(u,v)
   box(solids,a,ground(a,b)+level+y,b,W,H,L,t,dx,dz)
  }
  const [gx,gz]=frame(-w,0)
  // Low island, inset service hatch, approach reflectors and drain slots.
  station(-w,0,.074,.79,.148,3.25,stone)
  station(-w,0,.154,.69,.028,3.13,0xc6c3b9)
  station(-w+.244,0,.61,.017,.56,.35,0xaf671b)
  station(-w+.256,.09,.78,.014,.042,.063,0x55585b)
  for(const side of [-1,1]){
   station(-w,1.62*side,.085,.69,.082,.025,0xeab635)
   station(-w,1.42*side,.174,.52,.021,.18,white)
   station(-w,side,1.50,.43,.054,.39,dark)
   station(-w,side+.157*side,1.27,.223,.148,.025,0x161c22)
   station(-w,side+.174*side,1.27,.168,.078,.015,0x6daca8)
   panel(frame,-w+.46,side*2.92-.112,.34,.224,level+.018,0x343638)
   for(let j=0;j<6;j++)panel(frame,-w+.48+j*.053,side*2.92-.109,.019,.218,level+.021,0x818384)
  }
  station(-w,0,.65,.48,1.05,.46,0xe29735)
  station(-w,0,.24,.50,.2,.48,dark)
  station(-w,0,1.18,.5,.21,.49,dark)
  station(-w,0,1.33,.13,.11,.13,0xffaa22)
  for(const v of [-1,1]){
   station(-w,v,.78,.35,1.29,.3,0x485260)
   station(-w,v,1.43,.4,.08,.35,0xf5b33c)
   station(-w+.18,v,1.21,.024,.15,.21,0x83afba)
   station(-w+.19,v,1.04,.035,.055,.16,0x161514)
   station(-w+.19,v,.89,.035,.063,.063,0x75b581)
   station(w,v,.41,.13,.82,.13,dark)
   station(w,v,.72,.14,.1,.14,white)
   panel(frame,-w+.46,v*2.28-.10,2*w-.66,.20,level+.015,white)
   for(const u of [-w,w]){
    const [a,b]=frame(u,v)
    D?.circles?.push([a,b,.19])
   }
  }
  // Double-sided blue parking sign opposite the reader. Its standard
  // sits on the bollard line so neither mirror has to pass underneath.
  station(w,0,1.16,.068,2.32,.068,0x939799)
  station(w,0,2.29,.58,.64,.052,white)
  station(w,0,2.29,.54,.60,.058,0x175396)
  for(const face of [-1,1]){
   const letter=(u,y,W,H)=>station(w-face*u,0.034*face,2.29+y,W,H,.014,white)
   letter(-.095,0,.064,.41)
   letter(.004,.175,.22,.06)
   letter(.004,-.017,.22,.059)
   letter(.111,.079,.06,.20)
  }
  for(const u of [-w,w]){
   const [a,b]=frame(u,0)
   D?.circles?.push([a,b,u<0?.35:.10])
  }
  // One local mesh per moving arm. Backing bar and stripes share a draw.
  const pivot=new T.Group(),arm={p:[],n:[],t:[]}
  pivot.position.set(gx,ground(gx,gz)+level+1.11,gz)
  pivot.rotation.y=-Math.atan2(dz,dx)
  group.add(pivot)
  box(arm,w-.085,0,0,2*w-.17,.124,.075,white)
  for(let a=.46;a<2*w-.27;a+=.64)box(arm,a,0,0,.278,.13,.081,red)
  box(arm,2*w-.18,0,0,.072,.143,.094,dark)
  box(arm,.09,0,0,.27,.18,.134,0x424852)
  boxes(arm,pivot)
  pivot.children[0].userData.live='rampa' // opens for a car, never into the tiles (engine/live-rules.js)
  arms.push({x,z,dx,dz,w,mesh:pivot.children[0],hold:0,open:0})
 }
 boxes(solids,group)
 cube.dispose()
 const road=new T.MeshStandardMaterial({color:0xd7d6d3,vertexColors:true,map:tex.asphalt_02||null,roughness:.85,normalMap:tex.asphalt_02_nor||null,normalScale:new T.Vector2(.52,.52),roughnessMap:tex.asphalt_02_rough||null})
 road.userData.cityFinish='road'
 mesh([['position',positions,3],['uv',uv,2],['color',asphaltTint,3]],road)
 const paint=new T.MeshStandardMaterial({roughness:.83,vertexColors:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 paint.userData.cityFinish='stripe'
 mesh([['position',faces,3],['color',colors,3]],paint)
 // Only the rebuilt lot and moving barriers replace tiles, not the planted medians.
 for(const o of group.children.slice(liveStart))o.userData.live=true
 function tick(dt,x,z,driving){
  const distanceSq=(x-23)**2+(z+360)**2
  group.visible=distanceSq<485**2
  shoots.visible=distanceSq<72**2
  for(const a of arms){
   const along=Math.abs((x-a.x)*a.dz-(z-a.z)*a.dx),across=Math.abs((x-a.x)*a.dx+(z-a.z)*a.dz)
   if(driving&&along<10&&across<a.w+.6)a.hold=1.65
   else a.hold=Math.max(0,a.hold-dt)
   a.open=Math.min(1,Math.max(0,a.open+dt*(a.hold?1.12:-.73)))
   a.mesh.rotation.z=1.49*a.open*a.open*(3-2*a.open)
  }
 }
 function gateBlocked(x,z){
  if(x< -12||x>57||z< -380||z> -338)return false
  for(const a of arms){
   if(a.mesh.rotation.z>1.32)continue
   const d=(x-a.x)*a.dx+(z-a.z)*a.dz
   if(d>=-a.w&&d<=-a.w+2*a.w*Math.cos(a.mesh.rotation.z)&&Math.abs((x-a.x)*a.dz-(z-a.z)*a.dx)<.47)return true
  }
  return false
 }
 return {cars,paved,level,height,tick,gateBlocked,service}
}