// Adaptive infill for the measured Bingo site, station forecourt and Bosanska.
// Interiors, loading apron and delivery stock are design estimates.
import {toWorld,angle,origin} from './bingo-levels.js'
import {eastHall,lanes} from './bingo-centre.js'
import {shop} from './bingo-hifa.js'
import {addFixture} from './fixture-lights.js'
const {sin,cos,ceil,abs,hypot,PI}=Math
export const aisles=[lanes.back,...lanes.rear]
const rows=[-18.9,-30.3,-35.3,-46.7,-51.65,-63.1,-67.95]
const pillars=[15.25,23.25,31.25,39.25,47.25,55.25]
const ends=[-21.3,-28.2,-37.5,-44.6,-53.8,-60.9,-70.1]
export function northBays(){
 const slots=[]
 for(let i=0;i<rows.length;i++)for(let j=0;j<5;j++)for(let k=0;k<3;k++){
  slots.push([pillars[j]+4+(k-1)*2.5,rows[i],i%2,(i*31+j*23+k*7)%11<3])
 }
 return slots
}
// 1 unit per metre. Batch all instances per site. Only a single set of
// materials, geometry and shader variants is allocated across the sites.
export function transportFinish({T,scene,ground,D,span,mall,tex={},oldTiles}){
 const common=new T.BoxGeometry(1,1,1),matrix=new T.Matrix4(),ink=new T.Color()
 const stone=new T.MeshStandardMaterial({roughness:.73,metalness:.06})
 const lens=new T.MeshStandardMaterial({roughness:.39,emissive:0xfff3d9,emissiveIntensity:1.08})
 const patches=[]
 function zone(name,origin,a,range){
  const root=new T.Group(),lod=new T.LOD()
  root.name=name;root.userData.live=true;lod.userData.live=true
  lod.position.set(origin[0],ground(...origin),origin[1]);lod.rotation.y=-a
  lod.addLevel(root,0);lod.addLevel(new T.Group(),range);scene.add(lod)
  const batch=[[],[]],y=lod.position.y
  function box(x,h,z,w,H,d,c,m=0,yaw=0){batch[m].push([x,h-y,z,w,H,d,c,yaw])}
  function close(){
   for(const [i,items] of batch.entries()){
    if(!items.length)continue
    const mesh=new T.InstancedMesh(common,i?lens:stone,items.length)
    mesh.name=name+(i?' / LED':' / construction')
    items.forEach(([x,h,z,w,H,d,c,yaw],j)=>{
     matrix.makeRotationY(yaw).scale(new T.Vector3(w,H,d)).setPosition(x,h,z)
     mesh.setMatrixAt(j,matrix);mesh.setColorAt(j,ink.setHex(c))
    })
    mesh.receiveShadow=!i;mesh.castShadow=!i
    root.add(mesh)
   }
  }
  return {box,close,root}
 }
 const collision=(u,v,w,d)=>{
  D.blocks.push([[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>toWorld(u+a*w/2,v+b*d/2)),0])
 }
 const floor=(u,v)=>ground(...toWorld(u,v))+.152
 {
  const bay=zone('Bingo / garaža JYSK',origin,angle,215),base=ground(...origin)
  const box=(u,h,v,...args)=>bay.box(u,base+h,v,...args)
  const {front,back,end}=eastHall
  const white=0xeeeae1,blue=0x174174,steel=0x565c61
  // The first cook contains a single partition which is retired in district-edits.
  // The mesh of today has the short segment behind the entrance already.
  if(oldTiles)box(8.99,2,-6.4,.12,4,12.8,0x8f8c83)
  const length=front-back,mid=(front+back)/2
  box(35.1,.077,mid,52.5,.15,length,0x989488)
  box(35.1,4.08,mid,52.5,.16,length,0xb1afa8)
  for(const v of [front,back]){
   box(35.1,2.04,v,52.6,4,.16,0xb2b2a8)
   box(35.1,.95,v,52.6,.65,.2,blue)
  }
  box(end,2,mid,.15,4,length,0xb2b2a8)
  box(end,.95,mid,.2,.65,length,blue)
  for(const v of ends){
   box(35.1,3.8,v,52.5,.4,.36,0xa4a199)
   for(const u of pillars){
    box(u,1.98,v,.54,4,.54,0xbebbb2)
    collision(u,v,.54,.54)
    box(u,.84,v,.56,.68,.56,blue)
    for(const h of [.44,1.26])box(u,h,v,.57,.075,.57,0xffbe31)
   }
  }
  for(const u of pillars)box(u,3.78,mid,.38,.44,length,0x918e86)
  for(const v of aisles){
   box(35.1,3.39,v+1.8,52.5,.099,.099,0x983d36)
   box(35.1,3.41,v-1.8,52.5,.09,.33,steel)
   for(let i=0;i<6;i++){
    const u=11.25+8*i
    box(u,3.48,v,2,.09,.28,steel)
    box(u,3.41,v,1.93,.055,.23,white,1)
    for(const k of [-1,1])box(u+k*.68,3.75,v,.023,.52,.023,steel)
    const [x,z]=toWorld(u,v)
    addFixture(scene,{x,y:base+3.35,z},0xffefda,8.6,4.5,.79)
   }
   // Keep the entrance leg and outer return lane clear of parking.
   for(const u of [10.8,34.7,50.5]){
    const d=v===aisles[0]||v===aisles[2]?1:-1
    box(u,.157,v,1.7,.008,.16,white)
    for(const k of [-1,1])box(u+d*.58,.157,v+k*.22,.75,.008,.13,white,0,d*k*.68)
   }
  }
  for(const [u,v,facing,used] of northBays()){
   box(u-1.25,.157,v,.085,.008,4.79,white)
   if((u-5.75)%8===0.0)box(u+1.25,.157,v,.085,.008,4.79,white)
   box(u,.233,v+(facing?1.94:-1.94),1.64,.16,.14,steel)
   if(used)mall.cars.push([...toWorld(u,v),angle+(facing?0:PI)])
  }
  // Numbered zones printed once on a shared board.
  if(globalThis.document){
   const cv=document.createElement('canvas');cv.width=512;cv.height=72
   const g=cv.getContext('2d')
   if(g){
    g.fillStyle='#173660';g.fillRect(0,0,512,72);g.fillStyle='#f5f6ee';g.font='bold 47px Arial';g.textAlign='center';g.fillText('P    JYSK     B   →',256,52)
    const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace
    const sign=new T.Mesh(new T.PlaneGeometry(3.7,.52),new T.MeshStandardMaterial({map,roughness:.53,emissiveMap:map,emissive:0x404040}))
    sign.position.set(5.22,2.88,-19.7);bay.root.add(sign)
    for(const u of [4.1,6.35])box(u,3.55,-19.7,.035,.88,.035,steel)
   }
  }
  bay.close()
 }
 // Stock, dock rails, stacked slatted pallets and wheeled skips, all
 // against the service wall. Leave a continuous lane on the track side.
 {
  const dock=zone('Bingo / dostava',origin,angle,255),b=dock.box
  for(const u of [-60,-39,-19,12,31,54]){
   const v=-79.1,h=floor(u,v)
   collision(u,v,3,1.82)
   b(u,h+1.64,-77.91,3.3,3.4,.14,0x4a4b4c)
   for(let i=0;i<13;i++)b(u,h+.21+i*.235,-78,2.96,.216,.075,0xb0ada2)
   for(const k of [-1,1])b(u+k*1.57,h+.44,-78.19,.16,.95,.25,0xe5a827)
   for(let i=0;i<4;i++){
    const y=h+i*.142
    for(const k of [-1,0,1])b(u-.72+k*.49,y+.055,v,.09,.11,.95,0x8a603d)
    for(let k=0;k<5;k++)b(u-.72,y+.126,v-.41+k*.205,1.19,.032,.155,0xb4966b)
   }
   b(u+.83,h+.65,v,1.18,.94,.96,0x346353)
   b(u+.83,h+1.16,v,1.26,.093,1.04,0x2a3a36)
   for(const k of [-1,1])for(const j of [-1,1])b(u+.83+k*.45,h+.098,v+j*.36,.102,.195,.15,0x313437)
  }
  dock.close()
 }
 // Refrigerated display islands and a till at the shop, behind existing glazing.
 {
  const hp=zone('HIFA / trgovina',origin,angle,120),b=hp.box
  const [a,end,,v]=shop,h=floor((a+end)/2,v)+.02
  for(const u of [a+1.23,end-1.21]){
   b(u,h+1.08,v-.99,1.52,2.16,.19,0x343e40)
   b(u,h+2.17,v-.73,1.54,.07,.61,0xe8ece5,1)
   for(let i=0;i<5;i++){
    const y=h+.21+i*.375
    b(u,y,v-.7,1.5,.047,.49,0xb7b5b1)
    for(let j=0;j<10;j++){
     const x=u-.63+.14*j,c=[0x872a2d,0x6d9652,0xd48835,0x2d699a,0xdcded6][(i+Math.floor(j/3))%5]
     b(x,y+.135,v-.56,.104,.223,.093,c)
     b(x,y+.273,v-.56,.05,.052,.052,0xc6c9c5)
    }
   }
   for(const k of [-1,1])b(u+k*.76,h+1.06,v-.43,.057,2.1,.047,0x434547)
  }
  b(end-1.55,h+1.28,v-2.2,.46,.33,.12,0x30373f)
  b(end-1.55,h+1.28,v-2.12,.39,.264,.04,0x608391)
  hp.close()
 }


 // Ground sheets share each change of heading. All bands use the same
 // miter vector at joins, including the inside of the return at the bus stop.
 const materials={}
 function mat(k){
  if(materials[k])return materials[k]
  const key=k==='foot'?'concrete_pavers_02':'asphalt_02'
  const m=new T.MeshStandardMaterial({map:tex[key]||null,normalMap:tex[key+'_nor']||null,
   roughnessMap:tex[key+'_rough']||null,roughness:k==='road'?.86:.94,side:T.DoubleSide,vertexColors:true})
  m.userData.cityFinish=k==='road'?'road':'paved'
  return materials[k]=m
 }
 function ribbon(name,path,bands){
  const edges=path.slice(1).map(([x,z],i)=>{
   const [a,b]=path[i],l=hypot(x-a,z-b)
   return {x:-(z-b)/l,z:(x-a)/l,l}
  })
  const normals=path.map((_,i)=>{
   const n=edges[i-1]||edges[i],p=edges[i]||n,d=1+n.x*p.x+n.z*p.z
   return [(n.x+p.x)/d,(n.z+p.z)/d]
  })
  const rows=[]
  let distance=0
  for(const [i,e] of edges.entries()){
   const n=ceil(e.l/.65)
   for(let j=i?1:0;j<=n;j++){
    const t=j/n,at=p=>p[i].map((v,k)=>v+(p[i+1][k]-v)*t)
    rows.push([...at(path),...at(normals),distance+t*e.l])
   }
   distance+=e.l
  }
  const g=new T.Group();g.name=name;g.userData.live=true;scene.add(g)
  const bins={}
  for(const [l,r,h0,h1,k,col,walk] of bands){
   const count=Math.max(1,ceil(abs(r-l)/.78))
   const q=bins[k]??={p:[],i:[],uv:[],c:[]},start=q.p.length/3
   ink.setHex(col)
   rows.forEach(([x,z,nx,nz,s],j)=>{
    for(let a=0;a<=count;a++){
     const u=a/count,d=l+(r-l)*u,X=x+nx*d,Z=z+nz*d,H=h0+(h1-h0)*u
     q.p.push(X,ground(X,Z)+H,Z);q.uv.push(d/3.25,s/3.25);q.c.push(ink.r,ink.g,ink.b)
     if(j&&a){const b=start+j*(count+1)+a;q.i.push(b-count-2,b,b-1,b-count-2,b-count-1,b)}
    }
   })
   if(r-l>.1)edges.forEach((e,i)=>{
    const [x,z]=path[i],pad=Math.max(abs(l),abs(r))+1
    patches.push({x,z,e,l,r,h0,h1,walk,x0:Math.min(x,path[i+1][0])-pad,x1:Math.max(x,path[i+1][0])+pad,z0:Math.min(z,path[i+1][1])-pad,z1:Math.max(z,path[i+1][1])+pad})
   })
  }
  for(const [key,q] of Object.entries(bins)){
   const geo=new T.BufferGeometry()
   for(const [a,b,n] of [['position',q.p,3],['uv',q.uv,2],['color',q.c,3]])geo.setAttribute(a,new T.Float32BufferAttribute(b,n))
   geo.setIndex(q.i);geo.computeVertexNormals();geo.computeBoundingSphere()
   const mesh=new T.Mesh(geo,mat(key));mesh.name=name+' / '+key;mesh.receiveShadow=true;g.add(mesh)
  }
 }
 // Match the surveyed bridge endpoints and centre of Bosanska, not the M-18 deck.
 ribbon('Bosanska / podvožnjak',[[-159.17,-808.99],[-150.2,-822.1],[-141.57,-834.65],[-140.33,-841.87],[-139.61,-849.02],[-139.62,-856.12]],[
  [-4.64,-3.17,.248,.319,'foot',0x969997,false],[-3.17,-2.52,.319,.316,'foot',0xcdcbc2,true],[-2.52,-2.44,.316,.174,'foot',0xcececb,false],
  [-2.44,-2.15,.174,.173,'road',0x858483,false],[-2.15,0,.173,.198,'road',0xc1c0bf,false],
  [0,2.15,.198,.173,'road',0xbebfbc,false],[2.15,2.44,.173,.174,'road',0x868684,false],
  [2.44,2.52,.174,.316,'foot',0xcececb,false],[2.52,3.82,.316,.319,'foot',0xcdcbc2,true],[3.82,4.64,.319,.248,'foot',0x959697,false]
 ])
 // Bosanska clearance roundels, one on each lip of the deck.
 const plate=new T.CircleGeometry(.34,40),rim=new T.RingGeometry(.276,.34,40)
 const red=new T.MeshStandardMaterial({color:0xb51e18}),ivory=new T.MeshStandardMaterial({color:0xf4f0db})
 for(const side of [-1,1]){
  const n=5.12*side,x=-144.9-.524*n,z=-829.72+.852*n
  const g=zone('Bosanska 2,2 m',[x,z],Math.atan2(.524*side,.852*side),140)
  const h=7.67
  for(const [geo,m,offset] of [[plate,ivory,0],[rim,red,.004]]){
   const face=new T.Mesh(geo,m)
   face.position.set(0,h-ground(x,z),offset);g.root.add(face)
  }
  for(const u of [-.093,.093]){
   for(const v of [-.086,0,.086])g.box(u,h+v,.009,.132,.027,.012,0x1f201e)
   for(const d of [-1,1])g.box(u+d*.053,h+d*.043,.009,.026,.084,.012,0x1f201e)
  }
  g.box(0,h-.105,.009,.023,.061,.012,0x1f201e)
  for(const d of [-1,1])for(let j=0;j<5;j++)g.box(0,h+d*(.137+j*.018),.009,.023*(j+1),.019,.012,0x1f201e)
  g.close()
 }
 const a=Math.atan2(-19.32,-21.38)
 const station=(u,v)=>[-66.15+cos(a)*u+sin(a)*v,231.94+sin(a)*u-cos(a)*v]
 const link=[[-.94,-.83,.09,.179,'foot',0xbfc0bd,true],[-.83,.83,.179,.179,'foot',0xdad9cf,true],[.83,.94,.179,.09,'foot',0xbfc0bd,true]]
 ribbon('Autobuska / prilaz',[[ -24.3,-55.1],[-13.2,-54.45],[-10.1,-52.66],[-5.3,-47.1],[11.8,-27.99],[14.72,-24.43],[15.9,-21.8],[15.93,-10.6],[14.02,-9.98]].map(p=>station(...p)),link)
 ribbon('Željeznička / prilaz',[[-16.2,-54.63],[-16.4,-46],[-15.36,-42.35],[-15.44,-32.15],[-15.53,-22],[-15.8,-12.75],[-15.88,-1.25]].map(p=>station(...p)),link.map(([l,r,...rest])=>[l*.83,r*.83,...rest]))
 ribbon('Bingo / servisna cesta',[[-94.1,-76.6],[-94.1,-79.5],[-92.2,-82.42],[-89.5,-83.8],[79.5,-83.8],[84.6,-82.5],[86.4,-79.6],[86.4,-64.5]].map(p=>toWorld(...p)),[
  [-3.1,-2.7,.066,.152,'road',0x83817a,false],[-2.7,2.7,.152,.152,'road',0xbcb6a7,false],[2.7,3.1,.152,.066,'road',0x83817a,false]
 ])
 const bandAt=(x,z,onlyWalk=false)=>{
  if(!(x> -177&&x< -127&&z> -864&&z< -800||x> -780&&x< -540&&z> -1040&&z< -769||x> -113&&x< -2&&z>135&&z<271))return 0
  let best=0
  for(const p of patches){
   if(x<p.x0||x>p.x1||z<p.z0||z>p.z1||onlyWalk&&!p.walk)continue
   const s=(x-p.x)*p.e.z-(z-p.z)*p.e.x
   if(s<-.25||s>p.e.l+.25)continue
   const d=(x-p.x)*p.e.x+(z-p.z)*p.e.z
   if(d>=p.l&&d<=p.r)best=Math.max(best,p.h0+(p.h1-p.h0)*(d-p.l)/(p.r-p.l))
  }
  return best
 }
 return {height:bandAt,paved:(x,z)=>bandAt(x,z)>0,walkable:(x,z)=>bandAt(x,z,true)>0}
}
