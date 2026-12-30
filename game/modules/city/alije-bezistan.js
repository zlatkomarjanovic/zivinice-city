// Bezistan, corner of Alije Izetbegovića and Meše Selimovića: shops all round, a passage with columns
// through the middle to the yard of the post office, two storeys of offices, a dark mansard.
// Source: ../Reference/Master/posta.md (Street View from five points, September 2025). Outline from the map. Which
// shop has which room behind it, the shops inside the passage and the north side are estimates.
import {area,face,place,deck} from './alije-kit.js'
export const BAZAAR=238959778
const SW=[84.4,-97.5],SE=[118.1,-110.1]
export const south=face(SW,SE)
const L=south.l,W=14.02,P0=15.7,P1=20.3,MID=(P0+P1)/2
const {cos,sin,PI,max,min,round}=Math
export function bezistan(city){
 const {D,ground,scene}=city,K=area(city,south,'Bezistan'),{box,wall,window,slab,poly}=K
 // The kit model with its empty boards and the loose portal parts of older rounds go.
 for(const name of ['landmark_bezistan','Bezistan · prilaz i portali'])for(const o of scene.children.filter(o=>o.name===name)){o.visible=false;scene.remove(o)}
 const rim=[0,9,18,27,L].flatMap(s=>[K.g(s,.6),K.g(s,-W-.6)]),Y=max(...rim)+.36,LOW=min(...rim)-.5,at=h=>Y+h
 const TOP=4.15,CORNICE=12.05
 const S=K.plane([0,0],[L,0]),N=K.plane([L,-W],[0,-W]),V=K.plane([0,-W],[0,0]),E=K.plane([L,0],[L,-W])
 // ---- ground floor: rendered courses half a metre high with open joints ----
 function courses(F,holes,l){
  for(let k=0;k<8;k++){
   const y=at(.5*k),Y1=min(at(TOP),y+.5),cut=holes.filter(q=>q.y<Y1-.01&&q.Y>y+.01).sort((a,b)=>a.u-b.u);let u=0
   for(const q of [...cut,{u:l,U:l}]){if(q.u-u>.02)slab(F,'orangeWall',u,q.u,y+.018,Y1-.018,0,.04,'r');u=max(u,q.U)}
  }
 }
 const front=(F,units)=>{
  const holes=units.map(q=>({y:q.sill?at(q.sill):Y,Y:at(q.top||3),...q}))
  wall('groove',F.W(0,0).filter((_,i)=>i!==1),F.W(F.l,0).filter((_,i)=>i!==1),Y,at(TOP),holes)
  slab(F,'stoneBase',0,F.l,LOW,Y,-.1,.05,'rb');courses(F,holes,F.l)
  holes.forEach((q,i)=>{
   if(q.kind)K.shop({...F,key:'orangeWall'},q,{depth:4.9,recess:.32,porch:q.porch??1,frame:q.frame||'aluWhite',riserKey:q.riserKey||'brownTile',door:q.door??'centre',leaf:q.leaf||1,kind:q.kind,power:2.6})
   if(q.sign)K.board(F,q.u+.1-(q.wide||0),q.U-.1+(q.wide||0),at(3.12),at(q.high||3.86),q.sign,{o:.04,thick:.12,edge:q.edge||'signWhite'})
   if(q.awning)K.awning(F,q.u,q.U,at(3),{keys:q.awning,reach:1.15,o:.05})
  })
  return holes
 }
 const red={bg:'#8f1f24',fg:'#f6efe2',lit:true}
 const west=front(V,[
  {u:.7,U:4.4,kind:'paint',door:'right',sign:{...red,text:'SAMOLJEPLJIVE FOLIJE | TAPETE'},frame:'timber'},
  {u:5.1,U:7.7,kind:'grocery',door:'left',sign:{bg:'#e3b52e',fg:'#7a1c1c',text:'AKCIJA\nSVE ZA KUĆU',small:.7,lit:true},high:3.9},
  {u:8.3,U:9.9,kind:'office',door:'centre',sign:{bg:'#f0efe9',fg:'#1f3f7f',text:'AUTO ŠKOLA\nM-ASTOR',small:.9,lit:true},high:3.95},
  {u:10.5,U:13.3,kind:'bakery',door:false,awning:['canvasRed','canvasWhite']}])
 const front_=front(S,[
  {u:.7,U:4.7,kind:'bakery',door:'right',awning:['canvasRed','canvasWhite']},
  {u:5.4,U:8.6,kind:'optics',door:'left',sign:{bg:'#f2f1ec',fg:'#1f5d7a',paint:glasses,lit:true}},
  {u:9.3,U:13.6,kind:'shoes',door:'centre',leaf:2,sign:{bg:'#f4f1ea',fg:'#c02026',text:'OBUĆA DANIS',lit:true}},
  {u:P0,U:P1,top:3.5},
  {u:22.2,U:26.2,kind:'pharmacy',door:'centre',leaf:2,porch:1.25,frame:'alu',sign:{bg:'#2a62a6',fg:'#f3d9b8',text:'APOTEKA',lit:true}},
  {u:26.9,U:30,kind:'office',door:'right',sign:{bg:'#efece2',fg:'#26282b',text:'KOPIRNICA',lit:true}},
  {u:30.7,U:33.6,kind:'clothes',door:'left',sign:{bg:'#3b2140',fg:'#f3e7f0',text:'BUTIK',lit:true}},
  {u:34.3,U:35.5,top:2.5}])
 const back=front(N,[
  {u:1.4,U:3.6,kind:'office',door:'left',porch:0,frame:'aluDark',sign:{bg:'#e9e7df',fg:'#26282b',text:'KNJIGOVODSTVO',lit:false}},
  {u:4.6,U:5.9,top:1.9,sill:.95},{u:7,U:9.6,kind:'hair',door:'right',porch:.6,sign:{bg:'#26282b',fg:'#e9b9c9',text:'FRIZERSKI SALON',lit:true}},{u:10.6,U:11.9,top:1.9,sill:.95},{u:12.9,U:14.1,top:1.9,sill:.95},
  {u:L-P1,U:L-P0,top:3.5},{u:21.4,U:24.4,kind:'phones',door:'left',porch:.6,sign:{bg:'#1d3f78',fg:'#f3f3ee',text:'SERVIS MOBITELA',lit:true}},{u:25.6,U:26.9,top:1.9,sill:.95},{u:28,U:30.6,kind:'empty',door:'centre',porch:0},{u:31.9,U:33.1,top:2.4}])
 const east=front(E,[{u:3.1,U:4.6,top:2.4,sill:.9},{u:9.4,U:10.9,top:2.4,sill:.9}])
 for(const [F,list] of [[N,back],[E,east]])for(const q of list)if(q.sill){window(F,q,{depth:.2,reveal:'orangeWall',pattern:1});K.fine(()=>{for(let v=q.u+.1;v<q.U;v+=.14)slab(F,'iron',v-.008,v+.008,q.y,q.Y,.045,.06)})}
 // Plain doors to the stairs: south to the offices, north to the meters.
 for(const [F,q] of [[S,front_.at(-1)],[N,back.at(-1)]]){
  K.ringFaces(F,'orangeWall',[[q.u,q.y],[q.U,q.y],[q.U,q.Y],[q.u,q.Y]],.04,-.55);slab(F,'timber',q.u,q.U,q.y,q.Y,-.62,-.55);K.fine(()=>{for(const [a,b] of [[.25,1],[1.2,2]])slab(F,'brown',q.u+.18,q.U-.18,q.y+a,q.y+b,-.55,-.535);K.tube('stainless',[F.W(q.u+.16,q.y+1.05,-.49),F.W(q.u+.3,q.y+1.05,-.49)],.012,8)})
  K.wallLamp(F,(q.u+q.U)/2,q.Y+.18,{power:1.8});K.board(F,q.U+.12,q.U+.6,q.y+1.3,q.y+1.95,{bg:'#eceae3',fg:'#26282b',text:'I SPRAT\nADVOKAT\nOSIGURANJE\nPROJEKTNI BIRO',small:.7,fine:2},{o:.04,thick:.02})
 }
 // The old red letters of the bakery on both fronts, the K is missing and has left its shade.
 for(const [F,a,b] of [[V,10.6,13.2],[S,.9,4.4]])K.board(F,a,b,at(3.16),at(3.86),{film:true,paint:pekara},{o:.045,thick:0})
 for(const [F,a] of [[S,2.9],[V,10.62]])K.board(F,a,a+.72,at(.62),at(1.72),{paint:menu},{o:-.33,thick:0})
 for(const [a,b,k] of [[13.75,15.45,0],[20.5,22,1],[33.75,34.2,2]])K.board(S,a,b,at(.25),at(k===2?1:1.75),{film:true,paint:(g,w,h)=>scrawl(g,w,h,k)},{o:.047,thick:0})
 // ---- passage ----
 {
  const w=P1-P0,ceil=at(3.62),A=K.plane([P0,0],[P0,-W]),B=K.plane([P1,-W],[P1,0]),head=at(3.5)
  // Side walls: seen from inside, a room for a shop on each side and flat pilasters.
  const room=(F,list)=>{const holes=list.map(q=>({y:Y,Y:at(2.75),...q}));wall('orangeWall',F.W(0,0).filter((_,i)=>i!==1),F.W(F.l,0).filter((_,i)=>i!==1),Y,ceil,holes)
   holes.forEach(q=>{K.shop({...F,key:'orangeWall'},q,{depth:4.2,recess:.12,porch:0,frame:'aluDark',door:q.door,kind:q.kind,riserKey:'brownTile',power:2.2});K.board(F,q.u+.1,q.U-.1,at(2.82),at(3.3),q.sign,{thick:.08})})
   for(const u of [.9,4.95,W-4.95,W-.9])slab(F,'moulding',u-.17,u+.17,Y,ceil,0,.09,'rtb');slab(F,'brownTile',0,F.l,Y,at(.12),0,.03,'rb')}
  room(A,[{u:5.5,U:8.5,kind:'clothes',door:'left',sign:{bg:'#5a2a4a',fg:'#f6e9f0',text:'BUTIK LADY',lit:true}}])
  room(B,[{u:5.5,U:8.5,kind:'books',door:'right',sign:{bg:'#224d3c',fg:'#f2efe2',text:'PAPIRNICA',lit:true}}])
  // Tiled floor with a dark border, plaster ceiling with beams and round lamps.
  box('brownTile',P0,LOW,-W,P1,Y,0,'ewb');K.floorQuad(S,'lightTile',P0+.35,P1-.35,-W+.35,-.35,Y+.006)
  K.floorQuad(S,'shopCeil',P0,P1,-W,0,ceil,true)
  for(const t of [-.16,-3.1,-5.4,-8.6,-10.9,-W+.16])box('moulding',P0,ceil-.24,t-.13,P1,ceil,t+.13,'t')
  for(const t of [-1.7,-4.3,-7,-9.7,-12.3]){K.tube('glow',[[MID,ceil-.07,t],[MID,ceil-.02,t]],.2,20);K.tube('steel',[[MID,ceil-.03,t],[MID,ceil,t]],.24,20);K.lamp([MID,ceil-.5,t],{radius:6.5,power:3,hex:0xffe0b4,floor:.3})}
  // Portals: two round columns on plinths with capitals carry a moulded beam, on both sides.
  for(const [t,o] of [[-.42,1],[-W+.42,-1]]){
   for(const s of [P0+.78,P1-.78]){
    box('moulding',s-.27,Y,t-.27,s+.27,at(.22),t+.27,'b');K.tube('moulding',[[s,at(.22),t],[s,at(.3),t]],.235,20,true);K.tube('creamWall',[[s,at(.3),t],[s,at(2.92),t]],.185,22,false)
    K.tube('moulding',[[s,at(2.92),t],[s,at(2.99),t]],.215,20);K.tube('moulding',[[s,at(2.99),t],[s,at(3.07),t]],.25,20);box('moulding',s-.29,at(3.07),t-.29,s+.29,at(3.2),t+.29)
   }
   box('moulding',P0,at(3.2),t-.26,P1,head+.13,t+.26)
   const F=o>0?S:N,m=o>0?MID:L-MID;for(const [a,b] of [[m-w/2-.3,m-w/2],[m+w/2,m+w/2+.3]])slab(F,'moulding',a,b,Y,at(3.5),0,.12,'rb');slab(F,'moulding',m-w/2-.42,m+w/2+.42,at(3.5),at(3.72),0,.2,'r')
   K.board(F,m-1.5,m+1.5,at(3.74),at(4.12),{bg:'#7a2320',fg:'#f3e2b4',text:'B E Z I S T A N',font:'Georgia,"Times New Roman",serif',lit:true},{o:.04,thick:.1})
   for(const u of [m-w/2-.62,m+w/2+.62])K.wallLamp(F,u,at(2.55),{hex:0xffd9a0,radius:6,power:2})
  }
  K.bench=0;for(const t of [-3.7,-10.3])for(const s of [P0+.32,P1-.32]){K.tube('starRed',[[s,Y,t],[s,at(.42),t]],.2,16);K.ball('plasticGreen',s,at(.62),t,.28,{n:14,m:8,sy:.9})}
 }
 // ---- moulded cornices, upper storeys ----
 const band=(key,y,Y1,p)=>{for(const [s,t,S1,T] of [[-p,0,L+p,p],[-p,-W-p,L+p,-W],[-p,-W,0,0],[L,-W,L+p,0]])box(key,s,at(y),t,S1,at(Y1),T,'')}
 for(const [y,Y1,p] of [[4.15,4.32,.1],[4.32,4.46,.2],[4.46,4.62,.33],[4.62,4.7,.27]])band('moulding',y,Y1,p)
 for(const [y,Y1,p] of [[11.75,11.92,.12],[12.05,12.2,.26],[12.2,12.4,.42],[12.4,12.5,.48]])band('moulding',y,Y1,p);band('creamWall',11.92,12.05,.08)
 // Pairs of windows in one raised white surround.
 const pair=(u,y)=>[{u:u-1.32,U:u-.17,y:at(y),Y:at(y+1.62)},{u:u+.17,U:u+1.32,y:at(y),Y:at(y+1.62)}]
 const upper=(F,mids,skip=()=>false,dirt=true)=>{
  const holes=mids.flatMap(u=>[5.55,9.05].flatMap((y,i)=>skip(u,i)?[]:pair(u,y)))
  wall('creamWall',F.W(0,0).filter((_,i)=>i!==1),F.W(F.l,0).filter((_,i)=>i!==1),at(4.7),at(11.8),holes)
  holes.forEach((q,i)=>window(F,q,{depth:.2,pattern:1,cross:.72,frame:i%9===4?'timber':'frame',curtain:i%4===1?['curtain',.04,.96]:i%4===3?['curtain',.5,.96]:''}))
  mids.forEach((u,j)=>[5.55,9.05].forEach((y,i)=>{
   if(skip(u,i))return
   const a=u-1.5,b=u+1.5;for(const [c,d,e,f,o] of [[a,b,y+1.62,y+1.8,.07],[a-.08,b+.08,y+1.8,y+1.88,.13],[a,u-1.32,y,y+1.62,.07],[u+1.32,b,y,y+1.62,.07],[u-.17,u+.17,y,y+1.62,.07],[a-.06,b+.06,y-.14,y,.13]])slab(F,'surround',c,d,at(e),at(f),0,o,'r')
   if((j+i)%2===0)K.ac(F,u+2.05,at(y+.1));if((j*3+i)%4===1)K.ac(F,u-2.1,at(y-.35))
   K.fine(()=>{for(let k=0;k<4;k++)slab(F,'gDark',u-.4+k*.24,u-.28+k*.24,at(y-.62),at(y-.5),.001,.004)})
  }))
  if(dirt)for(const u of [.18,F.l-.18])K.tube('greyTin',[F.W(u,at(11.9),.1),F.W(u,at(.2),.12)],.055,10,false)
 }
 upper(S,[3.1,7.9,12.6,MID,23.5,29,33.2],u=>u===MID||u===29);upper(N,[2.9,7.6,12.4,18,23.5,28.3,33.1]);upper(V,[2.7,7,11.3]);upper(E,[3.85,10.15])
 K.board(E,4.9,9.1,at(7.75),at(8.75),{bg:'#f1efe8',fg:'#1f4f94',text:'KNJIGOVODSTVENI BIRO\nVOĐENJE POSLOVNIH KNJIGA',small:.6},{thick:.03})
 // Round bay over the passage: balcony slab, curved glazing, dark tin roof.
 {
  const n=14,arc=(r,i,q=n)=>{const a=PI*i/q;return [MID-r*cos(a),r*sin(a)*.62]},slabR=2.35,r=1.72
  const half=(R)=>Array.from({length:n+1},(_,i)=>arc(R,i))
  const disc=(key,R,y,Y1,top=key)=>{const p=[...half(R),[MID+R,-.02],[MID-R,-.02]];K.prism(key,p,at(y),at(Y1),{top,bottom:true})}
  disc('greyWall',slabR,4.72,4.92,'greyTile')
  K.guard(half(slabR-.08).map(([s,t])=>[s,at(4.92),t]),'railDark',{h:1.02,bars:.12,r:.02,every:3,mid:0})
  for(const base of [4.92,8.55]){
   const y0=base,y1=base+(base<5?3.15:3.1)
   for(let i=0;i<n;i+=2){
    const [a,b]=arc(r,i),[c,d]=arc(r,i+2),F=K.plane([a,b],[c,d]),l=F.l
    slab(F,'surround',0,l,at(y0),at(y0+.55),-.12,0);slab(F,'surround',0,l,at(y1-.35),at(y1),-.12,0);for(const [m,M] of [[0,.06],[l-.06,l]])slab(F,'frame',m,M,at(y0+.55),at(y1-.35),-.1,0)
    slab(F,'frame',0,l,at(y0+1.75),at(y0+1.8),-.08,0);K.quad(F,'glassDark',.06,l-.06,at(y0+.55),at(y1-.35),-.05)
   }
  }
  disc('moulding',r+.12,8.07,8.55);disc('creamWall',r,4.9,4.93)
  // Curved roof of tin over the upper bay.
  for(let i=0;i<n;i++){const [a,b]=arc(r+.2,i),[c,d]=arc(r+.2,i+1),m=[(a+c)/2-MID,1.2,(b+d)/2];poly('darkTin',[[a,at(11.65),b],[c,at(11.65),d],[MID,at(12.6),-.05]],m);poly('darkTinRib',[[a,at(11.52),b],[c,at(11.52),d],[c,at(11.65),d],[a,at(11.65),b]],[m[0],0,m[2]]);K.fine(()=>K.bar('darkTinRib',[a,at(11.67),b],[MID,at(12.61),-.05],.04))}
  disc('moulding',r+.18,11.48,11.55)
  box('room',MID-r+.1,at(4.95),-1.2,MID+r-.1,at(11.4),-.05,'s')
 }
 // Second storey of the east half: arched window under its own round gable.
 {const q={u:27.9,U:30.1,y:at(9.05),Y:at(11.2),arch:true,rise:1.05},p={u:27.9,U:30.1,y:at(5.55),Y:at(7.3)};for(const h of [q,p]){const o=.012;slab(S,'surround',h.u-.18,h.U+.18,h.y-.14,h.y,0,.13,'r');for(const k of [0,1,2]){const u=h.u+(h.U-h.u)*k/3;slab(S,'frame',u,u+(h.U-h.u)/3,h.y,h.Y-(h.arch?.75:0),o,.05,'r');K.quad(S,'glassDark',u+.07,u+(h.U-h.u)/3-.07,h.y+.07,h.Y-(h.arch?.82:.07),.055)}}
  const line=K.archLine(q,0,16);K.poly('frame',line.map(a=>S.W(a[0],a[1],.05)),S.out);const inner=K.archLine(q,.08,16);K.poly('glassDark',inner.map(a=>S.W(a[0],a[1],.055)),S.out)
  for(let i=0;i<line.length-1;i++)K.bar('surround',S.W(line[i][0],line[i][1]+.05,.05),S.W(line[i+1][0],line[i+1][1]+.05,.05),.12,.14)}
 // ---- semicircular gables, mansard with glass pyramids ----
 for(const [s,r] of [[MID,2.3],[29,1.9]]){
  const n=20,y=at(12.5),p=i=>[s-r*cos(PI*i/n),y+r*.86*sin(PI*i/n)],pts=Array.from({length:n+1},(_,i)=>p(i))
  for(const [t,k] of [[.12,1],[-2.2,-1]])poly('renderClean',pts.map(([a,b])=>[a,b,t]),[0,0,k])
  for(let i=0;i<n;i++){const [a,b]=p(i),[c,d]=p(i+1),m=PI*(i+.5)/n,o=[-cos(m),sin(m),0],R=1.05,q=(v,w)=>[s+(v-s)*R,y+(w-y)*R]
   const [e,f]=q(a,b),[g,h]=q(c,d);poly('darkTin',[[e,f,.24],[g,h,.24],[g,h,-2.3],[e,f,-2.3]],o);poly('moulding',[[a,b,.2],[c,d,.2],[g,h,.2],[e,f,.2]],[0,0,1]);poly('moulding',[[a,b,.12],[c,d,.12],[c,d,.2],[a,b,.2]],o.map(v=>-v))}
  K.tube('moulding',[[s,y+r*.38,.12],[s,y+r*.38,.17]],.34,24);K.tube('glassDark',[[s,y+r*.38,.17],[s,y+r*.38,.18]],.26,24)
 }
 {
  const y0=at(12.5),y1=at(15),e=.3,i=1.35,a=[[-e,e],[L+e,e],[L+e,-W-e],[-e,-W-e]],b=[[i,-i],[L-i,-i],[L-i,-W+i],[i,-W+i]]
  for(let k=0;k<4;k++){const m=(k+1)%4;K.sheet('darkTin',[[a[k][0],y0,a[k][1]],[a[m][0],y0,a[m][1]],[b[m][0],y1,b[m][1]],[b[k][0],y1,b[k][1]]],{rib:'darkTinRib',pitch:.6,thick:.05});K.cap('darkTinRib',[a[k][0],y0,a[k][1]],[b[k][0],y1,b[k][1]],.14)}
  poly('flatRoof',b.map(([s,t])=>[s,y1,t]),[0,1,0]);for(let k=0;k<4;k++){const m=(k+1)%4;K.bar('darkTinRib',[b[k][0],y1+.06,b[k][1]],[b[m][0],y1+.06,b[m][1]],.2,.16)}
  for(const s of [9.2,26.8]){
   const r=1.9,h=2.1,t=-W/2;box('surround',s-r-.15,y1,t-r-.15,s+r+.15,y1+.42,t+r+.15,'b')
   const c=[[s-r,t+r],[s+r,t+r],[s+r,t-r],[s-r,t-r]],B=y1+.42
   c.forEach((p,k)=>{const q=c[(k+1)%4],o=[(p[0]+q[0])/2-s,r*.9,(p[1]+q[1])/2-t];poly('skylight',[[p[0],B,p[1]],[q[0],B,q[1]],[s,B+h,t]],o);K.bar('frame',[p[0],B,p[1]],[s,B+h,t],.08);K.bar('frame',[p[0],B+.03,p[1]],[q[0],B+.03,q[1]],.09)
    for(const f of [.33,.67]){const g=[p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f],v=f<.5?f*3*.98:(1-f)*3*.98;K.fine(()=>K.bar('frame',[g[0],B,g[1]],[g[0]+(s-g[0])*.62,B+h*.62,g[1]+(t-g[1])*.62],.045))}})
  }
  for(const [s,t] of [[4,-4],[15.5,-9.5],[21,-4.4],[32,-9.6]]){box('brickOld',s-.35,y1-.1,t-.35,s+.35,y1+1.25,t+.35,'b');box('slab',s-.45,y1+1.25,t-.45,s+.45,y1+1.34,t+.45)}
  // Dormer windows in the slope, four on each long side.
  for(const [F,off] of [[S,0],[N,0]])for(const u of [4.6,11,23.4,33]){const w=1.1;slab(F,'surround',u-w/2,u+w/2,at(12.85),at(14.25),-1.5,-.18,'rb');slab(F,'darkTin',u-w/2-.1,u+w/2+.1,at(14.25),at(14.34),-1.6,-.06);K.quad(F,'glassDark',u-w/2+.1,u+w/2-.1,at(12.98),at(14.12),-.172);slab(F,'frame',u-.03,u+.03,at(12.98),at(14.12),-.18,-.16,'r')}
 }
 // ---- terrace in the west with steps and a red rail, low steps along the long sides ----
 const run=(F,a,b,o1,o2,key='brownTile')=>{slab(F,'slabOld',a,b,LOW,Y-.03,0,o1,'rb');slab(F,key,a,b,Y-.03,Y,0,o1+.03,'r');slab(F,'slabOld',a,b,LOW,Y-.21,o1,o2,'rb');slab(F,key,a,b,Y-.21,Y-.18,o1,o2+.03,'r')}
 run(V,0,W,1.32,1.66);run(S,0,L,.46,.98,'step');run(N,0,L,.46,.98,'step')
 const redRail=[[.05,.12],[.05,1.22],[2.9,1.22]].map(([u,o])=>V.W(u,Y,o));K.guard(redRail,'railRed',{h:.95,mid:2,r:.024,every:1.2})
 K.fine(()=>{for(const [u,o,k,h] of [[.5,.35,'gWhite',.36],[.95,.35,'gBlue',.36],[1.4,.4,'gWhite',.3],[.7,.75,'gYellow',.3],[1.15,.8,'gRed',.3]])K.tube(k,[V.W(u,Y,o),V.W(u,Y+h,o)],.16,14)})
 // ---- walls for the walker, in two halves with a way through ----
 const notch=(units,flip)=>units.filter(q=>q.kind&&(q.porch??1)>.5).map(q=>{const wide=q.leaf>1?1.7:1,a=q.door==='left'?q.u+.12:q.door==='right'?q.U-.12-wide:(q.u+q.U)/2-wide/2;return flip?[L-a-wide,L-a,q.porch??1]:[a,a+wide,q.porch??1]})
 const cutS=notch(front_,false),cutN=notch(back,true)
 const half=(a,b)=>[[a,0],...cutS.filter(n=>n[0]>a&&n[1]<b).sort((p,q)=>p[0]-q[0]).flatMap(([u,U,d])=>[[u,0],[u,-d-.3],[U,-d-.3],[U,0]]),[b,0],[b,-W],...cutN.filter(n=>n[0]>a&&n[1]<b).sort((p,q)=>q[0]-p[0]).flatMap(([u,U,d])=>[[U,-W],[U,-W+d+.3],[u,-W+d+.3],[u,-W]]),[a,-W]]
 const world=p=>p.map(q=>place(south,...q)),row=D.blocks.find(b=>b[1]===BAZAAR)
 if(row){row[0]=world(half(0,P0));D.blocks.push([world(half(P1,L)),BAZAAR,...row.slice(2)])}
 for(const t of [-.42,-W+.42])for(const s of [P0+.78,P1-.78])D.circles?.push([...place(south,s,t),.24])
 for(const t of [-3.7,-10.3])for(const s of [P0+.32,P1-.32])D.circles?.push([...place(south,s,t),.24])
 const up=y=>(x,z)=>y-ground(x,z)
 deck('Bezistan',[[world([[P0-.1,.1],[P1+.1,.1],[P1+.1,-W-.1],[P0-.1,-W-.1]]),up(Y)],[world([[-1.35,.0],[0,0],[0,-W],[-1.35,-W]]),up(Y)],[world([[-1.69,0],[-1.35,0],[-1.35,-W],[-1.69,-W]]),up(Y-.18)],
  ...[[0,1],[-W,-1]].flatMap(([t,k])=>[[world([[0,t],[L,t],[L,t+k*.49],[0,t+k*.49]]),up(Y)],[world([[0,t+k*.49],[L,t+k*.49],[L,t+k*1.01],[0,t+k*1.01]]),up(Y-.18)]]),
  ...cutS.map(([u,U,d])=>[world([[u,.1],[U,.1],[U,-d-.3],[u,-d-.3]]),up(Y)]),...cutN.map(([u,U,d])=>[world([[u,-W-.1],[U,-W-.1],[U,-W+d+.3],[u,-W+d+.3]]),up(Y)])])
 const root=K.done()
 D.places.push(['Bezistan · prolaz',...place(south,MID,7),-1.93+PI,.04],['Bezistan · ugao',...place(south,-13,8),1.05,.12])
 return root
}
function pekara(g,w,h){
 g.font=`700 ${h*.92}px "Arial Black",Arial`;g.textAlign='center';g.textBaseline='middle'
 ;[...'PEKARA'].forEach((c,i)=>{g.fillStyle=i===2?'rgba(120,70,20,.35)':'#b41d22';g.save();g.translate(w*(.1+i*.16),h*.54);if(i===4)g.rotate(.06);g.fillText(c,0,0,w*.15);g.restore()})
}
function menu(g,w,h){
 g.fillStyle='#f3ead6';g.fillRect(0,0,w,h);g.fillStyle='#a5241f';g.fillRect(0,0,w,h*.16);g.fillStyle='#fff';g.font=`700 ${h*.1}px Arial`;g.textAlign='center';g.textBaseline='middle';g.fillText('PONUDA',w/2,h*.085,w*.8)
 const row=['BUREK','SIRNICA','ZELJANICA','KROMPIRUŠA'],c=['#b9752f','#c9994f','#7d7a3a','#b48a4a'];row.forEach((t,i)=>{const y=h*(.2+i*.195);g.fillStyle=c[i];g.beginPath();g.ellipse(w*.27,y+h*.08,w*.18,h*.065,0,0,7);g.fill();g.strokeStyle='#7a4a1c';g.lineWidth=h*.012;for(let k=1;k<4;k++){g.beginPath();g.ellipse(w*.27,y+h*.08,w*.18*k/4,h*.065*k/4,0,0,7);g.stroke()}g.fillStyle='#3a2a20';g.font=`700 ${h*.06}px Arial`;g.fillText(t,w*.72,y+h*.06,w*.46);g.fillText('4,00 KM',w*.72,y+h*.125,w*.4)})
}
function glasses(g,w,h){
 g.strokeStyle='#1f5d7a';g.lineWidth=h*.07;for(const k of [-1,1]){g.beginPath();g.ellipse(w*.16+k*h*.34,h*.5,h*.26,h*.2,0,0,7);g.stroke()}g.beginPath();g.moveTo(w*.16-h*.08,h*.46);g.quadraticCurveTo(w*.16,h*.36,w*.16+h*.08,h*.46);g.stroke()
 g.fillStyle='#1f5d7a';g.font=`700 ${h*.56}px "Arial Black",Arial`;g.textAlign='center';g.textBaseline='middle';g.fillText('OPTIKA',w*.64,h*.54,w*.6)
}
// Sprayed letters: thick outline, silver filling, a violet shadow.
function scrawl(g,w,h,k){
 const t=['ŽIVO','MZK','GRAD'][k];g.lineJoin='round';g.textAlign='center';g.textBaseline='middle';g.font=`italic 900 ${h*.62}px "Arial Black",Impact,Arial`
 g.save();g.translate(w/2,h*.55);g.rotate([-.06,.05,-.1][k]);g.strokeStyle='#4b2a72';g.lineWidth=h*.2;g.strokeText(t,h*.03,h*.04,w*.86);g.strokeStyle='#17181b';g.lineWidth=h*.12;g.strokeText(t,0,0,w*.86);g.fillStyle=k===1?'#8a63b8':'#c4c8cc';g.fillText(t,0,0,w*.86);g.restore()
}
