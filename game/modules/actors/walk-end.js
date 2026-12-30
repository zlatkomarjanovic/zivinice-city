import {ball,spray} from './round-kit.js'
// Živinice · I ulica and Paše Gogića. See walk-end.md for the observed
// facades and the limits of the reconstructed back walls and ground survey.
const {sin,cos,atan2,hypot,abs,min,max,ceil,PI}=Math
const X=83.39,Z=173.85,A=atan2(-67.75,100.1),C=cos(A),S=sin(A)
const world=(u,v)=>[X+C*u-S*v,Z+S*u+C*v]
const local=(x,z)=>[C*(x-X)+S*(z-Z),C*(z-Z)-S*(x-X)]
// walk-centre supplies the replacement glazing of 944706688 on I ulica.
const ids=[944706688,238982415,238982417,944846941,238961863,944714996]
const prepared=new WeakMap()
const road=v=>-1.75+.00619*(v+172.74)
const fence=v=>road(v)-5.836
const frontage=[[19.65,31.38,-3.81],[31.38,43.54,-4.99],[43.54,53.55,-8.67],
 [53.55,68.08,-10.03],[68.08,73.17,-8.1],[73.17,78.46,-6.11],[78.46,85.87,-8.46],
 [85.87,95.28,-4.51],[101.1,111.66,-4.17]]
const ranges=[[-455,-393],[-393,-302],[-302,-229],[-229,-171.4]]
export function prepareWalkEnd(D,housingData={},corridorData={}){
 if(prepared.has(D))return
 const omit=new Set(),sites=new Map()
 D.blocks.forEach(([points,id],j)=>{
  if(ids.includes(id)){omit.add(j);sites.set(id,points.map(p=>local(...p)))}
 })
 for(const [target,key] of [[housingData,'doors'],[housingData,'links'],[corridorData,'facades']])
  if(target?.[key])target[key]=target[key].filter(q=>!omit.has(q[0]))
 if(D.trees){
  D.trees=D.trees.filter(([x,z])=>{
   const [u,v]=local(x,z)
   const terrace=u>28.8&&u<40.28&&v>=17&&v<30.1
   return !terrace&&!(u>=2&&u<118&&v> -17&&v<17)
  })
  for(const v of [-453,-444,-432,-423,-414,-396,-361,-339,-309,-272,-188]){
   const [x,z]=world(fence(v)-1.451,v)
   if(!D.trees.some(([a,b])=>(x-a)**2+(z-b)**2<13))
    D.trees.push([x,z,7.76+sin(v)*1.38])
  }
  D.trees.push([...world(112.56,9.129),6.482])
 }
 prepared.set(D,sites)
}
function contains(p,u,v,r){
 let inPoly=false
 for(let i=0,j=p.length-1;i<p.length;j=i++){
  const [x,z]=p[j],[a,b]=p[i],dx=a-x,dz=b-z
  if((z>v)!==(b>v)&&u<x+(v-z)*dx/dz)inPoly=!inPoly
  const t=min(1,max(0,((u-x)*dx+(v-z)*dz)/(dx*dx+dz*dz||1)))
  if((u-x-t*dx)**2+(v-z-t*dz)**2<r*r)return true
 }
 return inPoly
}
function hidePrevious({chunks=[],mats={}},sites){
 const materials=new Set(['glass','wood','metal','ivory','apricot','pink','white','cream','blue','flat',
 'tile','tileRed','seam','shop','workshop','hall','vitrine','rust','sand','trim','silver','charcoal','skyglass','stone'].map(k=>mats[k]).filter(Boolean))
 const bounds=Array.from(sites.values(),p=>{
  const xs=p.map(q=>q[0]),zs=p.map(q=>q[1])
  return {p,x:min(...xs)-1.22,X:max(...xs)+1.22,z:min(...zs)-1.22,Z:max(...zs)+1.22}
 })
 for(const [m,s] of chunks){
  if(!materials.has(m.material))continue
  const [u,v]=local(s.center.x,s.center.z),r=s.radius
  const possible=bounds.filter(b=>u+r>b.x&&u-r<b.X&&v+r>b.z&&v-r<b.Z)
  if(!possible.length)continue
  const a=m.geometry.attributes.position,p=a.array
  let changed=false
  for(let i=0;i<p.length;i+=9){
   const [x,z]=local((p[i]+p[i+3]+p[i+6])/3,(p[i+2]+p[i+5]+p[i+8])/3)
   for(const b of possible)if(x>b.x&&x<b.X&&z>b.z&&z<b.Z&&contains(b.p,x,z,1.16)){
    p.copyWithin(i+3,i,i+3);p.copyWithin(i+6,i,i+3);changed=true
    break
   }
  }
  if(changed)a.needsUpdate=true
 }
}
export function walkEnd(city){
 const {T,D,scene,ground}=city
 prepareWalkEnd(D)
 const sites=prepared.get(D)
 hidePrevious(city,sites)
 const steel=0x515c5d,alum=0xbac0bb,charcoal=0x32373c,night=0x20272e,white=0xedeae1,cream=0xdfd6bc
 const brown=0x705443,ochre=0x9c6a47,glass=0x36657a,rose=0xb94456,green=0x5a6552
 const sections=[],solids=[],surfaces=[]
 const G=(u,v)=>ground(...world(u,v))
 function collider(u,v,w,d,angle=0){
  const c=cos(angle),s=sin(angle)
  const p=[[1,-1],[1,1],[-1,1],[-1,-1]].map(([x,z])=>world(u+(x*c*w-z*s*d)*.5,v+(x*s*w+z*c*d)*.5))
  solids.push(p)
 }
 const mat=(roughness,metalness,finish)=>{
  const m=new T.MeshStandardMaterial({roughness,metalness,side:T.DoubleSide})
  if(finish)m.userData.cityFinish=finish
  return m
 }
 const materials=[mat(.85,0,'masonry'),mat(.4,.52,'metal'),mat(.183,.38,'shopGlass'),mat(.89,0,'paved'),mat(.679,.018),mat(.97,0,'grass')]
 const unit=new T.BoxGeometry(),tube=new T.CylinderGeometry(.5,.5,1,10)
 const crown=ball(T),shoot=spray(T),pine=new T.ConeGeometry(.5,1,24)
 const scratch=new T.Object3D(),col=new T.Color(),up=new T.Vector3(0,1,0),dir=new T.Vector3()
 const canvas=document.createElement('canvas')
 canvas.width=2048;canvas.height=1024
 const brush=canvas.getContext('2d')
 const atlas=new T.CanvasTexture(canvas)
 atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4
 const signs=new T.MeshStandardMaterial({map:atlas,roughness:.72,emissiveMap:atlas,emissive:0x323232})
 let ticket=0
 const labels=new Map()
 function print(text,fg,bg){
  const id=[text,fg,bg].join('/')
  if(labels.has(id))return labels.get(id)
  const k=ticket++,x=k%4*512,y=Math.floor(k/4)*128
  if(k>=32)throw Error('Walk labels exceed the atlas')
  brush.fillStyle=bg;brush.fillRect(x,y,512,128)
  brush.fillStyle=fg;brush.textAlign='center';brush.textBaseline='middle'
  const lines=text.split('|')
  if(lines.length===2){
   brush.font='600 32px Arial';brush.fillText(lines[0],x+256,y+29,474)
   brush.font='bold 77px Arial';brush.fillText(lines[1],x+256,y+85,486)
  }else{
   brush.font='bold 87px Arial';brush.fillText(text,x+256,y+69,476)
  }
  labels.set(id,[x,y]);return [x,y]
 }
 function mesh(parent,xyz,uv,colors,m,shadow=true){
  if(!xyz.length)return
  const g=new T.BufferGeometry()
  for(const [name,arr,size] of [['position',xyz,3],['uv',uv,2],['color',colors,3]])if(arr)
   g.setAttribute(name,new T.Float32BufferAttribute(arr,size))
  g.computeVertexNormals()
  const surface=new T.Mesh(g,m)
  surface.castShadow=shadow;surface.receiveShadow=true;parent.add(surface)
 }
 let part
 function section(name,u,v,r){
  const body=new T.Group(),detail=new T.Group()
  body.name=name;detail.name=name+' · detalji'
  for(const g of [body,detail]){
   g.rotation.y=-A;g.position.set(X,0,Z);scene.add(g)
  }
  part={body,detail,x:world(u,v)[0],z:world(u,v)[1],r,batches:new Map(),panels:new Map(),labels:[],st:[]}
  sections.push(part)
 }
 function commit(){
  const {body,detail,batches,panels,labels,st}=part
  for(const {items,k,near,g} of batches.values()){
   const model=new T.InstancedMesh(g,materials[k],items.length)
   items.forEach(([matrix,color],i)=>{model.setMatrixAt(i,matrix);model.setColorAt(i,col.setHex(color))})
   model.castShadow=!near&&k!==2&&k!==3;model.receiveShadow=true
   model.computeBoundingSphere()
   ;(near?detail:body).add(model)
  }
  for(const {xyz,rgb,uv,k,near} of panels.values()){
   const m=materials[k].clone()
   m.vertexColors=true
   mesh(near?detail:body,xyz,uv,rgb,m,!near&&k!==3&&k!==5)
  }
  mesh(body,labels,st,null,signs,false)
  batches.clear();panels.clear();part.labels=null;part.st=null
 }
 function add(t,k,near,g){
  const key=g.id*20+(near?10:0)+k
  if(!part.batches.has(key))part.batches.set(key,{items:[],k,near,g})
  scratch.updateMatrix()
  part.batches.get(key).items.push([scratch.matrix.clone(),t])
 }
 function face(color,points,k=0,near=false){
  const id=k+(near?10:0)
  if(!part.panels.has(id))part.panels.set(id,{xyz:[],rgb:[],uv:[],k,near})
  const {xyz,rgb,uv}=part.panels.get(id)
  col.setHex(color)
  const pt=([u,y,v])=>{xyz.push(u,y,v);rgb.push(col.r,col.g,col.b);uv.push(.37*u+.07*v,.36*y+.26*v)}
  for(let i=1;i<points.length-1;i++){pt(points[0]);pt(points[i]);pt(points[i+1])}
 }
 function frame(u,v,a=0,h=G(u,v)){
  const c=cos(a),s=sin(a)
  const p=(x,y,z)=>[u+c*x-s*z,h+y,v+s*x+c*z]
  function b(t,x,y,z,w,height,d,k=0,near=false,angle=0,pitch=0,roll=0,g=unit){
   scratch.position.set(...p(x,y+height*.5,z))
   scratch.scale.set(w,height,d);scratch.rotation.set(pitch,-a-angle,roll,'YXZ')
   add(t,k,near,g)
  }
  function pipe(t,i,j,d,k=1,near=true){
   const l=p(...i),r=p(...j)
   scratch.position.set(...l.map((x,i)=>(x+r[i])*.5))
   dir.set(r[0]-l[0],r[1]-l[1],r[2]-l[2])
   scratch.scale.set(d,dir.length(),d)
   scratch.quaternion.setFromUnitVectors(up,dir.normalize())
   add(t,k,near,tube)
  }
  function label(text,fg,bg,x,y,z,w,height){
   const [i,j]=print(text,fg,bg)
   for(const [t,q] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
    part.labels.push(...p(x+w*(t-.5),y+height*(q-.5),z))
    part.st.push((i+1+t*510)/2048,1-(j+1+(1-q)*126)/1024)
   }
  }
  const f=(tone,pts,k=0,near=false)=>face(tone,pts.map(r=>p(...r)),k,near)
  return {p,b,pipe,label,f,h,u,v}
 }
 function shell(id,y,tint,roof=0x80786b){
  const p=sites.get(id)
  if(!p)return
  for(let i=0;i<p.length;i++){
   const [x,z]=p[i],[u,v]=p[(i+1)%p.length]
   face(tint,[[x,G(x,z)-.83,z],[u,G(u,v)-.83,v],[u,y,v],[x,y,z]])
  }
  const tris=T.ShapeUtils.triangulateShape(p.map(([x,z])=>new T.Vector2(x,z)),[])
  for(const tri of tris)face(roof,tri.map(i=>[p[i][0],y,p[i][1]]))
 }
 function glazing(f,x,y,z,w,h,n,trim=alum,doors=false,tint=0){
  const b=f.b
  b(night,x,y-.063,z,w+.16,h+.126,.13)
  for(let i=0;i<n;i++){
   const l=w/n,q=x-w/2+(i+.5)*l
   b(tint||[0x3f575b,0x344751,0x486062,0x2c3d46][(i+Math.round(abs(x)))%4],q,y,z+.081,l-.044,h,.073,2)
   b(trim,q-l*.5,y-.027,z+.14,.057,h+.054,.139,1,true)
   if(doors&&i===Math.floor(n*.5)){
    b(steel,q,y,z+.171,l-.043,.201,.046,1,true)
    f.pipe(white,[q-l*.298,y+.88,z+.228],[q-l*.298,y+1.469,z+.228],.036)
   }
  }
  b(trim,x+w*.5,y-.027,z+.14,.062,h+.054,.139,1,true)
  for(const t of [0,.731,1])b(trim,x,y+h*t-.031,z+.135,w+.143,.062,.14,1,true)
  b(trim,x,y-.107,z+.17,w+.194,.098,.319,1,true)
 }
 function ac(f,x,y,z){
  f.b(0xe2ded4,x,y,z,.959,.67,.458,0,true)
  f.pipe(steel,[x-.15,y+.332,z+.226],[x-.15,y+.332,z+.25],.528)
  for(let j=0;j<8;j++)f.b(alum,x-.149,y+.107+j*.065,z+.267,.457,.02,.026,1,true)
  for(const d of [-1,1])f.b(steel,x+d*.289,y-.046,z,.054,.052,.583,1,true)
 }
 function topiary(f,x,z,scale=1){
  const b=f.b
  b(0x3c413d,x,.186,z,.484,.557,.484,0,true)
  b(0xc1c0a9,x,.741,z,.463,.05,.463,0,true)
  for(let j=0;j<3;j++)b([0x38542d,0x5d7935,0x759a43][j],x,.774+j*.25*scale,z,(.513-j*.084)*scale,(.761-j*.081)*scale,(.513-j*.084)*scale,4,true,j*.821,0,0,shoot)
 }
 function walkway(l,r,start,end,y=.207,pink=false){
  if(r<=l||end<=start)return
  surfaces.push([l,r,start,end,y])
  const m=ceil((r-l)/1.42),n=ceil((end-start)/1.33)
  const p=(i,j)=>{const x=l+i*(r-l)/m,z=start+j*(end-start)/n;return [x,G(x,z)+y,z]}
  for(let i=0;i<m;i++)for(let j=0;j<n;j++){
   face(pink?[0xb99a89,0xbea08c,0xbfa091][(i*5+j)%3]:0xbab7ac,[p(i,j),p(i,j+1),p(i+1,j+1),p(i+1,j)],3)
  }
 }
 // 38:30 to 39:08. The salmon corner has white arched storefronts, three
 // tiers of paired balconies and a turquoise vertical window at each return.
 section('Paše Gogića · Izbor trgovine',21,13,31)
 {
  const h=G(12,13.98)
  shell(238982417,h+12.88,0xe4c6b8)
  const f=frame(12.072,13.917,PI/2,h),{b,pipe}=f
  b(0xcbaca0,0,-.23,.035,14.653,3.764,.332)
  b(0xab8b7f,0,.111,.359,14.78,.515,.56)
  for(let j=0;j<3;j++)b(0xa58b7d,0,.025,.961+j*.417,14.58,.584-j*.135,1.699)
  for(let j=-2;j<=2;j++){
   const x=j*2.805
   glazing(f,x,.598,.325,2.42,1.923,3,white,true)
   for(let k=0;k<16;k++){
    const q=(i,r)=>[x+cos(i*PI/16)*1.251*r,2.512+sin(i*PI/16)*.612*r,.586]
    f.f(0x35494a,[[x,2.51,.586],q(k,1),q(k+1,1)],2)
    const edge=(i,r)=>{const a=q(i,r);a[2]+=.041;return a}
    f.f(white,[edge(k,.935),edge(k,1.055),edge(k+1,1.055),edge(k+1,.935)])
    if(k%4===0)pipe(white,edge(k,.025),edge(k,.964),.064)
   }
   b(0x9f3346,x-1.29,.619,.485,.169,2.361,.12)
  }
  b(0xc4a399,0,3.081,.518,14.689,.504,.499)
  f.label('izbor trgovine','#9b1830','#dcc1b2',.993,3.334,.777,8.613,.549)
  for(const d of [-1,1]){
   b(0xe7cbbc,d*5.016,3.603,.379,4.436,9.266,.997)
   glazing(f,d*5.479,3.855,1.012,1.812,8.736,1,white,false,0x399db0)
   for(let j=0;j<4;j++)b(white,d*5.477,4.078+2.613*j,1.186,1.979,.082,.147,1,true)
   b(white,d*7.121,3.526,.38,.265,9.384,1.213)
   pipe(steel,[d*7.315,.35,.675],[d*7.315,12.986,.675],.084)
   b(white,d*2.651,3.497,1.036,.298,10.092,1.473)
  }
  for(let level=0;level<3;level++){
   const y=3.606+level*2.929
   for(const d of [-1,1]){
    const x=d*1.288
    glazing(f,x,y+.014,.202,2.128,2.209,3,0xa4aca8,true)
    b(0xd1b2a7,x,y-.162,.979,2.704,.241,2.115)
    b(white,x,y+.052,1.985,2.658,.075,.144)
    for(let k=-2;k<=2;k++)pipe(alum,[x+k*.584,y,1.974],[x+k*.584,y+1.009,1.974],.042)
    for(let k=1;k<=5;k++)pipe(k===5?white:alum,[x-1.302,y+k*.195,1.974],[x+1.302,y+k*.195,1.974],k===5?.071:.031)
    b(0xa98b80,x,y+2.599,.912,2.556,.227,1.748)
   }
  }
  b(white,0,3.13,2.043,.214,10.552,.219)
  b(0xe3c3b1,0,12.158,1.131,5.661,1.559,1.985)
  for(const d of [-1,1]){
   for(let j=0;j<12;j++){
    const x0=2.478*j/12,x1=2.478*(j+1)/12
    const y=x=>11.858+.561*Math.sqrt(max(0,1-(x/2.478)**2))
    f.f(0xe7c8b7,[[x0*d,y(x0),2.114],[x1*d,y(x1),2.114],[x1*d,12.961,2.114],[x0*d,12.961,2.114]])
   }
  }
  b(white,0,13.593,1.091,5.944,.165,2.396)
  // Sloping graphite roof and projecting dormer windows on either side.
  const roof=frame(21.046,13.826,PI/2,h)
  for(const d of [-1,1]){
   roof.b(0x434847,0,13.375,d*4.72,15.592,.246,10.037,0,false,0,d*.292)
   roof.b(0x656865,0,11.93,d*9.556,15.728,.192,.142,1)
   roof.b(white,d*4.761,12.267,8.799,1.961,1.692,1.689)
   glazing(roof,d*4.761,12.416,9.694,1.513,1.239,2,white)
   roof.f(white,[[d*4.761-.989,13.923,9.677],[d*4.761+.989,13.923,9.677],[d*4.761,14.903,9.677]])
   for(const side of [-1,1])roof.b(0x424846,d*4.761+side*.538,14.309,8.885,1.621,.123,2.132,0,false,0,0,-.733*side)
  }
  const street=frame(21.019,6.449,PI,h)
  for(let i=-2;i<=2;i++){
   const x=i*3.445
   glazing(street,x,.515,.195,2.893,2.239,3,white,true)
   for(let j=0;j<3;j++)glazing(street,x,4.229+j*2.901,.131,1.551,1.806,2,white)
   if(i%2)ac(street,x+1.121,5.264,.448)
  }
  street.b(white,0,3.243,.237,18.241,.234,.558)
  // Yellow half-ball bollards and green streetlights flank the street crossing.
  for(let i=0;i<7;i++){
   const z=-27.366+2.698*i,h=G(4.616,z)
   const a=frame(4.616,z,0,h)
   a.b(0xe9b526,0,.031,0,.546,.562,.546,4,false,0,0,0,crown)
  }
  for(const v of [-23.467,-8.678]){
   const a=frame(4.054,v)
   a.pipe(0x426450,[0,.06,0],[0,8.483,0],.142,1,false)
   a.pipe(steel,[0,8.42,0],[-2.871,8.851,0],.091)
   a.b(steel,-2.88,8.665,0,1.168,.231,.362,1)
   a.b(white,-2.936,8.614,0,1.104,.072,.337)
   a.b(0x625743,0,1.969,0,.184,.277,.184,1,true,0,0,0,tube)
  }
  walkway(3.08,19.69,-22.817,-3.163,.206)
  walkway(3.378,11.989,3.047,21.254,.206)
  // 39:10 (2350 s) to 39:23. The camera turns past Izbor, then the
  // covered tables and a stepped side entrance open onto the opposite kerb.
  // Connect the sidewalk to the side courtyard and existing inner driveway.
  walkway(11.989,30.018,2.546,6.695,.213)
  walkway(30.018,39.074,2.546,28.875,.219)
  walkway(39.074,51.19,21.986,28.875,.212)
  const terrace=frame(0,0,0,0)
  for(let j=0;j<23;j++){
   const x=12.585+j*1.158
   const low=G(x-.579,2.561),high=G(x+.579,2.561)
   const tilt=atan2(high-low,1.158)
   terrace.b(j%4?0xbdb9b0:0xb0aaa2,x,(low+high)*.5-.062,2.569,1.144,.284,.178,0,false,0,0,tilt)
   terrace.b(0x666661,x,(low+high)*.5+.091,2.425,1.147,.032,.116,3,true,0,0,tilt)
  }
  for(let i=0;i<9;i++){
   const x=30.061+i*1.024
   terrace.pipe(0x837f75,[x,G(x,2.683)+.224,2.683],[x,G(x,14.701)+.224,14.701],.015,0)
  }
  for(let i=0;i<13;i++){
   const z=2.785+i*.935
   terrace.pipe(0x827f77,[30.062,G(30.062,z)+.224,z],[39.061,G(39.061,z)+.224,z],.015,0)
  }
  for(let i=0;i<4;i++){
   const z=4.108+.32*i,y=G(27.62,z)+.202
   terrace.b(i%2?0xa09b8f:0xaaa397,27.607,y-.034,z,5.017,.168+i*.129,.337)
   terrace.b(0xd4cfc3,27.606,y+.135+i*.129,z-.022,5.032,.028,.36,0,true)
   surfaces.unshift([25.082,30.126,z-.16,z+.16,.365+i*.129])
  }
  walkway(25.084,30.105,5.235,6.64,.751)
  surfaces.unshift(surfaces.pop())
  for(const x of [30.846,34.059,37.291]){
   const v=7.249+(x<32?.295:0)
   const p=frame(x,v)
   p.pipe(alum,[0,.238,0],[0,3.181,0],.071,1,false)
   p.b(0x898b86,0,.221,0,.579,.112,.579)
   // Ribbed ivory parasols with a curved valance, above red woven chairs.
   for(let i=0;i<12;i++){
    const point=(i,r,y)=>[r*cos(i*PI/6),y,r*sin(i*PI/6)]
    const paint=[0xe0e2de,0xdee1e0,0xd2d9d8,0xe6e6e0][i%4]
    const a=point(i,1.618,2.594),d=point(i+1,1.618,2.594)
    const q=point(i,1.034,2.903),t=point(i+1,1.034,2.903)
    p.f(paint,[[0,3.118,0],q,t],4)
    p.f(paint,[q,a,d,t],4)
    p.f(0xc4cacc,[a,d,point(i+1,1.618,2.451),point(i+.5,1.565,2.413),point(i,1.618,2.451)],4)
    p.pipe(steel,[0,2.75,0],a,.019)
   }
   p.pipe(0x797c7b,[0,.918,0],[0,.979,0],.904,1)
   for(const side of [-1,1]){
    const off=side*.724
    p.b(0x8c433a,off,.658,0,.525,.073,.516,4,true)
    p.b(0x763b39,off+side*.246,.694,0,.049,.407,.535,4,true)
    for(const a of [-1,1])for(const z of [-1,1])
     p.pipe(alum,[off+a*.234,.224,z*.213],[off+a*.197,.694,z*.193],.031)
   }
   collider(x,v,2.092,.693)
  }
  for(const x of [30.328,33.056,37.795]){
   const p=frame(x,5.731)
   p.b(0x877d72,0,.229,0,.361,.35,.377)
   p.pipe(0x313a36,[0,.441,0],[0,1.163,0],.063)
   p.b(white,0,1.129,0,.303,.315,.303,4,false,0,0,0,crown)
  }
  // Back edge of the courtyard, with a clear passage to the side.
  for(const x of [33.324,36.871]){
   const p=frame(x,19.774)
   p.b(0x85807a,0,.203,0,.737,.076,.576)
   for(let j=-4;j<=4;j++)p.b(0x333b3c,j*.076,.273,0,.031,.017,.467,1,true)
  }
  for(const v of [-24.232,-4.314]){
   const f=frame(0,v)
   for(let j=-3;j<=3;j++)f.b(0xe9e2d1,j*.743,.085,0,.404,.027,2.96,3)
  }
  for(let j=-3;j<=3;j++)frame(6.319,j*.732).b(0xeadfd3,0,.086,0,2.88,.023,.388,3)
 }
 commit()
 // 39:08 to 40:40. Continuous stepped parade from the blue corner to the
 // intersection. Distinct cornice heights and shop depths follow the footprint.
 section('Paše Gogića · radnje i Rafaelo',68,-10,62)
 {
  const h=G(65,-7)
  shell(238982415,h+3.578,0x8b7668)
  // The shop on the corner shares the shell and roof built by walkStart.
  function shop(x,z,w,sign,fg,bg,trim,brick=false){
   const f=frame(x,z,0,h),b=f.b
   b(trim,0,-.1,-.047,w,3.931,.443)
   b(charcoal,0,.114,.223,w,.291,.139)
   if(brick)for(let j=0;j<27;j++){
    const y=.251+j*.117,offset=j%2?.131:0
    b(0x5c504b,0,y,.178,w,.011,.014,0,true)
    for(let i=0;i<Math.floor(w/.267);i++){
     const u=-w*.497+offset+i*.267
     if(j>1&&j<20&&((u> -w*.439&&u<w*.163)||(u>w*.192&&u<w*.434)))continue
     b(0x63524c,u,y+.002,.183,.013,.119,.012,0,true)
    }
   }
   glazing(f,-w*.139,.498,.232,w*.602,1.954,3,white)
   glazing(f,w*.316,.216,.229,w*.243,2.259,1,white,true)
   b(0x524c47,0,2.669,.263,w-.093,.746,.238)
   if(sign)f.label(sign,fg,bg,0,3.042,.392,w-.173,.693)
   b(alum,0,3.437,.272,w,.088,.634,1)
   b(0x5f5043,0,3.536,.31,w,.078,.826,1,true)
   if(w>5.3)ac(f,-w*.4,3.123,.577)
   return f
  }
  // Two-level corner with exposed turquoise and oxblood masonry and printed fascia.
  const corner=frame(25.546,-3.817,0,h)
  corner.b(0xb3a18d,0,3.597,-8.214,11.779,3.147,16.624)
  corner.b(0x756457,0,6.766,-8.156,12.169,.262,17.063)
  for(const u of [-4.603,-1.622,1.578,4.475]){
   glazing(corner,u,4.141,.171,1.81,1.756,2,white)
   corner.b(white,u,5.932,.308,2.113,.181,.391)
  }
  const blueShop=shop(22.461,-3.789,5.551,'','#fff','#65433a',0x447679,true)
  blueShop.b(0xb0b2aa,0,3.187,.522,5.449,.459,.664)
  // Ducting follows the underside of the concrete eaves. The finish changes
  // from turquoise brick to a glazed yellow corner jamb and dark red masonry.
  for(const u of [19.963,25.188,30.946]){
   const c=frame(u,-3.072,0,h)
   c.pipe(0x5e5047,[0,.207,0],[0,2.835,0],.105)
   c.pipe(0x5e5047,[0,2.813,0],[0,3.264,.654],.108)
   c.pipe(0x54463e,[0,3.264,.654],[0,3.581,.654],.118)
   for(const y of [.398,1.615,2.699])c.pipe(steel,[0,y,0],[0,y+.041,0],.134)
  }
  corner.b(0xbcb09c,0,3.503,.777,12.168,.162,1.865)
  corner.pipe(0x584e46,[-5.997,3.589,1.682],[6.009,3.589,1.682],.153)
  corner.b(0xe6bd36,-.512,.24,.256,.391,3.191,.238)
  ac(corner,-3.02,2.711,.742)
  ac(corner,-.006,2.762,.742)
  const bin=frame(21.208,-3.164)
  bin.b(0x826c64,0,.211,0,.319,.663,.333,4,true,0,0,0,tube)
  bin.b(0x252725,0,.852,0,.348,.083,.358,4,true,0,0,0,tube)
  bin.b(0x72665e,0,.93,0,.347,.212,.349,4,true,0,0,0,pine)
  shop(28.287,-3.778,6.072,'SPORTSKA KLADIONICA|FORMULA','#bc3541','#eae0d6',0x824133,true)
  const side=frame(19.798,-11.982,PI/2,h)
  side.b(0x547879,0,.106,.017,16.296,3.449,.242)
  for(let i=-2;i<=2;i++){
   glazing(side,i*3.171,.752,.219,2.572,1.981,3,white)
   glazing(side,i*3.171,4.121,.122,1.971,1.733,2,white)
  }
  side.b(0xdcd8cc,0,3.431,.273,16.566,.273,.976)
  const books=shop(34.619,-4.853,5.846,'DAFIS','#163069','#edbb42',0x783d33,true)
  // 39:32. Paper goods in the DAFIS display, stacked type in the transom,
  // and a projecting ochre fascia below a weathered gutter.
  books.label('KNJIŽARA','#e7ae45','#332b27',-.795,2.222,.431,3.378,.435)
  books.label('KOPIRANJE','#c16069','#502f3c',-.795,1.778,.437,3.348,.362)
  books.b(0x877a6c,-.788,.494,.45,3.581,.071,.172,1,true)
  books.b(0xbcb3a4,-.788,1.079,.42,3.516,.044,.15,1,true)
  for(let j=0;j<2;j++)for(let i=0;i<11;i++){
   const x=-2.29+i*.293,y=.578+j*.558,high=.236+.214*sin(1.762*i+3.2*j)**2
   const tone=[0x6f9298,0xd69c57,0x7c515f,0xd8d1bd,0x5e7160,0x995554][(3*j+i)%6]
   books.b(tone,x,y,.432,.265,high,.034,4,true)
   books.b(0xd9cebe,x,y+high-.075,.455,.162,.039,.019,4,true)
   books.b(0x4e585a,x,y+.031,.455,.116,.017,.018,4,true)
  }
  for(const y of [.587,1.523,2.419])books.b(0xeee9dc,-.803,y,.473,3.482,.037,.055,1,true)
  for(const x of [-2.495,-1.347,-.168,.927])books.b(0xeee9dc,x,.531,.477,.056,1.941,.047,1,true)
  books.b(0xb9a490,1.896,.203,.669,1.588,.137,.671)
  books.pipe(white,[1.572,1.113,.501],[1.653,1.413,.498],.038)
  books.pipe(white,[1.653,1.413,.498],[1.584,1.572,.387],.038)
  books.b(0xafa99b,0,3.443,.858,5.979,.151,1.81)
  books.pipe(0x57483d,[-2.951,3.559,1.723],[2.929,3.559,1.723],.148)
  const locked=shop(40.518,-5.034,5.891,'','#eaeaed','#483d31',0x736456)
  locked.b(0x716151,-.769,2.753,.403,3.771,.445,.438,1)
  locked.b(0x362f29,-.769,2.814,.648,3.631,.319,.068,0,true)
  for(let i=0;i<4;i++)locked.b(0x989184,-2.439+i*.946,2.871,.715,.606,.056,.051,1,true)
  locked.b(0xa39887,-.769,.243,.526,3.717,.136,.499)
  // Orthogonal sliding grille, clipped into diamonds at the jambs.
  for(const d of [-1,1]){
   const x=-.769+1.849*d
   locked.b(alum,x,.363,.542,.076,2.32,.092,1,true)
   for(let j=-10;j<=18;j++){
    const t=j*.217,a=max(0,t),c=min(3.681,t+2.333/1.272)
    if(c<=a)continue
    const p=u=>[-.769+d*(u-1.84),.374+(u-t)*1.272,.536]
    locked.pipe(0x4a4b45,p(a),p(c),.024,1,true)
   }
  }
  locked.b(0xc4b8a6,0,3.402,.872,5.971,.158,1.729)
  locked.pipe(0x58524d,[-2.974,3.516,1.739],[2.979,3.516,1.739],.155)
  ac(locked,-2.241,2.653,.911)
  // Pitched tiled ranges with vertical mansard strips and glazed dormers.
  function range(a,b,z,depth,hue,base=3.476){
   const f=frame((a+b)/2,z,0,h),w=b-a,d=depth/2,dy=2.672
   const len=hypot(d,dy),pitch=atan2(dy,d)
   f.b(hue,0,base+dy*.5,-d*.5,w+.214,.149,len+.442,0,false,0,pitch)
   f.b(hue,0,base+dy*.5,-d*1.5,w+.213,.152,len+.437,0,false,0,-pitch)
   f.b(0x5c564c,0,base,.244,w+.198,.157,.193,1)
   f.b(0x686456,0,base+dy+.089,-d,w+.146,.171,.193)
   for(const s of [-1,1])f.f(0x8e7c63,[[s*w/2,base,0],[s*w/2,base,-depth],[s*w/2,base+dy,-d]])
   for(let j=0;j<17;j++){
    const t=j/17
    f.b(j%2?0x555a48:0x60654c,0,base+.151+dy*t,-d*t,w+.23,.049,.068,0,true)
   }
   for(let i=0,n=Math.floor(w/.56);i<n;i++)f.b(0x74765c,-w*.5+(i+.5)*w/n,base+dy*.5+.129,-d*.5,.023,.023,len,0,true,0,pitch)
   return f
  }
  function dormer(x,z,w,hue=0x6c7159){
   const f=frame(x,z,0,h),y=3.51,half=w*.5
   f.b(hue,0,y,-1.587,w,1.346,3.221)
   f.f(hue,[[-half,y+1.309,.036],[half,y+1.309,.036],[0,y+2.847,.036]])
   glazing(f,0,y+.117,.114,w-.547,1.126,2,alum)
   f.f(glass,[[-half+.271,y+1.299,.123],[half-.271,y+1.299,.123],[0,y+2.516,.123]],2)
   f.b(alum,0,y+1.327,.161,.065,1.228,.103,1)
   for(const d of [-1,1]){
    const k=d*half
    f.f(hue,[[k,y+1.262,0],[k,y+1.318,-2.499],[0,y+2.836,-2.499],[0,y+2.836,0]])
    f.pipe(0x505245,[k,y+1.256,.126],[0,y+2.856,.126],.118,1,false)
   }
  }
  range(31.331,43.541,-4.531,10.913,0x525a49)
  range(43.525,68.199,-8.165,12.6,0x737456)
  range(68.2,85.681,-6.013,12.49,0x606846)
  range(85.67,95.257,-4.097,11.62,0x70584c)
  // The last range hung over the pavement of the corner, no house stands there (owner, 27 Dec 2026).
  for(const i of [35.031,40.741])dormer(i,-4.447,3.735)
  for(const i of [46.172,51.461,64.698])dormer(i,-8.018,4.392)
  for(const i of [75.031,82.138])dormer(i,-5.971,3.921)
  // Covered terrace with individual slats, cafe tables and planters.
  const cafe=frame(55.596,-9.929,0,h)
  for(const [x,z,w] of [[48.48,-8.388,9.985],[57.24,-9.775,7.546]])
   shop(x,z,w,'','#ddd','#222',0x4a4b43)
  cafe.b(0x26333a,0,3.802,1.925,8.685,1.205,.252)
  cafe.label('U.R. ZDRAVLJAK|RAFAELO','#e3e5f3','#323761',-2.061,4.439,2.061,4.266,1.119)
  cafe.label('ĆEVAPI   BUREK   PILEĆI FILE|KAFA  TORTA  KOLAČI','#e3e5f3','#323761',2.112,4.439,2.061,4.046,1.119)
  for(const x of [-4.231,-.031,4.246]){
   cafe.b(steel,x,3.135,2.009,.064,1.906,.061,1,true)
   for(const y of [4.001,4.855])cafe.pipe(alum,[x,y,2.024],[x,y,2.076],.046)
  }
  for(const x of [-8.079,-1.887,1.211]){
   cafe.b(0x335033,x,.234,3.576,.152,.914,3.711,4,true)
   for(let j=0;j<21;j++)cafe.b(j%2?0x436438:0x355936,x,1.056,1.932+j*.168,.29,.25,.28,4,true,j*.71,0,0,shoot)
  }
  for(let i=0;i<25;i++)cafe.b(0x3c4647,-10.977+i*.661,2.897,2.818,.124,.131,5.621,1,true)
  for(const x of [-11.293,-6.533,-1.465,4.992]){
   cafe.b(0x414949,x,.193,5.54,.139,2.952,.129,1)
   collider(55.596+x,-4.389,.165,.172)
  }
  cafe.b(charcoal,-3.119,2.927,5.543,16.516,.277,.207,1)
  cafe.b(0x46515a,-3.119,3.097,2.798,16.513,.064,5.547,1)
  cafe.pipe(0x282f32,[-11.287,3.037,5.799],[5.044,3.037,5.799],.129,1,false)
  cafe.pipe(0x313639,[-1.477,.243,5.685],[-1.477,3.042,5.685],.089)
  cafe.pipe(0x313639,[-1.477,.254,5.661],[-1.477,.313,5.971],.092)
  for(let i=0;i<5;i++){
   const u=-9.622+i*3.095,z=3.629
   cafe.pipe(steel,[u,.266,z],[u,.921,z],.082)
   cafe.pipe(night,[u,.218,z],[u,.273,z],.467)
   cafe.b(0x7c614c,u,.904,z,.81,.067,.798,4,true)
   for(const d of [-1,1]){
    cafe.b(0x7f2d33,u+d*.834,.661,z,.492,.092,.53,4,true)
    cafe.b(0x5c302d,u+d*1.061,.706,z,.083,.512,.53,4,true)
    cafe.b(0x993242,u+d*1.017,.852,z,.075,.382,.489,4,true)
    for(const k of [-1,1]){
     cafe.pipe(0x69483a,[u+d*1.051,.934,z+k*.249],[u+d*.583,.934,z+k*.249],.034)
     cafe.pipe(0x534239,[u+d*.583,.934,z+k*.249],[u+d*.622,.666,z+k*.249],.029)
    }
    for(const k of [-1,1])for(const n of [-1,1])
     cafe.b(charcoal,u+d*.834+k*.194,.207,z+n*.198,.035,.472,.042,1,true)
   }
   collider(55.596+u,-6.3,2.15,.681)
  }
  for(const x of [-10.773,-10.147,-6.02,-5.394,.458,1.084,4.286])topiary(cafe,x,5.479,.818)
  shop(64.489,-9.836,7.07,'','#fdfdfd','#314b7d',0x5a4c3f)
  shop(70.647,-7.985,5.106,'','#ddd','#633721',0x784b38)
  const gold=shop(75.865,-6.071,5.307,'ZLATARA|NIDAL GOLD','#eadbbd','#302621',0x66503f)
  gold.b(0x39302d,0,3.73,.101,4.317,1.309,.273)
  gold.label('ZLATARA|NIDAL GOLD','#f6ead7','#292523',0,4.414,.248,4.272,1.157)
  shop(82.097,-8.244,7.19,'BOUTIQUE|PINK','#552143','#e9a3c3',0xc9c2af)
  shop(90.511,-4.289,9.141,'MUŠKI FRIZERSKI SALON','#f2efe8','#473932',0x9f785e)
  const clothes=shop(106.38,-4.27,10.39,'K I D S','#f7e6e7','#ae4658',0x7e4a43)
  clothes.b(0x883242,0,2.865,.663,10.49,.134,1.622,0,false,0,.227)
  for(const [u,z] of [[62.228,-7.099],[82.46,-6.414],[103.1,-3.687],[110.1,-3.777]]){
   const rack=frame(u,z,0,h)
   for(const k of [-1,1]){
    rack.pipe(alum,[k*.879,.261,0],[k*.879,1.957,0],.037)
    rack.b(steel,k*.879,.245,0,.035,.054,.584,1,true)
   }
   rack.pipe(alum,[-.941,1.954,0],[.941,1.954,0],.038)
   for(let i=0;i<11;i++){
    const x=(i-5)*.143
    rack.b([0x284256,0x886245,0xbe5962,0xa9a099,0x443b4c][i%5],x,.809+.164*sin(i*4.57),0,.126,.875,.434,4,true)
    rack.pipe(alum,[x,1.651,0],[x,1.944,0],.023)
   }
  }
  for(const [l,r,v] of frontage)walkway(l,r,v-.724,-2.53,.214,l>34)
  for(const u of [37.46,59.11,74.28,91.27,108.38]){
   const f=frame(u,-2.293)
   f.pipe(0x786252,[0,.013,0],[0,7.349,0],.108,1,false)
   f.b(0x414245,0,4.116,0,.189,.559,.184,1,true)
  }
  for(const i of [-1,1]){
   const f=frame(0,0,0,0)
   for(const [x,z] of [[19,37.46],[37.46,59.11],[59.11,74.28],[74.28,91.27],[91.27,108.38]]){
    const p=t=>[x+(z-x)*t,G(x,-2.293)+6.84-2.66*t*(1-t),-2.293+.108*i]
    for(let k=0;k<7;k++)f.pipe(night,p(k/7),p((k+1)/7),.018)
   }
  }
 }
 commit()
 // Across Paše Gogića, the two-storey glazed curtain wall, raspberry
 // projecting stairwell, ADEN parking and the fenced plot by the junction.
 section('Paše Gogića · ADEN',78,16,49)
 {
  // 39:17 to 39:40. The pink projection in review #5 is the staircase
  // of the glass-fronted shopping row, separate from the ADEN entrance.
  const h=G(46,7)
  shell(944846941,h+9.869,0xb7ac9e)
  const f=frame(48.25,6.38,PI,h),{b}=f
  b(0xb3a898,0,2.889,.084,18.413,7.021,.476)
  const raspberry=0xce4d65
  b(raspberry,-1.647,.08,.558,3.909,10.586,1.721)
  b(0x932f43,-1.647,10.655,.581,4.004,.114,1.851,1)
  for(const [x,w,y,z] of [[4.681,8.55,9.368,.564],[-6.378,5.461,8.901,.449]]){
   b(0xc1b6a5,x,y,z,w+.222,10.051-y,.653)
   b(0x544641,x,10.047,z,w+.34,.105,.741,1)
  }
  for(const y of [3.27,6.364]){
   const red=y>5
   glazing(f,4.716,y,.473,8.598,2.821,10,alum,false,red?0x245b8e:0x8fa8b5)
   glazing(f,-1.638,y,1.425,2.841,2.719,4,alum,false,red?0x375c7a:0x416981)
   for(const [x,z,w] of [[4.716,.67,8.636],[-1.638,1.649,2.871]])
    b(alum,x,y+.562,z,w,.055,.078,1)
  }
  glazing(f,-6.338,4.166,.397,4.769,3.932,5,alum,false,0x43586a)
  for(const y of [5.022,5.922,6.638])b(alum,-6.33,y,.596,4.798,.063,.081,1)
  b(0x786958,4.706,6.118,.451,8.748,.198,.626)
  b(0x7d413b,4.688,2.52,.62,8.716,.658,.643)
  // Opaque blinds visible through the first-floor corner. The adjoining
  // balcony turns ninety degrees and has horizontal rails and flowers.
  for(let j=0;j<27;j++){
   const x=5.416+j*.132
   b(j%2?0xaabcca:0xc3cecf,x,3.502+.113*cos(j*.32),.599,.092,1.907,.026,4,true)
  }
  const corner=frame(39.049,6.38,PI/2,h)
  glazing(corner,2.22,3.267,.063,4.31,2.812,5,alum,false,0x87959c)
  corner.b(0xbaac94,2.01,6.089,.493,5.25,.292,1.656)
  corner.b(0x776e66,2.39,9.805,.503,6.258,.235,1.668)
  for(let j=0;j<4;j++){
   const x=.259+j*1.14
   corner.pipe(steel,[x,6.347,1.295],[x,7.353,1.295],.054)
   corner.b(0x4c4845,x,6.49,1.317,.728,.199,.249,4,true)
   for(let k=-2;k<=2;k++)corner.b([0x6e7845,0xd84e7a,0xb5266a,0x9b4047][(j+k+6)%4],
    x+k*.143,6.557+.056*sin(k+j),1.448,.36,.36,.41,4,true,k+j,0,0,shoot)
  }
  for(let j=0;j<4;j++)corner.pipe(alum,[-.432,6.59+j*.237,1.29],[4.364,6.59+j*.237,1.29],.049)
  for(let i=0;i<20;i++)corner.b(0x65615c,-.17,6.403+i*.161,.673,.112,.055,1.324,1,true)
  for(const [x,z,w] of [[-6.388,.218,4.87],[-1.651,1.43,3.736],[1.556,.276,2.45],[4.02,.278,2.241],[7.138,.276,3.683]]){
   glazing(f,x,.267,z,w,2.278,3,white,true)
   b(0x877569,x,.076,z+.214,w+.132,.219,.651)
  }
  for(const [x,w] of [[7.012,3.618],[3.797,2.486],[1.107,2.387]]){
   f.label('ZAVJESE I PARAVANI','#8c2534','#ece9df',x,2.831,.976,w,.55)
  }
  f.label('FISKALIZACIJA','#a53b63','#eae5db',7.086,2.303,.89,3.146,.446)
  f.label('MUŠKI I ŽENSKI|FRIZERSKI SALON','#d6c982','#61604b',-6.436,3.399,.643,4.773,1.042)
  for(let i=0;i<3;i++)f.label('M E L I','#eeeae0','#262723',-2.88+i*1.233,2.421,1.683,1.173,.532)
  ac(f,-8.712,3.126,.647)
  // Clothes on headless display forms, folded goods on pavement stands.
  for(const [x,z] of [[-2.777,2.056],[-.376,2.031],[4.215,.813],[4.808,.796],[5.389,.793]]){
   const color=x<0?0xf4f0e6:x>4.7?0x2d5798:0x323a48
   b(steel,x,.26,z,.254,.051,.288,1,true)
   f.pipe(steel,[x,.286,z],[x,1.391,z],.033)
   b(color,x,.986,z,.374,.531,.214,4,true)
   b(color,x,1.344,z,.513,.231,.243,4,true)
   b(cream,x,1.538,z,.146,.129,.124,4,true)
   if(x<0){
    b(white,x,.223,z+.357,1.229,.259,.605,0,true)
    for(let j=-2;j<=2;j++)for(let k=0;k<2;k++)b((j+k)%2?0x373641:0x968175,x+j*.192,.491+k*.068,z+.347,.173,.065,.472,4,true)
   }
  }
  collider(49.904,5.652,3.905,1.53)
  walkway(39.022,57.552,2.562,6.638,.213)
  // ADEN, 40:03 to 40:10. The upper storey has a smooth left side
  // with raised lettering. Only the right return uses ribbed metal.
  const H=G(88,19.458)
  shell(238961863,H+8.937,0xc5beb3,0x868887)
  const aden=frame(88.426,19.48,PI,H),a=aden.b
  a(0xc98f88,0,-.318,.28,46.943,3.687,.734)
  a(0x915f5e,0,.137,.669,46.893,.273,.082)
  a(0xd2cec4,-6.264,3.31,.648,34.529,5.919,1.417)
  a(0xa19a91,-6.297,3.279,.867,34.528,.127,1.047,1)
  a(0x817e77,0,9.168,.409,47.231,.137,2.403,1)
  a(0xb8bdc0,17.135,3.517,.703,12.549,5.679,1.691,1)
  for(let j=0;j<93;j++)a(0x989ea3,10.991+j*.134,3.552,1.558,.026,5.539,.044,1,true)
  a(0x445555,17.162,.244,.702,12.22,3.159,.108,1)
  for(let j=0;j<3;j++)a(0x717c78,11.251+j*5.407,3.064,1.131,.175,.537,.612,1)
  // Pair of curtain wall bays with offset center mullion and two fanlights.
  for(const x of [2.434,7.914]){
   glazing(aden,x,.322,1.438,5.222,6.784,4,0xb9bfc0,false,0x1f4e73)
   for(const y of [2.63,3.778,5.463])a(0xb7b9ae,x,y,1.652,5.257,.068,.082,1)
   for(let j=0;j<4;j++)a([0x394c52,0x3d5964,0x28435b,0x314340][j],
    x+(j-1.5)*1.303,.37,1.56,1.224,2.176,.019,2,true)
   glazing(aden,x,.282,1.642,3.187,2.204,4,alum,true,0x213038)
   for(const k of [-1,1]){
    a(steel,x+k*.103,.721,1.91,.056,.871,.111,1,true)
    aden.pipe(steel,[x+1.766*k,2.912,1.596],[x+1.766*k,2.591,2.821],.059)
   }
   for(let j=0;j<8;j++){
    const p=(t,z)=>[x+(t-4)*.468,2.541+.241*sin(t*PI/8),z]
    aden.f(0x33464d,[p(j,1.683),p(j,2.909),p(j+1,2.909),p(j+1,1.683)],1)
    aden.pipe(alum,p(j,2.916),p(j+1,2.916),.056)
   }
  }
  a(white,5.17,.213,1.615,.274,6.924,.316,1)
  a(0x474b4a,5.162,.159,2.411,10.889,.126,1.688,1)
  // Raised, sloping serif lettering cut from narrow polygon strips. The
  // reverse faces and sides give the A counter and D bowl real depth.
  function stroke(x,pts){
   const p=(q,z)=>[x+q[0]+.223*q[1],6.986+q[1],z]
   for(let j=0;j<pts.length;j++){
    const q=pts[j],r=pts[(j+1)%pts.length]
    aden.f(0x0f2c20,[p(q,1.35),p(r,1.35),p(r,1.535),p(q,1.535)],1)
   }
   aden.f(0x175033,pts.map(q=>p(q,1.535)),1)
  }
  function stem(x,l,r,b=0,t=1.337){stroke(x,[[l,b],[r,b],[r,t],[l,t]])}
  const L=-14.871
  stroke(L,[[0,0],[.105,0],[.63,1.337],[.517,1.337]])
  stroke(L,[[.484,1.337],[.836,1.337],[1.179,0],[.831,0]])
  stem(L,.198,.882,.377,.497)
  stem(L,-.148,.279,0,.074);stem(L,.731,1.281,0,.074)
  const D0=L+1.865
  for(const x of [D0,L+3.73]){
   stem(x,0,.347);stem(x,-.124,.61,0,.09);stem(x,-.124,.61,1.247,1.337)
  }
  const curve=(j,r)=>[.557+r*cos(-PI*.5+j*PI/14),.6685+(.6685-(.695-r)*.245)*sin(-PI*.5+j*PI/14)]
  for(let j=0;j<14;j++)stroke(D0,[curve(j,.695),curve(j+1,.695),curve(j+1,.348),curve(j,.348)])
  const E=L+3.73
  stem(E,.239,1.083,1.247,1.337);stem(E,.238,1.083,0,.09)
  stem(E,.262,.798,.619,.714);stem(E,.719,.808,.416,.935)
  stem(E,.998,1.091,1.045,1.327);stem(E,.998,1.091,0,.294)
  const N=L+5.589
  stem(N,0,.102);stem(N,1.069,1.171)
  stroke(N,[[.023,1.337],[.384,1.337],[1.163,.044],[.799,.044]])
  stem(N,-.134,.368,0,.085);stem(N,.898,1.306,1.252,1.337)
  stem(N,-.115,.449,1.252,1.337)
  // Main CM board on corrugated cladding. Separate panes below remain dark.
  aden.label('cm','#f8f4ee','#b03640',16.811,6.669,1.724,7.032,2.678)
  aden.label('COSMETIC MARKET','#223249','#e8e3df',16.749,5.567,1.74,4.973,.409)
  for(const t of [-1,1])aden.pipe(white,[19.297,6.611+t*.258,1.802],[19.788,6.611,1.802],.055)
  aden.pipe(white,[18.733,6.611,1.802],[19.72,6.611,1.802],.055)
  // West end of the public frontage and the recessed butcher's doorway.
  glazing(aden,-18.235,4.563,1.37,3.277,1.975,3,alum,false,0x384753)
  glazing(aden,-17.929,.268,.671,3.121,2.213,3,alum,true,0x354448)
  aden.label('OTVORENO','#2b3239','#ddd7c8',-17.929,2.655,.957,3.186,.49)
  aden.label('MESNICA','#eee4cb','#5d4032',-21.039,3.008,.897,2.849,.384)
  ac(aden,-22.664,2.603,.929)
  for(let j=0;j<3;j++)a(0xbda889,-17.929,.14+j*.077,1.416-j*.176,3.437,.105,1.43-j*.297)
  for(const t of [-1,1]){
   aden.pipe(0x855449,[-17.929+t*1.92,.211,1.852],[-17.929+t*1.92,1.17,1.852],.063)
   aden.pipe(0x855449,[-17.929+t*1.92,1.17,1.852],[-17.929+t*1.92,1.374,.728],.067)
  }
  for(let j=0;j<12;j++)aden.pipe(steel,[-12+j*.188,.226,1.076],[-11.687+j*.188,2.218,.702],.014)
  for(let j=0;j<7;j++)aden.pipe(steel,[-12+.05*j,.233+j*.328,1.085-j*.063],[-9.94+.05*j,.233+j*.328,1.085-j*.063],.017)
  // Small steel canopy light, right-facing entrance arrow and parking notice.
  a(white,-1.569,2.742,1.484,2.359,1.781,.154,1)
  aden.label('ADEN|ULAZ SA PARKINGA','#a23033','#f1ede4',-1.569,3.979,1.583,2.271,.918)
  a(0xa4373e,-1.964,3.148,1.591,1.334,.169,.026)
  aden.f(0xa4373e,[[-1.408,2.923,1.614],[-.522,3.222,1.614],[-1.408,3.487,1.614]])
  aden.pipe(steel,[-.752,4.11,1.421],[-.752,5.19,1.613],.045)
  a(charcoal,-.752,5.133,1.78,.132,.073,.454,1,true)
  aden.label('ADEN|PARKING','#276041','#eeeae2',8.829,3.672,1.862,2.413,1.056)
  aden.label('GRATIS ZA KUPCE','#1b3425','#eeeae2',8.829,2.939,1.862,2.413,.413)
  // Setback plant room and lighter service strips above the front roofline.
  a(0xbdbab2,-10.129,8.92,-4.438,12.928,1.128,5.317)
  a(charcoal,-10.129,10.041,-4.437,13.052,1.021,5.521,1)
  for(let j=0;j<5;j++)a(j%2?0xb4b0aa:0xdddad2,-15.352+j*2.589,9.269,-1.715,2.579,.639,.141,1)
  a(cream,-9.461,11.08,-5.367,2.092,1.019,2.691)
  for(let j=0;j<6;j++)a(alum,-10.382+j*.361,11.566,-5.019,.058,.088,3.681,1,true,0,.337)
  collider(88.426,19.12,46.956,.74)
  collider(83.239,18.236,11.191,1.341)
  // The street parking island and the three flagpoles frame the entrance.
  for(let i=0;i<3;i++){
   const u=96.311+1.897*i
   const pole=frame(u,5.011)
   pole.pipe(white,[0,.064,0],[0,8.576,0],.107,1,false)
   for(let j=0;j<13;j++){
    const pos=(j,y)=>[.047+.095*j,8.443-y*.028-.161*j/13,.114*sin(j*.624+y*.021)-y*.002]
    const k=i===1?0x6e77a3:0xeee6d9
    pole.f(k,[pos(j,0),pos(j,128),pos(j+1,128),pos(j+1,0)],4)
    if(i===1){
     const v=pos(j,26),w=pos(j+1,26)
     const offset=p=>[p[0],p[1],p[2]-.027]
     pole.f(0xe4cb77,[v,w,pos(j+1,28+4*(j+1)),pos(j,28+4*j)].map(offset),4)
    }
   }
  }
  const park=frame(0,0,0,0)
  for(let j=0;j<12;j++){
   const l=64.86+j*2.899,r=l+2.899
   const pos=(u,v)=>[u,G(u,v)+.137,v]
   for(const [v,V] of [[3.078,8.817],[8.817,13.062],[13.062,17.394]])
    park.f(0x676866,[pos(l,v),pos(l,V),pos(r,V),pos(r,v)],3)
   if(j<11)park.pipe(white,pos(l,4.719),pos(l,9.695),.079,0,true)
   if(j<11)park.b(0xc4c1b4,l+1.435,G(l,3)-.02,3.107,2.846,.247,.194)
  }
  walkway(64.86,95.812,2.553,4.643,.232)
  walkway(64.86,111.927,17.394,19.47,.236)
  walkway(95.812,99.735,3.278,6.211,.218)
  surfaces.push([64.86,99.648,3.078,17.394,.137])
  const mast=frame(94.573,4.041)
  mast.pipe(white,[0,.221,0],[0,8.964,0],.103,1,false)
  mast.pipe(white,[0,8.963,0],[-.751,9.16,.598],.092,1,false)
  mast.b(steel,-.854,9.109,.691,.704,.117,.318,1)
  mast.b(white,-.854,9.088,.69,.638,.036,.28,4)
  const traffic=frame(98.756,4.214,PI)
  traffic.pipe(steel,[0,.161,0],[0,2.43,0],.062)
  traffic.pipe(white,[0,2.52,-.056],[0,2.52,0],.76)
  traffic.pipe(0x21518c,[0,2.52,0],[0,2.52,.055],.703)
  for(const t of [-1,1])traffic.pipe(white,[.075,2.52+t*.171,.094],[.226,2.515,.094],.054)
  traffic.pipe(white,[-.229,2.515,.094],[.217,2.515,.094],.067)
  if(city.adenConcept!==false){
   // Site-specific adaptation of Brčaninović's Parkhaus study. Six
   // above-grade levels include the two existing retail storeys. Upper
   // decks are scenic, and the stepped footprint stops at ADEN's own roof.
   const outline=[[-23.39,.51],[23.373,.51],[23.373,-37.258],[3.407,-37.258],
    [2.067,-36.006],[2.067,-33.882],[-.48,-33.882],[-.48,-26.946],
    [-9.893,-26.946],[-11.494,-25.154],[-11.494,-10.211],[-22.215,-10.211],[-23.39,-9.171]]
   const tris=T.ShapeUtils.triangulateShape(outline.map(p=>new T.Vector2(...p)),[])
   const base=9.297,step=3.014,roof=base+step*4
   function slab(y){
    for(const tri of tris){
     const plane=d=>tri.map(i=>[outline[i][0],y+d,outline[i][1]])
     aden.f(0x737777,plane(.222),3);aden.f(0x706f6c,plane(0))
    }
    outline.forEach(([x,z],i)=>{
     const [r,v]=outline[(i+1)%outline.length]
     aden.f(0xd0cec4,[[x,y,z],[r,y,v],[r,y+.223,v],[x,y+.223,z]])
    })
   }
   for(let i=0;i<=4;i++)slab(base+i*step)
   // The service cores, columns and individual beams remain visible
   // through the screen gaps when viewed from the opposite footway.
   a(0x535552,3.59,base,-5.226,18.467,roof-base+.22,3.324)
   a(0x70716c,10.012,base,-23.69,10.027,roof-base+.22,10.112)
   for(const x of [-22.817,-17.098,-11.48,-5.736,0,5.736,11.48,17.098,22.817]){
    for(const z of [-.343,-9.258,-17.341,-25.617,-36.113]){
     if((x< -11&&z< -10)||(x<2&&z< -27))continue
     a(0xb9b8b1,x,base,z,.382,roof-base,.391)
    }
   }
   for(let i=0;i<4;i++){
    const y=base+i*step
    a(0x878983,0,y+step-.267,-.452,45.986,.268,.435)
    a(0x999b99,22.736,y+step-.267,-18.503,.458,.268,36.858)
    for(const x of [-19.884,-13.963,-8.588,-2.663,3.203,8.516,14.351,19.466]){
     a(0xe1d7be,x,y+step-.085,-2.131,1.692,.064,.114,0,true)
    }
   }
   // Solar arrays use individual dark blue glass laminates, silver
   // inter-module channels and inclined rails. Keep roof service aisles.
   function solar(f,x,y,z,n,m,pitch){
    const W=1.108,D=1.932,t=cos(pitch),s=sin(pitch)
    for(let j=0;j<m;j++){
     const v=(j+.5-m*.5)*D
     for(let i=0;i<n;i++){
      const color=(i+j)%3===0?0x243851:0x192f48
      f.b(color,x+(i+.5-n*.5)*W,y-s*v,z+t*v,W-.035,.084,D-.035,2,false,0,pitch)
     }
    }
    for(let j=0;j<=m;j++){
     const v=(j-m*.5)*D
     f.b(0x97a3a9,x,y-s*v-.043,z+t*v,n*W+.051,.117,.039,1,false,0,pitch)
    }
    for(let j=0;j<=n;j++)f.b(0x8b979e,x+W*(j-n*.5),y-.034,z,.047,.131,D*m+.043,1,false,0,pitch)
   }
   for(const z of [-4.756,-12.157,-19.561,-26.974,-33.226]){
    const groups=z> -10?[-16.19,-5.773,4.723,15.122]:z> -24?[-5.773,4.723,15.122]:[8.192,18.056]
    for(const x of groups){
     solar(aden,x,roof+.949,z,8,2,.194)
     for(const k of [-1,1])a(alum,x+k*3.587,roof+.412,z,.085,.113,3.756,1,true,0,.192)
     for(const k of [-1,1])for(const m of [-1,1])a(steel,x+k*3.587,roof+.202,z+1.513*m,.133,.731-.283*m,.14,1,true)
    }
   }
   // Public EV bays at the outer end of the parking. Each post is
   // between adjacent parking spots, behind the front bumper line.
   const charge=frame(69.208,7.206,0)
   for(const x of [-4.308,-1.449,1.449,4.308]){
    charge.b(0x535e63,x,.127,2.618,.165,2.989,.215,1)
    charge.b(steel,x,3.102,0,.178,.169,5.755,1,false,0,-.086)
    charge.pipe(0x788285,[x,2.016,2.603],[x,3.011,-.016],.122)
    charge.b(0xd4dbd8,x,.171,2.387,.336,1.307,.337,0,true)
    charge.b(0x1c3542,x,1.052,2.173,.285,.332,.082,2,true)
    charge.b(0x2ac58b,x,1.446,2.174,.248,.044,.067,1,true)
    collider(69.208+x,9.695,.371,.612)
   }
   solar(charge,0,3.514,0,8,3,-.086)
   // Entry booth by the charging aisle, off the public footway.
   const booth=frame(60.45,11.621,PI)
   booth.b(0x3c4246,0,.08,0,2.464,2.792,2.582,1)
   glazing(booth,0,1.042,1.303,2.027,1.399,2,alum,false,0x405562)
   for(const angle of [-PI*.5,PI*.5]){
    const side=frame(60.45+Math.sign(-angle)*1.238,11.621,angle)
    glazing(side,0,.965,.018,2.127,1.497,2,alum,false,0x546974)
   }
   booth.b(0xddd9cb,0,2.868,0,3.586,.164,3.782)
   solar(booth,0,3.312,0,3,2,-.098)
   collider(60.45,11.621,2.509,2.666)
   // Vertically folded ivory rainscreen. A continuous shadow gap
   // separates each dark grille from the projecting white returns.
   const ivory=0xebe9dd,graphite=0x252a2c,pearl=0xcac7bd
   const wallH=roof-base+.256
   function screen(x,z,r,v){
    const dx=r-x,dz=v-z,len=hypot(dx,dz),yaw=atan2(dz,dx)
    const X=(x+r)/2,V=(z+v)/2
    function panel(t,l,d,h,w,b,k=0,near=false,Y=base){
     a(t,X+l*dx/len-d*dz/len,Y,V+l*dz/len+d*dx/len,w,h,b,k,near,yaw)
    }
    const count=Math.max(1,Math.round(len/4.361)),slot=len/count
    panel(graphite,0,.019,wallH,len,.102,1)
    for(let i=0;i<count;i++){
     const mid=(i+.5)*slot-len*.5
     const w=slot*.303
     panel(ivory,mid,.164,wallH,w,.25)
     for(let j=0;j<4;j++){
      const q=mid+w*((j+.5)/4-.5)
      panel(j%2?pearl:ivory,q,.328,wallH,.052,.258,1,true)
     }
     for(const k of [-1,1]){
      const l=mid+k*slot*.455
      panel(ivory,l,.19,wallH,slot*.091,.29)
      panel(0xbdbcb8,l-k*slot*.041,.296,wallH,.051,.245,1)
      for(let j=0;j<4;j++){
       const q=mid+k*slot*(.189+.062*j)
       panel(0x52575a,q,.109,wallH-.14,.032,.128,1,true,base+.061)
      }
     }
    }
    for(let j=0;j<=4;j++){
     const tall=j===0||j===4?.281:.106
     panel(j===0||j===4?ivory:graphite,0,.218,tall,len,.278,1,false,base+j*step)
    }
    // Slim steel roof fence following the same irregular edge.
    for(let j=0;j<=3;j++)panel(graphite,0,.001,.032,len,.043,1,j!==3,roof+.389+j*.246)
    for(let j=0;j<=ceil(len/.976);j++)panel(graphite,len*(j/ceil(len/.976)-.5),.005,1.009,.041,.039,1,true,roof+.174)
    for(let j=0;j<ceil(len/.162);j++){
     const l=len*(j/ceil(len/.162)-.5)
     panel(0x343a40,l,.001,.818,.019,.026,1,true,roof+.328)
    }
   }
   screen(-15.8,.51,6.597,.51)
   screen(14.203,.51,23.373,.51)
   for(let j=1;j<outline.length-1;j++)screen(...outline[j],...outline[j+1])
   // Golden rounded end drum on the left, with a narrow dark reveal
   // along the canopy and individual upright radial blades.
   const drumX=-19.417,drumZ=-3.232,R=4.508
   a(0xa47a26,drumX,base,drumZ,R*2,wallH,R*2,1,false,0,0,0,new city.T.CylinderGeometry(.5,.5,1,56))
   a(0xbe8a27,-17.122,base,-1.764,3.491,wallH,5.354,1)
   for(let j=0;j<=46;j++){
    const rad=-1.449+3.592*j/46,p=cos(rad),q=sin(rad)
    a(j%4===0?0xc79222:0xe4af39,drumX-(R+.134)*p,base,drumZ+(R+.134)*q,.336,wallH,.092,1,false,-rad)
    if(j%2===0)a(graphite,drumX-R*p,roof+.221,drumZ+R*q,.041,.973,.041,1,true)
    if(j===46)continue
    const next=rad+3.592/46
    for(const y of [roof+.379,roof+1.174]){
     aden.pipe(graphite,[drumX-R*p,y,drumZ+R*q],[drumX-R*cos(next),y,drumZ+R*sin(next)],.043)
    }
   }
   for(const x of [-22.822,-15.64,-7.758,11.184,22.825]){
    a(graphite,x,.121,1.856,.417,3.347,.489,1)
    a(0x505559,x,.121,1.832,.491,.267,.594)
    collider(88.426-x,17.624,.451,.536)
   }
   a(graphite,-11.813,3.286,1.419,23.48,.245,1.15,1)
   a(graphite,17.02,3.287,1.419,12.063,.245,1.146,1)
   // Deep charcoal stair core with three unequal vertical luminaires.
   const core=11.963
   a(graphite,core,3.515,1.721,2.316,roof-3.118,2.237,1)
   a(0x232525,core,roof+.362,1.731,2.486,.185,2.342,1)
   const glow=new city.T.MeshBasicMaterial({color:0xfff1c5,toneMapped:false})
   const ribbons=[]
   for(let j=0;j<3;j++){
    const x=core-.571+j*.571,y=4.054+j*.737,Y=roof-.693-j*.612
    a(0x948565,x,y-.071,2.856,.103,Y-y+.151,.093,1)
    for(const [l,t] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]])
     ribbons.push(...aden.p(x+.042*(l-.5),t?Y:y,2.913))
   }
   mesh(part.body,ribbons,null,null,glow,false)
   // Five glazed storeys. Two real stair flights and a half landing
   // per level are visible through a lightly tinted curtain wall.
   const shaft=8.491,w=4.258,Y0=4.145,shaftTop=roof+1.609,rise=(shaftTop-Y0)/5
   a(0x343b3d,shaft,Y0,1.714,w,shaftTop-Y0,.141)
   for(const k of [-1,1])a(0xd8cdba,shaft+k*(w*.5-.155),Y0,2.641,.311,shaftTop-Y0,2.005)
   a(0xd8cdba,shaft,shaftTop-.312,2.621,w,.334,2.053)
   a(0xd8cdba,shaft,Y0,2.621,w,.222,2.053)
   for(let j=0;j<5;j++){
    const y=Y0+.211+j*rise
    a(0xadb3b1,shaft,y-.097,2.633,w-.412,.119,1.611,1)
    a(0xb9bdb5,shaft+1.48,y+rise*.5-.164,2.611,.631,.157,1.597,1)
    for(const k of [0,1]){
     const x=shaft+(k?1.293:-1.293),X=shaft+(k?-1.293:1.293)
     const h=y+k*.5*rise,z=2.253+k*.791
     for(let t=0;t<10;t++)a(0xb6bdbc,x+(X-x)*(t+.5)/10,h+rise*.05*t,z,.278,.105,.761,1,true)
     for(const level of [-.08,.716])aden.pipe(0xb9bcba,[x,h+level,z+.363],[X,h+level+.5*rise,z+.363],level>0?.04:.107,1,false)
     for(let t=0;t<=4;t++)a(0xbec5c2,x+(X-x)*t*.25,h+t*rise*.125,z+.36,.027,.744,.027,1,true)
    }
    a(0x485151,shaft,y,3.545,w-.541,.078,.111,1)
   }
   for(let j=-1;j<=1;j++)a(0x485151,shaft+j*.887,Y0,3.561,.063,shaftTop-Y0,.106,1)
   const glassPanel=[]
   for(const [i,j] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]])
    glassPanel.push(...aden.p(shaft+(i-.5)*(w-.619),Y0+.227+j*(shaftTop-Y0-.562),3.583))
   const glazingMat=new city.T.MeshStandardMaterial({transparent:true,opacity:.237,roughness:.183,
    metalness:.39,depthWrite:false,color:0x84afbb,side:city.T.DoubleSide})
   mesh(part.body,glassPanel,null,null,glazingMat,false)
   a(0x373e40,shaft,3.876,2.218,w+.101,.284,3.036,1)
   // Low hedge and modern single-arm light next to the solar canopy.
   for(let j=0;j<12;j++){
    charge.b(0x565950,-5.395,.113,-2.363+j*.423,.597,.259,.427)
    charge.b(j%2?0x49633c:0x48643c,-5.395,.355,-2.363+j*.423,.617,.579+.017*sin(j),.44,4)
   }
   collider(63.813,7.166,.601,5.218)
   for(const u of [63.209,74.55]){
    const pole=frame(u,4.967)
    pole.pipe(graphite,[0,.112,0],[0,5.822,0],.094,1,false)
    pole.b(graphite,0,5.814,.483,.264,.126,1.268,1)
    pole.b(white,0,5.792,.539,.237,.032,.939,4)
   }
   for(const j of [-1,0,1]){
    const l=69.208+j*2.899-1.346,r=l+2.703
    const p=(u,v)=>[u,G(u,v)+.152,v]
    park.f(0x458362,[p(l,4.774),p(l,9.576),p(r,9.576),p(r,4.774)],3)
    for(let k=0;k<4;k++){
     const x=l+.114+k*.616
     park.f(0x93b38c,[p(x,4.874),p(x+.415,5.382),p(x+.581,5.382),p(x+.174,4.874)],3,true)
    }
   }
  }
  // Paše Gogića at 40:17. The footage shows a fenced lawn with white
  // stones. Marker placement and profiles are estimated, no inscriptions.
  {
  const L=99.735,R=113.36,B=3.818,F=17.394,lo=106.32,hi=107.67
  // Keep the recycling bay outside the fence and preserve the public path.
  walkway(L,116.468,2.553,B,.217)
  walkway(R,116.468,B,F,.263)
  const groundAt=(u,v,h=.241)=>[u,G(u,v)+h,v]
  function lawn(a,b){
   const nx=ceil((b-a)/1.5),nz=ceil((F-B)/1.5)
   const at=(i,j)=>groundAt(a+(b-a)*i/nx,B+(F-B)*j/nz)
   for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    const hue=[0x859557,0x89995a,0x849353,0x8b9858][(i*13+j*7+i*j)%4]
    park.f(hue,[at(i,j),at(i,j+1),at(i+1,j+1),at(i+1,j)],5)
   }
   surfaces.unshift([a,b,B,F,.241])
  }
  lawn(L,lo);lawn(hi,R)
  walkway(lo,hi,B,F,.245)
  for(let i=0;i<4;i++)for(let j=0;j<3;j++){
   const u=101.4+i*3.568+.126*sin(i*4+j),v=5.67+4.229*j
   if(i===3&&j===1)continue
   const yaw=.041*sin(i+j),f=frame(u,v,yaw),h=.72+.15*sin(j*5+i)
   const marble=[0xe1ded2,0xe9e6df,0xd8d7d0,0xe3dfcd][(i+3*j)%4]
   f.b(0xbeb9ab,0,.187,0,.52,.163,.38)
   f.b(marble,0,.344,0,.255,h,.191)
   f.b(white,0,.329+h,0,.31,.089,.249)
   if((i+j)%3){
    f.b(marble,0,.41+h,0,.34,.197,.302,4,false,0,0,0,crown)
    f.b(white,0,.557+h,0,.147,.107,.147,0,true)
   }else f.b(marble,0,.398+h,0,.303,.24,.211,0,false,0,0,0,pine)
   f.b(marble,0,.207,1.86,.219,.47,.158)
   f.b(0x727e47,0,.224,.942,.914,.126,1.8,4,false,0,0,0,crown)
   for(const sign of [-1,1])f.b(0xbbb7aa,.48*sign,.193,.927,.075,.137,2.08,0,true)
   for(const z of [-.095,1.95])f.b(0xc9c6b9,0,.193,z,.93,.137,.076,0,true)
   collider(u-.93*sin(yaw),v+.93*cos(yaw),1.05,2.15,yaw)
  }
  // Fence rails and stone plinth follow the grade, with a clear gate.
  function fenceRun(x,z,X,Z){
   const dx=X-x,dz=Z-z,d=hypot(dx,dz),n=ceil(d/1.53),yaw=atan2(dz,dx)
   collider((x+X)*.5,(z+Z)*.5,d,.18,yaw)
   for(let i=0;i<=n;i++){
    const u=x+i*dx/n,v=z+i*dz/n,t=frame(u,v,yaw)
    if(i<n||u===lo){
     t.b(0x335946,0,.262,0,.074,1.099,.074,1)
     t.b(0x657463,0,1.361,0,.1,.042,.1,1,true)
    }
    if(!i)continue
    t.b(0x9b9b89,-d/n/2,.036,0,d/n+.009,.3,.158)
    const slope=G(u-dx/n,v-dz/n)-t.h
    for(const h of [.42,1.248])t.pipe(0x315c45,[-d/n,h+slope,0],[0,h,0],.045,1,false)
    for(let k=1;k<9;k++)t.b(0x426b52,-d/n*k/9,.405+slope*k/9,0,.023,.88,.023,1,true)
   }
  }
  fenceRun(L,B,lo,B);fenceRun(hi,B,R,B);fenceRun(R,B,R,F)
  fenceRun(R,F,L,F);fenceRun(L,F,L,B)
  }
  for(let j=-3;j<=3;j++)frame(114.193,j*.771).b(0xe2daca,0,.095,0,2.721,.021,.398,3)
  const stop=frame(114.566,-2.997,-PI/2)
  stop.pipe(steel,[0,.115,0],[0,2.523,0],.069,1,false)
  for(let j=0;j<8;j++){
   const p=(i,r,z)=>[r*cos(PI*(i+.5)/4),2.571+r*sin(PI*(i+.5)/4),z]
   for(const [r,t,z] of [[.416,white,0],[.381,0xb62224,.016]])
    stop.f(t,[[0,2.571,z],p(j,r,z),p(j+1,r,z)])
  }
  stop.label('STOP','#ffffff','#b62224',0,2.579,.028,.626,.226)
 }
 commit()
 // 32:20 through 33:00. The blue-grey corner, pharmacy direction blade
 // and raised panels stand opposite the mesh fence on I ulica.
 section('I ulica · ugao kod apoteke',1,-389,32)
 {
  const h=G(5,-383),f=frame(3.589,-382.127,PI/2,h)
  shell(944714996,h+4.908,0x42575e)
  const g=frame(8.247,-387.442,PI,h)
  for(const [p,w] of [[f,10.663],[g,9.519]]){
   p.b(0x3d565d,0,.062,.199,w,5.123,.465)
   p.b(0x546269,0,.197,.494,w,.469,.171)
   for(const y of [3.433,3.684,5.066])p.b(0xc0c7c4,0,y,.498,w+.239,.108,.332)
   for(let i=-2;i<=2;i++){
    const x=i*w/5
    p.b(0x71818a,x,3.952,.456,w*.156,.894,.082)
    p.b(0x4a626b,x,4.007,.507,w*.146,.782,.076)
   }
   glazing(p,-1.784,.458,.557,3.528,2.715,3,white,true)
   p.b(0x435a62,2.111,1.554,.55,3.341,.984,.211)
  }
  for(let j=0;j<5;j++)g.b(0xb3b3a4,-1.721,.072,.889+.218*j,3.689,.418-j*.077,.529)
  const roof=frame(8.27,-382.178,0,h)
  for(const s of [-1,1]){
   roof.f(0x685442,[[-5.392,5.167,s*5.819],[5.392,5.167,s*5.819],[.453,7.49,s*1.109],[-.521,7.49,s*1.109]])
   roof.f(0x6f5947,[[s*5.392,5.167,-5.819],[s*5.392,5.167,5.819],[s*.527,7.49,1.109],[s*.527,7.49,-1.109]])
  }
  roof.b(0x694d3b,0,7.43,0,1.27,.172,2.46)
  const sign=frame(fence(-391)+.129,-391,PI)
  sign.b(white,0,2.186,0,1.185,2.017,.113)
  sign.pipe(steel,[.586,.109,0],[.586,4.226,0],.064,1,false)
  // The sign reads APOTEKA BIOPHARM in two vertical stacks.
  const [i,j]=print('vert-pharmacy','#fff','#fff')
  for(const [offset,word] of [[122,'APOTEKA'],[375,'BIOPHARM']]){
   brush.fillStyle='#142b54';brush.font='bold 16px Arial'
   for(let k=0;k<word.length;k++){
    const y=j+12+(102*k/(word.length-1))
    brush.save?.()
    brush.translate?.(i+offset,y)
    brush.scale?.(7.73,1)
    brush.fillText(word[k],0,0,16)
    brush.restore?.()
   }
  }
  sign.label('vert-pharmacy','#fff','#fff',0,3.183,.074,1.173,1.983)
 }
 commit()
 // 36:25 through 37:14, the IN VIVO station, is built whole in pink-station.js.
 // The long factory fence. A cutout wire texture is sampled at a constant
 // mesh pitch over terrain-following strips. Posts and tension wire are 3D.
 const size=128,links=new Uint8Array(size*size*4)
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const id=(j*size+i)*4,x=(i+j)%32,z=(i+size-j)%32
  links[id]=80;links[id+1]=81;links[id+2]=66
  links[id+3]=min(x,z)<2?255:0
 }
 const wire=new T.DataTexture(links,size,size)
 wire.wrapS=wire.wrapT=T.RepeatWrapping;wire.minFilter=T.LinearMipMapLinearFilter
 wire.generateMipmaps=true;wire.needsUpdate=true
 const grid=new T.MeshStandardMaterial({map:wire,side:T.DoubleSide,roughness:.817,metalness:.237,alphaTest:.331})
 for(const [start,end] of ranges){
  section('I ulica · ograda '+start,fence(start),(start+end)/2,56)
  const n=ceil((end-start)/2.832),f=frame(0,0,0,0)
  const vertices=[],coords=[]
  for(let j=0;j<=n;j++){
   const v=start+(end-start)*j/n,x=fence(v),y=G(x,v)
   f.b(0x534d42,x,y-.044,v,.093,2.047,.096,1,false)
   f.b(0x827d70,x,y-.068,v,.269,.222,.282,0,true)
   if(j===n)continue
   const z=start+(end-start)*(j+1)/n
   f.pipe(0x584f44,[x,y+1.928,v],[fence(z),G(fence(z),z)+1.928,z],.039,1,false)
   for(const [t,h] of [[v,.067],[v,1.938],[z,1.938],[v,.067],[z,1.938],[z,.067]]){
    vertices.push(fence(t),G(fence(t),t)+h,t)
    coords.push(t/.556,h/.614)
   }
   const vine=v< -383||sin(v*.451)+cos(v*.224)>.674
   if(vine)for(let i=0;i<(v< -383?8:4);i++){
    const k=i*4.583+v
    const X=x-.327+.285*cos(k),Z=v+1.402+1.204*sin(k*2.93)
    const h=.481+.437*(1+sin(k*.98))
    f.b([0x637039,0x4f6536,0x6d7d3e,0x355631][i%4],X,y+.234+.796*(1+sin(k*1.55)),Z,1.3,h*1.1,1.42,4,true,k,.116,.23,shoot)
   }
   if(j%3===0){
    f.b(0x7c7755,x+.212,y+.071,v,.413,.292,.858,4,true,0,0,0,crown)
    for(let k=0;k<4;k++)f.b(0x818459,x+.172,y+.164,v+.147*k,.034,.242,.026,4,true,0,.32*k)
   }
  }
  mesh(part.detail,vertices,coords,null,grid,false)
  for(let v=start;v<end;v+=12){
   const d=min(12,end-v)
   collider(fence(v+d/2),v+d/2,.104,d,-.00615)
  }
  for(let v=start+13;v<end;v+=39.5){
   const u=road(v)-4.875
   const a=frame(u,v)
   a.pipe(0x54544a,[0,.121,0],[0,8.694,0],.126,1,false)
   for(const k of [-1,1]){
    a.pipe(steel,[0,8.232,0],[0,9.581,k*3.116],.091,1,false)
    a.b(steel,0,9.454,3.11*k,.317,.196,1.095,1)
    a.b(white,0,9.423,3.109*k,.253,.041,.854)
   }
  }
  commit()
 }
 for(const p of solids)D.blocks.push([p,'walk-end-'+D.blocks.length])
 atlas.needsUpdate=true
 function height(x,z){
  if(x<71||x>203||z<83||z>203)return 0
  const [u,v]=local(x,z)
  for(const [l,r,b,f,h] of surfaces)if(u>=l&&u<=r&&v>=b&&v<=f)return h
  return 0
 }
 function tick(x,z,alt=0){
  for(const g of sections){
   const d=hypot(g.x-x,g.z-z)
   g.body.visible=d<g.r+min(1310,628+alt)
   g.detail.visible=d<g.r+116&&alt<136
  }
 }
 return {tick,height,paved:(x,z)=>height(x,z)>0}
}

// Facing Paše Gogića. The last 4.6 metres remain open for the driveway.
export const adenCars=[0,1,3,4,5,6,7,8,9].map((j,i)=>[
 ...world(66.302+j*2.899,7.181+.098*sin(i*1.708)),A+.021*cos(i*3.37)+(j===1?PI:0)
])
