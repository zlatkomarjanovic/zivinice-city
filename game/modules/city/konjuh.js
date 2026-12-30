import {inTurns} from './engine/in-turns.js'
import {SHAPE,fenceCircles,hotelShell,inWing} from './konjuh-hotel.js'
import {soften} from './soft-box.js'
import {GATE,FORMER,VIEW,HUT,SMALL,barrier,konjuhGate,retireDetails,retirePortal} from './konjuh-gate.js'
import {konjuhParkSteps,preparePark} from './konjuh-park.js'
import {SQUARE,konjuhSquare,prepareSquare} from './konjuh-square.js'
import {konjuhSalon,salonBarrier,SALON,FRONT} from './konjuh-salon.js'
import {prepareTower} from './kugla.js'
// Local metres, +x east, +z south. Hotel is a reconstruction of the former
// landmark by the park. See konjuh-site.md for dates and confidence limits.
const {sin,cos,PI,hypot,atan2,min,max,round,ceil,floor}=Math
const HOTEL=238952186
// Where the film stands at second 777, on the path from the park. Before: -29.7,20.5,-25.5,5.5,.327.
const HOTEL_VIEW=[4.77,37.56,-9,6,.1]
const prepared=new WeakMap()
function basis(x,z,r){
 const c=cos(r),s=sin(r)
 return {x,z,r,point:(u,v)=>[x+c*u-s*v,z+s*u+c*v],
  local:(X,Z)=>[c*(X-x)+s*(Z-z),c*(Z-z)-s*(X-x)]}
}
// Align the rear wall to the stepped footprint on the south edge of the park.
const inn=basis(20.5,-552,atan2(-21.37,48.32))
// Exhibition boards: from the street view, not in the film. Before: (33.67,-535.81), which
// is the open view from the park path to the shell in the film. Now 22 m further along the street.
const gallery=basis(49.5,-551,atan2(-18.08,18.89))
const crane=basis(...inn.point(17.5,-3.97),inn.r)
const mill=basis(-366.17,-322.22,-.594)
const gate=basis(...GATE),former=basis(...FORMER.gate)
const plaza=basis(...SQUARE)
const retired=[-1459,-101009,-123275]
const width=(a,b)=>hypot(b[0]-a[0],b[1]-a[1])
function centre(p){return p.reduce(([x,z],[u,v])=>[x+u/p.length,z+v/p.length],[0,0])}
function fit(p){
 let [a,b,c]=p
 if(width(a,b)<width(b,c)){a=b;b=c;c=p[3]}
 const d=width(a,b),w=width(b,c)
 let r=atan2(b[1]-a[1],b[0]-a[0])-PI/2
 if(cos(r)<0)r+=PI
 return {...basis(...centre(p),r),d,w}
}
const halls=[[944706704,1,7.5],[944706705,2,7.5],[944706706,2,7.5],[944706707,2,7.5],
 [944706708,1,7.5],[944706712,1,6.1],[944706719,1,7.8],[944706721,1,6.8]]
export function prepareKonjuh(D,housingData,corridorData,details){
 if(prepared.has(D))return prepared.get(D)
 // Picket fence, posts and name board that the first survey left at the former place.
 retireDetails(details)
 try{preparePark(D);prepareSquare(D)}catch(e){console.error('[konjuh]',e)}
 const map=new Map(D.blocks.map(([p,id],j)=>[id,{p,j}]))
 const old=map.get(HOTEL)
 const mask=[],omit=new Set()
 if(old){
  const shape=SHAPE
  D.blocks[old.j]=[shape.map(p=>inn.point(...p)),HOTEL]
  omit.add(old.j)
  mask.push({...basis(17.04,-567.34,inn.r),w:69.8,d:25,margin:1.51})
  if(D.circles){
   for(let j=-5;j<=5;j++)D.circles.push([...gallery.point(j*2.55,0),.072])
   D.circles.push([...crane.point(15.7,7.97),1.75],...fenceCircles(inn.point))
  }
 }
 for(const id of retired){
  const q=map.get(id)
  if(!q)continue
  mask.push({...fit(q.p),margin:1.1})
  omit.add(q.j)
  if(!D.openSites.includes(id))D.openSites.push(id)
 }
 // The gate stands in front of its own hut now, so the generic house there goes and
 // the entry of the place list follows.
 const hut=map.get(HUT)
 if(hut){
  mask.push({...fit(hut.p),margin:.95});omit.add(hut.j)
  const [name,...at]=VIEW,row=D.places?.find(q=>q[0]===name)
  if(row)row.splice(1,3,...at)
  for(const [u,v,q] of barrier)D.circles?.push([...gate.point(u,v),q])
  if(D.trees)D.trees=D.trees.filter(([x,z])=>{const [u,v]=gate.local(x,z);return !(u>-10&&u<19&&v>-31&&v<9.5)})
 }
 if(map.has(SALON)){
  mask.push({...fit(map.get(SALON).p),margin:1.8});omit.add(map.get(SALON).j)
  const s=basis(...FRONT);D.circles?.push(...salonBarrier(s.point))
  if(D.trees)D.trees=D.trees.filter(([x,z])=>{const [u,v]=s.local(x,z);return !(Math.abs(u)<18&&v>-26&&v<4)})
 }
 // These three carry their own model. As open sites the dressing of ordinary houses
 // (homes-dress.js) leaves them alone. An outline without a number at the end of the list
 // keeps the walls solid, and every mapped row stays at its place.
 // The hut at the former gate is gone altogether: its place is open ground.
 for(const id of [HUT,SMALL,SALON]){
  const q=map.get(id);if(!q)continue
  if(!D.openSites.includes(id))D.openSites.push(id)
  if(id===SMALL){mask.push({...fit(q.p),margin:1.1});omit.add(q.j)}
  else D.blocks.push([q.p,0])
 }
 if(D.circles)prepareTower(D)
 for(const [obj,key] of [[housingData,'links'],[housingData,'doors'],[corridorData,'facades']])
  if(obj?.[key])obj[key]=obj[key].filter(q=>!omit.has(q[0]))
 if(D.trees)D.trees=D.trees.filter(([x,z])=>{
  const [a,b]=inn.local(x,z),[u,v]=mill.local(x,z)
  return !(old&&(a> -29&&a<36&&b> -28&&b<-9||inWing(a,b))||u> -32&&u<34&&v> -30&&v< -22||u>5.2&&u<12.6&&v> -28&&v<13)
 })
 const state={map,mask,old}
 prepared.set(D,state)
 return state
}
// Hide only exported base-building triangles within the replaced footprints.
// Roads, trees, terrain, collision indices and catalogue order are untouched.
function hideOriginal({chunks,mats},regions){
 const materials=new Set(['blue','pink','ivory','white','cream','apricot','flat','metal','silver',
  'vitrine','sand','wood','charcoal','tile','rust','workshop','trim','glass'].map(k=>mats[k]).filter(Boolean))
 let removed=0
 for(const [m,b] of chunks){
  if(!materials.has(m.material))continue
  const sites=regions.filter(p=>hypot(p.x-b.center.x,p.z-b.center.z)<b.radius+hypot(p.w,p.d)*.5+3)
  if(!sites.length)continue
  const a=m.geometry.attributes.position,q=a.array
  let changed=false
  for(let i=0;i<q.length;i+=9){
   const x=(q[i]+q[i+3]+q[i+6])/3,z=(q[i+2]+q[i+5]+q[i+8])/3
   for(const p of sites){
    if(Math.abs(x-p.x)>39||Math.abs(z-p.z)>39)continue
    const [u,v]=p.local(x,z)
    if(Math.abs(u)<p.w*.5+p.margin&&Math.abs(v)<p.d*.5+p.margin){
     q.copyWithin(i+3,i,i+3);q.copyWithin(i+6,i,i+3)
     changed=true;removed++;break
    }
   }
  }
  if(changed)a.needsUpdate=true
 }
 return removed
}
// The mapped square in front of the old hotel is not paved in the film: behind the booths
// there are lawn, trees and the netting of the site.
function unpave({chunks,mats}){
 for(const [m,b] of chunks){
  if(!mats.square||m.material!==mats.square||hypot(b.center.x,b.center.z+530)>b.radius+45)continue
  const a=m.geometry.attributes.position,q=a.array
  for(let i=0;i<q.length;i+=9){
   const [u,v]=inn.local((q[i]+q[i+3]+q[i+6])/3,(q[i+2]+q[i+5]+q[i+8])/3)
   // Leftovers of the mapped lot beside the drive showed as blank white wedges. The real
   // paving of the square is laid by konjuh-square.js.
   const [a1,b1]=plaza.local((q[i]+q[i+3]+q[i+6])/3,(q[i+2]+q[i+5]+q[i+8])/3)
   if(u> -42&&u<34&&v> -30&&v<27||a1>0&&a1<72&&b1> -12&&b1<30){q.copyWithin(i+3,i,i+3);q.copyWithin(i+6,i,i+3);a.needsUpdate=true}
  }
 }
}
// Tiled running bond with displaced courses, mortar, lime blooms and soot.
// The same height tile supplies the bump relief at oblique angles.
function* brickSkin(T){
 const N=512,rgba=new Uint8Array(N*N*4)
 let seed=734
 const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  if(!x&&!(y&31))yield
  const row=y>>4,u=(x+(row%2)*32)%64,v=y%16
  const joint=min(u,63-u,v*1.15,(15-v)*1.15)+noise()*.84
  const base=188+25*sin((floor((x+row%2*32)/64)%8)*163.3+row*85)
  const k=(noise()-.5)*24+6*sin(2*PI*(3*x+5*y)/N)+8*sin(2*PI*(x-3*y)/N)
  const i=(y*N+x)*4
  if(joint<1.18){rgba[i]=145+k;rgba[i+1]=136+k;rgba[i+2]=119+k}
  else{rgba[i]=base+k;rgba[i+1]=base*.71+k;rgba[i+2]=base*.53+k}
  rgba[i+3]=255
 }
 const tile=new T.DataTexture(rgba,N,N)
 tile.wrapS=tile.wrapT=T.RepeatWrapping
 tile.colorSpace=T.SRGBColorSpace
 tile.magFilter=T.LinearFilter;tile.minFilter=T.LinearMipmapLinearFilter
 tile.generateMipmaps=true;tile.anisotropy=4;tile.needsUpdate=true
 return tile
}

export function konjuhSite(city){return inTurns(city,konjuhSiteSteps(city))}
export function* konjuhSiteSteps(city){
 const {T,D,scene,ground}=city
 const state=prepareKonjuh(D)
 if(state.api)return state.api
 const hidden=hideOriginal(city,state.mask)
 if(city.historicHotel!==true)unpave(city)
 const batches=[],pads=[],places=[]
 yield
 const inTiles=!city.historicHotel&&city.drawn?.('konjuh','konjuh-hotel')
 const tile=inTiles?null:yield* brickSkin(T)
 yield
 const mat=(key,opt={})=>{
  const m=new T.MeshStandardMaterial({roughness:.82,...opt})
  m.userData.cityFinish=key
  return m
 }
 const plaster=mat('masonry'),glass=mat('shopGlass',{metalness:.37,roughness:.21,envMapIntensity:1.3})
 const iron=mat('oxidised',{metalness:.49,roughness:.56})
 const brick=mat('masonry',{map:tile,bumpMap:tile,bumpScale:.012,vertexColors:true,side:T.DoubleSide})
 const asphalt=mat('yard',{vertexColors:true,side:T.DoubleSide,map:city.tex?.asphalt_02||null})
 const box=new T.BoxGeometry(),roundBar=new T.CylinderGeometry(.5,.5,1,16)
 const tip=new T.CylinderGeometry(.045,.5,1,18)
 const tmp=new T.Object3D(),colour=new T.Color()
 const cream=0xded6c1,trim=0xbfb7a6,slate=0x535250,soot=0x292929,red=0x963e30,
  steel=0x6f7574,dark=0x252b2c,pewter=0x889090,rust=0x733b26
 let meshes=0,parts=0
 function section(F,name,reach,high=ground(F.x,F.z)){
  const instances=new Map(),surfaces=new Map()
  const group=new T.Group()
  group.name=name
  const lod=new T.Group()
  group.add(lod);scene.add(group)
  function add(material,col,u,y,v,w,h,d,ry=0,rx=0,rz=0,detail=false,geo=box){
   if(inTiles)return
   const [x,z]=F.point(u,v)
   tmp.position.set(x,high+y+h*.5,z)
   tmp.rotation.set(rx,-F.r+ry,rz,'YXZ')
   tmp.scale.set(w,h,d);tmp.updateMatrix()
   const k=material.id+'_'+geo.id+'_'+detail
   if(!instances.has(k))instances.set(k,{material,geo,detail,list:[]})
   instances.get(k).list.push([tmp.matrix.clone(),col])
  }
  const block=(...args)=>add(plaster,...args)
  const metal=(...args)=>add(iron,...args)
  const pane=(...args)=>add(glass,...args)
  const fine=(c,u,y,v,w,h,d,ry=0,rx=0,rz=0)=>add(iron,c,u,y,v,w,h,d,ry,rx,rz,true)
  const pipe=(c,u,y,v,r,h)=>add(iron,c,u,y,v,r*2,h,r*2,0,0,0,true,roundBar)
  const vent=(u,y,v)=>{
   pipe(steel,u,y,v,.24,.47)
   add(iron,slate,u,y+.45,v,.88,.22,.88,0,0,0,true,tip)
  }
  function face(material,tone,vertices,du,dv){
   if(inTiles)return
   if(!surfaces.has(material))surfaces.set(material,{p:[],uv:[],col:[]})
   const {p,uv,col}=surfaces.get(material)
   colour.setHex(tone)
   for(const k of [0,1,2,0,2,3]){
    const [x,y,z]=vertices[k]
    p.push(x,y,z);uv.push(k===1||k===2?du:0,k>=2?dv:0)
    col.push(colour.r,colour.g,colour.b)
   }
  }
  function masonry(col,u,v,U,V,y,h){
   const at=(a,b,q)=>{const [x,z]=F.point(a,b);return [x,high+q,z]}
   face(brick,col,[at(u,v,y),at(U,V,y),at(U,V,y+h),at(u,v,y+h)],hypot(U-u,V-v)/2.1,h/2.23)
  }
  function pad(u,v,U,V,height=.165,tone=0xa19e98){
   if(inTiles){pads.push({F,u,v,U,V,height});return}
   const cell=4,n=ceil((U-u)/cell),m=ceil((V-v)/cell)
   const at=(i,j)=>{
    const [x,z]=F.point(u+(U-u)*i/n,v+(V-v)*j/m)
    return [x,ground(x,z)+height,z]
   }
   for(let i=0;i<n;i++)for(let j=0;j<m;j++)
    face(asphalt,tone,[at(i,j),at(i,j+1),at(i+1,j+1),at(i+1,j)],(V-v)/m/3,(U-u)/n/3)
   pads.push({F,u,v,U,V,height})
  }
  function finish(){
   for(const {material,geo,detail,list} of instances.values()){
    const mesh=new T.InstancedMesh(geo,material,list.length)
    list.forEach(([M,col],i)=>{mesh.setMatrixAt(i,M);mesh.setColorAt(i,colour.setHex(col))})
    mesh.receiveShadow=true;mesh.castShadow=!detail&&material!==glass
    mesh.computeBoundingSphere()
    ;(detail?lod:group).add(mesh);soften(T,mesh,{ground})
    meshes++;parts+=list.length
   }
   for(const [material,{p,uv,col}] of surfaces){
    const geo=new T.BufferGeometry()
    for(const [k,a,n] of [['position',p,3],['uv',uv,2],['color',col,3]])geo.setAttribute(k,new T.Float32BufferAttribute(a,n))
    geo.computeVertexNormals();geo.computeBoundingSphere()
    const mesh=new T.Mesh(geo,material);mesh.receiveShadow=true
    group.add(mesh);meshes++
   }
   batches.push({group,lod,F,reach})
  }
  return {add,block,metal,pane,pipe,fine,vent,face,masonry,pad,finish,group}
 }
 function view(name,F,u,v,a,b,tilt){
  const [x,z]=F.point(u,v),[X,Z]=F.point(a,b)
  places.push([name,x,z,atan2(X-x,z-Z),tilt])
 }
 // White stair tower, double-height lobby and the brick park frontage
 // follow the owner's drone views at 02:53 through 03:10.
 if(state.old&&city.historicHotel===true){
  const {block,metal,pane,fine,masonry,pipe,pad,finish}=section(inn,'Hotel Konjuh · nekadašnji objekat',280)
  const glassColours=[0x29393b,0x354745,0x465754,0x263338,0x57615f,0x414844]
  const windowColour=(j,f)=>glassColours[Math.abs(j*13+f*5)%6]
  const TOWER=-25,W=19.8,front=6.28,back=-20.6
  block(0xa19782,TOWER,-1,(-20.6+6.28)/2,W,1.56,26.88)
  block(0x474441,TOWER,.54,-7.16,W-.34,3.51,26.47)
  block(0xd8d1c0,TOWER,3.97,-7.16,W,9.87,26.88)
  for(const side of [-1,1]){
   const edge=side>0?front:back
   const v=dist=>edge+side*dist
   // Pair the narrow recessed window strips, with independent opaque spandrels.
   const bays=[-8.15,-3.16,3.16,8.15]
   for(let i=0;i<bays.length;i++){
    const u=TOWER+bays[i],w=i===0||i===3?1.76:2.64
    block(dark,u,4.08,v(.037),w+.2,9.62,.084)
    for(let f=0;f<3;f++){
     const y=4.12+f*3.19
     for(const k of [-1,1]){
      pane(windowColour(i+k+1,f),u+k*w*.25,y+.31,v(.108),w*.5-.083,2.48,.044)
      if((i+k+f)%3){
       fine((f+i)%2?0x938877:0x78776d,u+k*w*.25,y+2.36,v(.144),w*.5-.14,.414,.03)
      }
     }
     block(0xbeb8aa,u,y+.05,v(.163),w+.13,.21,.252)
     fine(steel,u,y+2.1,v(.143),w,.059,.081)
     fine(0xcdc4b1,u,y+2.845,v(.134),w,.25,.128)
    }
    for(const m of [-.5,0,.5])block(cream,u+m*w,4.08,v(.169),m?.183:.108,9.62,.238)
   }
   for(const offset of [-9.71,-6.62,0,6.62,9.71]){
    block(0xb9ad9b,TOWER+offset,3.88,v(.199),.272,10.1,.32)
    fine(0xf1e7d0,TOWER+offset,3.88,v(.374),.136,9.97,.042)
   }
   for(let j=-5;j<=5;j++){
    const u=TOWER+j*1.742
    pane(windowColour(j+5,1),u,.523,v(-.11),1.682,2.91,.097)
    metal(0x3e403d,u-.867,.475,v(.008),.098,3.19,.174)
    fine(pewter,u,2.79,v(.033),1.742,.063,.099)
   }
   for(const k of [-1,1]){
    block(cream,TOWER+k*8.88,.08,v(.012),.52,3.91,.59)
    pane(0x263336,TOWER+k*.669,.194,v(.072),1.298,2.482,.057)
    for(const x of [.065,1.311])fine(pewter,TOWER+k*x,.184,v(.145),.053,2.513,.071)
    pipe(0xbca781,TOWER+k*.185,.976,v(.217),.023,.64)
   }
   block(0xb3a78f,TOWER,3.473,v(.181),20.16,.549,.729)
   block(cream,TOWER,3.12,v(.823),7.42,.267,2.345)
   metal(0x4b4842,TOWER,3.25,v(2.002),7.454,.167,.106)
   for(let j=-3;j<=3;j++)fine(0xf2e3b3,TOWER+j*.958,3.088,v(1.529),.702,.047,.129)
   for(const k of [-1,1])block(0xb7ae9d,TOWER+k*3.32,.16,v(1.433),.246,2.989,.27)
   for(let j=0;j<3;j++)block(0xb8ad99,TOWER,.049,v(1.54-j*.36),5.927,.171+j*.076,.377)
   for(let q=0;q<7;q++)fine(rust,TOWER-8.71+q*2.5,13.96,v(-.12),.045,1.2,.043)
   fine(steel,TOWER,15.137,v(-.12),17.536,.043,.043)
  }
  for(const [x,side] of [[-34.9,-1],[-15.1,1]]){
   for(let j=0;j<8;j++){
    const z=-18.89+j*3.354
    for(let f=0;f<3;f++){
     const y=4.42+3.19*f
     pane(windowColour(j,f),x+side*.03,y+.405,z,.092,1.98,2.314)
     block(trim,x+side*.13,y+.305,z,.36,.107,2.498)
     for(const q of [-.9,.43])fine(pewter,x+side*.091,y+.39,z+q,.084,2,.055)
     fine(steel,x+side*.09,y+1.965,z,.084,.048,2.31)
    }
    block(0xc1baa8,x+side*.13,4.052,z-1.63,.42,9.77,.215)
    if(side<0){
     pane(windowColour(j,2),x-.03,.74,z,.1,2.593,3.07)
     block(trim,x-.141,.148,z-1.664,.41,3.82,.343)
     fine(steel,x-.133,.759,z,.077,2.421,.053)
    }
   }
   block(cream,x,3.548,-7.16,.99,.46,27.07)
  }
  block(slate,TOWER,13.837,-7.16,20.47,.218,27.593)
  block(0x9e9687,TOWER,14.013,-7.16,19.871,.158,26.997)
  block(0xb3ad9c,-27.24,14.06,-9.63,5.768,1.162,4.39)
  metal(slate,-27.24,15.22,-9.63,6.071,.136,4.57)
  for(let i=0;i<8;i++)fine(soot,-27.24,14.32+i*.087,-7.429,2.95,.049,.071)
  // Dimensional sans lettering attached to a steel lattice above the parapet.
  const letters=[
   [[[0,0],[0,1]],[[0,.4],[.76,1]],[[.275,.612],[.79,0]]],
   [[[.22,.002],[.59,.002],[.793,.19],[.793,.816],[.601,.995],[.2,.995],[.003,.804],[.003,.181],[.22,.002]]],
   [[[0,0],[0,1],[.767,0],[.767,1]]],
   [[[.02,.221],[.162,.035],[.49,.035],[.65,.205],[.65,1]],[[.18,1],[.747,1]]],
   [[[0,1],[0,.207],[.179,.01],[.586,.01],[.764,.199],[.764,1]]],
   [[[0,1],[0,0]],[[0,.512],[.767,.512]],[[.767,1],[.767,0]]]
  ]
  for(const side of [1,-1]){
   const z=side>0?5.995:-20.31
   for(const y of [14.48,15.57])metal(soot,TOWER,y,z,14.64,.083,.099)
   for(let j=0;j<6;j++){
    const u=TOWER+side*(j-2.5)*2.282
    metal(slate,u,14.048,z,.104,1.645,.126)
    for(const line of letters[j])for(let i=1;i<line.length;i++){
     const [a,b]=line[i-1],[c,d]=line[i],X=side*(c-a),Y=d-b
     metal(0xaf4c32,u+side*((a+c)*.5-.39)*1.849,14.176+(b+d)*.914,z+.168*side,
       hypot(X,Y)*1.84+.079,.252,.186,0,0,atan2(Y,X))
    }
   }
  }
  // Low complex, interrupted by concrete service cores and inset bays.
  const wings=[[-15.1,-12,-17.2,4.86],[-12,-10,-17.2,6.28],[-10,12,-22.8,6.28],
    [12,13,-26,6.28],[13,25,-26,5.17],[25,34.9,-26,6.28]]
  for(const [a,b,c,d] of wings){
   const u=(a+b)/2,v=(c+d)/2,w=b-a,l=d-c
   block(0x85604e,u,-1,v,w,8.36,l)
   block(0xb2a796,u,7.36,v,w,.276,l+.391)
   block(0x75716c,u,7.636,v,w,.056,l+.42)
   for(const side of [-1,1]){
    const z=side>0?d:c
    masonry(0xc2a396,a,z+side*.019,b,z+side*.019,.18,7.17)
    block(trim,u,3.42,z+side*.11,w,.279,.293)
    if(w<3)continue
    const count=max(1,round(w/5.3)),step=w/count
    for(let i=0;i<count;i++){
     const x=a+(i+.5)*step
     for(let f=0;f<2;f++){
      const y=.46+3.64*f
      block(soot,x,y,z+side*.046,step*.767,2.645,.066)
      for(let j=0;j<3;j++){
       const t=x+(j-1)*step*.236
       pane(windowColour(i*3+j,f),t,y+.111,z+side*.112,step*.23,2.38,.061)
       fine(steel,t-step*.118,y+.022,z+side*.167,.064,2.52,.089)
      }
      fine(pewter,x,y+1.828,z+side*.16,step*.75,.073,.064)
      block(0xc0bba9,x,y-.09,z+side*.22,step*.818,.193,.577)
     }
     block(0x958c7c,x-step*.5,.12,z+side*.137,.337,7.29,.401)
    }
   }
  }
  for(let k=0;k<5;k++){
   const u=-7+k*8.4
   block(0x7a7166,u,7.688,-11,1.298,.57,.93)
   metal(0x3c3c39,u,8.244,-11,1.361,.102,1.04)
  }
  masonry(0xc8a88c,34.918,-26,34.918,6.28,.12,7.19)
  for(let k=0;k<6;k++){
   const z=-23.38+k*5.262
   block(0xafa393,35,.107,z-2.59,.317,7.312,.298)
   for(const y of [.606,4.34]){
    pane(windowColour(k,1),35.018,y,z,.092,2.253,3.489)
    fine(slate,35.121,y,z,.089,2.341,.061)
   }
  }
  pad(-37.94,4.07,35.47,7.995,.191,0xb4aea5)
  pad(-41.77,-24.33,-34.89,4.07,.173,0x8a8987)
  pad(-34.91,-24.75,-15.05,-20.571,.182,0xaaaba7)
  for(let k=0;k<9;k++){
   const v=-20.9+k*2.723
   fine(0xd7d1b8,-38.532,.19,v,4.48,.022,.103)
  }
  view('Hotel Konjuh · historijski izgled',inn,...HOTEL_VIEW)
  view('Hotel Konjuh · uz park',inn,12.44,27.26,-8.27,4.96,.107)
  finish()
 }
 // The park view in Walk01 at 12:39 to 12:58 shows an open frame,
 // infill brickwork and temporary screening in front of the older tower.
 if(state.old&&city.historicHotel!==true){
  yield
  const shell=section(inn,'Hotel Konjuh · nedovršeni objekat',280)
  yield
  if(!inTiles)hotelShell(city,inn,shell.group)
  shell.finish()
  yield
  // The street view of the site shows this crane, the film does not. It stands at the
  // east end now. Before: on inn itself, which is where the new wing really stands.
  const {block,metal,fine,finish}=section(crane,'Hotel Konjuh · dizalica',280)
  // Lattice tower just inside the fence. Yellow paint, dark rollers,
  // diagonal bracing, hoist and a short bank of counterweights.
  const yellow=0xd99531,light=0xf2be53,foot=15.7
  block(0x827f73,foot,-.3,7.97,3.1,.72,3.2)
  for(const sign of [-1,1])for(const k of [-1,1]){
   metal(yellow,foot+sign*.72,.28,7.97+k*.72,.129,26.3,.129)
   for(let i=0;i<16;i++){
    const y=.47+1.6*i
    if(k<0){
     metal(light,foot,y,7.97+sign*.72,1.55,.104,.109)
     fine(yellow,foot,y-.245,7.97+sign*.72,.076,2.09,.081,0,0,(i%2?1:-1)*.728)
    }else{
     metal(yellow,foot+sign*.72,y,7.97,.108,.104,1.51)
     fine(light,foot+sign*.72,y-.245,7.97,.083,2.09,.078,0,(i%2?1:-1)*.728)
    }
   }
  }
  metal(0x665b4e,foot,26.38,7.97,2.28,.54,2.28)
  metal(light,foot-1.38,26.88,7.99,1.2,2.25,1.87)
  {
   block(0x374652,foot-1.38,27.23,8.94,1.02,1.54,.089)
   block(0x415461,foot-2,27.23,7.94,.074,1.54,1.53)
  }
  for(const sign of [-1,1]){
   for(const y of [27.08,28.39])metal(yellow,foot-12,y,7.97+sign*.65,44,.126,.123)
   for(let i=0;i<32;i++)metal(light,foot-33.31+i*1.375,26.83,7.97+sign*.65,.092,1.84,.071,0,0,(i%2?1:-1)*.81)
   metal(slate,foot-18+sign*.23,19.37,8,.027,7.78,.027)
  }
  metal(soot,foot-18,19.14,8,.67,.53,.44)
  for(let i=0;i<5;i++)block(0x777671,foot+6+i*.78,26.6,7.97,.69,1.83,1.78)
  view('Hotel Konjuh · nedovršeni objekat',inn,...HOTEL_VIEW)
  view('Hotel Konjuh · uz park',inn,12.44,27.26,-8.27,4.96,.107)
  finish()
 }
 // September 2025 roadside exhibition. Original illustrated panels share
 // one atlas. No photographs or Street View imagery are embedded.
 if(state.old&&city.historicHotel!==true){
  const {metal,block,pad,fine,finish}=section(gallery,'25. novembar · izložba uz park',103)
  const charcoal=0x343b40,labels=['Ćumurana', 'Vodenica', 'Parna lokomotiva', 'Avlija', 'Živinice']
  pad(-13,-.74,13,2.03,.18,0x918d84)
  for(let i=-5;i<=5;i++){
   const x=i*2.55
   metal(charcoal,x,.08,.065,.082,2.6,.082)
   block(0x9b968a,x,0,0,.24,.24,.24)
   if(i===5)continue
   metal(0x24362f,x+1.275,.27,-.14,2.55,1.98,.058)
   metal(0x5c582d,x+1.275,.92,0,2.5,1.47,.081)
   metal(0x262521,x+1.275,2.4,.112,.182,.079,.186)
  }
  // Pitch about the long axis. Yawing the sheets laid a 26 m X across the road.
  metal(charcoal,0,2.45,0,25.8,.09,.94)
  metal(0x43494d,0,2.715,0,25.89,.036,.088)
  for(const s of [-1,1]){
   metal(charcoal,0,2.57,.237*s,25.86,.064,.54,0,s*.49)
   metal(0x20262a,0,2.415,.478*s,25.86,.103,.041)
   for(let j=-72;j<=72;j++)fine(0x535a61,j*.179,2.636,.237*s,.028,.027,.54,0,s*.49)
  }
  finish()
  if(!inTiles&&typeof document!=='undefined'){
   const canvas=document.createElement('canvas')
   canvas.width=2560;canvas.height=320
   const ctx=canvas.getContext('2d')
   for(let i=0;i<5;i++){
    yield
    ctx.save();ctx.translate(i*512,0)
    ctx.beginPath();ctx.rect(0,0,512,320);ctx.clip()
    ctx.fillStyle='#b5cee1';ctx.fillRect(0,0,512,320)
    for(let j=0;j<4;j++){
     ctx.fillStyle=['#7a8e84','#586c52','#455340','#889157'][j]
     ctx.beginPath();ctx.moveTo(0,240)
     for(let x=0;x<=520;x+=6)ctx.lineTo(x,55+j*43+19*Math.sin(i+x*.019+j)+8*Math.cos(x*.044))
     ctx.lineTo(520,245);ctx.fill()
    }
    if(i===2){
     ctx.fillStyle='#213328';ctx.fillRect(64,117,390,53);ctx.fillRect(112,59,28,61);ctx.fillRect(314,50,106,80)
     ctx.fillStyle='#a9b7a8';ctx.fillRect(326,62,31,36);ctx.fillRect(372,62,30,36)
     ctx.fillStyle='#973e27';ctx.fillRect(48,168,411,12)
     for(let j=0;j<4;j++){ctx.beginPath();ctx.arc(110+j*92,190,25,0,2*PI);ctx.fill()}
    }else{
     for(let j=0;j<1+i%3;j++){
      const x=195-46*(i%3)+j*99
      ctx.fillStyle=i===0?'#69523d':'#e6d8b7';ctx.fillRect(x,118,127,80)
      ctx.fillStyle='#3b3025';ctx.fillRect(x+12,146,23,52);ctx.fillRect(x+69,144,28,23)
      ctx.fillStyle=i===0?'#554735':'#80412f';ctx.beginPath();ctx.moveTo(x-15,124);ctx.lineTo(x+64,59);ctx.lineTo(x+142,124);ctx.fill()
     }
    }
    ctx.fillStyle='#69602e';ctx.fillRect(0,226,512,94)
    ctx.fillStyle='#fff8da';ctx.textAlign='center';ctx.font='bold 25px Arial';ctx.fillText(labels[i],256,264)
    ctx.font='15px Arial';ctx.fillText('GRAD ŽIVINICE',256,295);ctx.restore()
   }
   const atlas=new T.CanvasTexture(canvas)
   atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4
   const m=new T.Mesh(new T.PlaneGeometry(25.5,1.47),new T.MeshStandardMaterial({map:atlas,roughness:.69}))
   atlas.wrapS=T.RepeatWrapping;atlas.repeat.x=2
   const [x,z]=gallery.point(0,.044)
   m.position.set(x,ground(gallery.x,gallery.z)+1.655,z);m.rotation.y=-gallery.r
   batches.at(-1).group.add(m)
  }
 }
 // The Blender export already has the hall shells and vaults. Register
 // details against the very same OSM edges, origins and roof equations.
 for(const [oid,n,h] of halls){
  yield
  const row=state.map.get(oid)
  if(!row)continue
  const F=fit(row.p),{w,d}=F,arched=oid<=944706708
  const {block,metal,pane,fine,pipe,vent,masonry,finish}=section(F,'Konjuh · hala '+oid,122+d*.5)
  const tint=arched?0xffe3bc:oid===944706721?0xe0a284:0xc4b3a8
  const tones=[0x3d4849,0x59605b,0x423f3d,0x6a716e,0x303335,0x454b49]
  const ridge=t=>h+(arched?2.42*(1-t*t):2.65*(1-Math.abs(t)))
  for(const side of [-1,1]){
   // Narrow brick piers, continuous concrete top rails and steel lights.
   const x=side*(w/2+.021),count=ceil(d/4.5),step=(d-.54)/count
   masonry(tint,x,-d/2,x,d/2,.855,h-3.864)
   fine(0x918c7d,x+side*.131,.839,0,.32,.11,d)
   fine(0x8c8980,x+side*.139,h-3.066,0,.31,.141,d)
   fine(soot,x+side*.152,h-.887,0,.32,.208,d)
   for(let j=0;j<count;j++){
    const z=(j+.5-count*.5)*step
    if((j+oid)%4===1)pipe(0x554e49,x+side*.262,-.027,z-step*.5,.076,h-.731)
    if((j+oid)%7===2){
     block(0x414240,x+side*.02,1.156,z,.058,2.43,2.921)
     metal(0x45574d,x+side*.071,1.222,z,.086,2.213,2.682)
     for(let q=0;q<4;q++)fine(0x6e7569,x+side*.138,1.246+q*.577,z,.039,.04,2.672)
    }
    for(let b=0;b<3;b++){
     const k=j*3+b,seed=oid+k+(side===1?5:0)
     const p=z+(b-1)*step/3
     if(seed%7===1)continue
     pane(seed%17===6?0x131818:tones[seed%6],x+side*.108,h-2.925,p,.031,1.842,step/3-.133)
     if(seed%11===3)fine(0x63503b,x+side*.146,h-2.106,p,.053,.181,step/3+.105,0,.379)
    }
   }
  }
  for(let b=0;b<n;b++){
   yield
   const half=w/(2*n),centre=(b+.5)*w/n-w/2
   for(const side of [-1,1]){
    const z=side*d*.5
    for(const k of [-1,1]){
     const edge=centre+k*half
     masonry(tint,edge,z+.012*side,centre+k*2.149,z+.012*side,.861,h-3.35)
     block(0x939082,centre+k*2.189,-.058,z+side*.247,.251,4.439,.517)
     metal(0x514b43,centre+k*1.008,-.063,z+side*.409,1.868,3.956,.082)
     for(let j=0;j<8;j++)fine(0x696159,centre+k*(.169+j*.232),.105,z+side*.456,.041,3.763,.035)
     for(let j=0;j<3;j++)fine(0x2c302e,centre+k*1.008,.327+j*1.611,z+side*.477,1.912,.057,.067)
     fine(0x282923,centre+k*.144,1.147,z+side*.57,.043,.411,.05)
     for(let j=0;j<2;j++){
      const x=centre+k*(half*(.51+.274*j))
      block(0x989383,x,.992,z+side*.049,half*.252,2.547,.327)
      pane(tones[(oid+j+b)%6],x,1.157,z+side*.226,half*.232,2.218,.065)
      fine(soot,x,2.277,z+side*.298,half*.241,.076,.052)
      fine(soot,x,1.131,z+side*.298,.067,2.226,.05)
     }
    }
    metal(0x453b35,centre,4.217,z+side*.464,5.418,.11,1.154)
    fine(0xc8b28a,centre,4.142,z+side*.838,1.287,.065,.209)
    const step=(half-.18)/6
    for(let j=-6;j<6;j++){
     const x=centre+(j+.5)*step,t=(j+.5)/6,hi=arched?min(ridge(t-.08334),ridge(t+.08334)):h
     const seed=oid+j+6+b
     pane(seed%13===3?0x171a1a:tones[seed%6],x,h-2.257,z+side*.162,step-.185,.854,.031)
     pane(tones[(seed+3)%6],x,h-1.289,z+side*.162,step-.185,1.142,.035)
     fine(0x838377,x,h-2.296,z+side*.193,.046,hi-h+2.194,.043)
     if(arched&&hi-h>.38){
      pane(tones[(seed+5)%6],x,h+.034,z+side*.027,step-.171,hi-h-.114,.032)
      fine(0x6d6a60,x,h+min(.925,(hi-h)*.63),z+side*.119,step-.11,.054,.044)
     }
    }
    const steps=arched?16:2
    for(let j=0;j<steps;j++){
     const u=2*j/steps-1,v=u+2/steps,a=ridge(u),c=ridge(v),angle=atan2(c-a,(v-u)*half)
     fine(0x9c7665,centre+(u+v)*half*.5,(a+c)*.5-.031,z+side*.348,hypot((v-u)*half,c-a)+.038,.091,.084,0,0,angle)
    }
   }
   if(arched){
    // Raised segmented roof lights. Individual opal panes retain the
    // dashed rhythm of the ridge strips visible in the overflight.
    const count=max(2,round(d/17)),step=d/count
    for(let j=0;j<count;j++){
     const z=(j+.5-count*.5)*step,len=step*.736
     metal(0x6c7071,centre,h+2.401,z,1.611,.124,len+.173)
     pane(0xbfc6bf,centre,h+2.517,z,1.403,.132,len)
     for(let k=0;k<=7;k++)fine(0x555752,centre,h+2.63,z+(k/7-.5)*len,1.469,.043,.046)
    }
    for(const s of [-1,1])for(const q of [-1,1])vent(centre+s*half*.388,ridge(.388)-.035,q*(d/2-2.44))
   }else{
    for(const k of [-1,1]){
     const count=ceil(d/2.35)
     for(let j=0;j<count;j++){
      const z=(j+.5-count*.5)*d/count
      fine(0x6c645a,centre+half*.5*k,h+1.323,z,hypot(half,2.65),.055,.075,0,0,-k*atan2(2.65,half))
     }
    }
   }
  }
  finish()
 }
 yield
 if(state.map.has(944706720)){
  const {block,metal,pane,pipe,fine,face,masonry,pad,finish}=section(mill,'Konjuh · kotlovnica i dimnjak',227)
  const point=(a,y)=>{
   const r=2.83-.026*y+.042
   return [mill.x+cos(a)*r,ground(mill.x,mill.z)+y,mill.z+sin(a)*r]
  }
  // Wrap the original tapered twenty-sided shaft, with darker upper
  // courses, surviving external hoops and maintenance ladder.
  for(let i=0;i<20;i++){
   const y=.957+i*2.95,top=y+2.824
   for(let k=0;k<40;k++){
    const a=k*PI/20,b=(k+1)*PI/20
    face(brick,i>=18?0x746658:i%5===0?0xf7d5b0:0xdcb9a4,
     [point(a,y),point(b,y),point(b,top),point(a,top)],(2.83-y*.026)*PI/42,1.29)
   }
   const z=-(2.83-.026*y+.233)
   for(const x of [-.208,.208])fine(0x6b5145,x,y,z,.043,2.961,.041,0,.026)
   for(let j=0;j<9;j++)fine(0x756357,0,y+j*2.95/9,z+.026*(j*2.95/9-1.475),.474,.033,.036)
   for(const s of [-1,1])fine(0x5c5045,.213*s,y+.046,z+.151,.072,.087,.402)
  }
  // Estimated split collars, cage hoops and safety rails on the access ladder.
  for(const y of [12.3,24.1,35.9,47.7,56.55]){
   const r=2.83-.026*y+.286
   for(let i=0;i<12;i++){
    const a=(i+.5)*PI/6
    fine(0x554d45,.425*sin(a),y,-r-.286+.425*cos(a),.23,.044,.038,-a)
   }
   for(const x of [-.43,.43]){
    fine(0x65534a,x,y,-r-.084,.045,.058,.511)
    fine(0xb9a18a,x,y-.04,-r-.339,.076,.099,.066)
   }
  }
  for(let j=0;j<3;j++){
   const z=10.53,u=-5.28+j*3.73
   for(const x of [u-.08,u+.08])fine(0x736657,x,1.8,z,.065,5.24,.065)
   for(const h of [2.16,4.76,6.41])fine(0x373936,u,h,z,.346,.071,.149)
   metal(0x50493d,u,6.98,z,.424,.305,.329)
   fine(0xbfb299,u,7.31,z+.02,.586,.03,.46)
  }
  const floorY=ground(-355,-305)-ground(mill.x,mill.z)
  for(let n=0;n<4;n++){
   const u=-6.5+n*3.73
   const v=10.205
   pane(0x2c3336,u,floorY+7.023,v,1.741,5.192,.067)
   for(let j=0;j<8;j++)fine(0x807d6e,u,floorY+7.27+.659*j,v-.061,1.994,.055,.053)
   fine(0x968f7a,u,floorY+7.012,v-.074,.066,5.277,.045)
   block(0xc2beb0,u,6.899+floorY,v-.062,2.141,.126,.421)
  }
  // Estimated steel window grids, roof flashings and loading shutters on
  // the long sides of the boiler house. Limits match the exported shell.
  for(const side of [-1,1]){
   const u=-1.02+side*7.63
   metal(0x716354,u,floorY+12.82,21.3,.24,.17,21.85)
   for(let j=0;j<6;j++){
    const v=12.49+j*3.47
    block(0x9e927f,u,floorY+6.43,v,.17,6.52,.29)
    pane(j%2?0x495657:0x364548,u+side*.05,floorY+7.47,v+1.32,.079,4.53,2.19)
    for(let k=0;k<7;k++)fine(0x68584a,u+side*.102,floorY+7.49+.75*k,v+1.32,.056,.059,2.28)
    for(let k=0;k<4;k++)fine(0x695442,u+side*.115,floorY+7.5,v+.22+.74*k,.066,4.55,.062)
    block(0xc3baa9,u+side*.08,floorY+7.32,v+1.32,.3,.14,2.46)
   }
   pipe(0x584b3f,u+side*.21,floorY+6.43,11.14,.095,6.61)
  }
  // Surviving ground-level steam lines enter above a clear maintenance lane.
  for(const x of [-1.48,1.48]){
   for(let j=0;j<3;j++){
    const z=4.12+j*2.38
    fine(0x504746,x,.095,z,.107,4.489,.116)
    fine(0x4f4741,0,4.535,z,3.134,.132,.138)
   }
  }
  for(const x of [-.718,.627]){
   metal(0x968b7d,x,4.672,6.377,.492,.469,7.433)
   for(let j=0;j<6;j++)fine(0x58504b,x,4.591,3.19+j*1.26,.542,.608,.093)
  }
  // The old silo row is a cleared slab in the July 2026 site photographs.
  // Fragmented footings below knee height stay out of drivable lanes.
  let seed=7345
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(const id of retired){
   const p=state.map.get(id)?.p
   if(!p)continue
   const [u,v]=mill.local(...centre(p))
   for(let j=0;j<33;j++){
    const x=u+(random()-.5)*5.1,z=v+(random()-.5)*8.7
    const y=ground(...mill.point(x,z))-ground(mill.x,mill.z)
    const col=[0x98917d,0xb9b5ae,0x897c72,0x9a6954,0x766e62][j%5]
    block(col,x,y+.103,z,.261+random()*.868,.1+random()*.373,.127+random()*.816,random()*PI,(random()-.5)*.47,(random()-.5)*.41)
   }
  }
  pad(-33,-31.8,28,-24,.181,0xa5947b)
  pad(6.78,-24,12.12,11.53,.181,0x908779)
  view('Konjuh · dimnjak',mill,10.44,-26,0,0,.33)
  view('Konjuh · prozori hala',mill,-12.11,-19.42,-21,-36,.158)
  finish()
 }
 yield
 if(state.map.has(HUT)){
  retirePortal(city,former)
  konjuhGate(city,section,gate,view)
 }
 if(state.map.has(SALON))konjuhSalon(city,section,basis(...FRONT),view)
 yield
 let park=null
 if(state.old&&city.historicHotel!==true)try{park=yield* konjuhParkSteps(city,section,basis)}catch(e){console.error('[konjuh]',e)}
 yield
 let square=null
 if(state.old&&city.historicHotel!==true)try{square=konjuhSquare(city,section,plaza)}catch(e){console.error('[konjuh]',e)}
 function height(x,z){
  const laid=square?.height(x,z)
  if(laid)return laid
  const ground=park?.height(x,z)
  if(ground)return ground
  if(x>84||x< -500||z> -140||z< -550)return 0
  for(const {F,u,v,U,V,height} of pads){
   if(Math.abs(x-F.x)>58||Math.abs(z-F.z)>58)continue
   const [a,b]=F.local(x,z)
   if(a>u&&a<U&&b>v&&b<V)return height
  }
  return 0
 }
 function tick(x,z,alt=0){
  park?.tick(x,z,alt)
  for(const {group,lod,F,reach} of batches){
   const d=hypot(x-F.x,z-F.z)
   group.visible=d<reach+min(300,alt*.84)
   lod.visible=group.visible&&alt<120&&d<min(reach,161)
  }
 }
 state.api={places,height,paved:(x,z)=>square?.height(x,z)?true:park?.height(x,z)?park.paved(x,z):height(x,z)>0,tick,cars:park?.cars||[],stats:{parts,meshes,hidden}}
 return state.api
}
