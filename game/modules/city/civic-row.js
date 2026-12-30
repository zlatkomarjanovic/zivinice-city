// Opposite BKC, seen from II ulica. Survey52 b15-b24 and Drone 07:20.
// The mapped street edges are the horizontal datum. See park-layout.md.
import {clearApartments} from './civic-flats.js'

const stone=0xa39989,trim=0xc4bbab,shade=0x675f57,bronze=0x51423d
const iron=0x323434,white=0xe1ded3,zinc=0x535451,rose=0xc5897e
const glazing=[0x465967,0x354657,0x5a6670,0x384954]
const ids=[944701799,944701800,944701801,944701802]
const turn=Math.PI+Math.atan2(2.47,36.6)
const atGate=(x,z)=>[18.46+Math.cos(turn)*x-Math.sin(turn)*z,30.70+Math.sin(turn)*x+Math.cos(turn)*z]
export const conifers=[[14.4,34.38,13.1],[21.36,34.43,9.6],[35.09,34.86,11.3]]
export function registerRow(D,world,solid){
 if(!D.blocks.some(([,id])=>id===ids[1]))return
 // The pair of iron leaves is closed. Keep public pavement outside.
 const strip=(l,r,w)=>solid([[l,-w],[r,-w],[r,w],[l,w]].map(p=>atGate(...p)))
 strip(-8.5,-3.12,.105)
 strip(-3.12,3.12,.276)
 strip(3.12,8.08,.105)
 for(const x of [-8.52,7.04,8.08])D.circles.push([...world(...atGate(x,0)),.226])
 for(const [u,v] of conifers)D.circles.push([...world(u,v),.225])
 // The enclosed part of the terrace stops short of the sidewalk.
 solid([[4.68,33.19],[9.94,32.84],[10.29,37.76],[5.04,38.07]])
}
export function rowGround(pad){
 // Two level breaks between the public footway, entrance court and rear yards.
 pad([[-5.79,27.1],[33.3,29.74],[43.59,31.22],[42.72,39.58],[28.9,38.7],
  [25.07,39.28],[11.88,39.44],[10.17,41.7],[3.51,41.8],[3.34,45.54],[-5.73,45.67]],.211,0xc1b8ab)
 const gardens=[
  [[12.02,31.05],[16.49,31.36],[16.43,37.73],[12.02,37.76]],
  [[20.39,31.56],[25.32,31.91],[25.1,37.52],[20.38,37.64]],
  [[33.92,32.99],[36.04,33.12],[36.31,35.92],[33.82,35.74]]
 ]
 return gardens.map(loop=>pad(loop,.218,0x87935c))
}

function windowBay(f,x,y,z,w,h,n,key=0,color=white){
 const b=f.box
 b(shade,x,y,z,w+.16,h+.15,.172)
 const g=w/n
 for(let j=0;j<n;j++){
  const a=x-w/2+g*(j+.5)
  b(glazing[(key+j)%4],a,y,z+.103,g-.033,h,.037,2)
  if(j)b(color,a-g/2,y,z+.152,.049,h,.09,1,true)
 }
 for(const d of [-1,1]){
  b(color,x+d*w/2,y,z+.146,.072,h+.095,.099,1)
  b(color,x,y+d*h/2,z+.147,w,.075,.098,1)
 }
 b(trim,x,y-h/2-.085,z+.12,w+.246,.091,.312,0,true)
}

// Sweep a half-round jamb with a recessed soffit and a separate face.
function arch(f,x,y,z,r,w,d,col,fan=false){
 const p=(i,R,t)=>[x+R*Math.cos(i*Math.PI/20),y+R*Math.sin(i*Math.PI/20),z+t]
 for(let i=0;i<20;i++){
  f.face(col,[p(i,r,0),p(i,r+w,0),p(i+1,r+w,0),p(i+1,r,0)],6)
  for(const R of [r,r+w])f.face(R===r?shade:col,[p(i,R,0),p(i+1,R,0),p(i+1,R,-d),p(i,R,-d)],6)
  if(fan)f.face(glazing[Math.floor(i/5)],[p(i,r,-.083),p(i+1,r,-.083),[x,y,z-.083]],2)
 }
 if(fan){
  for(const i of [5,10,15])f.pipe(white,[x,y,z],p(i,r,0),.129,0,false)
  f.box(white,x,y,z,2*r+.15,.132,.143)
 }
}
function pier(f,x,y,globe){
 const b=f.box,q=f.pipe
 b(stone,x,.45,0,.52,.9,.51)
 b(trim,x,.065,0,.583,.13,.581)
 b(shade,x,.458,.253,.356,.562,.037,0,true)
 b(0xb0a79b,x,.455,.279,.283,.484,.028,0,true)
 b(trim,x,.873,0,.62,.11,.635)
 q(stone,[x,.91,0],[x,y,0],.28,0,false)
 for(const [Y,w,h] of [[.98,.445,.117],[1.073,.352,.067],[y-.189,.348,.065],[y-.069,.426,.142]]){
  q(trim,[x,Y-h*.5,0],[x,Y+h*.5,0],w,0,true)
 }
 for(let j=-3;j<=3;j++){
  const a=x+.135*Math.sin(.42*j),z=.135*Math.cos(.42*j)
  q(0x887e71,[a,1.12,z],[a,y-.215,z],.016,0)
 }
 b(trim,x,y+.015,0,.51,.086,.518)
 for(const s of [-1,1])q(trim,[x+.19*s,y-.149,.15],[x+.19*s,y-.149,.214],.12,0)
 if(!globe)return
 b(zinc,x,y+.103,0,.225,.1,.223,1)
 // Opaque opal globe. Same dusk uniform as the six park lanterns.
 const p=(i,j)=>{
  const a=Math.PI*(i/6-.5),r=.234*Math.cos(a),l=j*Math.PI/6
  return [x+r*Math.cos(l),y+.355+.234*Math.sin(a),r*Math.sin(l)]
 }
 for(let i=0;i<6;i++)for(let j=0;j<12;j++){
  const a=p(i,j),b=p(i+1,j),c=p(i+1,j+1),d=p(i,j+1)
  f.face(0xe9dfc6,i===0?[a,b,c]:i===5?[a,b,d]:[a,b,c,d],5)
 }
}
function ironwork(f){
 const b=f.box,q=f.pipe
 for(const s of [-1,1]){
  for(const x of [.984,1.59,2.92])pier(f,x*s,2.682,false)
  b(stone,s*1.971,2.881,0,2.425,.39,.464)
  b(trim,s*1.971,3.104,0,2.481,.066,.546)
  for(let j=0;j<5;j++)b(trim,s*(1.09+.443*j),2.889,.259,.22,.239,.097,0,true)
  b(stone,s*2.209,.419,0,1.354,.832,.367)
  b(trim,s*2.209,.867,0,1.354,.095,.462)
  q(trim,[s*2.865,3.142,0],[s*2.865,3.257,0],.233,0)
  q(stone,[s*2.865,3.257,0],[s*2.865,3.463,0],.351,0)
  q(trim,[s*2.865,3.423,0],[s*2.865,3.488,0],.422,0)
 }
 arch(f,0,3.051,.298,.798,.413,.605,stone)
 arch(f,0,3.051,.321,.782,.088,.082,trim)
 arch(f,0,3.051,.332,1.129,.109,.089,trim)
 b(trim,0,4.14,.292,.175,.312,.148)
 for(const x of [-8.52,7.04,8.08])pier(f,x,2.895,true)
 for(const [l,r,h] of [[-8.52,-2.92,2.216],[-2.92,-1.59,2.644],[-.861,.861,3.078],[1.59,2.92,2.644],[2.92,7.04,2.162],[7.04,8.08,2.022]]){
  const x=(l+r)/2
  for(const y of [.201,.671,h-.25,h])b(iron,x,y,0,r-l,.061,.073,1)
  const n=Math.ceil((r-l)/.143)
  for(let j=1;j<n;j++){
   const u=l+(r-l)*j/n,H=h+(h===3.078?.724*Math.sin(j*Math.PI/n):.129)
   b(iron,u,(H+.147)*.5,0,j%6?.022:.054,H-.147,.039,1,true)
   if(j%2===1)b(iron,u,H,.001,.047,.047,.05,1,true,0,0,.785)
  }
  if(r-l>3)for(let j=0;j<12;j++){
   const at=i=>[l+(r-l)*i/12,2.811-.371*Math.sin(i*Math.PI/12),.018]
   q(iron,at(j),at(j+1),.021)
  }
 }
}

// Each frame looks out to the street (+z), with positive x to the
// observer's right. The back corners are taken from the mapped footprint.
function roof(f,w,d,base,rise,hip=0,col=0x978d86){
 const x=w/2,z=-d/2,l=hip?Math.max(0,d/2-hip):d/2
 const peak=base+rise
 for(const s of [-1,1]){
  const a=[s*x,base,.34],b=[s*x,base,-d-.34],c=[0,peak,z-l],e=[0,peak,z+l]
  f.face(col,l?[a,b,c,e]:[a,b,c],10)
  if(hip)f.face(col,[[-x,base,z+s*(d/2+.34)],[x,base,z+s*(d/2+.34)],[0,peak,z+l*s]],10)
  f.box(zinc,s*x,base-.058,z,.136,.163,d+.76,1)
  for(const p of [a,b])f.pipe(zinc,p,p===a?e:c,.109,1,false)
 }
 if(l)f.pipe(zinc,[0,peak+.02,z-l],[0,peak+.02,z+l],.123,1,false)
 for(const X of [-x+.228,x-.228]){
  f.pipe(zinc,[X,.05,.186],[X,base,.186],.094)
  for(let j=.712;j<base;j+=1.714)f.box(zinc,X,j,.124,.123,.059,.217,1,true)
 }
}
function gable(f,w,d,h,rise,wall){
 for(const z of [0,-d])f.face(wall,[[-w/2,h-.12,z],[w/2,h-.12,z],[0,h+rise,z]],6)
 for(const s of [-1,1]){
  f.pipe(trim,[s*w/2,h-.06,.162],[0,h+rise-.11,.162],.203,0,false)
  f.pipe(shade,[s*w/2,h-.25,.161],[0,h+rise-.30,.161],.07,0,true)
 }
}
function villa(f,w){
 const b=f.box
 roof(f,w+.56,21.48,7.13,3.52,0,0x857f7b)
 gable(f,w,21.48,7.13,3.51,stone)
 for(const d of [-1,1]){
  for(const x of [2.18,5.92]){
   b(bronze,d*x,3.464,.128,.297,6.896,.327)
   b(shade,d*x,.297,.173,.406,.574,.429)
  }
  for(let j=0;j<13;j++)b(0x857d73,d*3.996,.638+j*.444,.052,3.501,.026,.056,0,true)
  windowBay(f,d*4.013,1.65,.147,2.253,2.416,3,3,bronze)
  windowBay(f,d*4.013,4.842,.147,2.265,2.315,3,2,bronze)
  b(stone,d*4.618,6.654,.214,4.665,.823,.672)
  for(let i=0;i<10;i++)b(trim,d*(2.553+i*.445),6.672,.575,.257,.572,.087,0,true)
  for(const h of [6.21,7.034])b(trim,d*4.614,h,.286,4.784,.126,.737)
 }
 for(let j=0;j<2;j++){
  windowBay(f,0,1.609+j*3.28,.051,3.831,2.737,4,2,white)
  b(white,0,2.544+j*3.28,.25,3.921,.07,.13,1)
 }
 b(bronze,0,3.28,.537,4.527,.246,1.153)
 b(bronze,0,4.224,1.033,4.493,.114,.171)
 for(let j=-8;j<=8;j++){
  b(bronze,j*.253,3.763,1.05,.082,.872,.116,1)
  f.pipe(bronze,[j*.253,3.544,1.05],[j*.253,3.842,1.05],.119,0)
 }
 for(const d of [-1,1])b(bronze,d*2.17,4.224,.504,.135,.109,1.063)
 b(shade,0,6.404,.211,4.21,.352,.45)
 b(trim,0,6.625,.222,4.615,.106,.61)
 windowBay(f,0,6.923,.072,3.494,.442,2)
 arch(f,0,7.153,.225,1.742,.295,.26,stone)
 arch(f,0,7.153,.304,1.673,.119,.146,white,true)
 arch(f,0,7.153,.297,1.999,.096,.163,trim)
 for(const s of [-1,1]){
  const x=s*4.147
  // Skylights are coplanar with the pitch and sit in raised flashings.
  const roll=-s*Math.atan2(3.52,(w+.56)/2)
  const y=10.65-Math.abs(x)*Math.tan(-roll*s)
  for(const z of [-4.22,-6.26]){
   b(zinc,x,y+.054,z,1.679,.114,1.54,1,false,0,0,roll)
   b(0x475d6b,x,y+.128,z,1.52,.06,1.397,2,false,0,0,roll)
  }
 }
}
function awning(f){
 const b=f.box
 // Ribbed barrel over the outdoor seating. Model the transverse seams
 // along the full canopy and carry the edge out over the open tables.
 const at=(i,z)=>[-6.545+2.51*Math.cos(.0625*Math.PI*i),3.111+.966*Math.sin(.0625*Math.PI*i),z]
 for(let j=0;j<16;j++){
  f.face(j%3?0x207266:0x26796b,[at(j,-4.84),at(j+1,-4.84),at(j+1,.662),at(j,.662)],0)
  for(let i=0;i<=6;i++)f.pipe(0x63978a,at(j,.67-i*.909),at(j+1,.67-i*.909),.045,1,true)
  f.face(0x194d45,[at(j,.664),at(j+1,.664),[-6.545,3.103,.664]])
 }
 for(const x of [-4.2,-8.86]){
  for(const z of [.542,-4.46])b(iron,x,1.61,z,.105,3.22,.113,1)
  b(0x637675,x,3.114,-2.061,.121,.117,5.633,1)
 }
 b(0x174d46,-6.545,3.012,.642,5.026,.24,.124)
 f.sign([344,635,614,82],-6.55,3.009,.711,2.324,.221)
 for(let j=0;j<3;j++){
  const x=-4.98-j*1.51
  b(0x483430,x,.428,.42,1.42,.762,.164,4)
  for(const z of [-.423,-2.57]){
   b(0x746052,x,.767,z,.907,.073,.686,4)
   f.pipe(iron,[x,.019,z],[x,.74,z],.083)
   for(const s of [-1,1]){
    b(0x5d4a3e,x+s*.545,.47,z,.351,.117,.481,4,true)
    b(0x5d4a3e,x+s*.721,.605,z,.044,.855,.471,4,true)
   }
  }
 }
 for(const x of [-4.335,-8.721]){
  const z=.878
  f.pipe(0x9a5541,[x,0,z],[x,.381,z],.463,0,false)
  f.pipe(0x77654d,[x,.285,z],[x,2.536,z],.063,0)
  for(let j=0;j<17;j++){
   const a=j*2.4,r=.348+.13*Math.cos(j*5),t=2.399+.455*Math.sin(j*5)
   f.face(j%3?0x568042:0x739455,[[x,2.351,z],[x+r*Math.cos(a),t,z+r*Math.sin(a)],
    [x+.11*Math.sin(a),2.238,z-.11*Math.cos(a)]],0,true)
  }
 }
}
function club(f,w){
 const b=f.box
 roof(f,w+.462,4.76,3.407,1.747,2.38,0xb75c42)
 b(0xa45536,0,5.146,-2.38,.646,.168,.55)
 for(const x of [-2.664,-1.568]){
  b(0x51463f,x,4.567,-2.832,.449,2.31,.501)
  b(zinc,x,5.699,-2.832,.54,.188,.578,1)
  for(const s of [-1,1])b(iron,x+s*.171,5.928,-2.832,.048,.41,.047,1,true)
  b(0x695954,x,6.112,-2.832,.63,.11,.676,1)
 }
 windowBay(f,2.14,1.716,.032,3.143,2.021,3,0,white)
 windowBay(f,-2.451,1.606,.035,2.419,2.369,2,2,white)
 windowBay(f,-.318,1.331,.064,1.405,2.248,4,3,white)
 for(const h of [.718,1.565])b(white,-.318,h,.236,1.41,.057,.063,1)
 b(trim,-.322,.108,.319,1.784,.185,.709)
 b(iron,-.335,1.223,.314,.057,.273,.063,1,true)
 b(white,-.557,2.892,.269,.888,.611,.476)
 f.pipe(0x626561,[-.68,2.89,.504],[-.68,2.89,.533],.438,1)
 for(let j=-3;j<4;j++)b(white,-.677,2.89+j*.06,.546,.371,.016,.018,1,true)
 b(0x473b36,0,3.296,.488,w+.233,.165,1.185,1,false,0,.124)
 b(0x20534b,0,3.161,1.014,w+.08,.178,.086)
 b(0x302d34,.437,4.052,-.429,5.269,.775,.106,1)
 f.sign([344,510,672,118],.437,4.052,-.349,5.181,.733)
 f.sign([344,724,452,98],-2.464,2.149,.227,2.087,.42)
 f.sign([1600,244,112,170],2.162,1.699,.205,1.033,1.487)
 b(0x264c71,4.091,3.264,.45,.53,2.007,.412,1)
 f.sign([912,730,100,280],4.091,3.29,.675,.51,1.943)
 awning(f)
}

function motel(f){
 const b=f.box
 // The salmon wing sits behind the awning at street right. The stone
 // oriel projects from the ridge behind it (walk at 17:19 and 17:25).
 roof(f,7.53,18.38,6.59,1.978,3.6,0x75685c)
 for(const h of [1.781,4.963])windowBay(f,0,h,.049,6.34,1.827,5,2,white)
 b(rose,0,3.31,.108,7.102,.556,.375)
 b(trim,0,6.332,.102,7.318,.265,.484)
 const x=7.91
 // Return the roof over the reduced-depth wing.
 for(const s of [-1,1]){
  f.face(0xaa5942,[[x+s*4.701,6.60,-3.51],[x+s*4.701,6.60,-18.78],[x,8.949,-18.78],[x,8.949,-3.51]],10)
 }
 f.face(trim,[[x-4.62,6.445,-3.81],[x+4.62,6.445,-3.81],[x,8.948,-3.81]],6)
 const point=(j,r,h)=>[x+r*Math.sin((j-6)*.174),h,-4.671+r*Math.cos((j-6)*.174)]
 const arc=(j,h,H,r,color,k)=>f.face(color,[point(j,r,h),point(j+1,r,h),point(j+1,r,H),point(j,r,H)],k)
 for(let j=0;j<12;j++){
  arc(j,0,6.386,3.08,0x918c81,6)
  arc(j,4.186,5.874,3.129,glazing[j%4],2)
  arc(j,6.328,6.46,3.231,zinc,1)
  f.pipe(bronze,point(j,3.155,4.125),point(j,3.155,5.971),.113,1,false)
  for(let r=0;r<10;r++){
   if(r===9||r<4)arc(j,2.99+r*.332,3.306+r*.332,3.109,[0xbdb6a6,0xc3beb0,0xb0ad9e][(j+r*2)%3],6)
  }
  f.face(zinc,[point(j,3.24,6.459),point(j+1,3.24,6.459),[x,6.46,-4.91]],7)
 }
}
function shops(f,w){
 const b=f.box
 roof(f,w+.523,16.04,3.968,1.779,0,0x66504a)
 gable(f,w,16.04,3.968,1.799,0xbaa898)
 b(0x60564e,0,3.448,.235,w,.373,.568,1)
 for(let i=-2;i<=2;i++){
  const x=i*3.014
  windowBay(f,x,1.539,.157,2.59,2.555,3,i+2,white)
  b(white,x,2.352,.345,2.586,.061,.08,1)
  b(0x807c74,x,.266,.324,2.977,.467,.202)
  if(i!==2)b(stone,x+1.519,1.675,.187,.228,3.347,.403)
 }
 for(const x of [-5.528,5.528]){
  b(0x4a4542,x,1.507,.712,.115,3.054,.128,1)
  b(zinc,x,3.069,.647,3.428,.149,1.452,1,false,0,.168)
 }
}

export function oppositeRow(city,frame,local,base,world){
 const {T,D,ground}=city
 const rings=ids.map(id=>D.blocks.find(t=>t[1]===id)?.[0])
 if(!rings.every((p,i)=>p?.length===[6,8,6,4][i]))return
 const level=(u,v)=>ground(...world(u,v))-base+.211
 const minimum=[3.968,7.13,6.59,3.407]
 rings.forEach((ring,index)=>{
  clearApartments(city,ring,true)
  const pts=ring.map(p=>local(...p)),A=pts.at(-1),B=pts.at(-2)
  const u=(A[0]+B[0])/2,v=(A[1]+B[1])/2,h=minimum[index],y=level(u,v)
  const facing=Math.atan2(B[1]-A[1],B[0]-A[0]),width=Math.hypot(B[0]-A[0],B[1]-A[1])
  const wall=[0xc9bca7,stone,rose,0x976659][index],f=frame(u,v,facing,y)
  // Use the actual concave rear walls instead of extending over the yards.
  for(let i=0;i<pts.length;i++){
   const [a,b]=pts[i],[x,z]=pts[(i+1)%pts.length]
   const w=Math.hypot(x-a,z-b),edge=frame((x+a)/2,(z+b)/2,Math.atan2(b-z,a-x),y)
   edge.box(wall,0,h/2-.135,-.073,w+.066,h+.261,.15)
   edge.box(0x746e67,0,.183,-.071,w+.035,.477,.228)
   if(i===pts.length-2||w<3)continue
   const n=Math.max(1,Math.floor(w/3.557))
   for(let j=0;j<n;j++){
    const bay=w*((j+.5)/n-.5)
    for(let s=0;s<(h>5?2:1);s++)windowBay(edge,bay,1.678+3.07*s,.057,1.331,1.462,2,i+j+s)
   }
  }
  // A flat weathering cap at eaves height catches the small rear offsets.
  const cover=frame(0,0,0,y)
  for(const tri of T.ShapeUtils.triangulateShape(pts.map(([x,z])=>new T.Vector2(x,z)),[])){
   cover.face(0x665952,tri.map(i=>[pts[i][0],h-.024,pts[i][1]]),7)
  }
  if(index===0){
   shops(f,width)
   f.box(0x5d544d,3.959,h,-18.401,7.594,.107,5.749,1)
  }
  if(index===1)villa(f,width)
  if(index===2)motel(f)
  if(index===3)club(f,width)
 })
 const [u,v]=atGate(0,0)
 ironwork(frame(u,v,turn,level(u,v)))
}

export function paintRow(fill,label){
 const light='#f1e8d5'
 fill('#302e33',344,510,672,118)
 label('Club',489,566,67,223,light,'italic bold')
 label('Star',751,568,92,271,light,'italic bold')
 for(let j=0;j<5;j++)label('*',871+j*28,593-j*7,39,32,light)
 fill('#184b44',344,635,614,82)
 label('MOTEL YET-STAR',651,676,68,584,light)
 label('PIZZA  STAR',570,775,71,447,'#e4c459','italic 900')
 fill('#24466d',912,730,100,280)
 for(const [i,c] of Array.from('MOTEL').entries())label(c,962,760+i*54,53,78,light,'900')
}
