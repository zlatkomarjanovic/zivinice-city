// South side of the Sebilj court: the Merak house, the peach commercial
// building between it and the mosque, and the flat unfinished block behind.
// All positions were solved from five frames of Walk01 (581 to 616 s) and two
// of Drone01 (178, 182 s), see boulevard-notes.md. Metres along s and v.
import {builder,court} from './centre-build.js'
// Until December 2026 this facade stood 29 m too far south, on the place of
// the peach building: centre s 110.1 instead of 80.95.
export const merakBefore=110.1
export const merakFront={s0:74.1,s1:87.8,v:-14.1,foot:-15,back:-27.9}
export const peach={s0:88.3,s1:116.95,v:-14.9,back:-28}
export const flatBlock={s0:76.4,s1:88.6,v0:-27.9,v1:-52.35}
const alu=0xb7b9be,white=0xe9e9e7,dark=0x17130f,red=0x551711,cap=0x86403a
const cream=0xcfc9bb,salmon=0xc6a591,grey=0x9fa1a6
const cloth=[0x8f4a44,0xd9cdb0,0x5d6f7c,0x2c2f36,0xb9b3a8,0x7a3140,0x39495c]
export function merak(city){
 const b=builder(city,'Bulevar · Merak i trgovine'),{D}=city
 const {poly,beam,pipe,roof,front,point,base}=b
 let seed=77
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 // Goods in a window: a clothes rail or folded shelves, deep enough to shift
 // against the frame when the visitor walks by.
 function goods(F,u0,u1,h,d,kind){
  if(kind==='rail'){
   F.bar('metal',[u0,h+1.72,d],[u1,h+1.72,d],.03,.03,0x8c8f93)
   for(let u=u0+.12;u<u1-.08;u+=.13+rnd()*.05){
    const l=.62+rnd()*.3
    F.box('room',u-.022,u+.022,h+1.66-l,h+1.66,d-.2,d+.2,cloth[Math.floor(rnd()*7)],'kt')
   }
  }else for(const y of [.28,.74,1.2,1.66]){
   F.box('room',u0,u1,h+y-.03,h+y,d-.18,d+.18,0x8a7a63,'ku')
   for(let u=u0+.05;u<u1-.3;u+=.36)F.box('room',u,u+.28,h+y,h+y+.1+rnd()*.2,d-.13,d+.13,cloth[Math.floor(rnd()*7)],'ku')
  }
 }
 function outdoorUnit(F,u,h,d){
  F.box('metal',u-.4,u+.4,h,h+.55,d+.08,d+.38,0xdcdcd6,'')
  const ring=r=>Array.from({length:14},(_,i)=>F.at(u-.1+r*Math.cos(i*Math.PI/7),h+.275+r*Math.sin(i*Math.PI/7),d+.384))
  poly('metal',ring(.22),0x3f4448)
  for(const r of [.07,.145,.215]){
   const p=ring(r).map(q=>q),o=ring(r+.012)
   p.forEach((q,i)=>{const j=(i+1)%14;poly('metal',[q,o[i],o[j],p[j]].map(([x,y,z])=>{const [a,,c]=F.at(0,0,.006),[e,,g]=F.at(0,0,0);return [x+a-e,y,z+c-g]}),0xc9c9c4)})
  }
  for(const k of [-.28,.28])F.box('metal',u+k-.02,u+k+.02,h-.05,h,d,d+.36,0x8c8f93,'k')
 }
 // --- Merak -----------------------------------------------------------
 {
  const {s0,s1,v,foot,back}=merakFront,y=base(81,-15)
  const F=front(s1,v,0,1,y),W=s1-s0
  // Upper floor hangs over the shops. Windows are set back behind the posts.
  const bays=[[.55,4.8,[1.93,3.38]],[5.13,8.97,[6.52,7.83]],[9.58,12.97,[10.7,11.88]]].map(([a,c,cols])=>({u0:a,u1:c,h0:3.28,h1:5.87,cols}))
  F.wall('metal',[[0,2.75],[W,2.75],[W,6.6],[0,6.6]],0,alu,bays,.12,grey)
  for(const q of bays){
   F.window(q,{d:-.05,f:.07,col:white,cols:q.cols,rows:[3.87,5.33],shade:0x14151d})
   const U=[q.u0,...q.cols,q.u1]
   for(let i=0;i<3;i++){
    const w=U[i+1]-U[i]-.12,m=(U[i]+U[i+1])/2,l=Math.min(w,1.28)
    F.text('hookah',m-l/2,m+l/2,3.96,5.26,-.088,{key:'logo',px:248,fg:'#dcd8e4',draw(c,W,H){
     // The name written upwards like a pipe with its hose, lettering below.
     c.lineCap=c.lineJoin='round';c.lineWidth=W*.022;c.beginPath()
     c.moveTo(W*.68,H*.02);c.lineTo(W*.56,H*.13);c.bezierCurveTo(W*.38,H*.2,W*.36,H*.3,W*.42,H*.38);c.stroke()
     c.save();c.translate(W*.55,H*.4);c.rotate(-1.42);c.font='italic bold '+Math.round(W*.3)+'px "Segoe Script","Comic Sans MS",Georgia';c.fillText('erak',H*.06,0,H*.36);c.restore()
     c.lineWidth=W*.034;c.beginPath();c.moveTo(W*.36,H*.49);c.bezierCurveTo(W*.62,H*.5,W*.62,H*.56,W*.42,H*.55)
     c.bezierCurveTo(W*.3,H*.56,W*.4,H*.61,W*.5,H*.61);c.bezierCurveTo(W*.36,H*.63,W*.5,H*.71,W*.68,H*.68);c.stroke()
     c.font='bold '+Math.round(H*.075)+'px Georgia';c.fillText('HOOKAH LOUNGE',W/2,H*.785,W*.98)
     c.font=Math.round(H*.066)+'px "Trebuchet MS"';c.fillText('MERAK',W/2,H*.87)
     c.font=Math.round(H*.076)+'px Arial';c.globalAlpha=.8;c.fillText('EXCLUSIVE',W/2,H*.955,W*.86)}})
   }
  }
  for(const u of [.42,4.89,5.04,9.06,9.5,13.08,13.55])F.box('metal',u-.055,u+.055,3.22,5.97,0,.05,white,'k')
  F.box('metal',-.05,W+.05,5.95,6.58,0,.13,alu,'k')
  F.box('metal',-.05,W+.05,5.9,5.95,0,.16,0x84868b,'k')
  F.box('film',.05,W-.02,2.78,3.22,0,.07,dark,'k')
  F.box('metal',.05,W-.02,3.22,3.26,0,.09,0x9a9ca0,'k')
  const lilac={fg:'#d5b6dd',font:'bold {}px Georgia'}
  F.text('HOOKAH',1.2,2.5,2.86,3.15,.078,lilac)
  F.text('LOUNGE',3.64,4.96,2.86,3.15,.078,lilac)
  F.text('MERAK',6.34,8,2.85,3.15,.078,{fg:'#d9b9d6',font:'{}px "Trebuchet MS"'})
  F.text('EXCLUSIVE',10.55,12.65,2.86,3.14,.078,{fg:'#a9a3a3',font:'100 {}px Arial'})
  outdoorUnit(F,.82,2.8,.02);outdoorUnit(F,9.43,2.84,.02)
  // Side of the upper floor to the court and the short return to the south.
  const side=front(s0,v,-1,0,y),L=v-back
  const court1=[[.6,4.3],[4.75,8.45],[8.9,12.6]].map(([a,c])=>({u0:a,u1:c,h0:3.28,h1:5.87}))
  side.wall('metal',[[0,2.75],[L,2.75],[L,6.6],[0,6.6]],0,alu,court1,.12,grey)
  for(const q of court1)side.window(q,{d:-.05,f:.07,col:white,cols:[q.u0+1.23,q.u0+2.47],rows:[3.87,5.33],shade:0x14151d})
  side.box('metal',-.05,L,5.95,6.58,0,.13,alu,'k');side.box('film',0,L,2.78,3.22,0,.07,dark,'k')
  const south=front(s1,back,1,0,y)
  south.wall('metal',[[0,-.6],[L,-.6],[L,6.6],[0,6.6]],0,grey,[{u0:L-1.35,u1:L-.25,h0:3.3,h1:5.8}],.1)
  south.window({u0:L-1.35,u1:L-.25,h0:3.3,h1:5.8},{d:-.04,col:0x4d4f52,rows:[4.1,5]})
  south.box('metal',0,L,5.95,6.58,0,.1,alu,'k')
  // Rear: no picture shows it. Plain render with a store door, vents and the kitchen's exhaust (estimated).
  const Z=front(s0,back,0,-1,y),up=[[1.6,3],[5.2,6.6],[10.2,11.4]].map(([a,c])=>({u0:a,u1:c,h0:3.6,h1:5.1})),down=[{u0:2,u1:3,h0:-.2,h1:1.95},{u0:4.6,u1:6.6,h0:1,h1:1.95},{u0:9.4,u1:11.2,h0:-.2,h1:2.15}]
  Z.wall('plaster',[[0,2.8],[W,2.8],[W,6.6],[0,6.6]],0,0xb9b5ac,up,.14);Z.wall('plaster',[[0,-.6],[W,-.6],[W,2.8],[0,2.8]],0,0x8b867d,down,.14)
  for(const q of up)Z.window(q,{cols:[(q.u0+q.u1)/2],sill:.1,shade:0x27323a})
  Z.window(down[0],{d:-.07,f:.08,col:0xdedcd5,rows:[.75],shade:0x4a5358});Z.window(down[1],{d:-.07,cols:[5.6],sill:.08,shade:0x27323a})
  Z.rect('metal',9.4,11.2,-.2,2.15,-.1,0x6a7074);Z.box('metal',10.28,10.32,-.2,2.15,-.1,-.07,0x44484b);Z.box('metal',10.1,10.2,.85,.95,-.1,-.04,0x222426)
  Z.box('plaster',0,W,2.74,2.86,0,.05,0x9d988f,'k');Z.box('stone',0,W,-.6,.15,0,.03,0x6d675f,'k')
  Z.box('metal',9.2,11.4,2.35,2.41,0,.9,0x5b2a2a);outdoorUnit(Z,4.1,2.95,.02);outdoorUnit(Z,8,2.95,.02)
  Z.box('metal',7.28,7.52,2.1,2.34,0,.3,0xb3b6b7);Z.tube('metal',[[7.4,2.2,.3],[7.4,7.2,.3]],.13,0xb3b6b7,10)
  Z.tube('metal',[[W-.2,6.5,.1],[W-.2,.05,.1]],.05,0x4d5053)
  // Dark red boarded soffit over the pavement and the cut corner.
  poly('metal',[[s1,v],[s1,foot],[77,foot],[74.9,-17.1],[74.9,back],[s0,back],[s0,v]].map(([s,q])=>point(s,q,y+2.76)),0x6a2c2c)
  for(let s=75.2;s<s1;s+=1.24)beam('metal',point(s,v-.04,y+2.72),point(s,s<77?-16.9+(s-74.9):foot,y+2.72),.05,.06,0x54201f)
  // Shop front on the foot line, in the bays of the film.
  const G=front(s1,foot,0,1,y),low=y=>[[0,-.6],[10.8,-.6],[10.8,2.76],[0,2.76]]
  const shops=[{u0:.42,u1:1.55,h0:.62,h1:2.02},{u0:1.85,u1:4.6,h0:.62,h1:2.02},{u0:4.98,u1:7,h0:.06,h1:2.02},{u0:7.4,u1:9.75,h0:.62,h1:2.02}]
  G.wall('metal',low(),0,alu,shops,.1,grey)
  G.window(shops[0],{glass:'glass',shade:0xffffff,col:white})
  G.window(shops[1],{glass:'glass',shade:0xffffff,col:white,cols:[3.2]})
  G.window(shops[2],{glass:'glass',shade:0xffffff,col:white,cols:[5.99],sash:[[0,0],[1,0]],f:.05})
  G.window(shops[3],{glass:'metal',shade:0xb9bcc3,col:white,cols:[8.6]})
  for(const [a,c] of [[.42,1.55],[1.85,3.2],[3.2,4.6],[7.4,8.6],[8.6,9.75]]){
   G.box('metal',a+.05,c-.05,.1,.52,0,.025,0xd9dade,'k')
   G.box('metal',a+.05,c-.05,.55,.6,0,.05,white,'k')
  }
  for(const [a,c] of [[5.1,5.94],[6.04,6.88]])G.box('metal',a,c,.12,.62,-.15,-.1,0xd9dade,'k')
  G.room(.3,7.1,.02,2.7,-.2,3.4)
  G.lamp(2.9);G.lamp(6)
  goods(G,.55,1.45,.05,-.9,'rail');goods(G,2,3.1,.05,-.8,'rail');goods(G,3.4,4.5,.05,-1.1,'shelf');goods(G,5.2,6.8,.05,-2.9,'shelf')
  const block={fg:'#eceef0',font:'900 {}px "Arial Black",Arial'}
  // Cut-out letters on a rail: a pale face in front of its own dark side.
  for(const [t,a,c] of [['Boutique',1.22,3.83],['MILANO',4.34,6.07],['Boutique',6.51,9.11]]){
   for(const [d,o] of [[.36,'#8d9196'],[.385,'#8d9196'],[.41,'#eceef0']])G.text(t,a,c,2.1,2.72,d,{...block,fg:o})
  }
  G.bar('metal',[1.1,2.74,.38],[9.2,2.74,.38],.04,.04,0x55575b)
  // Corner door, two stone steps and the boutique windows to the court.
  const K=front(77,foot,-Math.SQRT1_2,Math.SQRT1_2,y),k=2.97
  const door={u0:.62,u1:2.35,h0:.3,h1:2.45}
  K.wall('metal',[[0,-.6],[k,-.6],[k,2.76],[0,2.76]],0,alu,[door],.12,grey)
  K.window(door,{glass:'glass',shade:0xffffff,col:white,cols:[1.485],rows:[2.05],sash:[[0,0],[1,0]],f:.05})
  K.room(.4,2.6,.28,2.6,-.2,2)
  K.box('stone',.1,2.87,-.35,.14,0,1.05,0xbfb9ae);K.box('stone',.25,2.72,.14,.29,0,.6,0xc6c0b5)
  const H=front(74.9,-17.1,-1,0,y),R=-17.1-back
  const display=[[.4,3.1],[3.7,6.4],[7,9.9]].map(([a,c])=>({u0:a,u1:c,h0:.45,h1:2.4}))
  H.wall('metal',[[0,-.6],[R,-.6],[R,2.76],[0,2.76]],0,alu,display,.1,grey)
  for(const q of display){H.window(q,{glass:'glass',shade:0xffffff,col:white,cols:[(q.u0+q.u1)/2],rows:[2]});goods(H,q.u0+.15,q.u1-.15,.3,-.8,q.u0>3&&q.u0<6?'shelf':'rail')}
  H.room(.2,R-.2,.3,2.6,-.2,2.2)
  for(const d of [0,.025])side.text('MILANO',4.2,6.6,2.05,2.68,-.5+d,{...block,fg:d?'#26272b':'#0e0f11'})
  // Two dressed figures stand on the corner step, as in the film.
  for(const [s,q,c] of [[75.6,-16.05,0xe8e8ea],[75.05,-16.6,0xc9c2b8]]){
   const at=(h)=>point(s,q,y+h),leg=.29
   for(const e of [-.09,.09])pipe('plaster',[point(s+e*.7,q+e*.7,y+leg),point(s+e*.7,q+e*.7,y+leg+.8)],.075,0x2c3442)
   pipe('plaster',[at(leg+.78),at(leg+1),at(leg+1.22),at(leg+1.4),at(leg+1.46)],.15,c,10)
   for(const e of [-.2,.2])pipe('plaster',[point(s+e*.7,q+e*.7,y+leg+1.4),point(s+e*.85,q+e*.85,y+leg+.82)],.045,0xe9e6e1)
   pipe('plaster',[at(leg+1.45),at(leg+1.52),at(leg+1.6),at(leg+1.68),at(leg+1.74)],.085,0xe9e6e1,10)
  }
  {
   const c=[78.05,-14.35],h=y-.02
   pipe('stone',[point(...c,h),point(...c,h+.62)],.24,0xb4afa5,14)
   poly('stone',Array.from({length:14},(_,i)=>point(c[0]+.24*Math.cos(i*Math.PI/7),c[1]+.24*Math.sin(i*Math.PI/7),h+.62)),0x3a3835)
  }
  // Dark slot with the stacked windows between the two buildings.
  const N=front(peach.s0+.12,-15.75,0,1,y)
  N.wall('plaster',[[0,-.6],[.74,-.6],[.74,6.2],[0,6.2]],0,0x595451,[{u0:.08,u1:.66,h0:.6,h1:2.5},{u0:.08,u1:.66,h0:3.3,h1:5.9}],.1)
  for(const [p,q,r] of [[.6,2.5,[1.8]],[3.3,5.9,[4.1,4.9]]])N.window({u0:.08,u1:.66,h0:p,h1:q},{d:-.04,col:0x3c3a39,rows:r})
  poly('metal',[[s1,-15.75],[peach.s0+.12,-15.75],[peach.s0+.12,back],[s1,back]].map(([s,q])=>point(s,q,y+6.2)).reverse(),0x5b5d60)
  // Lower roof, the glazed lantern and the upper hipped roof.
  const e=6.62,lb=8.7,ub=9.72,top=12.02
  const Q=(s,q,h)=>point(s,q,y+h)
  const o=[[s1+.15,v+.17],[s0-.15,v+.17],[s0-.15,back-.12],[s1+.15,back-.12]],l=[[84.5,-18.4],[78.7,-18.4],[78.7,-25.5],[84.5,-25.5]]
  for(let i=0;i<4;i++){
   const j=(i+1)%4
   roof('tiles',[Q(...o[i],e),Q(...o[j],e),Q(...l[j],lb),Q(...l[i],lb)],red,{edge:0x33201f,under:0xb4b5b6})
   b.cap(Q(...o[i],e+.04),Q(...l[i],lb+.05),cap)
  }
  // Two staggered rows of pressed snow guards on every pitch.
  const guards=(p,q,r,t,rows,n)=>{for(const a of rows)for(let i=0;i<n;i++){
   const x=(i+.3+.4*(a*10%1))/n,m=w=>p.map((c,k)=>(c+(q[k]-c)*w)*(1-a)+(t[k]+(r[k]-t[k])*w)*a)
   const f=m(x),g=m(x+.5/n);f[1]+=.05;g[1]+=.05
   beam('metal',f,g,.03,.07,0x6d2229)
  }}
  guards(Q(...o[0],e),Q(...o[1],e),Q(...l[1],lb),Q(...l[0],lb),[.14,.24],22)
  guards(Q(...o[3],e),Q(...o[0],e),Q(...l[0],lb),Q(...l[3],lb),[.14,.24],20)
  for(const [s,q,ns,nv,n] of [[84.5,-18.4,0,1,5.8],[78.7,-18.4,-1,0,7.1],[78.7,-25.5,0,-1,5.8],[84.5,-25.5,1,0,7.1]]){
   const E=front(s,q,ns,nv,y),holes=[],c=n>7?4:4,w=(n-.3)/c
   for(let i=0;i<c;i++)holes.push({u0:.15+i*w+(i%2?.03:.16),u1:.15+(i+1)*w-(i%2?.16:.03),h0:lb+.2,h1:ub-.12})
   E.wall('plaster',[[0,lb-.4],[n,lb-.4],[n,ub+.05],[0,ub+.05]],0,cream,holes,.1)
   for(const z of holes)E.window(z,{d:-.06,f:.045,col:0xdfe0de,shade:0x1c3344})
  }
  const u0=[[85.35,-17.45],[77.7,-17.45],[77.7,-26.45],[85.35,-26.45]],f=81.4
  const P=u0.map(q=>Q(...q,ub)),hip=Q(f,-22.1,top),end=Q(f,-25.1,top)
  roof('tiles',[P[0],P[1],hip],red,{edge:0x2e1c1b,under:0x4a3230})
  roof('tiles',[P[1],P[2],end,hip],red,{edge:0x2e1c1b,under:0x4a3230})
  roof('tiles',[P[3],P[0],hip,end],red,{edge:0x2e1c1b,under:0x4a3230})
  roof('tiles',[P[2],P[3],end],red,{edge:0x2e1c1b,under:0x4a3230})
  for(const q of [P[0],P[1]])b.cap(q,hip,cap)
  for(const q of [P[2],P[3]])b.cap(q,end,cap)
  b.cap(hip,end,cap)
  for(const [a,c] of [[P[0],P[1]],[P[1],P[2]],[P[2],P[3]],[P[3],P[0]]])beam('metal',a.map((n,i)=>n-(i===1?.1:0)),c.map((n,i)=>n-(i===1?.1:0)),.12,.12,0x3a2422)
  guards(P[0],P[1],hip,hip,[.2],8);guards(P[3],P[0],hip,end,[.2,.42],9)
  for(const q of [u0[0],u0[1]])pipe('metal',[Q(q[0]+(q[0]>f?-.3:.3),q[1]-.3,7.9),Q(q[0]+(q[0]>f?-.3:.3),q[1]-.3,ub+.02)],.045,0x2e2422)
 }
 // --- Peach building --------------------------------------------------
 {
  const {s0,s1,v,back}=peach,mid=(s0+s1)/2,y=base(mid,v),W=s1-s0
  const F=front(s1,v,0,1,y)
  const n=26,a=.25,z=W-.85,w=(z-a)/n
  // Projecting glazed gallery of the upper floor, one light every 1.05 m.
  // From the street its panes mirror the houses opposite, nothing shows inside.
  const X=.45,cols=[];for(let i=1;i<n;i++)cols.push(a+i*w)
  const sash=[];for(let i=1;i<n;i+=3)sash.push([i,1])
  F.window({u0:a,u1:z,h0:3.12,h1:6.05},{d:X,f:.07,col:0xd6d7dc,cols,rows:[4.12],shade:0x1b242b,sash,deep:.09})
  F.box('metal',a,z,2.68,3.12,X-.09,X,0x9fa3b0,'t')
  for(const u of [a,...cols,z])F.box('metal',u-.03,u+.03,2.68,3.12,X,X+.025,0xd6d7dc,'ktu')
  F.box('metal',a,z,3.09,3.14,X,X+.04,0xd6d7dc,'k');F.box('metal',a,z,2.66,2.72,X,X+.04,0xd6d7dc,'k')
  // North end of the gallery is glazed as well.
  const end=front(s1-z,v+X,-1,0,y)
  end.window({u0:0,u1:X,h0:3.12,h1:6.05},{d:0,f:.05,col:0xd6d7dc,rows:[4.12],shade:0x1b242b})
  end.rect('metal',0,X,2.68,3.12,0,0x9fa3b0)
  F.slab('plaster',a,z,0,X,2.68,0x8a7c72,true)
  // Rendered wall behind, deep plain fascia with a drip and dark sheet edge.
  F.wall('plaster',[[0,-.9],[W,-.9],[W,6.4],[z,6.4],[z,2.68],[0,2.68]],0,salmon,shopHoles(),.14)
  F.box('plaster',-.02,z+.12,6.16,7.02,0,.8,salmon)
  F.box('plaster',z+.12,W+.02,5.98,6.86,0,.36,0xbf9e8a)
  F.window({u0:W-.62,u1:W-.16,h0:4.5,h1:5.75},{d:.02,f:.05,col:0x4a4643})
  F.box('metal',a,z,6.05,6.16,X-.1,X+.03,0xc7c8cc,'k')
  // Shops below: glazed units between rendered piers. Every unit follows the
  // pavement, which rises by 30 cm along the building.
  function shopHoles(){
   const list=[]
   for(let i=0;i<7;i++){
    const u=.75+i*3.8
    list.push({u0:u,u1:u+1.45,h0:.3,h1:2.56,i,k:0},{u0:u+1.52,u1:u+2.55,h0:.1,h1:2.56,i,k:1},{u0:u+2.62,u1:u+3.27,h0:.3,h1:2.56,i,k:2})
   }
   list.push({u0:27.42,u1:28.5,h0:.25,h1:2.5,i:7,k:3})
   for(const q of list){
    const rise=base(s1-(q.u0+q.u1)/2,v+.3)-y
    q.h0+=rise
   }
   return list
  }
  for(const q of shopHoles()){
   const m=(q.u0+q.u1)/2
   if(q.k===1)F.window(q,{glass:'glass',shade:0xffffff,col:white,rows:[2.12],sash:[[0,0]],d:-.08})
   else F.window(q,{glass:'glass',shade:0xffffff,col:white,cols:q.k===2?[]:[m],rows:[2.12],d:-.08,sill:.05,sillCol:0xdcd8d0})
   if(q.k<2||q.k===3)goods(F,q.u0+.12,q.u1-.12,q.h0-.1,q.k===1?-2.7:-.85,(q.i+q.k)%2?'rail':'shelf')
   if(q.k===1)F.box('stone',q.u0-.25,q.u1+.25,q.h0-.5,q.h0-.03,0,.42,0xc3bfb6)
  }
  for(let i=0;i<8;i++){
   const u=i<7?.7+i*3.8:27.37,r=base(s1-u-2,v+.3)-y
   F.room(u,i<7?u+3.32:28.55,.02+r,2.62,-.24,3)
   F.lamp(u+(i<7?1.7:.6),2.3+r)
  }
  // The only name that can be read on this front, Walk01 589 s.
  F.text('Elida',25.13,26.02,2.18,2.5,-.135,{fg:'#a8d3a0',bg:'#22372a',font:'italic {}px Georgia'})
  pipe('metal',[[27.1,2.68,.4],[27.1,2.5,.4],[27.1,2.38,.1],[27.1,.45,.1],[27.1,.12,.18],[27.1,.06,.6]].map(p=>F.at(...p)),.055,0x2b2623)
  // Rear and end walls.
  const B=front(s0,back,0,-1,y),win=[];for(let i=0;i<8;i++)win.push({u0:1.2+i*3.5,u1:3+i*3.5,h0:3.6,h1:5.2})
  B.wall('plaster',[[0,-.9],[W,-.9],[W,6.95],[0,6.95]],0,0xc9a893,win,.16)
  for(const q of win)B.window(q,{cols:[(q.u0+q.u1)/2],sill:.12})
  front(s0,v,-1,0,y).wall('plaster',[[0,-.9],[v-back,-.9],[v-back,6.95],[0,6.95]],0,salmon)
  front(s1,back,1,0,y).wall('plaster',[[0,-.9],[v-back,-.9],[v-back,6.95],[(v-back)/2-.6,9.6],[0,6.95]],0,0xc9a893)
  // Long red sheet roof: hip to the Merak house, plain verge to the mosque.
  const e=7.04,t=9.72,Q=(s,q,h)=>point(s,q,y+h),r=-21.4,E=[[s1+.1,-14.05],[s0+.35,-14.05],[s0+.35,-28.35],[s1+.1,-28.35]]
  const h1=Q(s1+.1,r,t),h0=Q(92.4,r,t),K=E.map(q=>Q(...q,e))
  roof('tiles',[K[0],K[1],h0,h1],red,{edge:0x3a2322})
  roof('tiles',[K[2],K[3],h1,h0],red,{edge:0x3a2322})
  roof('tiles',[K[1],K[2],h0],red,{edge:0x3a2322})
  b.cap(K[1],h0,cap);b.cap(K[2],h0,cap);b.cap(h0,h1,cap,.3)
  // White gutter box and two staggered rows of slim roof lights each side.
  for(const [p,q] of [[K[0],K[1]],[K[2],K[3]]]){
   const o=p===K[0]?-.09:.09
   beam('metal',[p[0],p[1]-.1,p[2]+o],[q[0],q[1]-.1,q[2]+o],.17,.13,0xe3e1dc)
  }
  for(const side of [0,1]){
   const eave=side?-28.35:-14.05,at=(s,k,up=0)=>{const q=eave+(r-eave)*k;return Q(s,q,e+(t-e)*k+up)}
   for(let i=0;i<9;i++){
    const s=95.5+i*2.45,k=i%2?.62:.36
    for(const x of [-.17,.17])beam('metal',at(s+x,k-.07,.07),at(s+x,k+.09,.07),.05,.12,0xd9d9d6)
    const g=[at(s-.15,k-.07,.09),at(s+.15,k-.07,.09),at(s+.15,k+.09,.09),at(s-.15,k+.09,.09)]
    poly('film',side?[g[1],g[0],g[3],g[2]]:[g[1],g[0],g[3],g[2]].reverse(),0x23323c)
    for(const [m,x] of [[k-.07,0],[k+.09,0]])beam('metal',at(s-.2,m,.07),at(s+.2,m,.07),.05,.12,0xd9d9d6)
   }
   for(const k of [.08,.15])for(let i=0;i<34;i++){
    const s=93+i*.7+(k>.1?.3:0)
    beam('metal',at(s,k,.05),at(s+.32,k,.05),.03,.07,0x6d2229)
   }
  }
  // Low light stone edge in front of the shops, following the pavement.
  for(let s=s0;s<s1-.05;s+=2.2){
   const m=Math.min(s+2.2,s1),c=base((s+m)/2,v+.5)
   const G=front(m,v,0,1,c);G.box('stone',0,m-s,-.3,.085,0,.5,0xbdb8ae)
  }
 }
 // --- Flat block ------------------------------------------------------
 // The aerial films show a bare concrete slab with starter bars. Nobody has
 // filmed its walls from the court, they are kept plain.
 {
  const {s0,s1,v0,v1}=flatBlock,y=base(80,-40),L=v0-v1,top=7.72
  const F=front(s0,v0,-1,0,y),holes=[],up=[]
  for(let i=0;i<5;i++)holes.push({u0:.5+i*4.86,u1:4.6+i*4.86,h0:.18,h1:2.72})
  for(let i=0;i<5;i++)up.push({u0:.7+i*4.86,u1:4.4+i*4.86,h0:3.95,h1:6.5})
  F.wall('plaster',[[0,-.8],[L,-.8],[L,top],[0,top]],0,0xc4bfb4,[...holes,...up],.22,0xaaa69c)
  holes.forEach((q,i)=>{
   F.window(q,{glass:'glass',shade:0xffffff,col:i%2?0x55524d:white,cols:[q.u0+1.45,q.u0+2.65],rows:[2.2],sash:[[1,0]],d:-.16})
   F.room(q.u0-.1,q.u1+.1,.12,2.8,-.3,3);F.lamp((q.u0+q.u1)/2);goods(F,q.u0+.15,q.u0+1.3,.1,-1,i%2?'rail':'shelf');goods(F,q.u0+2.8,q.u1-.15,.1,-1,i%2?'shelf':'rail')
   F.box('stone',q.u0-.1,q.u1+.1,-.3,.14,0,.38,0xb5b0a6)
  })
  for(const q of up)F.window(q,{cols:[q.u0+1.23,q.u0+2.47],rows:[4.7],d:-.18,sill:.1})
  F.box('stone',0,L,2.95,3.3,0,1.1,0xb9b4a9)
  F.box('stone',-.05,L+.05,top-.32,top+.16,-.22,.34,0xc9c5bb)
  front(s1,v1,1,0,y).wall('plaster',[[0,-.8],[L,-.8],[L,top],[0,top]],0,0xbdb8ad)
  front(s0,v1,0,-1,y).wall('plaster',[[0,-.8],[s1-s0,-.8],[s1-s0,top],[0,top]],0,0xbdb8ad)
  front(s1,v0,0,1,y).wall('plaster',[[0,5.5],[s1-s0,5.5],[s1-s0,top],[0,top]],0,0xb7b2a7)
  const Q=(s,q,h)=>point(s,q,y+h)
  poly('stone',[[s0,v0],[s0,v1],[s1,v1],[s1,v0]].map(q=>Q(...q,top)),0xd8d6cf)
  for(const [p,q] of [[[s0,v1],[s1,v1]],[[s1,v1],[s1,v0]],[[s1,v0],[s0,v0]]])beam('stone',Q(...p,top+.06),Q(...q,top+.06),.22,.2,0xc9c5bb)
  for(const s of [78.2,82.4,86.8])for(const q of [-31,-36.5,-42,-47.5])for(const [i,j] of [[-.14,-.14],[.14,-.14],[-.14,.14],[.14,.14]])
   pipe('metal',[Q(s+i,q+j,top),Q(s+i*1.1,q+j,top+.75+.2*rnd())],.011,0x6b4a3a,5)
 }
 b.finish()
 // One closed solid per body. The slot between them is too narrow to enter.
 const solid=p=>D.blocks.push([p.map(q=>court(...q)),0])
 solid([[74.5,-28],[74.5,-17],[76.9,-14.6],[89,-14.6],[89,-28]])
 solid([[88.3,peach.back],[117.2,peach.back],[117.2,-14.6],[88.3,-14.6]])
 return b
}
