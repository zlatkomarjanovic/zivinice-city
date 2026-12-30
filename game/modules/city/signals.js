// Signal heads and stop bars share one frame with the simulated stop
// distance. Offsets and timing are game estimates, not road guidance.
import {junctions,heading,barAt,advance} from './traffic-lights.js'
import {kerbOf,VERGE} from './road-surface.js'
import {settler} from './footway.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
// Where that post stood when the town was cooked, its frame and its way (engine/edits.mjs moves it in the tiles).
export const signalShift={back:.9,x:-566.7231,z:-1029.7877,y:0,yaw:-1.1593,u:[-9,1.2],v:[-1.1,1.1],h:40,dx:0.8249,dz:0.36}
export function signals({T,D,scene,ground,kit},network={},lanes=D.roads){
 const pieces=[],sets=new Map(),controllers=[],posts=[] // posts: [x,z,kind] for road-check.mjs
 // Posts stand half a metre behind the real edge of the asphalt, also at a round corner.
 const kerb=kerbOf(D.roads)
 // The first place along the approach where a sign fits: back(v) gives the point v metres on.
 const aside=(at,...tries)=>{
  for(const v of tries){const p=at(v),q=kerb.verge(p[0],p[1],3);if(q)return q}
  return at(tries[0])
 }
 // In the middle of a wide junction the kerb is out of reach of verge(): nearest free place around.
 const beside=(x,z)=>{for(let r=1;r<10;r+=.5)for(let k=0;k<24;k++){const u=x+r*Math.cos(k*Math.PI/12),v=z+r*Math.sin(k*Math.PI/12);if(kerb.gap(u,v)>=VERGE-.02)return [u,v]}return null}
 const dark=0x233136,aluminium=0xa5a69e,white=0xebe9d5
 const labels=new Map(),box=new T.BoxGeometry(),tmp=new T.Object3D()
 const normal=new T.MeshStandardMaterial({vertexColors:true,roughness:.57,metalness:.29})
 const mark=new T.MeshStandardMaterial({color:white,roughness:.82})
 mark.userData.cityFinish='stripe'
 const sig=[0xff1006,0xffa000,0x03f349].map(col=>new T.MeshBasicMaterial({color:new T.Color(col).multiplyScalar(3.25),toneMapped:false}))
 const dim=[0x421814,0x432e13,0x0c2a24].map(col=>new T.MeshStandardMaterial({color:col,roughness:.22,metalness:.25}))
 const transform=(x,z,yaw,u,v)=>[x+u*Math.cos(yaw)+v*Math.sin(yaw),z+u*Math.sin(yaw)-v*Math.cos(yaw)]
 function roadSign(kind){
  if(labels.has(kind))return labels.get(kind)
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256
  const g=canvas.getContext('2d')
  g.textAlign='center';g.textBaseline='middle'
  const shape=(sides,r,fill,off=0)=>{
   g.fillStyle=fill;g.beginPath()
   for(let j=0;j<sides;j++){
    let a=(2*j+1)*Math.PI/sides+off
    g.lineTo(128+Math.cos(a)*r,128+Math.sin(a)*r)
   }
   g.closePath();g.fill()
  }
  if(kind==='STOP'){
   shape(8,127,'#fffdf4');shape(8,117,'#ce201c')
   g.fillStyle='white';g.font='bold 78px Arial';g.fillText('STOP',128,132,199)
  }else if(kind==='yield'){
   shape(3,124,'#db2727',Math.PI/6);shape(3,88,'white',Math.PI/6)
  }else if(kind==='noEntry'){
   shape(48,124,'#fffef1');shape(48,116,'#cd2226');g.fillStyle='white';g.fillRect(43,102,170,52)
  }else if(kind==='direction'||kind==='keepRight'){
   if(kind==='direction'){
    g.fillStyle='white';g.fillRect(12,12,232,232);g.fillStyle='#17579b';g.fillRect(20,20,216,216)
   }else{
    shape(48,124,'white');shape(48,117,'#145a9f')
   }
   g.save();g.translate(128,128);if(kind==='keepRight')g.rotate(2.39)
   g.fillStyle='white';g.beginPath()
   for(const p of [[-21,85],[-21,-13],[-62,-13],[0,-85],[62,-13],[21,-13],[21,85]])g.lineTo(...p)
   g.closePath();g.fill();g.restore()
  }else if(kind==='round'){
   shape(48,124,'white');shape(48,116,'#155ca4')
   g.save();g.translate(128,128);g.strokeStyle=g.fillStyle='white';g.lineWidth=18
   for(let i=0;i<3;i++){
    g.rotate(Math.PI*2/3);g.beginPath();g.arc(0,0,68,1.48,.15,true);g.stroke()
    g.beginPath();g.moveTo(43,18);g.lineTo(67,-26);g.lineTo(91,18);g.fill()
   }
   g.restore()
  }else if(kind==='priority'){
   shape(4,125,'#f6f5e7',Math.PI/4);shape(4,116,'#181b20',Math.PI/4)
   shape(4,112,'white',Math.PI/4);shape(4,83,'#ffbf1c',Math.PI/4)
  }else{
   shape(48,124,'#d32022');shape(48,101,'#fffdf6')
   g.fillStyle='#131821';g.font='bold 112px Arial';g.fillText(kind,128,134)
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const m=new T.MeshStandardMaterial({map,alphaTest:.45,roughness:.44,emissiveMap:map,emissive:0x333333})
  labels.set(kind,m);return m
 }
 const mesh=(geo,mat,x,y,z,yaw=0)=>{
  const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.y=-yaw
  // Paint does not throw a shadow: seen low, the bars seemed to float.
  m.castShadow=mat!==mark;m.receiveShadow=true
  return m
 }
 function part(geo,mat,x,y,z,yaw=0){
  const m=mesh(geo,mat,x,y,z,yaw)
  m.updateMatrix()
  const cell=Math.floor(x/255)*4096+Math.floor(z/255)
  if(!sets.has(cell))sets.set(cell,new Map())
  const map=sets.get(cell),k=typeof mat==='number'?normal:mat
  if(!map.has(k))map.set(k,[])
  const g=geo.clone().applyMatrix4(m.matrix).toNonIndexed()
  if(k===normal){
   const c=new T.Color(mat),v=new Float32Array(g.attributes.position.count*3)
   for(let i=0;i<v.length;i+=3)c.toArray(v,i)
   g.setAttribute('color',new T.BufferAttribute(v,3))
  }
  map.get(k).push(g)
 }
 const post=new T.CylinderGeometry(.039,.056,2.91,16),panel=new T.PlaneGeometry(.886,.886)
 let signCount=0
 const kitSign={STOP:'stop',yield:'yield',noEntry:'noentry',direction:'direction',priority:'priority',round:'roundabout',30:'speed30',40:'speed40',50:'speed50',60:'speed60',80:'speed80'}
 function sign(pos,yaw,kind,low=false){
  // Where the kerb swings out in front of a corner the plate steps back behind it.
  if(!low&&!kerb.none&&kerb.gap(...pos)<VERGE-.03)pos=kerb.verge(...pos,5)||beside(...pos)||pos
  if(!low)pos=settler(kerb,scene.userData.walks)(...pos)
  signCount++
  const [x,z]=pos,h=ground(x,z)+.135
  const asset=kit&&!low&&kitSign[kind]&&'prop_sign_'+kitSign[kind]
  // sign-plan.js finds the final place and puts it up.
  if(asset&&kit.has(asset)){(D.signWish??=[]).push({kind,x,z,yaw:-yaw,first:true});return}
  posts.push([x,z,low?'island plate':kind])
  part(low?new T.CylinderGeometry(.036,.049,1.11,16):post,aluminium,x,h+(low?.55:1.45),z)
  part(panel,roadSign(kind),x-.066*Math.sin(yaw),h+(low?.98:2.57),z+.066*Math.cos(yaw),yaw)
 }
 const housing=new T.BoxGeometry(.44,1.28,.33)
 const rim=new T.CylinderGeometry(.152,.152,.23,16,1,true,0,Math.PI).rotateX(Math.PI/2).rotateZ(Math.PI/2)
 const lens=new T.SphereGeometry(.127,14,8).scale(1,1,.37)
 const arrow=new T.Shape()
 arrow.moveTo(-.136,0)
 for(const [x,y] of [[-.012,.115],[-.012,.043],[.119,.043],[.119,-.043],[-.012,-.043],[-.012,-.115],[-.136,0]])arrow.lineTo(x,y)
 const arrowLens=new T.ExtrudeGeometry(arrow,{depth:.028,bevelEnabled:false})
 for(const junction of junctions){
 const {centre,wide,arms,phase}=junction
 for(const [approach,width,axis] of arms){
  const west=wide&&approach[0]<-605
  const yaw=heading(approach,centre),pitch=barAt(wide,axis)
  const p=(u,v)=>transform(...centre,yaw,u,v-pitch)
  let mounting=wide?-.5:1.3
  let pole=width*.5+(wide?(axis===1?1.19:west?1.13:.51):kerb.none?.88:VERGE)
  // At an oblique corner the first free place beside the lane may lie some metres on or back.
  if(!wide&&!kerb.none){
   let best=1e9;const near=pole
   for(let v=-7;v<=9;v+=.3)for(let u=near;u<near+4.5;u+=.05)if(kerb.gap(...p(u,v))>=VERGE-.02){const cost=(u-near)+(v<1.3?(1.3-v)*.45:(v-1.3)*.35);if(cost<best){best=cost;pole=u;mounting=v}break}
  }
  // On the east arm of Raskrsnica the tip of the corner is narrow: 0.9 m further back the post is off the slip lane.
  if(wide&&axis===0&&!west){const a=p(pole,mounting);mounting-=signalShift.back;const b=p(pole,mounting);if(Math.hypot(a[0]-signalShift.x,a[1]-signalShift.z)>.3||Math.hypot(b[0]-a[0]-signalShift.dx,b[1]-a[1]-signalShift.dz)>.02)console.warn('[signals] signalShift is out of date')}
  const [x,z]=p(pole,mounting),base=ground(x,z)+.14
  const row={axis,angle:yaw,stop:p(0,0),nodes:[],state:-1,phase,centre,wide}
  controllers.push(row)
  function bar(u,h,v,w,t,d,col){
   const [X,Z]=p(u,v)
   part(new T.BoxGeometry(w,t,d),col,X,base+h,Z,yaw)
  }
  const forward=west?mounting+8.58:mounting
  const [px,pz]=p(pole,forward);posts.push([px,pz,wide?'wide signal':'signal'])
  part(new T.CylinderGeometry(.082,.127,6.99,18),aluminium,px,base+3.495,pz)
  bar(pole,.29,forward,.31,.58,.31,dark)
  const start=wide?1.63:width*.25
  bar((pole+start)*.5,6.89,forward,pole-start+.47,.146,.145,aluminium)
  const heads=wide?[[pole,3.47],[4.69,6.04],[start,6.04]]:[[pole,3.47],[start,6.04]]
  for(const [u,h] of heads){
   if(h>5)bar(u,6.69,forward,.075,.4,.077,aluminium)
   const [a,b]=p(u,forward-.24)
   part(housing,dark,a,base+h,b,yaw)
   bar(u,h,forward-.071,.542,1.413,.033,0xe6e3ce)
   for(let j=0;j<3;j++){
    const [X,Z]=p(u,forward-.415)
    const left=wide&&u===start&&j===2
    const m=mesh(left?arrowLens:lens,dim[j],X,base+h+.39*(1-j),Z,yaw)
    m.castShadow=false;scene.add(m);row.nodes.push(m)
    const [U,V]=p(u,forward-.517)
    part(rim,dark,U,base+h+.39*(1-j),V,yaw)
   }
  }
  // Project markings onto the graded road, one strip per metre of width.
  function stripe(u,v,w,d){
   // Every corner takes the height of the road below it. Level boxes stood like stairs on a slope.
   const [X,Z]=p(u,v),y=ground(X,Z),g=new T.BoxGeometry(w,.013,d),q=g.attributes.position
   for(let i=0;i<q.count;i++)q.setY(i,q.getY(i)+ground(...p(u+q.getX(i),v-q.getZ(i)))-y)
   part(g,mark,X,y+(wide?.204:.167),Z,yaw)
  }
  for(let j=0;j<4;j++)stripe(.12+(j+.5)*(width/2-.2)/4,0,(width/2-.2)/4,.37)
  if(!wide)for(let j=-Math.floor(width*.5)+1;j<width*.5;j++){
   for(let k=0;k<3;k++)stripe(j,1.34+k*.88,.45,.884)
  }
 }
 }
 sign([-580.349,-1004.947],-.062,'keepRight',true)
 sign([-584.28,-1052.8],Math.PI-.106,'keepRight',true)
 // Advance yield and roundabout plates for the incoming branches only.
 for(const k of [876,879,880,226]){
  const path=lanes[k]?.[2]
  if(!path)continue
  const a=heading(path[0],path.at(-1)),[x,z]=path.at(-1)
  const [u,v]=aside(v=>transform(x,z,a,lanes[k][1]/2+.53,v),-6.1,-8,-10,-12)
  sign([u,v],a,'yield')
  sign(aside(v=>transform(x,z,a,lanes[k][1]/2+.53,v),-26,-30,-34),a,'round')
 }
 // Direction signs belong to the entry of an ordinary one-way street.
 // At the other end, face an approaching wrong-way vehicle.
 const oneWays=[]
 for(const [k,[kind,w,line,name]] of lanes.entries()){
  const dir=network.rules?.[k]?.dir
  if(kind!=='road'||!dir||!name||line.length<2)continue
  const path=dir<0?[...line].reverse():line
  const a=path[0],b=path.at(-1)
  if(Math.hypot(a[0]-b[0],a[1]-b[1])<36)continue
  const enter=heading(a,path[1]),back=heading(b,path.at(-2))
  for(const [anchor,yaw,type] of [[a,enter,'direction'],[b,back,'noEntry']]){
   const [u,v]=aside(v=>transform(...anchor,yaw,w/2+.58,v),8.6,10.6,12.6,14.6,6.6,16.6,18.6,20.6,22.6)
   if(oneWays.some(([x,z])=>Math.hypot(x-u,z-v)<3))continue
   oneWays.push([u,v]);sign([u,v],yaw,type)
  }
 }
 // An intersection alone never establishes priority. Only nodes with
 // the relevant OSM control tag may create a stop or yield sign.
 const used=[]
 for(const [x,z,X,Z,w,kind] of network.signs||[]){
  if(used.some(([u,v])=>Math.hypot(x-u,z-v)<4))continue
  const angle=heading([X,Z],[x,z])
  sign(aside(v=>transform(x,z,angle,w*.5+.69,v),-2,-4,-6,-8,-10),angle,kind);used.push([x,z])
 }
 // Signpost the in-game camera zones on their individual approaches.
 for(const [x,z,angle,w,limit] of network.checks||[]){
  for(const a of [angle,angle+Math.PI])sign(aside(v=>transform(x,z,a,w*.5+.88,v),-42,-46,-50,-54),a,String(limit))
 }
 for(const s of sets.values())for(const [material,list] of s){
  const g=mergeGeometries(list),m=mesh(g,material,0,0,0)
  if(material===normal)m.userData.tiled=true // in the tiles with the shift above
  g.computeBoundingSphere();scene.add(m);pieces.push(m)
  for(const a of list)a.dispose()
 }
 function tick(x,z,seconds){
  for(const r of controllers)r.was=r.state*4+r.left
  advance(controllers,seconds)
  for(const r of controllers){
   const active=Math.hypot(x-r.centre[0],z-r.centre[1])<340,changed=r.was!==r.state*4+r.left
   for(let i=0;i<r.nodes.length;i++){
    const o=r.nodes[i],j=i%3,lamp=r.wide&&i>=6?r.left:r.state
    // Red and amber stand together before green.
    if(changed||!r.lit)o.material=(lamp===3?j<2:lamp===j)?sig[j]:dim[j]
    o.visible=active
   }
   r.lit=true
  }
  for(const m of pieces){
   const c=m.geometry.boundingSphere.center
   m.visible=(x-c.x)**2+(z-c.z)**2<480**2
  }
 }
 function stopDistance(x,z,yaw){
  for(const row of controllers){
   if(Math.abs(x-row.centre[0])>100||Math.abs(z-row.centre[1])>100)continue
   if(row.state===2||Math.cos(yaw-row.angle)<.9)continue
   const dx=row.stop[0]-x,dz=row.stop[1]-z,s=Math.sin(row.angle),c=Math.cos(row.angle)
   const ahead=dx*s-dz*c
   if(ahead>=-1&&Math.abs(dx*c+dz*s)<(row.wide?6.42:4.85))return ahead
  }
  return Infinity
 }
 tick(...junctions[0].centre,0)
 return {tick,stopDistance,controllers,posts,signs:signCount,stops:used.length,approaches:controllers.length,places:[
  ['Raskrsnica · Bingo',-572.4,-990,-.285,.01],['Bingo · M-18',-619.42,-1043.1,1.985,.012],
  ['Semafori · Rudarska',594.2,645.7,-.091,.01],['Semafori · Toplička',603.62,844.35,-.01]]}
}
