import {shopFloor} from './boulevard-finish.js'
import {soften,pebble} from './soft-box.js'
import {merak,peach} from './merak.js'
import {courtNorth} from './court-north.js'
import {plinth} from './court-ground.js'
import {poolMaterial} from './pool.js'
import {addFixture} from './fixture-lights.js'
import {boulevardTerraces} from './boulevard-terraces.js'
import {boulevardBlocks} from './boulevard-blocks.js'
import {boulevardGround,groundAt,isLawn} from './boulevard-ground.js'
// Observed in Walk01 08:30 to 12:20 and Survey 02:58. Geometry is
// estimated in metres along the same s,v frame used in boulevard.js.
// No pictures, soundtrack or textures from the footage are embedded.
const {min,max,abs,sin,cos,sqrt,hypot,PI}=Math
const A=Math.atan2(6.78,2.61),C=cos(A),S=sin(A)
const grid=(s,v)=>[94.635+s*C+v*S,-437.2+s*S-v*C]
const local=(x,z)=>[(x-94.635)*C+(z+437.2)*S,(x-94.635)*S-(z+437.2)*C]
const FS=93.15,FV=-3.12
export function walkBulevar(city){
 const {T,scene,D,ground,tex={}}=city
 const root=new T.Group()
 root.position.set(94.635,0,-437.2);root.rotation.y=-A
 root.name='Trg · plava fontana'
 scene.add(root)
 const up=new T.Vector3(0,1,0),tmp=new T.Object3D(),rgb=new T.Color()
 const sets=new Map(),layers=[],panels=[]
 const iron=0x272d31,gilt=0xcf9e50,silver=0xb5bfc3,milk=0xf2eddf,oak=0x77452b
 const lime=0xc8b8a3,shadow=0x353331,storm=0x546275,black=0x1b1d21
 const marble=0xe3d5bd,white=0xf5f4ee,blue=0x1589cd,teal=0x06747e
 const base=(s,v)=>ground(...grid(s,v))+.284
 let y0=base(FS,FV),seed=33377
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const block=(s,v,r)=>D.circles.push([...grid(s,v),r])
 function add(key,color){
  tmp.updateMatrix()
  if(!sets.has(key))sets.set(key,[])
  sets.get(key).push([tmp.matrix.clone(),color])
 }
 function b(s,v,y,w,d,h,col,k='solid',yaw=0,lean=0,roll=0){
  tmp.position.set(s,y0+y+h/2,-v);tmp.rotation.set(lean,yaw,roll,'YXZ')
  tmp.scale.set(w,h,d);add(k,col)
 }
 function rod(a,o,r,c,k='tube'){
  const [x,z,y]=a,[u,v,h]=o,dir=new T.Vector3(u-x,h-y,z-v)
  tmp.position.set((x+u)*.5,y0+(y+h)*.5,-(z+v)*.5)
  tmp.scale.set(r,dir.length(),r)
  tmp.quaternion.setFromUnitVectors(up,dir.normalize());add(k,c)
 }
 const buffer=()=>({p:[],c:[]}),metal=buffer(),fabric=buffer()
 function panel(buf,c,a,o,e,d){
  rgb.setHex(c)
  for(const [s,v,h] of [a,o,e,e,d,a]){
   buf.p.push(s,y0+h,-v);buf.c.push(rgb.r,rgb.g,rgb.b)
  }
 }
 // The cast plinth with its step is in court-ground.js. Its flat top is 1.113
 // above the pavement. Walk01 597 to 609 shows it dry, with a slatted grate
 // under the arches. true brings the shallow water of the earlier model back.
 const fountainWater=false
 if(fountainWater){
  for(const k of [-1,1]){b(FS+3.08*k,FV,1.11,.26,9.19,.07,marble,'basin');b(FS,FV+4.47*k,1.11,5.9,.25,.07,marble,'basin')}
  b(FS,FV,1.112,5.9,8.69,.043,0x628583,'water')
 }else{
  b(FS,FV,1.108,2.05,4.3,.012,0x4c4b48,'fine')
  for(let i=-14;i<=14;i++)b(FS+i*.07,FV,1.112,.03,4.3,.016,0x8f8e89,'fine')
 }
 for(let i=-2;i<=2;i++)for(let j=-3;j<=3;j++)
  if(abs(i)===2||abs(j)===3)block(FS+i*1.238,FV+j*1.285,.879)
 block(FS,FV,2.4)
 // Two arches side by side, the petals stand between them (Walk01 604 and
 // 607). Each is seven bent profiles in the order gold, blue, white.
 const copper=0x9a6a2e
 for(const row of [-1.32,1.32]){
  const bands=[copper,0x2a86cf,white,copper,0x2a86cf,white,copper],half=.735
  const p=(t,l,r)=>{const a=(2*t-1)*half;return [FS+row+l,FV+sin(a)*r,1.108+(cos(a)-cos(half))*4.05*(r/4.05)]}
  bands.forEach((c,j)=>{
   const r=4.05-j*.118,q=r-.1,w=.105
   for(let i=0;i<32;i++){
    const a=i/32,d=(i+1)/32
    for(const k of [-w,w])panel(metal,c,p(a,k,q),p(d,k,q),p(d,k,r),p(a,k,r))
    panel(metal,c,p(a,-w,r),p(a,w,r),p(d,w,r),p(d,-w,r))
    panel(metal,c,p(a,-w,q),p(a,w,q),p(d,w,q),p(d,-w,q))
   }
  })
 }
 // Pierced tulip. Every petal is one curved sheet with lily shaped cuts, a
 // double pipe around it and two short legs. The holes are real, they cast
 // their pattern on the plinth.
 const sky=0x17a3dd,rim=0x0d5fae
 const petals=[
  [1,.54,3.245,sky,rim],[-1,.57,3.139,0x6b5a43,copper],
  [1,-.64,2.926,0x6b5a43,copper],[-1,-.642,2.989,sky,rim],
  [0,-.055,1.42,0xf0eee8,0xf4f3ee]
 ]
 for(const [side,depth,h,c,trim] of petals){
  const whiteCentre=!side,foot=whiteCentre?3.82:2.379
  function petal(t,a){
   const root=sqrt(max(0,sin(PI*t))),w=whiteCentre?.43*(t<.55?t/.55*(1.35-.35*t/.55):sqrt(max(0,1-((t-.55)/.45)**1.7))):root*.694*(1.32-.626*t)
   const bow=sin(PI*t)*(.128+.174*(1-a*a)),offset=.565+.772*t*t-.155*sin(PI*t)
   return [FS+depth*(.51+bow*1.78)+a*.167*side+(whiteCentre?-.12*abs(a):0),
    FV+side*offset+a*w,foot+t*h]
  }
  for(const [k,r] of [[1,.075],[.88,.032]])for(let j=0;j<26;j++)for(const a of [-k,k]){
   const lo=(1-k)*.4
   rod(petal(lo+j/26*(1-2*lo),a),petal(lo+(j+1)/26*(1-2*lo),a),r,trim)
  }
  const n=whiteCentre?4:9,m=whiteCentre?2:4
  // One quarter of a tile: the cut is a bent leaf, four of them leave a lily.
  const cut=[[.05,.40],[.455,.455],[.40,.05],[.235,.235]],edge=[[0,.5],[.5,.5],[.5,0],[0,0]]
  for(let j=0;j<n;j++)for(let i=0;i<m;i++)for(const x of [-1,1])for(const y of [-1,1]){
   const at=([u,v])=>petal((j+.5+y*v)/n,2*(i+.5+x*u)/m-1)
   for(let k=0;k<4;k++)panel(metal,c,at(edge[k]),at(edge[(k+1)%4]),at(cut[(k+1)%4]),at(cut[k]))
  }
  if(whiteCentre){rod([FS,FV,1.1],petal(.02,0),.115,0xf0eee8);b(FS,FV,1.108,.3,.3,.03,0x2a86cf,'round')}
  else for(const a of [-.55,.55]){
   const [s,v,y]=petal(.055,a)
   rod([s,v,1.1],[s,v,y+.05],.075,trim);b(s,v,1.108,.2,.2,.025,trim,'round')
  }
 }
 // Plinth accessories visible on the walk towards the flower.
 for(const v of [-7.66,1.93]){
  const s=v>0?96.97:89.771
  y0=base(s,v);block(s,v,.221)
  for(const [h,w,y,c] of [[0,.428,.762,marble],[.755,.409,.057,black],[.815,.334,.112,iron],[.915,.44,.063,black]])
   b(s,v,h,w,w,y,c,'round')
  b(s,v,.982,.314,.314,.012,0x111416,'round')
 }
 y0=base(99,-4.77)
 b(99,-4.77,-.04,.337,.387,.53,0x373e38)
 b(99,-4.77,.482,.344,.397,.056,iron,'fine',0,.153)
 b(99.176,-4.77,.303,.027,.113,.115,milk,'fine')
 block(99,-4.77,.114)
 for(const [s,v] of [[100.7,-6.3],[96.76,-9.437],[103.71,.507],[71.052,8.711]]){
  y0=base(s,v)
  b(s,v,.019,.596,.596,.021,iron,'round')
  b(s,v,.037,.552,.552,.014,0x6a5846,'round')
  for(let i=-3;i<=3;i++)b(s+i*.052,v,.053,.024,.345,.007,iron,'fine')
 }

 // Flush spray pad, dry in the source walk. Steel outlets, dark insets,
 // the four perimeter chains of small posts and rounded concrete stops.
 const padS=84.35,padV=1.126
 for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
  if(max(abs(i),abs(j))!==2)continue
  const s=padS+.87*i,v=padV+.87*j
  y0=base(s,v)
  b(s,v,.009,.482,.482,.019,0x555654)
  b(s,v,.028,.178,.178,.018,silver,'round')
  b(s,v,.042,.138,.138,.014,black,'round')
  b(s,v,.051,.086,.086,.014,0x23739e,'round')
  for(let k=0;k<6;k++)b(s+.145*cos(PI*k/3),v+.145*sin(PI*k/3),.026,.024,.024,.007,silver,'tube')
 }
 for(const k of [-1,1])for(let j=-2;j<=2;j++){
  const ends=abs(j)===2
  for(const axis of ends?[0]:[0,1]){
   const s=padS+(axis?j*1.935:k*3.864),v=padV+(axis?k*3.864:j*1.935)
   y0=base(s,v)
   if(ends||j===0){
    for(let n=0;n<6;n++){
     const r=sqrt(1-(n/6)**2)*.39
     b(s,v,n*.027,r,r,.035,0x96938c,'round')
    }
   }else{
    b(s,v,.013,.075,.075,.397,silver,'tube')
    b(s,v,.404,.079,.079,.035,iron,'tube')
   }
  }
 }
 // ŽIVINICE is built into a gabion. Each letter is a pocket of white
 // stones. Darker rubble fills the backing, with welded wire on top.
 const nameS=61.9,nameV=9.75
 y0=base(nameS,nameV)
 b(nameS,nameV,-.119,8.684,.993,.63,0xbcb19c,'basin')
 b(nameS,nameV,.507,8.894,1.109,.111,marble,'basin')
 b(nameS,nameV,.612,8.291,.479,.97,0x4c504e)
 for(let i=-3;i<=3;i++)block(nameS+i*1.134,nameV,.604)
 const font={
  Ž:[31,3,6,12,24,24,31],I:[14,14,14,14,14,14,14],
  V:[17,17,17,17,27,14,4],N:[17,25,25,21,19,19,17],C:[15,24,16,16,16,24,15],E:[31,24,24,30,24,24,31]
 }
 let col=0
 for(const char of 'ŽIVINICE'){
  const width=char==='I'?3:5
  for(let j=-2;j<7;j++)for(let i=0;i<width;i++){
   const bit=width===3?1+i:i
   if(!(j<0?char==='Ž'&&(j===-1?i===2:i===1||i===3):font[char][j]&(16>>bit)))continue
   const s=nameS+(col+i-20.5)*.153,y=.698+(6-j)*.129
   b(s,nameV-.253,y-.059,.155,.128,.135,0xe4e1d5)
   for(let u=0;u<3;u++){
    const x=s+(u-1)*.046
    b(x,nameV-.323,y-.065+random()*.053,.083,.071,.092,u%2?white:0xd3d4ce,'rock',u)
   }
  }
  col+=width+1
 }
 for(let i=0;i<892;i++){
  const x=nameS+(random()-.5)*8.201,y=.636+random()*.821
  b(x,nameV-.198,y,.123,.155,.128,[0x636666,0x4e5756,0x73736c,0x929690][i%4],'rock',i)
 }
 for(let i=-47;i<=47;i++)b(nameS+i*.088,nameV-.354,.62,.007,.008,.993,0x696e68,'fine')
 for(let i=0;i<=9;i++)b(nameS,nameV-.359,.62+i*.108,8.305,.008,.007,0x626763,'fine')
 for(let j=-3;j<=3;j++)b(nameS+j*1.356,nameV-.363,.579,.019,.019,1.028,iron,'fine')
 // The canopies, terraces and their tables are in boulevard-terraces.js. Before, four
 // bays stood here about 27 m too far to the south, see boulevard-notes.md.
 let terraces=null
 try{terraces=boulevardTerraces(city)}catch(e){console.error('[boulevard]',e)}
 try{boulevardBlocks(city)}catch(e){console.error('[boulevard]',e)}
 try{boulevardGround(city)}catch(e){console.error('[boulevard]',e)}
 // Recessed steel plates with ribbed flanges in the stone on both
 // approaches. Keep the fittings flush for walkers and pushchairs.
 for(const [s,v] of [[81.22,-4.743],[88.832,-6.283],[100.87,-8.63],[70.501,-6.06],[55.74,-7.07]]){
  y0=base(s,v)
  b(s,v,.006,.746,.558,.014,0x514f47,'fine')
  b(s,v,.02,.684,.506,.008,0x272d2e,'fine')
  for(let k=-5;k<=5;k++)b(s+k*.058,v,.027,.027,.497,.014,0x717069,'fine')
  for(const j of [-1,1])b(s,v+j*.134,.028,.676,.031,.013,0x726f69,'fine')
 }
 // The Merak house, the peach building and the north side of the court are
 // modules of their own. The old facade stood on s 110.1, see merak.js.
 merak(city)
 courtNorth(city)
 // Lettering is freshly drawn to one shared atlas, no photographs.
 function plaque(label,s,v,y,w,h,angle,background,foreground,weight='bold'){
  panels.push({label,s,v,y:y0+y,w,h,angle,background,foreground,weight})
 }
 y0=base(131.05,9.01)
 plaque('OPTIKA CENTAR   ⚯',131.05,7.706,6.049,9.116,.791,0,'#ede7dd','#a72d42','900')
 plaque('SALON ZAVJESA   ELVISA',131.05,7.618,2.958,6.412,.554,0,'#f4eae1','#b32940','900')
 // Stepped frontage in pale architectural concrete with a pair of
 // corner columns, glazed display lighting and shallow shop entrance.
 for(let i=0;i<3;i++){
  const q=127.1+i*9.149
  y0=base(q,8.97)
  for(let j=0;j<3;j++)b(q,7.162+j*.278,-.114,9.145,.301,.184+j*.074,0x9b9690,'basin')
  for(let j=0;j<4;j++)b(q+(j-1.5)*2.106,7.417,3.17,2.016,.145,.079,0xf3dfb5)
 }
 // Upper shopfront lettering and window displays from Walk01, 09:16.
 y0=base(121.63,9.04)
 plaque('Magnolia',121.63,7.615,2.971,5.036,.512,0,'#e8e5dd','#5c3e5a')
 plaque('PORTIK   PROJEKT',121.348,7.726,5.946,4.688,.518,0,'#efefec','#3c7b9a')
 plaque('FRIZERSKI SALON   AMELA',125.031,7.684,5.947,2.082,.472,0,'#202127','#f0efe9')
 for(let j=0;j<2;j++){
  const x=121.63+9.415*j
  b(x,8.175,3.268,9.29,.392,3.232,0xeee6dc)
  b(x,7.961,3.683,8.996,.049,1.862,0x25313c)
  b(x,7.873,3.683,8.996,.024,1.862,0x678291,'display')
  b(x,7.946,2.683,9.31,.464,.593,0xeee5d6)
  b(x,7.93,5.653,9.31,.39,.871,0xeee6d6)
  // Short awning cassettes, rolled hem and suspended window dressings.
  for(const dx of [-2.23,2.23]){
   b(x+dx,7.744,2.529,4.43,.382,.154,0xdac5a7)
   b(x+dx,7.533,2.515,4.43,.063,.054,0x92816b)
  }
  b(x,8.025,.307,8.88,.018,2.18,0x98b2ba,'display')
  for(const dx of [-4.44,-2.67,-.58,.58,2.67,4.44])
   b(x+dx,7.998,.29,.048,.095,2.26,0xc2c6c1)
  for(const dx of [-.14,.14])b(x+dx,7.918,1.12,.034,.045,.38,silver,'fine')
  for(let k=-4;k<=4;k++){
   b(x+k,7.90,5.318,.95,.044,.073,0x414549,'fine')
   if(!j)for(let t=0;t<9;t++)b(x+k,7.911,5.26-t*.056,.927,.026,.038,0xa7a5a0,'fine')
  }
  for(let i=-4;i<=4;i++)b(x+i,7.82,3.598,.062,.104,2.021,milk)
  b(x,7.792,5.597,9.29,.124,.053,0x4b4540)
  // Aluminium head and sill, shadowed upper reveals and condensers, 09:16.
  b(x,7.794,3.585,9.28,.29,.07,0xbcbcb6)
  b(x,7.682,3.55,9.28,.046,.04,0x524e47)
  for(const offset of [-3.43,2.68]){
   const u=x+offset
   b(u,7.581,3.716,.786,.401,.528,0xdddcd4)
   for(let k=0;k<9;k++)b(u-.066,7.373,3.77+k*.048,.516,.027,.021,0x585958,'fine')
   for(const dx of [-.28,.28])b(u+dx,7.601,3.661,.054,.494,.057,storm,'fine')
   b(u+.31,7.367,4.066,.091,.024,.058,0x42677c,'fine')
  }
  for(let i=0;i<96;i++){
   if(i>41&&i<54)continue
   const s=x+(i-47.5)*.0885
   b(s,8.145+.043*sin(i*1.965),.351+.012*cos(i),.096,.073,2.129,
    j===0?[0xbd8497,0xd0a3ad,0xd7b6bd][i%3]:[0xd4d6d9,white,0xc5c6ca][i%3],'fine')
  }
 }
 // Two umbrella stands, the raised rail and the folded canopies across
 // the plaza from Boutique Milano.
 for(const s of [90.43,94.04,97.65]){
  const v=5.655
  y0=base(s,v)
  b(s,v,.001,.703,.702,.059,black)
  b(s,v,.036,.073,.073,3.241,silver,'tube')
  for(let i=0;i<8;i++){
   const p=(r,y,d)=>[s+r*cos(d*PI/4),v+r*sin(d*PI/4),y]
   panel(fabric,i%3?iron:0x584328,p(.263,1.101,i),p(.263,1.101,i+1),p(.154,2.868,i+1),p(.154,2.868,i))
   panel(fabric,iron,p(.154,2.868,i),p(.154,2.868,i+1),p(.015,3.253,i+1),p(.015,3.253,i))
  }
  block(s,v,.272)
 }
 // Freestanding receptacle at the western entrance and hydrant opposite.
 y0=base(99.104,-11.461)
 for(const k of [-1,1]){
  b(99.104,-11.461+k*.353,.03,.046,.048,1.257,iron)
  b(99.104,-11.461+k*.353,.02,.458,.087,.068,black)
 }
 b(99.104,-11.461,.385,.39,.635,.501,0x332724)
 b(99.104,-11.461,1.161,.504,.778,.077,0x23413a,'solid',0,0,.116)
 for(let i=0;i<14;i++)b(99.31,-11.461+(i-6.5)*.048,.38,.014,.013,.506,0x425047,'fine')
 block(99.104,-11.461,.304)
 y0=base(103.98,6.758)
 b(103.98,6.758,-.035,.119,.119,.914,0xaf2422,'tube')
 b(103.98,6.758,.819,.189,.178,.125,0xcc2626,'round')
 b(103.98,6.758,.558,.297,.139,.144,0xb9252d)
 block(103.98,6.758,.144)
 // Newly drawn eyewear graphics fitted behind the shop mullions.
 const art=document.createElement('canvas')
 art.width=1536;art.height=320
 const pen=art.getContext('2d')
 pen.fillStyle='#eeeae6';pen.fillRect(0,0,1536,320)
 pen.fillStyle='#ab2447';pen.fillRect(0,0,1536,30)
 for(let i=0;i<3;i++){
  pen.save();pen.translate(256+i*512,165)
  pen.fillStyle=i===1?'#cc4762':'#c8dbe0'
  pen.beginPath();pen.moveTo(-254,-134);pen.lineTo(-97,0);pen.lineTo(-254,155);pen.closePath();pen.fill()
  pen.rotate(i===1?-.22:.12);pen.strokeStyle='#39323b';pen.lineWidth=10
  for(const k of [-1,1]){
   pen.beginPath();pen.ellipse(k*87,0,72,49,0,0,2*PI);pen.stroke()
   pen.beginPath();pen.moveTo(k*157,-12);pen.lineTo(k*87,-91);pen.stroke()
  }
  pen.beginPath();pen.arc(0,0,16,PI,2*PI);pen.stroke();pen.restore()
 }
 const film=new T.CanvasTexture(art);film.colorSpace=T.SRGBColorSpace;film.anisotropy=4
 const display=new T.Mesh(new T.PlaneGeometry(8.89,1.47),new T.MeshStandardMaterial({map:film,roughness:.52}))
 display.position.set(131.045,base(131.045,9.04)+4.59,-7.901)
 layer(display,'optika',125)
 const geo=new T.BufferGeometry(),p=[],uv=[],idx=[]
 const canvas=document.createElement('canvas')
 canvas.width=2048;canvas.height=88*panels.length
 const ctx=canvas.getContext('2d')
 for(let i=0;i<panels.length;i++){
  const {s,v,y,w,h,angle,background,foreground,label,weight}=panels[i]
  const k=p.length/3
  ctx.fillStyle=background;ctx.fillRect(0,i*88,2048,88)
  ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.fillStyle=foreground;ctx.font=weight+' 69px Arial'
  ctx.fillText(label,1024,i*88+48,min(1980,82*w/h))
  const area=min(1,.047*w/h)
  for(const [a,t] of [[0,0],[1,0],[0,1],[1,1]]){
   p.push(s+cos(angle)*(a-.5)*w,y+(t-.5)*h,-v-sin(angle)*(a-.5)*w)
   uv.push(.5+(a-.5)*area,1-(i*88+85-t*82)/canvas.height)
  }
  idx.push(k,k+1,k+2,k+2,k+1,k+3)
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(idx);geo.computeVertexNormals()
 const atlas=new T.CanvasTexture(canvas)
 atlas.anisotropy=4;atlas.colorSpace=T.SRGBColorSpace
 function layer(obj,key,limit=255){
  obj.name='Trg · '+key;obj.receiveShadow=true;obj.castShadow=key!=='fine'&&key!=='water'&&key!=='natpisi'
  root.add(obj);layers.push([obj,limit])
 }
 layer(new T.Mesh(geo,new T.MeshStandardMaterial({map:atlas,emissiveMap:atlas,emissive:0x525252,roughness:.63})),'natpisi',173)
 for(const [buf,k] of [[metal,'tulipan'],[fabric,'platno']]){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(buf.p,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(buf.c,3))
  if(buf===fabric){
   const uv=[]
   for(let i=0;i<buf.p.length;i+=3)uv.push(buf.p[i]*1.8,buf.p[i+2]*1.8+buf.p[i+1]*.31)
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  }
  geo.computeVertexNormals()
  const frame=k==='tulipan'
  const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,
   roughness:frame?.42:.86,metalness:0,envMapIntensity:frame?1:.5})
  if(!frame){
   mat.normalMap=tex.white_plaster_02_nor||null
   mat.normalScale.set(.125,.125)
   mat.roughnessMap=tex.white_plaster_02_rough||null
  }
  layer(new T.Mesh(geo,mat),k)
 }
 const unit=new T.BoxGeometry(),tube=new T.CylinderGeometry(.5,.5,1,14),disc=new T.CylinderGeometry(.5,.5,1,24)
 const rock=pebble(T)
 const solid=new T.MeshStandardMaterial({roughness:.781})
 const basin=new T.MeshStandardMaterial({roughness:.695,map:tex.white_plaster_02||null,
  normalMap:tex.white_plaster_02_nor||null,normalScale:new T.Vector2(.33,.33)})
 const cast=new T.MeshStandardMaterial({roughness:.432,metalness:.47})
 const glass=new T.MeshStandardMaterial({roughness:.232,metalness:.392,envMapIntensity:1.28})
 const water=poolMaterial(T,scene.userData.surfaceTime||{value:0})
 cast.userData.cityFinish='metal';glass.userData.cityFinish='shopGlass';basin.userData.cityFinish='masonry'
 const shopPane=new T.MeshPhysicalMaterial({ior:1.45,roughness:.105,metalness:0,envMapIntensity:1.67,transparent:true,opacity:.32,depthWrite:false})
 for(const [key,list] of sets){
  const mat={glass,tube:cast,water,basin,display:shopPane}[key]||solid
  const obj=new T.InstancedMesh(({round:disc,tube,rock})[key]||unit,mat,list.length)
  for(let i=0;i<list.length;i++){
   obj.setMatrixAt(i,list[i][0]);obj.setColorAt(i,rgb.setHex(list[i][1]))
  }
  obj.computeBoundingSphere()
  layer(obj,key,key==='rock'?112:key==='fine'?107:268)
  if(key==='display')obj.castShadow=false
  soften(T,obj,{ground,skip:o=>o.material===water})
 }
 // Indirect light from the promenade, sized in the same local frame
 // as the stone lettering and the pierced sculpture.
 for(const [s,v,h,colour,energy,reach] of [
  [nameS-2.75,nameV-.68,1.89,0xffdfb9,.67,3.5],
  [nameS,nameV-.68,1.89,0xffe6c7,.77,3.5],
  [nameS+2.75,nameV-.68,1.89,0xffdfb9,.67,3.5],
  [FS-1.6,FV,2.72,0x8cd1ff,1.9,5.26],[FS+1.6,FV,2.72,0x8cd1ff,1.9,5.26]
 ]){
  const [x,z]=grid(s,v)
  addFixture(scene,{x,z,y:base(s,v)+h},colour,reach,energy)
 }
 const height=(x,z)=>{
  if(x<25||x>195||z< -560||z> -292)return 0
  const [s,v]=local(x,z)
  const deck=terraces?.height(x,z)
  if(deck)return deck
  if(abs(s-FS)<3.21&&abs(v-FV)<4.595)return .284+plinth.top
  if(abs(s-FS)<3.21+plinth.step&&abs(v-FV)<4.595+plinth.step)return .284+plinth.rise
  // Stone edge in front of the peach building.
  if(s>peach.s0&&s<peach.s1&&v<=-14.4&&v>=-25.59)return .369
  const stairs=shopFloor(s,v,ground)
  if(stairs!==null)return stairs-ground(x,z)
  if(s>-15.5&&s<139.1&&v>=-13.2&&v<9.18)return .284
  return groundAt(x,z)
 }
 function tick(x,z,alt=0){
  const d=hypot(x-125,z+353,alt)
  root.visible=d<354
  if(root.visible)for(const [m,r] of layers)m.visible=d<r+42
 }
 const place=(name,s,v,t,u,pitch)=>[name,...grid(s,v),Math.atan2((t-s)*C+(u-v)*S,(s-t)*S+(u-v)*C),pitch]
 const places=[
  place('Plava fontana',104.421,-3.656,FS,FV,.123),
  place('ŽIVINICE · Trg',60.4,4.2,nameS,nameV,-.108),
  place('Avenija',40.5,6.4,31.4,3.6,-.002)
 ]
 return {tick,places,cars:D.boulevardCars||[],height,paved:(x,z)=>height(x,z)>0&&!isLawn(x,z)}
}
