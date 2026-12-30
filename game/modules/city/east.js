// Oslobođenja, east side of the construction site. The street elevation
// follows the September 2025 review. Rear and attic geometry are inferred.
import {soften} from './soft-box.js'
const id=835820096,angle=-.354,c=Math.cos(angle),s=Math.sin(angle)
const point=(u,v)=>[203+c*u-s*v,-332+s*u+c*v]
const local=(x,z)=>[c*(x-203)+s*(z+332),c*(z+332)-s*(x-203)]
const {abs,hypot,atan2,PI}=Math
const state=new WeakMap()
const left=25.23,right=43.03,mid=(left+right)/2,back=-20.88,front=5.53
const outline=[[left,back],[right,back],[right,front],[mid+1.59,front],
 [mid+1.59,front+.706],[mid-1.59,front+.706],[mid-1.59,front],[left,front]]
export function prepareEast(D,homes,corridor){
 if(state.has(D))return state.get(D)
 const i=D.blocks.findIndex(([,way])=>way===id)
 if(i<0)return null
 const old=D.blocks[i][0]
 D.blocks[i]=[outline.map(([u,v])=>point(u,v)),id]
 for(const [obj,key] of [[homes,'links'],[homes,'doors'],[corridor,'facades']])
  if(obj?.[key])obj[key]=obj[key].filter(row=>row[0]!==i)
 if(D.trees)D.trees=D.trees.filter(([x,z])=>{
  const [u,v]=local(x,z)
  return u<24||u>45.6||v< -21||v>20.4
 })
 const entry={old,i}
 state.set(D,entry)
 return entry
}
function hide({mats,chunks},old){
 // Rotate into the actual old apartment's axes, independent of the new grid.
 const [x,z]=old[0],a=old[1][0]-x,b=old[1][1]-z,L=hypot(a,b),W=hypot(old[2][0]-old[1][0],old[2][1]-old[1][1])
 const material=new Set(['flat','metal','wood','glass','tile','cream'].map(k=>mats[k]).filter(Boolean))
 let count=0
 for(const [mesh,bound] of chunks){
  if(!material.has(mesh.material)||hypot(bound.center.x-x,bound.center.z-z)>bound.radius+25)continue
  const attr=mesh.geometry.attributes.position,p=attr.array
  let dirty=false
  for(let j=0;j<p.length;j+=9){
   const X=(p[j]+p[j+3]+p[j+6])/3-x,Z=(p[j+2]+p[j+5]+p[j+8])/3-z
   if(abs(X)>25||abs(Z)>25)continue
   const u=(a*X+b*Z)/L,v=(a*Z-b*X)/L
   if(u<-.96||u>L+.96||v<-.96||v>W+.96)continue
   p.copyWithin(j+3,j,j+3);p.copyWithin(j+6,j,j+3)
   dirty=true;count++
  }
  if(dirty)attr.needsUpdate=true
 }
 return count
}
export function east(city){
 const {T,D,ground,scene,tex={}}=city
 const entry=prepareEast(D)
 if(!entry)return {places:[],cars:[],tick(){},height:()=>0,paved:()=>false}
 if(entry.api)return entry.api
 const hidden=hide(city,entry.old)
 const group=new T.Group(),details=new T.Group()
 group.name='Oslobođenja · istočni blok'
 scene.add(group);group.add(details)
 const mat=(type,p)=>{
  const m=new T.MeshStandardMaterial(p)
  m.userData.cityFinish=type
  return m
 }
 const plaster=mat('masonry',{roughness:.91,map:tex.white_plaster_02||null,
  normalMap:tex.white_plaster_02_nor||null,normalScale:new T.Vector2(.61,.61)})
 const render=mat('masonry',{roughness:.83})
 const metal=mat('paintedSteel',{roughness:.5,metalness:.48})
 const glass=mat('shopGlass',{roughness:.17,metalness:.46,envMapIntensity:1.29})
 const glow=new T.MeshBasicMaterial({toneMapped:false})
 const bins=new Map(),cube=new T.BoxGeometry(),tmp=new T.Object3D(),color=new T.Color()
 const base=ground(...point(mid,front))
 const cream=0xffeccb,white=0xeeeae1,taupe=0xb5a694,chocolate=0x563b31,bronze=0x765446,
  ink=0x242529,reveal=0x5a5550,stone=0xbeb3a4,sill=0xe9e5dd,slate=0x414142,steel=0x9ba3a4
 const glazing=[0x374d55,0x354349,0x2e383e,0x65747a,0x293b41,0x525e62]
 function add(material,col,u,y,v,w,h,d,detail=false,roll=0,tilt=0){
  const [x,z]=point(u,v)
  tmp.position.set(x,base+y+h/2,z)
  tmp.scale.set(w,h,d);tmp.rotation.set(tilt,-angle,roll,'YXZ');tmp.updateMatrix()
  const key=material.id+'-'+detail
  if(!bins.has(key))bins.set(key,{material,detail,items:[]})
  bins.get(key).items.push([tmp.matrix.clone(),col])
 }
 const box=(...args)=>add(render,...args),stucco=(...args)=>add(plaster,...args)
 const frame=(...args)=>add(metal,...args),pane=(...args)=>add(glass,...args)
 const fine=(...args)=>add(metal,...args,true)
 const h0=3.913,step=3.024,roof=h0+6*step,w=right-left,depth=front-back,centre=(front+back)*.5
 // Ground floor uses a dark backing behind offset display glazing.
 box(reveal,mid,-1.1,centre,w,1.48,depth)
 box(ink,mid,.38,centre-.28,w-.14,h0-.38,depth-.56)
 stucco(cream,mid,h0,centre,w,roof-h0,depth)
 // Rear ground floor. Only the display side has glass over the dark backing; here it stood open as a
 // black wall once the general windows of homes-dress.js were taken off. Four store windows on the
 // axes above and the yard door in the middle are an estimate, the rear is on no photograph.
 {
  const v=back-.06,u4=[-1.5,-.5,.5,1.5].map(i=>mid+i*4.112),top=h0-.02
  box(0xcdbb9b,mid,.34,v,w,1.36-.34,.13);box(0xcdbb9b,mid,2.62,v,w,top-2.62,.13)
  const cuts=[left,...u4.flatMap(u=>[u-1.05,u+1.05]),right]
  for(let i=0;i<cuts.length;i+=2)box(0xcdbb9b,(cuts[i]+cuts[i+1])/2,1.36,v,cuts[i+1]-cuts[i],1.26,.13)
  box(stone,mid,-.3,back-.09,w+.1,.86,.17)
  u4.forEach((u,i)=>{
   pane(glazing[(i*2+1)%6],u,1.36,back-.02,2.1,1.26,.05)
   for(const f of [-1.02,0,1.02])fine(white,u+f,1.36,back-.06,.06,1.26,.07)
   for(const y of [1.36,2.56])fine(white,u,y,back-.06,2.1,.06,.07)
   frame(sill,u,1.29,back-.16,2.26,.06,.2)
   for(let k=0;k<13;k++)fine(steel,u-.96+k*.16,1.4,back-.14,.016,1.18,.016)
   for(const y of [1.6,2.3])fine(steel,u,y,back-.14,2.0,.025,.02)
  })
  // Steel yard door with frame, handle, sheet canopy, lamp and a step.
  frame(0x6d6a63,mid,.4,back-.15,1.5,2.2,.06);frame(0x4a5257,mid,.42,back-.185,1.34,2.1,.05)
  for(const y of [.62,1.52])fine(0x3e4549,mid,y,back-.215,1.1,.72,.012)
  fine(steel,mid+.52,1.36,back-.24,.03,.2,.05);frame(slate,mid,2.78,back-.6,2.1,.05,1.05)
  for(const f of [-.95,.95])fine(slate,mid+f,2.5,back-.4,.035,.035,.62,.0,-.75)
  fine(0xe9e5dd,mid,2.68,back-.3,.3,.09,.16);box(stone,mid,-.35,back-.75,2,.56,1.2);box(stone,mid,-.35,back-1.5,2,.4,.34)
 }
 // The west flank is a large unbroken rendered surface.
 for(const side of [-1,1]){
  const x=side<0?left:right
  stucco(cream,x,.34,centre,.165,roof-.34,depth)
  frame(0x796d63,x+.084*side,.238,back+.069,.116,roof-.141,.147)
  frame(0x8d8073,x+.094*side,.235,front-.09,.117,roof-.139,.128)
  box(stone,x,.085,centre,.297,.684,depth)
  for(let j=0;j<7;j++)fine(steel,x+.149*side,h0+j*step-.16,back+.069,.09,.077,.201)
 }
 // East stair landing windows. The rear face has a corresponding set of
 // four stacks and a nearly opaque central riser.
 for(let level=0;level<6;level++){
  const y=h0+step*level
  for(const z of [-16.31,-9.83,-4.74,1.16]){
   const shade=glazing[(level+Math.round(z)+24)%6]
   pane(shade,right+.104,y+.711,z,.067,1.731,1.674)
   for(const offset of [-.834,0,.834])fine(white,right+.167,y+.696,z+offset,.132,1.757,.062)
   frame(taupe,right+.197,y+.598,z,.28,.111,1.806)
  }
  for(let i=0;i<4;i++){
   const u=mid+(i-1.5)*4.112
   pane(glazing[(i*5+level)%6],u,y+.593,back-.074,2.376,1.941,.131)
   for(const f of [-1.2,-.352,.351,1.2])fine(white,u+f,y+.58,back-.141,.07,1.962,.083)
   frame(white,u,y+.483,back-.124,2.539,.105,.319)
   frame(white,u,y+2.453,back-.124,2.539,.105,.212)
  }
 }
 // Four open stacks. Alternate the deeper landings, shutter drops,
 // side screens and thin metal rails rather than baking the openings.
 const bay=(w-3.18)/4
 for(const side of [-1,1]){
  frame(chocolate,mid+side*1.573,h0-.29,front+.414,.295,roof-h0+.69,1.239)
  for(let k=0;k<2;k++){
   const u=mid+side*(1.59+bay*(k+.5))
   for(let level=0;level<6;level++){
    const y=h0+level*step,deep=(level+k)%2===0,z=front+(deep?1.683:1.249)
    const sideX=u+side*(bay/2-.121),seed=level*11+k*5+(side>0?1:2)
    const dark=deep?chocolate:bronze
    stucco(k?cream:dark,sideX,y,front+.438,.252,step,1.317)
    box(dark,u,y+2.703,front+.151,bay-.124,.377,.385)
    box(reveal,u,y+.083,front+.06,bay-.281,2.699,.14)
    const opening=bay-.52
    for(let j=0;j<3;j++){
     const x=u+(j-1)*opening/3
     pane(glazing[(seed+2*j)%6],x,y+.171,front+.147,opening/3-.05,2.341,.038)
     const drop=[.11,.34,.72,.17,1.405,.947,.213,.138][(seed+j*3)%8]
     box(0xf1efde,x,y+2.515-drop,front+.191,opening/3-.042,drop,.033)
     for(let r=.13;r<drop;r+=.147)fine(0xb6b4ac,x,y+2.512-r,front+.211,opening/3-.055,.012,.011)
     fine(white,x-opening/6,y+.149,front+.229,.078,2.401,.096)
    }
    fine(white,u+opening*.5,y+.149,front+.229,.078,2.405,.096)
    box(sill,u,y+2.51,front+.207,opening+.151,.174,.291)
    fine(steel,u-side*.421,y+1.103,front+.298,.026,.148,.031)
    box(sill,u,y-.131,(front+z)*.5,bay-.018,.235,z-front+.152)
    box(0x857669,u,y+.105,(front+z)*.5,bay-.134,.041,z-front-.053)
    fine(ink,u,y-.041,z+.074,bay-.029,.028,.038)
    for(const v of [.213,1.073])frame(white,u,y+v,z,bay-.127,.056,.064)
    for(let j=0;j<17;j++){
     const x=u+(j/16-.5)*(bay-.159)
     fine(white,x,y+.212,z,j%8===0?.049:.022,.882,.037)
    }
    for(const end of [-1,1]){
     const x=u+end*(bay/2-.091),L=z-front-.223
     fine(white,x,y+1.073,z-L*.5,.049,.054,L)
     for(let j=1;j<=5;j++)fine(white,x,y+.204,z-j*L/6,.033,.876,.035)
    }
    if(seed%7===0){
     box(0x9f5b3f,u+.565,y+.148,z-.331,.814,.221,.211)
     for(let j=0;j<4;j++)box([0x426334,0x385c31,0x694630,0x75854b][j],u+.218+j*.19,y+.356,z-.338,.189,.117+j*.017,.201)
    }
   }
  }
 }
 // Central chocolate portico, clerestory slots and inset entrance.
 box(chocolate,mid,.224,front+.281,3.182,roof,.874)
 for(let i=0;i<6;i++){
  const y=h0+i*step
  pane(glazing[(i+3)%6],mid,y+.426,front+.746,1.714,2.098,.063)
  for(const x of [-.912,0,.912])frame(steel,mid+x,y+.342,front+.825,.068,2.224,.099)
  frame(0x84614b,mid,y+.279,front+.848,2.027,.135,.272)
  for(const side of [-1,1])fine(0x93745e,mid+side*1.212,y,front+.743,.058,step,.056)
 }
 box(ink,mid,.208,front+.765,2.232,2.781,.131)
 for(const d of [-1,1]){
  pane(0x394647,mid+d*.477,.225,front+.88,.857,2.292,.084)
  frame(0xc0b3a7,mid+d*.031,.211,front+.941,.054,2.336,.071)
  fine(steel,mid+d*.142,.959,front+1.037,.029,.686,.041)
  box(bronze,mid+d*1.36,.149,front+1.064,.432,3.173,1.394)
 }
 box(chocolate,mid,3.136,front+1.011,3.426,.549,2.429)
 box(0xc29568,mid,3.101,front+1.162,2.68,.043,1.938)
 for(const d of [-1,1])add(glow,0xffe8ad,mid+d*.738,3.073,front+1.667,.286,.021,.093,true)
 for(let j=0;j<2;j++)box(stone,mid,.075,front+1.993-j*.38,2.255,.161+.092*j,.43)
 for(const side of [-1,1]){
  const u=mid+side*5.165
  const width=6.816
  for(let k=0;k<5;k++){
   const x=u+(k-2)*width/5
   pane(glazing[(k+2)%6],x,.42,front-.047,width/5-.041,2.482,.058)
   frame(0x343636,x-width/10,.395,front+.071,.075,2.657,.151)
   fine(steel,x,2.462,front+.091,width*.195,.068,.102)
   if(k===2)fine(sill,x+.373,.929,front+.167,.038,.581,.045)
  }
  frame(0x45423f,u,.298,front+.109,width,.163,.354)
  frame(0x464647,u,2.831,front+.136,width,.862,.527)
  for(let j=0;j<5;j++)fine(0x605e59,u,2.956+j*.121,front+.412,width-.061,.026,.045)
  const x=u+side*2.293
  frame(ink,x,2.819,front+.854,.181,.879,1.122)
  for(const offset of [-1,1]){
   const t=x+offset*.104
   box(side<0?0x835946:0x627d74,t,2.91,front+.882,.034,.682,.886)
   // Generic shop insignia. The tenant names could not be read reliably.
   fine(cream,t+offset*.023,3.025,front+.887,.031,.433,.068)
   fine(cream,t+offset*.023,3.193,front+.887,.031,.061,.457)
  }
 }
 // Standing seams wrap the recessed dark metal attic and its dormers.
 const a=roof+.208
 frame(steel,mid,roof-.027,centre+.326,w+.881,.231,depth+2.086)
 frame(slate,mid,a,centre,w-.93,2.759,depth-.921)
 for(let i=0;i<38;i++)fine(0x626264,left+.52+i*.453,a,front-.435,.038,2.671,.071)
 for(const side of [-1,1])for(let i=0;i<53;i++)
  fine(0x555658,mid+side*(w*.5-.422),a,back+.735+i*.483,.099,2.692,.037)
 for(let i=0;i<5;i++){
  const u=mid+(i-2)*3.169
  pane(0x36464b,u,a+.291,front-.272,2.044,1.912,.135)
  for(const q of [-1.076,0,1.076])frame(0x788081,u+q,a+.236,front-.184,.086,2.042,.213)
  box(slate,u,a+2.278,front-.225,2.436,.143,.506)
 }
 frame(0x23272c,mid,a+2.749,centre,w-.41,.214,depth-.47)
 frame(0x656868,mid-4,a+2.95,centre+1.03,2.459,1.106,3.061)
 frame(0x373638,mid-4,a+4.051,centre+1.03,2.696,.169,3.339)
 // Terrain-following forecourt, parking bays and an unobstructed approach.
 const cars=[],positions=[],uv=[],tints=[]
 const paved=(x,z)=>{
  const [u,v]=local(x,z)
  return u>23.36&&u<45.54&&v>5.23&&v<19.12
 }
 const height=(x,z)=>{
  if(x<207||x>267||z< -360||z> -300)return 0
  const [u,v]=local(x,z)
  return paved(x,z)?v<9.735?.232:.166:0
 }
 function patch(u,v,U,V,h,col){
  const pts=[point(u,v),point(U,v),point(U,V),point(u,V)]
  color.setHex(col)
  for(const i of [0,2,1,0,3,2]){
   const [x,z]=pts[i]
   positions.push(x,ground(x,z)+h,z);uv.push(x/2.7,z/2.7)
   tints.push(color.r,color.g,color.b)
  }
 }
 for(const [v,V,h,col] of [[5.23,9.735,.232,0xc8c3b6],[9.735,19.12,.166,0x85837e]]){
  const X=23.36,Y=45.54
  for(let i=0;i<9;i++)for(let j=0;j<4;j++)
   patch(X+i*(Y-X)/9,v+j*(V-v)/4,X+(i+1)*(Y-X)/9,v+(j+1)*(V-v)/4,h,col)
 }
 for(const side of [-1,1]){
  for(let k=0;k<4;k++){
   const u=mid+side*(2.073+k*2.662)
   patch(u-.038,10.24,u+.038,15.696,.18,0xd4d1bf)
   if(k===3)continue
   const X=u+side*1.331
   if((side<0&&k===1)||(side>0&&k!==1))cars.push([...point(X,13.07),angle+(k===2?PI:0)])
  }
  patch(mid+(side<0?-10.141:2.073),10.21,mid+(side<0?-2.073:10.141),10.302,.185,0xcecab9)
 }
 const pg=new T.BufferGeometry()
 for(const [name,data,n] of [['position',positions,3],['uv',uv,2],['color',tints,3]])
  pg.setAttribute(name,new T.Float32BufferAttribute(data,n))
 pg.computeVertexNormals();pg.computeBoundingSphere()
 const lane=new T.Mesh(pg,mat('yard',{vertexColors:true,roughness:.94,map:tex.asphalt_02||null}))
 lane.receiveShadow=true;group.add(lane)
 for(const {material,items,detail} of bins.values()){
  const mesh=new T.InstancedMesh(cube,material,items.length)
  items.forEach(([matrix,col],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color.setHex(col))})
  mesh.userData.breakable=true
  mesh.receiveShadow=true;mesh.castShadow=material!==glass&&!detail
  mesh.computeBoundingSphere()
  ;(detail?details:group).add(mesh);soften(T,mesh,{ground})
 }
 const [x,z]=point(mid,-6)
 function view(label,u,v,tilt){
  const [x,z]=point(u,v),[X,Z]=point(mid,front)
  return [label,x,z,atan2(X-x,z-Z),tilt]
 }
 const places=[view('Oslobođenja · istočni blok',18.21,32.94,.286)]
 function tick(X,Z,alt=0){
  const d=hypot(X-x,Z-z)
  group.visible=d<396+alt*.8
  details.visible=d<106&&alt<110
 }
 entry.api={tick,paved,height,places,cars,hidden}
 return entry.api
}
