// The building of the railway station, way/944846880, after the owner's drone film
// (Drone.mp4, 1:12 to 1:24). All numbers were measured in seven frames against the map
// frame of STATION.md: [u,v,y], y above the ground at the origin. Parts the film does not
// show are marked "not seen" and kept plain.
import {noise} from './station-kit.js'
const {hypot,abs,max,min}=Math
// Main wing across the track, low wing along it.
export const MAIN={u:-8.94,half:5.56,eave:6.39,ridge:13.57,town:-21.5,track:.24,hipTown:12.24,hipTrack:11.26,townRidge:-20.4,trackRidge:-1.85,
 w0:-13.92,w1:-3.95,v0:-21.2,v1:-.25}
export const LOW={v:-5.85,half:5.55,eave:3.66,ridge:10.96,end:13.79,hip:9.04,endRidge:13.0,w1:13.45,v0:-10.65,v1:-1.2}
export const ARCADE={from:.76,to:13.1,back:-3.7,pillars:[3.2,5.64,8.08,10.52],floor:.13}
export const PORCH={from:MAIN.w0,to:-7.6,back:-2.7,ceiling:3.12,floor:.22}

const WHITE=0xd2d1cb,GREY=0xaeada5,PALE=0xbdb9ac,TIMBER=0x5b4a3b,PIPE=0x3a3735,CONC=0x9a968c,TOWNWALL=0xbcb4a4
const mix=(a,b,t)=>{const f=k=>Math.round((a>>k&255)*(1-t)+(b>>k&255)*t)<<k;return f(16)|f(8)|f(0)}
const shadeOf=(c,k)=>{const f=s=>min(255,Math.round((c>>s&255)*k))<<s;return f(16)|f(8)|f(0)}

export function stationHouse(K,g){
 const {box,bar,rope,wall,reveal,opening,tiled,caps,gutter,detail,rect,face}=K
 const m=(MAIN.ridge-MAIN.eave)/MAIN.half,S=hypot(MAIN.half,MAIN.ridge-MAIN.eave)
 const n=(LOW.ridge-LOW.eave)/LOW.half,L=hypot(LOW.half,LOW.ridge-LOW.eave)
 // Height of the underside of a roof over a point of a wall.
 const under=u=>MAIN.ridge-m*abs(u-MAIN.u)-.16,lowUnder=v=>LOW.ridge-n*abs(v-LOW.v)-.16
 const h1=(MAIN.ridge-MAIN.hipTrack)/m,h2=(MAIN.ridge-MAIN.hipTown)/m,h3=(LOW.ridge-LOW.hip)/n

 // ---- roofs ---------------------------------------------------------------------
 // Weathered interlocking tiles, near black in the troughs, with a redder field beside
 // the valley and a bright repair that is seen in every frame.
 const old=[0x65433a,0x6a463c,0x70493e,0x62433b,0x744b3e,0x5c3f38]
 const patch=(v,y)=>(v>-9.95&&v<-7.55&&y>10.42&&y<11.15)||(v>-10.35&&v<-9.95&&y>10.42&&y<10.8)||(v>-8.95&&v<-8.2&&y>9.95&&y<=10.42)
 const mainTone=k=>(a,b,i,j)=>{
  const v=MAIN.town+a,y=MAIN.eave+b/S*(MAIN.ridge-MAIN.eave)
  if(k>0&&patch(v,y))return [0xb25a3e,0xbb6243,0xaa5439][abs(j)%3]
  let c=old[Math.floor(noise(i,j,k)*old.length)]
  if(k>0&&v>-5.4&&y>8.45&&y<11.05)c=mix(c,0x97503c,.55+.3*noise(j,i))
  // Lichen lies along the ridge.
  if(y>MAIN.ridge-1.1)c=mix(c,0x6c655b,.28*noise(j,7)+.1)
  // Fields of ten to twenty tiles weathered alike, single tiles differ little.
  return shadeOf(c,.86+.2*noise(Math.floor(j/9+noise(i>>2)*2),i>>3,k)+.07*noise(j*3.1,i*1.7))
 }
 for(const k of [1,-1]){
  const T=(MAIN.hipTown-MAIN.eave)/(MAIN.ridge-MAIN.eave)*S,R=(MAIN.hipTrack-MAIN.eave)/(MAIN.ridge-MAIN.eave)*S,len=MAIN.track-MAIN.town
  tiled('aged',[MAIN.u+k*MAIN.half,MAIN.town,MAIN.eave],[0,1,0],[-k*MAIN.half/S,0,(MAIN.ridge-MAIN.eave)/S],
   [[0,0],[len,0],[len,R],[MAIN.trackRidge-MAIN.town,S],[MAIN.townRidge-MAIN.town,S],[0,T]],mainTone(k))
 }
 const hip=(v,y,ridgeV,out,wallV,tone)=>{
  const h=(MAIN.ridge-y)/m,l=hypot(ridgeV-v,MAIN.ridge-y)
  tiled('aged',[MAIN.u-h,v,y],[1,0,0],[0,(ridgeV-v)/l,(MAIN.ridge-y)/l],[[0,0],[2*h,0],[h,l]],tone)
  // boarded underside of the small hip
  face('timber',TIMBER,[[MAIN.u-h,v,y-.05],[MAIN.u+h,v,y-.05],[MAIN.u+h,wallV,y-.05],[MAIN.u-h,wallV,y-.05]],[0,0,-1])
  gutter([MAIN.u-h-.06,v+out*.05,y-.02],[MAIN.u+h+.06,v+out*.05,y-.02])
 }
 hip(MAIN.track,MAIN.hipTrack,MAIN.trackRidge,1,MAIN.v1,(a,b,i,j)=>[0x9c5a43,0xa66047,0x90513d][Math.floor(noise(i,j,5)*3)])
 hip(MAIN.town,MAIN.hipTown,MAIN.townRidge,-1,MAIN.v0,mainTone(-1))
 // The low wing has lighter flat tiles, a ribbed repair and new tiles beside the valley.
 const clay=[0x966451,0x9a6754,0x92604e,0x9d6b57,0x905f4f],off=6.92
 const lowTone=k=>(a,b,i,j)=>{
  const u=-off+a,y=LOW.eave+b/L*(LOW.ridge-LOW.eave)
  let c=clay[Math.floor(noise(i,j,k+9)*clay.length)]
  if(k>0){
   if(u<-.75&&y>4.05&&y<6.35)c=[0xb07056,0xb5775d,0xa96951][abs(j+i)%3]
   if(u>4.6&&u<8.2&&y>5.7&&y<7.8)c=mix(c,0x93523f,.45)
   if(u>11.4&&y>8.6)c=mix(c,0xb36a50,.5)
  }
  if(y<LOW.eave+.9)c=mix(c,0x7c5a4c,.3*noise(j,3))
  return shadeOf(c,.93+.1*noise(Math.floor(j/7+noise(i>>2)*2),i>>3)+.05*noise(j*2.3,i*3.7))
 }
 const at=y=>(y-LOW.eave)/(LOW.ridge-LOW.eave)*L
 for(const k of [1,-1])
  tiled('clay',[-off,LOW.v+k*LOW.half,LOW.eave],[1,0,0],[0,-k*LOW.half/L,(LOW.ridge-LOW.eave)/L],
   [[MAIN.w1-.08+off,0],[LOW.end+off,0],[LOW.end+off,at(LOW.hip)],[LOW.endRidge+off,L],[0,L],[MAIN.u+MAIN.half+off,at(MAIN.eave)],[MAIN.w1-.08+off,at(MAIN.eave)]],lowTone(k),{run:.72})
 {
  const l=hypot(LOW.end-LOW.endRidge,LOW.ridge-LOW.hip)
  tiled('aged',[LOW.end,LOW.v-h3,LOW.hip],[0,1,0],[(LOW.endRidge-LOW.end)/l,0,(LOW.ridge-LOW.hip)/l],[[0,0],[2*h3,0],[h3,l]],(a,b,i,j)=>[0x7d4b3e,0x8a5545,0x6f463c][Math.floor(noise(i,j,2)*3)])
  face('timber',TIMBER,[[LOW.end,LOW.v-h3,LOW.hip-.05],[LOW.end,LOW.v+h3,LOW.hip-.05],[LOW.w1,LOW.v+h3,LOW.hip-.05],[LOW.w1,LOW.v-h3,LOW.hip-.05]],[0,0,-1])
 }
 // Valleys: a dark sheet channel that lies on both slopes.
 for(const k of [1,-1]){
  // It lies open for a hand and a half between the cut tiles, darker than either roof.
  const a=[-off-.05,LOW.v+k*.04,LOW.ridge+.1],b=[MAIN.u+MAIN.half-.02,LOW.v+k*(LOW.ridge-MAIN.eave)/n,MAIN.eave+.1],w=.24
  const up=q=>[q[0]-.05,q[1]+k*w,q[2]+.09],lo=q=>[q[0]+w*.8,q[1]-k*.05,q[2]+.06]
  face('sheet',0x35302e,[a,b,up(b),up(a)],[1,0,1]);face('sheet',0x3d3735,[a,b,lo(b),lo(a)],[0,k,1])
 }
 // Ridge and hip caps. Mortar shows between the caps of the low roof.
 const capTone=(j,l)=>[0x7b4d41,0x87584a,0x6d4a42,0x7a6a5e][Math.floor(noise(j,l)*4)]
 const lowCap=(j,l)=>[0xa4674f,0xb4775d,0x93604d,0xaa9a88][Math.floor(noise(j,l,4)*4)]
 caps('flat',0,[MAIN.u,MAIN.townRidge,MAIN.ridge+.05],[MAIN.u,MAIN.trackRidge,MAIN.ridge+.05],.115,.36,capTone)
 caps('flat',0,[-off+.1,LOW.v,LOW.ridge+.05],[LOW.endRidge,LOW.v,LOW.ridge+.05],.12,.36,lowCap)
 for(const k of [1,-1]){
  caps('flat',0,[MAIN.u+k*h1,MAIN.track,MAIN.hipTrack+.05],[MAIN.u,MAIN.trackRidge,MAIN.ridge+.05],.1,.36,capTone)
  caps('flat',0,[MAIN.u+k*h2,MAIN.town,MAIN.hipTown+.05],[MAIN.u,MAIN.townRidge,MAIN.ridge+.05],.1,.36,capTone)
  caps('flat',0,[LOW.end,LOW.v+k*h3,LOW.hip+.05],[LOW.endRidge,LOW.v,LOW.ridge+.05],.1,.36,lowCap)
 }
 // Verges: the board under the end tiles and the boarding back to the wall.
 const verge=(a,b,inn)=>{
  const low=p=>[p[0],p[1],p[2]-.2],mid=(p,q)=>[p[0]+inn[0]*q,p[1]+inn[1]*q,p[2]-.13]
  face('timber',TIMBER,[low(a),low(b),b,a],[-inn[0],-inn[1],0])
  face('timber',shadeOf(TIMBER,.85),[mid(a,0),mid(b,0),mid(b,1),mid(a,1)],[0,0,-1])
 }
 for(const k of [1,-1]){
  const e=k*MAIN.half
  verge([MAIN.u+e,MAIN.town,MAIN.eave],[MAIN.u+k*h2,MAIN.town,MAIN.hipTown],[0,MAIN.v0-MAIN.town])
  verge([MAIN.u+e,MAIN.track,MAIN.eave],[MAIN.u+k*h1,MAIN.track,MAIN.hipTrack],[0,MAIN.v1-MAIN.track])
  verge([LOW.end,LOW.v+k*LOW.half,LOW.eave],[LOW.end,LOW.v+k*h3,LOW.hip],[LOW.w1-LOW.end,0])
 }
 // Boxed eaves with a fascia, gutters and down pipes.
 for(const k of [1,-1]){
  const e=MAIN.u+k*MAIN.half,w=k>0?MAIN.w1:MAIN.w0
  face('timber',0x6b5b4c,[[w,MAIN.town,6.2],[e-k*.05,MAIN.town,6.2],[e-k*.05,MAIN.track,6.2],[w,MAIN.track,6.2]],[0,0,-1])
  face('timber',TIMBER,[[e-k*.05,MAIN.town,6.18],[e-k*.05,MAIN.track,6.18],[e-k*.05,MAIN.track,6.42],[e-k*.05,MAIN.town,6.42]],[k,0,0])
  for(const [v,o] of [[MAIN.town,-1],[MAIN.track,1]])face('timber',TIMBER,[[w,v,6.18],[e-k*.05,v,6.18],[e-k*.05,v,6.42],[w,v,under(w)+.1]],[0,o,0])
  gutter([e+k*.05,MAIN.town-.05,6.37],[e+k*.05,MAIN.track+.05,6.36],PIPE,.085)
 }
 for(const k of [1,-1]){
  const e=LOW.v+k*LOW.half,w=k>0?LOW.v1:LOW.v0
  face('timber',0x77675a,[[MAIN.w1,w,3.5],[LOW.end-.03,w,3.5],[LOW.end-.03,e-k*.04,3.5],[MAIN.w1,e-k*.04,3.5]],[0,0,-1])
  face('timber',TIMBER,[[MAIN.w1-.05,e-k*.04,3.48],[LOW.end,e-k*.04,3.48],[LOW.end,e-k*.04,3.7],[MAIN.w1-.05,e-k*.04,3.7]],[0,k,0])
  // closed ends of the boxed eave
  for(const [u,o] of [[LOW.end-.03,1],[MAIN.w1-.05,-1]])face('timber',TIMBER,[[u,w,3.48],[u,e-k*.04,3.48],[u,e-k*.04,3.68],[u,w,lowUnder(w)+.1]],[o,0,0])
  gutter([MAIN.w1-.02,e+k*.05,3.645],[LOW.end+.06,e+k*.05,3.63],PIPE,.08)
 }
 const downpipe=(path,c=PIPE,r=.052)=>{for(let j=1;j<path.length;j++)bar('sheet',c,path[j-1],path[j],r,8,r,false)}
 // The pipes of the gable run back from the gutter along the wall, as in the film.
 const ge=LOW.v+LOW.half,gt=LOW.v-LOW.half
 downpipe([[13.6,ge+.05,3.57],[13.58,-1.0,3.3],[13.55,-1.55,3.1],[13.55,-1.58,.85]],PIPE,.06)
 downpipe([[13.6,gt-.05,3.57],[13.58,-10.9,3.42],[13.55,-10.45,3.3],[13.55,-10.45,.5]],PIPE,.06)
 downpipe([[-3.4,-21.1,6.3],[-3.62,-21.06,6.0],[-3.86,-21.02,5.8],[-3.86,-21.02,.2]])
 downpipe([[-3.4,.02,6.3],[-3.7,-.12,6.0],[-3.87,-.33,5.8],[-3.87,-.33,3.9]],PIPE,.055)
 downpipe([[-14.45,-21.1,6.3],[-14.2,-21.06,6.0],[-14.01,-21.02,5.8],[-14.01,-21.02,.2]])
 downpipe([[-14.45,.02,6.3],[-14.2,-.12,6.0],[-14.01,-.33,5.8],[-14.01,-.33,.2]])
 downpipe([[-3.35,ge+.05,3.57],[-3.35,-1.0,3.3],[-3.35,-1.13,3.1],[-3.35,-1.13,.2]],0x59605c,.05)

 // ---- walls ----------------------------------------------------------------------
 const SHUT=0x7f847c,OLD={frame:0xcfcdc4,sill:0x6f6c66}
 const base=-.45
 // North west wall of the main wing. Only the end beyond the low wing is seen.
 const up=v=>[v-MAIN.v0-.6,v-MAIN.v0+.6,4.7,5.95],lo=v=>[v-MAIN.v0-.6,v-MAIN.v0+.6,1.05,2.5]
 const nwUp=[-18.37,-15.45,-12.5].map(up),nwLo=[-18.37,-14.7,-12.0].map(lo)
 const A=wall('white',WHITE,[MAIN.w1,MAIN.v0],[MAIN.w1,MAIN.v1],rect(0,MAIN.v1-MAIN.v0,.45,6.4),[1,0],{holes:[...nwUp,...nwLo].map(q=>rect(...q))})
 for(const q of nwUp)opening(A,q,{...OLD,color:WHITE})
 for(const q of nwLo)opening(A,q,{...OLD,color:WHITE,curtain:.25})
 // Open shutters of the lower windows, slats and all.
 const leaf=(w,a,b,c,d,k)=>{
  const p=(t,y,z)=>w.at(t,y,-z)
  face('timber',SHUT,[p(a,c,k),p(b,c,k),p(b,d,k),p(a,d,k)],w.n)
  for(const [t,s] of [[a,-1],[b,1]])face('timber',SHUT,[p(t,c,0),p(t,c,k),p(t,d,k),p(t,d,0)],[w.e[0]*s,w.e[1]*s,0])
  face('timber',SHUT,[p(a,d,0),p(b,d,0),p(b,d,k),p(a,d,k)],[0,0,1])
  detail(()=>{
   const h=(c+d)/2
   for(const [e,f] of [[c+.09,h-.04],[h+.04,d-.09]])for(let y=e;y<f-.03;y+=.062)
    face('timber',shadeOf(SHUT,.72),[p(a+.07,y,k+.002),p(b-.07,y,k+.002),p(b-.07,y+.034,k+.014),p(a+.07,y+.034,k+.014)],[w.n[0],w.n[1],-1])
  })
 }
 for(const [a,b,c,d] of nwLo.slice(0,2)){leaf(A,a-.63,a-.04,c,d,.045);leaf(A,b+.04,b+.63,c,d,.045)}
 // The upper pairs are shut in the film.
 for(const [a,b,c,d] of nwUp.slice(0,2)){leaf(A,a+.01,(a+b)/2-.008,c+.01,d-.01,.02);leaf(A,(a+b)/2+.008,b-.01,c+.01,d-.01,.02)}
 // The band at the height of the floor.
 box('white',shadeOf(WHITE,.93),MAIN.w1+.02,-16.1,4.28,.06,10.1,.07,{open:'l'})
 // South east wall, not seen: the same windows in the same rhythm.
 const seV=[-18.6,-15.4,-12.2,-9.0,-5.8,-2.9]
 const B=wall('white',shadeOf(WHITE,.95),[MAIN.w0,MAIN.v0],[MAIN.w0,MAIN.v1],rect(0,MAIN.v1-MAIN.v0,.45,6.4),[-1,0],{holes:[...seV.map(up),...seV.slice(0,5).map(lo)].map(q=>rect(...q))})
 for(const v of seV)opening(B,up(v),{...OLD,color:WHITE})
 seV.slice(0,5).forEach((v,j)=>opening(B,lo(v),{...OLD,color:WHITE,curtain:j%2?.3:0}))
 // Town gable: a blank plaster wall (Street View, September 2025). One small attic window, a
 // thin moulding under it, no door, no sign, no clock. The plaster is stained from below.
 const gable=(hipY,h,y0)=>{
  const t=u=>u-MAIN.w0
  return [[0,y0],[t(MAIN.w1),y0],[t(MAIN.w1),under(MAIN.w1)],[t(MAIN.u+h),hipY-.04],[t(MAIN.u-h),hipY-.04],[0,under(MAIN.w0)]]
 }
 const tu=(u,w,c,d)=>[u-MAIN.w0-w/2,u-MAIN.w0+w/2,c,d]
 {
  const out=gable(MAIN.hipTown,h2,.45),attic=tu(MAIN.u+.35,.66,9.25,10.05),C=wall('plaster',TOWNWALL,[MAIN.w0,MAIN.v0],[MAIN.w1,MAIN.v0],[[0,0],[.01,0],[.01,.01]],[0,-1])
  // Cells of the wall, cut to the gable, with a stain in every corner point.
  const L=MAIN.w1-MAIN.w0,xs=[],ys=[]
  for(let q=0;q<=12;q++)xs.push(L*q/12)
  for(let q=0;q<=16;q++)ys.push(.45+(MAIN.hipTown-.45)*q/16)
  const snap=(list,q)=>{let b=0;list.forEach((v,n)=>{if(abs(v-q)<abs(list[b]-q))b=n});list[b]=q}
  snap(xs,attic[0]);snap(xs,attic[1]);snap(ys,attic[2]);snap(ys,attic[3])
  const clip=p=>{for(let q=0;q<out.length;q++){
   const [a,b]=out[q],[c,d]=out[(q+1)%out.length],side=([x,y])=>(c-a)*(y-b)-(d-b)*(x-a),r=[]
   p.forEach((m,n)=>{const w=p[(n+1)%p.length],e=side(m),f=side(w);if(e>=-1e-9)r.push(m);if(e*f<-1e-12){const t=e/(e-f);r.push([m[0]+(w[0]-m[0])*t,m[1]+(w[1]-m[1])*t])}})
   p=r;if(p.length<3)return []
  }return p}
  const stain=([x,y])=>{
   const streak=noise(Math.round(x*2.3),4),drip=y>5.2&&y<9?.07*streak*(y-5.2)/3.8:0
   return .97-.3*max(0,1-(y-.45)/(1.1+1.3*streak))-.1*noise(Math.round(x*1.2),Math.round(y*.9))-drip-.12*max(0,1-abs(under(MAIN.w0+x)-y)/.7)
  }
  for(let a=0;a<xs.length-1;a++)for(let b=0;b<ys.length-1;b++){
   if(xs[a]>=attic[0]-1e-6&&xs[a+1]<=attic[1]+1e-6&&ys[b]>=attic[2]-1e-6&&ys[b+1]<=attic[3]+1e-6)continue
   const p=clip([[xs[a],ys[b]],[xs[a+1],ys[b]],[xs[a+1],ys[b+1]],[xs[a],ys[b+1]]])
   if(p.length>2)face('plaster',TOWNWALL,p.map(q=>C.at(...q)),[0,-1,0],{shade:p.map(stain)})
  }
  opening(C,attic,{key:'plaster',color:TOWNWALL,frame:0x3b332c,cols:2,rows:[.5],sill:0x8d877a,room:.5})
  const reach=(MAIN.ridge-.16-8.9)/m-.12
  box('plaster',shadeOf(TOWNWALL,.86),MAIN.u,MAIN.v0-.02,8.84,2*reach,.09,.1,{open:'b'})
  // Struts of the boarded verge.
  for(const k of [1,-1])for(const y of [6.55,8.1,9.7,11.3]){const u=MAIN.u+k*((MAIN.ridge-.2-y)/m);bar('timber',0x4a3a2d,[u-k*.28,MAIN.v0,y-.42],[u-k*.1,MAIN.town+.03,y+.02],.04,4)}
  box('sheet',0x3f3b38,MAIN.w1-.55,MAIN.v0-.25,6.0,.07,.5,.07,{open:''});bar('sheet',0x3f3b38,[MAIN.w1-.55,MAIN.v0-.02,5.6],[MAIN.w1-.55,MAIN.v0-.45,6.0],.025,4)
 }
 // Track gable. The upper floor stands about a metre in front of the lower wall, with
 // a recessed porch at the far end (seen in shadow at 1:24).
 const trackUp=[-6.75,-9.0,-11.3].map(u=>tu(u,1.05,4.35,5.6)),trackAttic=tu(MAIN.u,.6,8.5,9.3)
 const D=wall('white',WHITE,[MAIN.w0,MAIN.v1],[MAIN.w1,MAIN.v1],gable(MAIN.hipTrack,h1,PORCH.ceiling),[0,1],{holes:[...trackUp,trackAttic].map(q=>rect(...q))})
 for(const q of trackUp)opening(D,q,{...OLD,color:WHITE})
 opening(D,trackAttic,{...OLD,color:WHITE,cols:1,rows:[]})
 face('white',0xa9a79f,[[MAIN.w0,MAIN.v1,PORCH.ceiling],[MAIN.w1,MAIN.v1,PORCH.ceiling],[MAIN.w1,PORCH.back,PORCH.ceiling],[MAIN.w0,PORCH.back,PORCH.ceiling]],[0,0,-1])
 // Low wing, track side: white wall flush with the pillars, then the open arcade.
 const X0=PORCH.to,x=(a,b,c,d)=>[a-X0,b-X0,c,d]
 const E1=[x(-6.95,-5.8,1.12,2.45),x(-1.77,-.68,1.14,2.5)],dr=x(-3.98,-3.06,.14,2.45)
 const W=wall('white',WHITE,[X0,LOW.v1],[ARCADE.from,LOW.v1],rect(0,ARCADE.from-X0,.1,3.5),[0,1],{holes:[...E1,dr].map(q=>rect(...q))})
 for(const q of E1)opening(W,q,{...OLD,color:WHITE})
 opening(W,dr,{color:WHITE,door:{color:0x6d5a47,leaves:1,fields:[[.08,.4],[.48,.93]]}})
 // Porch: side wall, back wall with its door, end pier.
 wall('white',shadeOf(WHITE,.92),[X0,PORCH.back],[X0,LOW.v1],rect(0,LOW.v1-PORCH.back,.1,PORCH.ceiling),[-1,0])
 const pd=[2.5,3.5,.23,2.45],P=wall('white',shadeOf(WHITE,.9),[MAIN.w0,PORCH.back],[X0,PORCH.back],rect(0,X0-MAIN.w0,.1,PORCH.ceiling),[0,1],{holes:[rect(...pd)]})
 opening(P,pd,{color:WHITE,door:{color:0x5a4a3c,leaves:1}})
 wall('white',shadeOf(WHITE,.86),[MAIN.w0+.32,PORCH.back],[MAIN.w0+.32,MAIN.v1],rect(0,MAIN.v1-PORCH.back,.1,PORCH.ceiling),[1,0])
 wall('white',WHITE,[MAIN.w0,MAIN.v1],[MAIN.w0+.32,MAIN.v1],rect(0,.32,.1,PORCH.ceiling),[0,1])
 // Arcade: four square pillars and the wall ends, a beam, boards and the inner wall.
 for(const u of ARCADE.pillars){
  box('white',WHITE,u,LOW.v1-.235,ARCADE.floor-.02,.35,.47,3.05,{open:'dt'})
  box('white',shadeOf(WHITE,.74),u,LOW.v1-.235,ARCADE.floor-.02,.38,.5,.2)
 }
 box('white',WHITE,(ARCADE.from+ARCADE.to)/2,LOW.v1-.235,3.14,ARCADE.to-ARCADE.from,.47,.37,{open:'rlt'})
 const AL=ARCADE.to-ARCADE.from,inn=[[.9,2.3,.14,2.75],[3.35,4.75,1.0,2.6],[5.6,7.1,.14,2.75],[8.1,9.5,1.0,2.6],[10.4,11.3,.14,2.45]]
 const I=wall('white',shadeOf(WHITE,.95),[ARCADE.from,ARCADE.back],[ARCADE.to,ARCADE.back],rect(0,AL,.1,3.42),[0,1],{holes:inn.map(q=>rect(...q))})
 inn.forEach((q,j)=>opening(I,q,j%2?{...OLD,color:WHITE,cols:3,curtain:.15}:{color:WHITE,door:{color:[0x5d4636,0,0x654b38,0,0x6b665c][j],leaves:j===4?1:2,top:j===4?0:.45}}))
 wall('white',shadeOf(WHITE,.9),[ARCADE.from,ARCADE.back],[ARCADE.from,LOW.v1],rect(0,LOW.v1-ARCADE.back,.1,3.5),[1,0])
 wall('white',shadeOf(WHITE,.9),[ARCADE.to,ARCADE.back],[ARCADE.to,LOW.v1],rect(0,LOW.v1-ARCADE.back,.1,3.5),[-1,0])
 face('timber',0x9b9484,[[ARCADE.from,ARCADE.back,3.42],[ARCADE.to,ARCADE.back,3.42],[ARCADE.to,LOW.v1-.47,3.42],[ARCADE.from,LOW.v1-.47,3.42]],[0,0,-1])
 // White end of the arcade wall beside the grey gable.
 wall('white',WHITE,[ARCADE.to,LOW.v1],[LOW.w1,LOW.v1],rect(0,LOW.w1-ARCADE.to,.1,3.5),[0,1])
 // Town side of the low wing, not seen.
 const T0=MAIN.w1,ty=(u,w,c,d)=>[u-T0-w/2,u-T0+w/2,c,d]
 const tw=[-1.9,1.3,7.3,10.5].map(u=>ty(u,1.2,1.15,2.55)),td=ty(4.3,1.35,.36,2.65)
 const F=wall('plaster',GREY,[T0,LOW.v0],[LOW.w1,LOW.v0],rect(0,LOW.w1-T0,.35,3.55),[0,-1],{holes:[...tw,td].map(q=>rect(...q))})
 for(const q of tw)opening(F,q,{...OLD,color:GREY})
 opening(F,td,{color:GREY,door:{color:0x5a4736,leaves:2,top:.4}})
 box('conc',CONC,4.3,LOW.v0-.45,g(4.3,-11.1)-.2,1.9,.9,.36-g(4.3,-11.1)+.2,{open:'d'})

 // ---- north west gable: grey plaster, fallen off over old brick --------------------
 const V0=LOW.v0,t=(v,y)=>[v-V0,y]
 const ragged=(p,seed,k=.055)=>p.flatMap(([a,b],j)=>{
  const [c,d]=p[(j+1)%p.length],l=hypot(c-a,d-b),N=max(1,Math.round(l/.24))
  return Array.from({length:N},(_,i)=>{const s=i/N,w=i?k:.3*k;return [a+(c-a)*s+(noise(seed,j,i)-.5)*2*w,b+(d-b)*s+(noise(seed,i,j+40)-.5)*2*w]})
 })
 const one=ragged([[-9.02,.9],[-9.05,2.1],[-8.85,3.6],[-8.6,4.05],[-8.2,4.36],[-7.72,4.4],[-7.14,4.2],[-6.46,4.06],[-5.78,3.62],[-5.3,3.1],[-5.03,2.5],[-4.99,2.1],[-5.17,1.76],[-5.05,1.36],[-4.74,1.12],[-4.36,1.3],[-4.19,1.65],[-4.18,2.2],[-4.03,2.5],[-3.6,2.62],[-3.52,3.4],[-3.57,4.72],[-3.35,4.72],[-3.02,4.08],[-2.86,3.68],[-2.93,3.17],[-2.8,2.65],[-2.58,2.17],[-2.68,1.77],[-2.52,1.34],[-2.1,1.1],[-1.75,1.06],[-1.75,.9]],1).map(q=>t(...q))
 // An island of plaster that still holds in the big patch.
 const island=ragged([[-8.05,1.02],[-8.1,1.5],[-7.85,2.0],[-7.2,2.08],[-6.62,1.92],[-6.55,1.4],[-6.75,1.02]],7).map(q=>t(...q))
 const small=ragged([[-10.42,1.5],[-10.4,2.5],[-9.95,2.36],[-9.8,2.0],[-9.95,1.55]],3,.04).map(q=>t(...q))
 const win=[-6.06-V0,-5.52-V0,6.95,7.8]
 const top=[t(V0,.42),t(LOW.v1,.42),t(LOW.v1,lowUnder(LOW.v1)),t(LOW.v+h3,LOW.hip-.05),t(LOW.v-h3,LOW.hip-.05),t(V0,lowUnder(V0))]
 const N=wall('plaster',GREY,[LOW.w1,V0],[LOW.w1,LOW.v1],top,[1,0],{holes:[one,small,rect(...win)]})
 const deep=.032
 for(const h of [one,small])reveal('plaster',shadeOf(GREY,.62),N,h,0,deep)
 wall('bond',0xc4bda9,[LOW.w1,V0],[LOW.w1,LOW.v1],one,[1,0],{holes:[island],back:deep})
 wall('bond',0xc4bda9,[LOW.w1,V0],[LOW.w1,LOW.v1],small,[1,0],{back:deep})
 wall('plaster',shadeOf(GREY,1.04),[LOW.w1,V0],[LOW.w1,LOW.v1],island,[1,0])
 opening(N,win,{key:'plaster',color:shadeOf(GREY,.8),deep:.2,frame:0x6a6660,cols:1,rows:[],sill:0x9b978d})
 box('conc',shadeOf(CONC,.86),LOW.w1+.02,(V0+LOW.v1)/2,base,.1,LOW.v1-V0+.06,.87-base,{open:'dl'})
 detail(()=>{
  // Three cross arms with white insulators, where the old line reached the house.
  const iv=-3.22,X=LOW.w1
  for(let r=0;r<3;r++){
   const y=3.66+r*.3
   box('sheet',0x4a4541,X+.22,iv,y,.05,1.12,.05,{open:''})
   for(const s of [-1,1])box('sheet',0x4a4541,X+.11,iv+s*.36,y,.24,.05,.05,{open:'rl'})
   for(let j=0;j<8;j++){const v=iv-.49+j*.14;bar('flat',0xe2e0d8,[X+.22,v,y+.05],[X+.22,v,y+.17],.036,7,.026)}
  }
  for(const s of [-1,1])box('sheet',0x4a4541,X+.12,iv+s*.36,3.5,.035,.06,.95,{open:''})
  bar('sheet',0x3a3836,[X+.05,-3.36,3.5],[X+.05,-3.4,.55],.014,5)
  box('sheet',0x8d8f8a,X+.18,-3.38,.62,.2,.42,.5,{open:'l'})
  // Iron stubs of old brackets under the verges.
  for(const [v,y] of [[-8.9,6.45],[-2.05,5.35]])bar('sheet',0x3a3634,[X,v,y],[X+.3,v,y-.05],.022,5)
 })
 // Cables: from the rack up the slope to the ridge, and down the main roof.
 const over=(u,v,k=.07)=>[u,v,LOW.ridge-n*abs(v-LOW.v)+k]
 detail(()=>{
  const line=(p,q)=>rope('flat',0x2a2827,p,q,.009,0,3)
  line(over(13.1,-5.6),over(12.95,-1.0));line(over(13.05,-5.5),over(.24,-5.3));line(over(.34,-5.69),over(.24,-3.17));line(over(.24,-3.17),over(.1,-.5))
  for(const v of [-11.3,-5.82])line([MAIN.u+.05,v,MAIN.ridge+.1],[-3.42,v,MAIN.eave+.08])
 })

 // ---- chimneys --------------------------------------------------------------------
 const stack=(u,v,w,d,y0,y1,key,color,cap=PALE)=>{
  box('sheet',0x37322f,u,v,y0,w+.05,d+.05,.62,{open:'dt'})
  box(key,color,u,v,y0+.3,w,d,y1-y0-.3,{open:'dt'})
  box(key,shadeOf(color,.94),u,v,y1-.24,w+.09,d+.09,.12,{open:''})
  box('conc',cap,u,v,y1-.12,w+.16,d+.16,.09,{open:'',top:shadeOf(cap,.85)})
  box('flat',0x171513,u,v,y1-.029,w*.5,d*.5,.004)
 }
 stack(-8.72,-16.63,.62,.8,11.9,14.02,'brick',0x9a5648);stack(-8.72,-13.31,.62,.78,11.9,13.96,'brick',0x9c5a4a)
 stack(-8.7,-7.47,.5,.54,12.1,14.34,'brick',0xa3543f);stack(-8.72,-4.38,.74,.88,11.9,14.45,'white',0xa3a29c)
 for(const [u,v,y,c,k] of [[-3.15,-6.75,11.12,0x8b7a6b,'brick'],[4.95,-6.75,10.88,0x9a8f80,'plaster'],[11.6,-6.85,10.95,0x978a7a,'plaster'],[11.4,-7.75,10.25,0x8f8577,'brick']])
  stack(u,v,.52,.52,LOW.ridge-n*abs(v-LOW.v)-.45,y,k,c)

 // ---- floor of the arcade and the walk before it -------------------------------------
 // Slabs of 2.44 m between the pillar axes; joints are gaps, not lines.
 const slabs=(u0,u1,v0,v1,lift,color,step)=>{
  const c=max(1,Math.round((u1-u0)/step))
  for(let j=0;j<c;j++){
   const a=u0+(u1-u0)*j/c+.008,b=u0+(u1-u0)*(j+1)/c-.008
   K.ground('conc',shadeOf(color,.95+.1*noise(j,u0)),g,[[a,v0],[b,v0],[b,v1],[a,v1]],lift,{step:2.6,skirt:.35})
  }
 }
 const level=y=>(u,v)=>y-g(u,v)
 slabs(ARCADE.from,LOW.w1,ARCADE.back,-1.03,level(ARCADE.floor),0xa19c90,2.44)
 slabs(X0,ARCADE.from,LOW.v1,-1.03,level(ARCADE.floor),0xa19c90,2.44)
 slabs(MAIN.w0,X0,PORCH.back,-1.03,level(PORCH.floor),0x8e8a80,2.1)
 slabs(WALK[0],WALK[1],WALK[2],WALK[3],WALK[4],0x959087,2.44)
 // Plinths that follow the ground.
 const foot=(a,b,o,h=.45)=>{
  const l=hypot(b[0]-a[0],b[1]-a[1]),c=Math.ceil(l/2.5)
  for(let j=0;j<c;j++){
   const p=[a[0]+(b[0]-a[0])*j/c,a[1]+(b[1]-a[1])*j/c],q=[a[0]+(b[0]-a[0])*(j+1)/c,a[1]+(b[1]-a[1])*(j+1)/c]
   face('conc',0x7f7b73,[[...p,g(...p)-.3],[...q,g(...q)-.3],[...q,h],[...p,h]],o)
   const i=[-o[0]*.05,-o[1]*.05]
   face('conc',0x7f7b73,[[...p,h],[...q,h],[q[0]+i[0],q[1]+i[1],h],[p[0]+i[0],p[1]+i[1],h]],[0,0,1])
  }
 }
 foot([MAIN.w1+.03,MAIN.v0-.03],[MAIN.w1+.03,LOW.v0],[1,0,0],.47);foot([MAIN.w0-.03,MAIN.v0-.03],[MAIN.w0-.03,MAIN.v1],[-1,0,0],.47)
 foot([MAIN.w0-.03,MAIN.v0-.03],[MAIN.w1+.03,MAIN.v0-.03],[0,-1,0],.47)
 foot([T0,LOW.v0-.03],[LOW.w1+.07,LOW.v0-.03],[0,-1,0],.42)
 // Two benches stand before the closed wall (1:24).
 for(const u of BENCHES){
  const v=-.72,y=WALK[4]+g(u,v)
  for(const s of [-1,1]){box('sheet',0x33312f,u+s*.55,v,y,.05,.4,.42);bar('sheet',0x33312f,[u+s*.55,v-.19,y+.4],[u+s*.55,v-.29,y+.82],.02,4)}
  for(let j=0;j<4;j++)box('wood',0x6d5642,u,v-.15+j*.1,y+.42,1.4,.08,.035,{open:''})
  for(let j=0;j<3;j++)box('wood',0x6d5642,u,v-.22-j*.03,y+.52+j*.11,1.4,.03,.085,{open:''})
 }
 detail(()=>{
  // Bracket lamp at the corner of the upper floor.
  bar('sheet',0x2c2a29,[-4.3,MAIN.v1,4.7],[-4.3,MAIN.v1+.42,4.82],.018,5)
  bar('sheet',0x2c2a29,[-4.3,MAIN.v1+.42,4.84],[-4.3,MAIN.v1+.42,4.66],.13,8,.05)
 })
}
// Concrete walk between the building and the yard: [u0,u1,v0,v1,height].
export const WALK=[-13.9,13.47,-1.03,1.1,.055]
export const BENCHES=[-2.3,-.75]
