// Architectural details for the tiled city. Distances are metres in survey space.
import {point} from './alije-data.js'
import {SQUARE,booths,HIGH} from './konjuh-square.js'
import {courtMesh,pathMesh,sites} from './place-layout.js'
const {cos,sin,hypot,atan2,PI,max,min,abs}=Math
const line=(x,z,a)=>({x,z,a,at:(u,v)=>[x+cos(a)*u-sin(a)*v,z+sin(a)*u+cos(a)*v]})
const along=([x,z],[a,b])=>line(x,z,atan2(b-z,a-x))
const steel=0x485052,light=0xd9d7cd,alum=0x939997,shadow=0x272e32,glass=0x536976,oak=0x906044
const shared=new WeakMap(),mounted=new WeakMap()
export {line as placeFrame,batch as placeBatch}
function batch(city,parent,name){
 const {T,ground}=city,group=new T.Group(),o=new T.Object3D(),color=new T.Color()
 group.name=name;group.userData.live='dopuna izvan gradskih pločica'
 const parts=[],posts=[]
 function box(F,u,y,v,w,h,d,tone,roll=0,round=false){
  const [x,z]=F.at(u,v)
  o.position.set(x,y,z);o.rotation.set(0,-F.a,roll,'YXZ');o.scale.set(w,h,d)
  o.updateMatrix();(round?posts:parts).push([o.matrix.clone(),tone])
 }
 function rail(F,u,y,v,U,Y,thick,col=steel){
  box(F,(u+U)*.5,(y+Y)*.5,v,hypot(U-u,Y-y),thick,thick,col,atan2(Y-y,U-u))
 }
 function grade(F,u,v){return ground(...F.at(u,v))}
 function label(F,u,y,v,w,h,words,bg,fg,face=1){
  if(typeof document==='undefined')return
  const c=document.createElement('canvas')
  c.width=512;c.height=Math.round(max(48,min(384,512*h/w)))
  const pen=c.getContext('2d')
  pen.fillStyle=bg;pen.fillRect(0,0,c.width,c.height)
  pen.fillStyle=fg;pen.textAlign='center';pen.textBaseline='middle'
  const rows=words.split('|')
  rows.forEach((row,i)=>{
   pen.font='bold '+Math.round(c.height/(rows.length+.5))+'px Arial'
   pen.fillText(row,256,c.height*(i+.53)/rows.length,480)
  })
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const p=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map,roughness:.56}))
  const [x,z]=F.at(u,v)
  p.name=words;p.position.set(x,y,z);p.rotation.y=-F.a+(face<0?PI:0);group.add(p)
 }
 function finish(){
  if(!shared.has(city))shared.set(city,{cube:new T.BoxGeometry(),pipe:new T.CylinderGeometry(.5,.5,1,10),mat:new T.MeshStandardMaterial({roughness:.67,metalness:.12})})
  const {cube,pipe,mat}=shared.get(city)
  for(const [list,geom] of [[parts,cube],[posts,pipe]])if(list.length){
   const inst=new T.InstancedMesh(geom,mat,list.length)
   inst.name=name+(geom===pipe?' / cijevi':' / elementi')
   list.forEach(([m,c],i)=>{inst.setMatrixAt(i,m);inst.setColorAt(i,color.setHex(c))})
   inst.castShadow=inst.receiveShadow=true;inst.computeBoundingSphere();group.add(inst)
  }
  parent.add(group)
 }
 return {box,rail,label,grade,group,finish}
}

// Continuous paths, clipped at the water and sports surfaces before triangulation.
function park({T,ground,tex},parent){
 const {coords,faces,rings}=pathMesh,pos=[],uv=[],col=[],ix=faces.slice()
 const offset=.323
 const P=coords.map(([a,b])=>[a/100,b/100-600])
 const put=(x,z,lift,r,g,b)=>{
  const i=pos.length/3
  pos.push(x,ground(x,z)+lift,z);uv.push(x/2.2,z/2.2);col.push(r,g,b)
  return i
 }
 const map=tex?.paver_grey||tex?.asphalt_02
 for(const [x,z] of P){
  const tint=(map?1.04:.49)+.024*sin(x*.57+z*.34)+.019*sin(x*1.4-z*.95)
  put(x,z,offset,tint,tint*.962,tint*.91)
 }
 for(const ring of rings){
  // A mitred, dropped outside face. Keep both access paths flush.
  const n=ring.length-1
  const tangent=(i,j)=>{
   const [x,z]=P[ring[(n+i)%n]],[u,v]=P[ring[(n+j)%n]],l=hypot(u-x,v-z)
   return [(u-x)/l,(v-z)/l]
  }
  const border=[]
  for(let i=0;i<n;i++){
   const [x,z]=P[ring[i]],[a,b]=tangent(i-1,i),[c,d]=tangent(i,i+1)
   const w=.095/max(.72,1+a*c+b*d),u=x-(b+d)*w,v=z+(a+c)*w
   const access=hypot(x+19,z+566.4)<1.65||hypot(x+33.4,z+626.4)<2
   const h=offset+(access?0:.019)
   border.push([put(x,z,offset,.61,.58,.52),put(u,v,h,.78,.75,.68),put(u,v,.151,.4,.38,.35)])
  }
  for(let i=0;i<n;i++){
   const [a,b,c]=border[i],[d,e,f]=border[(i+1)%n]
   ix.push(a,b,d,b,e,d,b,c,e,c,f,e)
  }
 }
 const geo=new T.BufferGeometry()
 for(const [key,v,n] of [['position',pos,3],['uv',uv,2],['color',col,3]])geo.setAttribute(key,new T.Float32BufferAttribute(v,n))
 geo.setIndex(ix);geo.computeVertexNormals();geo.computeBoundingSphere()
 const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({map:map||null,vertexColors:true,side:T.DoubleSide,roughness:.94}))
 mesh.name='Park Konjuh · staze i rubnjaci';mesh.receiveShadow=true;parent.add(mesh)
}

function hotel(city,parent){
 const b=batch(city,parent,'Hotel Konjuh · park i gradilište')
 const H=line(20.5,-552,atan2(-21.37,48.32)),W=line(...H.at(4,10.71),H.a-.33)
 const y=city.ground(H.x,H.z)
 const box=(u,h,v,w,t,d,c)=>b.box(H,u,y+h,v,w,t,d,c)
 // Recessed lobby on the park side. The old shell already supplies the columns.
 for(let i=0;i<10;i++){
  const u=-24.99+i*1.58
  box(u,1.98,-21.134,1.51,3.58,.074,i===4||i===5?0x332d26:0x3d4547)
  box(u-.773,2,-21.186,.062,3.8,.087,0x645a50)
  box(u,3.1,-21.198,1.54,.08,.08,alum)
  if(i===4||i===5){
   box(u+(i===4?.61:-.61),1.45,-21.257,.045,.65,.071,alum)
  }else{
   box(u,.52,-21.186,1.53,.74,.095,0x785a51)
   box(u,.91,-21.244,1.55,.095,.18,0xb9b3a5)
  }
 }
 for(const v of [-22.72,-11.48]){
  box(-17.825,14.435,v,19.19,.135,.35,0x767674)
  for(const u of [-26.85,-8.77]){
   b.box(H,u,y+7.29,v+(v< -15?-.135:.135),.137,14.3,.137,0x85857e,0,true)
   for(let i=1;i<7;i++)box(u,2.05*i,v,.25,.065,.42,steel)
  }
 }
 // The front and rear walls remain open at the original room windows.
 for(let i=0;i<9;i++){
  const u=-26.45+i*2.16
  box(u,13.82,-17.1,.066,.098,10.42,0x807e76)
  box(u+.33,13.794,-17.1,.57,.031,10.26,0xbebbb0)
 }
 for(const u of [-26.99,-8.63])box(u,14.445,-17.1,.32,.25,11.58,0x898983)
 // Shuttering seams, parapets and infill at the park end of the raw extension.
 const wing=(a,h,d,w,t,l,c)=>b.box(W,a,h+y,-d,w,t,l,c)
 for(const d of [1.12,15.58]){
  wing(13.1,7.92,d,35.42,.28,.21,0xaaa9a0)
  wing(13.1,8.07,d,35.54,.038,.26,0x777a76)
 }
 for(let j=0;j<8;j++){
  const u=-4.25+j*4.96
  wing(u,7.808,8.1,.061,.062,14.73,0x77736a)
  wing(u,3.92,16.03,.38,7.81,.22,0xaba89e)
  if(j===7)continue
  wing(u+2.47,4.55,16.05,4.63,.36,.24,0x918d84)
  wing(u+2.47,1,16.14,4.52,1.79,.27,0xab7761)
  for(let k=0;k<5;k++)wing(u+2.47,.37+k*.32,16.28,4.49,.022,.025,0xcda58b)
 }
 for(let j=0;j<5;j++){
  const u=-7.1+j*4.18
  wing(u,1.08,-6.18,.12,2.21,.11,steel)
  wing(u,1.48,-6.27,1.36,.84,.047,0xdbd4c5)
  if(!j)b.label(W,u,y+1.48,6.301,1.32,.79,'GRADILIŠTE|ZABRANJEN PRISTUP','#eedb8f','#322e24')
  else for(let i=0;i<4;i++)wing(u-.43+i*.289,1.48,-6.308,.12,.6,.046,i%2?0x8c4635:0x424b50)
 }
 // Temporary steel access scaffold anchored at the blank end wall.
 for(const v of [-21.69,-19.08,-16.47,-13.86]){
  const top=y+10.75,low=b.grade(H,-28.1,v)
  for(const u of [-27.49,-28.68])b.box(H,u,(top+low)*.5,v,.078,top-low,.078,0x71706c,0,true)
 }
 const F=line(...H.at(-28.69,-21.69),H.a+PI/2)
 for(let j=0;j<5;j++){
  const h=y+.35+2.04*j
  b.box(F,3.915,h,-.61,7.9,.087,1.29,j%2?0x9c8c70:0x938671)
  for(let i=0;i<3;i++){
   const u=i*2.61
   b.rail(F,u,h,.016,u+2.61,h+1.96,.061,0x7a7975)
   b.rail(F,u,h+1.96,.016,u+2.61,h,.061,0x8f908a)
  }
  b.box(F,3.915,h+1.04,.02,7.9,.056,.056,0x8d7953)
 }
 b.finish()
}


function school(city,parent){
 const b=batch(city,parent,'Druga osnovna škola · prilaz, rampa i fasada')
 const f=along([313.38,233.5],[331.79,259.55]),L=hypot(18.41,26.05)+.28,mid=L/2-.14
 const corners=city.D?.blocks?.find(row=>row[1]===238690823)?.[0]||[f.at(0,0),f.at(L,0)]
 const y=max(...corners.map(p=>city.ground(...p)))+.12
 const box=(u,h,v,w,t,d,c)=>b.box(f,mid+u,y+h,v,w,t,d,c)
 // Keep the three storeys, paired frame lines and existing clear centre door.
 const cream=0xe2dcd0,red=0x883e37
 for(let i=0;i<9;i++){
  const u=(i-4)*L/9
  for(let k=0;k<3;k++){
   if(!k&&i===4)continue
   const h=1.3+3.2*k
   for(const e of [-1,1]){
    box(u+e*1.100,h+.867,.189,.09,1.91,.117,cream)
    // Pleated window curtains sit inside the reveal.
    const w=(i+k*2)%4===0 ? .447 : .214
    for(let j=0;j<4;j++){
     const x=u+e*(.99-w*(j+.5)/4)
     box(x,h+.844,.068+j%2*.012,w*.26,1.62,.016,k===1&&i%3!==1?(j%2?red:0xb35950):(j%2?0xd8cebb:0xc1b59f))
    }
   }
   box(u,h+1.785,.192,2.314,.084,.137,cream)
   box(u,h-.077,.253,2.37,.085,.315,0xbcb7ad)
  }
 }
 for(const k of [3.55,6.75,9.98]){
  const w=k===3.55?(L-7.3)*.5:L
  for(const u of k===3.55?[-(L-w)/2,(L-w)/2]:[0]){
   box(u,k,.192,w,.19,.127,0xf0ede4)
   box(u,k-.118,.195,w,.045,.132,0xb9ad98)
  }
 }
 for(const u of [-15.65,15.65]){
  b.box(f,mid+u,y+5.11,.324,.133,10.35,.133,alum,0,true)
  for(const h of [.75,3.35,6.55,9.75])box(u,h,.246,.197,.07,.25,steel)
 }
 // Canopy ends, glazing bars and the school's outdoor notice cabinet.
 box(0,3.058,2.899,5.61,.29,.136,0x494e4c)
 for(const u of [-2.69,2.69])box(u,3.064,1.52,.12,.31,2.74,0x595e5b)
 for(let i=0;i<11;i++)box((i-5)*.47,2.942,1.51,.033,.056,2.53,alum)
 for(const u of [-.09,.09])box(u,1.229,.268,.052,.568,.09,steel)
 box(1.804,1.682,.259,.97,1.332,.14,0x36484e)
 box(1.804,1.682,.339,.87,1.25,.038,0x91603c)
 for(const u of [1.606,2.002])for(const h of [1.27,1.68,2.09])box(u,h,.367,.34,.382,.017,h===1.68?0xcbcac3:0xe6dec4)
 // Entrance ramp on the left of the front steps. Meet the current paved grade.
 const U=mid-7.5,V=mid-2.34,start=b.grade(f,U,1.735)+.061,end=y-.009
 const target=max(end,start+.02),angle=atan2(target-start,V-U)
 b.box(f,(U+V)/2,(start+target)*.5-.06,1.735,hypot(V-U,target-start),.123,1.562,0xbdb6a5,angle)
 for(const v of [1.02,2.45]){
  for(let j=0;j<5;j++){
   const t=j/4
   b.box(f,U+t*(V-U),start+t*(target-start)+.448,v,.057,.91,.057,steel,0,true)
  }
  for(const h of [.54,.917])b.rail(f,U,start+h,v,V,target+h,.054,0x748080)
 }
 for(const u of [-2.28,2.28]){
  for(const v of [2.68,3.49])box(u,.396,v,.056,.869,.056,alum)
  box(u,.84,3.085,.059,.054,.874,steel)
 }
 b.finish()
}

function media(city,parent){
 const b=batch(city,parent,'Media Sky · Druga ulica')
 const p=(m,d)=>{const {x,z}=point(m,d);return [x,z]}
 // The street generator winds this shop from the south towards the north.
 const F=along(p(750,7),p(728,7)),y=max(city.ground(...F.at(11,0)),...[[728,7],[728,22],[750,7],[750,22]].map(([m,d])=>city.ground(...p(m,d))-1.1))+.35
 const box=(u,h,v,w,t,d,c)=>b.box(F,u,y+h,v,w,t,d,c)
 const blue=0x164986,brown=0x9c5f3e
 const start=.25+21.5*10/19,span=21.5*9/19,mid=start+span/2
 for(const u of [start+.12,start+span-.12]){
  box(u,1.78,.212,.24,3.64,.37,blue)
  box(u,1.33,.405,.108,2.68,.044,alum)
 }
 box(mid,3.517,.205,span,.152,.52,blue)
 box(mid,2.493,.24,span,.119,.62,0x1c3855)
 box(mid,3.018,.158,span-.044,.982,.267,blue)
 b.label(F,mid,3.025,.309,span-.4,.827,'MEDIA SKY','#174d92','#f6fbff')
 // Screen-printed bands on either side leave the shop entrance open.
 for(const [u,w] of [[start+1.47,2.33],[start+span-1.53,2.39]]){
  box(u,.86,.14,w,.282,.033,blue)
  for(let i=0;i<3;i++)box(u,.603-i*.057,.14,w,.032,.025,i?0x9dbcd6:0xf1f0da)
 }
 for(const h of [3.64,6.43,9.23,12.03,14.87]){
  box(11,h,.107,22.04,.233,.244,brown)
  box(11,h-.14,.125,22,.055,.225,0x472c26)
 }
 for(let i=0;i<=7;i++)box(.1+i*21.8/7,9.22,.075,.102,11.09,.217,steel)
 b.finish()
}

function bm(city,parent){
 const b=batch(city,parent,'BM Centar · zatvaranje hale i servisni prilaz')
 const f=along([475.1,-120.4],[481,-106.9]),y=min(...[2,13,25].map(u=>b.grade(f,u,.4)))+.15
 const box=(u,h,v,w,t,d,c)=>b.box(f,u,y+h,v,w,t,d,c)
 // The gable in m18-strip starts at 6.2 m. Its lower wall and the
 // link to the glass block were absent. Close both from below grade.
 const burgundy=0x762834,charcoal=0x34393d
 box(14.65,2.72,-23.123,28.71,7.08,.239,burgundy)
 box(2.76,5.36,-18.53,.328,12.47,9.23,charcoal)
 box(7.77,11.296,-18.36,10.35,.11,9.49,0x56595c)
 box(7.77,11.35,-23,10.44,.52,.19,charcoal)
 box(1.46,.47,-22.973,2.33,1.43,.161,0xa69c92)
 for(let i=0;i<11;i++)box(.35+i*.214,3.73,-22.98,.035,5.15,.072,0x8c3d48)
 // Ribbed composite skin, slim plinths and return trim on the roadside wall.
 for(let i=0;i<15;i++)box(2.541,6.06,-.51-i*1.577,.114,11.76,.042,steel)
 for(let r=0;r<4;r++)box(2.527,2.77+2.62*r,-11.66,.136,.045,22.64,shadow)
 box(2.518,.15,-11.66,.235,.89,22.68,0xa19f98)
 box(2.51,11.985,-7.26,.234,.143,13.96,0x8b3940)
 box(2.51,11.61,-18.58,.234,.14,8.74,0x87333b)
 for(const v of [-1,-13.26]){
  b.box(f,2.39,y+5.99,v,.139,11.93,.139,alum,0,true)
  for(let j=0;j<5;j++)box(2.413,.89+2.27*j,v,.256,.054,.214,steel)
 }
 for(const v of [-3.2,-5.4,-7.6,-9.8]){
  box(2.444,8.27,v,.24,1.26,1.971,0x24282b)
  box(2.317,8.27,v,.062,1.12,1.808,glass)
  box(2.271,8.27,v,.077,1.116,.065,alum)
  box(2.275,7.617,v,.31,.087,2,alum)
 }
 // A loading gate in the return, perpendicular to the road.
 box(2.43,2.19,-18,.255,4.29,4.498,0x1c2124)
 box(2.269,2.122,-18,.106,4.1,4.176,0x7b8284)
 for(let j=0;j<9;j++)box(2.184,.408+j*.448,-18,.089,.044,4.148,steel)
 for(let j=0;j<3;j++)box(2.176,2.862,-16.817-j*1.183,.101,.27,.89,shadow)
 box(1.748,4.474,-18,1.819,.143,4.88,0x892d34)
 // A graded apron fills the grass seam up to the gable without protruding into M18.
 for(let j=0;j<11;j++){
  const v=-1.347-j*2.02,h=b.grade(f,-.873,v)+.166
  b.box(f,-.87,h-.155,v,6.506,.311,2.021,j%2?0x94918b:0x918f88)
  b.box(f,-4.122,h-.111,v,.146,.282,2.015,0xb5b2a9)
  if(j>6)for(const e of [-1,1])b.box(f,-1.12+e*1.79,h+.007,v,.078,.018,1.985,0xd9c689)
 }
 for(let j=0;j<5;j++){
  const v=-23.54-j*7.52
  box(.222,3.106,v,.216,6.176,.203,0x6f4848)
  box(.13,5.95,v,.135,.334,.335,steel)
  b.box(f,.074,y+2.99,v,.098,5.86,.098,alum,0,true)
 }
 for(let j=0;j<42;j++){
  const v=-23.417-j*.744
  box(.253,3.57,v,.128,5.45,.047,0x973e49)
 }
 box(.223,.201,-38.678,.174,1.45,31.22,0xadaba5)
 box(.122,6.16,-38.678,.247,.194,31.41,0x994348)
 b.finish()
}

function factories(city,parent){
 const {T,ground,tex}=city
 const vertices=[],uv=[],indices=[],tint=[],midpoint=new Map()
 const points=courtMesh.coords.map(([x,z])=>[1900+x/100,1000+z/100])
 function midway(i,j){
  const key=min(i,j)*65536+max(i,j)
  if(!midpoint.has(key)){
   const [x,z]=points[i],[X,Z]=points[j]
   midpoint.set(key,points.push([(x+X)/2,(z+Z)/2])-1)
  }
  return midpoint.get(key)
 }
 function triangle(i,j,k){
  const [x,z]=points[i],[a,b]=points[j],[u,v]=points[k]
  const L=(x-a)**2+(z-b)**2,M=(a-u)**2+(b-v)**2,N=(u-x)**2+(v-z)**2
  if(max(L,M,N)>94){
   if(M>=L&&M>=N)[i,j,k]=[j,k,i]
   else if(N>=L)[i,j,k]=[k,i,j]
   const q=midway(i,j)
   triangle(i,q,k);triangle(q,j,k);return
  }
  if((a-x)*(v-z)>(b-z)*(u-x))[j,k]=[k,j]
  indices.push(i,j,k)
 }
 const f=courtMesh.faces
 for(let i=0;i<f.length;i+=3)triangle(f[i],f[i+1],f[i+2])
 const map=tex?.asphalt_02
 for(const [x,z] of points){
  vertices.push(x,ground(x,z)+.13,z)
  uv.push(x/6,z/6)
  const q=(map ? .89 : .34)+.017*sin(.19*x-.21*z)+.034*sin(.34*x+.16*z)
  tint.push(q,q*.98,q*.95)
 }
 const g=new T.BufferGeometry()
 for(const [k,array,n] of [['position',vertices,3],['uv',uv,2],['color',tint,3]])g.setAttribute(k,new T.Float32BufferAttribute(array,n))
 g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere()
 const court=new T.Mesh(g,new T.MeshStandardMaterial({map:map||null,vertexColors:true,roughness:.87}))
 court.name='Ciljuge · servisna dvorišta';court.receiveShadow=true;parent.add(court)
 // Surveyed hall edges in release coordinates. The two street-facing walls already
 // have doors. Keep those clear, add service equipment high on the bays.
 for(const [id,poly,front,side,base,h] of sites){
  const b=batch(city,parent,'Ciljuge · hala '+id)
  for(let i=0;i<4;i++){
   const A=poly[i],B=poly[(i+1)%4],F=along(B,A),L=hypot(B[0]-A[0],B[1]-A[1])
   const box=(u,y,v,w,t,d,c)=>b.box(F,u,base+y,v,w,t,d,c)
   const count=max(1,Math.floor(L/9.5)),step=L/count
   const trim=[0x57706f,0x5c6770,0x884e42,0x545e61][id%4]
   box(L/2,h+.008,.129,L+.19,.107,.291,trim)
   // Drainage and fascia brackets. Join at the corner without a loose end.
   box(L/2,h-.393,.245,L,.122,.194,alum)
   for(let j=0;j<count;j++){
    const u=(j+.5)*step
    box(u,h-.306,.12,.11,.254,.22,steel)
    if(i===front||i===side){
     // Compact wall-mounted floodlights under the eaves.
     box(u,h-.911,.186,.069,.338,.415,steel)
     box(u,h-.778,.451,.592,.201,.213,shadow)
     box(u,h-.846,.562,.523,.052,.07,0xf2e9d3)
     continue
    }
    if(j%2!==0)continue
    box(u,2.786,.304,1.18,.781,.598,0xb6b9b5)
    box(u,2.775,.609,1.047,.653,.055,steel)
    for(let k=0;k<6;k++)box(u,2.501+k*.107,.657,1.044,.041,.114,alum)
    box(u,2.369,.286,1.31,.069,.63,steel)
    box(u+.629,4.097,.219,.093,2.597,.096,0xaaa79e)
    box(u+.629,5.37,.142,.109,.133,.236,steel)
   }
   if(i!==front&&i!==side){
    const n=max(1,Math.round(L/6.3)),w=L/n
    for(let k=0;k<n;k++){
     const u=(k+.5)*w
     box(u,.42,.098,w-.074,.85,.18,0x8e8b84)
     box(u,4.57,.132,w-.684,1.337,.213,shadow)
     box(u,4.59,.251,w-.822,1.226,.047,(k+id)%3?glass:0x415259)
     for(let j=1;j<=3;j++)box(u+(j-2)*(w-.817)/4,4.59,.289,.065,1.233,.057,alum)
     box(u,4.573,.293,w-.812,.072,.045,alum)
     box(u,3.853,.153,w-.525,.134,.362,alum)
     if(k)box(u-w/2,3.24,.099,.178,6.316,.211,0xb8b6ae)
    }
   }
   const u=L-.338,z=F.at(u,.371),bottom=min(base+.09,ground(...z))
   b.box(F,u,(base+h-.36+bottom)*.5,.371,.145,base+h-.36-bottom,.145,0x87928f,0,true)
   for(const y of [.53,2.49,4.94])box(u,y,.246,.189,.058,.357,steel)
  }
  b.finish()
 }
}


function square(city,parent){
 const b=batch(city,parent,'Trg veterana policije · kiosci i odmorište')
 const F=line(...SQUARE)
 // Retain an uninterrupted circulation lane down the chevron centre.
 for(const u of [15,23,31,39,47,53]){
  const v=-2.85,y=b.grade(F,u,v)+HIGH
  for(const du of [-.805,.805]){
   b.box(F,u+du,y+.228,v,.116,.467,.576,steel)
   b.box(F,u+du,y+.66,v-.226,.096,.581,.096,steel)
  }
  for(let i=0;i<5;i++)b.box(F,u,y+.462,v-.22+.112*i,2.04,.064,.094,i%2?oak:0x956847)
  for(let i=0;i<3;i++)b.box(F,u,y+.65+i*.13,v-.159,2.04,.107,.058,oak)
  for(const du of [-1.365,1.365]){
   const h=b.grade(F,u+du,v)+HIGH
   for(const [w,d,H,c] of [[.544,.543,.548,0xaa9e8b],[.624,.625,.082,0xd7cfc0],[.46,.46,.024,0x49362c]]){
    b.box(F,u+du,h+(H>.5?.244:H>.05?.552:.597),v,w,H,d,c)
   }
   for(let j=0;j<7;j++){
    const w=.144*cos(j*2.39),d=.144*sin(j*2.39)
    b.box(F,u+du+w,h+.687,v+d,.129,.17+.036*sin(j),.146,j%2?0x49703c:0x697e3d,0,true)
    b.box(F,u+du+w,h+.78+.018*sin(j),v+d,.078,.084,.078,j%3?0xbd5045:0xe8d39d,0,true)
   }
  }
 }
 for(const [i,[u,v]] of booths.entries()){
  const y=b.grade(F,u,v)+.1
  for(const d of [-1,1]){
   b.box(F,u+d*1.173,y+1.151,v-1.068,.063,2.159,.089,0x897456)
   b.box(F,u+d*.881,y+1.49,v-1.082,.055,1.109,.086,0x324f40)
  }
  if(i%3===1){
   for(let j=0;j<6;j++){
    b.box(F,u-.66+.264*j,y+1.122,v-1.148,.206,.192,.211,j%2?0xf4dbab:0x907244)
    b.box(F,u-.66+.264*j,y+1.27,v-1.148,.122,.11,.13,j%2?0xa64938:0x977d48,0,true)
   }
  }else{
   for(let j=0;j<7;j++)b.box(F,u,y+1.16+j*.117,v-1.067,1.676,.027,.037,0x496958)
   b.box(F,u,y+1.156,v-1.107,.224,.051,.088,alum)
  }
 }
 // Drain channel follows kerb grade, outside the booth counters.
 for(let i=0;i<50;i++){
  const u=6.4+i,v=8.86,h=b.grade(F,u,v)+HIGH+.031
  b.box(F,u,h,v,.986,.027,.148,0x4f514d)
  for(let j=0;j<7;j++)b.box(F,u-.426+.142*j,h+.017,v,.029,.029,.149,alum)
 }
 b.finish()
}

function station(city,parent){
 const b=batch(city,parent,'Markanova stanica · peron i Donerhana')
 const S=line(-512.5,-862.5,PI/2),sy=b.grade(S,0,0)+.21
 // Bus information on the five-bay shelter and an upright boarding sign.
 b.box(S,0,sy+2.365,.955,4.82,.218,.115,0x144c77)
 b.label(S,0,sy+2.369,1.019,4.75,.195,'MARKANOVA STANICA','#185280','#ffffff')
 const u=-3.71,v=3.72,h=b.grade(S,u,v)+.21
 b.box(S,u,h+1.596,v,.093,3.232,.093,steel,0,true)
 b.box(S,u,h+2.742,v,.898,.937,.142,0x1d5183)
 b.box(S,u,h+2.742,v+.074,.71,.81,.022,0xe9eee7)
 b.box(S,u,h+2.762,v+.101,.473,.549,.042,0x162f42)
 b.box(S,u,h+2.849,v+.128,.371,.214,.028,0xd7f0f6)
 for(const e of [-1,1]){
  b.box(S,u+e*.155,h+2.441,v+.092,.094,.123,.06,shadow)
  b.box(S,u+e*.163,h+2.559,v+.134,.081,.063,.034,light)
 }
 b.box(S,u,h+2.026,v,.908,.369,.116,0x195480)
 b.label(S,u,h+2.026,v+.063,.873,.337,'BANOVIĆI|TUZLA','#1d5380','#fffcf5')
 // Paved guidance strip follows I ulica, then returns to the shelter.
 const F=along([-534.18,-888.09],[-522.82,-849.9])
 for(let i=0;i<26;i++){
  const u=20.26+.52*i,v=-5.26,h=b.grade(F,u,v)+.236
  b.box(F,u,h,v,.513,.051,.427,0xb69d64)
  for(let j=0;j<4;j++)b.box(F,u,h+.027,v-.159+j*.105,.46,.018,.042,0xd8bc7d)
  if(i%3!==0)b.box(F,u,b.grade(F,u,-3.211)+.151,-3.211,.508,.016,.134,0xe3bc66)
 }
 for(let i=0;i<16;i++){
  const u=.48,v=1.276+i*.464
  b.box(S,u,b.grade(S,u,v)+.237,v,.431,.053,.461,0xc3a663)
 }
 // A glazed hot-food counter fits the existing angled street facade.
 const f=along([-503,-875.38],[-493.4,-870.2]),mid=5.45
 const floor=b.grade(f,mid,0)+.204
 const box=(u,h,v,w,t,d,c)=>b.box(f,mid+u,floor+h,v,w,t,d,c)
 const ink=0x283436,terracotta=0xa3472b
 box(0,.023,.642,7.87,.158,1.677,0xb4aa98)
 box(0,1.374,.108,7.52,2.696,.478,ink)
 box(0,2.759,.524,7.94,.677,1.223,ink)
 box(0,2.458,1.134,7.99,.08,.088,terracotta)
 box(0,3.096,1.133,8.016,.073,.092,0xcd7848)
 b.label(f,mid,floor+2.791,1.146,6.73,.522,'DONERHANA','#233133','#f7dfbf')
 for(const e of [-1,1]){
  for(let i=0;i<6;i++)box(e*(3.179+i*.1),1.23,.422,.078,2.379,.152,i%2?oak:0xb07848)
  for(const x of [.78,3.065])box(e*x,1.246,.51,.094,2.41,.116,alum)
  box(e*1.923,1.32,.383,2.148,2.085,.086,glass)
  box(e*1.923,.528,.54,2.268,.85,.357,ink)
  box(e*1.923,1,.699,2.385,.087,.784,light)
  box(e*1.929,2.259,.49,2.253,.105,.168,terracotta)
 }
 for(const e of [-1,1]){
  box(e*.351,1.294,.399,.665,2.14,.094,0x354649)
  box(e*.09,1.316,.528,.042,.57,.109,light)
 }
 // Stainless tray, upright spit and a small service menu.
 for(let i=0;i<6;i++)box(-2.838+i*.36,1.095,.732,.329,.086,.315,[0x748349,0xb46c42,0xcead63][i%3])
 box(1.81,1.641,.637,.043,1.225,.051,alum)
 for(let i=0;i<12;i++){
  const r=.276+.018*i
  b.box(f,mid+1.81,floor+1.229+i*.071,.653,r,.078,r,i%2?0x99482b:0xc37b3f,0,true)
 }
 box(2.748,1.684,.558,.567,.924,.158,ink)
 b.label(f,mid+2.747,floor+1.678,.644,.529,.853,'DÖNER|DÜRÜM|POMFRIT','#273136','#fff0d9')
 b.finish()
}

export function placeLayers(city){
 const {T,scene}=city
 if(mounted.has(scene))return mounted.get(scene)
 const root=new T.Group()
 root.name='Živinice · lokaliteti';root.userData.live='dopuna izvan gradskih pločica'
 park(city,root)
 if(!city.historicHotel)hotel(city,root)
 square(city,root);station(city,root);media(city,root);bm(city,root);factories(city,root)
 scene.add(root)
 school(city,scene)
 mounted.set(scene,root)
 return root
}
