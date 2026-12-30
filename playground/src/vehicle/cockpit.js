import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {SPECS} from './car-specs.js'

// Common controls in metres. The dashboard spans the cabin, the cluster and
// steering column stay on the driver's side even from the passenger camera.
export const seat=(L=4.4,W=1.8,H=1.45)=>({x:-W*.2,y:L>8?1.8:Math.min(1.64,H-.27,H*.815),z:L>8?1.2-L*.5:-L*.005+.12})
const families={
 classic:{fabric:0x39322e,trim:0x938778,light:'#ffc786',rim:1.04},
 sport:{fabric:0x202126,trim:0x9a9fa6,light:'#ff6d47',rim:.93},
 utility:{fabric:0x333a3e,trim:0x677279,light:'#a7dfb7',rim:1.12},
 road:{fabric:0x252930,trim:0x92999f,light:'#8dd9ff',rim:1}
}
export function dashboard(model){
 const spec=SPECS[model]||SPECS.golf4
 const type=/^(golf2|fiat126|jetta|zastava|felicia|e34)$/.test(model)?'classic':
  /^(bus|truck|scania|van)$/.test(model)?'utility':spec.power>=220?'sport':'road'
 return {...families[type],type,red:spec.redline,max:Math.ceil((spec.redline+300)/1000),speed:Math.ceil(spec.vt/40)*40}
}
// A separate, fixed dial texture and moving hands avoid uploading the entire
// dashboard when only the engine speed changes.
const angle=t=>Math.PI*(.76+1.48*Math.max(0,Math.min(1,t)))
function face(ctx,x,label,peak,limit,style){
 const arc=(r,w,color,a=0,b=1)=>{
  ctx.beginPath();ctx.lineWidth=w;ctx.strokeStyle=color
  ctx.arc(x,104,r,angle(a),angle(b));ctx.stroke()
 }
 const disc=(r,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,104,r,0,Math.PI*2);ctx.fill()}
 disc(99,'#050709');disc(94,'#3d444c');disc(92,'#0d1117')
 const g=ctx.createRadialGradient(x,88,13,x,115,89)
 if(g){g.addColorStop(0,'#272e37');g.addColorStop(.85,'#0e141c');g.addColorStop(1,'#040608');disc(90,g)}
 arc(84,1.2,'#79818a')
 arc(78,1,style.light)
 if(limit<1)arc(81,8,'#e33220',limit,1)
 const steps=peak>50?peak/(peak>240?40:20):peak
 for(let i=0;i<=steps*5;i++){
  const p=angle(i/(steps*5)),u=Math.cos(p),v=Math.sin(p),l=i%5?76:69
  ctx.strokeStyle=i%5?'#acb4bf':'#fcfcfe';ctx.lineWidth=i%5?1:2.1
  ctx.beginPath();ctx.moveTo(x+84*u,104+84*v);ctx.lineTo(x+l*u,104+l*v);ctx.stroke()
  if(!(i%5)){
   ctx.fillStyle=i/(steps*5)>limit?'#ff644b':'#ecf0f5'
   ctx.font='600 13px sans-serif';ctx.fillText(Math.round(i*peak/(steps*5)),x+56*u,108+56*v)
  }
 }
 ctx.fillStyle='#bec7cf';ctx.font='11px sans-serif';ctx.fillText(label,x,152)
 ctx.fillStyle=style.light;ctx.fillRect(x-8,161,16,1)
}
function display(parent,w,h,width,height,y,z,name){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
 const ctx=canvas.getContext('2d'),map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false;map.minFilter=T.LinearFilter
 const panel=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map,toneMapped:false}))
 panel.name=name;panel.position.set(0,y,z);parent.add(panel)
 return {ctx,map}
}
function needles(parent){
 const mat=new T.MeshBasicMaterial({color:0xff5237,toneMapped:false})
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.Float32BufferAttribute([-.007,-.0012,0,.039,0,0,-.007,.0012,0],3))
 return [-1,1].map(s=>{
  const needle=new T.Mesh(geom,mat)
  needle.name=s<0?'Brzinomjer':'Obrtomjer'
  needle.position.set(s*.084,-.211,-.566)
  parent.add(needle)
  return needle
 })
}
function grain(){
 // Deterministic, seamless grained vinyl. The normal scale stays fine in direct sun.
 let seed=1863
 const data=new Uint8Array(128*128*4)
 for(let j=0;j<data.length;j+=4){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  data[j]=data[j+1]=data[j+2]=seed>>>24;data[j+3]=255
 }
 const map=new T.DataTexture(data,128,128)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipMapLinearFilter;map.generateMipmaps=true
 map.needsUpdate=true
 return map
}
export function cockpit(scene){
 const group=new T.Group(),wheel=new T.Group(),shell=new T.Group()
 group.name='Instrumenti';wheel.name='Volan';shell.name='Armatura'
 group.add(wheel,shell);scene.add(group);group.visible=false
 const rubber=new T.MeshStandardMaterial({color:0x16191c,roughness:.8})
 const leather=new T.MeshStandardMaterial({color:0x27292b,roughness:.68,bumpMap:grain(),bumpScale:.0003,vertexColors:true})
 const trim=new T.MeshStandardMaterial({color:0xa7a9ac,metalness:.73,roughness:.32})
 const accent=new T.MeshStandardMaterial({color:0xa92d26,roughness:.54})
 const pieces=new Map()
 function add(parent,mat,g,x,y,z,rx=0,rz=0){
  const dark=mat===rubber&&parent!==shell
  if(dark)mat=leather
  const key=parent.id+'/'+mat.id
  if(!pieces.has(key))pieces.set(key,{parent,mat,list:[]})
  const shape=g.index?g.toNonIndexed():g
  shape.rotateX(rx).rotateZ(rz).translate(x,y,z)
  if(mat===leather){
   const {position:p,normal:n,uv}=shape.attributes
   const color=new Uint8Array(p.count*3).fill(dark?78:255)
   shape.setAttribute('color',new T.BufferAttribute(color,3,true))
   // Map in metres so the wheel leather and dash share the same grain size.
   for(let i=0;i<p.count;i++){
    const top=Math.abs(n.getY(i))>.65,edge=Math.abs(n.getX(i))>.65
    uv.setXY(i,(edge?p.getZ(i):p.getX(i))*6,(top?p.getZ(i):p.getY(i))*6)
   }
  }
  pieces.get(key).list.push(shape)
 }
 const box=(parent,mat,w,h,d,x,y,z,r=0,rz=0)=>add(parent,mat,r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),x,y,z,0,rz)
 const knob=(parent,mat,r,d,x,y,z)=>add(parent,mat,new T.CylinderGeometry(r,r,d,20),x,y,z,Math.PI/2)
 // Upper crash pad, centre console, glove compartment and a continuous satin rail.
 box(shell,leather,1.62,.195,.32,0,-.308,-.739,.045)
 // Knee bolster, footwell, inner doors, raked windscreen frame and sill.
 box(shell,rubber,1.595,.68,.15,0,-.625,-.722,.05)
 box(shell,leather,1.58,.174,.235,0,-.418,-.633,.035)
 box(shell,rubber,1.61,.065,1.42,0,-.901,-.073,.025)
 box(shell,leather,.318,.21,.79,0,-.662,-.202,.047)
 box(shell,rubber,.296,.215,.77,0,-.671,-.202,.042)
 for(const s of [-1,1]){
  const x=s*.801
  box(shell,leather,.112,.653,1.56,x,-.478,-.055,.038)
  box(shell,rubber,.108,.04,1.52,x,-.155,-.055,.014)
  box(shell,trim,.011,.007,.98,s*.745,-.226,.03,.003)
  box(shell,rubber,.025,.098,.295,s*.739,-.307,-.223,.011)
  box(shell,trim,.028,.02,.128,s*.727,-.294,-.235,.009)
  box(shell,leather,.127,.09,.69,s*.747,-.412,-.105,.023)
  // Laminated windscreen seal, with a separate inset fabric strip.
  add(shell,rubber,new RoundedBoxGeometry(.089,.823,.096,1,.022),x,.033,-.498,.935)
  add(shell,leather,new RoundedBoxGeometry(.078,.816,.08,1,.022),x-s*.009,.028,-.477,.935)
 }
 box(shell,rubber,1.67,.083,.287,0,.28,-.119,.025)
 box(shell,leather,1.57,.063,.273,0,.262,-.109,.021)
 box(group,rubber,.207,.195,.251,0,-.38,-.613,.048)
 add(group,rubber,new T.CylinderGeometry(.042,.05,.192,32),0,-.293,-.493,Math.PI/2-.3)
 box(shell,trim,.593,.009,.021,.444,-.269,-.578,.003)
 box(shell,trim,.141,.009,.021,-.675,-.269,-.578,.003)
 box(shell,rubber,.565,.14,.054,.435,-.351,-.57,.013)
 box(shell,leather,.556,.131,.049,.435,-.351,-.562,.011)
 box(shell,trim,.089,.014,.01,.435,-.311,-.536,.004)
 box(shell,rubber,.286,.32,.14,0,-.391,-.536,.022)
 box(shell,trim,.269,.077,.02,0,-.287,-.465,.009)
 for(const side of [-1,1]){
  const a=side*.068
  box(shell,rubber,.12,.064,.022,a,-.287,-.457,.005)
  for(let j=-2;j<=2;j++)box(shell,leather,.112,.004,.024,a,-.287+j*.011,-.445)
  box(shell,trim,.023,.008,.012,a,-.287,-.432,.003)
  const x=side*.694
  box(shell,rubber,.099,.067,.021,x,-.239,-.575,.007)
  for(let j=-2;j<=2;j++)box(shell,leather,.09,.002,.016,x,-.239+j*.011,-.56)
 }
 box(shell,leather,.238,.036,.025,0,-.345,-.46,.005)
 box(shell,accent,.034,.024,.01,0,-.345,-.443,.004)
 for(const s of [-1,1]){
  box(shell,trim,.0016,.014,.002,s*.0035,-.345,-.437,0,s*.54)
  for(let j=0;j<3;j++){
   box(shell,rubber,.028,.022,.006,s*(.039+.03*j),-.345,-.445,.002)
   box(shell,trim,.008,.001,.001,s*(.039+.03*j),-.345,-.441)
  }
 }
 box(shell,trim,.015,.0016,.002,0,-.351,-.437)
 box(shell,leather,.286,.116,.166,0,-.514,-.488,.018)
 box(shell,trim,.246,.044,.012,0,-.501,-.404,.005)
 box(shell,rubber,.238,.037,.014,0,-.501,-.401,.004)
 box(shell,leather,.206,.004,.004,0,-.501,-.393)
 for(let j=-1;j<=1;j++){
  knob(shell,trim,.031,.021,j*.079,-.413,-.457)
  knob(shell,rubber,.026,.03,j*.079,-.413,-.448)
  box(shell,trim,.003,.011,.005,j*.079,-.396,-.431)
 }
 // The cluster sits in a curved cowl. Physical chamfered bezels and
 // centre pins stand proud of the glass even from the passenger seat.
 box(group,leather,.432,.173,.175,0,-.21,-.674,.04)
 box(group,rubber,.408,.145,.033,0,-.21,-.591,.015)
 box(group,leather,.423,.016,.178,0,-.133,-.633,.007)
 box(group,trim,.38,.002,.004,0,-.136,-.543)
 for(const s of [-1,1]){
  add(group,trim,new T.TorusGeometry(.0484,.0016,6,60),s*.084,-.211,-.566)
  add(group,rubber,new T.TorusGeometry(.0512,.0017,6,60),s*.084,-.211,-.567)
  knob(group,trim,.006,.005,s*.084,-.211,-.565)
  knob(group,rubber,.0045,.005,s*.084,-.211,-.563)
  // Faceted wheel grips with inlaid satin switches and thumb wheels.
  add(wheel,leather,new T.SphereGeometry(1,16,12).scale(.023,.045,.022),s*.154,.038,0,0,s*.29)
  box(wheel,rubber,.125,.046,.031,s*.097,.002,0,.013,s*.18)
  box(wheel,trim,.111,.013,.012,s*.093,-.015,.015,.004,s*.18)
  box(wheel,rubber,.065,.03,.009,s*.105,.004,.018,.004,s*.18)
  for(let j=-1;j<=1;j++){
   const x=s*(.105+.019*j),y=.005+j*.0035
   box(wheel,leather,.017,.021,.007,x,y,.023,.002,s*.18)
   box(wheel,trim,.007,.0013,.001,x,y,.027,0,s*.18)
   if(j===1)box(wheel,trim,.0013,.007,.001,x,y,.027,0,s*.18)
   if(!j)for(let i=-2;i<=2;i++)box(wheel,trim,.011,.0007,.001,x,y+.003*i,.0275,0,s*.18)
  }
  box(group,rubber,.116,.014,.02,s*.123,-.257,-.505,.005,s*.18)
  box(group,leather,.054,.022,.033,s*.173,-.248,-.505,.006,s*.18)
  for(let j=0;j<3;j++)box(group,trim,.001,.016,.034,s*(.16+j*.006),-.25,-.505,0,s*.18)
  box(wheel,trim,.021,.125,.015,s*.029,-.095,-.001,.007,s*.13)
  box(wheel,rubber,.012,.122,.018,s*.029,-.095,.002,.005,s*.13)
  // Windshield demisters and flush passenger trim.
  for(let k=0;k<4;k++)box(shell,rubber,.52,.002,.006,s*.394,-.21,-.835+k*.011)
  if(s>0)box(shell,rubber,.52,.006,.01,.416,-.276,-.567)
  for(let k=-2;k<=2;k++)box(shell,trim,.0016,.056,.006,s*.068+k*.018,-.287,-.449)
  for(let k=-2;k<=2;k++)box(shell,trim,.001,.05,.013,s*.694+k*.017,-.239,-.563)
 }
 wheel.position.set(0,-.253,-.416);wheel.rotation.x=-.315
 add(wheel,leather,new T.TorusGeometry(.163,.0175,18,112),0,0,0)
 add(wheel,rubber,new T.TorusGeometry(.151,.0016,6,96),0,0,.012)
 // Hand stitching is one strip of triangles in the steering wheel batch.
 const seam=[]
 for(let j=0;j<144;j++){
  const a=j*Math.PI/72,b=a+.024
  for(const [r,t] of [[.152,a],[.154,a],[.154,b],[.154,b],[.152,b],[.152,a]])
   seam.push(r*Math.cos(t),r*Math.sin(t),r===.154?.0156:.014)
 }
 const stitch=new T.BufferGeometry()
 stitch.setAttribute('position',new T.Float32BufferAttribute(seam,3))
 stitch.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(seam.length*2/3),2))
 stitch.computeVertexNormals();add(wheel,trim,stitch,0,0,0)
 box(wheel,rubber,.146,.101,.052,0,-.006,.012,.024)
 box(wheel,leather,.14,.096,.045,0,-.005,.018,.022)
 knob(wheel,trim,.024,.005,0,-.002,.041)
 knob(wheel,rubber,.021,.005,0,-.002,.043)
 // Inlaid Z emblem.
 for(const h of [-.009,.009])box(wheel,trim,.021,.003,.002,0,h-.002,.046)
 box(wheel,trim,.027,.003,.002,0,-.002,.046,0,.76)
 for(const s of [-1,1])box(wheel,trim,.0018,.035,.035,s*.005,.163,0,.0007)
 for(const {parent,mat,list} of pieces.values()){
  const mesh=new T.Mesh(mergeGeometries(list),mat)
  mesh.receiveShadow=true;parent.add(mesh)
 }
 pieces.clear()
 const {ctx,map}=display(group,1280,416,.322,.10465,-.211,-.569,'Skale')
 const lcd=display(group,256,168,.071,.047,-.206,-.566,'Putni računar')
 const [km,tach]=needles(group)
 let last=-1,gearLast=null,style,modelId
 return {group,hide(){group.visible=false},show(root,p,c){
  group.visible=true;group.position.set(p.x,p.y,p.z);root.localToWorld(group.position);root.getWorldQuaternion(group.quaternion)
  const model=c.model||c.spec?.model||root.userData.key||'golf4'
  if(model!==modelId){
   style=dashboard(model);modelId=model;last=-1
   leather.color.setHex(style.fabric);trim.color.setHex(style.trim)
   wheel.scale.setScalar(style.rim)
   group.userData.family=style.type
   ctx.setTransform(2,0,0,2,0,0);ctx.fillStyle='#070b0f';ctx.fillRect(0,0,640,208);ctx.textAlign='center'
   face(ctx,153,'km/h',style.speed,1,style)
   face(ctx,487,'× 1000 rpm',style.max,style.red/(style.max*1000),style)
   ctx.font='600 11px sans-serif';ctx.fillStyle='#c0cad4'
   ctx.fillText((SPECS[model]?.title||'').toUpperCase(),320,42,145)
   ctx.fillStyle=style.light;ctx.fillRect(296,51,48,1.4)
   ctx.fillStyle='#a7b3bc';ctx.font='10px sans-serif'
   ctx.fillText('Ž I V I N I C E',320,170)
   map.needsUpdate=true
  }
  shell.position.x=-p.x;shell.scale.x=Math.max(.82,Math.min(1.36,-p.x/.36))
  wheel.rotation.z=-(c.steer||0)*4.4
  const speed=Math.abs(c.speed||0)*3.6,v=Math.round(speed),gear=c.gear<0?'R':c.gear||'N'
  km.rotation.z=-angle(speed/style.speed)
  tach.rotation.z=-angle((c.rpm||0)/(1000*style.max))
  if(v===last&&gear===gearLast)return
  last=v;gearLast=gear
  const d=lcd.ctx
  d.fillStyle='#070b0f';d.fillRect(0,0,256,168);d.textAlign='center'
  d.fillStyle='#ffffff';d.font='600 88px sans-serif';d.fillText(v,128,83)
  d.fillStyle='#adb8c2';d.font='21px sans-serif';d.fillText('km/h',128,110)
  d.fillStyle=style.light;d.font='600 42px sans-serif';d.fillText(gear,128,156)
  lcd.map.needsUpdate=true
 }}
}
