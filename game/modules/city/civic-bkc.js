// Bosanski kulturni centar without its library entrance (that front stays in
// culture.js). Folded roof, rear wall, street front and the ADEN shop.
//
// Evidence: 4K drone 414.6 to 444 s for the roof and the rear, walk 1012 to
// 1030 s for the street side. Plan points come from both and were closed on
// the OSM outline 198669879. Heights are a compromise, see culture.md: the
// drone solve gives 6 / 9 / 14 m, the street frames 7.5 / 11 / 17 m, because
// the real ground falls towards II ulica and the terrain of the model does not.
import {letters,textWidth} from './district-letters.js'
const {hypot,sin,cos,PI,min,max,round}=Math

export const bkcLevel={terrace:4.45,ring:6.4,deck:9.6,upper:15.2}
const {terrace:TER,ring:RING,deck:DECK,upper:UP}=bkcLevel
// Fold of the roof: foot and head of the ramp on the street and rear walls.
const front=-13.65,rear=-39.4
const V={foot:[-7.5,front],footR:[-9.6,rear],head:[-21.3,front],headR:[-23.3,rear],
 se:[5.6,front],seR:[5.4,-28.3],e:[-4.6,rear],w:[-40.37,front],wR:[-42.4,-39.8]}
// Upper storey towards the street: bend of the fascia and the flag corner.
const limb={leg:-17.4,valley:-5.9,v:-9.6,u1:14.2,peak:RING+.5}
export const adenPostU=[-6.9,1.66,5.2,14.7,20.55]
export const adenDoor=10.7

const C={cream:0xe4ddc6,creamShade:0xd5cdb7,wine:0x55292c,wineDark:0x39191b,rust:0x5c3d35,cope:0x3b2723,copeLight:0x4a3028,
 anth:0x4b5053,anthDark:0x2c3032,band:0x1d2724,rear:0xa9adaf,pink:0xc391a0,plinth:0x76736d,grey:0x8b8a85,
 alu:0xb9bcb9,steel:0x8f9595,green:0x0c8a4e,white:0xe9e9e4,dark:0x25292b}

import {inTurns} from './engine/in-turns.js'
export function bkc(options){return inTurns(null,bkcSteps(options))}
export function* bkcSteps({kit,sign,ground,world,base,plan,T,flag}){
 const F=kit.frame((x,y,z)=>[x,y,z]),level=(u,v)=>ground(...world(u,v))-base
 // Wall frame from A to B, A on the left hand of somebody looking at it.
 function wall([a,b],[c,d]){
  const l=hypot(c-a,d-b),x=(c-a)/l,z=(d-b)/l
  const f=kit.frame((p,q,r)=>[a+x*p-z*r,q,b+z*p+x*r])
  f.length=l
  f.sign=(region,X,Y,Z,w,h)=>sign(f.pt,region,X,Y,Z,w,h)
  return f
 }
 let seed=5
 const rnd=()=>(seed=seed*16807%2147483647)/2147483647
 const mixTone=(hex,k)=>{const q=v=>max(0,min(255,round(v*k)));return q(hex>>16)<<16|q(hex>>8&255)<<8|q(hex&255)}
 const low=-1.2

 roofs();yield;rearWalls();yield;street();yield;shop();yield;sides();yield;equipment()

 // ---------------------------------------------------------------- roofs
 function roofs(){
  const g='gravel',brown=0x51483f
  const flat=(key,hex,y,pts,near)=>F.face(key,hex,pts.map(([u,v])=>[u,y,v]),{up:[0,1,0],near})
  // Gravel in cells: one polygon of 400 square metres has one tone and one
  // shade. The strips follow the way it was tipped.
  function gravel(y,x0,x1,edge){
   const n=Math.ceil((x1-x0)/2.4)
   for(let i=0;i<n;i++){
    const a=x0+(x1-x0)*i/n,b=x0+(x1-x0)*(i+1)/n
    const [a0,a1]=edge(a),[b0,b1]=edge(b),m=Math.ceil(max(a1-a0,b1-b0)/2.4)
    for(let j=0;j<m;j++){
     const p=(e0,e1,k)=>e0+(e1-e0)*k/m
     F.sheet(g,mixTone(brown,.96+.08*rnd()),[a,y,p(a0,a1,j+1)],[b,y,p(b0,b1,j+1)],[b,y,p(b0,b1,j)],[a,y,p(a0,a1,j)],{grid:1.3})
    }
   }
  }
  // Lower deck, narrow at the rear left and cut by the diagonal wall.
  const footAt=v=>V.foot[0]+(V.footR[0]-V.foot[0])*(v-front)/(rear-front)
  const headAt=v=>V.head[0]+(V.headR[0]-V.head[0])*(v-front)/(rear-front)
  const diag=u=>u<=V.e[0]?rear:V.e[1]+(V.seR[1]-V.e[1])*(u-V.e[0])/(V.seR[0]-V.e[0])
  const footV=u=>u>=V.foot[0]?front:front+(rear-front)*(u-V.foot[0])/(V.footR[0]-V.foot[0])
  gravel(DECK,V.footR[0],V.se[0],u=>[diag(min(u,V.seR[0])),footV(u)])
  const westAt=v=>V.w[0]+(V.wR[0]-V.w[0])*(v-front)/(rear-front)
  // Upper deck, columns from the street to the rear wall.
  {
   const n=8,m=11
   for(let j=0;j<m;j++)for(let i=0;i<n;i++){
    const p=(i,j)=>{const v=front+(rear-front)*j/m;return [westAt(v)+(headAt(v)-westAt(v))*i/n,UP,v]}
    F.sheet(g,mixTone(brown,.955+.09*rnd()),p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),{grid:1.3})
   }
  }
  // Ramp: felt strips a metre wide laid up the slope, patched in three greys.
  const strips=26
  for(let j=0;j<strips;j++){
   const v0=front+(rear-front)*j/strips,v1=front+(rear-front)*(j+1)/strips
   let t=0
   while(t<1){
    const l=min(1-t,.16+.42*rnd()),e=t+l>.93?1:t+l,lift=.004+.006*(j%2)+.003*rnd()
    const p=(t,v)=>[footAt(v)+(headAt(v)-footAt(v))*t,DECK+(UP-DECK)*t+lift,v]
    F.sheet('bitumen',[0x4c5255,0x42474a,0x575d60,0x484d50][rnd()*4|0],p(t,v0),p(t,v1),p(e,v1),p(e,v0),{grid:1.4})
    t=e
   }
  }
  // Fold lines: a lead-grey lap at the foot, a rolled felt edge at the head.
  const line=(A,ya,B,yb,w,hex,h)=>{
   const n=20
   for(let i=0;i<n;i++){
    const p=k=>[A[0]+(B[0]-A[0])*k/n,ya+(yb-ya)*k/n+h,A[1]+(B[1]-A[1])*k/n]
    const a=p(i),b=p(i+1),k=w/2
    F.sheet('bitumen',mixTone(hex,.86+.28*rnd()),[a[0]-k,a[1],a[2]],[a[0]+k,a[1],a[2]],[b[0]+k,b[1],b[2]],[b[0]-k,b[1],b[2]])
   }
  }
  line(V.foot,DECK,V.footR,DECK,.7,0x6d716f,.02);line(V.head,UP,V.headR,UP,.8,0x7f847f,.022)
  // Lightning conductor on clips: along both folds and up the ramp.
  const wire=(pts)=>{
   F.tube('zinc',0x9a6a48,pts.map(([a,b,c])=>[a,b+.09,c]),.013,{near:true,sides:5,caps:false})
   for(let i=1;i<pts.length;i++){
    const [a,b]=[pts[i-1],pts[i]],l=hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),n=max(1,round(l/1.05))
    for(let k=0;k<n;k++){const t=(k+.5)/n;F.box('cast',0x77766f,a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+.045,a[2]+(b[2]-a[2])*t,.13,.08,.13,{near:true,bevel:.02})}
   }
  }
  const up=(t,v)=>[footAt(v)+(headAt(v)-footAt(v))*t,DECK+(UP-DECK)*t,v]
  wire([[V.foot[0]+.3,DECK,front-1.1],[V.footR[0]+.3,DECK,rear+1.1]])
  wire([up(1.03,front-1.2),up(1.03,rear+1.4)]);wire([up(0,-26.4),up(.35,-26.3),up(.7,-26.5),up(1,-26.4),[-31,UP,-26.2],[-40.6,UP,-26.4]])
  wire([[4.7,DECK,-20.8],[-1.4,DECK,-21],[-7.7,DECK,-20.6]])
  // Vents, a white ring vent on the lower roof, puddle rings and moss.
  for(const [u,v,y,h,d] of [[-12.9,-38.4,0,.62,.16],[-14.6,-38.2,0,.55,.14],[-17.3,-38.3,0,.6,.16],[-10.5,-15,0,.7,.2],[-26.2,-36.8,UP,.55,.2],[-29.6,-15.4,UP,.6,.16],[-37.5,-22.7,UP,.5,.16],[1.8,-24.6,DECK,.42,.18],[-3.6,-34.8,DECK,.38,.14]]){
   const y0=y||DECK+(UP-DECK)*max(0,(footAt(v)-u)/(footAt(v)-headAt(v)))
   F.lathe('zinc',0x5a5d5c,u,y0-.02,v,[[d,0],[d*.62,.06],[d*.5,.1],[d*.5,h],[d*.95,h+.02],[d*.95,h+.07],[.01,h+.15]],{near:true,sides:12})
  }
  F.lathe('plain',0xd9d8d2,-15.4,RING+.03,-41.6,[[.3,0],[.3,.24],[.24,.26],[.22,.1],[.01,.1]],{sides:18})
  for(const [u,v,r,y] of [[-30,-20,2.6,UP],[-36,-28,2.2,UP],[-27.5,-33,2.4,UP],[-1,-26,2.4,DECK],[1.6,-17.6,1.9,DECK],[-6,-34.5,1.6,DECK]])
   F.stain('pond',[u-r,y+.012,v+r],[u+r,y+.012,v+r],[u+r,y+.012,v-r],[u-r,y+.012,v-r])

  // Ring roof between the lower walls and the upper ones. Old felt under
  // leaves and dust, lapped in strips along the building.
  const o=ringOutline(),felt=0x474440
  const inner=[V.wR,V.e,V.seR,V.se]
  const strip=(A,B,C2,D,n)=>{for(let i=0;i<n;i++){const p=(P,Q,t)=>[P[0]+(Q[0]-P[0])*t,RING,P[1]+(Q[1]-P[1])*t];F.sheet('bitumen',mixTone(felt,.82+.36*rnd()),p(A,B,i/n),p(A,B,(i+1)/n),p(D,C2,(i+1)/n),p(D,C2,i/n),{grid:1.2})}}
  // rear: from the north-west end to the diagonal, seen from above
  strip([-33.04,-39.7],[V.e[0],V.e[1]-.02],[-5.0,-44.4],[-33.4,-44.7],14)
  strip(V.e,V.seR,[10.4,-27.6],[-5.0,-44.4],11)
  strip(V.seR,V.se,[14.7,limb.v-3.9],[14.55,-27.6],8)
  F.face('bitumen',felt,[[V.seR[0],RING,V.seR[1]],[14.55,RING,-27.6],[10.4,RING,-27.6]],{up:[0,1,0]})
  strip([limb.valley+.4,limb.v+.1],[14.7,limb.v+.1],[V.se[0]+.02,front+.02],[V.foot[0]+1.4,front+.02],8)
  F.face('bitumen',felt,[[V.se[0],RING,front],[14.7,RING,limb.v+.1],[14.7,RING,limb.v-3.9]],{up:[0,1,0]})
  for(let i=0;i<9;i++){const u=-31+i*3.1;F.stain('leaves',[u,RING+.014,-39.75],[u+2.6,RING+.014,-39.72],[u+2.6,RING+.014,-41.1],[u,RING+.014,-41.1])}
  for(let i=0;i<5;i++){const u=-29+i*5.2;F.stain('pond',[u,RING+.012,-41.2],[u+3,RING+.012,-41.2],[u+3,RING+.012,-44.1],[u,RING+.012,-44.1])}
  F.tube('plain',0xcfccc0,[[-7.2,RING+.03,-41.2],[-9.9,RING+.03,-41.6],[-12.4,RING+.03,-42.8],[-15.2,RING+.03,-42.2],[-19,RING+.03,-43.2]],.028,{near:true,sides:5})
  // Copings: folded sheet with a drip on both sides and laps every 3 m.
  const cope=[[-.02,.0],[-.42,.05],[-.42,-.1],[-.4,-.1],[-.4,.02],[-.02,-.03],[.075,-.05],[.075,-.17],[.095,-.17],[.095,-.02]]
  const rise=(A,B)=>[[...A,DECK],[...B,UP]]
  const coping=(path,hex)=>{
   F.trim('sheet',hex,path.map(([x,z,y])=>[x,z,y]),cope,{side:-1})
   for(let i=1;i<path.length;i++){
    const [a,b]=[path[i-1],path[i]],l=hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),n=max(1,round(l/3)),q=Math.atan2(b[2]-a[2],hypot(b[0]-a[0],b[1]-a[1]))
    const nx=(b[1]-a[1]),nz=-(b[0]-a[0]),m=hypot(nx,nz)||1
    for(let k=0;k<n;k++){const t=(k+.5)/n;F.box('sheet',mixTone(hex,.8),a[0]+(b[0]-a[0])*t-nx/m*.17,a[2]+(b[2]-a[2])*t+.02,a[1]+(b[1]-a[1])*t-nz/m*.17,.05,.03,.5,{near:true,bevel:.004,rot:[0,Math.atan2(b[1]-a[1],b[0]-a[0])*-1*-1,q]})}
   }
  }
  // counter-clockwise from above on this side, so the outer side is left
  coping([[...V.w,UP],[...V.wR,UP]],C.cope)
  coping([...rise(V.footR,V.headR),[...V.wR,UP]].reverse(),C.cope)
  coping([[...V.seR,DECK],[...V.e,DECK],[...V.footR,DECK]].reverse(),C.copeLight)
  coping([[...V.se,DECK],[...V.seR,DECK]].reverse(),C.cope)
  coping([[...V.w,UP],[...V.head,UP],[...V.foot,DECK],[...V.se,DECK]].reverse(),0x40302a)
 }
 // Drip edge of the ring roof, from the north-west end round to the street.
 function ringOutline(){return [[-33.4,-39.9],[-33.0,-44.7],[-5.0,-44.42],[10.4,-27.5],[14.55,-27.6],[14.75,-18.2],[14.6,limb.v]]}

 // ---------------------------------------------------------- upper walls
 function rearWalls(){
  const slope=x=>x<5?DECK:x>18.7?UP:DECK+(UP-DECK)*(x-5)/13.7
  const R=wall(V.e,V.wR),y=RING,deep=.2
  const win=[[11.6,13.2,.42,1.02],[13.5,15.1,.42,1.02],[16,17.6,.42,1.02],[16,17.6,3.62,4.3],[21.2,22.8,.5,1.18],[23.2,24.8,.5,1.18],
   [21.2,22.8,3.75,4.45],[23.2,24.8,3.75,4.45],[21.1,22.7,6.1,6.8],[23.1,24.7,6.1,6.8],[28.9,30.5,.5,1.18]]
  R.wall('render',C.rear,0,R.length,low,slope,0,{breaks:[5,18.7],holes:win.map(([a,b,c,d])=>[a,b,y+c,y+d,deep]),grid:1.2})
  for(const [a,b,c,d] of win){
   R.window((a+b)/2,y+(c+d)/2,b-a,d-c,0,{cols:3,width:.05,depth:deep,frame:0x4a4440,sillColor:0x83817b,lip:.07,room:{depth:.9,wall:0x3b3a37,back:0x1d1e1e}})
   R.mark('runs2',a-.12,b+.12,y+c-.05-2.1*(c>2?1:.17),y+c-.03,0,{tint:0xd8d8d8})
  }
  // One authored layer over the whole elevation: blockwork where the coat
  // is gone, black runs. Clipped along the ramp.
  clipped('peel',7.3,28.3,y+.02,y+8.62,slope)
  function clipped(region,x0,x1,y0,y1,top){
   const r=region2(region),n=22
   for(let i=0;i<n;i++){
    const a=x0+(x1-x0)*i/n,b=x0+(x1-x0)*(i+1)/n
    const ya=min(y1,top(a)-.16),yb=min(y1,top(b)-.16),q=x=>r[0]+(r[2]-r[0])*(x-x0)/(x1-x0),w=h=>r[1]+(r[3]-r[1])*(h-y0)/(y1-y0)
    R.sheet('wear',0xffffff,[a,y0,.004],[b,y0,.004],[b,yb,.004],[a,ya,.004],{uv:[[q(a),w(y0)],[q(b),w(y0)],[q(b),w(yb)],[q(a),w(ya)]]})
   }
  }
  for(const [a,b,k] of [[0,2.8,'runs1'],[2.8,5.6,'runs3'],[27.8,31,'runs3'],[31,34.4,'runs1'],[34.2,37.6,'runs2']])R.mark(k,a,b,max(y+.05,slope(a)-5.4),slope(a)-.16,0)
  for(let x=0;x<37;x+=6)R.mark(x%12?'foot1':'foot2',x,min(37.6,x+6),y,y+.75,0)
  R.mark('crack1',29.6,33.2,y+4.6,y+6.4,0);R.mark('crack1',2.1,4.4,y+.8,y+2,0,{flip:true})
  // Flashing where the felt is turned up the wall, ladder with hoops, cables.
  R.run('sheet',0x4c4a47,[[0,y+.24],[.03,y+.24],[.035,y+.03],[.22,y+.015],[.22,y],[0,y]],0,R.length-4.4,{})
  for(const s of [-.21,.21])R.tube('sheet',0x3a3532,[[5+s,y+.05,.2],[5+s,DECK+.9,.2],[5+s,DECK+1.05,-.12],[5+s,DECK+.1,-.42]],.045,{sides:6})
  for(let h=y+.3;h<DECK+.7;h+=.29)R.tube('sheet',0x3a3532,[[4.79,h,.2],[5.21,h,.2]],.028,{sides:5,caps:false})
  for(const h of [y+.8,y+2.2,DECK-.35])for(const s of [-.21,.21])R.box('sheet',0x3a3532,5+s,h,.1,.05,.03,.2,{near:true,bevel:.003})
  R.tube('plain',0x1c1d1e,[[5.6,y+2.6,.03],[9.4,y+2.45,.04],[13.6,y+2.7,.03],[13.7,slope(13.7)-.2,.03]],.02,{near:true,sides:5,caps:false})
  R.tube('plain',0x2b2c2d,[[25.6,y+7.6,.03],[25.7,y+3.2,.05],[27.6,y+.9,.06],[33,y+.6,.05]],.024,{near:true,sides:5,caps:false})
  R.condenser(24.1,y+5.12,0)
  R.lathe('plain',0xdddcd6,31.4,y+4.9,.32,[[.02,-.03],[.24,.02],[.3,.09],[.3,.1],[.02,.03]],{near:true})
  // Diagonal and south-east faces of the lower volume.
  const D=wall(V.seR,V.e);D.wall('render',0xb6b7b4,0,D.length,RING-.5,DECK,0,{grid:1.2})
  D.mark('runs3',0,5,RING+.1,DECK-.16,0);D.mark('runs1',5,10,RING+.1,DECK-.16,0);D.mark('runs2',10,D.length,RING+.1,DECK-.16,0,{flip:true})
  D.run('sheet',0x4c4a47,[[0,y+.24],[.03,y+.24],[.035,y+.03],[.22,y+.015],[.22,y],[0,y]],0,D.length)
  const S=wall(V.se,V.seR);S.wall('render',C.cream,0,S.length,RING-.5,DECK,0,{grid:1.2})
  S.mark('runs2',.3,5,RING+.1,DECK-.16,0);S.mark('runs1',8,13.6,RING+.1,DECK-.16,0)
  S.run('sheet',0x4c4a47,[[0,y+.24],[.03,y+.24],[.035,y+.03],[.22,y+.015],[.22,y],[0,y]],0,S.length)

  // Pink lower wall towards the hall, 27 m, with one dark slit.
  const P=wall(plan[11],plan[10]),top=RING-.5,L=P.length,slit=[17,18.6]
  const door=[1.18,5.02]
  P.wall('render',C.pink,0,L,1.9,top,0,{grid:1.1,holes:[[...slit,1.9,5.55,.42],[...door,1.9,3.35,.3]]})
  P.wall('render',C.grey,0,L,low,1.9,.03,{grid:1.1,holes:[[...slit,.55,1.9,.45],[...door,low,1.9,.33]]})
  P.run('render',C.grey,[[0,1.9],[.03,1.9],[.03,1.86]],0,L,{sheet:true})
  P.run('cast',0x6d6a64,[[.02,low],[.085,low],[.085,.22],[.06,.25],[.02,.25]],0,L)
  for(const [a,b] of [[slit[0]+.05,slit[1]-.05]]){
   P.window((a+b)/2,3.05,slit[1]-slit[0],5,0,{cols:2,rows:[.2,.6],width:.07,depth:.4,frame:0x3b2b2a,sillColor:0x6a5a55,room:{depth:1.4,wall:0x37322f,back:0x171616}})
  }
  for(let x=0,i=0;x<L;x+=4.6,i++)P.mark(i%2?'foot1':'foot2',x,min(L,x+4.6),-.25,.62,.031)
  P.mark('runs1',6,10.4,2.6,top,0,{tint:0xc9b8bd});P.mark('runs2',18.8,23.4,2.2,top,0,{tint:0xc9b8bd});P.mark('runs3',23.2,27,3.4,top,0,{tint:0xc9b8bd});P.mark('runs3',11,14.6,4.1,top,0,{tint:0xc9b8bd})
  P.mark('tag1',.35,3.1,4.0,5.35,0);P.mark('tag2',12.1,14.5,.72,1.75,.031);P.mark('flake',6.6,10,1.95,2.9,0);P.mark('flake',20,24.4,1.1,1.88,.031);P.mark('crack1',24,26.6,3.2,4.5,0)
  P.tube('plain',0x2a2b2c,[[15.6,top-.02,.03],[15.5,4.2,.03],[15.75,2.6,.04],[15.7,.9,.06]],.026,{near:true,sides:5})
  P.downpipe(L-.35,0,0,top-.05,{color:0x5a3f3a,hopper:true});P.downpipe(10.9,.03,0,top-.05,{color:0x5a3f3a})
  P.box('plain',0xc9c7bd,25.2,1.35,.12,.5,.7,.2,{bevel:.012});P.box('plain',0x3b4a86,25.2,1.5,.224,.2,.12,.006,{near:true,bevel:0});P.tube('plain',0xb8b6ac,[[25.2,1,.08],[25.2,-.1,.08]],.05,{near:true,sides:6})
  // Ring fascia: folded brown sheet, boarded soffit, gutter on the rear.
  const ring=ringOutline()
  const fascia=[[.0,.06],[.0,-.52],[-.05,-.56],[-.62,-.56],[-.62,-.5],[-.06,-.5],[-.06,.03],[-.3,.1],[-.3,.13]]
  F.trim('sheet',C.rust,ring.map(([u,v])=>[u,v,RING]),fascia,{side:-1})
  for(let i=1;i<ring.length;i++){
   const [a,b]=[ring[i-1],ring[i]],l=hypot(b[0]-a[0],b[1]-a[1]),n=max(1,round(l/2.1)),g=wall(b,a)
   for(let k=1;k<n;k++)g.box('sheet',0x4d322c,l*k/n,RING-.23,.004,.03,.56,.018,{near:true,bevel:.004})
   if(l>12)g.tube('sheet',0x4a3a35,[[.1,RING-.03,.08],[l-.1,RING-.03,.08]],.13,{sides:9})
  }
  // Glazed return at the north-west end of the pink wall, sooty panes.
  const G=wall([-32.58,-44.25],[-33.04,-40.44])
  G.wall('render',C.grey,0,G.length,low,top,0,{grid:1.2,holes:[[.35,3.45,.6,5.7,.18]]})
  G.window(1.9,3.15,3.1,5.1,0,{cols:4,rows:[.24,.5,.76],frame:0x2d3335,sillColor:0x55595a,depth:.18,room:{depth:2.2,wall:0x4a4842,back:0x23241f,floor:0x4b4238}})

  // Service wall under the ring on the diagonal, towards the park path.
  const Q=wall(plan[12],plan[11]),QL=Q.length
  Q.wall('render',0xd9d6ca,0,QL,low,top,0,{grid:1.2,holes:[[9.1,11.3,.12,2.55,.25],[14.2,16.4,2.2,3.5,.16],[3.1,5.3,2.2,3.5,.16]]})
  Q.run('cast',0x6d6a64,[[.0,low],[.07,low],[.07,.4],[.045,.43],[0,.43]],0,9.05);Q.run('cast',0x6d6a64,[[.0,low],[.07,low],[.07,.4],[.045,.43],[0,.43]],11.35,QL)
  for(const x of [15.3,4.2])Q.window(x,2.85,2.2,1.3,0,{cols:2,depth:.16,frame:0xcfd0cb,blind:[.45,0xd9d2bd]})
  // steel service door in two leaves
  Q.box('sheet',0x3f4a4d,10.2,1.33,-.2,2.2,2.43,.06,{bevel:.01})
  for(const s of [-1,1]){Q.box('sheet',0x4d595c,10.2+s*.54,1.3,-.16,1.02,2.3,.03,{bevel:.012});for(let k=0;k<5;k++)Q.box('sheet',0x2e3739,10.2+s*.54,.5+k*.06,-.143,.6,.022,.014,{near:true,bevel:.003})
   Q.tube('zinc',0xa5a7a5,[[10.2+s*.1,1.1,-.14],[10.2+s*.1,1.1,-.07],[10.2+s*.24,1.1,-.07]],.022,{near:true,sides:6})}
  Q.box('cast',0x9a968d,10.2,.05,.3,2.6,.14,.7,{bevel:.02})
  for(let x=0,i=0;x<QL;x+=4.6,i++)Q.mark(i%2?'foot2':'foot1',x,min(QL,x+4.6),-.2,.95,0)
  Q.mark('runs1',0,3,2.5,top,0);Q.mark('runs2',11.6,14.1,1.6,top,0);Q.mark('runs3',18,22.4,2.6,top,0);Q.mark('soot',9.6,11.4,2.6,4.9,0)
  Q.downpipe(.4,0,0,top,{color:0x5a3f3a});Q.downpipe(QL-.5,0,0,top,{color:0x5a3f3a,hopper:true});Q.condenser(6.9,3.4,0)
  Q.box('plain',0x33383a,10.2,2.86,.13,.34,.16,.22,{bevel:.02});Q.box('plain',0xe8e2cc,10.2,2.77,.13,.26,.02,.15,{near:true,bevel:0})
 }

 // --------------------------------------------------------- street front
 function street(){
  const zW=front
  // Tall cream wall: upper volume, falling with the ramp, then the deck.
  const W=wall(V.w,[V.se[0],front]),x=u=>u-V.w[0]
  const edge=a=>{const u=a+V.w[0];return u<V.head[0]?UP:u>V.foot[0]?DECK:UP+(DECK-UP)*(u-V.head[0])/(V.foot[0]-V.head[0])}
  const bays=[-37.6,-33.9,-30.2,-26.5].map(u=>x(u))
  W.wall('render',C.cream,0,W.length,low,edge,0,{breaks:[x(V.head[0]),x(V.foot[0])],grid:1.3,holes:bays.map(b=>[b-1.45,b+1.45,.55,3.15,.2])})
  for(const [i,b] of bays.entries())W.window(b,1.85,2.9,2.6,0,{cols:i===1?4:3,rows:[.74],depth:.2,frame:0x6b7072,sillColor:0x9a9b96,room:{depth:3.2,wall:0xa79f8b,back:0x6d685c,floor:0x64574a},drape:i%2?[[0,.22,0xd9cfb5],[.8,1,0xd9cfb5]]:null})
  W.run('cast',0x77746c,[[0,low],[.08,low],[.08,.42],[.05,.46],[0,.46]],0,x(-20.8))
  for(let a=0,i=0;a<19;a+=4.7,i++)W.mark(i%2?'foot1':'foot2',a,a+4.7,-.15,.95,0)
  // soot of the two flues, runs below the coping
  W.mark('soot',x(-19.1),x(-16.2),limb.peak-1.2,edge(x(-18))-.2,0)
  W.mark('runs2',.3,4.6,UP-5,UP-.16,0,{tint:0xeeeeee});W.mark('runs1',9.6,14,UP-3.4,UP-.16,0,{tint:0xe2e2e2});W.mark('runs2',x(-4),x(.6),RING+.7,DECK-.16,0);W.mark('runs1',x(-13),x(-9.4),RING+2.4,edge(x(-9.6))-.2,0)
  for(const s of [-.2,.2])W.tube('zinc',C.steel,[[x(-26.6)+s,11.6,.16],[x(-26.6)+s,UP+.7,.16]],.036,{sides:6})
  for(let h=11.9;h<UP+.5;h+=.3)W.tube('zinc',C.steel,[[x(-26.6)-.2,h,.16],[x(-26.6)+.2,h,.16]],.022,{near:true,sides:5,caps:false})
  W.box('sheet',C.wine,x(4.3),DECK-1.15,.16,.74,1.15,.32,{bevel:.015})
  for(const [u,h,d] of [[-18.35,2.1,.34],[-17.3,1.55,.2]]){
   const y=limb.peak-.65-(u+19)*.35
   W.lathe('zinc',0x55504c,x(u),y,1.05,[[d*.5,0],[d*.5,h],[d*.72,h+.03],[d*.72,h+.07]],{sides:14})
   W.lathe('zinc',0x4a4643,x(u),y+h+.2,1.05,[[d*.95,0],[.01,.2]],{sides:14});for(let k=0;k<3;k++){const a=k*2.1;W.box('zinc',0x4a4643,x(u)+cos(a)*d*.55,y+h+.12,1.05+sin(a)*d*.55,.02,.2,.02,{near:true,bevel:0})}
  }

  // Anthracite box frame with a recessed cream panel, carried over the
  // recessed ground floor.
  const a0=-36.6,a1=-19.2,z1=-8.9,b0=4.0,t0=11.95,w=.62,deep=-10.7
  const B=(k,h,x0,x1,y0,y1,z0,z2,o)=>F.box(k,h,(x0+x1)/2,(y0+y1)/2,(z0+z2)/2,x1-x0,y1-y0,z2-z0,o)
  B('sheet',C.anth,a0,a0+w,b0,t0,zW,z1,{bevel:.02,grid:1.4});B('sheet',C.anth,a1-w,a1,b0,t0,zW,z1,{bevel:.02,grid:1.4})
  B('sheet',C.anth,a0+w,a1-w,t0-w,t0,zW,z1,{bevel:.02,grid:1.4,open:'lr'});B('sheet',C.anth,a0+w,a1-w,b0,b0+.42,zW,z1,{bevel:.02,grid:1.4,open:'lr'})
  for(let u=a0+2.4;u<a1-1;u+=2.4)for(const h of [t0-w/2,b0+.21])F.box('sheet',0x33383a,u,h,z1+.002,.016,h>6?w-.06:.36,.012,{near:true,bevel:0})
  for(const u of [a0+w/2,a1-w/2])for(let h=b0+2;h<t0-1;h+=2)F.box('sheet',0x33383a,u,h,z1+.002,w-.06,.016,.012,{near:true,bevel:0})
  F.run('sheet',C.anthDark,[[z1+.05,t0-.02],[z1+.05,t0+.05],[zW,t0+.16],[zW,t0+.1]],a0-.04,a1+.04)
  // panel, clerestory strip above and glazed slot on the left
  F.wall('render',C.cream,a0+w+1.05,a1-w,b0+.42,t0-w-1.02,deep,{grid:1.3})
  F.run('sheet',C.alu,[[deep,t0-w-1.02],[deep+.09,t0-w-1.03],[deep+.09,t0-w-1.08],[deep,t0-w-1.08]],a0+w+1.05,a1-w)
  F.window((a0+a1)/2,t0-w-.51,a1-a0-2*w,1.02,deep+.05,{cols:9,depth:.05,sill:false,frame:C.alu,room:{depth:1.8,wall:0x8f887a,back:0x4f4b43}})
  F.window(a0+w+.52,(b0+.42+t0-w-1.02)/2,1.04,t0-w-1.02-b0-.42,deep+.05,{cols:1,rows:[.33,.66],depth:.05,sill:false,frame:C.alu,room:{depth:1.8,wall:0x8f887a,back:0x4f4b43}})
  F.mark('runs2',a0+3,a0+6.6,t0-w-3.6,t0-w-1.08,deep,{tint:0xe6e6e6})
  // boarded soffit over the pavement, with four round lights
  for(let u=a0+.2;u<a1-.2;u+=.3)F.box('sheet',0x3d4244,u+.15,b0-.02,(zW+z1)/2,.285,.03,z1-zW-.1,{near:true,bevel:.004})
  for(let u=a0+2.2;u<a1;u+=4.3)F.lathe('plain',0xf1ead4,u,b0-.06,-11.2,[[.01,0],[.11,0],[.13,.03]],{near:true})
  for(const u of [a0+.5,-32.2,-28.1,-23.9,a1-.5]){F.tube('render',0xcfc8b2,[[u,-.6,z1-.6],[u,b0,z1-.6]],.4,{sides:18,caps:false});F.lathe('cast',0x77746c,u,-.6,z1-.6,[[.24,0],[.24,.8],[.2,.84]],{sides:18})}

  // Flat street gallery over ADEN. Keep the main auditorium fold behind it.
  const {leg,valley,v:zF,u1,peak}=limb,top=RING+.5
  const k=(peak-top)/(valley-leg)*1,yAt=u=>u<valley?peak-(u-leg)*(peak-top)/(valley-leg):top
  B('sheet',C.wine,a1,leg,TER-.3,peak-.05,zW,zF,{bevel:.02,grid:1.4})
  const band=[[0,.05],[0,-.86],[-.05,-.9],[-1.15,-1.24],[-1.15,-1.18],[-.1,-.82],[-.1,0],[-.22,.05],[-.22,.09],[0,.09]]
  F.trim('sheet',C.wine,[[a1,zF,peak],[leg,zF,peak],[valley,zF,top],[u1,zF,top],[u1,-18.2,top],[14.08,-27.17,top]],band)
  for(let u=valley+1.9;u<u1;u+=2.05)F.box('sheet',0x5a2125,u,top-.4,zF+.004,.018,.86,.014,{near:true,bevel:0})
  for(const u of [leg+2.6,leg+5.2,leg+7.8,leg+10.2])F.box('sheet',0x5a2125,u,yAt(u)-.4,zF+.004,.018,.86,.014,{near:true,bevel:0})
  // flat membrane behind the parapet
  for(let j=0;j<4;j++)for(let i=0;i<5;i++){
   const p=(i,j)=>{const u=a1+(valley+.5-a1)*i/5;return [u,(u<leg?peak:yAt(u))+.03,zF-.18+(zW-zF+.18)*j/4]}
   F.sheet('bitumen',[0x565a5a,0x3d4142,0x666b6a][(i*2+j)%3],p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),{grid:1.4})
  }
  // rust runs at the valley, where the gutter overflows
  F.mark('rust',valley-.5,valley+.8,top-.88,top+.02,zF)
  // Glass and cream panel below the parapet.
  const g0=zF-1.15,under=u=>yAt(u)-1.24
  const gl=(x0,x1,y0,yA,yB,cols)=>{
   F.sheet('pane',0xffffff,[x0,y0(x0),g0],[x1,y0(x1),g0],[x1,yB,g0],[x0,yA,g0],{near:false})
   F.sheet('plain',0x5b5a52,[x0,y0(x0),g0-1.4],[x1,y0(x1),g0-1.4],[x1,yB,g0-1.4],[x0,yA,g0-1.4])
   const n=cols
   for(let i=0;i<=n;i++){const u=x0+(x1-x0)*i/n,a=y0(u),b=yA+(yB-yA)*i/n;if(b-a>.05)F.box('sheet',C.alu,u,(a+b)/2,g0+.02,.06,b-a,.08,{bevel:.006})}
  }
  const split=-9.4,panelTop=u=>under(u)-1.05
  F.wall('render',C.cream,leg+.55,split,TER,panelTop,g0,{grid:1.3})
  gl(leg,leg+.55,()=>TER,under(leg),under(leg+.55),1);gl(leg+.55,split,panelTop,under(leg+.55),under(split),7);gl(split,valley,()=>TER,under(split),under(valley),4)
  F.box('sheet',C.alu,(split+valley)/2,TER+.75,g0+.02,valley-split,.06,.08,{bevel:.006})
  // Ribbon windows under the limb, with light curtains.
  const y0=TER+.18,y1=top-1.24,cream=C.creamShade
  const ribbon=(f,x0,x1,z)=>{
   const n=max(1,round((x1-x0)/2.45)),s=(x1-x0)/n
   for(let i=0;i<n;i++){
    const a=x0+i*s,c=a+s/2
    const o=(i*7)%5
    f.window(c,(y0+y1)/2,s-.16,y1-y0,z,{cols:3,depth:.09,frame:C.alu,width:.055,sillColor:0xa4a7a4,lip:.08,room:{depth:2.6,wall:0xa9a08a,back:0x6f6a5d},drape:o===3?[[0,.3,0xdedbd0]]:o===1?[[0,.62,0xd9d8d2]]:[[0,.34,0xdcdad0],[.4,.98,0xe4e2da]]})
    f.box('render',cream,a,(y0+y1)/2,z-.02,.16,y1-y0+.3,.16,{bevel:.012})
   }
   f.box('render',cream,x1,(y0+y1)/2,z-.02,.16,y1-y0+.3,.16,{bevel:.012})
   f.wall('render',cream,x0,x1,TER-.4,y0,z,{grid:1.4})
   f.wall('render',cream,x0,x1,y1,y1+.35,z,{grid:1.4})
  }
  ribbon(F,valley+.1,u1-.9,g0+.05)
  const E=wall([u1-1.1,g0],[u1-1.1,-18.2]);ribbon(E,0,E.length,0)
  const E2=wall([14.3,-18.2],[14.02,-27.1]);E2.wall('render',cream,0,E2.length,low,top-1,0,{grid:1.3,holes:[[1.2,3.4,y0,y1,.12],[5.2,7.4,y0,y1,.12]]});for(const c of [2.3,6.3])E2.window(c,(y0+y1)/2,2.2,y1-y0,0,{cols:2,depth:.12,frame:C.alu,drape:[[0,1,0xd9d6ca]]})
  F.box('render',cream,13.7,3.2,-18.2,1.3,6.2,.2,{bevel:0,grid:1.4})
  const E3=wall([14.08,-27.17],plan[12]);E3.wall('render',cream,0,E3.length,low,RING-.5,0,{grid:1.3})
  // flag at the corner of the limb
  F.tube('zinc',0xc9cbc8,[[u1-.35,top,zF-.3],[u1-.35,top+3.4,zF-.3]],.05,{sides:8})
  F.lathe('zinc',0xc9b064,u1-.35,top+3.4,zF-.3,[[.01,0],[.05,.04],[.05,.08],[.01,.12]],{near:true})
  flag?.([u1-.33,top+3.22,zF-.3],[1,0],1.55,1.02,'BKC · zastava')

  // Low walled yard west of the shop.
  const yard=[[-20.6,-8.9],[-20.6,-.05],[-7.45,-.05]],yb=level(-14,-4)+.05
  F.trim('render',C.cream,yard.map(([a,b])=>[a,b,0]),[[0,low],[0,1.98],[-.24,1.98],[-.24,low]])
  F.trim('cast',0xa9a498,yard.map(([a,b])=>[a,b,0]),[[.05,1.96],[.05,2.03],[-.12,2.08],[-.29,2.03],[-.29,1.96]])
  F.trim('cast',0x77746c,yard.map(([a,b])=>[a,b,0]),[[0,low],[.06,low],[.06,.36],[.03,.4],[0,.4]])
  F.face('gravel',0x9d9488,[[-20.4,yb,-8.9],[-20.4,yb,-.2],[-7.4,yb,-.2],[-7.4,yb,-8.9]],{up:[0,1,0]})
  const Y=wall([-20.55,-8.9],[-7.3,-8.9])
  Y.wall('render',C.cream,0,Y.length,low,TER+.1,0,{grid:1.3,holes:[[1.4,4.2,1.1,2.9,.16],[6.4,9.2,1.1,2.9,.16],[10.7,11.8,.1,2.35,.2]]})
  for(const c of [2.8,7.8])Y.window(c,2,2.8,1.8,0,{cols:3,rows:[.7],depth:.16,frame:0xb7bab7,blind:[.4,0xdad4c2]})
  Y.box('sheet',0x6a7274,11.25,1.22,-.16,1.1,2.25,.07,{bevel:.01});Y.condenser(5.3,2.5,0);Y.condenser(10,3.3,0)
  F.run('sheet',C.anth,[[-9.5,TER+.02],[-8.72,TER+.02],[-8.72,TER-.42],[-8.76,TER-.42],[-8.76,TER-.04],[-9.5,TER-.04]],-20.7,-7.3)
  F.sheet('bitumen',0x55595a,[-20.6,TER+.03,-8.75],[-7.3,TER+.03,-8.75],[-7.3,TER+.03,g0],[-20.6,TER+.03,g0],{grid:1.5})
  const front17=wall([-20.8,0],[-7.4,-.05]);for(let a=0;a<13;a+=4.4)front17.mark(a%8?'foot1':'foot2',a,min(13.2,a+4.4),-.1,.85,-.05)
  front17.mark('runs2',2,5,.8,1.95,-.05)
 }
 function region2(name){return kit.region(name)}

 // ------------------------------------------------------------ ADEN shop
 function shop(){
  const u0=-7.3,u1=20.82,edge=.95,TOP=TER+.05
  // Terrace: pale concrete tiles, dirty joints, conductor clips, parapet.
  const back=limb.v-1.1,tone=[0xb9b4aa,0xaca79c,0xc3beb4,0xa19c92,0xb3aba0]
  for(let i=0;i<19;i++)for(let j=0;j<8;j++){
   const a=u0+(u1-.1-u0)*i/19,b=u0+(u1-.1-u0)*(i+1)/19,c=edge-.2+(back-edge+.2)*j/8,d=edge-.2+(back-edge+.2)*(j+1)/8
   F.sheet('slab',tone[rnd()*5|0],[a,TER-.08,c],[b,TER-.08,c],[b,TER-.08,d],[a,TER-.08,d])
  }
  for(let i=0;i<3;i++)F.sheet('slab',tone[i],[limb.u1-1.1,TER-.08,back+(-13.4-back)*i/3],[20.5,TER-.08,back+(-13.4-back)*i/3],[20.5-(i===2?.1:0),TER-.08,back+(-13.4-back)*(i+1)/3],[limb.u1-1.1,TER-.08,back+(-13.4-back)*(i+1)/3],{grid:1.6})
  F.face('slab',tone[1],[[limb.u1-1.1,TER-.08,-13.4],[20.4,TER-.08,-13.5],[14.3,TER-.08,-18.2],[limb.u1-1.1,TER-.08,-18.2]],{up:[0,1,0]})
  for(const [u,v,r] of [[-2,-4,2.4],[7,-6.4,2],[14.6,-3.2,2.2],[18,-9.6,1.7]])F.stain('pond',[u-r,TER-.068,v+r],[u+r,TER-.068,v+r],[u+r,TER-.068,v-r],[u-r,TER-.068,v-r])
  F.stain('moss',[-7,TER-.066,-9.6],[4,TER-.066,-9.6],[4,TER-.066,-10.6],[-7,TER-.066,-10.6])
  // Canopy: folded anthracite fascia, sloped underside down to the glass.
  const outline=[[u0,-8.9],[u0,edge],[u1+.1,edge],[u1+.1,.12],[20.62,-13.42],[14.6,-18.1]]
  const path=outline.slice(0,4)
  F.trim('sheet',C.anth,path.map(([a,b])=>[a,b,TOP]),[[0,.02],[0,-.56],[-.03,-.6],[-.12,-.6],[-.12,-.05],[-.28,-.02],[-.28,.02]])
  // The visible side of the parapet is a grey-green capping.
  F.trim('sheet',0x707a72,outline.map(([a,b])=>[a,b,TOP]),[[.04,.05],[.04,-.02],[.0,-.02],[.0,.02],[-.3,.02],[-.3,-.1],[-.32,-.1],[-.32,.05]])
  for(let u=u0+1.2;u<u1;u+=1.02)F.box('zinc',0x8d8f8a,u,TOP+.085,edge-.14,.05,.08,.05,{near:true,bevel:.008})
  F.tube('zinc',0x9a6a48,[[u0+.4,TOP+.13,edge-.14],[u1-.2,TOP+.13,edge-.14]],.012,{near:true,sides:5,caps:false})
  F.sheet('sheet',C.anthDark,[u0,2.98,-.02],[u1,2.98,-.02],[u1,TOP-.58,edge-.1],[u0,TOP-.58,edge-.1],{grid:1.5})
  for(const u of [u0+.01,u1+.08])F.face('sheet',C.anthDark,[[u,2.98,-.02],[u,TOP-.58,edge-.1],[u,TOP,edge-.1],[u,TOP,-.02]],{up:[u<0?-1:1,0,0]})
  for(let u=u0+1.55;u<u1;u+=1.55)F.sheet('sheet',0x1d2021,[u-.012,2.985,.005],[u+.012,2.985,.005],[u+.012,TOP-.575,edge-.09],[u-.012,TOP-.575,edge-.09],{near:true})
  // Wedge over the entrance: a deeper boxed soffit with a pointed left end.
  const w0=6.9,w1=13.65
  F.face('sheet',0x34393b,[[w0,TOP-.6,edge-.04],[w1,TOP-.6,edge-.04],[w1,2.95,edge-.42],[w0+1.1,2.78,edge-.42]],{up:[0,-.4,1]})
  F.face('sheet',0x24282a,[[w0+1.1,2.78,edge-.42],[w1,2.95,edge-.42],[w1,2.95,-.75],[w0+1.1,2.78,-.75]],{up:[0,-1,0]})
  F.face('sheet',0x2a2e30,[[w0,TOP-.6,edge-.04],[w0+1.1,2.78,edge-.42],[w0+1.1,2.78,-.75],[w0,TOP-.6,-.75]],{up:[-1,-.3,0]})
  F.face('sheet',0x2a2e30,[[w1,TOP-.6,edge-.04],[w1,2.95,edge-.42],[w1,2.95,-.75],[w1,TOP-.6,-.75]],{up:[1,-.1,0]})
  for(const u of [9.3,10.7,12.1])F.lathe('plain',0xf4eeda,u,2.8+(u-8)*.03,-.05,[[.01,0],[.075,0],[.09,.03]],{near:true})
  // Steel posts, braces and the white window boxes with their graphics.
  for(const u of adenPostU){
   const y=level(u,edge)+.12
   F.box('zinc',C.alu,u,(y+TOP-.6)/2,edge-.06,.09,TOP-.6-y,.09,{bevel:.008})
   F.box('zinc',C.steel,u,y+.012,edge-.06,.22,.024,.22,{near:true,bevel:.004})
   for(const [a,b] of [[-.08,-.08],[.08,.08],[-.08,.08],[.08,-.08]])F.lathe('zinc',0x9d9f9d,u+a,y+.02,edge-.06+b,[[.014,0],[.014,.022],[.001,.024]],{near:true,sides:6})
   if(u>0&&u<20)F.tube('zinc',C.alu,[[u,TOP-.72,edge-.06],[u+(u>10?1.9:-1.9),3.02,.62]],.05,{sides:8})
  }
  const shelf=[[-6.95,-3.6],[-3.45,-.2],[-.05,3.3],[3.45,6.95],[13.95,16.9],[17.05,20.45]]
  const food=[[1600,244,112,170],null,null,[1712,244,112,170],[1824,244,112,170],[1936,244,112,170]]
  for(const [i,[a,b]] of shelf.entries()){
   const c=(a+b)/2,w=b-a,right=i>3,bottom=right?.72:.62,h=right?2.3:2.62,z=.62
   // box: cheeks, deck, head, tapered supports underneath
   F.box('sheet',C.alu,c,bottom-.04,z/2,w+.06,.07,z+.06,{bevel:.012})
   F.box('sheet',C.alu,c,bottom+h+.03,z/2,w+.06,.07,z+.06,{bevel:.012})
   for(const x of [a,b])F.box('sheet',C.alu,x,bottom+h/2,z/2,.06,h,z,{bevel:.01})
   const n=right?4:3
   for(let k=1;k<n;k++)F.box('sheet',C.alu,a+w*k/n,bottom+h/2,z,.05,h,.06,{bevel:.008})
   F.sheet('pane',0xffffff,[a,bottom,z],[b,bottom,z],[b,bottom+h,z],[a,bottom+h,z])
   // printed film on the inside of the glass: dark ground, one picture
   F.box('plain',0x17191a,c,bottom+h/2,z-.06,w-.08,h,.012,{bevel:0})
   if(food[i])for(let k=0;k<(right?2:2);k++){const x=a+w*(k+.5)/2;sign(F.pt,food[(i+k*0)%6],x,bottom+h*.5,z-.05,w/2-.22,h-.16)}
   for(const x of [a+.55,b-.55]){F.face('render',C.cream,[[x-.3,bottom-.08,.6],[x+.3,bottom-.08,.6],[x+.12,-.1,.32],[x-.12,-.1,.32]],{up:[0,-.2,1]});F.face('render',C.creamShade,[[x-.3,bottom-.08,.6],[x-.12,-.1,.32],[x-.12,-.1,-.1],[x-.3,bottom-.08,-.1]],{up:[-1,-.2,0]});F.face('render',C.creamShade,[[x+.3,bottom-.08,.6],[x+.12,-.1,.32],[x+.12,-.1,-.1],[x+.3,bottom-.08,-.1]],{up:[1,-.2,0]})}
  }
  // Wall behind and below, piers beside the recessed door.
  F.wall('render',C.cream,u0,w0+.45,low,3.1,0,{grid:1.3});F.wall('render',C.cream,w1+.05,u1,low,3.1,0,{grid:1.3})
  F.run('cast',0x77746c,[[0,low],[.06,low],[.06,.3],[.035,.33],[0,.33]],u0,w0+.45);F.run('cast',0x77746c,[[0,low],[.06,low],[.06,.3],[.035,.33],[0,.33]],w1+.05,u1)
  for(let a=u0,i=0;a<w0;a+=4.6,i++)F.mark(i%2?'foot1':'foot2',a,min(w0+.4,a+4.6),-.1,.55,0)
  F.mark('foot2',w1+.1,17.2,-.1,.62,0);F.mark('foot1',17.2,20.8,-.1,.62,0)
  const dz=-.62,dl=adenDoor-1.2,dr=adenDoor+1.2,y=level(adenDoor,.3)+.18
  F.wall('render',C.cream,w0+.45,w1+.05,low,3.1,dz,{grid:1,holes:[[dl,dr,y,2.88,0]]})
  F.face('render',C.creamShade,[[w0+.45,low,0],[w0+.45,low,dz],[w0+.45,3.1,dz],[w0+.45,3.1,0]],{up:[1,0,0]});F.face('render',C.creamShade,[[w1+.05,low,0],[w1+.05,low,dz],[w1+.05,3.1,dz],[w1+.05,3.1,0]],{up:[-1,0,0]})
  // Door: two leaves with transom, pulls, closer, mat, opening hours.
  const H=2.88-y,m=y+H/2,fr=C.steel
  for(const x of [dl+.035,dr-.035])F.box('sheet',fr,x,m,dz-.02,.07,H,.14,{bevel:.01})
  F.box('sheet',fr,adenDoor,2.845,dz-.02,2.4,.07,.14,{bevel:.01});F.box('sheet',fr,adenDoor,y+2.12,dz-.02,2.4,.08,.13,{bevel:.01})
  F.sheet('pane',0xffffff,[dl,y+2.12,dz-.03],[dr,y+2.12,dz-.03],[dr,2.86,dz-.03],[dl,2.86,dz-.03])
  for(const s of [-1,1]){
   const c=adenDoor+s*.56,w=1.1
   for(const x of [c-w/2+.045,c+w/2-.045])F.box('sheet',0x9da1a0,x,y+1.05,dz-.03,.09,2.06,.055,{bevel:.008})
   F.box('sheet',0x9da1a0,c,y+.11,dz-.03,w-.18,.2,.055,{bevel:.008});F.box('sheet',0x9da1a0,c,y+2.04,dz-.03,w-.18,.08,.055,{bevel:.008});F.box('sheet',0x9da1a0,c,y+1.0,dz-.03,w-.18,.07,.055,{bevel:.008})
   F.sheet('pane',0xffffff,[c-w/2+.09,y+.2,dz-.03],[c+w/2-.09,y+.2,dz-.03],[c+w/2-.09,y+2,dz-.03],[c-w/2+.09,y+2,dz-.03])
   const p=adenDoor+s*.1;F.tube('zinc',0xc4c6c4,[[p,y+.75,dz],[p,y+.75,dz+.075],[p,y+1.55,dz+.075],[p,y+1.55,dz]],.028,{near:true,sides:8})
   F.box('sheet',0x5b5f60,c+s*.2,y+2.03,dz+.02,.3,.06,.05,{near:true,bevel:.008})
  }
  F.mark('notice',adenDoor-1.0,adenDoor-.68,y+1.2,y+1.52,dz-.026,{near:true});F.mark('menu',adenDoor+1.42,adenDoor+1.98,y+.95,y+1.55,dz+.01)
  F.box('sheet',0x2d3133,adenDoor+1.7,y+1.25,dz+.005,.62,.66,.016,{near:true,bevel:.004})
  F.box('plain',0x3a3836,adenDoor,y-.005,.0,2.3,.03,1.05,{bevel:.006});for(let i=0;i<13;i++)F.box('plain',0x23211f,adenDoor,y+.014,-.47+i*.078,2.2,.012,.03,{near:true,bevel:0})
  F.box('slab',0xb9b4aa,adenDoor,y-.1,-.1,5.9,.16,1.35,{bevel:.015});room(dl,dr,y,dz)
  // end pier with its downpipe
  F.box('render',C.cream,20.7,1.2,.3,.36,4.2,.62,{bevel:.015,grid:1.4});const pr=wall([20.88,.6],[20.88,-1]);pr.downpipe(.42,0,.05,TOP-.62,{color:0x55585a,d:.1})
  // Letters: cut from sheet, white edge, on a rail over the fascia.
  const ht=.98,wide=textWidth('ADEN')*ht*1.42,W=6.42
  const L=Object.assign({},F,{sheet:(k,c,...p)=>F.sheet(k,c,...p.slice(0,4).map(([x,y,z])=>[W+(x-W)*1.5,y,z]))})
  letters(L,'ADEN',W,TOP-.5,edge+.05,{height:ht,depth:.12,weight:.16,slant:.2,face:C.green,edge:C.white,rim:.035,gap:.09})
  for(const h of [TOP-.32,TOP+.28])F.box('zinc',C.steel,W+2.6,h,edge+.02,5.1,.045,.03,{near:true,bevel:.004})
  for(const x of [W+.3,W+1.7,W+3.2,W+4.7])F.box('zinc',C.steel,x,TOP-.02,edge+.0,.04,.75,.04,{near:true,bevel:.004})

  // A shop behind the door: shelves, a counter with a lamp row, tiles.
  function room(a,b,y,z){
   const q={near:false},x0=6.8,x1=14.4,z0=z-.08,z1=z-7.4,h=3.35
   F.sheet('plain',0xcac3b4,[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1],{grid:2});F.sheet('plain',0xd9d6cd,[x0,h,z1],[x1,h,z1],[x1,h,z0],[x0,h,z0],{grid:2})
   F.sheet('plain',0xc9c2b2,[x0,y,z1],[x1,y,z1],[x1,h,z1],[x0,h,z1],{grid:2});F.sheet('plain',0xb9b2a2,[x0,y,z0],[x0,y,z1],[x0,h,z1],[x0,h,z0],{grid:2});F.sheet('plain',0xb9b2a2,[x1,y,z1],[x1,y,z0],[x1,h,z0],[x1,h,z1],{grid:2})
   for(let i=1;i<9;i++)F.box('plain',0xaea797,(x0+x1)/2,y+.003,z0-i*.85,x1-x0,.004,.012,{near:true,bevel:0})
   const goods=[0xb5402f,0xd7b13c,0x3f6d8a,0xe2dfd2,0x4b7a43,0x9b5a2c,0xc87a2c]
   for(const [cx,len,dep] of [[8,5.4,.6],[13.4,5.4,.6]]){
    for(let s=0;s<5;s++){
     F.box('plain',0xe0ddd3,cx,y+.18+s*.42,z0-3.6,dep,.03,len,{bevel:0})
     for(let k=0;k<22;k++){const g=goods[(k*3+s*5)%7];F.box('plain',mixTone(g,.8+.3*rnd()),cx+(cx<10?.08:-.08),y+.31+s*.42,z0-3.6-len/2+.13+k*.24,.34,.16+.13*rnd(),.2,{bevel:0,near:false})}
    }
    F.box('plain',0x8f8b80,cx+(cx<10?-.27:.27),y+1.05,z0-3.6,.05,2.1,len,{bevel:0})
   }
   F.box('timber',0xa98256,10.7,y+.5,z0-5.6,3,.98,.7,{bevel:.02});F.box('plain',0x2f3234,10.7,y+1.01,z0-5.6,3.1,.05,.8,{bevel:.01});F.box('pane',0xffffff,9.9,y+1.28,z0-5.45,1.3,.45,.5,{bevel:0});F.box('plain',0x25282a,11.6,y+1.2,z0-5.6,.4,.3,.35,{bevel:.02})
   for(let i=0;i<3;i++)F.box('timber',0xb98d5a,10.7,y+1.6+i*.42,z1+.14,3.8,.035,.26,{bevel:0});for(let i=0;i<30;i++)F.box('plain',[0xc79a5a,0xb07a3b,0xd8b378][i%3],9+(i%10)*.38,y+1.68+(i/10|0)*.42,z1+.15,.28,.12,.16,{bevel:.03})
   for(let i=0;i<3;i++){F.box('light',0xfff4dd,10.7,h-.03,z0-1.3-i*2.3,2.6,.04,.18,{bevel:0})}
  }
 }

 // ------------------------------------- south-east side of the shop block
 function sides(){
  const S=wall(plan[16],plan[15]),L=S.length,TOP=TER+.05
  S.wall('render',C.cream,0,L,low,3.12,0,{grid:1.3,holes:[[5.1,8.5,.92,2.4,.16],[9.55,11.7,.1,2.6,.55]]})
  // dark deep fascia, standing 12 cm forward
  S.run('sheet',C.band,[[0,3.1],[.12,3.06],[.14,3.1],[.14,TOP-.03],[0,TOP-.03]],-.1,L+.05,{grid:1.4})
  for(let a=1.55;a<L;a+=1.55)S.box('sheet',0x121917,a,3.78,.142,.014,1.4,.01,{near:true,bevel:0})
  S.window(6.8,1.66,3.4,1.48,0,{cols:5,depth:.16,frame:0x2b2521,sillColor:0x6d6b66,room:{depth:2.4,wall:0x8c8371,back:0x4c473d},drape:[[.02,.2,0xe0dccd],[.42,.6,0xb58d4e],[.8,.98,0xe0dccd]]})
  S.box('sheet',0x20292a,10.62,1.35,-.5,2.15,2.5,.08,{bevel:.01});for(const s of [-1,1]){S.box('sheet',0x2c3a3b,10.62+s*.52,1.3,-.44,.98,2.32,.05,{bevel:.012});S.sheet('pane',0xffffff,[10.62+s*.52-.3,1.2,-.41],[10.62+s*.52+.3,1.2,-.41],[10.62+s*.52+.3,2.25,-.41],[10.62+s*.52-.3,2.25,-.41]);S.box('plain',0x15191a,10.62+s*.52,1.72,-.419,.62,1.07,.01,{bevel:0});S.tube('zinc',0xb9bbb8,[[10.62+s*.1,.95,-.42],[10.62+s*.1,.95,-.35],[10.62+s*.1,1.35,-.35],[10.62+s*.1,1.35,-.42]],.024,{near:true,sides:6})}
  S.box('cast',0x9a968d,10.62,.03,.2,2.5,.16,1,{bevel:.02})
  S.run('cast',0x77746c,[[0,low],[.06,low],[.06,.34],[.035,.37],[0,.37]],0,9.5);S.run('cast',0x77746c,[[0,low],[.06,low],[.06,.34],[.035,.37],[0,.37]],11.75,L)
  for(let a=0,i=0;a<9.4;a+=4.7,i++)S.mark(i%2?'foot1':'foot2',a,a+4.7,-.15,.9,0)
  S.mark('runs2',.5,4.4,1.1,3.08,0,{tint:0xe0e0e0});S.mark('flake',3.2,5,.4,1,0);S.mark('house',8.75,9.25,2.05,2.3,0)
  S.box('plain',0xd8d6cc,4.3,1.5,.05,.34,.46,.1,{near:true,bevel:.01})
  const D=wall(plan[15],plan[14]),M=D.length
  D.wall('render',C.cream,0,M,low,3.12,0,{grid:1.3,holes:[[1.4,6.2,.8,2.55,.16]]});D.run('sheet',C.band,[[0,3.1],[.12,3.06],[.14,3.1],[.14,TOP-.03],[0,TOP-.03]],-.05,M+.05,{grid:1.4})
  D.window(3.8,1.675,4.8,1.75,0,{cols:5,rows:[.72],depth:.16,frame:0x6b7072,room:{depth:2.6,wall:0x9a917e,back:0x55503f},drape:[[0,.18,0xdad4c2],[.6,.98,0xdad4c2]]})
  D.run('cast',0x77746c,[[0,low],[.06,low],[.06,.34],[.035,.37],[0,.37]],0,M);D.mark('foot1',0,M/2,-.15,.8,0);D.mark('foot2',M/2,M,-.15,.8,0)
  // West side: tall wall over the library wing, closed towards the lane.
  const N=wall(V.wR,V.w);N.wall('render',0xcfcab8,0,N.length,low,UP,0,{grid:1.4,holes:[[3.2,5.2,9,10.2,.16],[8.6,10.6,9,10.2,.16],[14,16,9,10.2,.16]]})
  for(const a of [4.2,9.6,15])N.window(a,9.6,2,1.2,0,{cols:2,depth:.16,frame:0xcfd0cb,room:{depth:1.2}})
  N.mark('runs3',0,5,9.4,UP-.16,0);N.mark('runs1',6,11,10.4,UP-.16,0);N.mark('runs3',12.4,18,9.8,UP-.16,0);N.mark('runs2',19,24,10,UP-.16,0);N.mark('peel',5.4,16,RING+1.2,RING+2.6,0)
  // Flat roof and blind ends of the library wing.
  const lib=[plan[4],plan[5],plan[6],plan[7]],top=7.36
  F.face('bitumen',0x55534f,[[-40.6,top,-20.3],[lib[1][0],top,lib[1][1]],[lib[2][0],top,lib[2][1]],[-42,top,-35.7]],{up:[0,1,0]})
  F.stain('pond',[-46.6,top+.01,-27],[-43,top+.01,-27],[-43,top+.01,-31],[-46.6,top+.01,-31]);F.stain('leaves',[-46.8,top+.012,-21],[-42,top+.012,-21],[-42,top+.012,-22.6],[-46.8,top+.012,-22.6])
  F.trim('sheet',0x4b5153,[[-40.4,-20.12],[lib[1][0]-.12,lib[1][1]+.14]].map(([a,b])=>[a,b,top]),[[.06,.12],[.06,-.16],[.04,-.16],[.04,.08],[-.34,.12],[-.34,-.02],[-.36,-.02],[-.36,.16]],{side:-1})
  F.trim('sheet',0x4b5153,[[lib[2][0]-.12,lib[2][1]-.14],[-42.3,-35.9]].map(([a,b])=>[a,b,top]),[[.06,.12],[.06,-.16],[.04,-.16],[.04,.08],[-.34,.12],[-.34,-.02],[-.36,-.02],[-.36,.16]],{side:-1})
  for(const [a,b,n] of [[lib[1],lib[0],0],[lib[3],lib[2],1]]){
   const w=wall(a,b),l=w.length
   w.wall('render',0xded9c6,0,l,low,top,0,{grid:1.3,holes:n?[[1.6,3.4,4.6,5.9,.16]]:[[1.2,3,4.6,5.9,.16],[4,5.8,4.6,5.9,.16],[1.2,3,1.4,2.8,.16]]})
   for(const [x,y,h] of n?[[2.5,5.25,1.3]]:[[2.1,5.25,1.3],[4.9,5.25,1.3],[2.1,2.1,1.4]])w.window(x,y,1.8,h,0,{cols:2,depth:.16,frame:0xc9ccc8,drape:[[0,.3,0xdad4c2]],blind:[.25,0xddd6c4]})
   w.run('cast',0x77746c,[[0,low],[.07,low],[.07,.4],[.04,.44],[0,.44]],0,l);w.mark('foot1',0,l/2,-.15,.95,0);w.mark('foot2',l/2,l,-.15,.95,0);w.mark('runs2',l*.55,l,3.2,top-.1,0);w.downpipe(l-.3,0,0,top-.1,{color:0x5d6062})
  }
 }

 // --------------------------------------- masts, shed and roof furniture
 function equipment(){
  const y=UP
  // corrugated white shed on sleepers
  {
   const f=kit.frame((x,h,z)=>{const c=cos(.06),s=sin(.06);return [-38.3+c*x-s*z,y+h,-32+s*x+c*z]}),w=3.5,d=3.4,h=2.35
   for(const x of [-1.5,1.5])f.box('timber',0x6b5a48,x,.09,0,.22,.18,d+.3,{bevel:.02})
   f.box('sheet',0xe4e5e2,0,.18+h/2,0,w,h,d,{bevel:.03,grid:1.2})
   for(let i=0;i<=20;i++){const x=-w/2+.09+i*(w-.18)/20;for(const s of [-1,1])f.box('sheet',0xf0f1ee,x,.18+h/2,s*(d/2+.012),.05,h-.1,.028,{near:true,bevel:.008})}
   f.run('sheet',0xdfe1df,[[-d/2-.2,h+.2],[d/2+.2,h+.36],[d/2+.2,h+.42],[-d/2-.2,h+.26]],-w/2-.16,w/2+.16)
   for(let i=0;i<14;i++)f.box('sheet',0xf2f3f0,-w/2+.1+i*.27,h+.35,0,.05,.03,d+.38,{near:true,bevel:.006,rot:[-.047,0,0]})
   f.box('sheet',0xcfd1ce,.6,1.2,-d/2-.03,.86,1.98,.05,{bevel:.01});f.tube('zinc',0x8b8d8b,[[.28,1.2,-d/2-.05],[.28,1.2,-d/2-.12],[.42,1.2,-d/2-.12]],.024,{near:true,sides:6})
   f.box('plain',0x3c4043,-1.2,1.75,d/2+.12,.5,.36,.2,{bevel:.015});f.condenser(.9,1.2,d/2)
   f.mark('rust',-1.6,-1.1,.3,1.6,d/2+.01);f.mark('runs2',.1,1.6,.7,2.4,d/2+.01)
  }
  const antenna=(f,x,h,z,a,l=1.9)=>{const c=cos(a),s=sin(a);f.box('plain',0xdfe0dc,x+c*.52,h,z+s*.52,.13,l,.27,{bevel:.03,rot:[0,-a,0]});for(const k of [-.35,.35])f.tube('zinc',0x8a8d8c,[[x+c*.06,h+k*l,z+s*.06],[x+c*.45,h+k*l,z+s*.45]],.045,{sides:6});f.tube('plain',0x1d1f20,[[x+c*.52,h-l/2,z+s*.52],[x+c*.4,h-l/2-.3,z+s*.4],[x+c*.07,h-l/2-.6,z+s*.07]],.03,{near:true,sides:5})}
  // red and white pole on a steel cross, panels all round
  {
   const f=kit.frame((x,h,z)=>[-37.2+x,y+h,-36.2+z])
   for(const a of [0,PI/2]){f.box('sheet',0x54605a,0,.12,0,a?.2:2.6,.2,a?2.6:.2,{bevel:.02})}
   for(const [a,b] of [[1.15,0],[-1.15,0],[0,1.15],[0,-1.15]]){f.box('cast',0x8d8a82,a,.3,b,.5,.2,.5,{bevel:.03});f.tube('sheet',0xa8201f,[[a,.25,b],[0,1.7,0]],.07,{sides:7})}
   for(let i=0;i<7;i++)f.tube('sheet',i%2?0xe6e6e2:0xa8201f,[[0,.2+i*1.15,0],[0,.2+(i+1)*1.15,0]],.17,{sides:12,caps:i===6})
   for(let i=0;i<6;i++)antenna(f,0,6.4,0,i*PI/3+.2,2.1);f.tube('zinc',0x8a8d8c,[[0,8.2,0],[0,9.9,0]],.05,{sides:6})
   for(const [a,h] of [[1.2,4.5],[4,4.9]]){f.lathe('plain',0xd9dad6,cos(a)*.42,h,sin(a)*.42,[[.01,0],[.3,.02],[.32,.2],[.01,.24]],{sides:18})}
   f.box('plain',0xcfd0cb,.35,1.6,.1,.4,.6,.25,{bevel:.02})
  }
  // lattice mast at the lane side
  lattice(-40.9,-27.6,.5,8.6,0x5a5552,f=>{antenna(f,0,7.6,0,2.6);antenna(f,0,7.6,0,4.4);antenna(f,0,7.4,0,.6);f.box('plain',0xa8231f,.1,6.1,.36,.56,.5,.34,{bevel:.02});f.box('plain',0xd5d6d1,-.36,5,.1,.3,.7,.42,{bevel:.02})})
  // slim mast standing on a white square ground frame with ballast
  {
   const f=kit.frame((x,h,z)=>[-31.4+x,y+h,-24.6+z]),w=1.7
   for(const s of [-1,1]){f.box('sheet',0xdfe0dc,0,.13,s*w,2*w+.2,.18,.18,{bevel:.015});f.box('sheet',0xdfe0dc,s*w,.13,0,.18,.18,2*w-.18,{bevel:.015})}
   for(const [a,b] of [[1,1],[1,-1],[-1,1],[-1,-1]]){f.box('cast',0x8f8c84,a*w,.32,b*w,.6,.2,.4,{bevel:.03});f.tube('zinc',C.steel,[[a*w,.2,b*w],[0,3.1,0]],.03,{sides:5})}
   for(const [a,b] of [[1,0],[-1,0]])f.box('sheet',0xdfe0dc,a*w/2,.13,b,w,.14,.14,{bevel:.012})
   f.tube('zinc',C.steel,[[0,.1,0],[0,7.2,0]],.13,{sides:10});f.box('plain',0x4a86b4,.18,3.2,0,.24,.62,.4,{bevel:.02});antenna(f,0,6.3,0,.4,1.6);antenna(f,0,6.3,0,2.9,1.6);f.lathe('plain',0xdadbd7,.4,4.6,.1,[[.01,0],[.26,.02],[.28,.16],[.01,.2]],{sides:16})
  }
  // lattice near the street corner, guyed to the coping
  lattice(-37.6,-16.6,.42,8.2,0x3e4245,f=>{antenna(f,0,7.3,0,1.2);antenna(f,0,7.3,0,3.4);antenna(f,0,7.1,0,5.2);for(const [a,b] of [[-2.4,1.9],[4.4,1.8],[.8,-4.4]])f.tube('zinc',0x6e7271,[[0,6,0],[a,.05,b]],.016,{sides:4,caps:false})})
  function lattice(u,v,w,h,hex,more){
   const f=kit.frame((x,q,z)=>[u+x,y+q,v+z]),c=[[0,w*.6],[w*.52,-w*.3],[-w*.52,-w*.3]]
   f.box('cast',0x85827a,0,.1,0,1.3,.2,1.3,{bevel:.03})
   for(const [a,b] of c)f.tube('sheet',hex,[[a,.1,b],[a,h,b]],.055,{sides:6})
   for(let i=0;i<Math.floor(h/.55);i++)for(let j=0;j<3;j++){const p=c[j],q=c[(j+1)%3],a=.2+i*.55;f.tube('sheet',hex,i%2?[[p[0],a,p[1]],[q[0],a+.55,q[1]]]:[[q[0],a,q[1]],[p[0],a+.55,p[1]]],.022,{sides:4,caps:false})}
   more(f)
  }
  // cable trays from the shed to the three masts
  for(const pts of [[[-37.2,-36],[-37,-34]],[[-40.6,-27.7],[-38.6,-30.2]],[[-36.4,-31],[-33,-27.4],[-31.6,-25]],[[-39.8,-30],[-39.6,-20],[-37.8,-17]]]){
   for(const o of [-.05,0,.05])F.tube('plain',0x1f2122,pts.map(([a,b],i)=>[a+o,y+.05+.01*i,b+o]),.035,{near:true,sides:5})
  }
 }
}
// Entrance of the cinema hall on the pink wall (municipal report, figure 6;
// drone 431.5 s): a thick chamfered slab on two posts, cream double door in
// brown jambs. The four steps belong to the walkable surface in culture.js.
export function porch({kit,pt}){
 const F=kit.frame(pt),q={near:true},top=.6
 // recess with brown jambs and head
 for(const s of [-1,1])F.box('timber',0x6d4c3a,s*1.42,1.99,.02,.34,2.8,.34,{bevel:.015})
 F.box('timber',0x6d4c3a,0,3.24,.02,3.18,.32,.34,{bevel:.015})
 F.box('render',0x8b8a85,0,.3,.0,3.2,.62,.3,{bevel:.01})
 for(const s of [-1,1]){
  F.box('timber',0xddd3bd,s*.62,1.84,-.03,1.2,2.46,.07,{bevel:.012})
  // two framed fields per leaf, the upper one glazed
  F.box('timber',0xcfc4ab,s*.62,1.18,.012,.86,.92,.022,{bevel:.01});F.box('timber',0xe4dbc6,s*.62,1.18,.026,.7,.76,.016,{...q,bevel:.006})
  F.box('plain',0x23292a,s*.62,2.38,.008,.8,1.0,.012,{bevel:0});F.sheet('pane',0xffffff,[s*.62-.4,1.88,.018],[s*.62+.4,1.88,.018],[s*.62+.4,2.88,.018],[s*.62-.4,2.88,.018])
  for(const x of [-.41,0,.41])F.box('timber',0xddd3bd,s*.62+x,2.38,.03,x?.06:.035,1.06,.04,{...q,bevel:.008});for(const y of [1.86,2.9])F.box('timber',0xddd3bd,s*.62,y,.03,.88,.06,.04,{...q,bevel:.008})
  F.box('zinc',0x8a8c89,s*.62,.73,.022,1.1,.2,.008,{...q,bevel:.002})
  F.tube('zinc',0xb9a36a,[[s*.1,1.35,.01],[s*.1,1.35,.1],[s*.1,1.95,.1],[s*.1,1.95,.01]],.03,{...q,sides:8})
  F.box('zinc',0x8d8a7c,s*.1,1.2,.018,.06,.2,.012,{...q,bevel:.003})
  for(const y of [.95,1.8,2.75])F.tube('zinc',0x7e7f7c,[[s*1.225,y-.07,.03],[s*1.225,y+.07,.03]],.026,{...q,sides:6})
  // posts, grey paint over concrete, on cast shoes
  F.box('cast',0x9c9a94,s*1.608,2,1.407,.25,2.84,.25,{bevel:.025,grid:1});F.box('cast',0x86837b,s*1.608,top+.07,1.407,.33,.14,.33,{bevel:.03});F.box('cast',0x86837b,s*1.608,3.38,1.407,.32,.08,.32,{bevel:.02})
  F.mark('rust',s*1.608-.09,s*1.608+.09,.75,1.5,1.534)
 }
 // Slab with the front corners cut at 45 degrees and a drip groove below.
 const plan=[[-2.12,-.04],[-2.12,1.72],[-1.52,2.32],[1.52,2.32],[2.12,1.72],[2.12,-.04]]
 F.trim('cast',0xa7a49c,plan.map(([a,b])=>[a,b,0]),[[0,3.46],[.0,3.9],[-.03,3.93],[-.3,3.93],[-.3,3.43],[-.03,3.43]],{grid:1})
 F.face('cast',0x8b8880,plan.map(([a,b])=>[a,3.432,b]),{up:[0,-1,0]});F.face('bitumen',0x4b4843,plan.map(([a,b])=>[a,3.92,b]),{up:[0,1,0]})
 F.trim('sheet',0x4c4643,plan.map(([a,b])=>[a,b,3.93]),[[.03,-.05],[.035,.02],[-.12,.05],[-.12,.03],[.015,.005],[.015,-.05]])
 F.stain('leaves',[-1.6,3.935,1.6],[1.4,3.935,1.6],[1.4,3.935,.2],[-1.6,3.935,.2]);F.stain('moss',[-1.5,3.934,2.1],[1.5,3.934,2.1],[1.5,3.934,1.3],[-1.5,3.934,1.3])
 F.mark('runs1',-1.5,0,3.47,3.9,2.32);F.mark('runs3',0,1.5,3.47,3.9,2.32)
 F.box('plain',0xd9d8cf,0,3.38,1.05,.42,.1,.3,{...q,bevel:.03});F.box('light',0xfff0d0,0,3.325,1.05,.34,.02,.22,{bevel:0})
 F.box('sheet',0x5b5a56,2.0,2.5,.05,.62,.86,.06,{...q,bevel:.01});F.mark('poster1',1.72,2.28,2.1,2.88,.082)
 F.box('sheet',0x5b5a56,-2.0,2.5,.05,.62,.86,.06,{...q,bevel:.01});F.mark('poster4',-2.28,-1.72,2.1,2.88,.082)
}
