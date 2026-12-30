// Markanova stanica. Drone 06:13 to 06:33 and Merak walk 22:05 to
// 23:17. Local metre estimates, not a measured architectural survey.
import {boundsOf} from './engine/patch-grid.js'
import {soften} from './soft-box.js'
const {abs,sin,cos,PI,min,max,atan2,hypot}=Math
const A=-.071,C=cos(A),S=sin(A),X=-508.82,Z=-843.56
const grid=(u,v)=>[X+u*C-v*S,Z+u*S+v*C]
const local=(x,z)=>[(x-X)*C+(z-Z)*S,(z-Z)*C-(x-X)*S]
const info=new WeakMap(),ids=[238691708,238691710,238691707,-53401]
// Long western elevation rolls into a shallow return, then steps back
// into the recessed northern bays. East end has an oblique corner.
const outline=[[0,6],[.23,4.45],[.88,2.91],[1.87,1.73],[3.21,.66],[4.51,.18],[6,0],
 [23.87,0],[23.87,3.23],[36.1,3.23],[39.92,3.79],[43.44,5.18],[48.78,8.86],
 [39.31,23.71],[35.29,23.71],[35.29,19.65],[27.96,19.65],[27.96,18.86],
 [21.44,18.86],[21.44,16.44],[17.24,16.44],[17.24,18.83],
 [19.38,18.83],[19.38,21.34],[22.12,21.34],[22.12,24.16],[20.91,24.16],
 [20.91,41.61],[0,41.61]]
const annex=[[21.16,24.7],[33.76,24.7],[33.76,32.73],[21.16,32.73]]
function contains(u,v,p){
 let ok=false
 for(let i=0,k=p.length-1;i<p.length;k=i++){
  const [x,z]=p[i],[a,b]=p[k]
  if((z>v)!==(b>v)&&u<x+(a-x)*(v-z)/(b-z))ok=!ok
 }
 return ok
}
export function prepareMarkanova(D,housingData={},corridorData={}){
 if(info.has(D))return info.get(D)
 const old=[],idx=new Set()
 // Keep stable indices. Two rectangles are internal stair cores.
 const repl=[outline,[[37,8],[42,8],[42,14],[37,14]],annex,[[9,4],[15,4],[15,8],[9,8]]]
 for(let n=0;n<ids.length;n++){
  const i=D.blocks.findIndex(t=>t[1]===ids[n])
  if(i<0)continue
  old.push(D.blocks[i][0]);idx.add(i)
  D.blocks[i]=[repl[n].map(q=>grid(...q)),ids[n]]
 }
 for(const [data,key] of [[housingData,'links'],[housingData,'doors'],[corridorData,'facades']])
  if(data?.[key])data[key]=data[key].filter(t=>!idx.has(t[0]))
 const nearby=boundsOf([...outline,[-1.7,-1],[43,-1],[43,43],[-1.7,43]].map(p=>grid(...p)))
 D.trees=D.trees.filter(([x,z])=>{
  if(!nearby(x,z))return true
  const [u,v]=local(x,z)
  return !(u> -1.7&&u<43&&v> -1&&v<36||u> -1.4&&u<23&&v>=36&&v<43||contains(u,v,outline))
 })
 const data={old,idx};info.set(D,data);return data
}
function cut({chunks=[],mats={}},old){
 const keys='cream ivory white pink blue apricot flat tile metal glass rust silver stone wood trim charcoal vitrine joinery firedBrick orangeTile olderTile bark foliage canopy'.split(' ')
 const allowed=new Set(Object.keys(mats).filter(k=>keys.includes(k)||k.startsWith('stucco')).map(k=>mats[k]))
 let count=0
 // The window follows the four old outlines. A fixed eastern limit once left house
 // 238691710 (x -456 to -442) standing after its solid had moved.
 const xs=old.flatMap(p=>p.map(q=>q[0])),zs=old.flatMap(p=>p.map(q=>q[1])),rim=1.39
 const x0=min(...xs)-rim,x1=max(...xs)+rim,z0=min(...zs)-rim,z1=max(...zs)+rim
 for(const [mesh,b] of chunks){
  if(!allowed.has(mesh.material)||hypot(X-b.center.x,Z-b.center.z)>b.radius+69)continue
  const p=mesh.geometry.attributes.position,a=p.array
  for(let i=0;i<a.length;i+=9){
   const x=(a[i]+a[i+3]+a[i+6])/3,z=(a[i+2]+a[i+5]+a[i+8])/3
   if(x<x0||x>x1||z<z0||z>z1)continue
   for(const poly of old){
    let hit=false
    for(let j=0,k=poly.length-1;j<poly.length;k=j++){
     const [l,r]=poly[j],[p,q]=poly[k],dx=p-l,dz=q-r
     const t=max(0,min(1,((x-l)*dx+(z-r)*dz)/(dx*dx+dz*dz||1)))
     if((l+t*dx-x)**2+(r+t*dz-z)**2<rim**2){hit=true;break}
     if((r>z)!==(q>z)&&x<l+dx*(z-r)/dz)hit=!hit
    }
    if(!hit)continue
    a.copyWithin(i+3,i,i+3);a.copyWithin(i+6,i,i+3)
    p.needsUpdate=true;count++;break
   }
  }
 }
 return count
}

export function markanova(city){
 const {D,T,scene,ground,tex={}}=city,data=prepareMarkanova(D)
 if(data.api)return data.api
 const hidden=cut(city,data.old),root=new T.Group()
 root.position.set(X,0,Z);root.rotation.y=-A;root.name='Markanova stanica'
 scene.add(root)
 const at=(u,v)=>ground(...grid(u,v))+.216,H=at(20,19)
 const batches=new Map(),layers=[],tmp=new T.Object3D(),rgb=new T.Color()
 const cream=0xe1cdb9,brown=0x8f6455,white=0xeeeae1,dark=0x302b2b,glass=0x536470
 const charcoal=0x2e3038,slate=0x3b3a3c,base=0xb4876d
 // Ground floor, six floors and one in the metal roof, about 25 m (survey of the films, markanova.md).
 const floors=7,step=3.031,top=3.55+floors*step
 function b(x,z,y,w,d,h,col,k='solid',yaw=0,lean=0,tilt=0){
  tmp.position.set(x,H+y+h/2,z)
  tmp.rotation.set(lean,yaw,tilt,'YXZ')
  tmp.scale.set(w,h,d);tmp.updateMatrix()
  if(!batches.has(k))batches.set(k,[])
  batches.get(k).push([tmp.matrix.clone(),col])
 }
 function layer(m,k,range){
  m.name='Markanova · '+k
  m.castShadow=k==='solid'||k==='krov'||k==='plaster';m.receiveShadow=true
  root.add(m);layers.push([m,range])
 }
 // The silhouette and roof share the estimated outline at every level.
 // Each edge has a clockwise tangent and a horizontal exterior normal.
 const roofMaterial=new T.MeshStandardMaterial({color:charcoal,metalness:.401,roughness:.519})
 function shell(poly,small=false){
  const h=small?6.39:top
  const geom=new T.BufferGeometry(),verts=[]
  const faces=T.ShapeUtils.triangulateShape(poly.map(q=>new T.Vector2(...q)),[])
  for(let [i,j,k] of faces){
   const [a,c,d]=[poly[i],poly[j],poly[k]]
   for(const [u,v] of [c,a,d])verts.push(u,H+h,v)
  }
  geom.setAttribute('position',new T.Float32BufferAttribute(verts,3));geom.computeVertexNormals()
  layer(new T.Mesh(geom,roofMaterial),'krov',520)
  for(let i=0;i<poly.length;i++){
   const [x,z]=poly[i],[u,v]=poly[(i+1)%poly.length],L=hypot(u-x,v-z)
   const c=(u-x)/L,s=(v-z)/L,yaw=-atan2(s,c)
   const f=(t,o,y,w,d,a,col,k='solid')=>b(x+c*t+s*o,z+s*t-c*o,y,w,d,a,col,k,yaw)
   f(L/2,-.123,-.523,L+.058,.252,4.081,base,'plaster')
   f(L/2,-.121,3.55,L+.086,.255,h-3.55,cream,'plaster')
   f(L/2,-.035,h-(small?.523:3.312),L+.077,.292,small?.701:3.533,dark)
   f(L/2,-.022,h+.182,L+.138,.392,.119,charcoal,'metal')
   if(!small)for(let j=.087;j<L;j+=.378)
    f(j,.114,h-3.293,.023,.031,3.439,0x191a1c,'fine')
   if(L<2.41)continue
   const n=Math.max(1,Math.round(L/3.84)),pitch=L/n
   for(let j=0;j<n;j++){
    const t=(j+.5)*pitch
    const balcony=!small&&(
     i===12&&(j===0||j===n-1)||i===27&&j===2||i===28&&[0,4,6].includes(j)||
     i===6&&j%3===0||i===8&&j===0||i===17||i===15&&j===1)
    if(!small&&[6,8,12,27,28].includes(i)){
     f(t,.031,.149,pitch-.16,.175,3.091,white)
     f(t,.142,.29,pitch-.342,.091,2.775,glass,'glass')
     f(t,.236,.27,.083,.09,2.782,white)
     f(t,.23,2.504,pitch-.183,.088,.071,white)
     f(t,.27,.017,pitch-.046,.528,.166,0x978a7c)
    }
    if(i===26&&!small)continue
    if(balcony)f(t,.065,3.47,pitch-.09,.177,h-3.568,brown)
    for(let r=0;r<(small?2:floors);r++){
     const y=small?.228+2.873*r:3.552+r*step
     const w=small?1.32:balcony?pitch*.69:min(pitch*.653,j%3===0?1.447:2.285)
     const bottom=y+(balcony?.139:.927),hh=balcony?2.312:1.36
     f(t,.188,bottom,w,.153,hh,white)
     f(t,.271,bottom+.095,w-.158,.042,hh-.184,(j+r)%4?glass:0x3e4c59,'glass')
     f(t,.301,bottom+.08,.048,.061,hh-.162,white,'fine')
     f(t,.267,bottom-.045,w+.167,.239,.074,0xe6dfd9)
     if((i+3*j+r*5)%7<3){
      const drop=.324+.167*((i+j+r)%5)
      f(t,.331,bottom+hh-drop,w-.139,.056,drop,0xb5b1ac,'fine')
     }
     if(balcony){
      f(t,.755,y,pitch-.079,1.536,.183,0xc79581)
      f(t,.823,y+.155,pitch-.114,1.44,.079,white)
      f(t,1.501,y+1.215,pitch-.065,.054,.071,white)
      f(t,1.494,y+.341,pitch-.076,.054,.035,white,'fine')
      for(let m=0;m<19;m++)f(t+(m/18-.5)*(pitch-.13),1.495,y+.223,.026,.035,1.021,white,'rail')
      for(const k of [-1,1]){
       f(t+k*(pitch-.148)/2,.832,y+1.205,.064,1.37,.068,white)
       for(let p=0;p<6;p++)f(t+k*(pitch-.151)/2,.476+.172*p,y+.221,.032,.031,1.016,white,'rail')
      }
      if((j+i+r)%4===1){
       f(t-.421,1.061,y+.224,.724,.46,.511,0x7b5948,'fine')
       f(t-.421,1.061,y+.693,.669,.417,.238,0x4c6534,'fine')
      }
     }else if(!small&&(j+i+r*11)%13===3){
      f(t+.391,.244,y+.141,.866,.42,.555,0xccc9c3)
      for(let m=-3;m<=3;m++)f(t+.495,.457,y+.391+m*.053,.487,.031,.021,slate,'fine')
     }
    }
   }
  }
  // Standing seams clipped to the entire polygon including all returns.
  for(let v=small?24.922:.226;v<(small?32.73:41.61);v+=.38){
   const hits=[]
   for(let i=0;i<poly.length;i++){
    const [x,z]=poly[i],[a,d]=poly[(i+1)%poly.length]
    if((v>z)!==(v>d))hits.push(x+(a-x)*(v-z)/(d-z))
   }
   hits.sort((a,b)=>a-b)
   for(let i=1;i<hits.length;i+=2){
    const w=hits[i]-hits[i-1]
    if(w>.072)b(hits[i]-w/2,v,h,w-.062,.028,.054,0x54545b,'metal')
   }
  }
 }
 shell(outline);shell(annex,true)

 // Service boxes, flues, access hatches, seams and lightning arresters.
 for(const [u,v,w,d] of [[10,12,2.48,2.13],[9,29,2.071,1.622],[34,11,2.077,1.938]]){
  b(u,v,top,w,d,.519,0x191a20)
  b(u,v,top+.514,w+.222,d+.231,.089,0x62616a,'metal')
  for(let n=0;n<6;n++)b(u+(n-2.5)*.332,v,top+.596,.021,d,.036,0x83848a,'metal')
 }
 for(let i=0;i<46;i++){
  const u=2.613+((i*17.313)%42.178),v=1.144+((i*37.134)%39.211)
  if(!contains(u,v,outline)||!contains(u-.553,v-.553,outline)||!contains(u+.553,v+.553,outline))continue
  const d=i%4===0?.567:.171
  b(u,v,top,.815*d,d,.264+d*.606,slate)
  b(u,v,top+.264+d*.606,d*1.243,d+.084,.053,dark,'metal')
 }
 for(const u of [12,27.14])b(u,9.725,top+.038,.158,12.76,.086,0x765144,'metal')
 for(const u of [24.361,30.13])b(u,27.463,6.39,.491,.472,.472,slate)
 const paving=[]
 function slab(u,v,w,d){
  paving.push([u-w*.5,v-d*.5,u+w*.5,v+d*.5])
  const n=Math.ceil(w/2.62),m=Math.ceil(d/2.51)
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
   const x=u+w*((i+.5)/n-.5),z=v+d*((j+.5)/m-.5),a=w/n,f=d/m
   const pitch=atan2(at(x,z-f*.5)-at(x,z+f*.5),f)
   const roll=atan2(at(x+a*.5,z)-at(x-a*.5,z),a)
   b(x,z,at(x,z)-H-.326,a+.004,f+.004,.326,(i+j)%2?0xb8b6ad:0xc4c0b6,'paving',0,pitch,roll)
  }
 }
 slab(2.285,21,14.37,48.034)
 slab(22.113,20.827,25.284,47.69)
 slab(37.453,17.983,5.399,41.999)
 slab(43.589,8.12,6.877,21.775)
 // Keep the pedestrian gap along II ulica. Bays terminate at the
 // edge of the block and follow the roof's north setback.
 for(let j=0;j<=6;j++){
  const u=23.97+j*2.517
  for(let i=0;i<4;i++){
   const v=-1.98+i*1.25
   b(u,v,at(u,v)-H+.008,.091,1.246,.018,0xe8e6d9,'fine')
  }
 }
 // A white-on-black bakery fascia and an adjacent coloured baby shop.
 for(const [v,title,col,fg] of [[9.081,'ADITEX   Boutique','#172331','#f1eee6'],[17.18,'PEKARA','#171a1c','#ffe29c'],[29.05,'baby centar','#f1ede1','#d35361']]){
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=120
  const ctx=canvas.getContext('2d')
  ctx.fillStyle=col;ctx.fillRect(0,0,768,120)
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='900 97px Arial'
  if(v<20){
   ctx.fillStyle=fg;ctx.fillText(title,384,63,684)
  }else{
   for(let j=0;j<title.length;j++){
    ctx.fillStyle=['#4395b8','#db606a','#cea549','#53a584'][j%4]
    ctx.fillText(title[j],66+j*63.5,62,63)
   }
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const mesh=new T.Mesh(new T.PlaneGeometry(6.62,.892),new T.MeshStandardMaterial({
   map,emissiveMap:map,emissive:v<20?0x9a8257:0x272727,roughness:.624}))
  mesh.position.set(-.579,H+3.001,v);mesh.rotation.y=-PI/2
  b(-.431,v,2.518,.272,6.763,.974,v<20?dark:white)
  layer(mesh,'natpis',151)
 }
 // Bakery side door, shop window kick plates and projecting shop entrance.
 for(const v of [14.267,16.36,19.86]){
  b(-.382,v,0,.163,.104,2.772,dark)
  b(-.414,v+.796,.118,.133,1.417,.261,dark)
 }
 b(-.416,17.18,2.438,.374,6.664,.114,dark)
 b(-.394,17.81,.841,.079,.094,.778,white,'metal')
 b(-.818,26.14,.092,.085,1.158,2.244,glass,'glass',-1.237)
 for(const h of [.083,2.237])b(-.826,26.14,h,.136,1.184,.062,white,'solid',-1.237)
 for(const k of [-1,1])b(-.819+k*.546,26.14-k*.187,.075,.073,.066,2.255,white)
 for(const v of [26.99,33.225]){
  b(-.809,v,.027,.047,.045,.832,dark)
  b(-.812,v,.725,.044,.519,.252,white)
  for(const k of [-1,1])b(-.799,v+k*.092,.019,.035,.036,.374,slate,'fine',0,k*.39)
 }
 const concrete=new T.MeshStandardMaterial({roughness:.82,map:tex.white_plaster_02||null,
  normalMap:tex.white_plaster_02_nor||null,normalScale:new T.Vector2(.288,.288)})
 const pavingMat=new T.MeshStandardMaterial({map:tex.concrete_pavers_02||null,
  normalMap:tex.concrete_pavers_02_nor||null,normalScale:new T.Vector2(.46,.46),roughness:.836})
 const glint=new T.MeshStandardMaterial({roughness:.181,metalness:.51,envMapIntensity:1.236})
 const mat=new T.MeshStandardMaterial({roughness:.762})
 const metal=new T.MeshStandardMaterial({roughness:.425,metalness:.425})
 glint.userData.cityFinish='shopGlass';concrete.userData.cityFinish='masonry'
 pavingMat.userData.cityFinish='paved';metal.userData.cityFinish='metal'
 const shape=new T.BoxGeometry()
 for(const [k,arr] of batches){
  const m=new T.InstancedMesh(shape,({metal,rail:metal,plaster:concrete,glass:glint,paving:pavingMat})[k]||mat,arr.length)
  for(let i=0;i<arr.length;i++){
   m.setMatrixAt(i,arr[i][0]);m.setColorAt(i,rgb.setHex(arr[i][1]))
  }
  m.computeBoundingSphere()
  layer(m,k,k==='fine'?131:k==='rail'?213:482)
 }
 // The bars of the railings are round, everything else within reach gets broken edges.
 soften(T,root,{ground,round:m=>/rail$/.test(m.name)})
 function tick(x,z,alt=0){
  const d=hypot(x+486,z+823,alt)
  root.visible=d<520
  if(root.visible)for(const [mesh,r] of layers)mesh.visible=d<r
 }
 function paved(x,z){
  if(abs(x+485)>37||abs(z+823)>34)return false
  const [u,v]=local(x,z)
  for(const [l,t,r,bottom] of paving)if(u>=l&&u<=r&&v>=t&&v<=bottom)return true
  return false
 }
 tick(0,0)
 const places=[['Markanova stanica',-488.007,-855.144,atan2(-3,-18),.581],
  ['Markanova · radnje',-513.502,-835.714,atan2(6.11,-10),.194]]
 return data.api={tick,paved,height:(x,z)=>paved(x,z)?.216:0,hidden,places}
}
