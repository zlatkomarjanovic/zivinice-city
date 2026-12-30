// North side of the Sebilj court and the low row along the promenade: way
// 198669877. Two storeys under pitched roofs, not the four of the old mesh.
// Bays, gables and roofs are solved from Walk01 597 to 620 s and Drone01 178
// and 182 s, see boulevard-notes.md.
import {builder} from './centre-build.js'
// The old mesh closed its flat roof 12.5 m above the pavement.
export const storeysBefore=4
const white=0xe9e7e2,wall=0xe6dfd2,green=0x303c2a,brown=0x443d3a,dark=0x211e1c,black=0x1b1918
const cloth=[0x8f4a44,0xd9cdb0,0x5d6f7c,0x2c2f36,0xb9b3a8,0x7a3140,0x39495c]
export function courtNorth(city){
 const b=builder(city,'Bulevar · sjeverna strana dvorišta')
 const {poly,beam,pipe,roof,front,point,base}=b
 let seed=41
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function shelf(F,u0,u1,h,d){
  for(const y of [.35,.8,1.25,1.7]){
   F.box('room',u0,u1,h+y-.03,h+y,d-.17,d+.17,0x8a7a63,'ku')
   for(let u=u0+.04;u<u1-.22;u+=.3)F.box('room',u,u+.23,h+y,h+y+.1+rnd()*.2,d-.12,d+.12,cloth[Math.floor(rnd()*7)],'ku')
  }
 }
 // Glazed bay under a steep gable. The white band around the glass is a
 // clipped arch: upright, sloping, short level piece at the top.
 function gable(F,c,w,{low=2.72,sill=3.35,knee=5,head=6.5,apex=8.4,eave=5.15,out=.35,back=4.3,mat='shingle',col=green,paint=wall,flat=.44,lean=1.25}={}){
  const e=w/2-.13,at=(u,h,d)=>F.at(c+u,h,d)
  F.box('plaster',c-w/2,c+w/2,low,sill,-.1,out,paint,'k')
  const pane=[[-e,sill],[e,sill],[e,knee],[flat,head],[-flat,head],[-e,knee]]
  poly('film',pane.map(([u,h])=>at(u,h,out-.2)),0x20282c)
  const wide=h=>h<knee?e:e-(e-flat)*(h-knee)/(head-knee)
  const n=w>4?[-2.1,-1.4,-.7,.7,1.4,2.1]:[-e*.36,e*.36]
  for(const u of n)beam('metal',at(u,sill,out-.17),at(u,Math.abs(u)<flat?head:knee+(e-Math.abs(u))/(e-flat)*(head-knee),out-.17),.055,.05,white)
  for(const h of [sill+.55,sill+1.2,knee,knee+.75])beam('metal',at(-wide(h),h,out-.17),at(wide(h),h,out-.17),.05,.055,white)
  // Band and the cheeks that carry it.
  const o=[[-e-.02,sill-.05],[-e-.02,knee+.05],[-flat-.05,head+.12],[flat+.05,head+.12],[e+.02,knee+.05],[e+.02,sill-.05]]
  for(let i=1;i<o.length;i++)beam('plaster',at(...o[i-1],out),at(...o[i],out),i===3?.44:.42,i%4===1?.2:.26,white)
  for(const k of [-1,1])poly('plaster',(k<0?[[-.1,0],[out-.1,0],[out-.1,1],[-.1,1]]:[[out-.1,0],[-.1,0],[-.1,1],[out-.1,1]]).map(([d,t])=>at(k*w/2,low+(knee-low)*t,d)),paint)
  // Roof of the bay: a small hipped sheet leans back from the level piece of
  // the band, two steep flanks run from there into the main pitch.
  const r=w/2+.24,v=out+.3,K=[flat+.12,head+.1,v],tip=[0,apex,-lean]
  const sheet=(m,p,c)=>{poly(m,p.map(q=>at(...q)),c);poly('plaster',p.map(([u,h,d])=>at(u,h-.1,d)).reverse(),0x4c4038)}
  sheet(mat==='tiles'?'rib':mat,[[-K[0],K[1],v],K,tip],mat==='tiles'?0x6f625b:col)
  for(const k of [-1,1])for(const t of [[K,[r,eave,v],[r,eave,-.35]],[K,[r,eave,-.35],[0,apex,-back]],[K,[0,apex,-back],tip]]){
   const p=t.map(([u,h,d])=>[k*u,h,d]);sheet(mat,k>0?p:p.reverse(),col)
  }
  for(const k of [-1,1]){
   beam('metal',at(k*K[0],K[1]-.03,v),at(k*r,eave-.03,v),.07,.12,dark)
   beam('metal',at(k*r,eave-.03,v),at(k*r,eave-.03,-.35),.09,.1,dark)
   beam('metal',at(k*K[0],K[1]+.02,v),at(...tip),.12,.07,mat==='tiles'?0x4b3d36:0x3a4733)
   // The inner corner comes first, so the fan of triangles stays inside.
   poly('plaster',(([a,b,c,d])=>k>0?[a,b,c,d]:[a,d,c,b])([[e,knee],[r,eave],[flat,head],[flat,knee]].map(([u,h])=>at(k*u,h,out-.21))),paint)
  }
  beam('metal',at(-K[0],K[1]-.03,v),at(K[0],K[1]-.03,v),.07,.12,dark)
  b.cap(at(...tip),at(0,apex,-back),mat==='tiles'?0x4b3d36:0x3a4733,.2)
 }
 function roofWindow(A,B,k,u,w=.62,l=.95){
  // A, B: eave and ridge point of the pitch at the left end, u along it.
  const n=k(u),d=B.map((v,i)=>v-A[i]),L=Math.hypot(...d),t=d.map(v=>v/L)
  const p=(x,y,z)=>n(x,y,z)
  const q=[p(-w/2,-l/2,.1),p(w/2,-l/2,.1),p(w/2,l/2,.1),p(-w/2,l/2,.1)]
  poly('film',q,0x5d6c76)
  for(let i=0;i<4;i++)beam('metal',q[i],q[(i+1)%4],.09,.13,0x4a4744)
  return t
 }
 // Ground floor towards a yard: splashed render, barred store windows, sheet and glazed
 // doors, a small canopy, a cooler, a meter box, cables and the downpipe.
 function yardFloor(G,a,c,h0,h1,col,holes,k){
  G.wall('plaster',[[a,h0],[c,h0],[c,h1],[a,h1]],0,col,holes,.14)
  G.rect('plaster',a,c,h0,.12,.012,0x6f685f,{holes:holes.filter(q=>q.h0<.1).map(q=>[[q.u0-.01,h0+.01],[q.u1+.01,h0+.01],[q.u1+.01,.115],[q.u0-.01,.115]].map(([u,h])=>G.at(u,h,.012)))})
  G.box('plaster',a,c,h1-.07,h1+.02,0,.05,0xb7b0a4,'k')
  holes.forEach((q,n)=>{
   const m=(q.u0+q.u1)/2,door=q.h0<.1
   if(door&&(n+k)%2===0){
    // steel door: leaf, frame, handle, a vent slit
    const leaf=[0x6c7378,0xd9d6cd,0x5a3c2b,0x44584b][(n+k)%4===0?k%4:(k+1)%4]
    G.rect('metal',q.u0,q.u1,q.h0,q.h1,-.09,leaf)
    for(const [x0,x1,y0,y1] of [[q.u0,q.u0+.06,q.h0,q.h1],[q.u1-.06,q.u1,q.h0,q.h1],[q.u0,q.u1,q.h1-.06,q.h1]])G.box('metal',x0,x1,y0,y1,-.09,-.03,0x8f8d86,'k')
    G.box('metal',q.u1-.2,q.u1-.08,.82,.86,-.09,-.03,0x26282a);G.rect('film',m-.22,m+.22,1.55,1.66,-.085,0x1b1d1f)
   }else if(door)G.window(q,{d:-.06,f:.075,col:0xe6e4dd,rows:[.72],shade:0x3b444a})
   else{
    G.window(q,{d:-.08,f:.05,col:(k+n)%3?0xe4e2db:0x6b4a35,cols:q.u1-q.u0>1.6?[m]:[],sill:.08,shade:0x2c363c})
    for(let u=q.u0+.12;u<q.u1-.05;u+=.14)G.bar('metal',[u,q.h0+.02,.03],[u,q.h1-.02,.03],.014,.014,0x3b3d3f,'ab')
    for(const h of [q.h0+.12,q.h1-.12])G.bar('metal',[q.u0,h,.03],[q.u1,h,.03],.02,.02,0x3b3d3f)
   }
   if(door&&(n+k)%3!==1){
    G.box('rib',q.u0-.25,q.u1+.25,q.h1+.2,q.h1+.25,0,.85,[0x59656d,0x7b2f2b,0x51604f][k%3])
    for(const e of [q.u0-.15,q.u1+.15])G.bar('metal',[e,q.h1-.25,.02],[e,q.h1+.2,.78],.03,.03,0x4a4d50)
   }
  })
  const u=c-.75
  G.box('metal',u-.4,u+.4,2.02,2.55,.12,.4,0xdad9d2);G.rect('film',u-.3,u+.12,2.08,2.49,.402,0x3c4143)
  for(const e of [-.28,.28])G.box('metal',u+e-.02,u+e+.02,1.97,2.02,0,.4,0x6d7072,'k')
  G.box('metal',a+.35,a+.8,1.1,1.7,0,.13,0xb9bab4,'k')
  G.bar('metal',[a+.58,1.7,.02],[a+.58,h1+.5,.02],.03,.03,0x2e2f30);G.bar('metal',[a+.1,h1-.16,.03],[c-.1,h1-.22,.03],.02,.02,0x2e2f30)
 }
 // --- Court side ------------------------------------------------------
 const y=base(51,-36),F=front(51,-58.4,1,0,y),U=v=>v+58.4,Q=(s,v,h)=>point(s,v,y+h)
 const eave=5.92,ridge=9.9,E=51.6,R=44.6,B=37.8,slope=(ridge-eave)/(E-R)
 const fields=[
  {a:-58.4,b:-53.05,paint:0xe2dccf,wins:[{u0:U(-57.1),u1:U(-54.3),h0:3.55,h1:5.1,n:3}]},
  {a:-50.25,b:-45.9,paint:0xe8e3d8,wins:[-49.67,-48.83,-47.2,-46.33].map(arch)},
  {a:-43.3,b:-38.85,paint:0xe9e6dd,wins:[-42.85,-41.99,-40.39,-39.49].map(arch)},
  {a:-32.95,b:-28.85,paint:0xe6e0d6,wins:[-32.45,-30.28,-29.45].map(arch)},
  {a:-26.45,b:-22,paint:0xeae2cd,wins:[{u0:U(-26),u1:U(-24.75),h0:3.6,h1:5.2,n:2},{u0:U(-23.6),u1:U(-22.3),h0:3.6,h1:5.2,n:2}]}
 ]
 function arch(v){return {u0:U(v)-.31,u1:U(v)+.31,h0:3.7,h1:5.02,arch:.31}}
 fields.forEach((f,i)=>{
  const u0=U(f.a),u1=U(f.b)
  F.wall('plaster',[[u0,2.72],[u1,2.72],[u1,eave+.05],[u0,eave+.05]],0,f.paint,f.wins,.17)
  for(const q of f.wins){
   const w=(q.u1-q.u0)/(q.n||1),cols=[];for(let k=1;k<(q.n||1);k++)cols.push(q.u0+k*w)
   F.window(q,{d:-.1,f:q.arch?.05:.065,col:q.arch?0x4a3a30:white,cols,rows:q.arch?[4.45]:[q.h0+.95],sill:.09})
  }
  // Shops stand 80 cm behind the upper floor.
  const m=(u0+u1)/2,l=(u1-u0-.5)/3,g=[]
  for(let k=0;k<3;k++)g.push({u0:u0+.2+k*(l+.05),u1:u0+.2+k*(l+.05)+l,h0:k===i%3?.06:.45,h1:2.35,door:k===i%3})
  F.wall('plaster',[[u0-1,-.7],[u1+1,-.7],[u1+1,2.72],[u0-1,2.72]],-.8,[0x77706a,0x8a8279,0x6b6763,0x9c968b,0xa69f92][i],g,.12)
  for(const q of g)F.window(q,{d:-.88,f:.055,col:i===2?0x3a3a3c:white,rows:[2],cols:q.door?[]:[(q.u0+q.u1)/2],glass:'glass',shade:0xffffff,sash:q.door?[[0,0]]:[]})
  F.room(u0+.1,u1-.1,.03,2.5,-1,2.6);F.lamp(m,2.3,-1.4);shelf(F,u0+.4,m-.2,.05,-1.9);shelf(F,m+.4,u1-.4,.05,-2.6)
  F.box('metal',u0,u1,eave-.1,eave+.02,.02,.62,0x3c3632,'k')
 })
 F.slab('plaster',0,U(-13.5),-.8,0,2.72,0x9b958b,true)
 for(const v of [-58.2,-53.05,-50.25,-45.9,-43.3,-38.85,-32.95,-28.85,-26.45,-22])
  F.box('plaster',U(v)-.16,U(v)+.16,-.6,2.72,-.45,0,0xb9b2a6,'kt')
 // Signs that can be read in the film. Others stay plain plates.
 F.box('metal',U(-26.4),U(-22.05),2.74,3.24,0,.07,0x2a2326,'k')
 F.text('KARMA',U(-24.6),U(-22.7),2.8,3.18,.078,{fg:'#f2e9e6'})
 F.box('metal',U(-32.9),U(-28.9),2.84,3.32,0,.07,0x2b2733,'k')
 F.text('FRIZERSKI SALON',U(-32.6),U(-29.3),2.9,3.26,.078,{fg:'#efe9ee'})
 F.box('metal',U(-32.9),U(-28.9),2.18,2.78,-.04,.09,0x1f2f63,'k')
 F.text('KNJIŽARA',U(-32.3),U(-29.6),2.25,2.7,.098,{fg:'#f4f4f6'})
 F.box('metal',U(-43),U(-39.2),2.68,3.24,0,.06,0xe9e9e6,'k')
 F.text('MAX',U(-41.9),U(-41),2.76,3.14,.068,{fg:'#23262b',font:'900 {}px Arial'})
 F.text('COM',U(-41),U(-40),2.76,3.14,.068,{fg:'#1f86c4',font:'900 {}px Arial'})
 F.box('metal',U(-49.9),U(-46.3),2.76,3.12,0,.05,0xd6d3cc,'k')
 F.box('metal',U(-41.9),U(-40.7),3.42,3.66,0,.04,0xb9484a,'k')
 // Glazed gables between the houses.
 gable(F,U(-51.65),2.7,{})
 gable(F,U(-44.6),2.55,{})
 gable(F,U(-27.65),2.4,{})
 gable(F,U(-20.7),2.6,{mat:'tiles',col:brown})
 gable(F,U(-35.9),5.8,{mat:'tiles',col:brown,apex:9.05,eave:5.3,sill:3.5,knee:5.5,head:6.5,flat:1.95,back:5.6,out:.4,lean:1.7})
 F.box('plaster',U(-36.4),U(-35.4),3.45,6.4,.1,.42,white,'k')
 F.box('metal',U(-38.4),U(-36.6),2.8,3.2,.4,.45,0xf0eeea,'k')
 F.text('NJEMAČKI JEZIK',U(-38.3),U(-36.7),2.86,3.14,.458,{fg:'#b02a30'})
 for(const v of [-51.65,-44.6,-35.9,-27.65,-20.7]){
  const w=v===-35.9?2.6:1.05,q={u0:U(v)-w,u1:U(v)+w,h0:.08,h1:2.4}
  F.wall('plaster',[[q.u0-.35,-.7],[q.u1+.35,-.7],[q.u1+.35,2.72],[q.u0-.35,2.72]],-.79,0x6e6862,[q],.1)
  F.window(q,{d:-.86,f:.06,col:0x4d4640,cols:w>2?[U(v)-1.3,U(v),U(v)+1.3]:[U(v)],rows:[2]})
 }
 // Outside stair to the school under the wide gable.
 for(let i=0;i<9;i++)F.box('stone',U(-34.6)+i*.24,U(-34.6)+(i+1)*.24,-.3,.17+i*.17,-.78,.2,0xb3ada2,'k')
 // Downpipes in the joints, gutters above are part of the fields.
 for(const v of [-53.1,-50.2,-45.85,-43.35,-38.9,-32.9,-28.9,-26.4,-22.05])
  pipe('metal',[[eave-.08,.5],[eave-.3,.42],[5.2,.07],[.1,.07]].map(([h,d])=>F.at(U(v),h,d)),.05,dark)
 // Main roof. Each house has its own covering, joints lie over the walls.
 const spans=[[-58.95,-43.95,'shingle',green],[-43.95,-38.7,'tiles',brown],[-38.7,-33,'tiles',0x5a5049],[-33,-22,'shingle',green]]
 const bays=[[-51.65,2.7],[-44.6,2.55],[-35.9,5.8],[-27.65,2.4],[-20.7,2.6]]
 spans.forEach(([a,c,mat,col],i)=>{
  const r0=i?a:-54.6
  // The eave stops at the glazed bays, whose own roofs close the notch.
  const cut=[a],low=1.35
  for(const [m,w] of bays)if(m-w/2<c-.2&&m+w/2>a+.2)cut.push(Math.max(a,m-w/2),Math.min(c,m+w/2))
  cut.push(c)
  const top=E-low,hi=eave+low*slope,edge=()=>i?a:a+(-54.6-a)*low/(E-R)
  roof(mat,[Q(top,edge(),hi),Q(top,c,hi),Q(R,c,ridge),Q(R,r0,ridge)],col,{edge:dark})
  for(let k=0;k<cut.length;k+=2)if(cut[k+1]-cut[k]>.05)roof(mat,[Q(E,cut[k],eave),Q(E,cut[k+1],eave),Q(top,cut[k+1],hi),Q(top,k?cut[k]:edge(),hi)],col,{edge:dark})
  roof(mat,[Q(B,c,6),Q(B,a,6),Q(R,r0,ridge),Q(R,c,ridge)],col,{edge:dark})
  b.cap(Q(R,r0,ridge+.03),Q(R,c,ridge+.03),mat==='tiles'?0x4b3d36:0x3a4733)
 })
 roof('shingle',[Q(B,-58.95,6),Q(E,-58.95,eave),Q(R,-54.6,ridge)],green,{edge:dark})
 // Raised green boxes with a dark slot of windows under their eaves.
 function raised(a,c,r0,r1,top){
  const s=48.6,h=8.3,under=k=>eave+(E-k)*slope
  for(const v of [a+.35,c-.35]){
   const q=[Q(s-.35,v,under(s-.35)-.1),Q(R-1.6,v,under(s-.35)-.1),Q(R-1.6,v,h),Q(45,v,top-.12),Q(s-.35,v,h)]
   poly('shingle',v>(a+c)/2?q:q.reverse(),0x39452f)
  }
  const G=front(s-.35,a+.35,1,0,y),w=c-a-.7
  G.rect('film',0,w,under(s-.35)-.05,h+.05,0,0x20262a)
  for(let k=0;k<=3;k++)G.box('wood',k*w/3-(k===3?.09:k?.045:0),k*w/3+(k===3?0:k?.045:.09),under(s-.35)-.05,h+.05,0,.05,0x4a3a2c,'k')
  roof('shingle',[Q(s,a,h),Q(s,c,h),Q(45,r1,top),Q(45,r0,top)],green,{edge:0x2c3527,thick:.14})
  roof('shingle',[Q(R-1.9,c,h),Q(R-1.9,a,h),Q(45,r0,top),Q(45,r1,top)],green,{edge:0x2c3527,thick:.14})
  if(r0>a+.3)roof('shingle',[Q(R-1.9,a,h),Q(s,a,h),Q(45,r0,top)],green,{edge:0x2c3527,thick:.14})
 }
 raised(-55.6,-49.9,-52.6,-49.9,11.05)
 raised(-45.7,-43.05,-45.7,-43.05,10.9)
 raised(-28.75,-25.9,-28.75,-25.9,10.9)
 // Roof lights, coordinates on the pitch.
 const N=Math.hypot(E-R,ridge-eave),pitch=(s,v)=>()=>(x,z,up)=>{
  const h=eave+(E-s)*slope,k=(ridge-eave)/N,m=(E-R)/N
  return Q(s-z*m+up*k,v+x,h+z*k+up*m)
 }
 for(const [s,v] of [[49.6,-41.4],[49.6,-39.8],[47,-30.9],[49.6,-24.7],[49.6,-23],[46,-47.3]])roofWindow([0,0,0],[0,1,0],pitch(s,v),0)
 // Rear and end walls: plain render, one paint a house, doors and small windows below.
 const back=front(38.1,-13.6,-1,0,y),bw=[];for(let i=0;i<11;i++)bw.push({u0:1.4+i*4,u1:2.9+i*4,h0:3.5,h1:5})
 const stores=[[8.2,15.6,0xd6cebf,0x9a9185],[15.6,24.4,0xc9b58f,0x8b7a60],[24.4,30.2,0xd9d6cc,0xaaa69c],[30.2,37,0xb79a7c,0x7d6a58],[37,44.8,0xdedbd2,0x8f8c86]]
 stores.forEach(([a,c,up,low],i)=>{
  const wins=bw.filter(q=>q.u0>a&&q.u1<c),m=(a+c)/2,g=[{u0:m-2.2,u1:m-1.25,h0:-.2,h1:1.95},{u0:m-.6,u1:m+.7,h0:1.05,h1:1.95},{u0:m+1.5,u1:m+2.45,h0:-.2,h1:1.95}]
  back.wall('plaster',[[a,2.7],[c,2.7],[c,6.05],[a,6.05]],0,up,wins,.15)
  for(const q of wins)back.window(q,{cols:[(q.u0+q.u1)/2],sill:.1,shade:0x27323a})
  yardFloor(back,a,c,-.9,2.7,low,g,i)
 })
 const west=front(38.1,-58.4,0,-1,y),ew={u0:9.2,u1:11.2,h0:3.5,h1:5.1}
 const wg=[{u0:1.3,u1:3.4,h0:.9,h1:2.1},{u0:4.4,u1:5.4,h0:-.2,h1:2},{u0:8.8,u1:11.4,h0:.7,h1:2.1}],eu={u0:3.6,u1:5,h0:3.6,h1:5}
 west.wall('plaster',[[0,2.8],[12.9,2.8],[12.9,eave],[0,eave]],0,0xdfd8ca,[ew,eu],.15);west.window(ew,{cols:[10.2],sill:.1});west.window(eu,{cols:[4.3],sill:.1})
 yardFloor(west,0,12.9,-.9,2.8,0x9c9284,wg,2)
 // --- Corner house ----------------------------------------------------
 {
  const u0=U(-19.4),u1=U(-13.5),paint=0xeceae4
  const lodge=[{u0:U(-18.25),u1:U(-15.75),h0:3.2,h1:5.35},{u0:U(-15.05),u1:U(-13.78),h0:3.2,h1:5.35}]
  F.wall('plaster',[[u0-.4,3.2],[u1,3.2],[u1,eave],[u0-.4,eave]],0,paint,lodge,.24)
  F.box('metal',u0-.4,u1,2.55,3.2,-.05,.05,black,'k')
  F.box('plaster',u0-.4,u1+.06,5.5,5.62,0,.1,paint,'k')
  const grid={u0:U(-18.7),u1:U(-15.6),h0:.35,h1:2.42},show={u0:U(-15),u1:U(-13.95),h0:.35,h1:2.45}
  F.wall('plaster',[[u0-.4,-.7],[u1,-.7],[u1,2.6],[u0-.4,2.6]],-.02,0x2a2624,[grid,show],.12)
  F.window(grid,{glass:'glass',shade:0xffffff,col:white,cols:[1,2,3,4].map(i=>grid.u0+i*.62),rows:[1.05,1.85],f:.06})
  F.window(show,{glass:'glass',shade:0xffffff,col:white,f:.07})
  const S=front(51,-13.5,0,1,y),L=9.8
  const side=[{u0:.28,u1:1.5,h0:3.2,h1:5.35},{u0:2.5,u1:3.3,h0:3.3,h1:5.2},{u0:6.9,u1:7.7,h0:3.7,h1:5.1}]
  S.wall('plaster',[[0,3.2],[L,3.2],[L,eave],[0,eave]],0,paint,side,.24)
  S.box('metal',0,L,2.55,3.2,-.05,.05,black,'k');S.box('plaster',-.06,L,5.5,5.62,0,.1,paint,'k')
  S.window(side[1],{col:0x6a6c6e,rows:[4],d:-.12});S.window(side[2],{d:-.12,sill:.08})
  const low=[{u0:.4,u1:1.5,h0:.35,h1:2.45},{u0:2.3,u1:3.3,h0:.08,h1:2.3},{u0:3.9,u1:4.9,h0:.5,h1:2.4},{u0:5.5,u1:9.2,h0:.4,h1:2.4}]
  S.wall('plaster',[[0,-.7],[L,-.7],[L,2.6],[0,2.6]],-.02,0x2a2624,low,.12)
  low.forEach((q,i)=>S.window(q,{glass:'glass',shade:0xffffff,col:i===1?0x5a4033:white,cols:i===3?[6.7,8]:[],rows:i===3?[1.9]:[],f:.07}))
  F.room(u0,u1-.1,.05,2.5,-.2,4);S.room(1.6,9.6,.05,2.5,-.2,3.2);F.lamp(U(-17));S.lamp(7.2)
  // Open corner balcony: floor, dark glazed screen behind, timber post, rail.
  F.slab('plaster',u0+.9,u1,-1.5,-.02,3.22,0x57524d);F.slab('plaster',u0+.9,u1,-1.5,-.02,5.34,0xcfc9bd,true)
  F.rect('film',u0+.9,u1,3.2,5.36,-1.5,0x223040)
  for(let k=0;k<6;k++)F.box('wood',u0+1+k*.98,u0+1.08+k*.98,3.2,5.36,-1.5,-1.42,0x6d3527,'k')
  S.rect('film',1.5,1.52,3.2,5.36,-.2,0x223040);S.slab('plaster',.2,2.2,-1.5,-.02,3.215,0x57524d)
  poly('film',[S.at(1.52,3.2,-1.6),S.at(1.52,3.2,-.02),S.at(1.52,5.36,-.02),S.at(1.52,5.36,-1.6)].reverse(),0x223040)
  F.box('wood',U(-16.95),U(-16.85),3.2,5.35,-.2,-.1,0x7a3a28);F.box('wood',U(-14.1),U(-14),3.2,5.35,-.2,-.1,0x7a3a28)
  const rail=(G,a,c)=>{
   G.bar('metal',[a,4.17,-.06],[c,4.17,-.06],.05,.035,0x8a8784);G.bar('metal',[a,3.32,-.06],[c,3.32,-.06],.03,.03,0x8a8784)
   const n=Math.round((c-a)/.115)
   for(let i=0;i<=n;i++){
    const u=a+(c-a)*i/n
    G.bar('metal',[u,3.32,-.06],[u,4.17,-.06],.016,.016,0x8a8784)
    if(i%2)for(const h of [3.6,3.85])G.box('metal',u-.035,u+.035,h,h+.11,-.068,-.052,0x8a8784,'')
   }
  }
  rail(F,lodge[0].u0,lodge[0].u1);rail(F,lodge[1].u0,lodge[1].u1);rail(S,side[0].u0,side[0].u1)
  pipe('metal',[[U(-15.45),eave-.05,.45],[U(-15.45),5.65,.12],[U(-15.45),2.6,.12],[U(-15.2),2.3,.1],[U(-15.2),.1,.1]].map(p=>F.at(...p)),.055,dark)
  pipe('metal',[[1.95,eave-.05,.4],[1.95,5.65,.1],[1.95,.1,.1]].map(p=>S.at(...p)),.055,dark)
  for(const [G,u] of [[F,U(-18.95)],[S,4.6]]){
   G.box('metal',u-.4,u+.4,4.3,4.85,.08,.36,0xe0e0da);G.box('film',u-.33,u+.1,4.36,4.79,.36,.365,0x33383b,'k')
  }
  // Lower hip, lantern storey, upper hip with two sheet cowls.
  const f=-13.05,e=51.62,w=41.05,h=5.95,t=7.7
  roof('tiles',[Q(e,-19.4,h),Q(e,f,h),Q(48.9,-16.7,t),Q(48.9,-19.4,t)],brown,{edge:dark})
  roof('tiles',[Q(50.2,-22,h+1.42*(t-h)/(e-48.9)),Q(50.2,-19.4,h+1.42*(t-h)/(e-48.9)),Q(48.9,-19.4,t),Q(48.9,-22,t)],brown,{edge:dark})
  roof('tiles',[Q(e,f,h),Q(w,f,h),Q(w,-16.7,t),Q(48.9,-16.7,t)],brown,{edge:dark})
  roof('tiles',[Q(w,-23.3,5.9),Q(43.8,-23.3,5.9),Q(43.8,-16.7,t),Q(w,-16.7,t)],brown,{edge:dark})
  b.cap(Q(e,f,h+.03),Q(48.9,-16.7,t+.04),0x4b3d36)
  poly('plaster',[Q(w,-13.5,5.7),Q(w,-23,5.7),Q(w,-16.7,t-.08)].reverse(),paint)
  for(const [s,v,ns,nv,n] of [[48.9,-22,1,0,5.3],[48.9,-16.7,0,1,5.1],[43.8,-16.7,-1,0,5.3],[43.8,-22,0,-1,5.1]]){
   const G=front(s,v,ns,nv,y),z=[{u0:.35,u1:n/2-.15,h0:7.72,h1:8.32},{u0:n/2+.15,u1:n-.35,h0:7.72,h1:8.32}]
   G.wall('wood',[[0,7.1],[n,7.1],[n,8.5],[0,8.5]],0,ns===1?0x3a3029:0xb08a45,z,.08)
   for(const q of z)G.window(q,{d:-.05,f:.045,col:0x8d6a34,cols:[(q.u0+q.u1)/2]})
  }
  const u=[[49.45,-16.15],[43.25,-16.15],[43.25,-22.6],[49.45,-22.6]].map(q=>Q(...q,8.46)),a=Q(46.35,-19,10.68),c=Q(46.35,-21.35,10.68)
  roof('tiles',[u[0],u[1],a],brown,{edge:dark});roof('tiles',[u[1],u[2],c,a],brown,{edge:dark})
  roof('tiles',[u[2],u[3],c],brown,{edge:dark});roof('tiles',[u[3],u[0],a,c],brown,{edge:dark})
  for(const [p,q] of [[u[0],a],[u[1],a],[u[2],c],[u[3],c],[a,c]])b.cap(p,q,0x4b3d36)
  for(const [v,k] of [[-20,.42],[-20.65,.3]]){
   pipe('metal',[Q(46.35,v,10.5),Q(46.35,v,10.75+k)],.15,0xa9aaa8,10);pipe('metal',[Q(46.35,v,10.9+k),Q(46.35,v,10.98+k)],.27,0x7f8180,10)
   poly('metal',Array.from({length:10},(_,i)=>Q(46.35+.27*Math.cos(i*Math.PI/5),v+.27*Math.sin(i*Math.PI/5),10.98+k)),0x7f8180)
  }
  const hs=(e-49.9)*(t-h)/(e-48.9)+h
  roofWindow(0,[0,1,0],()=>(x,z,up)=>Q(49.9-z*.83+up*.55,-17.1+x,hs+z*.55+up*.83),0)
 }
 // --- Row along the promenade, from the corner house to the west --------
 // Filmed only at an angle (Walk01 616 and 714 s): the rhythm of gables,
 // arched windows and coverings is right, the order of the houses is not
 // proven.
 {
  const v0=s=>-14.3+.0077*(s+39.9)
  const edges=[41.2,32.11,23.05,13.99,4.9,-2.75,-10.4,-18.05,-25.7,-32.8,-39.9]
  const paints=[0xc9b38a,0xb4653f,0xdcc8a4,0x8c5a41,0xd8bfa3,0xb9693f,0xcdb795,0xa95f3d,0xe0d2b6,0x94553a]
  // Coverings in the order of Drone.mp4 184 s, from the court to the north: grey sheet, mossy shingle,
  // red sheet, moss, dark shingle, the house with the dormer, mint sheet, blue-grey sheet, dark shingle.
  const tops=[['rib',0x76838c],['shingle',0x46513c],['rib',0x96454c],['shingle',0x3f4538],['shingle',0x363a35],['shingle',0x44463f],['rib',0x6aa089],['rib',0x8393a1],['shingle',0x3c4238],['tiles',0x5a5049]]
  const rears=[0xb9b6ae,0xcdbf9f,0xd8d4ca,0xa88d72,0xc4bba9,0x9b958b,0xddd9ce,0xcfc2a4]
  // Rear towards the car park. Paints, doors and small things are estimated, the film looks from above.
  function rearFront(i,s0,w,v,yy,e,r,D,at){
   const H=front(s0,v,0,-1,yy),z=[],n=i%3===1?3:2,step=(w-1.6)/n
   for(let k=0;k<n;k++){const u=.8+step*(k+.5),l=(i+k)%4===2?.45:.72;z.push({u0:u-l,u1:u+l,h0:l<.5?4.1:3.6,h1:5})}
   H.wall('plaster',[[0,2.85],[w,2.85],[w,e],[0,e]],0,rears[i],z,.15)
   z.forEach((q,k)=>{
    H.window(q,{cols:q.u1-q.u0>1?[(q.u0+q.u1)/2]:[],col:(i+k)%3?0xe8e6df:0x5a3c2b,sill:.1,shade:0x27323a})
    if((i*3+k)%4===0)H.box('metal',q.u0+.05,q.u1-.05,q.h1-.62,q.h1-.05,-.12,-.09,0xcfcabd,'k')
   })
   const o=.7+(i%3)*.35,g=[{u0:o,u1:o+.95,h0:-.2,h1:1.95},{u0:w*.42,u1:w*.42+(i%2?1.9:1.1),h0:i%2?.75:1.15,h1:1.95},{u0:w-2.75,u1:w-1.8,h0:-.2,h1:1.95}]
   if(i%4===3)g.pop()
   yardFloor(H,0,w,-.9,2.85,[0x8f877b,0x7c6d59,0xa39e93,0x6f5f50,0x8c8577][i%5],g,i)
   // gutter and downpipe, verge of white boards on every third house, a chimney
   H.box('metal',0,w,e-.14,e-.03,.27,.4,0x55585a,'')
   H.tube('metal',[[w-.16,e-.1,.33],[w-.16,e-.4,.07],[w-.16,0,.07]],.045,0x6b6e70)
   if(i%3===0)for(const u of [.02,w-.02])b.beam('metal',at(u,e+.06,-9.55),at(u,r+.08,-D),.1,.16,0xd9d7d0)
   if(i!==5){
    const u=w*(i%2?.3:.66),d=-2.6-(i%3)*.5,h=e+(-d+.35)*(r-e)/(D+.35),k=i%2?.24:.2
    H.box(i%2?'brick':'plaster',u-k,u+k,h-.3,r+.55,d-k,d+k,i%2?0x8a5444:0xa8a197);H.box('stone',u-k-.06,u+k+.06,r+.55,r+.63,d-k-.06,d+k+.06,0x7b776f)
   }else{
    // the raised dormer with its dish (film: grey render, two windows, white dish)
    const a=w*.2,c=w*.8,f=-1,h=e+1.35*(r-e)/(D+.35),q=[{u0:a+.5,u1:a+1.7,h0:h+.55,h1:h+1.55},{u0:c-1.7,u1:c-.5,h0:h+.55,h1:h+1.55}]
    H.wall('plaster',[[a,h-.15],[c,h-.15],[c,r+.02],[a,r+.02]],f,0x8d8b86,q,.12)
    for(const t of q)H.window(t,{d:f-.08,cols:[(t.u0+t.u1)/2],shade:0x27323a})
    for(const [u,k] of [[a,-1],[c,1]]){const p=[H.at(u,h-.15,f),H.at(u,r+.02,f),H.at(u,r+.02,-D+.1)];poly('plaster',k>0?[p[0],p[2],p[1]]:p,0x7f7d78)}
    roof('shingle',[H.at(a-.25,r+.02,f+.35),H.at(c+.25,r+.02,f+.35),H.at(c+.25,r+.2,-D-.3),H.at(a-.25,r+.2,-D-.3)],0x44463f,{edge:dark})
    const m=[c-.1,h+1.5,f+.55]
    H.bar('metal',[m[0],m[1]-.35,f],[m[0],m[1],m[2]-.1],.045,.045,0x777a7c)
    const disc=[];for(let k=0;k<14;k++){const t=k*Math.PI/7;disc.push(H.at(m[0]+.45*Math.cos(t),m[1]+.45*Math.sin(t),m[2]+.12*Math.sin(t)))}
    poly('metal',disc,0xe9e9e4);poly('metal',[...disc].reverse(),0xb5b6b2)
    H.bar('metal',[m[0],m[1]-.4,m[2]-.1],[m[0],m[1],m[2]+.5],.02,.02,0x777a7c)
   }
  }
  // The two houses at the lane reach five metres further back (map outline). Film: ochre annex under
  // a hipped grey roof with a three part window, a dark glazed band and a blue-grey canopy; behind it
  // an orange-brown house with a green roof.
  function annex(i,s0,w,v,yy){
   const L=4.95,ochre=i===8,h=ochre?5.6:5.1,paint=ochre?0xb89a5e:0xa35d36
   // Local u runs towards +v on the south and -v on the north.
   const south=front(s0+w,v-L,1,0,yy),north=front(s0,v,-1,0,yy),rear=front(s0,v-L,0,-1,yy)
   if(ochre){
    // south gable side: u runs from the rear edge to the main house
    const up={u0:1.2,u1:3.75,h0:3.65,h1:4.95},band={u0:.35,u1:4.6,h0:2.2,h1:2.95}
    south.wall('plaster',[[0,2.05],[L,2.05],[L,h],[0,h]],0,paint,[up,band],.14)
    south.window(up,{cols:[2.05,2.9],col:0xeceae4,sill:.1,shade:0x2a343a});south.window(band,{cols:[1.75,3.2],col:0x6a5a45,shade:0x151a1d})
    const g=[{u0:.6,u1:1.55,h0:-.2,h1:1.9},{u0:3.2,u1:4.15,h0:-.2,h1:1.9}]
    south.wall('plaster',[[0,-.9],[L,-.9],[L,2.05],[0,2.05]],0,0x4a4742,g,.12)
    for(const q of g)south.window(q,{d:-.06,f:.09,col:0xe9e7e0,rows:[.7],shade:0x59636a})
    roof('rib',[south.at(-.15,2.08,1.15),south.at(L-.05,2.08,1.15),south.at(L-.05,2.5,0),south.at(-.15,2.5,0)],0x66788a,{edge:0x3d454c,thick:.04})
    for(const u of [.1,L-.25])south.bar('metal',[u,-.25,1.05],[u,2.06,1.05],.06,.06,0x55595d)
   }
   const p=[{u0:.7,u1:1.9,h0:3.4,h1:4.7},{u0:w/2-.6,u1:w/2+.6,h0:3.4,h1:4.7},{u0:w-1.9,u1:w-.7,h0:3.4,h1:4.7}]
   rear.wall('plaster',[[0,2.7],[w,2.7],[w,h],[0,h]],0,paint,p,.14)
   for(const q of p)rear.window(q,{cols:[(q.u0+q.u1)/2],sill:.1,shade:0x27323a})
   yardFloor(rear,0,w,-.9,2.7,ochre?0x7a6b4b:0x6e4632,[{u0:1,u1:2,h0:-.2,h1:1.95},{u0:3,u1:4.6,h0:.9,h1:1.95}],i)
   if(!ochre){
    const q=[{u0:1.6,u1:3.2,h0:3.4,h1:4.7}]
    north.wall('plaster',[[0,-.9],[L,-.9],[L,h],[0,h]],0,paint,q,.14);north.window(q[0],{cols:[2.4],sill:.1})
   }else if(h>5.1)north.wall('plaster',[[0,4.9],[L,4.9],[L,h],[0,h]],0,paint)
   // hipped roof, its ridge runs into the main house
   const R=(s,q,t)=>point(s,q,yy+t),a=s0-(ochre?.02:.3),c=s0+w+(ochre?.35:.02),o=v-L-.35,k=v+.1,m=s0+w/2,top=h+1.75,mat=ochre?'tiles':'shingle',col=ochre?0x77736d:0x4d6a4d
   roof(mat,[R(c,o,h),R(c,k,h),R(m,k,top),R(m,o+2.6,top)],col,{edge:dark})
   roof(mat,[R(a,k,h),R(a,o,h),R(m,o+2.6,top),R(m,k,top)],col,{edge:dark})
   roof(mat,[R(a,o,h),R(c,o,h),R(m,o+2.6,top)],col,{edge:dark})
   const cap=ochre?0x5d5a55:0x3d553d
   b.cap(R(m,k,top+.03),R(m,o+2.6,top+.03),cap);b.cap(R(a,o,h+.04),R(m,o+2.6,top+.03),cap);b.cap(R(c,o,h+.04),R(m,o+2.6,top+.03),cap)
   // the main house closes above the annex roof
   const H=front(s0,v,0,-1,yy);H.wall('plaster',[[0,h-.3],[w,h-.3],[w,6],[0,6]],0,0xbfb5a4)
  }
  for(let i=0;i<10;i++){
   const s1=edges[i],s0=edges[i+1],w=s1-s0,m=(s0+s1)/2,v=v0(m)-.02,deep=9.2,yy=base(m,v+.5)
   const G=front(s1,v,0,1,yy),e=5.75+[.1,-.15,.2,0,.12,-.1,.15,0,.1,-.12][i],r=e+2.75,D=deep/2,[mat,col]=tops[i],paint=paints[i]
   const c=w*(i%2?.3:.68),bay=i%3!==1,wins=[]
   const free=bay?(c>w/2?[.5,c-1.55]:[c+1.55,w-.5]):[.5,w-.5]
   if(i%2)for(let u=free[0]+.35;u<free[1]-.2;u+=.95)wins.push({u0:u-.31,u1:u+.31,h0:3.72,h1:5,arch:.31})
   else{const n=Math.max(1,Math.round((free[1]-free[0])/2.3)),l=(free[1]-free[0])/n;for(let k=0;k<n;k++)wins.push({u0:free[0]+k*l+.2,u1:free[0]+(k+1)*l-.2,h0:3.75,h1:5.05})}
   const foot=i>3
   G.wall('plaster',[[0,3.05],[w,3.05],[w,e],[0,e]],0,paint,wins,.16)
   for(const q of wins)G.window(q,{d:-.1,col:q.arch?0x3f3029:white,cols:q.arch?[]:[(q.u0+q.u1)/2],rows:[4.6],sill:.09})
   if(bay)gable(G,c,2.5,{low:3.05,sill:3.5,knee:4.9,head:6.3,apex:7.95,eave:5,mat,col,paint,back:D*.72})
   if(foot){
    const q=[{u0:.35,u1:w*.42,h0:.4,h1:2.45},{u0:w*.47,u1:w*.47+1.05,h0:.08,h1:2.45},{u0:w*.47+1.25,u1:w-.35,h0:.4,h1:2.45}]
    G.wall('plaster',[[0,-.7],[w,-.7],[w,3.05],[0,3.05]],0,[0x6d655c,0x9a8f80,0x5a4c43,0x857a6e][i%4],q,.14)
    q.forEach((z,k)=>G.window(z,{glass:'glass',shade:0xffffff,col:i%2?0x4c3c31:white,cols:k===1?[]:[(z.u0+z.u1)/2],rows:[2],sash:k===1?[[0,0]]:[]}))
    G.room(.2,w-.2,.05,2.6,-.25,2.8);G.lamp(w/2);shelf(G,.5,w*.4,.05,-1.2);shelf(G,w*.47+1.4,w-.5,.05,-1.2)
    G.box('metal',.1,w-.1,2.55,3,0,.1,[0x4b3a34,0x39443f,0x5d4a37,0x3a3d45][i%4],'k')
   }else G.wall('plaster',[[0,-.7],[w,-.7],[w,3.05],[0,3.05]],-.45,0x4a443f)
   const at=(u,h,d)=>G.at(u,h,d)
   roof(mat,[at(0,e,.42),at(w,e,.42),at(w,r,-D),at(0,r,-D)],col,{edge:dark})
   roof(mat,[at(w,e,-deep-.35),at(0,e,-deep-.35),at(0,r,-D),at(w,r,-D)],col,{edge:dark})
   b.cap(at(0,r+.03,-D),at(w,r+.03,-D),0x453a34)
   G.box('metal',0,w,e-.13,e-.02,.34,.47,0x3a3431,'')
   pipe('metal',[at(.12,e-.1,.38),at(.12,e-.35,.07),at(.12,.1,.07)],.045,dark)
   // Party walls close the steps between neighbouring roofs.
   for(const [u,k] of [[0,-1],[w,1]]){
    const p=[[.02,-.7],[-deep,-.7],[-deep,e-.05],[-D,r-.1],[.02,e-.05]].map(([d,h])=>at(u,h,d))
    poly('plaster',k>0?p:p.reverse(),0xbfb5a4)
   }
   if(i<8)rearFront(i,s0,w,v-deep,yy,e,r,D,at,mat,col)
   else annex(i,s0,w,v-deep,yy)
  }
 }
 b.finish()
 return b
}
