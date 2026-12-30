// Gradska sportska dvorana. Drone 441.3 s for the parking side and the roof,
// municipal photographs of March 2024 for the entrance end. The four painted
// bands measure 2.2, 1.65, 3.2 and 2.6 m from the ground up (district study,
// item 2). The red of the entrance annex, of the base and of the south-east
// gable is one continuous painted surface, as the owner confirmed: no panel
// joints, only rain, dust and repairs.
import {letters,textWidth} from './district-letters.js'
const {hypot,sin,min,max,round,floor}=Math
export const hallBand=[0,2.2,3.85,7.05,9.65]
const [,B1,B2,B3,TOP]=hallBand
const ridgeZ=-2.21,side=14.366,pitch=.075
export const hallSide=ridgeZ+side+.12
const red=0xa8524a,redDeep=0x8d3f3a,pale=0xcdcbc3,brown=0x40332f,brownLight=0x5d4b45,alu=0xaeb2b0,plinth=0x6f6a64

export function sportsHall({kit,sign,point,endAt,lip,theatre,entry,flag}){
 const F=kit.frame((x,y,z)=>{const [u,v]=point(x,z);return [u,theatre+y,v]})
 function wall([a,b],[c,d]){
  const l=hypot(c-a,d-b),x=(c-a)/l,z=(d-b)/l
  const f=kit.frame((p,q,r)=>{const [u,v]=point(a+x*p-z*r,b+z*p+x*r);return [u,theatre+q,v]})
  f.length=l
  return f
 }
 const mix=(hex,k)=>{const q=v=>max(0,min(255,round(v*k)));return q(hex>>16)<<16|q(hex>>8&255)<<8|q(hex&255)}
 const low=-1.1,x0=-27.95,x1=25.55,zP=ridgeZ-side-.12,zS=hallSide
 const W=5.859,bay=i=>-1.25+i*W
 // Seven by two panes. Light curtains drawn to different widths behind them.
 function big(f,c,k){
  const w=4.95,h=B3-B2-.12
  f.window(c,B2+.04+h/2,w,h,0,{cols:7,rows:[.5],width:.055,depth:.2,frame:0xc6c5bd,sillColor:0x211f1f,lip:.09,room:{depth:2.6,wall:0x6e6a5f,back:0x2d2f2d,floor:0x4b4336},
   drape:[[[.0,.42,0xd8cfb4],[.46,.99,0xd5cbae]],[[0,.98,0xd9d1b8]],[[.02,.3,0xd6ccb0],[.62,.98,0xdad2ba]],[[0,.72,0xd4cab0]]][k%4]})
  f.mark('runs2',c-w/2,c+w/2,B2-1.5,B2+.0,0,{tint:0xcfcfcf})
 }
 const hole=c=>[c-2.475,c+2.475,B2+.04,B3-.08,.2]
 // Bands are paint on one wall: same plane, no step, a brushed edge.
 function bands(f,l,top,{base=[],high=[],from=0,breaks,name}={}){
  const o={grid:1.3}
  f.wall('render',red,from,l,low,B1,0,{...o,holes:base})
  f.wall('render',pale,0,l,B1,B2,0,o)
  f.wall('render',red,0,l,B2,B3,0,{...o,holes:high})
  f.wall('render',pale,0,l,B3,top,0,{...o,breaks})
 }
 function weather(f,l,a=0,free=false){
  const k=['runs1','runs3','runs2']
  for(let x=a,i=0;x<l-1;x+=5.86,i++){
   const w=min(5.86,l-x)
   f.mark(k[i%3],x,x+w,TOP-2.5-.5*(i%2),TOP-.06,0,{tint:0xe4e4e4,flip:i%4>1})
  if(i%2&&!free)f.mark(k[(i+1)%3],x+.6,x+w-.4,B2+.15,B3-.02,0,{tint:0x9b7f7b})
   f.mark(i%2?'foot1':'foot2',x,x+w,-.3,.72,0)
   if(i%3===1)f.mark('patch2',x+1.1,x+2.7,.5,1.6,0,{tint:0xb06a62})
   if(i%4===2)f.mark('flake',x+2.2,x+4.8,.35,1.15,0)
  }
 }
 const foot=(f,a,b,h=.42)=>f.run('cast',plinth,[[0,low],[.07,low],[.07,h-.03],[.045,h],[0,h]],a,b)

 // -------------------------------------------------------- parking side
 {
  const P=wall([x1,zP],[x0,zP]),L=P.length,at=i=>x1-bay(i)
  const lows=[[1.05,3.05,3],[4.15,5.45,2]]
  for(let i=3;i>=-4;i--){const c=at(i);lows.push(i%2?[c-1.9,c-.5,2]:[c+.4,c+2.4,3])}
  bands(P,L,TOP,{base:lows.map(([a,b])=>[a,b,.98,1.86,.17]),high:[3,2,1,0,-1,-2,-3,-4].map(i=>hole(at(i)))})
  for(const [i,[a,b,n]] of lows.entries())P.window((a+b)/2,1.42,b-a,.88,0,{cols:n,depth:.17,frame:0x4a3f3b,sillColor:0x2b2726,lip:.07,room:{depth:1.3},blind:i%3===1?[.5,0xcfc9b8]:null})
  for(let i=3,k=0;i>=-4;i--,k++)big(P,at(i),k)
  weather(P,L);foot(P,0,L)
  for(const i of [4,2,0,-2]){
   const x=at(i)+W/2
   P.downpipe(x,0,.02,TOP-.62,{color:0x1f1d1d,d:.12,hopper:true})
   P.tube('zinc',0xaaaeac,[[x+.02,TOP-.02,.06],[x+.02,TOP+.12,.5],[x+.02,TOP+.12,.78]],.045,{near:true,sides:7})
   P.box('plain',0xe5e5df,x+.02,TOP+.1,.98,.17,.09,.5,{bevel:.025});P.box('plain',0xf5efd8,x+.02,TOP+.05,1,.12,.014,.36,{near:true,bevel:0})
  }
  P.box('sheet',0x7d8482,L-3.2,1.25,.08,.75,1.1,.16,{bevel:.012});P.tube('plain',0x2b2c2d,[[L-3.2,1.8,.05],[L-3.2,TOP-.4,.05]],.03,{near:true,sides:5})
  P.mark('tag1',L-12.6,L-9.8,.35,1.7,0);P.mark('crack1',19.4,22.6,7.3,9,0)
  P.condenser(at(0)+W/2+1.1,2.9,0)
 }
 // ----------------------------------------- side towards the BKC
 {
  const S=wall([x0,zS],[x1,zS]),L=S.length,at=i=>bay(i)-x0
  bands(S,L,TOP+1.02,{from:0,high:[-4,-3,-2,-1,0,1,2,3,4].map(i=>hole(at(i)))})
  for(let i=-4,k=1;i<=4;i++,k++)big(S,at(i),k)
  weather(S,L);
  for(const i of [-3,-1,1,3])S.downpipe(at(i)+W/2,0,3.1,TOP-.5,{color:0x1f1d1d,d:.12,hopper:true})
  // white chimney with a brown flue, clear of the parapet
  // Film 422 s: the stack carries the painted bands of the wall and ends level
  // with the coping, only the brown flue stands above the roof edge.
  for(const [a,b,c] of [[-.5,B1,red],[B1,B2,pale],[B2,B3,red],[B3,TOP+1.25,pale]])S.box('render',c,38.2,(a+b)/2,.42,1.05,b-a,.84,{bevel:.012,grid:1.4});
  S.box('cast',0xb9b5aa,38.2,10.95,.42,1.2,.1,1,{bevel:.02})
  S.tube('sheet',0x4a332c,[[38.2,10.9,.42],[38.2,12.1,.42]],.34,{sides:16});S.lathe('sheet',0x3c2a25,38.2,12.1,.42,[[.19,0],[.24,.03],[.24,.08],[.02,.2]],{sides:16})
  S.mark('soot',37.8,38.6,8.9,10.8,.845);S.mark('runs3',37.72,38.68,3.2,7,.845)
  // The long side is the continuous striped wall above. The annex return
  // is closed by the shared street detail pass, also used on streamed tiles.
 }
 // --------------------------------------------------------------- gables
 // Roof edge from the film (417, 422 and 441 s) and the photos of the stage in
 // 2020: the pale wall runs up to a thin folded coping on every side. There is
 // no broad sheet fascia outside. Over the gable the coping follows the roof
 // from the parking side to the ridge, then falls gently to the corner towards
 // the BKC, where it meets the parapet of the long side at the same height.
 const pTop=TOP+1.02,roofAt=z=>TOP+.03+(side-Math.abs(z-ridgeZ))*pitch
 const crest=z=>z<=ridgeZ?roofAt(z)+.5:roofAt(ridgeZ)+.5+(pTop+.07-roofAt(ridgeZ)-.5)*(z-ridgeZ)/(zS-ridgeZ)
 for(const s of [1,-1]){
  const x=s>0?x1:x0,G=s>0?wall([x,zS],[x,zP]):wall([x,zP],[x,zS]),L=G.length,z=p=>s>0?zS-p:zP+p
  const door=[[5.2,8.8,5.15,7.0,.18],[11.2,17.6,B2+.04,B3-.08,.2],[18.9,25.5,B2+.04,B3-.08,.2]],lowW=s>0?[[11.6,13.4,2],[14.5,17.1,3],[19,21.8,3],[24,26.4,3]]:[[4,6,3],[9.2,11.2,3],[21,23,3]]
  bands(G,L,p=>crest(z(p))-.03,{breaks:[L/2],from:0,base:lowW.map(([a,b])=>[a,b,.98,1.86,.17]).concat(s<0?[[14.2,16.3,low,2.15,.25]]:[[5.0,8.05,.22,2.19,.17]]),high:s>0?door:[]})
  for(const [a,b,n] of lowW)G.window((a+b)/2,1.42,b-a,.88,0,{cols:n,depth:.17,frame:0x4a3f3b,sillColor:0x2b2726,room:{depth:1.3}})
  weather(G,L,0,s>0);foot(G,s>0?14.5:0,s>0?L:14.1);if(s<0)foot(G,16.4,L)
  if(s>0){
   // glazing and door onto the terrace above the annex
   G.window(7,6.08,3.6,1.86,0,{cols:4,rows:[.3],depth:.18,frame:0x39403f,room:{depth:2,wall:0x7b7668,back:0x3a3933},drape:[[0,.28,0xcfc9ba]]})
   // The two long windows of the gable (photos of the stage, June 2020): cream
   // frames, one narrow casement at the left, dark pleated curtains behind.
   for(const [a,b] of [[11.2,17.6],[18.9,25.5]]){
    const w=b-a,h=B3-B2-.12,y=B2+.04+h/2
    G.window((a+b)/2,y,w,h,0,{cols:6,rows:[.62],width:.06,depth:.2,frame:0xc6c5bd,sillColor:0x2b2422,lip:.09,room:{depth:2.4,wall:0x4a4a44,back:0x22251f,floor:0x4b4336},
     drape:[[.01,.14,0xd4cdb8],[.17,.99,0x474a42]]})
    G.mark('runs2',a,b,B2-1.4,B2,0,{tint:0xcfcfcf})
   }
   for(const [a,y] of [[7.4,7.75],[9.4,7.7],[13.7,8.2]])G.condenser(a,y,0)
   G.tube('zinc',0xb1b4b2,[[11.6,TOP-.25,.02],[11.6,TOP-.1,.5],[11.6,TOP-.08,.9]],.05,{sides:7});G.box('plain',0xdfe0db,11.6,TOP-.11,1.15,.2,.1,.6,{bevel:.03})
   G.mark('runs1',1,6.4,B3+.1,TOP+.2,0);G.mark('crack1',18,21,7.4,9.2,0)
  }else{
   G.box('sheet',0x55605f,15.25,1.03,-.19,2.1,2.24,.06,{bevel:.012});for(const k of [-1,1]){G.box('sheet',0x647170,15.25+k*.52,1.03,-.15,.98,2.12,.04,{bevel:.012});G.tube('zinc',0xb4b6b3,[[15.25+k*.1,1.05,-.13],[15.25+k*.1,1.05,-.06],[15.25+k*.24,1.05,-.06]],.024,{near:true,sides:6})}
   G.box('cast',0x9a968d,15.25,.04,.3,2.6,.2,.8,{bevel:.02});G.condenser(18.2,3,0);G.box('sheet',0x7d8482,12.9,1.3,.1,.8,1.3,.2,{bevel:.014})
  }
 }
 // ---------------------------------------------------------------- roof
 {
  // Ribbed sheet: every rib is a folded edge, 300 mm apart.
  const R=z=>TOP+.03+(side-Math.abs(z-ridgeZ))*pitch,tone=0x5b5651
  for(const s of [-1,1]){
   const e=ridgeZ+s*(side+(s<0?.34:-.28)),y0=R(ridgeZ)-.0,ye=R(e)
   for(let i=0;i<18;i++){
    const a=x0+.05+(x1-x0-.1)*i/18,b=x0+.05+(x1-x0-.1)*(i+1)/18,c=mix(tone,.93+.13*((i*5+(s>0?2:0))%7)/6)
    const p=s>0?[[a,ye,e],[b,ye,e],[b,y0,ridgeZ],[a,y0,ridgeZ]]:[[b,ye,e],[a,ye,e],[a,y0,ridgeZ],[b,y0,ridgeZ]]
    F.sheet('sheet',c,...p,{grid:1.8})
   }
   const n=178
   for(let i=0;i<n;i++){
    const x=x0+.2+i*(x1-x0-.4)/(n-1),h=.045,w=.075,t=.035,c=mix(0x66605b,.96+.07*((i*11)%5)/4)
    const A=(dx,up)=>[[x+dx,ye+up,e],[x+dx,y0+up,ridgeZ]]
    const L0=A(-w,0),L1=A(-t,h),R1=A(t,h),R0=A(w,0)
    if(s>0){F.sheet('sheet',c,L0[0],L1[0],L1[1],L0[1]);F.sheet('sheet',c,L1[0],R1[0],R1[1],L1[1]);F.sheet('sheet',c,R1[0],R0[0],R0[1],R1[1])}
    else{F.sheet('sheet',c,L1[0],L0[0],L0[1],L1[1]);F.sheet('sheet',c,R1[0],L1[0],L1[1],R1[1]);F.sheet('sheet',c,R0[0],R1[0],R1[1],R0[1])}
   }
   // pale repair laps across the fall, conductor above them
   for(const x of [-14.6,-1.2,12.4]){const q=.12,A=(dx,z)=>[x+dx,R(z)+.05,z],v=s>0?[A(-q,e),A(q,e),A(q,ridgeZ),A(-q,ridgeZ)]:[A(q,e),A(-q,e),A(-q,ridgeZ),A(q,ridgeZ)];F.sheet('sheet',0x8f8581,...v,{near:true});F.tube('zinc',0x9d7a5c,[[x,R(e)+.09,e],[x,R(ridgeZ)+.12,ridgeZ]],.014,{near:true,sides:4,caps:false})}
  }
  F.run('sheet',brown,[[ridgeZ-.34,R(ridgeZ)+.0],[ridgeZ-.32,R(ridgeZ)+.07],[ridgeZ,R(ridgeZ)+.16],[ridgeZ+.32,R(ridgeZ)+.07],[ridgeZ+.34,R(ridgeZ)]],x0,x1,{grid:2})
  // eaves gutter on the parking side
  const g=zP-.22
  F.run('sheet',brown,[[g-.16,TOP-.02],[g-.16,TOP+.1],[g-.13,TOP+.1],[g-.13,TOP+.02],[g+.12,TOP+.02],[g+.12,TOP-.24],[g+.2,TOP-.24],[g+.2,TOP-.05]],x0-.12,x1+.12,{grid:2})
  // raised parapet over the south-east gable, tall one with gutter on the
  // side of the BKC, low verge at the north-west end
  const verge=(x,s,w=.17)=>{for(const [p,q] of [[zP-.14,ridgeZ],[ridgeZ,zS+.06]]){
   const a=crest(p),b=crest(q),l=roofAt(p)-.06,m=roofAt(q)-.06,o=x+s*w,n=x-s*w
   F.face('sheet',brown,[[o,a-.17,p],[o,b-.17,q],[o,b,q],[o,a,p]],{up:[s,0,0]})
   F.face('sheet',brown,[[o,a-.17,p],[o,b-.17,q],[o-s*.12,b-.16,q],[o-s*.12,a-.16,p]],{up:[0,-1,0]})
   F.face('sheet',brownLight,[[n,l,p],[n,m,q],[n,b,q],[n,a,p]],{up:[-s,0,0]})
   F.face('sheet',brown,[[n,a,p],[o,a,p],[o,b,q],[n,b,q]],{up:[0,1,0]})
  }
  F.face('sheet',brown,[[x-w,TOP-.2,zP-.14],[x+w,TOP-.2,zP-.14],[x+w,crest(zP),zP-.14],[x-w,crest(zP),zP-.14]],{up:[0,0,-1]})}
  verge(x1-.06,1);verge(x0+.06,-1)
  F.run('sheet',brown,[[zS+.07,pTop-.12],[zS+.07,pTop+.05],[zS-.36,pTop+.09],[zS-.36,TOP-.1],[zS-.3,TOP-.1],[zS-.3,pTop],[zS+.04,pTop-.01],[zS+.04,pTop-.12]],x0-.12,x1+.12,{grid:1.8})
  F.run('sheet',0x2b2422,[[zS-.95,TOP+.08],[zS-.95,TOP-.02],[zS-.3,TOP-.02],[zS-.3,TOP+.08]],x0+.2,x1-.4,{sheet:true,grid:2})
  for(let x=x0+3;x<x1;x+=3)F.box('sheet',0x241d1b,x,pTop-.035,zS+.075,.02,.18,.012,{near:true,bevel:0})
  for(let x=x0+1;x<x1;x+=5)F.stain('leaves',[x,TOP+.0,zS-.31],[x+3.4,TOP+.0,zS-.31],[x+3.4,TOP+.0,zS-.93],[x,TOP+.0,zS-.93],{near:true})
 }
 // ------------------------------------------------------ entrance annex
 {
  const fa=[3.14,5.04],A=endAt(6.312,lip),B=endAt(-6.312,lip),a0=[x1,A[1]],b0=[x1,B[1]]
  const path=[a0,A,B,b0]
  // clockwise from above: out is to the right
  const right=(A[0]-a0[0])*(B[1]-A[1])-(A[1]-a0[1])*(B[0]-A[0])>0?-1:1
  F.trim('render',red,path.map(([x,z])=>[x,z,0]),[[0,fa[0]],[0,fa[1]],[-.26,fa[1]],[-.26,fa[1]-.5],[-.4,fa[1]-.5],[-.4,fa[0]]],{side:right,grid:1.2})
  F.trim('sheet',0x3d3533,path.map(([x,z])=>[x,z,fa[1]]),[[.04,-.05],[.045,.03],[-.12,.06],[-.31,.03],[-.31,-.06],[-.29,-.06],[-.29,.01],[-.12,.04],[.025,.012],[.025,-.05]],{side:right})
  // drip edge and boarded soffit
  F.trim('sheet',0x5b3a36,path.map(([x,z])=>[x,z,fa[0]]),[[.015,.05],[.015,-.03],[-.03,-.03],[-.03,.0],[.0,.0],[.0,.05]],{side:right,near:true})
  F.face('render',0x9b948a,[a0,A,B,b0].map(([x,z])=>[x,fa[0]+.03,z]),{up:[0,-1,0]})
  for(let i=1;i<9;i++){const t=i/9,p=[a0[0]+(A[0]-a0[0])*t,a0[1]+(A[1]-a0[1])*t],q=[b0[0]+(B[0]-b0[0])*t,b0[1]+(B[1]-b0[1])*t];F.tube('sheet',0x6d665f,[[p[0],fa[0]+.025,p[1]],[q[0],fa[0]+.025,q[1]]],.022,{near:true,sides:4,caps:false})}
  // Terrace paving follows the parapet on all four sides.
  F.face('bitumen',0x5f5a55,[a0,A,B,b0].map(([x,z])=>[x-.1,fa[1]-.42,z]),{up:[0,1,0]})
  const dx=(A[0]-x1-.36)/8,dz=(B[1]-A[1]-.72)/12
  for(let i=0;i<8;i++)for(let j=0;j<12;j++){
   const x=x1+i*dx,z=A[1]+.36+j*dz,h=fa[1]-.4
   F.sheet('slab',[0x928d85,0x89837b,0x9a958d][(i*2+j*5)%3],[x,h,z+dz-.016],[x+dx-.016,h,z+dz-.016],[x+dx-.016,h,z],[x,h,z])
  }
  // Two-rail balustrade in brown tube, standing on the parapet.
  const y=fa[1]+.05,rail=0x57322b,n=[]
  const inset=(p,k)=>{const c=[29,8.4],l=hypot(p[0]-c[0],p[1]-c[1]);return [p[0]+(c[0]-p[0])/l*k,p[1]+(c[1]-p[1])/l*k]}
  const line=[[a0[0]+.1,a0[1]+.16],inset(A,.2),inset(B,.2),[b0[0]+.1,b0[1]-.16]]
  for(const h of [.86,.46])F.tube('sheet',rail,line.map(([a,b])=>[a,y+h,b]),h>.6?.06:.045,{sides:9})
  for(let i=1;i<line.length;i++){const [a,b]=[line[i-1],line[i]],l=hypot(b[0]-a[0],b[1]-a[1]),m=max(1,round(l/1.9));for(let k=i===1?0:1;k<=m;k++){const t=k/m,p=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];F.tube('sheet',rail,[[p[0],y-.02,p[1]],[p[0],y+.86,p[1]]],.05,{sides:8,caps:false});F.lathe('sheet',rail,p[0],y-.02,p[1],[[.07,0],[.07,.012],[.03,.03]],{near:true,sides:10})}}
  // weather on the fascia, seen from the forecourt
  const fr=wall(B,A),L=fr.length
  fr.mark('runs2',0,L/3,fa[0]+.1,fa[1]-.03,.001,{tint:0x9b7f7b});fr.mark('runs3',L/3,L*.64,fa[0]+.35,fa[1]-.03,.001,{tint:0x9b7f7b});fr.mark('runs1',L*.64,L,fa[0]+.1,fa[1]-.03,.001,{tint:0x9b7f7b})
  const text='SPORTSKA DVORANA',h=.56,k=1.02,wide=textWidth(text,.13)*h
  const sx=(L-1.7)/wide,SF=Object.assign({},fr,{sheet:(a,c,...p)=>fr.sheet(a,c,...p.slice(0,4).map(([x,y,z])=>[1+(x-1)*min(sx,1.32),y,z]))})
  letters(SF,text,1,(fa[0]+fa[1])/2-h/2+.06,.012,{height:h*k,depth:.09,weight:.19,face:0xb8bab6,edge:0x8f918e,gap:.13})
  // flag bracket at the south corner
  const c=inset(B,.12);F.tube('zinc',0xc9cbc8,[[c[0],y,c[1]],[c[0]+.1,y+3.1,c[1]+.1]],.045,{sides:8})
  flag?.([c[0]+.09,theatre+y+2.98,c[1]+.12],[.5,.62],1.35,.9,'Sportska dvorana · zastava',point)
  // Shopfront on the side of the BKC: grey aluminium, papered from inside.
  const pB=[endAt(0,.28)[0],zS],pA=[x1,zS],K=wall(pA,pB),l=K.length
  K.wall('render',red,0,l,low,fa[0]+.1,0,{grid:1.2,holes:[[.45,l-1.05,.34,2.86,.16]]})
  K.window((l-.6)/2,1.6,l-1.5,2.52,0,{cols:5,rows:[.7],width:.08,depth:.16,frame:0x9a9e9c,sillColor:0x6d6f6d,room:{depth:.5,wall:0x77756d,back:0x77756d}})
  for(let i=0;i<5;i++){const w=(l-1.6)/5,a=.52+i*w;if(i!==3)K.mark('papers',a+.04,a+w-.02,.42,i%2?2.05:2.78,-.135,{flip:i%2,tint:i%2?0xd8d8d0:0xffffff})}
  foot(K,0,l,.3);K.mark('foot1',0,l,-.2,.6,0);K.mark('runs2',l-1.05,l,1,3.1,0,{tint:0x9b7f7b})
  // Return between the glass front and the gable on the parking side. Without
  // it the lobby stands open and shows the backs of its own posters.
  {
   const o=endAt(5.94,0),k=endAt(5.94,-1),deep=(o[0]-x1)/(o[0]-k[0])+.1,R=wall(o,endAt(5.94,-deep)),m=R.length
   R.wall('render',red,0,m,low,fa[0]+.1,0,{grid:1.1,holes:[[m-2.1,m-1.3,2.1,2.5,.12]]});foot(R,0,m,.3)
   // vent of the heating duct with fixed blades
   for(let i=0;i<5;i++)R.box('sheet',0x5d5a57,m-1.7,2.14+i*.08,-.06,.8,.014,.09,{near:true,rot:[.5,0,0],bevel:.002});R.box('plain',0x1b1b1b,m-1.7,2.3,-.115,.8,.4,.01,{bevel:0})
   R.mark('foot2',0,m,-.2,.62,0);R.mark('runs2',m-2.2,m-1.2,.9,2.08,0,{tint:0x9b7f7b});R.mark('runs3',.4,2.8,1.9,fa[0]+.02,0,{tint:0x9b7f7b});R.mark('flake',2.6,4.4,.35,1.1,0)
   R.downpipe(m-.35,0,.05,fa[0],{color:0x3d3533,d:.09});R.box('plain',0xe4e2d8,3.1,2.62,.07,.3,.16,.14,{bevel:.03})
  }
  entryParts()
  function entryParts(){
   const E=kit.frame(entry)
   // red pillars at both ends of the glass, plinth and lights
   for(const s of [-1,1]){
    E.box('render',red,s*5.5,1.55,.1,.96,3.4,.42,{bevel:.012,grid:1.1})
    E.box('render',red,s*4.84,1.58,1.91,.4,3.24,.46,{bevel:.014,grid:1})
    E.box('cast',plinth,s*4.84,.14,1.91,.47,.62,.53,{bevel:.02});E.box('cast',plinth,s*5.5,.1,.14,1.02,.6,.46,{bevel:.02})
    E.mark('foot1',s*4.84-.2,s*4.84+.2,.3,1.1,2.141);E.mark('flake',s*5.5-.4,s*5.5+.4,.4,.95,.311)
   }
   E.downpipe(-5.05,.32,.16,3.1,{color:0x3d3533,d:.09})
   E.box('cast',0x7f7a72,.02,.12,1.6,12.3,.16,2.02,{bevel:.012});E.box('cast',0x8f8a81,.02,.13,2.62,12.36,.17,.12,{bevel:.02})
   for(const x of [-3,0,3]){E.box('plain',0xd9d8d0,x,3.1,1.35,1.24,.07,.17,{bevel:.015});E.box('light',0xfff4dd,x,3.06,1.35,1.16,.02,.12,{bevel:0})}
   E.box('plain',0xd8d7ce,-5.5,2.45,.34,.3,.2,.12,{near:true,bevel:.02});E.mark('notice',-5.85,-5.15,1.2,1.9,.314);E.mark('poster2',5.2,5.62,1.3,1.86,.314);E.mark('poster1',5.64,5.96,1.24,1.7,.314)
  }
 }
}
