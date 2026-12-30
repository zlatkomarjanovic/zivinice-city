import {stoneUV,boulevardStone} from './paving.js'
// Public arrivals, Sala and the active lot on Oslobođenja. Coordinates in metres.
const siteAngle=-.354,C=Math.cos(siteAngle),S=Math.sin(siteAngle)
const lot=(u,v)=>[203+C*u-S*v,-332+S*u+C*v]
function yard(x,z){
 if(x<170||x>235||z< -362||z> -304)return false
 const u=C*(x-203)+S*(z+332),v=C*(z+332)-S*(x-203)
 return u>=-22.5&&u<=22.5&&v>=-17&&v<=17.35
}
const court=(x,z)=>x>=200&&x<294&&z>=-138&&z<=-81&&x>201+(z+138)*.33
const field=(x,z)=>x>=251&&x<=388&&z>=-81&&z< -43||x>=323&&x<=386&&z>=-138&&z< -81
export function prepareSites(D,homes,corridor){
 // The wild plums on the fallow land come from landmark-yard.js and stay.
 D.trees=D.trees.filter(([x,z,,kind])=>!yard(x,z)&&!court(x,z)&&(!field(x,z)||kind==='plum'))
 // A small, untagged former shed, visible in older aerial references.
 const shed=D.blocks.findIndex(([,id])=>id===-200240)
 if(shed>=0){
  if(!D.openSites.includes(-200240))D.openSites.push(-200240)
  for(const k of ['links','doors'])homes[k]=homes[k].filter(r=>r[0]!==shed)
  corridor.facades=corridor.facades.filter(r=>r[0]!==shed)
  if(!corridor.bg.includes(shed))corridor.bg.push(shed)
 }
}
function clearShed({chunks,T,mats}){
 const floor=new Set(['grass','road','path','yard','plaza','stripe','square','rail'].map(n=>mats[n]))
 for(const [m,b] of chunks){
  if(floor.has(m.material)||Math.hypot(b.center.x-201,b.center.z+341)>b.radius+11)continue
  const g=m.geometry,p=g.attributes.position.array,idx=g.index?.array,n=idx?idx.length:p.length/3
  const keep=[]
  for(let j=0;j<n;j+=3){
   const a=idx?idx[j]:j,d=idx?idx[j+1]:j+1,e=idx?idx[j+2]:j+2
   const x=(p[a*3]+p[d*3]+p[e*3])/3,z=(p[a*3+2]+p[d*3+2]+p[e*3+2])/3
   if(x<194||x>209||z< -347||z> -335)keep.push(a,d,e)
  }
  if(keep.length!==n)g.setIndex(keep)
 }
}
export function sites(city){
 const {T,D,scene,mats,tex,ground}=city
 clearShed(city)
 const root=new T.Group(),parking=new T.Group(),crops=new T.Group(),cars=[],extras=[]
 root.name='Gradilište · Oslobođenja';parking.name='Balon sala · Meše Selimovića';crops.name='Njive iza škole'
 scene.add(root,parking,crops)
 const props=new Map(),tmp=new T.Object3D(),unit=new T.BoxGeometry(),pole=new T.CylinderGeometry(.5,.5,1,14)
 const solid=new T.MeshStandardMaterial({roughness:.79})
 solid.userData.cityFinish='masonry'
 const metal=new T.MeshStandardMaterial({roughness:.48,metalness:.46})
 const windowMat=new T.MeshStandardMaterial({roughness:.18,metalness:.5,envMapIntensity:1.23})
 const slab=new T.MeshStandardMaterial({map:tex.centre_concrete||null,roughness:.88})
 slab.userData.cityFinish='masonry'
 const lineMat=new T.MeshStandardMaterial({roughness:.83})
 lineMat.userData.cityFinish='stripe'
 const road=new T.MeshStandardMaterial({map:tex.asphalt_02||null,normalMap:tex.asphalt_02_nor||null,normalScale:new T.Vector2(.46,.46),color:0xd7dce2,roughness:.88,side:T.DoubleSide})
 road.userData.cityFinish='road'
 const sand=new T.MeshStandardMaterial({map:tex.grass_ground||tex.white_plaster_02||null,normalMap:tex.grass_ground_nor||null,roughness:.93,color:0xdbb399,side:T.DoubleSide})
 const stone=new T.MeshStandardMaterial({...boulevardStone(T,mats),color:0x8f908c,side:T.DoubleSide})
 stone.userData.cityFinish='paved'
 const id=(a,b)=>[a,b],white=0xeceae1,iron=0x475256,moss=0x254d3d,orange=0xe39325
 let parent=root,to=lot,angle=siteAngle,ref=ground(203,-332),seed=59991
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function insert(geo,mat,color,near){
  tmp.updateMatrix()
  const key=parent.id+':'+geo.id+':'+mat.id+':'+near
  if(!props.has(key))props.set(key,{geo,mat,parent,near,list:[]})
  props.get(key).list.push([tmp.matrix.clone(),color])
 }
 const offset=(u,v)=>ground(...to(u,v))-ref
 function box(x,z,y,w,d,h,col,mat=solid,rot=0,near=false,geo=unit){
  const [a,b]=to(x,z)
  tmp.position.set(a,ref+y+h/2,b);tmp.scale.set(w,h,d);tmp.rotation.set(0,-angle-rot,0)
  insert(geo,mat,col,near)
 }
 function rod(a,b,width,col,near=false){
  const point=([x,z,y])=>{const [u,v]=to(x,z);return new T.Vector3(u,ref+y,v)}
  const u=point(a),v=point(b),len=u.distanceTo(v)
  tmp.position.lerpVectors(u,v,.5)
  tmp.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.sub(u).normalize())
  tmp.scale.set(width,len,width);insert(pole,metal,col,near)
 }
 function block(x,z,w,d){
  D.blocks.push([[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>to(x+a*w/2,z+b*d/2)),0])
 }
 // Retain the underlying profile while avoiding thin strips between the road
 // and the two aprons. Each surface has its own texture density.
 const sheets=new Map()
 function panel(x,z,w,d,y,m){
  const key=parent.id+':'+m.id
  if(!sheets.has(key))sheets.set(key,{m,parent,p:[],uv:[]})
  const {p,uv}=sheets.get(key),nx=Math.ceil(w/2.5),nz=Math.ceil(d/2.5)
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
   for(const [a,b] of [[0,0],[0,1],[1,0],[1,0],[0,1],[1,1]]){
    const [u,v]=to(x+w*((i+a)/nx-.5),z+d*((j+b)/nz-.5))
    p.push(u,ground(u,v)+y,v)
    uv.push(...(m===stone?stoneUV(u,v):[u/4,-v/4]))
   }
  }
 }
 function sign(x,z,y,w,d,color,label,rev=false){
  const board=document.createElement('canvas');board.width=512;board.height=Math.round(512*d/w)
  const ctx=board.getContext('2d');ctx.fillStyle=color;ctx.fillRect(0,0,board.width,board.height)
  ctx.strokeStyle='white';ctx.lineWidth=5;ctx.strokeRect(7,7,498,board.height-14)
  ctx.font='bold '+Math.round(board.height*.72)+'px Arial';ctx.fillStyle='white';ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.fillText(label,256,board.height*.532,469)
  const map=new T.CanvasTexture(board);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshStandardMaterial({map,roughness:.62}))
  const [a,b]=to(x,z);m.position.set(a,ref+y,b);m.rotation.y=-angle+(rev?Math.PI:0);parent.add(m)
 }
 // Site foundation, skeletal floors and staggered blockwork.
 panel(0,0,45,34,.195,sand)
 box(-2,-4,-.14,27.6,18.5,.67,0xb7b1a1,slab);block(-2,-4,27.6,18.5)
 for(let n=0;n<4;n++){
  const base=.53+3.15*n
  box(-2,-4,base-.235,27.04,18.08,.235,n%2?0xc5c0b6:0xd1cfc7,slab)
  for(let j=0;j<=5;j++)for(const v of [-12.56,-6.96,-1.12,4.56]){
   const u=-14.85+j*5.14
   if(n<3||j<=2){
    box(u,v,base,.477,.47,2.92,0xbfc1b9,slab)
    box(u,v,base+2.62,.75,.75,.3,0xa5a59c,slab)
   }else for(const i of [-1,1])for(const k of [-1,1])box(u+i*.138,v+k*.138,base,.027,.027,1.1+rand()*.44,0x794d39,metal,0,true)
  }
  if(n<3){
   for(const v of [-12.55,4.55])box(-2,v,base+2.62,26.23,.41,.297,0xabab9d,slab)
   box(-7.2,-4,base,3.4,4.16,2.92,0xa29e93,slab)
   for(let k=0;k<16;k++)box(1.82,-5.97+k*.257,base+k*.196875,2.31,.28,.192,0xa8a9a3,slab)
  }
  for(let j=0;j<5;j++){
   const u=-12.28+j*5.14
   if(n<2&&j!==3){
    const brick=n?0xb56142:0xc96b4c
    for(const i of [-1,1])box(u+i*1.86,4.43,base,.92,.24,2.69,brick)
    if(j!==1)box(u,4.43,base,2.8,.24,.925,brick)
    box(u,4.43,base+2.34,2.81,.24,.35,brick)
    for(let t=0;t<9;t++)for(const i of [-1,1])box(u+i*1.87,4.556,base+.27*t,.92,.016,.018,0xdeb28b,solid,0,true)
   }
   if(n>1||j===3)for(const h of [.43,.93])box(u,4.91,base+h,5.15,.067,.139,0xc49457)
   if(n===3)box(u,4.87,base,.092,.084,1.17,0xb88850)
  }
 }
 // Scaffolding bays with cross braces, planks and foot plates.
 for(let i=0;i<=12;i++){
  const u=-15.9+2.27*i
  for(const v of [5.41,6.47]){
   box(u,v,.12,.24,.25,.21,iron)
   rod([u,v,.23],[u,v,10.77],.06,0xb6bbb7)
  }
  if(i===12)continue
  for(let j=0;j<5;j++){
   const h=.41+j*2.04
   box(u+1.135,5.94,h,2.265,.95,.087,j%2?0x948271:0x9f917c)
   for(const y of [.4,.99])rod([u,6.47,h+y],[u+2.27,6.47,h+y],.042,0xb5b6ac)
   if(i%3===0)for(const flip of [0,1])rod([u,6.51,h+flip*2],[u+2.27,6.51,h+2-flip*2],.05,0xbac0c0,true)
  }
 }
 // Lattice tower, trussed boom, counterweights, glazed cab and hook.
 const cx=15.4,cz=-4.8
 box(cx,cz,-.07,4.5,4.5,.93,0x969591,slab);block(cx,cz,4.5,4.5)
 for(const a of [-1,1])for(const b of [-1,1]){
  box(cx+a*.83,cz+b*.83,.78,.142,.142,21.3,orange,metal)
  for(let i=0;i<12;i++){
   const h=.92+1.72*i
   rod([cx+a*.83,cz+b*.83,h],[cx+(a===b?-a:a)*.83,cz+(a===b?b:-b)*.83,h+1.72],.079,orange)
   if(a===1)rod([cx-.83,cz+b*.83,h],[cx+.83,cz+b*.83,h],.076,orange)
   if(b===1)rod([cx+a*.83,cz-.83,h],[cx+a*.83,cz+.83,h],.076,orange)
  }
 }
 box(cx,cz,21.55,3,2.86,.62,0xce711b,metal)
 box(cx-1.09,cz+1.55,21.97,1.55,1.19,1.81,0x4d6771,windowMat)
 for(const y of [21.96,23.76])box(cx-1.09,cz+1.55,y,1.72,1.35,.14,orange)
 for(const i of [-1,1]){
  rod([-20,cz+.58*i,22.2],[27,cz+.58*i,22.2],.13,orange)
  rod([cx+i*.97,cz,22.25],[cx,cz,27.27],.15,orange)
  rod([cx,cz,27.27],[i>0?26.5:-13,cz,23.4],.068,iron)
  for(let j=0;j<31;j++){
   const x=-20+1.51*j
   for(let n=0;n<2;n++)rod([x+n*1.51,cz+i*.58,22.2],[x+.755,cz,23.44],.062,orange)
  }
 }
 rod([-20,cz,23.44],[27,cz,23.44],.128,orange)
 for(let i=0;i<6;i++)box(23.5+i*.51,cz,20.58,.48,1.97,2.16,0x818487,slab)
 box(-9.5,cz,21.74,1.4,1.71,.36,iron)
 for(const i of [-1,1])rod([-9.5+i*.3,cz,21.9],[-9.5+i*.14,cz,14.76],.039,iron)
 box(-9.5,cz,14.13,.55,.29,.76,orange)
 // Corrugated hoarding with an open service gate, cabin and masonry pallets.
 for(const a of [-1,1]){
  for(let j=0;j<20;j++){
   const x=-21.375+j*2.25
   if(a===1&&j>=14&&j<=16)continue
   const v=16.9*a,h=offset(x,v)+.15
   box(x,v,h,2.25,.09,2.02,j%5?0xc3c7c6:0x476173,metal);block(x,v,2.24,.115)
   box(x-1.074,v,h,.087,.179,2.13,iron,metal)
   for(let k=1;k<=11;k++)box(x-1.12+k*.188,v+a*.054,h,.047,.044,2.02,j%5?0xb3b9b9:0x40596b,metal,0,true)
   if(a===1&&j%5===0)for(let n=0;n<5;n++)box(x-.92+n*.38,v+.093,h+.83,.24,.035,.23,n%2?white:0xe84524)
  }
  for(let j=0;j<15;j++){
   const v=-15.75+2.25*j,h=offset(a*22.4,v)+.14
   box(a*22.4,v,h,.08,2.249,2.08,0x85939b,metal)
   box(a*22.4,v-1.1,h,.18,.09,2.13,iron)
  }
  block(a*22.4,0,.12,33.8)
 }
 sign(3.3,17.04,1.58,4.93,.77,'#233e52','GRADILIŠTE')
 sign(-12.5,17.04,1.44,3.54,.74,'#ad2b18','ZABRANJEN ULAZ')
 box(-16.38,11.5,.27,6,2.7,2.49,0x466285,metal);block(-16.38,11.5,6,2.7)
 box(-16.38,11.5,2.76,6.13,2.91,.13,0xe2dfd5)
 for(let j=0;j<29;j++)box(-19.24+j*.203,12.86,.34,.044,.058,2.34,0x314766,metal,0,true)
 for(const x of [-18,-16]){
  box(x,12.89,1.24,1.33,.116,1.1,white);box(x,12.96,1.3,1.21,.03,.97,0x182d42,windowMat)
  box(x,13,1.27,.043,.044,1.04,white)
 }
 box(-14.22,12.91,.38,.94,.094,2.17,white)
 for(let i=0;i<5;i++)for(let j=0;j<2;j++){
  const u=i*1.56-9,v=9+2*j,h=offset(u,v)+.18
  box(u,v,h,1.31,1.28,.18,0x946b49)
  for(let k=0;k<(j?4:6);k++){
   box(u,v,h+.18+.19*k,1.19,1.15,.177,k%3?0xc05b39:0xbb6036)
   for(const e of [-1,1])box(u+e*.35,v,h+.17+.19*k,.036,1.18,.19,0xece2bd,solid,0,true)
  }
 }
 block(-5.86,10,7.45,3.23)
 // Reflective gate posts, stacked conduit on two timber bearers.
 for(const x of [9.17,15.56]){
  const h=offset(x,16.82)+.152
  for(let k=0;k<7;k++)box(x,16.82,h+k*.306,.249,.25,.307,k%2?white:0xae3120,metal)
  box(x,16.82,h+2.14,.297,.286,.106,iron)
  box(x,16.82,h+2.24,.17,.17,.173,0xf9920f)
  block(x,16.82,.28,.28)
  for(let i=0;i<3;i++){
   const v=15.54-i*1.31,y=offset(x,v)+.166
   box(x,v,y,.382,.376,.054,iron)
   for(let k=0;k<7;k++)box(x,v,y+.054+k*.074,.283-k*.034,.283-k*.034,.075,k===2||k===5?white:0xe45720,solid,0,true)
  }
 }
 for(const x of [-8.51,-5.5])box(x,14.2,.18,.17,1.44,.143,0x9d7754)
 for(let i=0;i<5;i++)for(let j=0;j<5-i;j++){
  const v=13.751+(j+i*.5)*.213,h=.432+.186*i
  rod([-9.4,v,h],[-4.62,v,h],.199,0x65717b,true)
  rod([-4.62,v,h],[-4.61,v,h],.153,0x25272a,true)
 }
 block(-7,14.2,4.9,1.36)
 // A tracked excavator with a two-link boom and hydraulic rams.
 const charcoal=0x2c3031
 for(const q of [-1,1]){
  box(16.1,9.1+q*.99,.27,4.32,.56,.69,charcoal)
  for(let j=0;j<8;j++)box(14.26+j*.52,9.1+q*1.274,.415,.37,.085,.38,0x505350,metal,0,true)
  for(let j=0;j<16;j++)box(14.15+j*.26,9.1+q*.99,.25,.135,.58,.73,0x43413d)
 }
 block(16.1,9.1,4.6,2.8)
 box(16.35,9.1,.96,4,2.48,.77,orange)
 box(17.94,9.1,1.71,1.24,2.48,.59,orange)
 box(15.72,9.84,1.68,1.94,1.1,1.5,0x385261,windowMat)
 box(15.72,9.84,3.18,2,1.16,.16,charcoal)
 for(const dx of [-.92,.04,.92])box(15.72+dx,10.39,1.7,.086,.1,1.55,charcoal)
 for(const [a,b,z,t,c] of [[[15.4,1.6],[12.5,4.84],8.76,.55,orange],[[12.5,4.84],[10.34,4.35],8.76,.5,orange],[[10.34,4.35],[9.66,.92],8.76,.44,orange],[[14.23,1.79],[12.35,4.31],9.02,.13,0xb7b9b8],[[12.52,5.15],[10.01,4.66],8.76,.16,iron]]){
  rod([a[0],z,a[1]],[b[0],z,b[1]],t,c)
 }
 box(9.66,8.76,.31,1.04,1.3,.77,iron);block(9.66,8.76,1.04,1.3)
 // School access on Meše Selimovića, including the teal fabric-covered hall.
 to=id;angle=0;parent=parking;ref=ground(231,-110)
 panel(231,-109,23,51,.184,stone)
 const shell=(end,top)=>{const p=[],uv=[],indices=[]
  const point=(x,y,z,u,v)=>{p.push(x,ref+y,z);uv.push(u,v)}
  for(let j=0;j<=32;j++){
   const t=j*Math.PI/32,x=231-10.91*Math.cos(t),y=3.6+9.47*Math.sin(t)
   if(top){
    for(let i=0;i<=48;i++){
     const bulge=.095*Math.sin((i%3)/3*Math.PI)
     point(x-Math.cos(t)*bulge,y+Math.sin(t)*bulge,-132.55+i,-t*2,i/3)
     if(i&&j){
      const a=j*49+i;indices.push(a-50,a-49,a,a-50,a,a-1)
     }
    }
   }else{
    for(const h of [.18,y])point(x,h,end,x/4,h/4)
    const a=j*2;if(j)indices.push(a-2,a-1,a,a,a-1,a+1)
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices);g.computeVertexNormals()
  const mat=new T.MeshStandardMaterial({color:top?0x278181:0x166f72,roughness:.53,side:T.DoubleSide,normalMap:tex.white_plaster_02_nor||null,normalScale:new T.Vector2(.122,.122)})
  const mesh=new T.Mesh(g,mat)
  mesh.name='Balon sala / '+(top?'krov':end);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh)
 }
 shell(0,true);shell(-132.55,false);shell(-84.55,false)
 block(231,-108.55,21.83,48)
 for(const a of [-1,1]){
  box(231+10.91*a,-108.55,-.14,.139,48,3.77,0x206f6e)
  box(231+10.91*a,-108.55,3.55,.2,48,.117,0x284441,metal)
  for(let j=0;j<17;j++)box(231+10.99*a,-132.55+j*3,.24,.052,.065,3.32,0x335759,metal,0,true)
 }
 box(231,-83.76,.13,4.06,1.79,2.94,0xe0daca);block(231,-83.76,4.06,1.68)
 box(231,-82.84,.34,2.37,.09,2.48,0x274744)
 for(const i of [-1,1])box(231+i*.586,-82.76,1.42,1.04,.095,1.28,0x567587,windowMat)
 sign(231,-82.71,3.31,3.99,.64,'#185259','BALON SALA')
 // Picket fence in shallow arcs between concrete piers. Follow the street.
 for(let i=0;i<14;i++){
  const x=202.5+i*3.1,z=-130.3-.176*(x-202.5),h=offset(x,z)
  if(i<2)continue
  box(x,z,h,.231,.239,1.94,0xb6aa92,slab)
  box(x,z,h+1.94,.31,.31,.092,0x8d8676)
  if(i===13)break
  for(const t of [.55,1.48])box(x+1.55,z-.273,h+t,3.16,.064,.054,moss,metal,-.174)
  for(let j=1;j<=16;j++){
   const u=j/17
   box(x+u*3.1,z-.546*u,h+.17,.039,.04,1.54+.31*Math.sin(Math.PI*u),moss,metal)
  }
  for(let k=0;k<3;k++)block(x+.51+k,z-.273-.176*(k-1),1.02,.19)
 }
 // Asphalt to either side of the hall, open drives meet the existing street.
 panel(216.1,-106.4,6.32,49.4,.154,road)
 panel(209.2,-118.5,7.48,23,.155,road)
 for(let i=0;i<10;i++){
  const z=-126+i*3.64
  if(i===5||i===7)continue
  cars.push([215.92,z,Math.PI/2])
 }
 panel(268.97,-111.23,49.26,56.5,.154,road)
 for(const x of [249.11,268,284.55])panel(x,-141,4.56,3.36,.149,road)
 // Three circulation aisles. Leave the southern end free for through manoeuvres.
 const rows=[[246.95,18],[252.42,18],[260.32,19],[273.42,19],[278.91,19],[290.52,19]]
 const stripes=[]
 for(const [j,[start,n]] of rows.entries()){
  for(let i=0;i<=n;i++){
   const z=-136.3+i*2.46,x=start,h=offset(x,z)+.166
   box(x,z,h,4.64,.092,.016,white,lineMat)
   if(i===n)continue
   stripes.push([x,z+1.23])
   if(rand()<.44&&!(x<266&&Math.abs(x-249.45-(z+143)*.203)<4)&&!(i<2&&x===260.32))cars.push([x,z+1.23,(j%2?1:-1)*Math.PI*.5+.048*(rand()-.5)])
  }
 }
 const fenceZ=-138.9
 for(let j=0;j<20;j++){
  const x=245+j*2.47,h=offset(x,fenceZ)+.11
  if(Math.min(...[249,268,285].map(u=>Math.abs(u-x)))<2.7)continue
  box(x,fenceZ,h,.08,.08,1.14,moss,metal)
  for(let k=0;k<3;k++)box(x,fenceZ,h+.32+k*.32,2.45,.032,.048,moss,metal)
 }
 box(263,-136,.054,2.95,3.12,2.77,0xd6d4c4);block(263,-136,2.95,3.12)
 box(263,-136,2.82,3.41,3.58,.184,0x355749)
 box(263,-137.58,1.18,2.6,.068,1.33,0x41595c,windowMat)
 for(const x of [246.12,281.75]){
  const h=offset(x,-138.66)+.16
  box(x,-138.66,h,.079,.079,2.75,iron,metal)
  sign(x,-138.74,h+2.36,.77,.85,'#1c5192','P',true)
 }
 for(const x of [252.33,271.46]){
  box(x,-138,.14,.51,.54,1.29,0x33443c,metal)
  box(x,-138,1.42,.4,.32,.33,orange)
  rod([x,-138,1.58],[x-.5,-138,5.74],.09,white)
  for(let i=0;i<5;i++)box(x-.1*i,-138,1.8+.81*i,.103,.108,.24,0xd84b34)
 }
 // Field strips, alternating barley, turned soil and rows of young crops.
 parent=crops;ref=ground(321,-78)
 const soil=new T.MeshStandardMaterial({color:0x856442,roughness:1,normalMap:tex.grass_ground_nor||null,side:T.DoubleSide})
 const wheat=new T.MeshStandardMaterial({color:0xbda75d,roughness:.96,side:T.DoubleSide})
 const plant=new T.MeshStandardMaterial({color:0x75863f,roughness:.97,side:T.DoubleSide})
 for(const [x,z,w,d,n] of [[286,-62,65,35,1],[353,-62,63,35,2],[353,-92,61,21,0],[353,-121,61,30,1]]){
  panel(x,z,w,d,.084,[soil,wheat,plant][n])
  for(let j=.45;j<d;j+=n===1?.56:.78){
   for(let u=1;u<w-1;u+=2){
    const h=offset(x+u-w*.5,z+j-d*.5)
    const tone=rand()>.42
    box(x+u-w*.5,z+j-d*.5,h+.036,2.01,n===1?.51:.34,.125+rand()*.15,
      n===0?(tone?0x6d543c:0x826347):n===1?(tone?0xb8a25b:0xc0af62):(tone?0x617237:0x526b31),solid,0,true)
   }
  }
 }
 for(const {m,parent,p,uv} of sheets.values()){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.computeVertexNormals()
  const mesh=new T.Mesh(g,m);mesh.receiveShadow=true;parent.add(mesh)
 }
 for(const {geo,mat,parent,near,list} of props.values()){
  const m=new T.InstancedMesh(geo,mat,list.length)
  list.forEach(([M,c],i)=>{m.setMatrixAt(i,M);m.setColorAt(i,new T.Color(c))})
  m.castShadow=parent!==crops&&mat!==lineMat;m.receiveShadow=true;parent.add(m)
  if(near)extras.push([parent,m])
 }
 const places=[
  ['Gradilište · Oslobođenja',187.3,-297.4,.486,.192],
  ['Balon sala · Gimnazija',211.8,-140.4,2.04,.154],
  ['Parking · Srednjoškolski centar',267.87,-139.42,3.12,-.045],
  ['Njive · Meše Selimovića',286,-83.7,2.17,-.115]
 ]
 function tick(x,z,alt){
  const p=Math.hypot(x-203,z+332),s=Math.hypot(x-235,z+111)
  root.visible=p<685+alt;parking.visible=s<620+alt;crops.visible=s<730+alt
  for(const [owner,m] of extras)m.visible=(owner===root?p:s)<172&&alt<133
 }
 const height=(x,z)=>yard(x,z)?.195:court(x,z)?(x>219.5&&x<242.5?.184:.154):0
 return {places,tick,cars,stalls:stripes,paved:(x,z)=>height(x,z)>0,height,excludes:(x,z)=>yard(x,z)||court(x,z)||field(x,z)}
}
