// The row of shops under white arches with HAME on it, east side of Ulica Alije Izetbegovica
// (OSM building 238961850). Read from the walk film of 28 September 2024, seconds 86 to 126, and from
// Street View of September 2025:
//  counted   20 arches on round columns, the columns doubled at both ends of the pink to yellow part;
//            stepped parapets, low part with a grid of raised squares, high part smooth
//  read      boutique HAME, kiseljak TR HANI, A & M, the ring sign, ice cream chest, parasols, crates
//  estimate  bay 1.965 m, all heights (from people and the drinks fridge, about 5 %), rear side, roof
// Axes: u along the front to the south, h over the shop floor, d towards the street.
import {builder} from './centre-build.js'
import {courtFrame} from './sebilj-site.js'
import {box,parasol,iceChest,fridge,fruitStand,crate,crisps,dummy,jersey,salonChair,aboard,odd} from './centre-goods.js'
const {PI,cos,sin,hypot,atan2}=Math
const O=[113.27,-29.44],dir=(()=>{const x=129.63-113.27,z=1.18+29.44,l=hypot(x,z);return [x/l,z/l]})()
export const bay=1.965,bays=20,pairs=[7,13],pairGap=.42
// Axis of column i, second=true for the south one of a pair.
export const column=(i,second=false)=>.3+i*bay+pairs.reduce((a,p)=>a+(i>p||i===p&&second?pairGap:0),0)
export const bend=.44,last=column(19)
export const world=(u,d)=>[O[0]+dir[0]*u-dir[1]*d,O[1]+dir[1]*u+dir[0]*d]
export const local=(x,z)=>{const a=x-O[0],b=z-O[1];return [a*dir[0]+b*dir[1],b*dir[0]-a*dir[1]]}
const S=b=>{const i=Math.floor(b);return column(i,true)+(b-i)*bay}
const back=-2.5,rear=-8.5,porch=column(2)
export const front={bay,bays,back,rear,porch,floor:.31,cap:2.2,crown:2.86,cornice:2.98}
const ochre=0xcf9422,yellow=0xe3ae1f,pale=0xe2c983,pink=0xdcaaa4,white=0xe9e5da,marble=0xe6e0d2,dark=0x3a332f,alu=0x33383b,pvc=0xe6e8e6
// Parapets: from, end of the grid of squares, end of the slope, to, colour of the squares, colour of the smooth part.
export const parapets=[
 [-.05,S(1.5),S(1.72),S(2.62),ochre,ochre],[S(2.62),S(3.58),S(3.76),S(4.77),0xd59c20,0xd9a31e],[S(4.77),S(5.68),S(5.95),column(7)+.2,yellow,yellow],
 [column(7)+.2,S(7.95),S(8.12),S(8.86),pink,0xe2b4ae],[S(8.86),S(9.87),0,S(9.87),yellow,yellow],[S(9.87),S(11.4),S(11.75),S(12.6),yellow,pale],
 [S(12.6),0,0,S(13.72),dark,dark],[S(13.72),0,S(13.73),S(14.66),yellow,yellow],[S(14.66),S(15.57),S(15.88),S(16.62),white,0xf0ece2],[S(16.62),S(17.9),S(18.3),last+.02,ochre,ochre]]
export function centreArches(city){
 const {D,ground}=city,b=builder(city,'Alije · lukovi sa radnjama',{atlasWidth:2048,atlasHeight:1024})
 const paved=(x,z)=>ground(x,z)+.16,Y=ground(...world(20,0))+.16+.33
 const face=(u,d,a=0)=>{const [x,z]=world(u,d),n=[dir[0]*sin(a)-dir[1]*cos(a),dir[0]*cos(a)+dir[1]*sin(a)]
  const A=atan2(6.78,2.61),C=cos(A),Z=sin(A);return b.front(...courtFrame(x,z),n[0]*C+n[1]*Z,n[0]*Z-n[1]*C,Y)}
 const F=face(0,0),E=face(last,0,bend)
 const down=(u,d)=>paved(...world(u,d))-Y
 const endWorld=(u,d)=>world(last+u*cos(bend)+d*sin(bend),-u*sin(bend)+d*cos(bend))
 const endDown=(u,d)=>paved(...endWorld(u,d))-Y
 // The row ends here: beside the last arch people walk through to the yard behind (owner, 27 Dec 2026).
 const endLong=2.98,wallAt=2.12

 // ---- columns, rings, lanterns ------------------------------------------------------------------------------------
 function pillar(G,u,i){
  const g=.985+.03*odd(i),c=0xe4ded0
  box(G,'stone',u,0,0,.4,.055,.4,0xb8b2a5)
  G.lathe('plaster',u,0,[[.2,.055],[.2,.09],[.185,.12],[.16,.135],[.152,.17],[.15,.9],[.14,1.95],[.158,1.965],[.158,1.99],[.145,2.0],[.145,2.03]],c,{n:20})
  box(G,'plaster',u,2.03,0,.36,.05,.36,0xe9e4d8);box(G,'plaster',u,2.08,0,.5,.12*g,.46,0xeeeae0)
  // Dirt climbs from the floor, a small oval plate sits at breast height on the street side.
  G.lathe('plaster',u,0,[[.1535,.172],[.1525,.42]],0xb9ae9c,{n:20})
  G.lathe('metal',u,.143,[[0,1.28],[.03,1.285],[.052,1.33],[.03,1.375],[0,1.38]],0x7c7f80,{n:10,sd:.35})
 }
 const A=.925,B=.655
 function ring(G,u){
  // Section of the moulded ring: r inwards from the outer line, d depth. Swept over half an ellipse.
  const sec=[[0,-.13],[0,.13],[.03,.155],[.055,.13],[.075,.13],[.09,.105],[.15,.105],[.15,-.105],[.09,-.13],[0,-.13]],n=22
  for(let k=1;k<sec.length;k++){
   const P=[],N=[],[r0,d0]=sec[k-1],[r1,d1]=sec[k],l=hypot(r1-r0,d1-d0),nr=-(d1-d0)/l*-1,nd=(r1-r0)/l
   for(let i=0;i<=n;i++){
    const a=PI*i/n,x=cos(a),y=sin(a),m=hypot(x/A,y/B),e=[x/A/m,y/B/m]
    const q=r=>[u+A*x-e[0]*r,2.2+B*y-e[1]*r]
    const o=G.at(0,0,0),v=G.at(e[0]*nr,e[1]*nr,nd).map((c,j)=>c-o[j])
    P.push([G.at(...q(r0),d0),G.at(...q(r1),d1)]);N.push([v,v])
   }
   b.grid('plaster',P,N,k===3||k===5?0xcfc7b5:0xece7dc)
  }
 }
 function lantern(G,u,pale=false,d=0){
  const c=pale?0xd9d8d2:0x7e4c33,h=2.2
  G.lathe('metal',u,d,[[.05,h],[.05,h+.02],[.018,h+.035],[.016,h+.11],[.045,h+.125],[.06,h+.14]],c,{n:10})
  G.lathe('litLamp',u,d,[[.056,h+.14],[.094,h+.31]],0xe9dcc0,{n:6,flat:true})
  G.lathe('metal',u,d,[[.122,h+.31],[.122,h+.325],[.05,h+.385],[.03,h+.41],[.012,h+.42],[.016,h+.44],[0,h+.47]],c,{n:6,flat:true})
  for(let k=0;k<6;k++){const a=k*PI/3;G.bar('metal',[u+.058*cos(a),h+.14,d+.058*sin(a)],[u+.097*cos(a),h+.315,d+.097*sin(a)],.011,.011,c)}
 }
 for(let i=0;i<20;i++){
  pillar(F,column(i),i);lantern(F,column(i),i>17)
  if(pairs.includes(i)){pillar(F,column(i,true),i+40);lantern(F,column(i,true))}
  if(i<19)ring(F,(column(i,true)+column(i+1))/2)
 }
 ring(E,bay/2+.06)
 // Return arch at the north end of the open porch.
 {const G=F.turn(column(0)-.0,-1.16,-PI/2);ring(G,0);box(F,'plaster',column(0),2.08,-2.3,.46,.12,.5,0xeeeae0)
  F.lathe('plaster',column(0),-2.3,[[.2,.055],[.185,.12],[.152,.17],[.15,.9],[.14,1.95],[.158,1.99],[.145,2.03]],0xe4ded0,{n:18});box(F,'plaster',column(0),2.03,-2.3,.36,.05,.36,0xe9e4d8)}

 // ---- raised floor: stone rim in slabs, quarry tiles, steps ------------------------------------------------------
 const T0=-.05
 function rim(G,u0,u1,d,low){
  const n=Math.max(1,Math.round((u1-u0)/1.1))
  for(let i=0;i<n;i++){
   const a=u0+(u1-u0)*i/n+.006,z=u0+(u1-u0)*(i+1)/n-.006,k=odd(i*3+n),c=[0xa39d92,0x99948a,0xaea89c,0x8f8a81][Math.floor(k*4)]
   G.box('stone',a,z,low,-.0+.004*k,d-.36,d,c,'k')
  }
 }
 rim(F,T0,last+.1,.42,-.62);rim(E,.0,endLong,.42,-.62)
 F.slab('tile',T0,last,back-.4,.06,-.004,0x96503c);F.slab('tile',T0,porch,rear*.38,back-.39,-.004,0x96503c)
 E.slab('tile',-.0,endLong,-1.5,.06,-.004,0x96503c)
 F.poly('tile',[[last-.9,-.005,-2.9],[last+3,-.005,-2.9],[last+.1,-.005,.05],[last-.02,-.005,.05]],0x96503c)
 // Trodden and patched places: in front of the doors and along the middle.
 for(const [u0,u1,d0,d1,c] of [[S(7.4),S(8.5),-2.4,.03,0x864a3a],[S(10.1),S(11),-2.45,.05,0xa86550],[S(13.2),S(13.9),-2.45,.05,0x7f4536],[S(15.1),S(15.9),-2.3,.05,0xa3604b],[S(17.2),S(18.6),-1.9,.02,0x77473a],[S(4.9),S(5.6),-1.3,-.1,0x8d8478]])
  F.slab('tile',u0,u1,d0,d1,-.001,c)
 F.poly('stone',[[T0,-.62,rear*.38],[T0,-.62,.42],[T0,0,.42],[T0,0,rear*.38]],0x9b958a)
 const step=(G,u,w,lowAt)=>{const l=lowAt(u,.7);G.box('stone',u-w/2,u+w/2,l-.2,l*.52,.41,.74,0xa8a297,'k');G.box('stone',u-w/2-.0,u+w/2,l*.52-.004,l*.52,.41,.745,0xb4aea3,'k')}
 for(const [q,w] of [[1.5,1.7],[4.5,1.5],[8.5,1.6],[10.5,1.7],[13.5,1.6],[15.5,1.7],[17.5,1.6]])step(F,S(q),w,down)

 // ---- soffit, beam, cornice, roof --------------------------------------------------------------------------------
 const h0=2.86,h1=2.98
 const cornice=[[.1,h1],[.36,h1],[.36,h1+.045],[.4,h1+.06],[.4,h1+.1],[.45,h1+.115],[.45,h1+.16],[.5,h1+.175],[.5,h1+.215],[.1,h1+.215]]
 function crown(G,u0,u1){
  G.box('plaster',u0,u1,h0,h1,-.14,.3,0xe2dccd);G.mould('plaster',cornice,u0,u1,0xe8e3d7)
  G.box('metal',u0,u1,h1+.215,h1+.235,.3,.53,0xb9b4a8,'k')
 }
 crown(F,-.12,last+.03);crown(E,-.02,endLong)
 F.mould('plaster',cornice.map(([d,h])=>[d,h]),-.12,-.1,0xe8e3d7)
 F.slab('plaster',-.05,last+.1,back-.02,.12,h1-.03,0xcbc3b2,true);F.slab('plaster',-.05,porch+.3,-3.1,back,h1-.03,0xcbc3b2,true)
 E.poly('plaster',[[-.9,h1-.031,-2.9],[-.9,h1-.031,.12],[wallAt+.2,h1-.031,.12],[wallAt+.2,h1-.031,-2.9]],0xcbc3b2)
 for(let i=0;i<19;i+=2){const u=(column(i,true)+column(i+1))/2
  F.lathe('litTube',u,-1.2,[[0,h1-.075],[.1,h1-.07],[.13,h1-.03]],0xf1ede2,{n:14});F.lathe('metal',u,-1.2,[[.13,h1-.055],[.145,h1-.05],[.145,h1-.03]],0x8d8f8d,{n:14})}
 for(const q of [1,5,8.5,10.5,13.5,15.5,17.5])F.lamp(S(q),2.7,-1.2,1.0)

 // ---- parapets -----------------------------------------------------------------------------------------------------
 const p0=h1+.235,low=3.9,high=4.27
 function parapet(G,[a,g,s,z,c1,c2],i,o={}){
  const L=o.low??low,H=o.high??high,P=[[a,L,.34]]
  if(g){P.push([g,L,.34]);if(s)P.push([s,H,.46],[z,H-.03,.4]);else P.push([z,L,.34])}
  else if(s)P.push([a+.001,H,.44],[z,H-.02,.36]);else P.push([z,L+.12,.34])
  if(!g&&!s)P[0][1]=L+.12
  const Q=P.filter((q,k)=>!k||q[0]-P[k-1][0]>.01||q[1]!==P[k-1][1])
  for(let k=1;k<Q.length;k++){
   const [u,h,d]=Q[k-1],[w,t,e]=Q[k];if(w-u<.01)continue
   const tiled=g&&k===1,c=tiled?c1:c2
   G.poly('plaster',[[u,p0-.02,d],[w,p0-.02,e],[w,t,e],[u,h,d]],c)
   G.poly('plaster',[[w,p0-.6,e-.26],[u,p0-.6,d-.26],[u,h,d-.26],[w,t,e-.26]],0xa39c8e)
   // Folded sheet over the edge.
   for(const [m,x,y] of [[[[u,h,d+.045],[w,t,e+.045],[w,t+.03,e+.045],[u,h+.03,d+.045]],0,1],[[[u,h+.03,d+.045],[w,t+.03,e+.045],[w,t+.05,e-.12],[u,h+.05,d-.12]],1],[[[u,h+.05,d-.12],[w,t+.05,e-.12],[w,t+.03,e-.31],[u,h+.03,d-.31]],1],[[[w,t-.04,e-.31],[u,h-.04,d-.31],[u,h+.03,d-.31],[w,t+.03,e-.31]],1]])G.poly('metal',m,o.cap??0x4a3b33)
   if(tiled){
    const n=Math.max(2,Math.round((w-u)/.335)),r=3,dy=(L-p0-.03)/r,dx=(w-u-.04)/n
    for(let x=0;x<n;x++)for(let y=0;y<r;y++){
     const f=.965+.07*odd(x*7+y*31+i*101),q=[c>>16,c>>8&255,c&255].map(v=>Math.min(255,v*f|0)),k2=q[0]<<16|q[1]<<8|q[2]
     const x0=u+.02+x*dx+.014,x1=u+.02+(x+1)*dx-.014,y0=p0+.01+y*dy+.014,y1=p0+.01+(y+1)*dy-.014
     G.rect('plaster',x0+.012,x1-.012,y0+.012,y1-.012,d+.022,k2)
     G.poly('plaster',[[x0,y0,d+.001],[x1,y0,d+.001],[x1-.012,y0+.012,d+.022],[x0+.012,y0+.012,d+.022]],c1)
     G.poly('plaster',[[x1,y1,d+.001],[x0,y1,d+.001],[x0+.012,y1-.012,d+.022],[x1-.012,y1-.012,d+.022]],c1)
     G.poly('plaster',[[x0,y1,d+.001],[x0,y0,d+.001],[x0+.012,y0+.012,d+.022],[x0+.012,y1-.012,d+.022]],c1)
     G.poly('plaster',[[x1,y0,d+.001],[x1,y1,d+.001],[x1-.012,y1-.012,d+.022],[x1-.012,y0+.012,d+.022]],c1)
    }
    // Joints between the squares are darker than the squares.
    G.rect('plaster',u+.01,w-.01,p0,L-.015,d+.0008,[c>>16,c>>8&255,c&255].reduce((m,v)=>m*256+(v*.62|0),0))
   }
  }
  // End faces where the height jumps.
  const [u,h,d]=Q[0],[w,t,e]=Q.at(-1)
  G.poly('plaster',[[u,p0-.02,d-.26],[u,p0-.02,d],[u,h,d],[u,h,d-.26]],c1);G.poly('plaster',[[w,p0-.02,e],[w,p0-.02,e-.26],[w,t,e-.26],[w,t,e]],c2)
 }
 parapets.forEach((p,i)=>parapet(F,p,i,i===6?{cap:0x202324}:i>6&&i<9?{cap:0x6b4636}:{}))
 parapet(E,[-.03,0,-.02,.55,ochre,ochre],20);parapet(E,[.55,endLong,0,endLong,ochre,ochre],21)
 // Black pipe of the rain water that runs down between two units, and the loose cable in the film.
 F.tube('metal',[[column(7)+.2,3.95,.52],[column(7)+.22,3.6,.54],[column(7)+.12,3.3,.56],[column(7)+.2,3.05,.5]],.012,0xb4472e,6)
 F.tube('metal',[[S(8.86),4.3,.48],[S(8.86)+.05,3.9,.5],[S(8.87),3.45,.52],[S(8.95),3.2,.56],[S(9.1),3.05,.5]],.012,0xe9e6dc,6)
 // Roof: felt with a fall to the rear, sheet edge, gutter, two pipes, chimneys, flue, air conditioners.
 const roof=(u0,u1,d0,d1)=>F.poly('shingle',[[u0,3.36,d1],[u1,3.36,d1],[u1,3.12,d0],[u0,3.12,d0]],0x5c5a57)
 roof(porch,last,rear-.12,.12);roof(-.1,porch,-3.15,.12)
 F.poly('shingle',[[last,3.36,.12],[last+endLong*cos(bend),3.3,-endLong*sin(bend)+.1],[last+endLong*cos(bend)+.4,3.12,rear-.9],[last,3.12,rear-.12]],0x5c5a57)
 F.box('metal',-.1,porch,3.0,3.14,-3.2,-3.1,0x5a5048,'');F.box('metal',porch,last,2.98,3.13,rear-.16,rear-.1,0x5a5048,'')
 F.mould('metal',[[rear-.28,3.0],[rear-.27,2.93],[rear-.2,2.9],[rear-.16,2.93],[rear-.15,3.0]],porch,last,0x7a7f80)
 for(const u of [porch+.3,column(12),last-.4])F.tube('metal',[[u,2.93,rear-.21],[u,2.7,rear-.09],[u,-.1,rear-.09],[u,-.25,rear-.2]],.045,0x7a7f80,8)
 for(const [u,d,w] of [[S(8.6),-2.2,.42],[S(10.2),-3.6,.5],[S(16.1),-1.6,.4],[S(18.4),-3,.45]]){
  box(F,'plaster',u,3.05,d,w,1.05+w*.4,w,0xb9ae9d);box(F,'stone',u,4.1+w*.4,d,w+.1,.06,w+.1,0x8f8a81)
  for(const s of [-1,1])F.tube('metal',[[u+s*w*.4,4.16+w*.4,d],[u+s*w*.4,4.32+w*.4,d]],.012,0x55504a,5)
  F.poly('metal',[[u-w*.7,4.32+w*.4,d+w*.6],[u+w*.7,4.32+w*.4,d+w*.6],[u,4.46+w*.4,d]],0x3f3a36);F.poly('metal',[[u+w*.7,4.32+w*.4,d-w*.6],[u-w*.7,4.32+w*.4,d-w*.6],[u,4.46+w*.4,d]],0x3f3a36)
  F.poly('metal',[[u+w*.7,4.32+w*.4,d+w*.6],[u+w*.7,4.32+w*.4,d-w*.6],[u,4.46+w*.4,d]],0x3f3a36);F.poly('metal',[[u-w*.7,4.32+w*.4,d-w*.6],[u-w*.7,4.32+w*.4,d+w*.6],[u,4.46+w*.4,d]],0x3f3a36)
 }
 F.lathe('metal',S(12.4),-3.4,[[.16,3.1],[.16,5.6],[.17,5.6],[.17,5.64]],0x5e5854,{n:14});F.lathe('metal',S(12.4),-3.4,[[.26,5.78],[.25,5.82],[0,5.98]],0x4a4541,{n:14})
 for(let k=0;k<4;k++){const a=k*PI/2;F.tube('metal',[[S(12.4)+.15*cos(a),5.6,-3.4+.15*sin(a)],[S(12.4)+.2*cos(a),5.8,-3.4+.2*sin(a)]],.008,0x4a4541,4)}

 // ---- shop fronts --------------------------------------------------------------------------------------------------
 // Open porch of the first two arches: posts, iron fence, the park behind.
 for(const u of [column(1),porch-.2]){box(F,'plaster',u,0,back,.3,h1-.03,.3,0xb79a63);box(F,'plaster',u,0,back,.38,.2,.38,0x8f7a52)}
 for(const [a,z] of [[column(0)+.2,column(1)-.15],[column(1)+.15,porch-.35]]){
  for(const h of [.12,.62,1.12])F.box('metal',a,z,h,h+.035,back-.018,back+.018,0x1d2021,'')
  for(let u=a+.06;u<z;u+=.115)F.tube('metal',[[u,.03,back],[u,1.2,back],[u,1.3,back]],.009,0x1d2021,5)
 }
 const stripes=(u,d=back+.16)=>{for(let k=0;k<26;k++)F.box('brick',u-.17,u+.17,.02+k*.112,.02+k*.112+.1,d-.2,d+(k%2?.012:0),k%2?0xe4ddcd:0x7c4a35,'ktu')
  F.box('plaster',u-.165,u+.165,0,h1-.03,d-.2,d-.004,0xb9ad98,'ktu')}
 // Side wall towards the porch and the rear with small windows and service doors.
 F.poly('plaster',[[porch,-.62,rear],[porch,-.62,back+.1],[porch,3.2,back+.1],[porch,3.13,rear]],0xb8a98a)
 const holes=[[S(4.2),1.1,1.0,1.9],[S(6.2),1.3,.05,2.1],[S(8.2),1.0,1.2,1.9],[S(10.4),1.3,.05,2.1],[S(12.5),1.0,1.2,1.9],[S(14.8),1.3,.05,2.1],[S(16.6),1.1,1.0,1.9]].map(([u,w,a,z])=>({u0:-u-w/2,u1:-u+w/2,h0:a,h1:z}))
 const R=F.turn(0,rear,PI)
 R.wall('plaster',[[-last,-.62],[-porch,-.62],[-porch,3.13],[-last,3.13]],0,0xc2b69f,holes,.14,0xa99d88)
 R.box('stone',-last,-porch,-.62,.3,-.02,.03,0x8c867b)
 holes.forEach((q,i)=>{
  if(q.h0>.5){R.window(q,{d:-.1,col:pvc,cols:[(q.u0+q.u1)/2],sill:.05});for(let u=q.u0+.1;u<q.u1;u+=.13)R.tube('metal',[[u,q.h0,.02],[u,q.h1,.02]],.007,0x2a2c2d,4);return}
  R.box('metal',q.u0,q.u1,q.h0,q.h1,-.1,-.06,[0x6b6f70,0x5b4335,0x77716a][i%3],'k');R.box('metal',q.u1-.2,q.u1-.06,1.0,1.03,-.06,-.01,0xb0b3b2);R.box('stone',q.u0-.15,q.u1+.15,-.35,.03,0,.7,0x9a948a,'k')
 })
 for(const [u,h] of [[S(5.2),2.35],[S(9.3),2.3],[S(13.6),2.4],[S(17.4),2.3]]){const P=R.turn(-u,.2,0);box(P,'metal',0,h,0,.78,.54,.27,0xe4e4df);P.lathe('metal',.13,.137,[[0,h+.27],[.2,h+.27]],0x2a2d2e,{n:14,sd:.01});for(const s of [-1,1])box(P,'metal',s*.26,h-.05,-.06,.03,.05,.34,0x77797a)
  for(let k=0;k<7;k++)box(P,'metal',.13,h+.07+k*.066,.14,.42,.008,.008,0xb6b8b5)}

 const glassed=(u0,u1,h0,h1,o={})=>({u0,u1,h0,h1,...o}),D0=back+.0
 // A closed or lit shop: wall with holes, frames, rooms with depth.
 function shop(a,z,col,list,{deep=2.6,room={}}={}){
  F.wall('plaster',[[a,-.01],[z,-.01],[z,h1-.03],[a,h1-.03]],D0,col,list,.12)
  if(deep)F.room(a+.05,z-.05,.005,h1-.12,D0-.12,deep,room)
 }
 const win=(q,o)=>F.window(q,{d:D0-.05,glass:'glass',shade:0xffffff,...o})
 function leaf(u,w,h,col,{glass=true,open=0,hinge=-1,panel=0,barH=1.05}={}){
  const P=F.turn(u+hinge*w/2,D0-.06,hinge<0?-open:open),q=hinge<0?[0,w]:[-w,0],f=.075
  for(const x of q)P.box('metal',x-(x>q[0]?f:0),x+(x>q[0]?0:f),.02,h,-.025,.025,col,'')
  for(const y of [.02,panel?.02+panel:.02,h-f])P.box('metal',q[0]+f,q[1]-f,y,y+f,-.025,.025,col,'')
  if(panel)P.box('metal',q[0]+f,q[1]-f,.02+f,.02+panel,-.012,.012,col,'')
  if(glass){P.rect('glass',q[0]+f,q[1]-f,.02+(panel||0)+f,h-f,0,0xffffff)}
  else P.box('metal',q[0]+f,q[1]-f,.02+f,h-f,-.012,.012,col,'')
  const k=hinge<0?q[1]-f/2:q[0]+f/2;P.tube('metal',[[k,barH-.12,.025],[k,barH-.12,.06],[k,barH+.12,.06],[k,barH+.12,.025]],.009,0xaab0b0,6)
 }
 // 1. closed shop in dark aluminium, louvres below the panes (arches 3 and 4)
 {const a=porch,z=S(4.72),m=(a+z)/2
  shop(a,z,0xb2a285,[glassed(a+.35,m-.55,.08,2.55),glassed(m-.5,m+.5,.02,2.55),glassed(m+.55,z-.35,.08,2.55)],{deep:2.2,room:{back:0x39342f,side:0x2c2926,floor:0x3c342f,top:0x4a4640}})
  for(const [p,q] of [[a+.35,m-.55],[m+.55,z-.35]]){win(glassed(p,q,.55,2.55),{col:alu,cols:[(p+q)/2],rows:[2.1]});for(let k=0;k<8;k++)F.poly('metal',[[p+.05,.1+k*.055,D0-.03],[q-.05,.1+k*.055,D0-.03],[q-.05,.15+k*.055,D0-.07],[p+.05,.15+k*.055,D0-.07]],0x4b5154);F.box('metal',p,q,.08,.55,D0-.1,D0-.075,0x24282a,'k');for(const u of [p,q-.05])F.box('metal',u,u+.05,.08,.55,D0-.08,D0-.02,alu)}
  win(glassed(m-.5,m+.5,2.12,2.55),{col:alu});leaf(m,1,2.12,alu,{panel:.5})
  F.lathe('plaster',m+1.35,D0-.4,[[0,1.5],[.02,1.5]],yellow,{n:4})
  F.text('oval',m+.95,m+1.75,1.05,2.05,D0-.16,{key:'oval',px:96,draw(c,w,h){c.fillStyle='#d9b830';c.beginPath();c.ellipse(w/2,h/2,w*.47,h*.47,0,0,7);c.fill();c.strokeStyle='#7c5b1a';c.lineWidth=3;c.stroke();c.fillStyle='#5a3c18';c.font='italic bold '+Math.round(h*.2)+'px Georgia';c.textAlign='center';c.fillText('Caffe',w/2,h*.55)}})
  F.text('ZATVORENO',m-.24,m+.24,1.35,1.47,D0-.028,{fg:'#22272a',bg:'#eeeeea',px:48})
  stripes(a+.17);stripes(z)}
 // 2. darker unit with a counter at the pane, cafe chairs inside (arches 5 to 7)
 {const a=S(4.72),z=column(7)+.2,m=a+1.55
  shop(a,z,0x9d8b6c,[glassed(a+.3,m,.75,2.55),glassed(m+.1,m+1.08,.02,2.55),glassed(m+1.18,z-.25,.75,2.55)],{deep:3.4,room:{back:0x5c4a38,side:0x4a3c2f,floor:0x4b382b,top:0x6d665b}})
  win(glassed(a+.3,m,.75,2.55),{col:alu,cols:[(a+.3+m)/2],rows:[2.12]});win(glassed(m+1.18,z-.25,.75,2.55),{col:alu,cols:[(m+z+.93)/2],rows:[2.12]});win(glassed(m+.1,m+1.08,2.12,2.55),{col:alu});leaf(m+.59,.98,2.12,alu,{panel:.42})
  for(const [p,q] of [[a+.3,m],[m+1.18,z-.25]]){F.box('stone',p-.03,q+.03,.69,.75,D0-.1,D0+.14,0x6d6a66,'k');F.poly('cloth',[[p+.06,.8,D0-.32],[q-.06,.8,D0-.32],[q-.06,1.35,D0-.32],[p+.06,1.35,D0-.32]],0x9b5a35)}
  for(const u of [a+.8,z-.9]){F.lathe('wood',u,D0-1.1,[[0,.7],[.34,.7],[.34,.74],[0,.74]],0x5a3a26,{n:14});F.tube('metal',[[u,0,D0-1.1],[u,.7,D0-1.1]],.03,0x2b2d2e,8);for(const s of [-1,1]){const P=F.turn(u+s*.55,D0-1.1,s*PI/2);box(P,'wood',0,.42,0,.4,.04,.4,0x6d452c);box(P,'wood',0,.46,.19,.4,.44,.03,0x6d452c);for(const x of [-.17,.17])for(const y of [-.17,.17])P.tube('metal',[[x,0,y],[x,.42,y]],.012,0x2b2d2e,5)}}
  stripes(z)}
 // 3. pink unit, shut, white slats behind the panes (arches 8 and 9)
 {const a=column(7)+.2,z=S(8.86),m=(a+z)/2+.2
  shop(a,z,0xd6b3a8,[glassed(a+.35,m-.55,.6,2.5),glassed(m-.5,m+.45,.02,2.5),glassed(m+.55,z-.2,.6,2.5)],{deep:0})
  for(const q of [glassed(a+.35,m-.55,.6,2.5),glassed(m+.55,z-.2,.6,2.5)]){win(q,{col:pvc,rows:[2.05],sill:D0+.08});F.rect('plaster',q.u0,q.u1,q.h0,q.h1,D0-.2,0xb8b5ac);for(let k=0;k<30;k++){const y=q.h0+.08+k*.062;if(y<q.h1-.06)F.poly('metal',[[q.u0+.05,y,D0-.13],[q.u1-.05,y,D0-.13],[q.u1-.05,y+.045,D0-.165],[q.u0+.05,y+.045,D0-.165]],0xe7e5dc)}}
  win(glassed(m-.5,m+.45,2.1,2.5),{col:pvc});F.rect('plaster',m-.5,m+.45,.0,2.5,D0-.2,0x6f6a62);leaf(m-.025,.95,2.1,pvc,{panel:.85})
  stripes(z)}
 // 4. snack shop in white frames: ice cream, crisps, drinks (arches 10 to 13)
 {const a=S(8.86),z=S(12.6),q=[[a+.3,a+1.75],[a+1.9,a+2.9],[a+3.05,a+4.9],[a+5.05,z-.2]]
  shop(a,z,0xcfc3ab,q.map(([p,t],i)=>glassed(p,t,i===1?.02:.7,2.6)),{deep:4.2,room:{back:0x8d8371,side:0x776e5f,floor:0x7a6a5a,top:0xa49d8f}})
  q.forEach(([p,t],i)=>{if(i===1){win(glassed(p,t,2.14,2.6),{col:pvc});leaf(p+.5,1,2.14,pvc,{panel:.55,open:1.15});return}
   win(glassed(p,t,.7,2.6),{col:pvc,cols:t-p>1.6?[p+(t-p)/2]:[],rows:[2.14],sash:[[0,1]],sill:D0+.09})})
  // Shelves and counter in the room.
  for(let k=0;k<4;k++)F.box('wood',a+.3,z-.3,.5+k*.52,.53+k*.52,D0-4.2,D0-3.85,0x9d8a6c,'k')
  for(let k=0;k<4;k++)for(let i=0;i<28;i++){const u=a+.42+i*.245;if(u>z-.4)break;const c=[0xb5392c,0xd9a92e,0x3d7a45,0x2d5c9c,0xe4e0d3,0x8a4a7c,0xc96a2c][(i*3+k*5)%7];F.box('plaster',u-.09,u+.09,.53+k*.52,.53+k*.52+.17+.14*odd(i+k*17),D0-4.1,D0-3.9,c)}
  F.box('wood',a+3.1,z-.6,0,.98,D0-2.9,D0-2.4,0xb79d75);F.box('stone',a+3.05,z-.55,.98,1.02,D0-2.95,D0-2.35,0xe2ddd0,'')
  F.box('plaster',z-1.4,z-1.05,1.02,1.32,D0-2.8,D0-2.5,0x2a2d30);F.lamp(a+2.4,2.5,D0-1.6,1.2)
  F.box('litTube',a+.8,z-.8,2.72,2.76,D0-1.8,D0-1.7,0xf4f2ea,'');F.box('litTube',a+.8,z-.8,2.72,2.76,D0-3.3,D0-3.2,0xf4f2ea,'')
  iceChest(F,S(10.42),-1.88,{w:1.62,col:0xc0202a,label:'sladoled',draw(c,w,h){c.fillStyle='#c0202a';c.fillRect(0,0,w,h);c.strokeStyle='#fff';c.lineWidth=h*.055;c.beginPath();const X=w*.2,Y=h*.5,r=h*.2;c.moveTo(X,Y+r*1.45);c.bezierCurveTo(X-r*2.3,Y-r*.1,X-r*1.1,Y-r*1.6,X,Y-r*.45);c.bezierCurveTo(X+r*1.1,Y-r*1.6,X+r*2.3,Y-r*.1,X,Y+r*1.45);c.stroke();c.fillStyle='#fff';c.font='italic bold '+Math.round(h*.34)+'px Georgia';c.fillText('sladoled',w*.62,h*.52,w*.6)}})
  crisps(F,S(11.72),-2.05,{});crisps(F,S(12.22),-2.0,{w:.62,h:1.45,rows:4})
  // Toys and balls in a net basket.
  {const u=S(9.35),d=-2.06;for(let k=0;k<12;k++){const t=k*PI/6;F.tube('metal',[[u+.26*cos(t),.06,d+.26*sin(t)],[u+.3*cos(t),.72,d+.3*sin(t)]],.006,0x6f7577,4)}
   F.lathe('metal',u,d,[[.3,.71],[.31,.72],[.3,.73]],0x6f7577,{n:16});for(let k=0;k<9;k++){const t=k*2.4,r=.14*(k%3)/2+.04;F.lathe('plaster',u+r*cos(t),d+r*sin(t),[[0,.38+k*.045],[.08,.41+k*.045],[.11,.49+k*.045],[.08,.57+k*.045],[0,.6+k*.045]],[0xd8382e,0xf0c52e,0x2d63ab,0x3b8b4a,0xe7e4da][k%5],{n:10})}}
  // Blue and white awnings on both window halves (Street View 2025).
  for(const [p,t] of [[a+.25,a+3],[a+3,z-.15]]){const n=Math.round((t-p)/.25);for(let k=0;k<n;k++){const x=p+(t-p)*k/n,y=p+(t-p)*(k+1)/n,c=k%2?0xe9ebea:0x2c62a6
    F.poly('cloth',[[x,2.42,-1.28],[y,2.42,-1.28],[y,2.86,D0+.03],[x,2.86,D0+.03]],c);F.poly('cloth',[[y,2.42,-1.28],[x,2.42,-1.28],[x,2.86,D0+.03],[y,2.86,D0+.03]],0x8d97a2);F.poly('cloth',[[x,2.24+(k%2)*.02,-1.27],[y,2.24+(k%2)*.02,-1.27],[y,2.42,-1.28],[x,2.42,-1.28]],c);F.poly('cloth',[[y,2.24,-1.275],[x,2.24,-1.275],[x,2.42,-1.285],[y,2.42,-1.285]],0x8d97a2)}
   for(const u of [p+.06,t-.06])F.tube('metal',[[u,2.1,D0+.02],[u,2.42,-1.3]],.014,0xd5d8d7,6);F.tube('metal',[[p,2.42,-1.29],[t,2.42,-1.29]],.018,0xd5d8d7,8)}
  stripes(z)}
 // 5. boutique HAME: football shirts, dummies at the open door (arches 14 and 15)
 {const a=S(12.6),z=S(14.66),d=S(13.35)
  shop(a,z,0xc9ae8b,[glassed(a+.3,d-.55,.35,2.55),glassed(d-.5,d+.5,.02,2.55),glassed(d+.6,z-.25,.35,2.55)],{deep:4,room:{back:0x7d5a3e,side:0x6a5140,floor:0x59483b,top:0x8c8374}})
  for(const [p,q] of [[a+.3,d-.55],[d+.6,z-.25]])win(glassed(p,q,.35,2.55),{col:0xd8cdb9,cols:q-p>1.5?[(p+q)/2]:[],rows:[]})
  win(glassed(d-.5,d+.5,2.12,2.55),{col:0xd8cdb9});leaf(d,1,2.12,0xd8cdb9,{open:1.35})
  const shirts=[['#1b3f94','10','#f3c22a'],['#b5202b','9','#ffffff'],['#f1f0ea','7','#1a1a1a'],['#16181b','11','#e8e4d8'],['#1b3f94','8','#f3c22a'],['#7f1d33','6','#7cc1e4'],['#e9c62b','10','#1f6b3a'],['#2f7d4a','5','#ffffff']]
  let k=0;for(let u=a+.65;u<d-.75;u+=.62){jersey(F,u,2.38,D0-.42,{col:shirts[k%8][0],num:shirts[k%8][1],fg:shirts[k%8][2]});k++}
  for(let u=d+.98;u<z-.4;u+=.64){jersey(F,u,2.38,D0-.42,{col:shirts[k%8][0],num:shirts[k%8][1],fg:shirts[k%8][2]});jersey(F,u,1.45,D0-.5,{col:shirts[(k+3)%8][0],num:shirts[(k+3)%8][1],fg:shirts[(k+3)%8][2]});k++}
  F.tube('metal',[[a+.3,2.48,D0-.43],[z-.3,2.48,D0-.43]],.01,0xb7bbba,6);F.box('wood',a+.3,z-.3,.28,.34,D0-.9,D0-.14,0xa88157,'')
  // Bench with orange seats and pictures at the back wall.
  F.box('wood',a+.4,z-.5,.4,.48,D0-3.95,D0-3.5,0xc56a26,'');for(let i=0;i<4;i++)F.box('plaster',a+.6+i*.95,a+1.25+i*.95,1.35,2.1,D0-4.0,D0-3.95,[0xd7c8a5,0x2f4c6d,0xb5b0a3,0x7e2b2a][i])
  dummy(F,S(14.35),-2.02,{coat:'long',a:.25});dummy(F,S(13.12),-2.06,{coat:'jersey',col:0x1b3f94,a:-.2});F.lamp(d,2.5,D0-1.3,1.1);F.box('litTube',a+.5,z-.5,2.74,2.77,D0-1.6,D0-1.52,0xf6f1e4,'')
  stripes(z)}
 // 6. A & M, white shop front with a pink script (arches 16 and 17)
 {const a=S(14.66),z=S(16.62),d=a+3.1
  shop(a,z,0xe9e4da,[glassed(a+.3,d-.55,.3,2.6),glassed(d-.5,d+.42,.02,2.6)],{deep:3.6,room:{back:0xb0a69a,side:0x9b9288,floor:0x857a6f,top:0xc0b9ad}})
  win(glassed(a+.3,d-.55,.3,2.6),{col:0xf0f0ed,cols:[a+1.4],rows:[]});win(glassed(d-.5,d+.42,2.14,2.6),{col:0xf0f0ed});leaf(d-.04,.92,2.14,0xf0f0ed,{panel:.3})
  F.text('A & M',a+1.5,a+2.45,1.35,1.95,D0-.055,{font:"italic bold {}px 'Brush Script MT','Segoe Script',cursive",fg:'#c32a86',px:128})
  F.box('wood',a+.3,d-.6,.22,.3,D0-1.1,D0-.13,0xe8e4da,'')
  dummy(F,a+.75,D0-.62,{coat:'shirt',col:0xf2f0ea,h:.3});dummy(F,a+1.75,D0-.66,{coat:'dress',col:0xd9c8c4,h:.3,a:.3});salonChair(F,a+1.2,D0-2.3,{a:PI*.9});salonChair(F,a+2.4,D0-2.3,{a:PI*1.1})
  F.rect('metal',a+.6,a+2.9,1.0,2.2,D0-3.7,0xcfdadd);F.lamp(a+1.7,2.5,D0-1.2,1.1);F.box('litTube',a+.4,z-.4,2.74,2.77,D0-1.5,D0-1.42,0xf6f3ec,'')
  stripes(z)}
 // 7. TR HANI, greengrocer (arches 18 to 20): white windows, chest, stands under two green parasols
 {const a=S(16.62),z=last+.35,q=[[a+.3,a+1.9],[a+2.05,a+3.0],[a+3.15,z-.15]]
  shop(a,z,0xc6bda9,q.map(([p,t],i)=>glassed(p,t,i===1?.02:.75,2.5)),{deep:3.2,room:{back:0x6d6656,side:0x5d574b,floor:0x55493f,top:0x8a8579}})
  q.forEach(([p,t],i)=>{if(i===1){win(glassed(p,t,2.12,2.5),{col:pvc});leaf(p+.475,.95,2.12,pvc,{panel:.5,open:1.25});return}win(glassed(p,t,.75,2.5),{col:pvc,cols:t-p>1.2?[(p+t)/2]:[],sash:[[0,0]],sill:D0+.08})})
  for(let k=0;k<3;k++){F.box('wood',a+.3,z-.3,.55+k*.55,.58+k*.55,D0-3.2,D0-2.8,0x8d7a5e,'k');for(let i=0;i<14;i++)crate(F,a+.62+i*.6,.58+k*.55,D0-3.0,['potato','onion','apple','lemon','tomato','green'][(i+k*2)%6],{w:.5,e:.3,t:.12,seed:i+k*5}),i>4&&(i=99)}
  iceChest(F,a+3.75,-1.82,{w:1.35,col:0x1f49a0,band:0xe8ecef,label:'LEDO',draw(c,w,h){c.fillStyle='#1f49a0';c.fillRect(0,0,w,h);c.fillStyle='#fff';c.beginPath();c.ellipse(w*.5,h*.5,w*.27,h*.36,-.12,0,7);c.fill();c.fillStyle='#d3202c';c.beginPath();c.ellipse(w*.5,h*.5,w*.24,h*.3,-.12,0,7);c.fill();c.fillStyle='#fff';c.font='italic bold '+Math.round(h*.34)+'px Arial';c.fillText('Ledo',w*.5,h*.52)}})
  const g=S(17.55),y=down(g,2)
  parasol(F.turn(0,0,0,y),g+.55,1.75,{w:2.9,a:.06});parasol(F.turn(0,0,0,y),g-1.75,1.95,{w:2.6,h:2.02,a:-.12})
  fruitStand(F.turn(0,0,0,y),g+.35,1.25,{n:4,a:.05});fruitStand(F.turn(0,0,0,y),g-1.9,1.35,{n:3,a:-.1,kinds:['potato','cabbage','onion','melon','pepper','tomato','lemon','apple','plum']})
  for(const [u,d,k] of [[g+1.95,1.15,'orange'],[g+1.95,.75,'apple'],[g-.65,1.05,'cabbage'],[g+1.4,2.3,'melon']])crate(F.turn(0,0,0,y),u,.0,d,k,{seed:u*7});crate(F.turn(0,0,0,y),g+1.95,.18,1.15,'lemon',{seed:3})
  box(F,'plaster',last-.32,.0,-.42,.42,.3,.32,0x2f62a8);box(F,'wood',last-.32,.3,-.42,.44,.52,.3,0xb39468)}

 // ---- the bent end: last arch with two drinks fridges, wall with graffiti ----------------------------------------
 const eb=-1.12
 E.poly('plaster',[[-1.4,-.01,eb],[wallAt,-.01,eb],[wallAt,h1-.03,eb],[-1.4,h1-.03,eb]],0x24372f)
 E.poly('plaster',[[wallAt,-.62,eb],[wallAt,-.62,.24],[wallAt,h1,.24],[wallAt,h1,eb]].reverse(),0x9b958b)
 fridge(E,.68,-.72,{w:.7,e:.62,head:'',col:0x9ea4a4});fridge(E,1.42,-.72,{w:.7,e:.62,col:0x9ea4a4,goods:[0x2f7d43,0x2c8a56,0xd7dde0,0x3d6fb2,0xc9402e]})
 E.text('KISELJAK',.12,1.86,2.12,2.72,-.36,{key:'lunette',px:140,draw(c,w,h){c.fillStyle='#17201d';c.beginPath();c.moveTo(0,h);c.ellipse(w/2,h,w/2,h*.97,0,PI,0);c.fill();c.fillStyle='#5c6a63';c.font='bold '+Math.round(h*.34)+'px Arial';c.fillText('KISELJAK',w/2,h*.62,w*.8)}})
 // Green panel with the bottle, standing against the wall beside the arch.
 {const u=wallAt+.42;E.box('metal',u-.42,u+.42,-.12,2.1,.24,.31,0x1c4a34,'k')
  E.text('boca',u-.4,u+.4,-.1,2.08,.313,{key:'bottle',px:340,draw(c,w,h){const g=c.createLinearGradient?.(0,0,0,h);if(g){g.addColorStop(0,'#1d5239');g.addColorStop(1,'#0f2f22')}c.fillStyle=g||'#1a4632';c.fillRect(0,0,w,h);c.fillStyle='#39a845';c.beginPath();c.moveTo(w*.45,h*.36);c.lineTo(w*.55,h*.36);c.bezierCurveTo(w*.56,h*.5,w*.74,h*.52,w*.74,h*.66);c.lineTo(w*.72,h*.9);c.lineTo(w*.28,h*.9);c.lineTo(w*.26,h*.66);c.bezierCurveTo(w*.26,h*.52,w*.44,h*.5,w*.45,h*.36);c.fill();c.fillStyle='#e6e9e4';c.beginPath();c.ellipse(w*.5,h*.78,w*.3,h*.06,0,0,7);c.fill();c.fillStyle='#c4326e';c.font='bold '+Math.round(w*.13)+'px Arial';c.fillText('kiseljak',w*.5,h*.782);c.fillStyle='#e6e9e4';c.font=Math.round(w*.1)+'px Arial';c.fillText('Prirodna mineralna voda',w*.5,h*.16,w*.86)}})}
 E.poly('plaster',[[wallAt,-.62,.24],[endLong,-.62,.24],[endLong,h1,.24],[wallAt,h1,.24]],0x9c9891)
 E.box('metal',endLong-.06,endLong,-.62,h1,-.3,.3,0x24282a,'')
 // Rear and south side of the end part.
 F.poly('plaster',[[last+endLong*cos(bend)+.35,-.62,-endLong*sin(bend)-.2],[last+endLong*cos(bend)+.35,-.62,rear-.9],[last+endLong*cos(bend)+.35,3.12,rear-.9],[last+endLong*cos(bend)+.35,3.3,-endLong*sin(bend)-.2]],0xaea48f)
 F.poly('plaster',[[last+endLong*cos(bend)+.35,-.62,rear-.9],[last,-.62,rear],[last,3.13,rear],[last+endLong*cos(bend)+.35,3.13,rear-.9]],0xb9ae98)

 // ---- signs ----------------------------------------------------------------------------------------------------------
 // HAME: black box, light green letters. The photograph beside it is drawn as a plain silhouette.
 {const a=S(12.62),z=S(13.68);F.box('metal',a,z,p0-.02,4.16,.34,.5,0x141617)
  F.text('HAME',a+.04,z-.04,p0+.01,4.13,.504,{px:256,glow:true,key:'hame',draw(c,w,h){c.fillStyle='#111314';c.fillRect(0,0,w,h);c.fillStyle='#8df08d';c.font='bold '+Math.round(h*.19)+'px Georgia';c.fillText('· boutique ·',w*.5,h*.2,w*.8);c.fillStyle='#37e06a';c.font='bold '+Math.round(h*.56)+"px 'Arial Narrow',Arial";c.fillText('HAME',w*.5,h*.65,w*.86)}})
  const u=S(13.72),v=S(14.05);F.text('foto',u,v,p0,4.24,.462,{px:256,key:'portrait',draw(c,w,h){c.fillStyle='#e6e3db';c.fillRect(0,0,w,h);c.fillStyle='#2a2828';c.beginPath();c.ellipse(w*.5,h*.38,w*.34,h*.27,0,0,7);c.fill();c.fillRect(w*.17,h*.38,w*.18,h*.45);c.fillStyle='#d2c9bd';c.beginPath();c.ellipse(w*.56,h*.41,w*.21,h*.18,0,0,7);c.fill();c.fillRect(w*.46,h*.55,w*.18,h*.16);c.fillStyle='#3a3636';c.beginPath();c.ellipse(w*.52,h*1.0,w*.5,h*.32,0,0,7);c.fill()}})}
 // Kiseljak TR HANI on two brackets, standing off the facade.
 {const a=S(16.72),z=S(17.62);F.box('metal',a,z,3.25,4.12,.66,.78,0x0f5a45,'');for(const u of [a+.2,z-.2])for(const h of [3.4,3.95])F.box('metal',u-.02,u+.02,h,h+.04,.3,.66,0x3b3f40)
  for(const [d,s] of [[.783,1],[.657,-1]]){const P=s>0?F:F.turn(0,0,PI),u0=s>0?a:-z,u1=s>0?z:-a
   P.text('kis',u0+.02,u1-.02,3.27,4.1,s*d,{px:256,glow:true,key:'kis',draw(c,w,h){c.fillStyle='#0f6b4f';c.fillRect(0,0,w,h);c.fillStyle='#d8e6df';c.font=Math.round(h*.09)+'px Arial';c.fillText('Prirodna mineralna voda',w*.5,h*.12,w*.7);c.lineWidth=h*.05;c.strokeStyle='#f3f1ee';c.font='bold '+Math.round(h*.34)+'px Arial';c.strokeText('kiseljak',w*.5,h*.35,w*.86);c.fillStyle='#b3225f';c.fillText('kiseljak',w*.5,h*.35,w*.86);c.fillStyle='#d8e6df';c.beginPath();c.arc(w*.5,h*.64,h*.08,0,7);c.fill();c.fillRect(0,h*.79,w,h*.21);c.fillStyle='#0f4a39';c.font='bold '+Math.round(h*.14)+'px Arial';c.fillText('TR HANI',w*.5,h*.9)}})}}
 // Round metal ring without a sign face, green cap, terracotta foot (film second 109).
 {const u=S(9.62),d=.62,c=0xc4723d,y=3.98,n=26
  for(let k=0;k<n;k++){const a=k*2*PI/n,e=(k+1)*2*PI/n;F.bar('metal',[u+.44*cos(a),y+.44*sin(a),d],[u+.44*cos(e),y+.44*sin(e),d],.1,.05,sin((a+e)/2)>.72?0x567a4a:c)}
  for(const [a,e] of [[.5,3.6],[2.2,5.3]])F.tube('metal',[[u+.42*cos(a),y+.42*sin(a),d],[u+.42*cos(e),y+.42*sin(e),d]],.012,0x7b4a2c,6)
  F.tube('metal',[[u+.42*cos(4),y+.42*sin(4),d],[u,y,d],[u+.42*cos(.9),y+.42*sin(.9),d]],.012,0x7b4a2c,6)
  F.box('metal',u-.5,u+.5,3.2,3.5,.56,.7,0x9b7a68,'');for(const s of [-1,1])F.box('metal',u+s*.36-.02,u+s*.36+.02,3.5,3.62,.6,.64,c);for(const s of [-1,1])F.box('metal',u+s*.4-.02,u+s*.4+.02,3.3,3.34,.3,.58,0x55504a)}
 // Writing by hand on the paired columns, as in the film.
 for(const [u,t] of [[column(13),'MAKO'],[column(15),'VABB']])[...t].forEach((k,i)=>F.text(k,u-.055,u+.055,1.0-i*.17,1.15-i*.17,.156,{fg:'#23211f',px:40,font:'italic bold {}px Arial'}))

 // ---- things at the kerb side of the pavement --------------------------------------------------------------------
 const street=(u,d)=>F.turn(0,0,0,down(u,d))
 aboard(street(S(9.9),1.25),S(9.9),1.25,['SLADOLED','kokice','sokovi','kafa 1 KM'],{a:.5})
 {const u=S(14.9),d=1.1,P=street(u,d);P.lathe('stone',u,d,[[0,0],[.2,0],[.27,.42],[.29,.44],[.29,.5],[.25,.5],[.24,.44],[0,.44]],0x9f9889,{n:16});(D.arcadeBeds??=[]).push([1,...((q)=>[q[0],paved(...q)+.5,q[1]])(world(u,d)),.8,3])}
 {const u=S(12.0),d=1.05,P=street(u,d);P.lathe('stone',u,d,[[0,0],[.2,0],[.27,.42],[.29,.44],[.29,.5],[.25,.5],[.24,.44],[0,.44]],0x9f9889,{n:16});D.arcadeBeds.push([0,...((q)=>[q[0],paved(...q)+.5,q[1]])(world(u,d)),.75,5])}

 const root=b.finish()
 // ---- collision: the row of the map gives way to what stands here ------------------------------------------------
 D.blocks=D.blocks.filter(([,id])=>id!==238961850)
 const quad=(u0,u1,d0,d1)=>[[u0,d0],[u1,d0],[u1,d1],[u0,d1]].map(q=>world(...q)),add=(p,name)=>{p.prop=name;D.blocks.push([p,'arches-'+name+'-'+D.blocks.length])}
 const tip=endWorld(endLong,.2),tipBack=world(last+endLong*cos(bend)+.35,rear-.9)
 D.blocks.push([[world(porch,rear),world(last,rear),tipBack,tip,endWorld(-.6,eb),world(last-.5,back),world(porch,back)],238961850])
 for(let i=0;i<20;i++)for(const u of pairs.includes(i)?[column(i),column(i,true)]:[column(i)])add(quad(u-.17,u+.17,-.17,.17),'column')
 add(quad(column(0)+.1,porch-.1,back-.1,back+.1),'fence')
 add([endWorld(.3,-1.1),endWorld(1.8,-1.1),endWorld(1.8,-.38),endWorld(.3,-.38)],'fridge')
 for(const [u,d,w,e] of [[S(10.42),-1.88,1.62,.66],[S(11.72),-2.05,.78,.4],[S(12.22),-2,.62,.4],[S(16.62)+3.75,-1.82,1.35,.66],[S(17.55)+.35,1.25,2.4,1.25],[S(17.55)-1.9,1.35,1.8,1.25],[S(14.35),-2.02,.4,.35],[S(13.12),-2.06,.4,.35],[S(9.35),-2.06,.6,.6],[S(9.9),1.25,.5,.5],[S(14.9),1.1,.56,.56],[S(12),1.05,.56,.56]])add(quad(u-w/2,u+w/2,d-e/2,d+e/2),'goods')
 // Level of the raised floor for people on foot, null outside.
 const height=(x,z)=>{
  const [u,d]=local(x,z);if(u<-.1||u>last+endLong||d<-3.3||d>.78)return null
  const v=u-last,p=v*cos(bend)-d*sin(bend),q=v*sin(bend)+d*cos(bend)
  if(u>last-.2&&(q>.42||q<eb))return null
  if(d>.42)return [1.5,4.5,8.5,10.5,13.5,15.5,17.5].some(k=>Math.abs(u-S(k))<.86)?(Y-ground(x,z)+.16)/2:null
  return Y-ground(x,z)
 }
 return {root,height,Y}
}
