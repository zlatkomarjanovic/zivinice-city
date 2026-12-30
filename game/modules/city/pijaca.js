import {fruit as fruitShape} from './round-kit.js'
import {bag,block,awning,geometry,weave} from './cloth.js'
import {goods as shapes} from './cloth-goods.js'
// Gradska pijaca, OSM way 944846883. See pijaca.md for the surveyed
// perimeter, regional evidence and limits of the interpretation.
const {PI,sin,cos,atan2,hypot,abs,min,max}=Math
const angle=atan2(-23.99,48.44),C=cos(angle),S=sin(angle)
const X=116.905,Z=90.55
const grid=(u,v)=>[X+C*u-S*v,Z+S*u+C*v]
const local=(x,z)=>[C*(x-X)+S*(z-Z),C*(z-Z)-S*(x-X)]
const record=new WeakMap()
const places=(label,u,v,a,b,pitch=0)=>{
 const [x,z]=grid(u,v),[x1,z1]=grid(a,b)
 return [label,x,z,atan2(x1-x,z-z1),pitch]
}
const booths=[[-50430,-10.4,21.84,9.8],[-102007,10.2,21.84,9.4],
 [-138308,11.13,-21.86,10.93],[-195188,-10.745,-21.86,10.7]]
function rect(u,v,w,d){
 return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>grid(u+a*w/2,v+b*d/2))
}
export function preparePijaca(D,housingData={},corridorData={}){
 if(record.has(D))return record.get(D)
 // Machine-detected roofs inside the mapped marketplace otherwise turn
 // into solid houses. Retain IDs and replace those four proxy footprints.
 const old=[],indices=new Set()
 for(const [id,u,v,w] of booths){
  const i=D.blocks.findIndex(row=>row[1]===id)
  if(i<0)continue
  const p=D.blocks[i][0]
  old.push(p.map(([x,z])=>[x,z]));indices.add(i)
  D.blocks[i]=[rect(u,v,w,2.2),id]
 }
 for(const [o,k] of [[housingData,'doors'],[housingData,'links'],[corridorData,'facades']])
  if(o?.[k])o[k]=o[k].filter(q=>!indices.has(q[0]))
 D.trees=D.trees.filter(([x,z])=>{
  const [u,v]=local(x,z)
  return abs(u)>23.5||abs(v)>22
 })
 const i=D.places.findIndex(([n])=>n==='Gradska pijaca')
 const main=places('Gradska pijaca',-20.81,.06,1,0,.013)
 if(i>=0)D.places[i]=main
 else D.places.push(main)
 const entry={old,indices,main}
 record.set(D,entry)
 return entry
}
function cut({chunks=[],mats={}},old){
 const keys='cream ivory white pink blue apricot flat tile metal glass rust silver stone wood trim charcoal vitrine joinery firedBrick orangeTile'.split(' ')
 const allowed=new Set(Object.keys(mats).filter(k=>keys.includes(k)||k.startsWith('stucco')).map(k=>mats[k]))
 let count=0
 for(const [mesh,b] of chunks){
  if(!allowed.has(mesh.material)||hypot(X-b.center.x,Z-b.center.z)>b.radius+41)continue
  const p=mesh.geometry.attributes.position,a=p.array
  for(let i=0;i<a.length;i+=9){
   const x=(a[i]+a[i+3]+a[i+6])/3,z=(a[i+2]+a[i+5]+a[i+8])/3
   if(abs(x-X)>34||abs(z-Z)>34)continue
   const [u,v]=local(x,z)
   if(u>25.7||abs(v)>23)continue
   for(const poly of old){
    let hit=false
    for(let j=0,k=poly.length-1;j<poly.length;k=j++){
     const [l,r]=poly[j],[p,q]=poly[k],dx=p-l,dz=q-r
     const t=max(0,min(1,((x-l)*dx+(z-r)*dz)/(dx*dx+dz*dz||1)))
     if((l+t*dx-x)**2+(r+t*dz-z)**2<.92**2){hit=true;break}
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
export function pijaca(city){
 const {T,D,ground,tex={},scene}=city,info=preparePijaca(D)
 if(info.api)return info.api
 const hidden=cut(city,info.old)
 const root=new T.Group()
 root.position.set(X,0,Z);root.rotation.y=-angle
 root.name='Gradska pijaca · Živinice'
 scene.add(root)
 const base=(u,v)=>ground(...grid(u,v))+.208
 const collections=new Map(),lod=[],tmp=new T.Object3D(),color=new T.Color()
 const iron=0x333d41,silver=0xa8b4b3,paint=0x22594d,deep=0x224438,oak=0x965a36
 const pale=0xe8e2d3,white=0xf8f6eb,honey=0xca9250,red=0xa84332
 const tab=[],stalls=[]
 let h=base(0,0),seed=761802
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function b(u,v,y,w,d,t,c,key='solid',yaw=0,lean=0,roll=0){
  tmp.position.set(u,h+y+t*.5,v)
  tmp.rotation.set(lean,yaw,roll,'YXZ')
  // A body with visible edges gets them rounded: one shape for every size of box.
  if(/^(solid|steel|detail)$/.test(key)&&min(w,t,d)>.02){key+='|'+[w,t,d].map(q=>q.toFixed(3)).join('|');tmp.scale.set(1,1,1)}
  else tmp.scale.set(w,t,d)
  tmp.updateMatrix()
  if(!collections.has(key))collections.set(key,[])
  collections.get(key).push([tmp.matrix.clone(),c])
 }
 // A shape of cloth-goods.js, standing on y.
 function put(kind,u,v,y,c=0xffffff,{yaw=0,lean=0,roll=0,size=[1,1,1]}={}){
  tmp.position.set(u,h+y,v);tmp.rotation.set(lean,yaw,roll,'YXZ');tmp.scale.set(...size);tmp.updateMatrix()
  if(!collections.has(kind))collections.set(kind,[])
  collections.get(kind).push([tmp.matrix.clone(),c])
 }
 const stop=(u,v,r)=>D.circles.push([...grid(u,v),r])
 function label(name,u,v,y,w,t,yaw=0,bg='#175745',fg='#f9f5e8'){
  tab.push([name,u,v,h+y,w,t,yaw,bg,fg])
 }
 // Sloped concrete apron, aligned joints and two grate runs.
 for(let i=-12;i<=11;i++)for(let j=-11;j<=11;j++){
  const u=i*2+1,v=j*2
  h=base(u,v)
  const pitch=atan2(base(u,v-1)-base(u,v+1),2)
  const lean=atan2(base(u+1,v)-base(u-1,v),2)
  const edge=abs(u)>20||abs(v)>=20
  b(u,v,-.287,1.994,1.994,.287,edge?0xa7a7a1:[0xb7b6ae,0xbdb9b1,0xb7b3ab,0xc3bfb7][(i*3+j+85)%4],'paving',0,pitch,lean)
 }
 for(const side of [-1,1])for(let k=-11;k<=10;k++){
  const u=19.54*side,v=k*2+1
  h=base(u,v)
  b(u,v,.003,.229,1.985,.013,iron,'detail')
  for(let i=-6;i<=6;i++)b(u,v+i*.151,.017,.201,.076,.012,silver,'detail')
 }
 // Independent bays leave the north-south circulation spine uncovered.
 function roof(u,v,side,row){
  h=base(u,v)
  const span=17.318,half=2.899,rise=.925,slope=atan2(rise,half)
  for(const k of [-1,1]){
   const r=v+k*half*.5
   b(u,r,3.302,span,hypot(half,rise),.087,row%2?0x779694:0x547470,'roof',0,k*slope)
   b(u,r,3.239,span-.057,hypot(half,rise),.041,0xc5c8bc,'solid',0,k*slope)
   for(let j=-23;j<=23;j++)b(u+j*.368,r,3.394,.034,hypot(half,rise),.033,0x759089,'detail',0,k*slope)
   b(u,v+k*half,2.817,span+.072,.148,.151,paint,'steel')
   b(u,v+k*(half+.071),2.794,span+.052,.057,.187,silver,'detail')
   for(const f of [-1,1]){
    const x=u+f*8.163,z=v+k*2.528
    b(x,z,-.15,.101,.106,3.096,silver,'tube')
    b(x,z,.055,.226,.23,.212,0x747674)
   }
  }
  b(u,v,3.811,span+.102,.247,.108,0x9eada4,'steel')
  for(let j=0;j<=5;j++){
   const x=u+(j-2.5)*3.298
   for(const k of [-1,1]){
    const z=v+2.344*k
    b(x,z,-.17,.13,.135,3.285,paint,'steel')
    b(x,z,.021,.238,.221,.165,iron)
    b(x,z,.194,.134,.142,.407,0xb8b69a)
    stop(x,z,.138)
    b(x,v+k*half*.5,3.151,.116,hypot(half,rise),.105,paint,'steel',0,k*slope)
    b(x,v+k*1.919,2.419,.082,.999,.091,paint,'steel',0,k*.714)
    b(x,v+k*.676,2.982,.069,1.514,.056,silver,'detail',0,-k*.463)
   }
   b(x,v,2.678,.132,5.308,.106,paint,'steel')
   b(x,v,2.724,.059,.069,.829,silver,'detail')
  }
  for(const x of [u-6.6,u,u+6.6]){
   b(x,v,2.462,1.289,.285,.122,silver)
   b(x,v,2.434,1.162,.205,.033,0xffe8b7,'light')
  }
 }
 const vegetables=[0xbf3521,0x719631,0xe39929,0xdd5933,0x9cac59,0x4a7237,0x9d3525,0xeaca74]
 const cloths=[0x375168,0x6b3538,0xefe0cb,0x7d824b,0xb95f51,0xbca589,0x488888,0x31323b]
 function goods(u,v,k,index){
  const tint=[0x435e43,0x98502f,0x33474d,0xd09240][index%4]
  put('crate',u,v,.9,tint)
  // Below the top layer lies more of the same, in the shade.
  b(u,v,.913,.48,.65,.086,color.setHex(vegetables[index]).multiplyScalar(.4).getHex(),'heap')
  const [kind,nu,nv,w,t,d,top]=SORTS[index]
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
   const k=.88+rand()*.22,s=u+(i-(nu-1)/2)*(.45/nu)+(rand()-.5)*.016,z=v+(j-(nv-1)/2)*(.62/nv)+(rand()-.5)*.016,long=w>t*1.6
   const o={yaw:long?(rand()-.5)*.35+(rand()<.5?PI:0):rand()*6.28,lean:long?rand()*6.28:(rand()-.5)*.7,roll:(rand()-.5)*(long?.12:.5),size:[w*k,t*k,d*k]},y=.985+t*(long?.14:.42)+rand()*.012
   put(kind,s,z,y,vegetables[index],o);if(top)put(top,s,z,y,0xffffff,o)
   // A second layer over the middle.
   if(i<nu-1&&j<nv-1&&(j+i*3)%2===0){const e={...o,yaw:o.yaw+1.3*(long?.1:1)},a=s+.22/nu,c=z+.3/nv,g=y+t*(long?.24:.62);put(kind,a,c,g,vegetables[index],e);if(top)put(top,a,c,g,0xffffff,e)}
  }
 }
 // Sort by its sign: shape, pieces across and along the crate, size, what sits on top.
 const SORTS=[['fruit',4,6,.092,.088,.092],['cabbage',2,3,.2,.18,.2],['carrot',2,8,.2,.16,.16,'tuft'],['pepper',3,5,.105,.12,.105,'stalk'],
  ['lettuce',2,3,.21,.17,.21],['cucumber',2,8,.21,.165,.165],['tomato',4,6,.094,.1,.094],['potato',4,6,.1,.092,.088]]
 function stall(u,v,id,row){
  h=base(u,v)
  const food=row===1||row===2,cloth=row===0
  stalls.push(grid(u,v))
  for(const k of [-1,1]){
   const z=v+k*1.425
   put('table',u,z,.823,0xc0c3b8)
   b(u,z+.502*k,.718,2.046,.091,.139,id%3?paint:0x38586d)
   for(const side of [-1,1]){
    put('trestle',u+side*.824,z,-.031,iron)
    stop(u+side*.514,z,.55)
   }
   for(let j=0;j<3;j++){
    put('crate',u-.358+j*.279,z,.004,j%2?0x886145:0xb98d61,{size:[.49,2.5,.93]})
    if(j!==1)put('crate',u-.358+j*.279,z,.35,0xc59468,{size:[.49,1.5,.93],yaw:.04*(j-1)})
   }
   const colour=[0xa74232,0x256348,0xbc8639,0x705752,0x315c6c][(id+row)%5]
   put('awning',u,v,0,colour,{yaw:k===1?0:PI});put('awningPale',u,v,0,pale,{yaw:k===1?0:PI})
   if(food){
    for(let j=-1;j<=1;j++)goods(u+j*.587,z,k,(id+j+2*k+16)%8)
    // Electronic scale, pale tray and front-facing chalkboard.
    put('scale',u+.607,z+k*.375,.905,0xffffff,{yaw:k===1?0:PI})
    b(u-.491,z+k*.407,1.063,.031,.023,.438,oak,'detail')
    b(u-.491,z+k*.419,1.345,.473,.047,.255,iron)
    label(['JABUKE','KUPUS','MRKVA','PAPRIKA','SALATA','KRASTAVCI','PARADAJZ','KROMPIR'][(id+k*2+15)%8],
     u-.491,z+k*.451,1.474,.453,.179,k===1?0:PI,'#22352c')
   }else if(cloth){
    b(u,z,1.0,.036,.036,2.251,silver,'tube',0,0,PI/2)
    for(const s of [-1,1])b(u+s*1.0,z,.88,.03,.03,1.262,silver,'tube')
    for(let j=0;j<6;j++){
     const x=u+(j-2.5)*.348,c=cloths[(j+id)%8]
     const low=(j+id)%4===3,turn={yaw:(k===1?0:PI)+.42*sin(j*2.7+id),lean:.03*sin(j*5+id)}
     put('hanger',x,z,2.143,0x54402f,turn);put(low?'trousers':'shirt',x,z,2.143,c,turn)
     put('stack',x,z,.903,cloths[(j+id+3)%8],{yaw:.05*sin(j*3+id)})
    }
   }else{
    for(let j=0;j<6;j++)for(let l=0;l<2;l++){
     const x=u+(j-2.5)*.285,y=z+(l-.5)*.367
     put('jar',x,y,.901,id%2?0xca863a:0xcfb260);put('label',x,y,.901,pale);put('lid',x,y,.901,id%2?red:gilt)
    }
   }
  }
 }
 const gilt=0xad8749
 for(let j=0;j<4;j++){
  const v=-15+j*10
  for(const k of [-1,1]){
   roof(k*9.6,v,k,j)
   for(let i=0;i<5;i++)stall(k*(3+3.3*i),v,j*10+(k===1?5:0)+i,j)
  }
 }

 // Modular perimeter kiosks. Retractable shutters, awning struts,
 // display glazing and chilled counters face the two outer walks.
 for(let j=0;j<booths.length;j++){
  const [,u,v,w]=booths[j],k=-Math.sign(v),yaw=k===1?0:PI
  h=base(u,v)
  b(u,v,-.124,w,2.2,2.965,0xd5d5cb)
  b(u,v,2.817,w+.344,2.646,.143,0x5d6862,'roof')
  b(u,v+1.098*k,2.344,w+.156,.286,.535,j%2?deep:0x683b2f)
  label(['PEKARA','SIR I MLIJEKO','MESNICA','CVJEĆARA'][j],u,v+1.253*k,2.613,w*.651,.459,yaw,j%2?'#164437':'#6d3830')
  for(let r=-1;r<=1;r++){
   const x=u+w*.316*r,t=v+k*1.11
   b(x,t,.23,w*.304,.133,2.112,iron)
   b(x,t+.062*k,.381,w*.285,.067,1.903,0x48626f,'glass')
   b(x,t+.162*k,.813,w*.316,.358,.091,silver)
   for(let i=0;i<4;i++)b(x,t+.167*k,2.211-i*.113,w*.294,.072,.103,0xb3b3a5,'detail')
   for(let i=0;i<6;i++)put(['loaf','cheese','ham','bunch'][j],x+(i-2.5)*.366,t+k*.206,.905,[0xd6a958,pale,0xbc673b,0xffffff][j],{yaw:[1.35,0,.3,i][j]+.16*sin(i*4+r)})
  }
 }
 // Main arch opens to the mapped access lane off Prva ulica.
 for(const q of [-1,1]){
  const u=q*22.807
  h=base(u,0)
  for(const k of [-1,1]){
   b(u,k*3.672,-.106,.211,.22,3.97,paint,'steel')
   b(u,k*3.672,-.12,.483,.473,.619,0x969289)
   b(u,k*3.244,2.805,.102,1.219,.086,paint,'steel',0,k*.707)
   stop(u,k*3.672,.263)
  }
  b(u,0,3.158,.439,7.871,.883,paint)
  b(u,0,4.021,.611,8.092,.099,silver,'steel')
  for(const k of [-1,1])label('GRADSKA  PIJACA    ŽIVINICE',u+.228*k,0,3.605,7.459,.682,k*PI/2)
 }
 // Litter bins and wheeled hand trucks in the gaps between rows.
 for(const k of [-1,1])for(const v of [-14.8,5.74]){
  const u=k*22.969
  h=base(u,v)
  b(u,v,.021,.54,.54,.794,deep,'tube')
  b(u,v,.816,.579,.579,.131,iron,'tube')
  b(u,v,.932,.329,.329,.025,0x1a1d1a,'tube')
  stop(u,v,.313)
  b(u,v+1.412,.131,.87,.528,.047,iron)
  for(const q of [-1,1]){
   b(u+.298,v+1.412+q*.211,.143,.146,.146,.141,iron,'tube',0,PI/2)
   b(u+.36,v+1.412+q*.199,.146,.045,.046,1.192,silver,'steel',0,0,-.11)
  }
  b(u+.434,v+1.412,1.304,.084,.542,.067,iron)
  for(let i=0;i<3;i++){
   put('crate',u-.045,v+1.412,.185+i*.212,i%2?honey:oak,{size:[1.015,1.55,.567]})
  }
  stop(u,v+1.412,.385)
 }
 function layer(mesh,key,range){
  mesh.name='Pijaca · '+key
  mesh.receiveShadow=true;mesh.castShadow=/^(solid|steel|roof|awning|table|trestle|crate|shirt|trousers)/.test(key)
  root.add(mesh);lod.push([mesh,range])
 }
 // Atlas of hand-set labels. No third party image or price data.
 const sheet=document.createElement('canvas')
 sheet.width=1024;sheet.height=2048
 const ctx=sheet.getContext('2d'),p=[],uv=[],index=[]
 for(let i=0;i<tab.length;i++){
  const [text,u,v,y,w,t,yaw,bg,fg]=tab[i]
  const row=i<40?i%10:10+2*(i-40),column=i<40?Math.floor(i/10):0
  const x=column*256,b=row*76,d=i<40?256:1024,hh=i<40?76:152
  ctx.fillStyle=bg;ctx.fillRect(x,b,d,hh)
  ctx.strokeStyle=fg;ctx.lineWidth=3;ctx.strokeRect(x+5,b+5,d-10,hh-10)
  ctx.fillStyle=fg;ctx.font=i<40?'700 38px Arial':'800 106px Arial'
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,x+d/2,b+hh*.55,d-32)
  const n=p.length/3
  for(const [a,f] of [[0,0],[1,0],[0,1],[1,1]]){
   p.push(u+cos(yaw)*(a-.5)*w,y+(f-.5)*t,v-sin(yaw)*(a-.5)*w)
   uv.push((x+2+a*(d-4))/1024,1-(b+hh-2-f*(hh-4))/2048)
  }
  index.push(n,n+1,n+2,n+2,n+1,n+3)
 }
 const atlas=new T.CanvasTexture(sheet)
 atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(index);geo.computeVertexNormals()
 layer(new T.Mesh(geo,new T.MeshStandardMaterial({map:atlas,emissiveMap:atlas,emissive:0x595959,roughness:.69})),'natpisi',197)
 const unit=new T.BoxGeometry(),tube=new T.CylinderGeometry(.5,.5,1,24),fruit=fruitShape(T)
 const timber=new T.MeshStandardMaterial({roughness:.736})
 const steel=new T.MeshStandardMaterial({roughness:.438,metalness:.492})
 const glass=new T.MeshStandardMaterial({roughness:.182,metalness:.367,envMapIntensity:1.29})
 const light=new T.MeshBasicMaterial({toneMapped:false})
 const paving=new T.MeshStandardMaterial({map:tex.concrete_pavers_02||null,normalMap:tex.concrete_pavers_02_nor||null,
   normalScale:new T.Vector2(.53,.53),roughness:.812})
 const painted=new T.MeshStandardMaterial({roughness:.72,vertexColors:true}),cloth=weave(city)
 // Seven stripes: coloured and pale ones apart, so that one shape serves five colours.
 const strip=odd=>{const c=bag();awning(c,(u,d,t)=>[u,t,d],{w:2.562,near:1.98,reach:3.09,top:2.645,drop:.305,n:7,hang:.19,sag:.035,colors:[0xffffff],rail:odd?null:0xc4c8c4,cheeks:odd,pick:i=>odd?i%2===0:i%2===1||i===-1});return c}
 const extra={awning:()=>strip(true),awningPale:()=>strip(false)}
 paving.userData.cityFinish='paved';steel.userData.cityFinish='metal';glass.userData.cityFinish='shopGlass'
 const textures={paving,steel,glass,tube:steel,roof:steel,light}
 for(const [key,list] of collections){
  const [kind,...size]=key.split('|'),made=extra[key]||(key!=='tube'&&shapes[key])
  const shape=size.length?geometry(T,block(bag(),0,0,0,...[size[0],size[1],size[2]].map(Number),0xffffff,{r:min(.012,min(...size)*.24)}),{color:false}):made?geometry(T,made()):({tube,fruit})[key]||unit
  const mesh=new T.InstancedMesh(shape,made?(/^(awning|shirt|trousers|stack)/.test(key)?cloth:painted):textures[kind]||timber,list.length)
  for(let i=0;i<list.length;i++){
   mesh.setMatrixAt(i,list[i][0]);mesh.setColorAt(i,color.setHex(list[i][1]))
  }
  mesh.computeBoundingSphere()
  layer(mesh,key.replaceAll('|',' '),({detail:79,light:111,awning:323,awningPale:323,table:323,trestle:200,crate:200,shirt:200,trousers:200})[kind]||(made||kind==='fruit'?94:323))
 }
 function tick(x,z,alt=0){
  const d=hypot(x-X,z-Z,alt)
  root.visible=d<323
  if(root.visible)for(const [mesh,range] of lod)mesh.visible=d<range
 }
 function paved(x,z){
  if(abs(x-X)>37||abs(z-Z)>37)return false
  const [u,v]=local(x,z)
  return abs(u)<=24&&abs(v)<=23
 }
 tick(0,0)
 return info.api={tick,paved,height:(x,z)=>paved(x,z)?.208:0,stalls,hidden,
  places:[places('Tržnica · voće i povrće',.018,-9.823,10,-8.58,-.124),places('Pijaca · ulaz',-23.82,-.37,6,.027,.11)]}
}
