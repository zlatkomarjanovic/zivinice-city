// The gate of the Konjuh works in I ulica 57, on the footprint -165598.
// Measured by a bundle solution over seven frames of the walk film (seconds 1838 to
// 1855). The proof of the place is in konjuh-site.md: the solution without this
// footprint lands 2.9 m from it, and 148 m from the place used before.
// Local metres: u along the street to the north-west (across the drive), v out to
// the street, origin at the glazed corner of the hut.
import {plants} from './monument-plants.js'
import {hedgeLine} from './nature-hedge.js'
const {PI,sin,cos,hypot,atan2,ceil}=Math
export const GATE=[-281.15,-334.44,-2.1585],HUT=-165598,SMALL=-136348
// Former place: the hut stood on the small footprint -136348 further south.
export const FORMER={gate:[-214.22,-202.36,-.594-PI/2],view:['Konjuh · kapija',-196.1,-223.3,-2.16]}
export const VIEW=['Konjuh · kapija',-276.2,-344.9,-2.35]
const OPEN=[3.98,6.7]
// Closed leaves and the side fence. The player walks through the open right leaf.
export const barrier=[...[-2.6,-1.7,-.8,.1,1.15,2,2.9,3.85].map(u=>[u,.1,.2]),...[-1.2,-2.2,-3.2,-4.2].map(v=>[1.19,v,.16]),[6.8,-.05,.16]]
export const trees=[['tree_linden_b',[[-.4,-7.9,.3,13.2,.74],[.5,-10.9,2.2,12.4,.7]]],
 ['tree_cypress_a',[[8.4,-28.9,.2,16.4,.95],[12.4,-25.6,1.9,13.4,1.02],[13.9,-19.6,3,12.2,1.1],[17.4,-26.4,4.1,13.6,1]]]]
export const hedges=[[6.6,-7.2,11.8,-7.2,1.5,1.55],[6.4,-9.6,6.4,-13.2,1.3,1.3],[6.3,-16.4,12.4,-16.4,1.5,1.5]]
// Takes the painted steel portal and the yellow hut out of the base mesh. The road
// surface, the yard and every other material stay as they are.
export function retirePortal({chunks,mats,ground},F){
 const own=new Set(['millYellow','millOrange','millGreen','soot','plantGlass','trim','cement','sand','dust','stone','kilnLight'].map(k=>mats?.[k]).filter(Boolean))
 // Lengths of broken wall and slabs of the first survey, up to 70 m along its yard. x keeps clear of the walls of the next yard.
 const rubble=new Set(['stone','kilnLight','cement','dust'].map(k=>mats?.[k]).filter(Boolean))
 let removed=0
 for(const [mesh,b] of chunks||[]){
  if(!own.has(mesh.material)||!b||hypot(b.center.x-F.x,b.center.z-F.z)>b.radius+22)continue
  const a=mesh.geometry.attributes.position,q=a.array;let changed=false
  for(let i=0;i<q.length;i+=9){
   const [u,v]=F.local((q[i]+q[i+3]+q[i+6])/3,(q[i+2]+q[i+5]+q[i+8])/3)
   // the picket fence that ran on from the old portal goes with it
   const fence=mesh.material===mats.millOrange&&hypot((q[i]+q[i+3]+q[i+6])/3+222,(q[i+2]+q[i+5]+q[i+8])/3+216)<15
   const X=(q[i]+q[i+3]+q[i+6])/3,Z=(q[i+2]+q[i+5]+q[i+8])/3
   if(rubble.has(mesh.material)&&X<-203&&hypot(X-F.x,Z-F.z)<72){q.copyWithin(i+3,i,i+3);q.copyWithin(i+6,i,i+3);changed=true;removed++;continue}
   if(fence||u>-5&&u<17&&v>-4.6&&v<4.6){q.copyWithin(i+3,i,i+3);q.copyWithin(i+6,i,i+3);changed=true;removed++}
  }
  if(changed)a.needsUpdate=true
 }
 return removed
}
// The same portal once more as loose parts of Assets/Street/details.json, drawn by
// promenade.js: concrete base, rails, grey posts, orange pickets and the green name board.
// They all share the heading of the former gate. A null row is skipped there.
export function retireDetails(details){
 let removed=0
 details?.forEach((row,i)=>{
  if(row&&hypot(row[0]-FORMER.gate[0],row[1]-FORMER.gate[1])<30&&row.some(v=>typeof v==='number'&&Math.abs(v+2.1648)<.0006)){details[i]=null;removed++}
 })
 return removed
}
// K O N J U H as solid sheet metal letters. Left edge, width and outline measured
// in the frame of second 1850: strokes of 25 cm, an N like a gate, a hooked J.
export function letters(T){
 const s=.25,H=.8,shape=pts=>{const q=new T.Shape();pts.forEach(([x,y],i)=>i?q.lineTo(x,y):q.moveTo(x,y));return q}
 const arc=(q,x,y,r,a,b,cw)=>q.absarc(x,y,r,a,b,cw)
 const K=()=>shape([[0,0],[s,0],[s,.24],[.31,.31],[.47,0],[.74,0],[.49,.45],[.73,H],[.46,H],[.29,.55],[s,.5],[s,H],[0,H]])
 const O=()=>{const q=new T.Shape();q.absellipse(.39,H/2,.39,.41,0,2*PI);const h=new T.Path();h.absellipse(.39,H/2,.16,.17,0,2*PI,true);q.holes.push(h);return q}
 const N=()=>{const q=new T.Shape(),r=.32,i=.09;q.moveTo(0,0);q.lineTo(0,H-r);arc(q,r,H-r,r,PI,0,true);q.lineTo(2*r,0);q.lineTo(r+i,0);q.lineTo(r+i,H-r-.02);arc(q,r,H-r-.02,i,0,PI,false);q.lineTo(r-i,0);q.lineTo(0,0);return q}
 const J=()=>{const q=new T.Shape(),r=.3;q.moveTo(.45-s,H);q.lineTo(.45,H);q.lineTo(.45,r);arc(q,.45-r,r,r,0,-PI/2,true);q.lineTo(.02,0);q.lineTo(.02,s-.02);q.lineTo(.12,s-.02);arc(q,.12,s-.02+.08,.08,-PI/2,0,false);q.lineTo(.45-s,H);return q}
 const U=()=>{const q=new T.Shape(),r=.35,i=.11;q.moveTo(0,H);q.lineTo(s-.01,H);q.lineTo(s-.01,r);arc(q,r,r,i,PI,2*PI,false);q.lineTo(2*r-s+.01,H);q.lineTo(2*r,H);q.lineTo(2*r,r);arc(q,r,r,r,0,PI,true);q.lineTo(0,H);return q}
 const Hh=()=>shape([[0,0],[s-.02,0],[s-.02,.3],[.65-s+.02,.3],[.65-s+.02,0],[.65,0],[.65,H],[.65-s+.02,H],[.65-s+.02,.52],[s-.02,.52],[s-.02,H],[0,H]])
 const parts=[[K(),.34],[O(),1.53],[N(),2.84],[J(),3.52],[U(),4.47],[Hh(),5.7]].map(([q,x])=>{
  const g=new T.ExtrudeGeometry(q,{depth:.15,curveSegments:14,bevelEnabled:true,bevelSize:.006,bevelThickness:.006,bevelSegments:1})
  return g.translate(x,4.6,-.32)
 })
 const p=[],n=[],col=[],front=new T.Color(0x39895b),side=new T.Color(0x1f5a3b)
 for(const g of parts){
  const a=g.attributes.position,b=g.attributes.normal
  for(let i=0;i<a.count;i++){p.push(a.getX(i),a.getY(i),a.getZ(i));n.push(b.getX(i),b.getY(i),b.getZ(i));const c=Math.abs(b.getZ(i))>.8?front:side;col.push(c.r,c.g,c.b)}
 }
 const g=new T.BufferGeometry()
 for(const [k,v] of [['position',p],['normal',n],['color',col]])g.setAttribute(k,new T.Float32BufferAttribute(v,3))
 return g
}
export function plate(T,w,h,draw){
 if(typeof document==='undefined')return new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial())
 const c=document.createElement('canvas');c.width=512;c.height=Math.round(512*h/w)
 draw(c.getContext('2d'),512,c.height)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 return new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map,roughness:.5,metalness:0}))
}
export function konjuhGate(city,section,F,view){
 const {T,ground,pbr}=city
 const S=section(F,'Konjuh · portirnica',190),{add,block,metal,fine,pipe,pad,finish}=S
 const base=ground(F.x,F.z),own=new T.Group();own.name='Konjuh · portirnica · natpis'
 own.position.set(F.x,base,F.z);own.rotation.y=-F.r;S.group.add(own)
 const glass=pbr?.get('glass_dark',{side:T.DoubleSide})
 const pane=(u,y,v,w,h,d)=>glass?add(glass,0xffffff,u,y,v,w,h,d,0,0,0,true):S.pane(0x2b3436,u,y,v,w,h,d)
 const wall=0xd2ccbe,sill=0xe2ddd2,frame=0x2c2b28,yellow=0xcab068,ribs=0xdcc68a,shade=0x8f7a3c,rust=0xa4583a,worn=0x7c412b,dark=0x37332d
 const y0=Math.min(...[[0,0],[1,-5.7],[-9.3,0],[-9.3,-5.7]].map(q=>ground(...F.point(...q))))-base-.12
 // Hut: a shallow plinth, white panels under the windows, a pier at the corner.
 block(0x8c877c,-4.55,y0,-2,9.12,.2-y0,4.04)
 block(sill,-2.28,.18,-.06,3.8,.92,.12);block(wall,-7.8,.18,-.06,2.6,2.62,.12)
 block(sill,-5.35,.18,-.06,2.34,.92,.12)
 for(const [u,w] of [[-.21,.42],[-3.38,.3],[-6.52,.2]])block(wall,u,.18,-.13,w,2.62,.26)
 block(wall,-3.4,2.45,-.08,6.4,.35,.16)
 block(sill,-.06,.18,-1.88,.12,1.02,3.26);block(wall,-.06,2.4,-2,.12,.4,4)
 block(wall,-.13,.18,-3.76,.26,2.62,.52);block(wall,-4.55,.18,-3.94,9.1,2.62,.12);block(wall,-9.04,.18,-2,.12,2.62,4)
 // Room behind the panes: floor, back wall, blue panels, a desk and two chairs.
 block(0x5a5348,-4.6,.18,-2,8.9,.03,3.8);block(0x4b4740,-4.6,.2,-3.82,8.8,2.55,.08);block(0x55504a,-4.6,2.7,-2,8.9,.06,3.8);block(0x47433c,-6.9,.2,-2,.08,2.5,3.7)
 for(const u of [-2.7,-2.05])block(0x1d2c55,u,1.1,-3.7,.5,1.2,.05)
 block(0x6a4c33,-1.7,.21,-1.35,1.5,.74,.62);block(0x6a4c33,-1.7,.95,-1.35,1.62,.04,.7)
 for(const u of [-2.6,-1.2]){block(0x2c2c2e,u,.6,-2.2,.46,.06,.46);block(0x2c2c2e,u,.66,-2.42,.46,.5,.05);pipe(0x3a3a3a,u,.2,-2.2,.03,.42)}
 // Street windows: dark steel frame with one mullion, eight centimetres deep.
 for(const [a,b,m] of [[-3.23,-.42,-2.02],[-6.42,-3.53,-5.1]]){
  const w=b-a,u=(a+b)/2
  pane(u,1.14,-.13,w-.06,1.28,.014)
  for(const y of [1.1,2.41])metal(frame,u,y,-.1,w,.05,.09)
  for(const x of [a+.025,m,b-.025])metal(frame,x,1.1,-.1,.05,1.35,.09)
  block(0x9a5a3a,u,1.04,.03,w+.1,.045,.2)
 }
 // Drive side: three bays, small upper lights with the two works stickers.
 pane(-.13,1.24,-1.88,.014,1.12,3.2)
 for(const y of [1.2,1.98,2.36])metal(frame,-.1,y,-1.88,.09,y===1.98?.06:.05,3.26)
 for(const v of [-.27,-1.35,-2.43,-3.49])metal(frame,-.1,1.2,v,.09,1.2,.05)
 fine(0xd8d4c8,-.118,1.62,-.62,.008,.22,.34);fine(0xe6e2d6,-.118,1.68,-1.02,.008,.2,.15)
 // Roof slab with the ribbed yellow sheet fascia, rusting along its upper edge.
 block(0xb9b3a4,-4.12,2.78,-2.2,10.4,.07,4.92);metal(0x57524b,-4.12,3.2,-2.2,10.36,.06,4.88)
 const box=[[-4.12,.28,10.52,.035,0],[-4.12,-4.68,10.52,.035,0],[1.12,-2.2,.035,4.96,1],[-9.36,-2.2,.035,4.96,1]]
 for(const [u,v,w,d,turn] of box){
  metal(yellow,u,2.76,v,w,.55,d);metal(worn,u,3.3,v,turn?.07:w+.04,.035,turn?d+.04:.07)
  metal(shade,u,2.74,v,turn?.05:w,.03,turn?d:.05)
  const l=turn?d:w,n=Math.round(l/.3)
  for(let i=0;i<=n;i++){
   const o=(i/n-.5)*(l-.05),c=(i*7)%11===3?0xa9803a:ribs
   if(turn)fine(c,u+(u>0?.024:-.024),2.77,v+o,.03,.52,.045);else fine(c,u+o,2.77,v+(v>0?.024:-.024),.045,.52,.03)
  }
 }
 // Cable along the roof edge, mast with its stays, lamp under the soffit.
 pipe(0x2b2a28,-1.15,3.24,-2.2,.032,9.2);pipe(0x3a3835,-1.15,3.24,-2.2,.055,2.4)
 const wire=(A,B,r=.008)=>{const d=B.map((v,i)=>v-A[i]),l=hypot(...d),m=A.map((v,i)=>v+d[i]/2);fine(0x2f2d2a,m[0],m[1]-r,m[2],l,r*2,r*2,-atan2(d[2],d[0]),0,Math.asin(d[1]/l))}
 wire([-1.15,9.4,-2.2],[-9.1,3.3,-4.4]);wire([-1.15,9.4,-2.2],[-8.9,3.3,.1]);wire([-1.15,9.4,-2.2],[1,3.3,-4.4])
 fine(0xd9d6cc,.62,2.72,-3.3,.5,.06,.12)
 // House number and clock.
 const number=plate(T,.3,.24,(g,w,h)=>{g.fillStyle='#262a52';g.fillRect(0,0,w,h);g.strokeStyle='#d9d8d2';g.lineWidth=9;g.strokeRect(14,14,w-28,h-28);g.fillStyle='#ecebe4';g.textAlign='center';g.textBaseline='middle';g.font='bold 210px Arial';g.fillText('57',w/2,h*.43);g.font='bold 62px Arial';g.fillText('I ULICA',w/2,h*.82)})
 number.position.set(-.34,2.67,.012);own.add(number)
 const clock=plate(T,.29,.29,(g,w,h)=>{g.fillStyle='#e7e3d6';g.fillRect(0,0,w,h);g.strokeStyle='#4a4841';g.lineCap='round';for(let i=0;i<12;i++){const a=i*PI/6;g.lineWidth=i%3?7:13;g.beginPath();g.moveTo(256+212*sin(a),256-212*cos(a));g.lineTo(256+176*sin(a),256-176*cos(a));g.stroke()}for(const [a,l,t] of [[5.05,110,17],[.35,165,11]]){g.lineWidth=t;g.beginPath();g.moveTo(256,256);g.lineTo(256+l*sin(a),256-l*cos(a));g.stroke()}})
 clock.geometry=new T.CircleGeometry(.145,28);clock.position.set(.55,2.52,-.108);own.add(clock)
 const rim=new T.Mesh(new T.CylinderGeometry(.158,.158,.1,28),new T.MeshStandardMaterial({color:0xcfcabd,roughness:.6}));rim.rotation.x=PI/2;rim.position.set(.55,2.52,-.16);own.add(rim)
 fine(0x6b675e,.55,2.66,-.16,.05,.13,.05)
 for(const v of [-.78,-2.9]){
  const tag=plate(T,.3,.15,(g,w,h)=>{g.fillStyle='#eadfd2';g.fillRect(0,0,w,h);g.strokeStyle='#c4432f';g.lineWidth=16;g.strokeRect(12,12,w-24,h-24);g.fillStyle='#c4432f';g.textAlign='center';g.textBaseline='middle';g.font='bold 118px Arial';g.fillText('KONJUH',w/2,h*.53,w*.8)})
  tag.rotation.y=PI/2;tag.position.set(-.115,2.17,v);own.add(tag)
 }
 // Sign frame: square tube, wire mesh behind the letters, three posts. The left end
 // stands 2.6 m past its post. The right end is not in the film and repeats that.
 const L=-1.45,R=9.4,lo=4.5,hi=5.48,P=-.36
 for(const y of [lo,hi-.06])metal(rust,(L+R)/2,y,P,R-L,.06,.06)
 for(const u of [L+.03,5.22,R-.03])metal(rust,u,lo,P,.06,hi-lo,.06)
 for(const u of [1.15,6.8]){
  metal(rust,u,y0,-.02,.1,5.52-y0,.1);metal(worn,u,3.05,-.02,.115,.05,.115);metal(rust,u,lo+.02,-.19,.05,.05,.3);metal(rust,u,hi-.08,-.19,.05,.05,.3)
  block(0x7d786d,u,y0,-.02,.3,.2-y0,.3)
 }
 const mesh=hi-lo-.12,run=mesh/Math.tan(1.03),long=hypot(mesh,run)
 for(let u=L+.05;u<R-run-.03;u+=.115)for(const k of [-1,1])fine(0x8e8a80,u+run/2,lo+.06+mesh/2-.004,P,long,.008,.008,0,0,k*atan2(mesh,run))
 const sign=new T.Mesh(letters(T),new T.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:0}))
 sign.name='KONJUH';sign.castShadow=sign.receiveShadow=true;own.add(sign)
 // Picket fence and gate, 1.5 m high. turn 1 runs along v.
 function pickets(a,b,at,turn,top=1.52){
  const l=b-a,m=(a+b)/2,n=ceil(l/.19)
  for(const y of [.2,top-.05])turn?fine(rust,at,y,m,.04,.05,l):fine(rust,m,y,at,l,.05,.04)
  for(let i=0;i<=n;i++){const o=a+l*i/n;turn?fine(rust,at,.12,o,.022,top-.16,.03):fine(rust,o,.12,at,.03,top-.16,.022)}
 }
 pickets(-3.1,.06,.1,0);pickets(.2,1.08,.1,0);pickets(1.23,OPEN[0]-.03,.02,0)
 pickets(-4.35,-.12,1.19,1,1.6)
 // The right leaf stands open into the yard, so the works can be entered.
 pickets(-2.72,-.12,OPEN[1]+.02,1)
 for(const [u,v,h] of [[.13,.1,1.64],[-3.12,.1,1.62],[1.19,-4.4,1.66]])metal(rust,u,y0,v,.1,h-y0,.1)
 fine(worn,3.95,.72,.02,.09,.2,.07)
 // Drive between broken concrete kerbs, apron to the street.
 pad(-.1,-31,5.3,-.4,.05,0x9a958a);pad(-.6,-.4,8.4,9.4,.055,0x86827a)
 for(const u of [-.18,5.38])for(let i=0;i<30;i++){const v=-1-i;block(i%5?0x98948a:0x86827a,u,ground(...F.point(u,v))-base-.12,v-.5,.12,.24,.96)}
 view('Konjuh · portirnica',F,4.6,6.4,1.6,-.4,.2)
 finish()
 if(city.kit?.field){
  const P=plants(city),at=([u,v,...r])=>[...F.point(u,v),...r]
  for(const [name,rows] of trees)P.set(name,rows.map(at),{near:[60,190],far:520,shadowFar:120})
  // Clipped hedges out of the leaves of the trees. The kit module, pulled to this height, had bright leaves
  // of half a metre and holes; it stays for a kit without the leaf pictures.
  const lines=hedges.map(([a,b,c,d,w,h])=>[...F.point(a,b),...F.point(c,d),w,h]),shrubs=[[-4.4,.75],[-5.3,1],[-6.3,.7],[-7.4,1.1],[-8.6,.8],[-4.9,1.7]]
  const wild=shrubs.map(([u,v],i)=>{const [x,z]=F.point(u,v),a=i*1.7,k=.62+.1*sin(i*3.1);return [x-cos(a)*k,z+sin(a)*k,x+cos(a)*k,z-sin(a)*k,1.15,1.7+.5*sin(i*2.3)]})
  const leafy=hedgeLine(city,[...lines,...wild],'Konjuh · živica')
  if(leafy)city.scene.add(leafy)
  else P.hedge(lines)
  // Rampant shrubs that hide the left end of the fence and of the hut.
  if(!leafy)P.set('plant_hedge_1m',shrubs.map(([u,v],i)=>[...F.point(u,v),i*1.7,1.7+.5*sin(i*2.3),.75]),{near:[30,70],far:210})
 }
}
