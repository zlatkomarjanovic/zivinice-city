import {soften,kerbStone,fallenLeaf} from './soft-box.js'
import {flowerBeds} from './flower-beds.js'
import {spray} from './round-kit.js'
import {openKiosk,kioskSeller} from './kiosk.js'
import {legacyTitaFronts} from './tita-housing.js'
import {legacyCouncilDetail} from './council.js'
import {stripeBays} from './civic-bays.js'
import {boulevardStone,slabPitch} from './paving.js'
import {showroom} from './showroom.js'
// Public space between the kerb and each shop. Distances in metres.
import {hedgeBed} from './nature-hedge.js'
export function promenade({T,D,scene,ground,tex,mats,chunks,kit,reduced},plan,details){
 const root=new T.Group(),satellites=[],dummy=new T.Object3D(),colour=new T.Color()
 scene.add(root)
 const batches=new Map(),segment=(x,z)=>Math.floor(x/80)*1000+Math.floor(z/80)
 let seed=7618
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const box=(x,z,y,w,d,h,a,c,m='solid',tilt=0)=>{
  const id=segment(x,z)+':'+m
  let batch=batches.get(id)
  if(!batch)batches.set(id,batch={m,list:[]})
  batch.list.push([x,z,y,w,d,h,a,c,tilt])
 }
 const finish=(key,texture,rough,normal,base=0xffffff)=>{
  const m=new T.MeshStandardMaterial({color:base,map:tex[texture]||null,
   normalMap:tex[texture+'_nor']||null,normalScale:new T.Vector2(normal,normal),
   roughnessMap:tex[texture+'_rough']||null,roughness:rough,envMapIntensity:.47,side:T.DoubleSide})
  m.userData.cityFinish=key;return m
 }
 const granite=finish('granite','cobblestone_pavement',1.12,.78,0x9ca1aa)
 const walkway=new T.MeshStandardMaterial({...boulevardStone(T,mats),color:0x8f908c,side:T.DoubleSide});walkway.userData.cityFinish='paved'
 function sheet(points,m,scale){
  const p=[],uv=[]
  for(let [x,z,h=.28] of points){
   p.push(x,ground(x,z)+h,z)
   uv.push((.944*x-.33*z)/scale,-(.33*x+.944*z)/scale)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.computeVertexNormals();g.computeBoundingSphere()
  const mesh=new T.Mesh(g,m)
  mesh.receiveShadow=true;root.add(mesh)
  chunks.push([mesh,g.boundingSphere,false])
 }
 mats.paved=walkway;mats.granite=granite
 sheet(plan.tile,walkway,slabPitch);sheet(plan.edge,granite,2.05)
 const solid=new T.MeshStandardMaterial({roughness:.77,envMapIntensity:.45})
 const glass=new T.MeshStandardMaterial({roughness:.147,metalness:.51,envMapIntensity:1.6})
 const steel=new T.MeshStandardMaterial({roughness:.43,metalness:.57,envMapIntensity:.8})
 const curb=finish('masonry','white_plaster_02',1,.46)
 const palette={solid,glass,curb,steel,drain:steel,lid:steel,leaf:solid,sprig:solid}
 const junction=details.find(row=>row&&row[6]==='HT   ERONET')
 if(junction){
  showroom(T,root,box,[-5.21,-242.37],[11.59,-248.52],junction[2]-3.15,false)
  showroom(T,root,box,[11.59,-248.52],[7.05,-260.79],junction[2]-3.15,true)
 }
 const theta=-.354-Math.PI/4,C=Math.cos(theta),S=Math.sin(theta)
 solid.userData.cityFinish='masonry';glass.userData.cityFinish='shopGlass';steel.userData.cityFinish='metal'
 const pane=new Set([0x486070,0x84989d,0x647984,0x425564,0x354d59,0x486271,0x253334])
 // Oslobođenja forecourt, stacked stone planter with a returned oak seat.
 const bx=140.62,bz=-301.87,bearing=-.354,cc=Math.cos(bearing),ss=Math.sin(bearing)
 const baseY=ground(bx,bz)+.257
 const place=(u,v)=>[bx+cc*u-ss*v,bz+ss*u+cc*v]
 const bed=(u,v,y,w,d,h,c,m='solid',tilt=0)=>box(...place(u,v),baseY+y,w,d,h,bearing,c,m,tilt)
 D.blocks.push([[place(-2.14,-2.14),place(2.14,-2.14),place(2.14,2.14),place(-2.14,2.14)],-700021])
 bed(0,0,-.112,4.14,4.14,.445,0x837c71,'curb')
 bed(0,0,.33,4.24,4.24,.094,0xb6ad9d,'curb')
 bed(0,0,.425,3.3,3.3,.11,0x403224)
 for(const q of [-1,1])for(const other of [false,true]){
  const edge=(u,v,y,w,d,h,c,m)=>other?bed(v,u,y,d,w,h,c,m):bed(u,v,y,w,d,h,c,m)
  for(let k=0;k<4;k++)edge(0,q*(1.73+.112*k),.43,other?3.32:4.21,.096,.052,0x67483d)
  for(let k=0;k<2;k++)edge(0,q*1.66,.605+.13*k,other?3.2:3.47,.09,.108,0x533933)
  for(let k=-2;k<=2;k++)edge(k*.763,q*1.69,.45,.038,.04,.385,0x333334,'steel')
 }
 // Clipped hedges and a conifer out of the leaves of the trees (nature-hedge.js).
 try{
  const at=(u,v)=>{const [x,z]=place(u,v);return [x,baseY+.5,z]}
  const green=hedgeBed({T,scene,kit,reduced},{name:'Oslobođenja · žardinjera',
   hedges:[[-1,-1,1.22],[1,-1,1.57],[-1,1,.97],[1,1,1.57]].map(([a,b,h])=>[...at(a*.78,b*.78),-bearing,1.54,h,1.54]),
   conifers:[[...at(-.44,.63),4.5,1.15]]})
  if(green)root.add(green)
 }catch(e){console.error('[nature] hedge bed',e)}
 // Local kiosk fascia and rolling shutter, a small refrigerated display.
 const ku=3.72,kv=21.42
 const counter=(a,b)=>[115.63+C*(ku+a)-S*(kv+b),-305.72+S*(ku+a)+C*(kv+b)]
 const low=ground(...counter(0,0))+.14
 const bar=(u,v,y,w,d,h,c,m='solid')=>box(...counter(u,v),low+y,w,d,h,theta,c,m)
 const newsstand=kit?.has?.('duhan');let seller=null
 if(newsstand){
  const [x,z]=counter(0,0),booth=kit.get('duhan')
  booth.position.set(x,low,z)
  booth.rotation.y=-theta
  try{openKiosk(T,booth);seller=kioskSeller(scene,{x:counter(0,.5)[0],z:counter(0,.5)[1],y:low+.05,yaw:Math.atan2(-S,-C)})}catch(e){console.error('[kiosk]',e)}
  root.add(booth)
 }else{
  bar(0,1.397,2.454,2.12,.045,.343,0x092771)
  details.push([...counter(0,1.427),low+2.624,theta,.287,0xffffff,'D U H A N'])
  bar(.06,1.63,.109,1.48,.57,.788,0x2561a2)
  bar(.06,1.63,.898,1.55,.62,.067,0xb8dbeb,'glass')
  bar(.06,1.63,.199,1.503,.582,.078,0x68c7de)
  for(const side of [-1,1])for(let j=0;j<4;j++){
   bar(side*1.166,1.18,1.12+j*.24,.671,.168,.041,0xe2ddcc)
   for(let i=0;i<8;i++)bar(side*1.166+(i-3.5)*.081,1.21,1.16+j*.24,.064,.086,.162,[0x991e24,0xf7d15a,0x345188,0xadc9e6,0x365537][(7*i+3*j)%5])
  }
 }
 D.blocks.push([[counter(-.7,1.15),counter(.82,1.15),counter(.82,1.95),counter(-.7,1.95)],-700022])
 const signGeom=new T.PlaneGeometry(1,1)
 const bespokeHall=kit?.has?.("landmark_gradska_uprava")
 // Planters from the survey list: green blocks with a coloured block on top. Plants grow there instead.
 const plants=[],isGreen=c=>c===0x4a6635,isBloom=r=>r.length===8&&r[3]===.17&&r[4]===.13&&r[5]===.09
 // The police station has two floors. The survey list still held the balconies of a taller block there.
 const police=(x,z,y)=>{const u=x+113.69,v=z+192.2,c=.2444,s=.9697;return Math.abs(u*s-v*-c)<15.4&&Math.abs(u*-c+v*s)<9.6&&y>ground(-113.69,-192.2)+2.4}
 const retiredFront=legacyTitaFronts(D)
 for(const row of details){
  if(row&&retiredFront(row))continue
  if(row&&police(row[0],row[1],row[2]))continue
  if(newsstand&&row&&row.length===7){
   const [x,z]=counter(0,1.31)
   if(Math.hypot(row[0]-x,row[1]-z)<.25)continue
  }
  if(!row||(bespokeHall&&legacyCouncilDetail(row)))continue
  if(row.length===8){
   const [x,z,y,w,d,h,r,c]=row
   if(isBloom(row)&&(c===0xc84a54||c===0xe6ce99))continue
   if(isGreen(c)){
    for(const [u,v] of [[-.09,-.13],[.09,.13],[.08,-.12],[-.08,.12]])plants.push([x+u*Math.cos(r)-v*Math.sin(r),y-.01,z+u*Math.sin(r)+v*Math.cos(r),h>.3?'pelargonija':'zuta',h>.3?1.25:1.05,(plants.length*2.39996)%6.28])
    continue
   }
   if(c===0x45613a||c===0x33643b){box(x,z,y-h*.12,w*1.3,d*1.3,h*1.3,r,c,'sprig');continue}
   box(x,z,y,w,d,h,r,c,pane.has(c)&&w>.39&&h>.34?'glass':'solid')
  }else{
   const [x,z,y,rot,h,c,text]=row
   const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=128
   const ctx=canvas.getContext('2d');ctx.font='900 101px Arial';ctx.textAlign='center';ctx.textBaseline='middle'
   const length=Math.min(1020,ctx.measureText(text).width+12)
   ctx.fillStyle='#'+c.toString(16).padStart(6,'0')
   ctx.fillText(text,512,66,1010)
   const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
   map.repeat.x=length/1024;map.offset.x=(1-map.repeat.x)/2
   const plane=new T.Mesh(signGeom,new T.MeshBasicMaterial({map,transparent:true,alphaTest:.08,depthWrite:false}))
   plane.scale.set(h*length/128,h,1);plane.rotation.y=-rot
   plane.position.set(x,y,z);root.add(plane)
  }
 }
 let i=0
 for(const [x,z,r,length] of plan.curb){
  const sn=Math.sin(r),cs=Math.cos(r)
  const tint=[0xaba79d,0xb6b0a6,0xbfb9b3,0xc7c1b8,0x98968f]
  const q=(u,v,y,w,d,h,c,m,tilt=0)=>{
   let a=x+u*cs-v*sn,b=z+u*sn+v*cs
   box(a,b,ground(a,b)+y,w,d,h,r,c,m,tilt)
  }
  const slope=Math.atan2(ground(x+.4*cs,z+.4*sn)-ground(x-.4*cs,z-.4*sn),.8)
  q(0,.071,.088,length,.163,.201,tint[Math.floor(rand()*5)],'curb',slope)
  q(0,-.078,.108,length+.013,.141,.048,0x56544f,'solid',slope)
  if(i++%4===0)for(let k=0;k<6;k++){
   const t=rand()*.062+.035
   q((rand()-.5)*length,.21+rand()*.62,.283,t,t*.52,.003,[0x83532d,0xb29354,0x564131,0x7e6932][k%4],'leaf')
  }
 }
 for(const [x,z,r] of plan.drain){
  const y=ground(x,z)+.159
  box(x,z,y-.014,.68,.43,.02,r,0x6d6960,'steel')
  box(x,z,y+.005,.59,.355,.009,r,0x191a19,'solid')
  for(let k=-6;k<=6;k++)box(x+Math.cos(r)*k*.045,z+Math.sin(r)*k*.045,y+.014,.023,.351,.009,r,0x595952,'steel')
  box(x,z,y+.014,.56,.025,.009,r,0x575750,'steel')
 }
 for(const [x,z] of [[136,-281],[99,-267],[52,-248],[23,-241],[-2,-232],[-51,-212],[-89,-206],[-164,-224]]){
  const y=ground(x,z)+.163
  for(const [j,c] of [0x444440,0x292928,0x565650].entries())box(x,z,y-.023+.004*j,.695-j*.038,.695-j*.038,.024,0,c,'lid')
  for(let n=-4;n<=4;n++)for(let d=-4;d<=4;d++)if(d*d+n*n<=18)box(x+.067*d,z+.067*n,y+.009,.045,.012,.005,0,0x383834,'steel')
 }
 if(plants.length)flowerBeds({T,scene},plants,'Oslobođenja · korita s biljkama',root)
 stripeBays(box,ground)
 const geometries={sprig:spray(T),solid:new T.BoxGeometry(),curb:kerbStone(T,{w:.163,h:.201,r:.022,variant:1}),
  lid:new T.CylinderGeometry(.5,.5,1,30),leaf:fallenLeaf(T)}
 for(const {m,list} of batches.values()){
  const obj=new T.InstancedMesh(geometries[m]||geometries.solid,palette[m],list.length)
  for(let n=0;n<list.length;n++){
   const [x,z,y,w,d,h,r,c,tilt]=list[n]
   dummy.position.set(x,y+h*.5,z);dummy.rotation.set(0,-r,tilt,'YXZ');m==='curb'?dummy.scale.set(w,h/.201,d/.163):m==='leaf'?dummy.scale.set(w,w,w):dummy.scale.set(w,h,d)
   dummy.updateMatrix();obj.setMatrixAt(n,dummy.matrix);obj.setColorAt(n,colour.setHex(c))
  }
  obj.receiveShadow=true;obj.castShadow=m==='solid'||m==='curb'
  obj.computeBoundingSphere();root.add(obj);soften(T,obj,{ground})
  satellites.push([obj,obj.boundingSphere,m==='sprig'?64:m==='leaf'?38:m==='lid'||m==='steel'?60:m==='curb'?122:190])
 }
 return (x,z,alt)=>{seller?.();root.visible=x> -480&&x<510&&z> -650&&z<100&&alt<450
  for(const [obj,b,r] of satellites)obj.visible=(b.center.x-x)**2+(b.center.z-z)**2<(r+b.radius)**2}
}
