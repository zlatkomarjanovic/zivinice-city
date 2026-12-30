// The two entrance halls behind the foyer glass. A room seen through a pane
// needs what a real one has: floor and ceiling that run to a far wall, lamps
// that light it unevenly, things standing on the floor. The light is worked
// out here once per vertex (lamps, daylight from the glazing, dark corners)
// and stored in the colours: material "room" is not lit by the sun outside.
// Set dressing, invented; neither lobby has been photographed.
const {hypot,max,min,round,ceil,exp,abs,sin,cos}=Math
import {inTurns} from './engine/in-turns.js'
export function lobby(options){return inTurns(null,lobbySteps(options))}
export function* lobbySteps({kit,pt,sport,half,z,floor,ceiling}){
 const F=kit.frame(pt),depth=sport?6.35:6.6,back=-depth,k='room',near={near:true}
 const x0=-half-.02,x1=half+.02,front=z-.09,lamps=[],stand=[],start=new Map()
 for(const id of ['room','room:near'])start.set(id,(kit.batches.get(id)?.p.length||0)/3)
 const box=(hex,x,y,q,w,h,d,o={})=>{F.box(k,hex,x,floor+y,q,w,h,d,{...near,bevel:.006,...o});if(y-h/2<.35&&h>.05)stand.push([x-w/2,x+w/2,q-d/2,q+d/2])}
 const flat=(hex,a,b,c,d,o={})=>F.sheet(k,hex,a,b,c,d,o)
 const wallPal=sport?{side:0xd9d3c4,low:0x8f3a31,back:0xddd8ca,skirt:0x4a4038}:{side:0xe6e0d2,low:0xc9b79a,back:0xe9e3d6,skirt:0x4b3a2c}
 // ------------------------------------------------ floor: 60 cm tiles
 const N=ceil((x1-x0)/.6),M=ceil((front-back)/.6),tw=(x1-x0)/N,td=(front-back)/M
 flat(0x4d4a45,[x0,floor-.008,front],[x1,floor-.008,front],[x1,floor-.008,back],[x0,floor-.008,back])
 for(let i=0;i<N;i++)for(let j=0;j<M;j++){
  if(!j&&!(i&7))yield
  const rim=i===0||i===N-1||j===M-1,p=sport?(rim?[0x7c3f35]:[0xb4afa4,0xaaa59a,0xbab5aa,0xa49f95]):(rim?[0x6a4d3b]:[0xb88f6d,0xab8160,0xc09a78,0xb08766])
  const a=x0+i*tw+.004,b=a+tw-.008,c=front-j*td-.004,d=c-td+.008
  flat(p[(i*7+j*5+(i*j)%3)%p.length],[a,floor,c],[b,floor,c],[b,floor,d],[a,floor,d],{grid:.31})
 }
 // Recessed entrance mats with aluminium edging
 for(const x of sport?[-1.987,0,1.987]:[-5.47,0]){
  const w=sport?1.75:2.4;box(0x9b9c98,x,.004,front-.62,w+.08,.012,1.12,{bevel:.003});box(0x2f3232,x,.011,front-.62,w,.012,1.04,{bevel:0})
  for(let q=0;q<13;q++)box(0x45494a,x,.02,front-.16-q*.077,w,.008,.03,{bevel:0,open:'k'})
 }
 // ------------------------------------------------ shell
 const wallAt=(ptw,w,o={})=>{
  const W=kit.frame(ptw),h=ceiling-floor,lo=sport?1.3:1.0
  W.wall(k,wallPal.low,0,w,floor,floor+lo,0,{grid:.45,holes:(o.holes||[]).map(t=>[t[0],t[1],t[2],min(t[3],floor+lo),t[4]])})
  W.wall(k,o.back?wallPal.back:wallPal.side,0,w,floor+lo,ceiling,0,{grid:.45,holes:(o.holes||[]).filter(t=>t[3]>floor+lo).map(t=>[t[0],t[1],floor+lo,t[3],t[4]])})
  return W
 }
 // left wall runs from the glass to the back seen from inside: x to the right
 const L=wallAt((x,y,q)=>pt(x0+q,y,back+(front-back)-x),front-back),R=wallAt((x,y,q)=>pt(x1-q,y,back+x),front-back)
 const trimRail=(W,w)=>{W.box(k,wallPal.skirt,w/2,floor+.06,.012,w,.12,.024,{...near,bevel:.004});W.box(k,sport?0xcfc8b8:0x7a5a40,w/2,floor+(sport?1.3:1.0),.014,w,.05,.028,{...near,bevel:.006})}
 trimRail(L,front-back);trimRail(R,front-back)
 // ------------------------------------------------ ceiling: mineral tiles
 flat(0xd9d6cc,[x0,ceiling,back],[x1,ceiling,back],[x1,ceiling,front],[x0,ceiling,front],{grid:.5})
 for(let i=1;i<N;i++)F.box(k,0xb4b2a9,x0+i*tw,ceiling-.006,(front+back)/2,.024,.014,front-back,{...near,bevel:0,open:'t'})
 for(let j=1;j<M;j++)F.box(k,0xb4b2a9,(x0+x1)/2,ceiling-.006,front-j*td,x1-x0,.014,.024,{...near,bevel:0,open:'t'})
 const lamp=(x,q,w=1.16,d=.56)=>{
  F.box('light',0xfff3dc,x,ceiling-.014,q,w,.012,d,{bevel:0});F.box(k,0xe8e6df,x,ceiling-.012,q,w+.05,.022,d+.05,{...near,bevel:.004,open:'t'})
  F.box('light',0xfff3dc,x,ceiling-.026,q,w,.01,d,{...near,bevel:0});lamps.push([x,ceiling-.2,q,1])
 }
 for(const q of [-1.1,-3.1,-5.1])for(const x of sport?[-3.2,0,3.2]:[-5,-1.7,1.7,5])if(!((sport?x*2+q*10:x+q*10)%7|0)||q>-5)lamp(x+(sport?0:0),q)
 // ------------------------------------------------ things on the walls
 const frame=(W,x,y,w,h,art)=>{
  W.box(k,0x2b2c2d,x,y,.018,w+.07,h+.07,.036,{...near,bevel:.006})
  art.forEach(([c,a,b,u,v],i)=>W.box(k,c,x+(a+u)/2*w-w/2,y+(b+v)/2*h-h/2,.037+i*.0012,(u-a)*w,(v-b)*h,.004,{...near,bevel:0,open:'k'}))
 }
 const posters=[
  [[0xe7e1d2,0,0,1,1],[0xb5392f,.08,.42,.92,.93],[0xf0d9a8,.3,.52,.72,.84],[0x2f3a48,.08,.12,.7,.2],[0x2f3a48,.08,.26,.55,.32]],
  [[0x24405c,0,0,1,1],[0xe5b341,.12,.3,.6,.72],[0xd8dde0,.5,.44,.88,.86],[0xf2eee4,.1,.08,.9,.14],[0xf2eee4,.1,.18,.6,.22]],
  [[0xf1ede3,0,0,1,1],[0x3f7a5b,0,.5,1,1],[0xf3c65b,.36,.58,.66,.8],[0x333333,.1,.3,.86,.38],[0x8a8a86,.1,.16,.7,.22]],
  [[0x1d1f24,0,0,1,1],[0xcf5a34,.2,.36,.8,.9],[0xe9e2d3,.1,.1,.9,.2],[0xe9e2d3,.1,.24,.5,.29]],
  [[0xdfe6ea,0,0,1,1],[0x5a86a8,.05,.35,.95,.95],[0x26435a,.05,.35,.95,.55],[0x2b2b2b,.05,.1,.8,.2]]]
 const radiator=(W,x,w)=>{for(let i=0;i<round(w/.06);i++)W.box(k,0xdfdcd2,x-w/2+(i+.5)*.06,floor+.42,.075,.046,.56,.08,{...near,bevel:.01});W.tube(k,0xdfdcd2,[[x-w/2,floor+.2,.06],[x-w/2-.1,floor+.2,.06],[x-w/2-.1,floor,.06]],.024,near)}
 const door=(W,x,w,c,glass)=>{ // double leaf in a steel frame, portholes, push bars
  W.box(k,0x55585a,x,floor+1.09,.02,w+.16,2.24,.04,{...near,bevel:.008});for(const s of [-1,1]){
   W.box(k,c,x+s*w/4,floor+1.05,.046,w/2-.02,2.06,.03,{...near,bevel:.006})
   W.box(k,glass,x+s*w/4,floor+1.52,.063,.26,.5,.006,{...near,bevel:0,open:'k'});W.tube(k,0xb7b9b5,[[x+s*(w/4+.24),floor+1.0,.12],[x+s*(w/4-.24),floor+1.0,.12]],.032,near)
   W.box(k,0xa9aba7,x+s*w/4,floor+.16,.063,w/2-.1,.24,.004,{...near,bevel:0,open:'k'})
  }
 }
 const exit=(W,x,y)=>{W.box(k,0x2f8f5b,x,floor+y,.05,.36,.18,.08,{...near,bevel:.006});W.box(k,0xe7f3ea,x-.06,floor+y,.091,.1,.1,.003,{...near,bevel:0,open:'k'});W.box(k,0xe7f3ea,x+.08,floor+y,.091,.12,.04,.003,{...near,bevel:0,open:'k'})}
 const pot=(x,q,s=1)=>{
  F.lathe(k,0x8c6a50,x,floor,q,[[.15*s,0],[.21*s,.36*s],[.225*s,.38*s],[.19*s,.38*s],[.18*s,.33*s],[.01,.33*s]],{...near,sides:12});stand.push([x-.2*s,x+.2*s,q-.2*s,q+.2*s])
  for(let i=0;i<13;i++){
   const a=i*2.399,l=(.5+.35*((i*7)%5)/5)*s,h=(.75+.6*((i*3)%7)/7)*s,c=[0x3f6b3c,0x4d7c46,0x35592f,0x5a8a50][i%4],b=[x,floor+.35*s,q],m=[x+cos(a)*l*.4,floor+.35*s+h*.75,q+sin(a)*l*.4],e=[x+cos(a)*l,floor+.35*s+h*.8,q+sin(a)*l],n=[-sin(a)*.07*s,0,cos(a)*.07*s]
   for(const t of [1,-1])F.face(k,c,[b,m.map((v,j)=>v+n[j]),e,m.map((v,j)=>v-n[j])],{...near,up:[cos(a)*.3*t,t,sin(a)*.3*t]})
  }
 }
 const bench=(x,q,w,c)=>{for(const s of [-1,1])box(0x4a4d4e,x+s*(w/2-.2),.21,q,.05,.42,.4);for(let i=0;i<4;i++)box(c,x,.445,q-.165+i*.11,w,.035,.095)}
 yield
 if(sport){
  // Back wall: two doors to the arena, the right one stands open on the lit
  // corridor with its parquet; trophies between them.
  const ow=1.7,ox=(x1-x0)/2+2.9,W=wallAt((x,y,q)=>pt(x0+x,y,back+q),x1-x0,{back:true,holes:[[ox-ow/2,ox+ow/2,floor+.001,floor+2.16,.12]]})
  trimRail(W,ox-ow/2-.08);const rest=kit.frame((x,y,q)=>pt(x0+ox+ow/2+.08+x,y,back+q));trimRail(rest,x1-x0-ox-ow/2-.08)
  W.box(k,0x55585a,ox,floor+2.2,.02,ow+.16,.08,.06,near);for(const s of [-1,1])W.box(k,0x55585a,ox+s*(ow/2+.04),floor+1.09,.02,.08,2.2,.06,near)
  // corridor and arena beyond: floor boards, court line, seats, bright end wall
  const cx=x0+ox,c0=back-.12,c1=back-5.4
  for(let i=0;i<7;i++){const a=cx-1.5+i*.43;flat([0xb98a52,0xc09159,0xb1824b][i%3],[a,floor,c0],[a+.425,floor,c0],[a+.425,floor,c1],[a,floor,c1],{grid:.7})}
  flat(0xe9e6dc,[cx-1.5,floor+.004,c1+1.3],[cx+1.5,floor+.004,c1+1.3],[cx+1.5,floor+.004,c1+1.24],[cx-1.5,floor+.004,c1+1.24])
  flat(0xcfc9b8,[cx-1.5,floor,c1],[cx+1.5,floor,c1],[cx+1.5,floor+3.2,c1],[cx-1.5,floor+3.2,c1],{grid:.5})
  for(let r=0;r<4;r++){flat(0x8a857a,[cx-1.5,floor+r*.4,c1+1.0-r*.26],[cx+1.5,floor+r*.4,c1+1.0-r*.26],[cx+1.5,floor+.4+r*.4,c1+1.0-r*.26],[cx-1.5,floor+.4+r*.4,c1+1.0-r*.26]);for(let i=0;i<6;i++)F.box(k,i%5===2?0xd0c9b8:0xa83a30,cx-1.25+i*.5,floor+.5+r*.4,c1+.92-r*.26,.42,.26,.1,{...near,bevel:.02})}
  flat(0xbdb7a6,[cx-1.5,floor,c0],[cx-1.5,floor,c1],[cx-1.5,floor+3.2,c1],[cx-1.5,floor+3.2,c0],{grid:.6});flat(0xbdb7a6,[cx+1.5,floor,c1],[cx+1.5,floor,c0],[cx+1.5,floor+3.2,c0],[cx+1.5,floor+3.2,c1],{grid:.6});flat(0xb9b5a8,[cx-1.5,floor+3.2,c1],[cx+1.5,floor+3.2,c1],[cx+1.5,floor+3.2,c0],[cx-1.5,floor+3.2,c0])
  lamps.push([cx,floor+3.0,c0-1.4,1.3],[cx,floor+3.0,c1+1.6,2])
  // open leaves folded back on the wall
  for(const s of [-1,1]){W.box(k,0x4e6c84,ox+s*(ow/2+.46),floor+1.05,.075,.82,2.06,.035,near);W.box(k,0x9fb0b5,ox+s*(ow/2+.46),floor+1.52,.094,.24,.5,.004,{...near,bevel:0,open:'k'})}
  door(W,(x1-x0)/2-2.75,1.7,0x4e6c84,0x20262a);exit(W,ox,2.46);exit(W,(x1-x0)/2-2.75,2.46)
  // trophy case
  const t=(x1-x0)/2;W.box(k,0x5c4433,t,floor+1.18,.17,2.0,1.9,.34,{...near,bevel:.01,open:'k'});W.box(k,0xc8bda6,t,floor+1.3,.343,1.84,1.5,.004,{...near,bevel:0,open:'k'})
  for(let r=0;r<3;r++){
   W.box(k,0xe9e4d8,t,floor+.58+r*.5,.4,1.86,.022,.12,{...near,bevel:0})
   for(let i=0;i<6;i++){const x=x0+t-.76+i*.3,h=.2+.06*((i*5+r*3)%4),c=(i+r)%3?0xd2a63f:0xc9ccd0;F.lathe(k,c,x,floor+.6+r*.5,back+.41,[[.05,0],[.045,.03],[.014,.05],[.014,h*.45],[.05,h*.62],[.062,h],[.05,h],[.03,h*.66],[.001,h*.6]],{...near,sides:8})}
  }
  W.box(k,0xe9e6dc,t,floor+2.42,.02,.46,.46,.03,{...near,bevel:.01});W.box(k,0x222222,t+.05,floor+2.46,.038,.14,.014,.004,{...near,bevel:0});W.box(k,0x222222,t,floor+2.49,.038,.012,.13,.004,{...near,bevel:0})
  // left: ticket window and price board, right: notices, bench, machine
  L.box(k,0x6a4b36,2.1,floor+1.62,.03,1.5,1.12,.06,near);L.box(k,0xf0dcae,2.1,floor+1.66,.063,1.32,.92,.004,{...near,bevel:0,open:'k'});L.box(k,0x5b4333,2.1,floor+1.1,.14,1.6,.05,.28,near);L.box(k,0x8b8d8a,2.1,floor+1.66,.07,.03,.92,.01,near)
  L.box(k,0x39424c,2.1-.36,floor+1.5,.066,.3,.42,.004,{...near,bevel:0,open:'k'});L.box(k,0xc99a78,2.1-.36,floor+1.8,.068,.16,.2,.004,{...near,bevel:.03,open:'k'})
  frame(L,3.8,floor+1.95,.7,.95,posters[2]);frame(L,4.8,floor+1.95,.7,.95,posters[1]);radiator(L,4.6,1.3)
  frame(R,1.6,floor+1.95,.9,1.1,[[0x9c7a52,0,0,1,1],[0xf0ece0,.05,.5,.34,.92],[0xe6d9a8,.4,.56,.66,.94],[0xdfe7ea,.7,.45,.95,.9],[0xf0ece0,.08,.08,.4,.44],[0xd9a59a,.48,.1,.9,.38]]);frame(R,3.0,floor+1.95,.66,.92,posters[0]);frame(R,3.95,floor+1.95,.66,.92,posters[4])
  bench(x1-.42,-3.1,.001,0);for(const q of [-2.4,-3.9]){for(let i=0;i<4;i++)box(0xa06a3e,x1-.24-i*.105,.445,q,.095,.035,1.3);for(const s of [-1,1])box(0x44484a,x1-.4,.21,q+s*.5,.4,.42,.05)}
  // vending machine beside the back door
  const vx=x0+.52,vz=back+.46;box(0x2c3f63,vx,.92,vz,.82,1.84,.74,{bevel:.02});box(0xf6efd8,vx-.08,1.12,vz+.374,.56,1.1,.006,{bevel:0,open:'k'});for(let r=0;r<5;r++)for(let i=0;i<5;i++)box([0xb93a2d,0xd9a62f,0x3b7d55,0xe6e0d1,0x35588a][(i*2+r*3)%5],vx-.3+i*.11,.68+r*.21,vz+.383,.07,.14,.012,{bevel:0,open:'k'});box(0x1b1d20,vx+.3,1.1,vz+.374,.12,.5,.006,{bevel:0,open:'k'});box(0x17191b,vx-.08,.36,vz+.374,.5,.18,.006,{bevel:0,open:'k'})
  for(const x of [-2.48,2.48]){box(0xd6d0c1,x,(ceiling-floor)/2,-3.2,.36,ceiling-floor,.36,{bevel:.02});box(0x8f3a31,x,.65,-3.2,.375,1.3,.375,{bevel:.02});box(0x4a4038,x,.06,-3.2,.4,.12,.4)}
  box(0x55595a,-4.5,.36,-1.0,.3,.72,.3,{bevel:.03});pot(4.35,-.75,1.05)
 }else{
  // Back wall: stair to the gallery on the left, cloakroom and desk right.
  const W=wallAt((x,y,q)=>pt(x0+x,y,back+q),x1-x0,{back:true,holes:[[9.1,11.3,floor+1.0,floor+2.3,.7]]});trimRail(W,x1-x0)
  for(let i=0;i<13;i++){const x=-5.9+i*.3,y=(i+1)*.165;F.box(k,0xc2a27f,x+.15,floor+y-.02,back+.86,.34,.04,1.6,{...near,bevel:.006});F.box(k,0xd8cfbd,x+.01,floor+y/2-.02,back+.86,.02,y,1.6,{...near,bevel:0})}
  F.face(k,0xcfc5b2,[[-5.9,floor,back+1.67],[-2.0,floor,back+1.67],[-2.0,floor+2.13,back+1.67]],{up:[0,0,1]});stand.push([-5.9,-2,back,back+1.67])
  F.tube(k,0x6b4a33,[[-5.85,floor+1.05,back+1.62],[-1.95,floor+3.0,back+1.62]],.055,near);for(let i=0;i<13;i++)F.tube(k,0x3b3d3e,[[-5.78+i*.3,floor+.17+i*.165,back+1.62],[-5.78+i*.3,floor+1.1+i*.15,back+1.62]],.016,near)
  // cloakroom hatch with coats
  W.box(k,0x5f4632,10.2,floor+.97,.16,2.4,.05,.36,near);for(let i=0;i<14;i++)F.box(k,[0x2f3a48,0x5a4636,0x7c2f2a,0x3e4a3c,0x23242a,0x8a7a60][(i*5)%6],x0+9.3+i*.14,floor+1.58,back-.4,.1,.78,.34,{...near,bevel:.03});F.tube(k,0x9d9f9c,[[x0+9.1,floor+2.05,back-.4],[x0+11.3,floor+2.05,back-.4]],.025,near)
  flat(0x7d7263,[x0+9.1,floor+1,back-.7],[x0+11.3,floor+1,back-.7],[x0+11.3,floor+2.3,back-.7],[x0+9.1,floor+2.3,back-.7],{grid:.4});lamps.push([x0+10.2,floor+2.15,back-.1,1.1])
  door(W,8.0,1.7,0x6b4a34,0xd9c79a);exit(W,8.0,2.46);W.box(k,0x6b4a34,13.0,floor+1.05,.03,.9,2.1,.05,near)
  yield
  // reception desk, slatted front, screen and brochures
  const dx=3.4,dq=-3.1;box(0x3f2f25,dx,.52,dq,2.9,1.04,.62,{bevel:.01});box(0xd8d1c2,dx,1.07,dq+.02,3.06,.05,.8,{bevel:.012});for(let i=0;i<30;i++)box([0xa87650,0x9b6b47,0xb3825a][i%3],dx-1.4+i*.0966,.52,dq+.325,.07,.98,.03,{bevel:.004})
  box(0x23272a,dx+.4,1.38,dq-.05,.56,.36,.035);box(0x23272a,dx+.4,1.15,dq-.05,.06,.14,.05);box(0x23272a,dx+.4,1.1,dq-.05,.24,.012,.18);for(let i=0;i<5;i++)box([0xd9c9a0,0xb4493a,0xe8e4da,0x4f7a8c,0xd9c9a0][i],dx-1.1+i*.17,1.14,dq+.18,.13,.09+.02*(i%3),.2,{bevel:.002})
  box(0x7c4d3a,dx-.2,1.35,dq-.62,.44,.62,.1,{bevel:.05})
  // exhibition panels and prints
  for(const [i,q] of [-1.5,-2.75,-4.0].entries())frame(L,-q+front-.0,floor+1.72,.86,1.12,posters[(i*2)%5]);for(const [i,q] of [1.3,2.5,3.7].entries())frame(R,q+.6,floor+1.72,.86,1.12,posters[(i+3)%5])
  for(const [i,x] of [-2.6,-.9].entries()){box(0x44474a,x-.6,.95,-3.9,.04,1.9,.04);box(0x44474a,x+.6,.95,-3.9,.04,1.9,.04);box(0xeeeae0,x,1.2,-3.9,1.16,1.3,.03);const G=kit.frame((a,b,c)=>pt(x+a,b,-3.885+c));frame(G,0,floor+1.25,.7,.9,posters[i+1])}
  // seats by the window, table, pendant lamps
  for(const x of [-4.5,-3.3]){box(0x6e2f2b,x,.3,-1.7,.72,.26,.7,{bevel:.05});box(0x6e2f2b,x,.62,-2.0,.72,.56,.16,{bevel:.05});for(const s of [-1,1])box(0x5e2825,x+s*.33,.44,-1.7,.12,.3,.7,{bevel:.04})}
  F.lathe(k,0x8f6a4b,-3.9,floor,-.95,[[.2,0],[.2,.02],[.03,.04],[.03,.43],[.32,.44],[.32,.47],[.01,.47]],{...near,sides:16});stand.push([-4.15,-3.65,-1.2,-.7])
  for(const x of [-4.4,-3.4,2.4,3.4,4.4]){F.tube(k,0x26282a,[[x,ceiling,x<0?-1.5:-3.0],[x,ceiling-.62,x<0?-1.5:-3.0]],.01,near);F.lathe('light',0xffe9c6,x,ceiling-.9,x<0?-1.5:-3.0,[[.01,0],[.1,.03],[.14,.13],[.1,.24],[.02,.28]],{...near,sides:12})}
  radiator(R,1.5,1.4);pot(6.1,-.75,1.15);pot(-6.2,-.7,1.05);pot(1.1,back+.6,1.2)
 }
 // ------------------------------------------------ light
 const o=pt(0,0,0),ex=pt(1,0,0).map((v,i)=>v-o[i]),ez=pt(0,0,1).map((v,i)=>v-o[i])
 for(const [id,from] of start){
  const b=kit.batches.get(id);if(!b)continue
  const edge=(a,s,k)=>1-k*exp(-max(0,a)/s),n=[0,0,0]
  for(let i=from;i<b.p.length/3;i++){
   if(!((i-from)&1023))yield
   const t=i*3,dx=b.p[t]-o[0],dz=b.p[t+2]-o[2],mx=b.n[t],mz=b.n[t+2]
   const x=dx*ex[0]+dz*ex[2],y=b.p[t+1]-o[1],q=dx*ez[0]+dz*ez[2]
   n[0]=mx*ex[0]+mz*ex[2];n[1]=b.n[t+1];n[2]=mx*ez[0]+mz*ez[2]
   let lit=.2+.1*n[1]
   for(const [a,h,c,I] of lamps){const u=a-x,v=h-y,w=c-q,r=hypot(u,v,w)+.25;lit+=I*1.15*max(0,(n[0]*u+n[1]*v+n[2]*w)/r*.8+.2)/(1+r*r*.85)}
   const day=.55*exp((q-front)/2.4)*(.35+.65*max(0,n[2]))*(q>back-.05?1:.1)
   const room=q>back-.02
   let shade=abs(n[1])<.5?edge(y-floor,.22,.38)*edge(ceiling-y,.16,.24):1
   if(n[1]>.5&&y<floor+.03){
    shade*=room?edge(x-x0,.28,.4)*edge(x1-x,.28,.4)*edge(q-back,.28,.4):1
    for(const [a,e,c,g] of stand){const r=hypot(max(a-x,0,x-e),max(c-q,0,q-g));if(r<.5)shade*=1-.5*(1-r/.5)**2}
   }
   if(n[1]<-.5&&y<ceiling-.05)shade*=.6
   b.c[t]*=(lit+day*.92)*shade*1.05
   b.c[t+1]*=(lit+day)*shade
   b.c[t+2]*=(lit+day*1.1)*shade*.9
  }
 }
}
