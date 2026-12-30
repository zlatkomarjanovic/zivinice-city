import {inTurns} from './engine/in-turns.js'
import {spray} from './round-kit.js'
import {soften} from './soft-box.js'
import {schoolYard,preparedYard,yardPaved} from './school-yard.js'
import {schoolAccess,prepareAccess} from './school-access.js'
import {schoolBlock,outline as primaryOutline,canopyColumns} from './school-block.js'
import {burn} from './school-kit.js'
import {hash,text} from './engine/cook/ledger.js'
import {schoolPark,preparePark,parkPaved} from './school-park.js'
import {chapelBuild} from './school-chapel.js'
import {schoolLot,lotPaved,lotCars} from './school-lot.js'
import {schoolPaint} from './school-paint.js'
import {approachHeight} from './school-approach.js'
import {schoolHall,prepareHall,hallPaved,hallCars} from './school-hall.js'
import {prepareStreet,streetPaved} from './school-street.js'
import {bayHeading} from './health-links.js'
import {prepareHealth,healthPaved,healthCars,healthOffset} from './health-centre.js'
import {prepareLandmarkYard,landmarkYard,yardPaved as landmarkPaved,yardCars} from './landmark-yard.js'
import {landmarkWalls} from './landmark-walls.js'
import {prepareForecourt,forecourtPaved,forecourtCars,bezistanFront} from './bezistan-front.js'
// Živinice public landmarks. Local metres, +X east, +Z south. See schools.md.
const PRIMARY=198669882,GYM=198669884,SECONDARY=198669880,NORTH=238959780,SOUTH=238982419,CHAPEL=238691771
// These two OSM outlines have amenity=school without building=yes.
// The first is the map outline of Prva osnovna, one height of 10.94 m, used until
// December 2026. The collision now follows the volumes measured in the drone film.
const missing=[
 [[[-438.52,-715.4],[-466.46,-712.31],[-471.12,-754.21],[-465.74,-754.81],[-466.01,-757.15],[-461.28,-757.67],[-461.77,-762.12],[-441.47,-764.35],[-441.14,-761.31],[-397.03,-766.13],[-397.42,-769.67],[-381.08,-771.45],[-377.98,-743.21],[-394.43,-741.42],[-395.29,-749.26],[-457.33,-742.5],[-455.6,-726.69],[-439.95,-728.39]],PRIMARY],
 [[[192.99,-63.07],[186.28,-83.24],[202.62,-88.64],[205.2,-80.88],[201.75,-79.74],[208.32,-60.01],[210.64,-60.77],[213.11,-53.37],[197.9,-48.35]],GYM]
]
const original=new WeakMap()
function near(p,x,z,r){
 let inside=false
 for(let i=0,j=p.length-1;i<p.length;j=i++){
  const [a,b]=p[j],[u,v]=p[i],dx=u-a,dz=v-b
  if((b>z)!==(v>z)&&x<a+(z-b)*dx/dz)inside=!inside
  const t=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
  if((a+t*dx-x)**2+(b+t*dz-z)**2<=r*r)return true
 }
 return inside
}
const hypotAmk=(x,z)=>Math.hypot(x+373.2,z+764.8)
export function prepareSchools(D){
 if(original.has(D))return
 const remove=new Set([SECONDARY,NORTH,SOUTH,CHAPEL,198669888]),sites=[]
 for(const [p,id] of D.blocks)if(remove.has(id)){
  const x=p.map(t=>t[0]),z=p.map(t=>t[1])
  sites.push({p,left:Math.min(...x)-1.36,right:Math.max(...x)+1.36,back:Math.min(...z)-1.36,front:Math.max(...z)+1.36})
 }
 original.set(D,sites)
 if(!D.circles.some(([x,z])=>Math.hypot(x+496.39,z+689.36)<1))D.circles.push([-496.39,-689.36,3.82])
 const entry=D.blocks.find(([,id])=>id===SECONDARY)
 if(entry?.[0][0][0]===135.36)entry[0]=entry[0].slice(2,-2) // open walkway under canopy
 for(const [polygon,id] of [[primaryOutline,PRIMARY],missing[1]])if(!D.blocks.some(t=>t[1]===id))D.blocks.push([polygon.map(v=>v.slice()),id])
 for(const p of canopyColumns)D.circles.push([...p,.17])
 preparedYard(D);prepareAccess(D);preparePark(D);prepareHall(D);prepareHealth(D);prepareForecourt(D);prepareStreet(D);prepareLandmarkYard(D)
 // Trees of the school grounds and the park are traced one by one, see walk-school.js.
 D.trees=D.trees.filter(([x,z,h])=>{
  if(x>-510&&x<-371&&z>-782&&z<-680)return !(x>-499&&x<-489&&z>-755&&z<-748.5)&&(x+496.39)**2+(z+689.36)**2>30&&!near(missing[0][0],x,z,.2*h)
  if(x>172&&x<221&&z>-95&&z<-43)return !near(missing[1][0],x,z,.2*h)
  return true
 })
}
// The original WebGL export is non-indexed and grouped by material. Suppress only
// triangles belonging to the old meshes, preserving chunk and directory indices.
function retire({D,chunks,mats}){
 const sites=original.get(D),valid=new Set(['white','pink','blue','flat','tile','metal','wood','glass','vitrine','sand'].map(k=>mats[k]))
 for(const [mesh,sphere] of chunks){
  if(!valid.has(mesh.material))continue
  const {x,z}=sphere.center,r=sphere.radius
  const hits=sites.filter(b=>x+r>b.left&&z+r>b.back&&x-r<b.right&&z-r<b.front)
  if(!hits.length)continue
  const a=mesh.geometry.attributes.position,b=a.array
  let changed=false
  for(let i=0;i<b.length;i+=9){
   const X=(b[i]+b[i+3]+b[i+6])/3,Z=(b[i+2]+b[i+5]+b[i+8])/3
   for(const h of hits)if(X>h.left&&X<h.right&&Z>h.back&&Z<h.front&&near(h.p,X,Z,1.32)){
    b.copyWithin(i+3,i,i+3);b.copyWithin(i+6,i,i+3)
    changed=true;break
   }
  }
  if(changed)a.needsUpdate=true
 }
}

// Only the static school-kit batches of this call. Other users of the same
// kit, including later live repairs, still emit their own geometry.
// One bit per verified replacement row, low bit first. See test-school-tiles.mjs.
const schoolRows='080019cbb9e51910e430b6cc203805373048a72ca6f7d59e6424f139b26e0ff8e69300d9ebacc1cde6ad5b85faea95915877df984c105a9bfc29cdaff249b46332a503044bda9e12014eafc1a77f2113b0870d6c63532e0535464130bebc59030a5187622e1'
function tiledCampus({facts,tileFacades,drawnRows}){
 if(!tileFacades||!drawnRows||facts?.source!=='a871a0a963ce8615'||globalThis.bakeStart)return false
 const ids=facts.rest?.['school-kit']
 if(!facts.whole?.includes('school-kit')||ids?.length!==schoolRows.length*4||hash(text(ids))!==1814725712)return false
 return drawnRows('school-kit',ids.filter((_,i)=>parseInt(schoolRows[i>>2],16)&(1<<(i&3))))
}
export function schools(city,works){return inTurns(city,schoolsSteps(city,works))}
export function* schoolsSteps(city,works){
 const {T,D,scene,ground,tex}=city
 prepareSchools(D);retire(city)
 // The AMK building is hand built (school-lot.js). The house generator leaves its outline alone.
 const others=city.excludeHouse
 city.excludeHouse=(x,z)=>hypotAmk(x,z)<5||!!others?.(x,z)
 if(tiledCampus(city))city={...city,schoolTiles:true}
 const pi=Math.PI,batches=[],surfaces=[],places=[]
 const white=0xece9de,trim=0xd4d3c9,stone=0x999a94,iron=0x3d484d,dark=0x242930,steel=0x879293,wood=0x805335
 const mat=(key,opt)=>{
  const m=new T.MeshStandardMaterial(opt);m.userData.cityFinish=key
  return m
 }
 const plaster=mat('masonry',{roughness:.83,envMapIntensity:.39})
 const pane=mat('shopGlass',{roughness:.21,metalness:.45,envMapIntensity:1.08})
 const paving=mat('paved',{map:tex.concrete_pavers_02||null,roughness:.87,color:0xd4cfca,side:T.DoubleSide})
 const unit=new T.BoxGeometry(),shrub=spray(T)
 const dummy=new T.Object3D(),paint=new T.Color()
 let body,detail,bins,Y,paths,roof,faces,tints
 function group(name,x,z,r=55){
  body=new T.Group();detail=new T.Group()
  body.name=name;detail.name=name+' · detalji'
  scene.add(body,detail);batches.push({body,detail,x,z,r})
  bins=new Map();paths=[];roof=[];faces=[];tints=[]
 }
 function mesh(g,m,layer=body,shadow=true){
  const o=new T.Mesh(g,m);o.castShadow=shadow;o.receiveShadow=true;layer.add(o)
  return o
 }
 function face(tint,...points){
  paint.setHex(tint)
  for(let i=1;i<points.length-1;i++)for(const p of [points[0],points[i],points[i+1]]){
   faces.push(...p);tints.push(paint.r,paint.g,paint.b)
  }
 }
 function finish(){
  if(faces.length){
   const geometry=new T.BufferGeometry()
   geometry.setAttribute('position',new T.Float32BufferAttribute(faces,3))
   geometry.setAttribute('color',new T.Float32BufferAttribute(tints,3))
   geometry.computeVertexNormals()
   mesh(geometry,mat('masonry',{side:T.DoubleSide,vertexColors:true,roughness:.78}))
  }
  for(const [mode,instances] of bins){
   const m=new T.InstancedMesh(mode===3?shrub:unit,mode===2?pane:plaster,instances.length)
   m.castShadow=mode!==2;m.receiveShadow=true
   instances.forEach(([matrix,tint],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,paint.setHex(tint))})
   ;(mode===1||mode===3?detail:body).add(m);soften(T,m,{ground})
  }
  for(const [points,isPath] of [[paths,true],[roof,false]])if(points.length){
   const g=new T.BufferGeometry(),uv=[]
   for(let i=0;i<points.length;i+=3)uv.push(points[i]/3.4,points[i+2]/3.4)
   g.setAttribute('position',new T.Float32BufferAttribute(points,3))
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   g.computeVertexNormals()
   mesh(g,isPath?paving:mat('masonry',{side:T.DoubleSide,color:0x656768,roughness:.89,map:tex.white_plaster_02||null}),body,!isPath)
  }
 }
 // A wall frame has horizontal axis u, outward normal v and vertical axis y.
 function frame(x,z,a,y=Y){
  const c=Math.cos(a),s=Math.sin(a),at=(u,v)=>[x+c*u-s*v,z+s*u+c*v]
  function box(color,u,v,h,w,d,t,mode=0,roll=0,pitch=0){
   const [X,Z]=at(u,v)
   dummy.position.set(X,y+h+t/2,Z)
   dummy.rotation.set(pitch,-a,roll,'YXZ');dummy.scale.set(w,t,d);dummy.updateMatrix()
   if(!bins.has(mode))bins.set(mode,[])
   bins.get(mode).push([dummy.matrix.clone(),color])
  }
  function sign(title,u,v,h,w,t,bg,fg){
   const cv=document.createElement('canvas')
   cv.width=1024;cv.height=Math.max(72,Math.round(1024*t/w))
   const ctx=cv.getContext('2d')
   ctx.fillStyle=bg;ctx.fillRect(0,0,cv.width,cv.height)
   ctx.strokeStyle=fg;ctx.lineWidth=1.6;ctx.strokeRect?.(7,7,1010,cv.height-14)
   ctx.fillStyle=fg;ctx.textBaseline='middle';ctx.textAlign='center'
   ctx.font='bold '+Math.floor(cv.height*.6)+'px Arial';ctx.fillText(title,512,cv.height*.54,965)
   const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
   const o=mesh(new T.PlaneGeometry(w,t),mat('masonry',{map,roughness:.52}),detail,false)
   const [X,Z]=at(u,v);o.position.set(X,y+h+t/2,Z);o.rotation.y=-a
  }
  function bench(u,v){
   const h=ground(...at(u,v))-y+.17
   for(const i of [-.72,.72]){
    box(iron,u+i,v,h,.072,.48,.42,1)
    box(iron,u+i,v-.22,h+.39,.065,.06,.48,1)
   }
   for(let i=-2;i<=2;i++)box(i%2?wood:0x96603d,u,v+i*.099,h+.4,1.92,.089,.057,1)
   for(let i=0;i<3;i++)box(wood,u,v-.2,h+.56+i*.112,1.92,.051,.097,1)
  }
  function path(u,v,w,d,level=.184){
   const [X,Z]=at(u,v)
   surfaces.push([X,Z,c,s,w*.5,d*.5])
   const p=(i,j)=>{
    const [x,z]=at(u+i,v+j)
    return [x,ground(x,z)+level,z]
   }
   const nx=Math.ceil(w/4),nz=Math.ceil(d/4)
   for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    const l=w*(i/nx-.5),r=l+w/nx,b=d*(j/nz-.5),f=b+d/nz
    const a=p(l,b),e=p(r,b),m=p(r,f),n=p(l,f)
    paths.push(...a,...n,...e,...e,...n,...m)
   }
  }
  const point=(u,v,h)=>{const [x,z]=at(u,v);return [x,y+h,z]}
  return {at,box,sign,bench,path,point,a}
 }
 function edge(poly,i){
  const [x,z]=poly[i],[u,v]=poly[(i+1)%poly.length]
  return {...frame((x+u)/2,(z+v)/2,Math.atan2(z-v,x-u)),width:Math.hypot(x-u,z-v)}
 }
 function shell(id,h,color){
  const p=Array.isArray(id)?id:D.blocks.find(b=>b[1]===id)[0]
  const edges=p.map((_,i)=>edge(p,i))
  for(const {width:w,box:b} of edges){
   b(color,0,-.115,-.6,w+.02,.23,h+.6)
   b(0x67696a,0,.014,-.4,w+.01,.077,1.04)
   b(iron,0,-.03,h-.08,w+.15,.41,.13)
   b(trim,0,-.02,h-.25,w+.09,.31,.17)
  }
  const triangles=T.ShapeUtils.triangulateShape(p.map(([x,z])=>new T.Vector2(x,z)),[])
  for(const f of triangles)for(const i of f.reverse())roof.push(p[i][0],Y+h-.14,p[i][1])
  return edges
 }
 function windowBay(f,u,v,h,w,t,panels=3,frameColor=white){
  const b=f.box
  b(frameColor,u,v+.042,h,w,.164,t)
  const glass=[0x365364,0x465c63,0x3a515e,0x29434f,0x4a5c62][Math.abs(Math.floor((u*15+h*37)))%5]
  b(glass,u,v+.12,h+.076,w-.155,.036,t-.156,2)
  for(let j=1;j<panels;j++)b(frameColor,u+w*(j/panels-.5),v+.154,h+.053,.059,.055,t-.106,1)
  b(frameColor,u,v+.155,h+t*.721,w-.08,.06,.068,1)
  b(steel,u,v+.129,h-.055,w+.12,.34,.061,1)
  b(dark,u,v+.127,h+t-.104,w-.145,.036,.035,1)
 }
 function entry(f,u,v,w,frameColor=white){
  const b=f.box
  windowBay(f,u,v,.204,w,2.79,Math.round(w/1.07),frameColor)
  for(const i of [-1,1]){
   b(frameColor,u+i*1.05,v+.201,.19,.09,.115,2.78,1)
   b(steel,u+i*.109,v+.268,1.07,.04,.095,.58,1)
   b(frameColor,u+i*.531,v+.201,.221,1.04,.114,.22,1)
  }
  b(frameColor,u,v+.201,.19,.085,.116,2.78,1)
 }
 function view(name,x,z,targetX,targetZ,tilt=.16){places.push([name,x,z,Math.atan2(targetX-x,z-targetZ),tilt])}

 yield
 // Prva osnovna škola, park wing, annex, sports hall and both yards.
 const access=schoolAccess(city)
 group('Prva osnovna škola',-426,-737,56)
 {
  // Volumes, windows and roofs in school-block.js, both yards in school-yard.js.
  yield
  schoolBlock(city,body,detail);yield;schoolYard(city,body,detail)
  view('Prva osnovna škola',-434,-733,-448,-743)
 }
 finish()
 yield
 // Newest graffiti on the gym, the link and the wing, then the real parking with the AMK building.
 group('Parking uz Prvu osnovnu',-355,-753,48)
 for(const [name,job] of [['parking',schoolLot],['grafiti',schoolPaint]])try{job(city,body,detail)}catch(e){console.error('[schools] '+name,e)}
 view('Parking uz Prvu · AMK',-347,-725,-370,-760,.05)
 finish()

 yield
 // Small chapel on the same block, distinct from the parish church.
 group('Kapelica sv. Ante Padovanskoga',-487.3,-752.6,15)
 {
  chapelBuild(city,body,detail)
  view('Kapelica sv. Ante Padovanskoga',-501.4,-752.6,-487.3,-752.6)
 }
 finish()

 yield
 // Flower memorial on the island of the Školska / I ulica roundabout.
 group('Cvijet Srebrenice',-496.39,-689.36,8)
 Y=ground(-496.39,-689.36)
 {
  const x=-496.39,z=-689.36
  const disc=(color,r,base,h,top=r)=>{
   const o=mesh(new T.CylinderGeometry(top,r,h,66),mat('masonry',{color,roughness:.64}))
   o.position.set(x,Y+base+h*.5,z)
  }
  disc(0xa6a198,5.21,-.21,.39)
  disc(0x535454,3.876,.179,.322,3.795)
  disc(0x68655f,3.68,.485,.087)
  disc(0x343731,3.461,.562,.277,.61)
  for(let j=0;j<66;j++){
   const b=frame(x,z,j*pi/33).box
   b(j%3?0xc3bdaf:0xb8b2a2,0,4.563,.179,.423,1.19,.029,1)
   b(j%2?0xa2a09a:0x95948e,0,3.774,.488,.344,.246,.105,1)
  }
  for(let j=0;j<33;j++){
   const f=frame(x,z,j*2*pi/33)
   f.box(0x484d48,0,3.61,.561,.51,.13,.049,1)
   for(let t=0;t<3;t++){
    const u=t*.158-.157
    f.box([0x5d7332,0x40592e,0x829048][(j+t)%3],u,3.396,.574,.215,.291,.164+.08*Math.sin(j*7+t),3)
    f.box(j%3?0xf2e6c9:0xe3ba72,u,3.397,.742,.064,.064,.066,3)
   }
  }
  // White lobes are separate folded metal pieces. Their roots are raised.
  const s=new T.Shape()
  s.moveTo(-.2,.962);s.quadraticCurveTo(-.43,1.443,-.721,2.705)
  s.bezierCurveTo(-.796,3.18,-.53,3.409,0,3.425)
  s.bezierCurveTo(.53,3.409,.796,3.18,.721,2.705)
  s.quadraticCurveTo(.43,1.443,.2,.962);s.lineTo(-.2,.962)
  const g=new T.ExtrudeGeometry(s,{depth:.142,bevelThickness:.036,bevelSize:.034,bevelSegments:2,curveSegments:8})
  g.rotateX(-pi/2-.143)
  const petals=new T.InstancedMesh(g,mat('masonry',{color:0xfffdfa,metalness:.2,roughness:.31}),11)
  for(let j=0;j<11;j++)petals.setMatrixAt(j,new T.Matrix4().makeRotationY(j*pi*2/11).setPosition(x,Y+1.097,z))
  petals.castShadow=petals.receiveShadow=true;body.add(petals)
  disc(0x206843,1.065,.799,.379,1.03)
  disc(0x248249,.97,1.177,.082,.85)
  disc(0x295a42,.299,1.258,.013)
  view('Cvijet Srebrenice',-482.27,-692.12,x,z,-.065)
 }
 finish()

 group('Gimnazija Živinice',200,-68,34)
 Y=ground(205,-69)
 {
  const orange=0xdb7e39,red=0xa74c2b,ochre=0xea9744
  const e=shell(GYM,10.89,orange)
  for(const j of [1,7,4,0,8]){
   const g=e[j],b=g.box,w=g.width-.49,n=j===4?8:Math.floor(w/2.48),step=w/n
   for(let i=0;i<n;i++){
    const u=(i+.5-n*.5)*step
    for(let k=0;k<3;k++){
     if(j===4&&!k&&(i===0||i===7))continue
     windowBay(g,u,0,1.028+k*3.255,step-.36,2.16,2)
    }
    b(red,u-step*.5,.11,.16,.257,.303,10.58)
    b(red,u,.34,3.47,step-.32,.784,.092,1)
    b(red,u-step*.5,.405,3.195,.112,.783,.36,1)
   }
   b(red,w*.5,.11,.17,.249,.311,10.53)
   b(ochre,0,.16,3.47,w+.21,.268,.82)
   b(white,0,.36,10.582,w+.68,1.316,.252)
   for(const k of [-1,1])b(trim,k*(w*.5+.12),.266,.22,.105,.133,10.41,1)
  }
  const f=e[4],b=f.box
  for(const g of [e[2],e[6]]){
   g.box(ochre,0,.054,.64,g.width,.21,10.71)
   g.box(iron,0,.055,11.33,g.width+.14,.35,.125)
  }
  for(const side of [-1,1]){
   const u=side*8.85
   entry(f,u,.038,2.19)
   b(red,u,1.63,3.035,3.67,3.45,.49)
   b(iron,u,1.65,3.51,3.76,3.55,.069)
   b(red,u-side*1.239,2.945,-.31,.339,.332,3.38)
   b(trim,u,1.63,2.945,.485,.485,.095,1)
  }
  f.sign('JU GIMNAZIJA ŽIVINICE',8.85,3.376,3.047,3.416,.451,'#873e25','#fff5dc')
  f.path(1.3,3.86,20.15,7.71)
  f.path(-13.77,5.61,10.12,3.05,.182)
  for(const u of [-4.61,3.15])f.bench(u,1.1)
  for(let i=0;i<38;i++)b(i%4?0xb5aaa2:0xad8e7d,i*.52-9.71,-6.44,10.766,.041,12.48,.067,1)
  for(const g of [e[1],e[7]]){
   g.box(0xbfc0b9,0,-3.91,10.763,g.width-.35,7.49,.182)
   for(let i=0;i<21;i++)g.box(0xd9d9cb,(i-10)*.73,-3.91,10.932,.049,7.49,.059,1)
  }
  view('Gimnazija Živinice',219.43,-87.1,205.6,-70.9)
 }
 finish()

 group('Mješovita srednja škola',166,-60,69)
 Y=ground(160,-56)
 {
  const e=shell(SECONDARY,10.996,white),f=e[15],b=f.box
  for(const i of [1,13]){
   const g=e[i]
   g.box(white,0,.026,.57,g.width+.054,.275,11.394)
   g.box(iron,0,.02,11.962,g.width+.124,.356,.086)
   if(i===1)g.box(0xadbcc4,0,.186,.6,1.97,.064,11.33)
  }
  for(const [i,n] of [[2,10],[7,4],[12,11],[15,6]]){
   const g=e[i],b=g.box,w=g.width-.31
   b(0x535b61,0,.023,.54,w,.123,10.05)
   for(let k=0;k<3;k++){
    const y=.926+k*3.31
    b(white,0,.092,y-.49,w,.247,.574)
    b(iron,0,.156,y+2.172,w,.24,.077)
    for(let j=0;j<n;j++){
     if(!k&&i===15&&j>=1&&j<=3)continue
     windowBay(g,w*((.5+j)/n-.5),.112,y,w/n-.211,2.06)
    }
   }
   for(let j=0;j<=n;j+=2){
    const h=i===15&&(j===2||j===4)?11.56:10.87
    b(white,w*(j/n-.5),.241,.19,.29,.63,h-.19)
    b(iron,w*(j/n-.5),.27,h,.35,.656,.055,1)
   }
   b(white,0,.088,9.914,w,.474,.983)
   b(iron,0,.23,10.894,w,.362,.075)
  }
  // The central pair of upper bays projects beyond the flanking classroom walls.
  b(white,0,.53,3.74,6.95,.812,7.47)
  for(let i=0;i<2;i++)for(const side of [-1,1])windowBay(f,side*1.676,.925,4.234+i*3.311,3.178,2.072)
  b(iron,0,.53,11.172,7.03,1.043,.105)
  for(const side of [-1,1]){
   b(white,side*3.42,.826,3.21,.303,.614,8.41)
   b(iron,side*3.42,.826,11.606,.336,.669,.058)
  }
  const u=-1.612
  entry(f,u,.197,7.082)
  // Elevated concrete roof, open on both sides, following the mapped approach.
  b(0x484746,u,12.339,3.42,6.008,24.913,.28)
  b(white,u,12.339,3.083,5.882,24.727,.355)
  b(white,u,24.726,3.051,6.225,.287,.587)
  for(const v of [3.29,8.287,13.29,18.29,23.29]){
   b(trim,u,v,2.931,5.87,.275,.23,1)
   b(0xf7f3dc,u,v+.61,2.991,1.06,.331,.118,1)
   for(const i of [-1,1])b(white,u+i*2.59,v,-.113,.243,.283,3.225)
  }
  f.sign('JU MJEŠOVITA SREDNJA ŠKOLA ŽIVINICE',u,24.892,3.051,6.122,.587,'#e1e3df','#284164')
  f.path(u,16.018,8.123,32.1)
  for(const i of [-1,1]){
   const U=u+i*3.71
   b(steel,U,15.75,.149,1.45,17.432,.59)
   b(trim,U,15.75,.731,1.563,17.54,.113)
   b(0x4b4837,U,15.75,.831,1.27,17.17,.04,1)
   for(let j=0;j<16;j++)b(j%3?0x526837:0x47582c,U,7.826+j*1.044,.749,1.25,1.234,.876+j%4*.079,3)
  }
  f.path(-11.979,18.655,11.82,16.288,.179)
  f.path(10,19.417,15.357,16.534,.177)
  f.path(18.84,24.437,8.457,6.806,.174)
  // Paved stepped seating off the southern side of the entrance.
  for(let i=0;i<4;i++){
   const r=5.95+i*.69
   for(const a of [0,pi/4,pi/2]){
    const [x,z]=f.at(8.816+r*Math.sin(a),19.414-r*Math.cos(a))
    const g=frame(x,z,f.a+a)
    g.box(stone,0,0,.16,r*.841,.668,.206+i*.221)
    g.box(trim,0,0,.362+i*.221,r*.846,.711,.07,1)
   }
  }
  for(const i of [-15.3,-9.1])f.bench(i,13.146)
  // Rooftop lantern and service core.
  const roofFrame=frame(171.91,-60.672,1.26)
  roofFrame.box(0x45494b,0,0,10.849,16.416,8.279,1.821)
  for(const side of [-1,1]){
   const g=frame(...roofFrame.at(0,4.17*side),roofFrame.a+(side<0?pi:0))
   for(let j=0;j<6;j++)windowBay(g,(j-2.5)*2.687,0,11.073,2.612,1.239,2,steel)
  }
  roofFrame.box(0x777a7d,0,0,12.598,17.51,9.25,.335)
  roofFrame.box(white,-13,-5.39,10.822,3.43,3.59,1.927)
  roofFrame.box(iron,-13,-5.39,12.747,3.597,3.797,.117)
  const n=shell(NORTH,5.828,0xdbcfc1),s=shell(SOUTH,4.792,0xe4d9c6)
  for(const [g,count] of [[n[5],4],[n[7],11],[n[8],7],[n[9],6],[s[5],5],[s[8],2]]){
   const w=g.width-.47
   for(let j=0;j<count;j++)windowBay(g,w*((.5+j)/count-.5),.019,1.76,w/count-.45,2.237,3)
  }
  // The raised gym and the ridged roofs of the workshops: landmark-walls.js.
  view('Mješovita srednja škola',126.77,-39.224,159.41,-56.107)
 }
 finish()

 // Facades and walkable forecourts are supplied by culture.js. Retain the original tour order.
 const eyeTilt=(x,z,tx,tz,h)=>Math.atan2(ground(tx,tz)+h-ground(x,z)-1.947,Math.hypot(tx-x,tz-z))
 const bkc=[-206.55039,-740.50727,-191.7481,-733.10206],hall=[-101.6056,-721.7055,-120.6253,-741.477]
 view('Bosanski kulturni centar',...bkc,eyeTilt(...bkc,3.1))
 view('Sportska dvorana · glavni ulaz',...hall,eyeTilt(...hall,4.43))
 // Keep original map pins and menu destinations on the same entrance views.
 for(const [index,v] of [[6,places.at(-1)],[13,places.at(-2)]]){
  const legacy=D.places?.[index]
  if(legacy&&/^(BKC|Sportska dvorana)$/.test(legacy[0]))legacy.splice(1,legacy.length-1,...v.slice(1))
 }

 yield
 // OSM 238692317, the small park along I ulica between the chapel and the school.
 group('Park kod Prve osnovne',-482.18,-724,26)
 schoolPark(city,body,detail)
 finish()

 yield
 // Low classroom and workshop roof just east of the orange Gimnazija, way 198669888.
 group('Školski aneks',228,-55,28)
 Y=ground(229.32,-53.52)
 {
  const e=shell(198669888,4.317,0xcbc3ac),g=e[4],b=g.box
  for(const i of [0,2,3,4,5]){
   const f=e[i],w=f.width-.82,n=Math.max(3,Math.round(w/3.656))
   f.box(0x736c65,0,.025,.228,f.width,.127,.912)
   for(let j=0;j<n;j++){
    const u=w*((j+.5)/n-.5)
    if((i===4&&j===1)||(i===3&&j===2))entry(f,u,.083,2.422,iron)
    else windowBay(f,u,.041,1.527,w/n-.473,1.75,3,trim)
    f.box(0x857d75,u-w/n*.5,.078,.133,.165,.206,3.809)
   }
   f.box(0x4c5053,0,.065,3.974,f.width+.125,.493,.233)
  }
  for(const side of [-1,1]){
   b(0xb9bdbe,0,-8.678+side*4.573,4.879,36.511,9.322,.173,0,0,side*.153)
   for(let i=0;i<62;i++)b(0x969b9b,i*.58-17.654,-8.678+side*4.573,5.042,.041,9.312,.038,1,0,side*.153)
   const u=side*17.869
   face(0xb9b6ad,g.point(u,.277,4.266),g.point(u,-17.543,4.266),g.point(u,-8.682,5.699))
  }
  b(0x787b7e,0,-8.678,5.628,36.58,.28,.153)
  b(0x93999a,12.471,-20.705,4.222,11.346,7.339,.142)
  for(let i=0;i<18;i++)b(steel,7.29+i*.619,-20.705,4.361,.044,7.359,.038,1)
  g.path(.131,1.519,34.861,3.037,.18)
  g.path(-12.534,5.093,3.26,4.942,.186)
  const h=e[3]
  h.path(0,2.836,23.629,5.689,.183)
  for(const u of [-8.7,3.39,8.561])h.bench(u,1.562)
  for(const u of [-12.57,-4.08,4.6,13.116]){
   g.box(0x606669,u,1.746,.14,2.604,.789,.104,1)
   for(let k=0;k<4;k++){
    const q=u+(k-1.5)*.665
    for(const i of [-1,1])g.box(iron,q,1.746+i*.314,.22,.058,.058,.682,1)
    g.box(iron,q,1.746,.882,.061,.702,.055,1)
   }
  }
 }
 finish()

 yield
 // Balloon hall on the axis of its court, the car parks and the rest of the school grounds.
 group('Balon sala i parkinzi srednjih škola',215,-95,85)
 try{schoolHall(city,body,detail,works)}catch(e){console.error('[schools] balon sala',e)}
 finish()

 try{landmarkWalls(city);landmarkYard(city)}catch(e){console.error('[schools] okućnice',e)}
 try{bezistanFront(city)}catch(e){console.error('[schools] bezistan',e)}
 function paved(x,z){
  if(healthPaved(x,z)||forecourtPaved(x,z)||streetPaved(x,z)||landmarkPaved(x,z))return true
  if(!((x>-515&&x<-91&&z>-790&&z<-652)||(x>103&&x<292&&z>-143&&z<-6)))return false
  if((x+496.39)**2+(z+689.36)**2<27.3||access.height(x,z)>0||yardPaved(x,z)||parkPaved(x,z)||lotPaved(x,z)||hallPaved(x,z))return true
  for(const [a,b,c,s,w,d] of surfaces){
   const u=x-a,v=z-b
   if(Math.abs(c*u+s*v)<=w&&Math.abs(c*v-s*u)<=d)return true
  }
  return false
 }
 function tick(x,z,alt=0,night=0){
  access.tick(x,z,alt);burn(city,night)
  for(const g of batches){
   const distance=Math.hypot(x-g.x,z-g.z)
   g.body.visible=distance<g.r+Math.min(2500,805+alt)
   g.detail.visible=distance<g.r+165&&alt<185
  }
 }
 const height=(x,z)=>access.height(x,z)||healthOffset(x,z)||approachHeight(x,z)||(paved(x,z)?.184:0)
 return {places,tick,paved,height,cars:[...lotCars,...hallCars,...healthCars.map(bayHeading),...forecourtCars,...yardCars.map(bayHeading)]}
}
