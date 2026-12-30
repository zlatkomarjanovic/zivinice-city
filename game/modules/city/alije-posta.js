// BH Pošta, Alije Izetbegovića 12 to 16: the building of the seventies with its barrel portal, the
// yard in front, the kiosk Jasna and the terrace of the restaurant on the north side.
// Source: ../Reference/Master/posta.md (nine Street View views of September 2025, satellite, one photograph of the
// entrance). Heights, the north, east and south walls and the row of cars are estimates.
import {area,face,place,plan,deck} from './alije-kit.js'
export const POST=238959776
const A=[81.72,-140.42],B=[89.91,-119.19],DEEP=21.9
export const front=face(A,B)
const L=front.l,FLOOR=.62,EAVE=10.4
// Portal: axis, inner and outer radius of the vault, depth.
const AXIS=7.6,IN=2.08,OUT=2.45,REACH=2.05,SPRING=2.62
export function post(city){
 const {D,ground}=city,K=area(city,front,'BH Pošta'),{box,wall,window,slab,poly}=K
 // Highest ground along the walls carries the floor, the base goes down to the lowest.
 const G=Math.max(...[0,6,12,18,L].flatMap(s=>[K.g(s,1),K.g(s,-DEEP)])),LOW=Math.min(...[0,6,12,18,L].flatMap(s=>[K.g(s,1),K.g(s,-DEEP)]))-.4
 const Y=G+FLOOR,at=h=>G+h
 // ---- west side, to the street ----
 const low=(u,U)=>({u,U,y:at(1.55),Y:at(3.1)}),strip=(u,U)=>({u,U,y:at(3.95),Y:at(4.6)}),up=(u,U)=>({u,U,y:at(6.15),Y:at(7.75)}),attic=(u,U)=>({u,U,y:at(8.5),Y:at(9)})
 const skin=[[at(.55),'stoneBase']]
 const frameUp=(F,q)=>{const o=.25,w=.19;for(const [a,b,c,d] of [[q.u-w,q.U+w,q.Y,q.Y+w],[q.u-w,q.U+w,q.y-w,q.y],[q.u-w,q.u,q.y,q.Y],[q.U,q.U+w,q.y,q.Y]])slab(F,'surround',a,b,c,d,0,o)}
 const iron=(F,q)=>K.fine(()=>{const n=Math.round((q.U-q.u)/.135);for(let i=0;i<=n;i++)slab(F,'signWhite',q.u+(q.U-q.u)*i/n-.008,q.u+(q.U-q.u)*i/n+.008,q.y-.03,q.Y+.03,.05,.066);for(const y of [q.y+.12,(q.y+q.Y)/2,q.Y-.12])slab(F,'signWhite',q.u-.05,q.U+.05,y-.012,y+.012,.045,.07)})
 const glaze=(F,holes,base={})=>holes.forEach((q,i)=>window(F,q,{depth:.16,pattern:q.n??2,curtain:i%3===1?['curtain',.05,.5]:i%3===2?['curtain',.45,.95]:'',...base}))
 // The four white fields between the bricks, each with its own openings.
 const portalHole={u:AXIS-IN-4.5,U:AXIS+IN-4.5,y:Y,Y:at(SPRING+IN),arch:true,rise:IN}
 const fields=[
  {a:4.5,b:10.6,low:[],strip:[],up:[up(1.75,4.35)],attic:[attic(1.75,4.35)],hole:[portalHole]},
  {a:12.6,b:L,low:[low(.55,3.05),low(4.1,6.6),low(7.45,9.75)],strip:[strip(.55,3.05),strip(4.1,6.6),strip(7.45,9.75)],up:[up(.5,3.1),up(4.05,6.65),up(7.4,9.8)],attic:[attic(.5,3.1),attic(4.05,6.65),attic(7.4,9.8)],hole:[]}
 ]
 for(const q of fields){
  const F=wall('render',[q.a,0],[q.b,0],LOW,at(9.55),[...q.low,...q.strip,...q.up,...q.attic,...q.hole],{skin})
  glaze(F,q.low);glaze(F,q.strip,{sill:'',frame:'aluDark'});glaze(F,q.up);glaze(F,q.attic,{sill:'',frame:'aluDark'})
  q.up.forEach(h=>frameUp(F,h));q.low.forEach(h=>iron(F,h))
  for(const h of q.low.slice(0,2))K.ac(F,h.u+.6,at(5.05),0)
 }
 // Brick fields stand five centimetres in front of the render.
 for(const [a,b] of [[0,4.5],[10.6,12.6]]){box('brick',a,LOW+.9,-.1,b,at(9.55),.06,'nb');box('stoneBase',a,LOW,-.1,b,LOW+.95,.08,'nb')}
 for(const s of [16.15,20])box('brick',s-.3,at(1.2),-.05,s+.3,at(9.55),.05,'nb')
 const W=K.plane([0,.06],[L,.06])
 K.board(W,.75,3.75,at(4),at(7.1),{bg:'#d8662a',fg:'#fff6e6',text:'1. SPRAT\nKONJUH\nTERETANA I KLUB\nPON - SUB',small:.72,fill:.8},{thick:.04,edge:'signWhite'})
 // ---- barrel portal ----
 {
  const n=20,pt=(r,i)=>{const a=Math.PI*(1-i/n);return [AXIS+r*Math.cos(a),at(SPRING)+r*Math.sin(a)]},R=REACH
  for(const [r,k] of [[AXIS-OUT,-1],[AXIS+IN,1]])box('creamWall',r,LOW,0,r+OUT-IN,at(SPRING),R,'nt')
  for(let i=0;i<n;i++){
   const [a,b]=pt(OUT,i),[c,d]=pt(OUT,i+1),[e,f]=pt(IN,i),[g,h]=pt(IN,i+1),m=Math.PI*(1-(i+.5)/n),o=[Math.cos(m),Math.sin(m),0]
   poly('creamWall',[[a,b,R],[c,d,R],[g,h,R],[e,f,R]],[0,0,1]);poly('creamWall',[[e,f,0],[g,h,0],[g,h,R],[e,f,R]],o.map(v=>-v))
   // Brown sheet on the back of the vault, lapped over its front edge.
   const [p,q]=pt(OUT+.05,i),[u,v]=pt(OUT+.05,i+1);poly('brownTin',[[p,q,-.02],[u,v,-.02],[u,v,R+.07],[p,q,R+.07]],o)
   poly('brownTin',[[p,q,R+.07],[u,v,R+.07],[c+(u-c)*-.6,d+(v-d)*-.6,R+.07],[a+(p-a)*-.6,b+(q-b)*-.6,R+.07]],[0,0,1]);poly('brownTin',[[a,b,R+.005],[c,d,R+.005],[c,d,R+.07],[a,b,R+.07]],o.map(v=>-v))
   if(i%5===0)K.bar('brownTinRib',[p,q,-.02],[p,q,R+.06],.05,.05)
  }
  for(const s of [AXIS-OUT-.05,AXIS+OUT-.02])box('brownTin',s,at(SPRING)-.12,-.02,s+.07,at(SPRING)+.03,R+.07)
  // Glazed wall in the arch: bars of white steel, a fan of bars in the round light, double door.
  const o=-.12,P=(s,y,t=o)=>[s,y,t],bar=(a,b,w=.05)=>K.bar('signWhite',P(...a),P(...b),w,.05),T=at(3.02),H=at(SPRING)
  const line=Array.from({length:n+1},(_,i)=>pt(IN-.02,i)),fan=[[AXIS-IN,Y],[AXIS+IN,Y],...line.slice().reverse()]
  poly('glass',fan.map(q=>P(q[0],q[1],o-.02)),[0,0,1])
  for(let i=0;i<n;i++)bar(line[i],line[i+1],.07)
  for(const s of [AXIS-IN+.03,AXIS+IN-.03])bar([s,Y],[s,H],.07)
  bar([AXIS-IN,T],[AXIS+IN,T],.08);bar([AXIS-IN,Y+.06],[AXIS+IN,Y+.06],.1)
  for(const s of [-1.45,-.86,0,.86,1.45])bar([AXIS+s,Y],[AXIS+s,T],s?.07:.05)
  K.fine(()=>{
   for(let i=1;i<12;i++){const a=Math.PI*i/12,r=.42;bar([AXIS+r*Math.cos(a),T+r*Math.sin(a)*.9],[AXIS+(IN-.05)*Math.cos(a),H+(IN-.05)*Math.sin(a)],.022)}
   for(let i=0;i<10;i++){const a=Math.PI*i/10,b=Math.PI*(i+1)/10;bar([AXIS+.42*Math.cos(a),T+.38*Math.sin(a)],[AXIS+.42*Math.cos(b),T+.38*Math.sin(b)],.03);bar([AXIS+1.2*Math.cos(a),T+1.12*Math.sin(a)],[AXIS+1.2*Math.cos(b),T+1.12*Math.sin(b)],.022)}
   for(const k of [-1,1]){for(let i=1;i<5;i++)bar([AXIS+k*i*.172,Y+.12],[AXIS+k*i*.172,T],.02);for(const y of [.95,1.6])bar([AXIS+k*.03,Y+y],[AXIS+k*.83,Y+y],.03);K.tube('stainless',[[AXIS+k*.1,Y+.8,o+.1],[AXIS+k*.1,Y+1.35,o+.1]],.016,8);for(let i=1;i<4;i++)bar([AXIS+k*(.86+i*.147),Y+.12],[AXIS+k*(.86+i*.147),T],.02)}
  })
  // Oval board with the post horn hanging in the arch.
  const oval=(r,q,t)=>Array.from({length:32},(_,i)=>{const a=2*Math.PI*i/32;return [AXIS+r*Math.cos(a),at(3.86)+q*Math.sin(a),t]})
  poly('signYellow',oval(.98,.56,1.42),[0,0,1]);poly('signYellow',oval(.98,.56,1.3),[0,0,-1])
  oval(.98,.56,1.42).forEach((a,i,l)=>{const b=l[(i+1)%32],c=oval(.98,.56,1.3);poly('goldDark',[a,b,c[(i+1)%32],c[i]],[a[0]-AXIS,(a[1]-at(3.86))*2,0])})
  for(const s of [-.5,.5])K.tube('steel',[[AXIS+s,at(4.3),1.36],[AXIS+s,at(4.62),1.36]],.012,6)
  const S=K.plane([0,1.42],[L,1.42]);K.board(S,AXIS-.96,AXIS+.96,at(3.31),at(4.41),HORN,{thick:0,o:.002})
  const back=K.plane([L,1.3],[0,1.3]);K.board(back,L-AXIS-.96,L-AXIS+.96,at(3.31),at(4.41),HORN,{thick:0,o:.002})
  K.lamp([AXIS,at(4.3),.9],{radius:6.5,power:2.6,hex:0xffe9c4});box('glow',AXIS-.16,at(4.62),.5,AXIS+.16,at(4.66),.8)
  // Hall of counters behind the glass, open to the eye.
  const I=K.plane([AXIS-IN-2.2,-.2],[AXIS+IN+3.6,-.2]),w=I.l,deep=6.4,rear=K.shift(I,-deep),l=K.leftOf(I,0,0),r=K.rightOf(I,w,-deep),top=at(4.75)
  K.fine(()=>{
   K.floorQuad(I,'lightTile',0,w,-deep,0,Y+.002);K.floorQuad(I,'shopCeil',0,w,-deep,0,top,true)
   K.quad(rear,'shopWall',0,w,Y,top,0);K.quad(l,'shopWall',0,deep,Y,top,0);K.quad(r,'shopWall',0,deep,Y,top,0);K.quad(rear,'signYellow',.4,w-.4,at(3.2),at(3.9),.02)
   K.board(rear,w/2-1.6,w/2+1.6,at(3.28),at(3.82),{bg:'#e0a91f',fg:'#1d2f5c',text:'BH POŠTA',lit:true},{thick:.02,o:.02})
   const c=-deep+1.7;slab(I,'counter',.6,w-.6,Y,Y+1.05,c,c+.6);slab(I,'gYellow',.6,w-.6,Y+.5,Y+.62,c+.6,c+.61,'r')
   for(let v=1.2;v<w-1;v+=1.5){slab(I,'glass',v-.55,v+.55,Y+1.05,Y+1.75,c+.42,c+.44);slab(I,'gDark',v-.2,v+.2,Y+1.08,Y+1.38,c+.1,c+.13);K.board(I,v-.2,v+.2,Y+1.8,Y+2,{bg:'#1d2f5c',fg:'#f2f2ee',text:String(1+Math.round((v-1.2)/1.5))},{thick:.02,o:c+.42})}
   K.rack(rear,.4,w-.4,Y+.1,{tiers:5,step:.42,keys:['gTan','gBrown','gWhite','gYellow'],w:[.2,.5]})
   K.rack(l,1,deep-2.2,Y+.4,{tiers:8,step:.2,deep:.3,keys:['gYellow'],w:[.24,.25],h:[.85,.86],fill:1})
   for(const v of [1.4,3.4])for(const k of [0,.55,1.1])K.chair(I,w-1.1-k,-v,Y,'gBlue',v>2?1:-1)
   for(const v of [1.7,4.6,w-1.4])for(const d of [1.6,4.2])slab(I,'glowCool',v-.6,v+.6,top-.05,top-.02,-d-.1,-d+.1,'t')
   for(const v of [2.6,w-2.4])K.lamp(I.W(v,top-.5,-2.6),{hex:0xf3f6ff,radius:8,power:2.6,floor:.36})
  })
  // Office hours beside the door, flag above on the left.
  const J=K.plane([0,.02],[L,.02]);K.board(J,AXIS+OUT+.12,AXIS+OUT+.62,at(1.75),at(2.35),{bg:'#f2f0e8',fg:'#1d2f5c',text:'BH POŠTA\nRADNO VRIJEME\nPON - PET 08 - 19\nSUBOTA 08 - 14',small:.62,fine:2},{thick:.03,edge:'signWhite'})
  K.tube('steel',[[4.95,at(5.15),.05],[4.35,at(6.7),1.25]],.022,8)
  const cloth={paint:flag},a=[4.9,at(5.3),.13],b=[4.4,at(6.6),1.15],fall=(q,k)=>[q[0]-.95*k,q[1]-.32*k,q[2]+.1*k]
  for(const back_ of [false,true]){const q=[a,fall(a,1),fall(b,1),b];K.signs.add(cloth,(back_?[q[0],q[1],q[2],q[3]]:[q[1],q[0],q[3],q[2]]).map(K.world),K.dir(back_?[.6,0,-.8]:[-.6,0,.8]))}
 }
 // Platform with four steps, the long ramp to the north with its brown handrail.
 {
  const S0=AXIS-OUT-.1,S1=AXIS+OUT+.1,T0=REACH+.35
  box('slab',S0,LOW,0,S1,Y,T0,'nb');box('lightTile',S0+.02,Y,.0,S1-.02,Y+.012,T0-.04,'nb')
  for(let i=0;i<3;i++){const y=at(FLOOR*(3-i)/4);box('step',S0,LOW,T0+i*.33,S1,y,T0+(i+1)*.33,'nb')}
  const R0=-3.1,t0=.35,t1=1.72,h=s=>Math.min(Y,at(0)+(s-R0)/(S0-R0)*FLOOR)
  for(let i=0;i<8;i++){const a=R0+(S0-R0)*i/8,b=R0+(S0-R0)*(i+1)/8;poly('slab',[[a,h(a),t0],[b,h(b),t0],[b,h(b),t1],[a,h(a),t1]],[0,1,0]);poly('stoneBase',[[a,LOW,t1],[b,LOW,t1],[b,h(b),t1],[a,h(a),t1]],[0,0,1]);poly('stoneBase',[[a,LOW,t0],[b,LOW,t0],[b,h(b),t0],[a,h(a),t0]],[0,0,-1])}
  for(const t of [t0+.06,t1-.06]){
   const p=[[R0+.2,h(R0+.2),t],[S0,Y,t]];K.guard(p,'railBrown',{h:.95,r:.026,every:1.4,mid:1})
   K.tube('railBrown',[[R0+.2,h(R0+.2)+.95,t],[R0-.1,h(R0)+.93,t],[R0-.1,h(R0)+.05,t]],.026,8)
  }
  K.guard([[S1-.08,Y,.4],[S1-.08,Y,T0-.1],[S1-.08,at(.05),T0+.95]],'railBrown',{h:.95,r:.026,every:1.3})
  const Pw=(...q)=>q.map(p=>place(front,...p)),rise=y=>(x,z)=>y-ground(x,z)
  deck('Pošta',[[Pw([S0,-.1],[S1,-.1],[S1,T0],[S0,T0]),rise(Y)],...[0,1,2].map(i=>[Pw([S0,T0+i*.33],[S1,T0+i*.33],[S1,T0+(i+1)*.33],[S0,T0+(i+1)*.33]),rise(at(FLOOR*(3-i)/4))]),
   [Pw([R0,t0],[S0,t0],[S0,t1],[R0,t1]),(x,z)=>h(plan(front,x,z)[0])-ground(x,z)]])
  for(const [s,S] of [[AXIS-OUT,AXIS-IN],[AXIS+IN,AXIS+OUT]])K.solid([[s,-.1],[S,-.1],[S,REACH],[s,REACH]])
  for(const t of [t0+.06,t1-.06])K.solid([[R0-.1,t-.05],[S0,t-.05],[S0,t+.05],[R0-.1,t+.05]])
  K.put('prop_letterbox',AXIS+OUT+1.05,.45,0,1);K.put('prop_bin',AXIS+OUT+1.75,.55,0,1)
 }
 // ---- the other three sides: render with brick corners, rows of windows ----
 const side=(a,b,n,door)=>{
  const F0=K.plane(a,b),l=F0.l,holes=[],step=(l-6)/n
  for(let i=0;i<n;i++){const u=3+step*(i+.5);if(i!==door)holes.push({u:u-.95,U:u+.95,y:at(1.55),Y:at(3.05)});holes.push({u:u-.95,U:u+.95,y:at(6.15),Y:at(7.6)})}
  const gate=door===undefined?null:{u:3+step*(door+.5)-1.3,U:3+step*(door+.5)+1.3,y:at(.1),Y:at(3)};if(gate)holes.push(gate)
  const F=wall('render',a,b,LOW,at(9.55),holes,{skin})
  holes.filter(q=>q!==gate).forEach((q,i)=>{window(F,q,{depth:.16,pattern:1,curtain:i%4===1?['curtain',.05,.95]:''});if(q.y<at(2))iron(F,q)})
  if(gate){K.ringFaces(F,'render',[[gate.u,gate.y],[gate.U,gate.y],[gate.U,gate.Y],[gate.u,gate.Y]],0,-.3);slab(F,'greyTin',gate.u,gate.U,gate.y,gate.Y,-.36,-.3);K.fine(()=>{for(let y=gate.y+.12;y<gate.Y;y+=.12)slab(F,'greyTinRib',gate.u,gate.U,y,y+.02,-.3,-.285)});K.wallLamp(F,gate.U+.4,at(2.8),{power:1.6})}
  for(const [u,U] of [[0,2.2],[l-2.2,l]])slab(F,'brick',u,U,LOW+.9,at(9.55),-.02,.06,'rb')
  K.fine(()=>{K.ac(F,3.2,at(4.2));K.ac(F,l-3.4,at(4.2));K.ac(F,l/2,at(8.2))})
  for(const u of [2.5,l-2.5])K.tube('greyTin',[F.W(u,at(9.5),.12),F.W(u,at(.15),.12)],.055,10)
  return F
 }
 side([0,-DEEP],[0,0],5);side([L,0],[L,-DEEP],5,4);side([L,-DEEP],[0,-DEEP],5,1)
 for(const u of [4.62,10.48,12.72])K.tube('greyTin',[[u,at(9.5),.12],[u,at(.15),.12]],.05,10)
 // ---- raw concrete band, red fascia and hip roof ----
 {
  const e=.42,y0=at(9.5),y1=at(EAVE)
  for(const [s,t,S,T] of [[-e,0,L+e,e],[-e,-DEEP-e,L+e,-DEEP],[-e,-DEEP,0,0],[L,-DEEP,L+e,0]])box('rawBand',s,y0,t,S,y1,T)
  const g=.62,yf=y1+.24;for(const [s,t,S,T] of [[-g,e,L+g,g],[-g,-DEEP-g,L+g,-DEEP-e],[-g,-DEEP-e,-e,e],[L+e,-DEEP-e,L+g,e]])box('redTin',s,y1-.03,t,S,yf,T)
  const w=DEEP+2*g,rise=w/2*Math.tan(15*Math.PI/180),top=yf+rise,m=-DEEP/2,r0=-g+w/2,r1=L+g-w/2,a=Math.min(r0,(r0+r1)/2-.6),b=Math.max(r1,(r0+r1)/2+.6)
  const c=[[-g,yf,g],[L+g,yf,g],[L+g,yf,-DEEP-g],[-g,yf,-DEEP-g]],p=[a,top,m],q=[b,top,m],opt={rib:'redTinRib',pitch:.55,thick:.04}
  K.sheet('redTin',[c[0],c[1],q,p],opt);K.sheet('redTin',[c[2],c[3],p,q],opt);K.sheet('redTin',[c[3],c[0],p],opt);K.sheet('redTin',[c[1],c[2],q],opt)
  for(const [u,v] of [[c[0],p],[c[3],p],[c[1],q],[c[2],q],[p,q]])K.cap('redTinRib',u,v,.17)
  for(let i=0;i<4;i++){const u=c[i],v=c[(i+1)%4],o=i===0?[0,0,.09]:i===1?[.09,0,0]:i===2?[0,0,-.09]:[-.09,0,0];K.gutter('redTin',u.map((x,j)=>x+o[j]-(j===1?.02:0)),v.map((x,j)=>x+o[j]-(j===1?.02:0)),.08)}
  // Hatch, vents and the two masts.
  const roofAt=(s,t)=>yf+Math.min(s+g,L+g-s,g-t,t+DEEP+g)*Math.tan(15*Math.PI/180)
  box('greyTin',8,roofAt(8,-8)-.1,-9,9.2,roofAt(8,-8)+.55,-7.9);for(const [s,t] of [[5,-14],[14,-6],[17,-14]]){K.tube('greyTin',[[s,roofAt(s,t)-.1,t],[s,roofAt(s,t)+.8,t]],.14,12);K.tube('greyTin',[[s,roofAt(s,t)+.8,t],[s,roofAt(s,t)+.95,t]],.22,12)}
  const ms=L-4,mt=-DEEP+4.5,base=roofAt(ms,mt)-.25,H=12,leg=(i,y)=>{const a=i*2*Math.PI/3,r=.42-.24*y/H;return [ms+r*Math.cos(a),base+y,mt+r*Math.sin(a)]}
  for(let i=0;i<3;i++){for(let k=0;k<6;k++)K.tube('steel',[leg(i,k*2),leg(i,k*2+2)],.038,8,false);K.fine(()=>{for(let k=0;k<12;k++){K.tube('steel',[leg(i,k),leg((i+1)%3,k+1)],.016,6,false);K.tube('steel',[leg(i,k),leg((i+1)%3,k)],.014,6,false)}})}
  for(const y of [8.2,10.4])for(let i=0;i<3;i++){const a=i*2*Math.PI/3+.5,s=ms+.62*Math.cos(a),t=mt+.62*Math.sin(a);K.tube('machine',[[s,base+y,t],[s,base+y+1.45,t]],.13,10);K.tube('steel',[[ms,base+y+.4,mt],[s,base+y+.4,t]],.02,6)}
  K.tube('machine',[[ms+.5,base+6.6,mt],[ms+.62,base+6.6,mt]],.32,18);K.tube('gRed',[[ms,base+H,mt],[ms,base+H+.35,mt]],.05,8)
  const cs=5,ct=-5,cy=roofAt(cs,ct)-.2;K.tube('steel',[[cs,cy,ct],[cs,cy+4.4,ct]],.06,10)
  for(const y of [2.4,3.3,4.2]){const ring=K.ring(cs,ct,.5,14);ring.forEach((q,i)=>{const n=ring[(i+1)%14];K.tube('steel',[[q[0],cy+y,q[1]],[n[0],cy+y,n[1]]],.018,6,false)})}
  for(let i=0;i<8;i++){const a=i*Math.PI/4;K.tube('steel',[[cs+.5*Math.cos(a),cy+2.4,ct+.5*Math.sin(a)],[cs+.5*Math.cos(a),cy+4.2,ct+.5*Math.sin(a)]],.012,6,false)}
 }
 const root=K.done()
 D.places.push(['BH Pošta',...place(front,AXIS-3,12.5),1.78,.1])
 return root
}
const HORN={lit:true,paint:horn,shape:Array.from({length:32},(_,i)=>[.5+.5*Math.cos(i*Math.PI/16),.5+.5*Math.sin(i*Math.PI/16)])}
function horn(g,w,h){
 g.fillStyle='#e0a91f';g.fillRect(0,0,w,h)
 g.strokeStyle='#1d2f5c';g.lineWidth=h*.02;g.beginPath();g.ellipse(w/2,h/2,w*.46,h*.44,0,0,7);g.stroke()
 g.lineWidth=h*.07;g.lineCap='round';g.beginPath();g.arc(w*.47,h*.38,h*.15,0,7);g.stroke()
 g.beginPath();g.moveTo(w*.47,h*.53);g.lineTo(w*.66,h*.53);g.stroke();g.beginPath();g.fillStyle='#1d2f5c';g.moveTo(w*.64,h*.5);g.lineTo(w*.72,h*.42);g.lineTo(w*.72,h*.64);g.lineTo(w*.64,h*.56);g.fill()
 g.beginPath();g.moveTo(w*.47,h*.23);g.lineTo(w*.34,h*.23);g.stroke()
 g.font=`700 ${h*.2}px "Arial Black",Arial`;g.textAlign='center';g.textBaseline='middle';g.fillText('BH POŠTA',w/2,h*.78,w*.62)
}
// Blue field, yellow triangle, a row of stars along its long side.
export function flag(g,w,h){
 g.fillStyle='#1f3f8f';g.fillRect(0,0,w,h);g.fillStyle='#e3b72b';g.beginPath();g.moveTo(w*.26,0);g.lineTo(w*.78,0);g.lineTo(w*.78,h);g.fill()
 g.fillStyle='#f3f2ec';for(let i=0;i<8;i++){const x=w*(.17+i*.074),y=h*(.04+i*.135),r=h*.055;g.beginPath();for(let k=0;k<10;k++){const a=-Math.PI/2+k*Math.PI/5,q=k%2?r*.42:r;g[k?'lineTo':'moveTo'](x+q*Math.cos(a),y+q*Math.sin(a))}g.fill()}
}
