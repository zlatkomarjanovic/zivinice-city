import {addFixture} from './fixture-lights.js'
import {retire} from './geo-shell.js'
import {prepareStrip,strip} from './m18-strip.js'
import {prepareHalls} from './halls.js'
import {YARDS,benches,stationYards} from './station-yards.js'
import {PINK_STATION,pinkStation,preparePink,pinkYard} from './pink-station.js'
import {HIFA_STATION,hifaStation} from './bingo-hifa.js'
import {origin as mallOrigin,angle as mallAngle,toWorld as onMall,HIFA} from './bingo-levels.js'
// One visually identified station plus seven OSM amenity=fuel points in the 8 km x 6 km city cut, 16 December 2026.
// Local u follows a frontage, positive v faces the approach. See fuel.md for sources.
const vivo=['IN VIVO',0xf0f0ed,0xbc1e63,0x53565c,'MARKET']
export const sites=[
 // node, replaced building, local datum and angle, search name, colours,
 // shop [u,width,front,depth], canopy [u,width,back,front], pump centres,
 // paved extent [left,right,back,front], eye, pylon
 [8230214371,885024105,-24.84,72.73,-2.158,'IN VIVO · Željeznička',vivo,
  [-.4,31.5,-2.7,7.76],[-.5,31.5,-2.8,7.9],[-9,0,8.7],[3.2],[-24,25,-11,18.2],[13.4,23.85],[-16.1,12.95]],
 // Built in bingo-hifa.js in the frame of the mall: datum, angle and eye are taken from there.
 [3718769978,885025216,...mallOrigin,mallAngle,'HIFA Petrol · I ulica',["HIFA PETROL",0x251f21,0xcb173d,0x43434a,'HP SHOP'],
  [-27.6,6.5,25,33.6],[-30,22.4,34.65,45.9],[-29,-21.9],[42.7],[-54.3,-13,11.9,57],[-47.5,56.2],[-21.5,51.4]],
 [4786179738,966830326,597.13,514.69,1.489,'Bingo Petrol · M-18 (Šabanović)',['Bingo Petrol',0x04613e,0xfffeee,0x424f47,'MARKET'],
  [14.46,14.84,-1.58,14.85],[.59,12.83,-6.5,9.7],[.5],[-2.83,8.29],[-16,25,-5.4,12.3],[-12,15.1],[13.7,10.4]],
 [4755125572,0,593.50,1249.83,-1.708,'M-18 · M-17.1',['',0xe6e8e7,0x476473,0x313d41,'PRODAVNICA'],
  // The shop is invented: no map or photo shows one here, the owner wants one at every station.
  [.9,8.4,-6.4,6],[.8,13.9,-5,6.8],[.4],[-2.45,4.12],[-10,17,-14,15],[10,16.4],[-8.4,10.3]],
 [842390972,0,826.62,2038.48,1.395,'Energopetrol · Kovači',['EP',0xf26923,0x16416b,0xecf0ef,'FRESH CORNER'],
  [-6,18,-10.94,9.2],[-3.9,23,-11.26,6.7],[-10,-3.7],[-1.89,4.23],[-25,22,-12.6,15],[10,19],[-20.6,11.25]],
 [842390977,123452436,-1884.03,-2563.22,.741,'IN VIVO · M-18',vivo,
  [-15.39,18.36,-1.24,7.59],[-1.1,34.7,-2.86,13.7],[-12,-1,10.4],[5.16,11.38],[-34,26,-6,24.5],[-15,29.6],[21,22.1]],
 [2317021142,222765620,3535.80,1904.13,-1.597,'Istočni prilaz · 18.6944 E',['',0xf6f4ec,0x296870,0x4b4e47,''],
  [-.4,16.1,-3.6,9.86],[0,12.1,-3.8,12.4],[0],[.6,9],[-13.2,13.35,-6.4,15.5],[10.9,17.4],[-10.1,11.4]],
 // Local key. The mapped building shell includes the canopy.
 ['optimax',238964241,337,-305,-2.107,'HIFA OptiMax · Oslobođenja',['HIFA',0xe9a433,0xc92720,0xe3dbd0,'HIFA'],
  [0,14.58,.87,6.23],[-.37,11.58,.64,9.08],[-3.31,2.48],[5.41],[-12.49,24.4,-7.2,11.35],[-11.2,6.5],[22.87,8.33]]
]

// Remove only generic building triangles whose three plan vertices lie
// on or just outside a named footprint. Ground, railway and roads stay intact.
// keys: the materials of the base mesh that may belong to the building.
const WALLS=['ivory','white','blue','workshop','tile','flat','metal','vitrine','sand','apricot','wood','glass']
export function clearMasses(D,chunks,mats,list,keys=WALLS){
 const ids=new Set(list)
 const zones=D.blocks.filter(([,id])=>ids.has(id)).map(([p,id])=>{
  const x=p.map(q=>q[0]),z=p.map(q=>q[1])
  return {p,id,x0:Math.min(...x)-1.35,x1:Math.max(...x)+1.35,z0:Math.min(...z)-1.35,z1:Math.max(...z)+1.35}
 })
 function onSite(r,x,z){
  if(x<r.x0||z<r.z0||x>r.x1||z>r.z1)return false
  const p=r.p
  let inside=false
  for(let i=0,j=p.length-1;i<p.length;j=i++){
   const [a,b]=p[j],[c,d]=p[i],dx=c-a,dz=d-b
   const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
   if((x-a-t*dx)**2+(z-b-t*dz)**2<1.35**2)return true
   if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)inside=!inside
  }
  return inside
 }
 const targets=new Set(keys.map(key=>mats[key]).filter(Boolean))
 for(const [mesh,sphere] of chunks){
  if(!targets.has(mesh.material))continue
  const {x,z}=sphere.center,rad=sphere.radius
  const near=zones.filter(r=>x+rad>=r.x0&&x-rad<=r.x1&&z+rad>=r.z0&&z-rad<=r.z1)
  if(!near.length)continue
  const g=mesh.geometry,p=g.attributes.position.array
  // A chunk that was edited before has an index. Its vertices are shared, so moving
  // them would pull other triangles along: there the triangles leave the index.
  if(g.index){
   const old=g.index.array,keep=[]
   for(let i=0;i+2<g.index.count;i+=3){
    const t=[old[i],old[i+1],old[i+2]]
    if(!near.some(r=>t.every(v=>onSite(r,p[v*3],p[v*3+2]))))keep.push(...t)
   }
   if(keep.length<g.index.count)g.setIndex(keep)
   continue
  }
  let dst=0
  for(let i=0;i<p.length;i+=9){
   let skip=false
   for(const r of near){
    if(onSite(r,p[i],p[i+2])&&onSite(r,p[i+3],p[i+5])&&onSite(r,p[i+6],p[i+8])){skip=true;break}
   }
   if(skip)continue
   if(dst!==i/3)for(const a of Object.values(g.attributes)){
    const n=a.itemSize,start=i/3*n
    a.array.copyWithin(dst*n,start,start+3*n)
   }
   dst+=3
  }
  if(dst<g.attributes.position.count){
   for(const a of Object.values(g.attributes)){
    a.array=a.array.subarray(0,dst*a.itemSize);a.count=dst;a.needsUpdate=true
   }
   g.setDrawRange(0,dst)
  }
 }
}

// The five mapped shells that a station of this file replaces. Their rows stay in D.blocks:
// the house dressing, doors and facades address buildings by row number, and taking rows
// out moved every later building by up to five. Safe to call twice.
export {clearRoadside} from './m18-strip.js'
export function prepareFuel(D){
 // OptiMax (238964241) as well: the house dressing put a two storey house on its outline.
 // The slope of the M-18 does not end there, the site has its own bench in bridges.js.
 for(const [,id] of sites)if(id)retire(D,id)
 benches(D)
 prepareStrip(D);preparePink(D);prepareHalls(D)
}

export function fuel({T,scene,D,drawn,ground:baseGround,forecourtGround=baseGround,tex={},mats={},chunks=[],kit=null,pbr=null},data=sites){
 const {cos,sin,atan2,max,min,abs,PI}=Math
 // Fixtures, material-independent collision, pad heights and third-party yards stay live.
 const inTiles=data===sites&&drawn?.('fuel')
 const positions=[],normals=[],colors=[],uv=[],indices=[],places=[],areas=[],groups=[],roofs=[]
 const levels=new Map()
 let pink=null,petrol=null
 const cube=new T.BoxGeometry(1,1,1),rod=new T.CylinderGeometry(1,1,1,18)
 const mat=new T.Matrix4(),v=new T.Vector3(),q=new T.Quaternion(),up=new T.Vector3(0,1,0)
 const norm=new T.Matrix3(),color=new T.Color(),size=new T.Vector3()
 const steel=0x39454c,white=0xf2f3ee,alloy=0xbac0bf,shadow=0x3c4344,black=0x191e22,grey=0x73797c,yellow=0xefb536
 const body=new T.MeshStandardMaterial({vertexColors:true,metalness:.21,roughness:.52,envMapIntensity:.63})
 const glazing=new T.MeshStandardMaterial({vertexColors:true,metalness:.64,roughness:.156,envMapIntensity:1.2})
 const asphalt=new T.MeshStandardMaterial({vertexColors:true,roughness:.91,map:tex.asphalt_02||null,normalMap:tex.asphalt_02_nor||null,normalScale:new T.Vector2(.38,.38)})
 body.userData.cityFinish='masonry'
 glazing.userData.cityFinish='shopGlass'
 asphalt.userData.cityFinish='paved'
 const lights=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
 const face=document.createElement('canvas')
 face.width=face.height=inTiles?1:2048
 const brush=face.getContext('2d'),ids=new Map()
 const atlas=new T.CanvasTexture(face)
 atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4
 const signs=new T.MeshStandardMaterial({map:atlas,roughness:.39,metalness:.06,emissiveMap:atlas,emissive:0x353535})
 // Filtration and dust are controlled independently of the facade
 // colours. The concrete reads local coordinates in metres.
 const slab=new T.MeshStandardMaterial({vertexColors:true,roughness:.78,envMapIntensity:.49})
 slab.onBeforeCompile=s=>{
  const aggregate=tex.centre_concrete||tex.asphalt_02
  if(!aggregate)return
  s.uniforms.aggregate={value:aggregate}
  s.vertexShader='varying vec3 padPoint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n padPoint=position;')
  s.fragmentShader='uniform sampler2D aggregate; varying vec3 padPoint;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 p=padPoint.xz;
   vec3 grain=texture2D(aggregate,p*.38).rgb;
   vec3 padScale=texture2D(aggregate,mat2(.8,.6,-.6,.8)*p*.097).rgb;
   float grit=dot(grain,vec3(.3,.6,.1));
   float weather=dot(padScale,vec3(.3,.6,.1));
   float tread=abs(mod(p.x+.057*sin(p.y*.7)+1.47,3.21)-1.605);
   float wear=1.-smoothstep(.028,.214,abs(tread-.798));
   float mark=clamp(.32+1.38*grit+.47*weather,.42,1.53);
   #ifdef OPTIMAX_PAD
    vec2 island=vec2(min(abs(p.x+3.31),abs(p.x-2.48)),abs(p.y-5.41));
    float rim=length(max(island-vec2(1.35,.44),0.));
    mark*=(1.-.54*exp(-rim*3.)-.15*exp(-rim*.76))*(1.-.51*exp(-abs(p.y-.87)*1.97));
   #endif
   diffuseColor.rgb*=vec3(1.04,1.,.944)*mark*(1.-wear*.37);
  `).replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   roughnessFactor=clamp(.52+.53*grit-.13*wear,.31,.93);
  `)
 }
 slab.userData.cityFinish='masonry'
 const storeGlass=new T.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.243,
   envMapIntensity:1.44,roughness:.102,metalness:.31,depthWrite:false})
 const pantry=new T.MeshStandardMaterial({vertexColors:true,metalness:.08,roughness:.44})
 pantry.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>',`
   #include <lights_fragment_end>
   reflectedLight.indirectDiffuse+=vec3(.419,.332,.271)*diffuseColor.rgb;
  `)
 }
 const entries=[]
const kitOK=n=>!!(kit&&kit.has&&kit.has(n))
 const painted=new Map()
 const paint=c=>{
  if(!painted.has(c)){
   let m=null
   try{m=pbr&&pbr.get?pbr.get('paint',{color:c}):null}catch(e){}
   painted.set(c,m||new T.MeshStandardMaterial({color:c,roughness:.45,metalness:.3}))
  }
  return painted.get(c)
 }
 // Kit parts named brand_* take the colours of the station they stand in.
 const glows=new Map()
 // Emissive kit parts get private copies so they can follow the night level.
 const glow=m=>{
  if(!glows.has(m.name)){const c=m.clone();c.userData.base=m.emissiveIntensity;glows.set(m.name,c)}
  return glows.get(m.name)
 }
 const recolor=(m,pal)=>Array.isArray(m)?m.map(x=>recolor(x,pal)):(m.name||'').startsWith('emissive_')?glow(m):m.name==='brand_primary'?paint(pal.cap):m.name==='brand_accent'?paint(pal.accent):m.name==='brand_body'?paint(0xe9ebe7):m
 function instancedKit(name,matrices,pal,lod=0){
  const group=new T.Group(),m4=new T.Matrix4()
  group.name='kit:'+name
  for(const part of kit.meshes(name,lod)){
   const mesh=new T.InstancedMesh(part.geometry,recolor(part.material,pal),matrices.length)
   for(let i=0;i<matrices.length;i++)mesh.setMatrixAt(i,m4.multiplyMatrices(matrices[i],part.matrix))
   mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere()
   mesh.castShadow=mesh.receiveShadow=true
   group.add(mesh)
  }
  return group
 }
 const rgb=c=>'#'+c.toString(16).padStart(6,'0')
 function add(g,c,x,y,z,w,h,d,rot=0,axis=up){
  if(inTiles)return
  q.setFromAxisAngle(axis,rot)
  mat.compose(v.set(x,y,z),q,size.set(w,h,d))
  norm.getNormalMatrix(mat)
  const base=positions.length/3
  color.setHex(c)
  for(let i=0;i<g.attributes.position.count;i++){
   v.fromBufferAttribute(g.attributes.position,i).applyMatrix4(mat);positions.push(v.x,v.y,v.z)
   v.fromBufferAttribute(g.attributes.normal,i).applyNormalMatrix(norm);normals.push(v.x,v.y,v.z)
   colors.push(color.r,color.g,color.b)
  }
  for(let i=0;i<g.index.count;i++)indices.push(base+g.index.array[i])
 }
 const box=(c,u,h,v,w,height,d,rot=0)=>add(cube,c,u,h+height*.5,v,w,height,d,rot)
 const cylinder=(c,u,h,v,r,height)=>add(rod,c,u,h+height*.5,v,r,height,r)
 function finish(root,material){
  if(!positions.length)return
  const g=new T.BufferGeometry()
  for(const [k,a,s] of [['position',positions,3],['normal',normals,3],['color',colors,3],['uv',uv,2]]){
   if(a.length)g.setAttribute(k,new T.Float32BufferAttribute(a,s))
   a.length=0
  }
  g.setIndex([...indices]);indices.length=0
  if(!g.attributes.normal)g.computeVertexNormals()
  g.computeBoundingSphere()
  const m=new T.Mesh(g,material)
  m.castShadow=material===body;m.receiveShadow=true;root.add(m)
 }
 function label(txt,ink,bg,x,y,z,w,h,angle=0){
  if(inTiles||!txt)return
  const key=[txt,ink,bg].join('/')
  if(!ids.has(key)){
   const k=ids.size
   if(k>=64)throw Error('Fuel sign atlas exhausted')
   ids.set(key,k)
   const a=k%4*512,b=Math.floor(k/4)*128
   brush.fillStyle=rgb(bg);brush.fillRect(a,b,512,128)
   brush.fillStyle=rgb(ink);brush.textAlign='center';brush.textBaseline='middle'
   if(txt==='LCD'){
    brush.fillStyle='#b7c9b8';brush.fillRect(a,b,512,128)
    brush.fillStyle='#1c2928';brush.font='bold 91px monospace'
    brush.fillText('0.00',a+333,b+69,293)
    brush.font='bold 39px Arial';brush.fillText('TOTAL',a+95,b+65,144)
   }else if(txt==='IN VIVO'){
    brush.font='italic 900 94px Arial'
    brush.fillText('in vivo',a+251,b+69,413)
    brush.fillRect(a+92,b+113,309,5)
   }else if(txt==='HIFA PETROL'){
    brush.font='italic 900 119px Arial';brush.fillText('hp',a+92,b+56,130)
    brush.font='italic 900 53px Arial';brush.fillText('HIFA PETROL',a+329,b+68,306)
    brush.fillStyle='#cc1741';brush.fillRect(a+178,b+95,290,5)
   }else if(txt==='Bingo Petrol'){
    brush.font='900 92px Arial';brush.fillText('Bingo',a+161,b+67,261)
    brush.font='57px Arial';brush.fillText('Petrol',a+387,b+72,182)
   }else if(txt==='HIFA'){
    brush.fillStyle='#c52718';brush.font='italic 900 126px Arial'
    brush.fillText('HIFA',a+251,b+64,425)
   }else{
    brush.font='900 83px Arial, sans-serif';brush.fillText(txt,a+256,b+68,462)
   }
  }
  entries.push([ids.get(key),x,y,z,w,h,angle])
 }
 function labels(root){
  for(const [id,x,y,z,w,h,a] of entries){
   const start=positions.length/3
   for(const [f,t] of [[0,0],[1,0],[1,1],[0,1]]){
    positions.push(x+(f-.5)*w*cos(a),y+(t-.5)*h,z-(f-.5)*w*sin(a))
    uv.push((id%4*512+4+f*504)/2048,1-(Math.floor(id/4)*128+4+(1-t)*120)/2048)
   }
   indices.push(start,start+1,start+2,start,start+2,start+3)
  }
  finish(root,signs);entries.length=0
 }
 clearMasses(D,chunks,mats,sites.map(q=>q[1]).filter(Boolean))
 prepareFuel(D)
 for(const [id,former,X,Z,a,name,palette,shop,roof,rows,lanes,apron,eye,pylon] of data||sites){
  const [brand,primary,accent,trim,shopname]=palette
  const optimax=id==='optimax',ground=optimax||YARDS[id]?.bench?forecourtGround:baseGround
  const bingo=id===4786179738
  const bright=[],lamp=(...args)=>bright.push(args),inside=new Set()
  const lampIn=(...args)=>{bright.push(args);inside.add(args)}
  const luma=c=>((c>>16&255)*.3+(c>>8&255)*.59+(c&255)*.11)/255
  const pal=luma(primary)>.8?{cap:accent,accent:primary}:{cap:primary,accent}
  const pieces=new Map()
  let shopSpec=null
  const [u0,u1,v0,v1]=apron,[center,width,rear,front]=roof
  const root=new T.Group(),detail=new T.Group(),ca=cos(a),sa=sin(a)
  const H=ground(X,Z)+.123
  root.name='Benzinska pumpa | '+name;root.rotation.y=-a;root.position.set(X,H,Z)
  root.add(detail);scene.add(root)
  const project=(x,z)=>[X+ca*x-sa*z,Z+sa*x+ca*z]
  const level=(x,z)=>ground(X+ca*x-sa*z,Z+sa*x+ca*z)+.123-H
  // Local placement of a kit asset on this forecourt. sy stretches height only.
  const put=(name,x,z,yaw=0,sy=1,dy=0,lod=0)=>{
   if(!kitOK(name))return false
   if(inTiles)return true
   const k=name+'#'+lod
   if(!pieces.has(k))pieces.set(k,[name,lod,[]])
   pieces.get(k)[2].push(new T.Matrix4().compose(new T.Vector3(x,level(x,z)+dy,z),new T.Quaternion().setFromAxisAngle(up,yaw),new T.Vector3(1,sy,1)))
   return true
  }
  const onPad=(x,z)=>x>u0+.6&&x<u1-.6&&z>v0+.6&&z<v1-.6
  const [ex,ez]=project(...eye),[cx,cz]=project(center,(front+rear)*.5)
  places.push(['Benzinska pumpa · '+name,ex,ez,atan2(cx-ex,ez-cz)])
  // Canopies of the two stations with files of their own, for the fire (crash-station.js): underside in y.
  if(id===HIFA_STATION){
   groups.push({X,Z,root,detail});try{petrol=hifaStation({T,scene,D,pbr,kit},baseGround)}catch(e){console.error('[bingo]',e)}
   const [a,b,c,d]=HIFA.roof,[x,z]=onMall((a+b)/2,(c+d)/2);roofs.push({x,y:baseGround(...mallOrigin)+5.95,z,w:b-a,d:d-c,ux:cos(mallAngle),uz:sin(mallAngle)});continue
  }
  if(id===PINK_STATION){
   const [p,q]=pinkYard(),l=Math.hypot(q[0]-p[0],q[1]-p[1]),ux=(q[0]-p[0])/l,uz=(q[1]-p[1])/l,at=(u,v)=>[p[0]+(u+19)*ux-(v-28.55)*uz,p[1]+(u+19)*uz+(v-28.55)*ux],[x,z]=at(-1,15.9)
   roofs.push({x,y:baseGround(...at(0,16))+.155+4.72,z,w:31,d:16.8,ux,uz})
   groups.push({X,Z,root,detail});pink=pinkStation({T,scene,D,pbr,kit},baseGround);continue
  }
  const solid=(x,z,w,d)=>{
   const corners=[[1,1],[1,-1],[-1,-1],[-1,1]].map(([s,t])=>project(x+s*w/2,z+t*d/2))
   D.blocks.push([corners,'fuel-'+id+'-'+D.blocks.length])
  }
  areas.push({X,Z,ca,sa,u0,u1,v0,v1})
  groups.push({X,Z,root,detail})
  // Surface follows the height field. Short sections avoid gaps in the sloping forecourts.
  const nx=Math.ceil((u1-u0)/1.72),nz=Math.ceil((v1-v0)/1.72)
  if(!inTiles)for(let i=0;i<=nz;i++)for(let j=0;j<=nx;j++){
   const x=u0+j*(u1-u0)/nx,z=v0+i*(v1-v0)/nz
   positions.push(x,level(x,z),z)
   uv.push(x/5.2,z/5.2)
   const under=max(0,min(1,(width/2+2-abs(x-center))*.4,(front+2-z)*.4,(z-rear+2)*.4))
   const occluded=lanes.some(y=>abs(y-z)<1.3)&&rows.some(u=>abs(u-x)<2.2)
   const light=.67-.23*under-(occluded?.17:0)+.03*sin(x*.7+z*.3)
   colors.push(light,light*.988,light*.936)
   if(j<nx&&i<nz){
    const k=i*(nx+1)+j
    indices.push(k,k+nx+1,k+1,k+1,k+nx+1,k+nx+2)
   }
  }
  finish(root,asphalt)
  const glass=[],displayGlass=[]
  const stripe=(x,z,w,d,c=white,r=0)=>{
   const start=positions.length
   box(c,x,level(x,z)+.021,z,w,.008,d,r)
   for(let i=start;i<positions.length;i+=3)positions[i+1]+=level(positions[i],positions[i+2])-level(x,z)
  }
  // A separate, pale apron around the dispensers with expansion joints.
  const left=center-width/2+.48,right=center+width/2-.48
  for(let x=left;x<right;x+=2.1)for(let z=max(v0,rear);z<front;z+=2.1){
    const w=min(2.1,right-x),d=min(2.1,front-z),u=x+w/2,t=z+d/2
    if(w<.05||d<.05)continue
    const y=level(u,t)
    const g=(u,t)=>level(u,t)
    const tiltX=Math.atan2(g(u+w/2,t)-g(u-w/2,t),w)
    const tiltZ=Math.atan2(g(u,t+d/2)-g(u,t-d/2),d)
    const start=positions.length
    box((x+z)%4<2?0x858586:0x818283,u,y-.09,t,w-.022,.103,d-.022)
    for(let i=start;i<positions.length;i+=3){
      positions[i+1]+=(positions[i]-u)*tiltX+(positions[i+2]-t)*tiltZ
    }
  }
  for(const x of rows)for(const z of lanes){
   for(const k of [-1,1]){
    stripe(x+k*2.29,z,.099,1.961,0xe5b545)
    stripe(x+k*1.795,z+.974,.982,.093,0xe5b545)
    stripe(x+k*1.795,z-.974,.982,.093,0xe5b545)
   }
  }
  // Forecourt drainage grilles follow the fall of the concrete.
  for(let j=0;j<width-1;j++){
    const x=center-width/2+j+.53,z=front+.56,y=level(x,z)
    box(shadow,x,y+.004,z,.994,.012,.193)
    for(let i=0;i<7;i++)box(grey,x+i*.141-.423,y+.015,z,.039,.009,.173)
  }
  if(optimax){
   const pad=slab.clone()
   pad.onBeforeCompile=slab.onBeforeCompile
   pad.defines={OPTIMAX_PAD:1}
   finish(root,pad)
  }else finish(root,slab)
  function retail(x,w,face,depth,lettering){
   if(w<1)return
   const b=level(x,face),back=face-depth/2
   const open=optimax||(kitOK('retail_gondola')&&depth>=5&&w>=8)
   if(!shopSpec||depth>shopSpec.depth)shopSpec={x,w,face,depth}
   solid(x,back,w,depth)
   if(open){
    // Leave physical depth behind the plate glass. Merchandise, shelves,
    // ceiling and slab have real parallax from either approach.
    box(0x817974,x,b-1.4,back-1.53,w,5.18,depth-3.06)
    box(0xb4ac9b,x,b-.318,face-1.56,w,.48,3.32)
    box(0xdcdcd7,x,b+3.015,face-1.55,w,.8,3.27)
    for(const s of [-1,1])box(trim,x+s*(w*.5-.095),b-.281,face-1.594,.19,3.66,3.47)
   }else box(trim,x,b-1.4,back,w,5.18,depth)
   box(white,x,b+3.76,back,w+.24,.26,depth+.36)
   box(primary,x,b+3.08,face+.11,w+.2,.67,.31)
   box(accent,x,b+3.04,face+.17,w+.18,.08,.31)
   box(black,x,b+.026,face+.06,w+.03,.26,.11)
   box(alloy,x,b+3.87,back-.14,w*.68,.36,depth*.73)
   const a=Math.max(5,Math.round(w/2.04)),span=(w-.53)/a
   for(let i=0;i<a;i++){
    const u=x-(w-.53)*.5+(i+.5)*span
    const entry=i===Math.floor(a/2)
    if(open)displayGlass.push([0x70909c,u,b+.19,face+.078,span-.055,2.84,.026])
    else glass.push([i%3?0x54707a:0x364e5e,u,b+.19,face+.078,span-.055,2.84,.066])
    box(alloy,u+.5*span,b+.12,face+.131,.083,2.95,.149)
    box(shadow,u,b+2.4,face+.136,span,.073,.104)
    box(accent,u,b+1.15,face+.13,span,.076,.045)
    if(entry){
     box(steel,u,b+.145,face+.135,.086,2.28,.087)
     for(const sign of [-1,1])box(alloy,u+sign*.16,b+.91,face+.219,.039,.59,.055)
     box(grey,u,b+.005,face+.34,span+.11,.143,.68)
     box(steel,u,b+2.93,face+.59,span+.58,.12,1.19)
     lamp(0xfff1dc,u,b+2.902,face+.91,span*.83,.027,.188)
     box(shadow,u,b+.147,face+.497,span-.12,.019,.299)
     for(const dir of [-1,1]){
      const m=u+dir*(span*.5+.28)
      cylinder(steel,m,b+.018,face+.89,.057,.857)
      cylinder(accent,m,b+.706,face+.89,.06,.094)
     }
    }else if(i%4===1){
     box(white,u,b+.55,face+.163,.72,1.26,.047)
     box(primary,u,b+1.56,face+.198,.67,.194,.047)
     for(let k=0;k<3;k++)box(grey,u-.04,b+.89+.177*k,face+.191,.45-.06*k,.048,.044)
    }
   }
   const fx=x-w*.5+.739
   // Refrigerated display and stacks of bottles stand clear of doors.
   if(w>9){
    const t=face+.39
    box(steel,fx,b+.023,t,.937,2.117,.674)
    box(primary,fx,b+1.791,t,.949,.318,.701)
    glass.push([0x608496,fx,b+.172,t+.353,.794,1.563,.045])
    for(let k=0;k<4;k++){
     box(alloy,fx,b+.197+k*.382,t+.381,.781,.026,.063)
     for(let j=0;j<5;j++)box([0x597d8c,0xc89b63,0x588478,0x7a3d3d][k],fx+(j-2)*.143,b+.227+k*.382,t+.386,.107,.21,.046)
    }
    const ax=x+w*.5-1.43
    box(steel,ax,b+.043,face+.47,1.653,.079,.723)
    for(let i=0;i<3;i++)for(let n=0;n<4-i;n++){
     const p=ax+.351*(n-(3-i)/2)
     box(0x819eae,p,b+.127+i*.31,face+.47,.328,.28,.536)
     box(0xcadbe1,p,b+.193+i*.31,face+.47,.329,.073,.548)
    }
   }
   for(let i=1;i<w/1.4;i++)box(trim,x-w/2+i*1.4,b+3.134,face+.267,.008,.589,.008)
   for(const k of [-1,1]){
    box(alloy,x+k*w*.41,b+4.01,back,1.37,.718,1.031)
    for(let j=0;j<6;j++)box(shadow,x+k*w*.41,b+4.135+.077*j,back+.53,1.103,.033,.024)
   }
   label(lettering,white,primary,x,b+3.43,face+.28,Math.min(5.61,w*.71),.59)
   if(open&&!optimax){
    // Stocked interior seen through the glazing: chilled wall at the back,
    // two gondola rows, till counter and coffee bar. Layout is estimated.
    const fl=-.078,fr=Math.floor((w-.8)/1.35)
    for(let i=0;i<fr;i++)put('retail_fridge',x-(fr-1)*.675+i*1.35,face-2.85,0,1,fl,1)
    const gn=Math.floor((w-1)/1.3)
    for(let i=0;i<gn;i++){
     const gx=x-(gn-1)*.65+i*1.3
     if(abs(gx-x)<1.3)continue
     put('retail_gondola',gx,face-1.75,0,1,fl,1)
    }
    put('retail_counter',x+w/2-1.5,face-.85,0,1,fl,1)
    put('retail_coffee_bar',x-w/2+1.3,face-.8,0,1,fl,1)
    for(let i=0;i<Math.max(3,Math.round(w/2.04));i++)lampIn(0xffefd4,x-w/2+(i+.5)*(w/Math.max(3,Math.round(w/2.04))),b+2.917,face-1.5,1.431,.023,.093)
   }
  }
  if(id===3718769978){
   retail(5.47,14.93,-2.22,8.92,shopname)
   // Drone.mp4 at 06:19 and 06:26. White-roofed wing with a
   // chamfered street corner, a roller door and two open wash bays.
   const x=-17.88,z=7.28,b=level(x,z)
   solid(x,z,10.7,8.18)
   box(0xb4b6b8,x,b-.328,z-.89,10.7,4.284,6.41)
   box(0xb6b6ba,x+.86,b-.328,z+3.161,8.98,4.284,1.962)
   box(0xb9bbbd,x-4.4,b-.328,z+2.947,2.47,4.284,1.186,-PI/4)
   for(const [h,col,hh] of [[3.956,white,.166],[3.1,accent,.14]]){
    box(col,x,b+h,z-.89,10.81,hh,6.45)
    box(col,x+.86,b+h,z+3.161,9.063,hh,2.011)
    box(col,x-4.4,b+h,z+2.947,2.532,hh,1.222,-PI/4)
   }
   box(shadow,x+.737,b,z+4.183,4.183,3.059,.125)
   for(let i=0;i<21;i++)box(0x8a8d8e,x+.73,b+i*.141,z+4.263,3.967,.133,.103)
   glass.push([0x4e5b62,x-5.36,b+1.16,z-.755,.129,1.025,1.482])
   // The workshop and canopy project towards I ulica to the same
   // line in mapped way 885025216. The recessed slot ends at z = -2.23.
   box(white,-18,b+3.581,-3.59,10.39,.451,13.54)
   box(accent,-18,b+3.47,-3.59,10.39,.125,13.54)
   box(0xa9acaf,-12.98,b-.21,-3.59,.201,3.88,13.53)
   solid(-12.98,-3.59,.201,13.53)
   for(const v of [3.12,-3.59,-10.31]){
    box(steel,-18,b-.21,v,10.39,3.76,.108)
    solid(-18,v,10.39,.108)
    box(alloy,-23.14,b-.21,v,.193,3.78,.219)
   }
   for(const v of [-.23,-6.95]){
    lamp(0xf1f8ff,-17.9,b+3.417,v,3.682,.043,.191)
    box(shadow,-18,b+.023,v,.23,.021,3.43)
    cylinder(accent,-13.38,b+.03,v,.126,1.627)
   }
  }else retail(...shop,shopname)
  if(id===842390977){
   box(trim,-.9,-.95,-13.85,10.84,4.96,17.47)
   box(alloy,-.9,3.99,-13.85,11.02,.214,17.68)
   solid(-.9,-13.85,10.84,17.47)
   retail(5,22.35,-2.91,2.21,'')
  }
  const canopyH=max(...rows.flatMap(x=>lanes.map(z=>level(x,z))))+(id===2317021142?4.54:5.16)
  const mid=(rear+front)/2,d=front-rear,side=width*.5
  {const [x,z]=project(center,mid);roofs.push({x,y:H+canopyH,z,w:width,d,ux:ca,uz:sa})}
  box(white,center,canopyH,mid,width,.64,d)
  box(primary,center,canopyH+.055,mid,width+.14,.64,d+.13)
  box(accent,center,canopyH+.025,mid,width+.168,.102,d+.15)
  box(white,center,canopyH+.694,mid,width+.18,.058,d+.19)
  box(shadow,center,canopyH-.06,mid,width-.08,.082,d-.09)
  box(white,center,canopyH-.077,mid,width-.45,.06,d-.48)
  for(const dir of [-1,1]){
   box(trim,center+dir*(side-.18),canopyH+.751,mid,.07,.128,d-.32)
   box(trim,center,canopyH+.75,mid+dir*(d/2-.16),width-.31,.12,.068)
  }
  if(bingo){
   // Green fascia, white dimensional sign surround and green pump collars.
   box(white,center,canopyH-.078,front+.085,width+.17,.115,.145)
   box(primary,center+.2*width,canopyH+.201,front+.136,6.901,.956,.219)
   box(accent,center+.2*width,canopyH+1.149,front+.141,6.937,.052,.226)
   for(const k of [-1,1]){
    box(white,center+k*(side+.041),canopyH-.052,mid,.109,.104,d)
    box(primary,center+k*(side-.179),canopyH-.28,mid,.268,.284,d-.39)
   }
   for(let j=0;j<3;j++){
    stripe(11.5+j*2.68,.324,.102,3.05)
    stripe(11.87+j*2.68,1.796,.789,.106)
   }
   stripe(14.171,.149,5.407,.126)
   for(const x of [12.811,15.51])box(steel,x,level(x,.731),.731,1.56,.096,.14)
  }else if(brand==='EP'){
   for(const j of [-1,1]){
    box(0x0f4773,center+j*(side-1.6),canopyH-.132,mid,3.225,.155,d)
    box(0xf87725,center+j*(side-1.6),canopyH-.225,front,3.271,.191,.149)
   }
  }
  const mainWidth=optimax?3.06:brand==='EP'?2.38:brand==='IN VIVO'?4.25:6.12
  // red on black in Drone.mp4 6:16 to 6:27
  const ink=accent
  if(bingo)label(brand,ink,primary,center+.2*width,canopyH+.68,front+.258,6.71,.85)
  else label(brand,ink,primary,center+.24*width,canopyH+.426,front+.129,mainWidth,.509)
  for(const dir of [-1,1])label(brand,ink,primary,center+dir*(side+.078),canopyH+.397,mid,mainWidth,.55,dir*PI/2)
  if(brand==='EP'){
   for(const dir of [-1,1])box(white,center+dir*width*.22,canopyH+.752,mid,4.6,.26,3.5)
  }
  if(brand==='IN VIVO'){
   box(trim,center-width*.27,canopyH+.055,front+.11,width*.36,.74,.185)
   box(accent,center-width*.27,canopyH+.806,front+.11,width*.36,.075,.211)
  }
  // Signs are repainted as lettering. The display contains products, never invented prices.
  if(optimax){
   box(accent,center,canopyH-.054,front+.102,width+.16,.181,.088)
   box(white,center,canopyH+.126,front+.151,width+.16,.047,.027)
   for(const [u,v] of [[-4.24,5.39],[1.57,5.4]]){
    const y=level(u,v),z=v+.81
    box(steel,u,y+.014,z,.744,.105,.482)
    box(black,u,y+.111,z-.198,.722,1.067,.058)
    for(const s of [-1,1]){
     box(0x4e5354,u+.369*s,y+.101,z,.038,1.104,.481)
     box(primary,u+.391*s,y+.13,z,.013,1.052,.234)
    }
    for(let k=0;k<3;k++){
     const h=y+.12+.36*k
     box(0x595d5e,u,h,z,.745,.039,.49)
     box(0xa6abaf,u,h+.018,z+.24,.716,.046,.023)
     for(let j=0;j<5;j++){
      const xx=u+(j-2)*.136,col=[0x39434d,0xb84123,0xd3a33f][k]
      box(col,xx,h+.04,z+.095,.116,.222,.164)
      box(col,xx-.019,h+.26,z+.095,.077,.035,.142)
      cylinder(0x312c28,xx-.022,h+.295,z+.12,.034,.024)
      box(0xebe7da,xx,h+.095,z+.18,.105,.113,.012)
      box(0x263447,xx,h+.125,z+.188,.097,.038,.004)
     }
    }
    box(primary,u,y+1.196,z,.799,.164,.507)
    label('HIFA',accent,primary,u,y+1.277,z+.262,.476,.142)
   }
  }
  levels.set(String(id),{level:(u,v)=>H+level(u,v),top:H+canopyH+.768,roof})
  // the pylon of OptiMax stands on its island in station-yards.js
  const [px,pz]=pylon,py=level(px,pz)
  if(!optimax){
  solid(px,pz,.61,1.47)
  box(steel,px,py-.22,pz,.68,.48,1.57)
  box(trim,px,py+.24,pz,.43,5.29,1.31)
  box(primary,px,py+4.58,pz,.56,1.19,1.42)
  for(const dir of [-1,1]){
   const angle=dir*PI/2,x=px+dir*.233
   label(brand||'GORIVO',ink,primary,px+dir*.287,py+5.16,pz,1.43,.55,angle)
   if(optimax)label('OptiMax',accent,primary,px+dir*.287,py+4.76,pz,1.39,.265,angle)
   for(let i=0;i<3;i++){
    const y=py+3.97-i*.63
    box(black,x,y-.254,pz,.038,.508,1.27)
    if(brand)label((optimax?['DIESEL','95','LPG']:['DIESEL','95','P'])[i],white,black,x+dir*.023,y,pz,1.19,.398,angle)
   }
   box(accent,px,py+.26,pz+dir*.65,.48,4.31,.052)
  }
  }
  const pumps=kitOK('fuel_dispenser')
  let number=0
  for(const x of rows)for(const z of lanes){
   const y=level(x,z)
   solid(x,z,3.1,.93)
   box(grey,x,y-.28,z,3.85,.42,1.13)
   box(white,x,y+.139,z,3.79,.045,1.09)
   for(const f of [-1,1]){
    if(pumps&&kitOK('fuel_bollard')){put('fuel_bollard',x+f*1.58,z);continue}
    cylinder(yellow,x+f*1.58,y+.17,z,.063,.84)
    cylinder(black,x+f*1.58,y+.78,z,.065,.1)
    cylinder(white,x+f*1.58,y+.97,z,.064,.047)
   }
   if(pumps)put('fuel_column',x-1.04,z,0,(canopyH-y-.3)/5.04)
   else{
    box(alloy,x-1.04,y+.18,z,.471,canopyH-y-.175,.491)
    box(trim,x-1.04,y+.18,z,.521,.61,.54)
    box(primary,x-1.04,y+2.87,z,.506,.64,.551)
   }
   if(bingo){
    // Faceted cladding around each canopy column.
    for(const side of [-1,1]){
     box(primary,x-1.04+side*.232,y+.73,z,.092,canopyH-y-.896,.514)
     box(accent,x-1.04,y+3.64,z+.265*side,.459,.089,.048)
    }
    box(white,x-1.04,canopyH-.529,z,.613,.34,.642)
   }
   const bay=String(++number)
   label(bay,white,shadow,x-1.04,y+3.18,z+.285,.424,.48)
   const f=x+.328
   if(pumps){put('fuel_dispenser',f,z);continue}
   box(trim,f,y+.169,z,1.12,.95,.53)
   box(primary,f,y+.289,z,1.14,.659,.546)
   box(white,f,y+1.08,z,1.19,.85,.564)
   box(steel,f,y+1.928,z,1.26,.098,.602)
   for(const dir of [-1,1]){
    box(black,f,y+1.354,z+dir*.286,.716,.409,.025)
    box(0x9eb1a9,f-.087,y+1.411,z+dir*.305,.457,.288,.021)
    for(let i=0;i<3;i++)box(shadow,f-.025,y+1.47+i*.081,z+dir*.317,.21,.031,.01)
    if(optimax){
     const turn=dir<0?PI:0
     for(let n=0;n<2;n++)label('LCD',black,white,f-.087,y+1.484+n*.14,z+dir*.331,.445,.135,turn)
     box(alloy,f,y+1.78,z+dir*.305,1.145,.025,.07)
     box(steel,f,y+1.28,z+dir*.29,.752,.043,.031)
     box(0x434545,f,y+.238,z+dir*.295,1.122,.064,.046)
     box(white,f,y+.631,z+dir*.285,.865,.213,.016)
     label('OptiMax',accent,white,f,y+.739,z+dir*.301,.719,.19,turn)
     for(let j=0;j<2;j++){
      const edge=f+(j-.5)*1.151
      box(alloy,edge,y+1.106,z+dir*.288,.046,.802,.023)
      box(steel,edge,y+.319,z+dir*.261,.028,.623,.031)
     }
    }
    box(accent,f,y+.962,z+dir*.288,1.112,.079,.015)
   }
  }
  finish(root,body)
  for(const pane of glass)box(...pane)
  finish(root,glazing)
  if(displayGlass.length){
   for(const pane of displayGlass)box(...pane)
   finish(root,storeGlass)
  }
  if(optimax){
   const [sx,w,face]=shop,base=level(sx,face)
   const count=Math.max(5,Math.round(w/2.04)),bay=(w-.53)/count
   const packs=[0xccac66,0xb6c7cd,0x7c9c84,0x862d27,0x414946,0xe5e3cc,0xda9433,0x276d97,0x677e30,0xc54427]
   const tube=(a,b,c,d,e)=>box(a,b,base+c,face-d,e,.041,.097)
   for(let i=0;i<count;i++){
    const u=sx+(i+.5-count*.5)*bay
    const aisle=i===Math.floor(count/2)
    tube(0x55595a,u,2.936,1.318,1.511)
    lamp(0xffefd4,u,base+2.917,face-1.311,1.431,.023,.093)
    for(const s of [-1,1]){
     box(0x232626,u+s*(bay*.5-.061),base+.166,face+.106,.022,2.818,.031)
     box(0x8e8980,u+s*(bay*.5-.067),base+.197,face-2.89,.057,2.65,.252)
    }
    if(aisle){
     box(0x464a45,u,base+.14,face-2.62,1.74,.91,.57)
     box(0xd8bf94,u,base+1.05,face-2.62,1.83,.058,.66)
     box(0x222727,u+.433,base+1.104,face-2.55,.32,.31,.143)
     continue
    }
    const depth=i%3===0?1.3:2.69
    box(0x474944,u,base+.12,face-depth-.306,bay-.12,2.161,.127)
    for(let j=0;j<5;j++){
     const y=base+.194+j*.39
     box(0xc6c5bc,u,y,face-depth,bay-.095,.042,.603)
     box(0x252c2e,u,y+.016,face-depth+.303,bay-.102,.032,.016)
     for(let k=0;k<11;k++){
      const bx=u+(k-5)*.153,h=.176+.112*(.51+.49*sin(i*23+j*8+Math.floor(k/4)))
      const col=packs[(i*7+j*3+Math.floor(k/3))%packs.length]
      box(col,bx,y+.04,face-depth+.152,.122,h,.144)
      box(0xede6d1,bx,y+.04+h*.43,face-depth+.227,.115,h*.231,.012)
      if(j===2||j===3)cylinder(0x354245,bx,y+.04+h,face-depth+.151,.033,.037)
      if(k%3===0)box(0xe9d8a5,bx,y+.016,face-depth+.319,.094,.042,.009)
     }
    }
    box(0x373d3c,u,base+2.213,face-depth,bay-.11,.128,.617)
    lamp(0xffedcb,u,base+2.224,face-depth+.311,bay-.17,.065,.014)
   }
   finish(root,pantry)
  }
  // Short draw distance for flexible hoses and the under-canopy hardware.
  for(const x of rows)for(const z of lanes){
   const y=level(x,z),f=x+.328
   for(const s of [-1,1]){
    if(!pumps){
    const tip=f+s*.51
    const path=[
     [f+s*.61,y+1.91,z],[f+s*.87,y+1.64,z],[f+s*.89,y+.45,z],
     [f+s*.73,y+.32,z+s*.19],[f+s*.64,y+.51,z+s*.37],[tip,y+1.18,z+s*.36]
    ].map(p=>new T.Vector3(...p))
    const hose=new T.TubeGeometry(new T.CatmullRomCurve3(path),14,.022,6,false)
    add(hose,black,0,0,0,1,1,1);hose.dispose()
    box(black,tip,y+1.17,z+s*.308,.149,.46,.081)
    box(s>0?0x139143:black,tip,y+1.23,z+s*.394,.089,.237,.091)
    box(alloy,tip,y+1.433,z+s*.373,.086,.067,.147)
    box(shadow,x-1.042,y+.755,z+s*.174,.485,.075,.212)
    }
    box(trim,x+1.116*s,canopyH-.126,z,1.42,.06,.37)
    lamp(0xfffae0,x+1.116*s,canopyH-.148,z,1.35,.025,.313)
    if(!pumps)for(let i=0;i<3;i++)for(let j=0;j<3;j++){
     box(alloy,f+.195+i*.043,y+1.481+j*.062,z+s*.308,.032,.045,.034)
    }
   }
   box(trim,x-1.04,canopyH-.284,z,.72,.212,.718)
   for(const s of [-1,1])box(yellow,x+s*1.49,y+.185,z,.064,.009,1)
  }
  for(let i=1;i<width/1.8;i++){
   const u=center-side+i*1.8
   box(alloy,u,canopyH-.083,mid,.024,.024,d-.61)
   box(trim,u,canopyH+.134,front+.069,.016,.528,.006)
  }
  if(optimax){
   // Folded soffit seams and recessed lighting, corner returns and gutters.
   for(let j=0;j<21;j++){
    const z=rear+.453+j*.376
    box(0x766f67,center,canopyH-.086,z,width-.46,.011,.012)
    box(0xe8e2d5,center,canopyH-.085,z+.014,width-.46,.013,.012)
   }
   for(const s of [-1,1]){
    box(0xad9c7d,center+s*(side-.237),canopyH-.104,mid,.097,.041,d-.414)
    for(let j=0;j<6;j++){
     const z=rear+.335+j*1.482
     box(0x806d4e,center+s*(side+.073),canopyH+.14,z,.015,.535,.017)
    }
    box(0x4e4436,center+s*(side+.012),canopyH-.047,mid,.094,.092,d+.074)
    box(0xfce8bc,center+s*(side-.312),canopyH-.13,mid,.031,.029,d-.676)
   }
   for(let j=0;j<(pumps?0:rows.length);j++){
    const u=rows[j],z=lanes[0],y=level(u,z)
    // Rubber hose retractors, island guards and stainless service boxes.
    for(const s of [-1,1]){
     const x=u-1.04
     box(0x666765,x+s*.214,y+.36,z,.048,canopyH-y-.64,.492)
     box(0xd8c5a2,x+s*.242,y+.621,z,.013,canopyH-y-1.18,.027)
     box(0x292c2c,x+s*.233,y+.39,z,.054,.145,.499)
     for(let h=0;h<7;h++)box(0x474440,x+s*.246,y+1.883+.041*h,z,.013,.015,.32)
     const pin=u+1.366*s
     for(const k of [-1,1]){
      cylinder(0x665e54,pin,y+.14,z+k*.417,.116,.065)
      cylinder(0xebb839,pin,y+.2,z+k*.417,.058,.704)
      cylinder(0x363635,pin,y+.668,z+k*.417,.06,.098)
      cylinder(0xffdf78,pin,y+.856,z+k*.417,.061,.063)
     }
     for(let k=0;k<4;k++)box(0x343435,u+.38,y+.531+k*.076,z+s*.302,.661,.024,.02)
    }
    const ex=u-1.424
    cylinder(0xb3291d,ex,y+.212,z+.265,.112,.536)
    cylinder(0x34312d,ex,y+.743,z+.265,.066,.079)
    cylinder(0xf2ead1,ex,y+.389,z+.265,.114,.136)
    box(0x383c3a,ex,y+.823,z+.265,.169,.036,.044)
    label('DIESEL',white,black,u+.18,y+1.031,z+.369,.541,.123)
    label('95',white,0x075b3c,u+.532,y+1.031,z+.373,.145,.123)
   }
  }
  if(shopSpec&&kitOK('fuel_fire_point')){
   // Forecourt equipment around the shop front and islands. Positions are estimated.
   const {x:sx,w:sw,face:sf}=shopSpec
   if(sw>6){
    put('fuel_fire_point',sx-sw/2+3.6,sf+.3)
    put('fuel_sandbox',sx-sw/2+4.9,sf+.45)
    put('fuel_bin',sx+sw/2-3.1,sf+.4)
    if(onPad(sx+sw/2+1.7,sf+1.3))put('fuel_air_unit',sx+sw/2+1.7,sf+1.3)
   }
  }
  for(const x of rows.slice(-1))for(const z of lanes.slice(0,1)){put('fuel_wash_stand',x+1.2,z,0);put('fuel_bin',x-.55,z)}
  const inner=new T.Group();root.add(inner);groups[groups.length-1].inner=inner
  const near=new T.Group(),far=new T.Group();root.add(near);far.name="Fuel LOD1";root.add(far)
  Object.assign(groups[groups.length-1],{near,far})
  for(const [name,lod,m] of pieces.values()){
   if(name==='fuel_dispenser'||name==='fuel_column'){
    // Full model within 45 m, the reduced one beyond, never both.
    near.add(instancedKit(name,m,pal,0))
    if(kit.lods(name)>1)far.add(instancedKit(name,m,pal,1))
    continue
   }
   (name.startsWith('retail_')?inner:detail).add(instancedKit(name,m,pal,lod))
  }
  finish(detail,body)
  labels(root)
  for(const args of bright){
   box(...args)
   const [color,x,y,z,w]=args
   if(w>6||inside.has(args)||(optimax&&z<shop[2]-.1))continue
   const [px,pz]=project(x,z)
   const overhead=y>canopyH-.39
   addFixture(scene,{x:px,y:H+y-.065,z:pz},color,overhead?8.85:4.95,overhead?2.62:1.62)
  }
  finish(detail,lights)
 }
 atlas.needsUpdate=true;cube.dispose();rod.dispose()
 function tick(x,z,alt=0){
  const rangeSq=max(580,alt*2.6)**2
  const n=Math.max(0,Math.min(1,D.market?.night?.()??0))
  for(const c of glows.values())c.emissiveIntensity=(c.userData.base||1)*(.08+.92*n)
  for(const {X,Z,root,detail,inner,near,far} of groups){
   const d=(x-X)**2+(z-Z)**2
   root.visible=d<rangeSq
   detail.visible=d+alt*alt<118**2
   if(inner)inner.visible=d+alt*alt<70**2
   if(near){const c=d+alt*alt<45**2;near.visible=c;far.visible=!c&&detail.visible}
  }
  shops?.tick(x,z,alt);pink?.tick(x,z,alt);petrol?.tick(x,z,alt);yards?.tick(x,z,alt)
 }
 function paved(x,z){
  if(pink?.paved(x,z)||yards?.paved(x,z))return true
  for(const {X,Z,ca,sa,u0,u1,v0,v1} of areas){
   const dx=x-X,dz=z-Z
   if(abs(dx)>55||abs(dz)>55)continue
   const u=ca*dx+sa*dz,v=ca*dz-sa*dx
   if(u>=u0&&u<=u1&&v>=v0&&v<=v1)return true
  }
  return false
 }
 const yards=levels.size?stationYards({T,scene,D,pbr,kit},levels):null
 // The shops between the bus station and Zeka stand on the graded ground as well.
 const shops=data===sites?strip({T,scene,D,ground:baseGround,pbr,kit},forecourtGround):null
 // The mapped footpaths of the ground mesh run through the plans of the new buildings.
 clearMasses(D,chunks,mats,D.blocks.filter(([,id])=>/^(m18|pumpa|fuel)-/.test(id)).map(q=>q[1]),['path'])
 return {tick,paved,places,roofs}
}
