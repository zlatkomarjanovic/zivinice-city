import {finishRow} from './facade-finish.js'
import {fittings} from './square-kit.js'
import {haremHeight} from './sebilj-site.js'
import {movingDoor,doorBell} from './doors.js'
import {meshes} from './mosque-mesh.js'
import {mosqueRows,stripRows,stripFrames,drum} from './mosque-rows.js'

// Both rows use the axes of the low commercial wing, rotated 45 degrees
// from the stairs. The plaza slopes back down to the park at the west gate.
const yaw=.354,c=Math.cos(yaw),s=Math.sin(yaw),base=7.856
const world=(u,v)=>[115.63+c*u+s*v,-305.72-s*u+c*v]
// Leave the west gate and the axis of the entrance stairs clear.
// These positions represent parked vehicles in the overhead reference.
export const haremCars=[
 [-16.4,-36.4,Math.PI],[-19.42,-36.5,Math.PI+.034],
 // Until the pavilion was built these two stood at -29.83,-22.26 and -27.56,-24.61.
 [-31.2,-3.3,Math.PI/2],[-25.3,-3.4,Math.PI/2+.02]
].map(([u,v,a])=>[...world(u,v),a-yaw])
const street=(x,z)=>[(x-115.63)*c-(z+305.72)*s,(x-115.63)*s+(z+305.72)*c]
const paved=(x,z)=>haremHeight(x,z)!==null
// The two park-facing corners of ways 198669896 and 944704831.
// The stone apron joint further inside the courtyard is not the fence line.
export const gateEnds=[[58.5,-309.44],[66.35,-287.5]]
function gate(city,parent){
 const [[ax,az],[bx,bz]]=gateEnds
 const length=Math.hypot(bx-ax,bz-az),dx=(bx-ax)/length,dz=(bz-az)/length
 const at=(u,v)=>[ax+dz*u+dx*v,az-dx*u+dz*v]
 const [u0,v0]=street(ax,az)
 const g=fittings(city.T,parent.root,'Ograda harema',u0,0,v0,Math.atan2(dx,dz)-yaw)
 const {ground,T,D}=city,iron=0x24332f,brass=0xba9664,ivory=0xd6cdbe
 const x=0,v=10.73,level=z=>ground(...at(x,z))-base+.159
 const slides=[]
 for(const k of [-1,1]){
  const end=k<0?0:length,start=v+k*2.65
  const posts=Math.ceil(Math.abs(end-start)/2.61),step=(end-start)/posts
  D.blocks.push([[[x-.21,start],[x+.21,start],[x+.21,end],[x-.21,end]].map(p=>at(...p)),0])
  for(let j=0;j<=posts;j++){
   const z=start+j*step,y=level(z)
   const w=j?.34:.54,h=j?1.84:2.26
   g.box(x,y-.36,z,w,h+.36,w,ivory)
   g.box(x,y+h,z,w+.097,.118,w+.097,0x84766a)
   g.box(x,y+h-.13,z,w+.055,.051,w+.055,0xb5a68e)
   g.box(x,y-.09,z,w+.086,.306,w+.086,0x91857a)
   g.box(x,y+.216,z,w+.052,.046,w+.052,0xbcb1a2)
   g.box(x,y+h+.118,z,w+.046,.042,w+.046,0xbdb3a3)
   if(!j){
    g.post(x,y+h+.12,z,.208,.091,.208,iron)
    g.bulb(x,y+h+.197,z,.239,.267,.239,0xffefce)
    g.metal(x-.285,y+1.1,z,.05,.27,.19,iron)
    g.metal(x-.312,y+1.227,z,.035,.039,.08,brass)
   }
   if(j===posts)continue
   const mid=z+step*.5,t=level(mid)
   g.box(x,t-.41,mid,.219,.82,Math.abs(step),ivory)
   g.box(x,t+.4,mid,.277,.068,Math.abs(step),0x958880)
   for(const a of [.56,1.57])g.metal(x,t+a,mid,.075,.064,Math.abs(step),iron)
   for(let l=1;l<15;l++){
    const q=z+step*l/15
    g.metal(x,t+.465,q,.026,1.263,.026,iron)
    g.post(x,t+1.696,q,.048,.047,.048,brass)
    if(l%3===1)g.hoop(x,t+1.416,q+step/15,.106,.011,iron,false,true,Math.PI/2)
   }
  }
  const panel=fittings(T,g.root,'Kapija harema',x-.37,level(v),v+k*1.222)
  for(const h of [.16,.35,1.43,1.69])panel.metal(0,h,0,.075,.062,2.432,iron)
  for(let i=-8;i<=8;i++){
   const z=i*.147,h=1.89-k*z*.115
   panel.metal(0,.122,z,.04,h-.122,.04,iron)
   panel.post(0,h,z,.063,.084,.063,brass)
  }
  for(const i of [-1,0,1])for(const a of [-1,1])for(const b of [-1,1])
   panel.metal(-.046,.897+b*.173,i*.742+a*.176,.038,.038,.5,brass,0,-a*b*Math.PI/4)
  for(const j of [-1,1]){
   panel.metal(0,.083,j*1.197,.089,1.671,.067,iron)
   panel.post(0,.041,j*1.062,.096,.087,.096,iron)
  }
  slides.push([k,movingDoor(finishRow(T,city.pbr,panel.finish()))])
 }
 finishRow(T,city.pbr,g.finish())
 const bell=doorBell(city.scene,62,g.root.position.y+1.2,-299)
 const proximity=(px,pz)=>{
  const u=(px-ax)*dz-(pz-az)*dx,z=(px-ax)*dx+(pz-az)*dz
  return Math.min(1,Math.max(0,(6-Math.abs(u))*.31))*Math.min(1,Math.max(0,(5-Math.abs(z-v))*.36))
 }
 return (px,pz)=>{
  let t=proximity(px,pz)
  for(const a of city.scene.userData.gateWalkers||[]){
   if(!a.hidden&&Math.abs(a.x-62)<7&&Math.abs(a.z+299)<7)t=Math.max(t,proximity(a.x,a.z))
  }
  t=t*t*(3-2*t);bell(t)
  for(const [k,p] of slides)p.position.z=v+k*(1.222+2.49*t)
 }
}

// Retire the old canopies and roof shed on 944704831, preserving each
// terrain chunk, including the row across the road.
function stripWing({chunks,mats}){
 const [x,z]=world(-44,7)
 for(const [mesh,sphere] of chunks||[]){
  const shed=mesh.material===mats.flat
  if(!shed&&mesh.material!==mats.sand&&mesh.material!==mats.wood)continue
  if(Math.hypot(sphere.center.x-x,sphere.center.z-z)>sphere.radius+17)continue
  const geo=mesh.geometry,p=geo.attributes.position,ix=geo.index?.array,count=ix?.length??p.count,list=[]
  for(let i=0;i<count;i+=3){
   const a=ix?ix[i]:i,b=ix?ix[i+1]:i+1,d=ix?ix[i+2]:i+2
   const y=(p.getY(a)+p.getY(b)+p.getY(d))/3
   if(shed?y>14.68&&y<16.43:y>10.58&&y<11.26){
    const [u,v]=street((p.getX(a)+p.getX(b)+p.getX(d))/3,(p.getZ(a)+p.getZ(b)+p.getZ(d))/3)
    if(shed?u> -47.21&&u< -39.97&&v>4&&v<10.31:u> -54.16&&u< -33.32&&v> -1&&v<15.68)continue
   }
   list.push(a,b,d)
  }
  if(list.length<count)geo.setIndex(list)
 }
}
function shops(g){
 const panes=meshes()
 // Each counter has its own street frontage. No bank brand was confirmed.
 for(const bank of [false,true]){
  // Both fronts used to meet in a square corner, 14.11 and 18.29 m long. The
  // round glass corner takes the last five metres of each.
  const len=bank?drum.v-.1:18.29-drum.r-.1,n=bank?3:4,w=len/n,yaw=bank?-Math.PI/2:0
  const pos=(t,d)=>bank?[-52.87-d,t]:[drum.u+.1+t,14.385+d]
  const b=(t,y,d,w,h,l,col,metal=false)=>{
   const [u,v]=pos(t,d)
   ;(metal?g.metal:g.box)(u,y,v,w,h,l,col,yaw)
  }
  const label=(text,t,y,d,width,h,bg)=>{
   const [u,v]=pos(t,d)
   g.label(text,u,y,v,width,h,bg,'#ffffff',yaw)
  }
  const frame=0xe1ddcf,ink=0x29343c,brand=bank?0x174f63:0xe46c21
  b(len/2,.18,0,len,6.61,.27,0xc5ae94)
  b(len/2,.027,.16,len,.45,.24,0x716a62)
  b(len/2,3.51,.415,len,.174,1.24,0x665d56,true)
  b(len/2,3.49,.65,len,.04,.58,0xe9dfd1)
  for(let i=0;i<n;i++){
   const t=(i+.5)*w,door=i===1
   for(const y of [.45,3.98]){
    const h=y<1?2.35:2.18
    b(t,y,.15,w-.21,h,.094,ink)
    for(const k of [-1,1]){
     const px=t+k*w*.229
     // Glass of its own. The weathered metal set left dark blots on it.
     const [u,v]=pos(px,.211)
     panes.box('shopPane',u,y+.063,v,w*.45-.107,h-.145,.04,yaw)
     if(y>1)for(let r=0;r<(i%3+1)*3;r++)b(px,y+h-.135-r*.071,.244,w*.45-.18,.039,.016,0x9c998f)
     else if(door)b(t+k*.085,1.21,.31,.039,.714,.061,0xbfc6c9,true)
     else b(px,1.247,.246,w*.45-.113,.089,.015,brand)
    }
    for(const k of [-1,0,1])b(t+w*k*.451,y,.263,.067,h,.066,frame,true)
    b(t,y+h-.531,.263,w-.24,.061,.056,frame,true)
    b(t,y-.09,.245,w-.14,.087,.22,frame)
   }
   b(t,2.781,.395,w-.053,.656,.811,0x4a423e)
   b(t,2.80,.809,w-.054,.609,.046,(bank||i<2)?brand:0x605b52)
  }
  const t=bank?len/2:3.4
  b(t,2.78,.91,6.3,.68,.26,brand)
  label(bank?'BANKA':'BH  TELECOM',t,3.116,1.046,6.2,.6,bank?'#184e62':'#ed7017')
  if(bank){
   b(6.02,.266,.388,1.347,2.48,.326,0x849199,true)
   b(6.02,1.137,.552,1.107,.973,.079,ink)
   b(6.02,1.359,.60,.814,.477,.029,0x55859a)
   b(6.02,1.087,.657,.946,.063,.234,0xb0b3b1,true)
   b(6.02,.866,.558,.588,.057,.04,ink)
   label('BANKOMAT',6.02,2.403,.562,1.32,.306,'#174a5e')
  }
 }
 return panes
}
// Levels of the red roof beside court-roof.js, above the datum.
function levels(ground){
 const t=Math.atan2(6.78,2.61)
 const y=ground(94.635+110.1*Math.cos(t)-14.874*Math.sin(t),-437.2+110.1*Math.sin(t)+14.874*Math.cos(t))+.284-base
 const [x,z]=world(-24.3,-22.1)
 return {low:6.855+y,top:9.137+y,court:ground(x,z)+haremHeight(x,z)-base}
}
export function mosqueWing(city,material){
 const {T,scene}=city
 const g=fittings(T,scene,'Islamski centar · harem',115.63,base,-305.72,yaw)
 stripWing(city)
 const slide=gate(city,g)
 const roofLevels=levels(city.ground)
 stripRows(city,roofLevels.low);stripFrames(city)
 const panes=shops(g),rows=mosqueRows(city,roofLevels,material)
 for(const [name,u] of [['OSLOBOĐENJA',-26.6],['CENTAR ZA BIZNIS',-20.2]])g.label(name,u,3.32,14.09,3.9,.44,name[0]==='O'?'#26507d':'#d5dfe2',name[0]==='O'?'#ffffff':'#22324a')
 const root=finishRow(T,city.pbr,g.finish())
 panes.build(T,rows.group,()=>rows.pane,'Izlozi · banka i telekom')
 return {paved,height:haremHeight,
  tick(x,z){
   const d=(x-82)**2+(z+309)**2
   root.visible=d<430**2
   rows.group.visible=root.visible
   root.userData.detail(d)
   rows.tick(d)
   if(d<75**2)slide(x,z)
  }}
}
