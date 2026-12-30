// What stands around the railway station: the worn yard instead of a platform, the flat
// store way/944846881, the ruined goods shed way/944846882, poles, old sleepers and the
// long strings of empty wagons. Measured in Drone.mp4, 1:12 to 1:24, in the frame of
// STATION.md [u,v,y]. The backs of the two buildings are not seen in the film.
import {noise,stationKit} from './station-kit.js'
const {hypot,abs,max,min,floor,ceil,round,atan2,cos,sin}=Math
export const STORE=944846881,SHED=944846882
const shadeOf=(c,k)=>{const f=s=>min(255,round((c>>s&255)*k))<<s;return f(16)|f(8)|f(0)}
const inPoly=(p,u,v)=>{let h=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[j],[c,d]=p[i];if((b>v)!==(d>v)&&u<(c-a)*(v-b)/(d-b)+a)h=!h}return h}

// The base map has a pale paved polygon .1 m high round the store. The film shows asphalt and
// grass there, so the yard rises over it. Beside the arcade it stays low.
const over=(u,h)=>h+.085*min(1,max(0,(u-14)/3))
// Grass of the film between the store, its front and the lane: convex pieces.
export const LAWN=[[[31.9,-17.2],[36.4,-13],[37.2,-6.2],[31.9,-6.2]],[[19.2,-4.7],[31.9,-4.7],[36.6,-6.2],[35,-2.6],[31,-1.6],[21,-3.2]],[[13.6,-21.4],[19,-20.6],[19,-4.9],[13.6,-4.9]],[[31.9,-6.2],[37.2,-6.2],[36.6,-6.1],[31.9,-4.6]]]
// Convex pieces of the yard: [outline, height above the terrain, look, colour].
export const YARD=[
 [[[-17.6,1.1],[33,1.1],[33,6.35],[-17.6,6.35]],.04,'asph',0x7d7870],
 [[[33,1.1],[50,1.1],[50,2.5],[33,2.5]],.04,'asph',0x79746c],
 [[[15.2,-36.4],[15.2,-21.5],[33,-18.6],[51,-22],[52,-30.6],[48.6,-33]],.04,'asph',0x77726a],
 [[[33,-18.6],[38,-14],[50,-9],[52,-17],[51,-22]],.04,'asph',0x77726a],
 [[[38,-14],[38.5,-6.5],[49.8,-5.5],[50,-9]],.04,'asph',0x757068],
 [[[38.5,-6.5],[35.5,-1.6],[33,1.1],[49.8,1.1],[49.8,-5.5]],.04,'asph',0x757068],
 [[[13.52,-4.6],[13.52,1.1],[33,1.1],[35.5,-1.6],[24,-4.2],[19,-4.6]],.04,'asph',0x79746c],
 [[[50,-9],[61,-10.2],[60,-13.4],[52,-17]],.04,'grav',0x8d857a],
 [[[61,-10.2],[70,-8.6],[70,-12.2],[60,-13.4]],.04,'grav',0x8d857a],
 [[[70,-8.6],[81,-8.3],[81,-11],[70,-12.2]],.04,'grav',0x918a80],
 [[[33,5.6],[38,5.6],[38,6.34],[33,6.34]],.04,'grav',0x7a6f5e],
 [[[81,-8.3],[96,-7.6],[96,-10.6],[81,-11]],.04,'grav',0x918a80]
]
// The concrete strip along the first track with its low edge, and the crossing slab.
export const STRIPS=[[33,62,2.5,5.42,.145],[-4.6,-3.6,1.1,6.35,.065]]
export function yardHeight(u,v){
 if(u<-18||u>97||v>6.4||v<-37)return 0
 let h=0
 for(const [a,b,c,d,y] of STRIPS)if(u>=a&&u<=b&&v>=c&&v<=d)h=y
 if(!h)for(const [p,y] of YARD)if(inPoly(p,u,v)){h=over(u,y);break}
 if(!h&&u>17.2&&u<50&&v>-21.5&&v<1.05)h=.112
 return h
}
// Track 902 of the map in this frame, and the two strings that stand on it in the film.
const SIDING=[[166.32,18.93],[5.15,22.08],[-15.53,22.55],[-64.66,23.66],[-149.33,24.78]]
export const WAGON=14.04
export const STRINGS=[[-3.8,11],[-16.8-9*WAGON,9]]
export function wagonPoses(){
 const at=u=>{
  for(let j=1;j<SIDING.length;j++){const [a,b]=SIDING[j-1],[c,d]=SIDING[j];if(u>=c||j===SIDING.length-1)return b+(d-b)*(a-u)/(a-c)}
 }
 return STRINGS.flatMap(([u0,n])=>Array.from({length:n},(_,j)=>{
  const u=u0+(j+.5)*WAGON,a=at(u-4.4),b=at(u+4.4)
  return {u,v:(a+b)/2,r:atan2(b-a,8.8)}
 }))
}
// Solid outlines for the walker: [middle u, middle v, half length, half width, turn].
export const POLES=[[23.3,3.5,.13],[-41.7,3.4,.13],[-14.4,37.2,.12],[9.6,30.6,.16],[51.6,31.4,.16],[93.6,31.6,.16]]
export const PILES=[[67.6,2.9,3.6,2.3],[73.2,1.6,4.6,2.6],[80.4,1.2,4.4,2.4]]

// Ground between the tracks: pale crushed limestone, brown and weedy round the first track.
export function ballastTone(u,v){
 if(abs(u)>230||v<2||v>34)return null
 const q=(a,b)=>{const i=floor(a),j=floor(b),x=a-i,y=b-j,f=(m,n)=>noise(i+m,j+n,5);return (f(0,0)*(1-x)+f(1,0)*x)*(1-y)+(f(0,1)*(1-x)+f(1,1)*x)*y}
 const n=q(u*.35,v*.6),w=q(u*.13+7,v*.4),t=min(1,max(0,(v-8.1+(w-.5)*1.6)/1.1)),k=.8+.3*n
 const a=[108,99,84].map((c,j)=>c-(w>.6?[20,9,24][j]:0)),b=[157,151,140].map((c,j)=>c-(w>.74&&v>9.5?[30,24,38][j]*min(1,(w-.74)*8):0))
 return a.map((c,j)=>min(255,round((c+(b[j]-c)*t)*k))).reduce((x,y)=>x*256+y,0)
}
function yardSurfaces(city,K,g,place){
 const {box,bar,wall,reveal,opening,tiled,caps,detail,rect,face}=K
 // ---- surfaces --------------------------------------------------------------------
 for(const [p,h,key,color] of YARD)K.ground(key,color,g,p,u=>over(u,h),{step:2.4,skirt:.2,tone:(u,v)=>shadeOf(color,.94+.1*noise(round(u*.7),round(v*.8)))})
 // What the pieces leave open between them, a centimetre lower.
 K.ground('asph',0x77726a,g,[[17.2,-21.5],[17.2,1.05],[50,1.05],[50,-21.5]],.112,{step:2.6,tone:(u,v)=>shadeOf(0x77726a,.92+.12*noise(round(u*.5),round(v*.5)))})
 for(const p of LAWN)K.ground('grass',0x5d6540,g,p,u=>over(u,.062),{step:2.4,tone:(u,v)=>shadeOf(0x5d6540,.9+.18*noise(round(u),round(v)))})
 for(const [a,b,c,d,h] of STRIPS){
  const n=max(1,round((b-a)/2.9))
  for(let j=0;j<n;j++){
   const p=a+(b-a)*j/n+.01,q=a+(b-a)*(j+1)/n-.01
   K.ground('conc',shadeOf(0x9a948a,.94+.12*noise(j,a)),g,[[p,c],[q,c],[q,d],[p,d]],h,{step:3,skirt:.3})
  }
 }
 const bed=ballast(city,K,g,place,false)
 // Edge stones towards the first track: along the yard, and higher along the strip.
 const edge=(u0,u1,v,h,w,color)=>{
  const n=ceil((u1-u0)/2)
  for(let j=0;j<n;j++){
   const a=u0+(u1-u0)*j/n,b=u0+(u1-u0)*(j+1)/n-.012,ga=g(a,v),gb=g(b,v),k=(noise(j,v)-.5)*.02
   box('conc',shadeOf(color,.92+.14*noise(j,u0)),(a+b)/2,v,(ga+gb)/2-.3,b-a,w,h+.3+k,{tilt:(gb-ga)/(b-a)})
  }
 }
 edge(-17.6,33,6.43,.06,.16,0x8f897e);edge(33,79.5,5.5,.17,.2,0x9f998e)
 // Grass that has come up round the small tree, and lime spilled on the lawn.
 const ring=(u,v,a,b,s,n=13)=>Array.from({length:n},(_,j)=>{const t=j/n*2*Math.PI,k=.75+.5*noise(j,s);return [u+cos(t)*a*k,v+sin(t)*b*k]})
 for(const [u,v,a,b,s] of [[3.7,3.1,1.5,.9,1],[22.4,3.8,2,.9,2],[-11.5,2.4,1.6,.7,3]])
  K.ground('grass',0x565d3a,g,ring(u,v,a,b,s),.055,{step:9})
 K.ground('grav',0xcdc9bf,g,ring(61.9+3,.6,2.1,1.7,8),.03,{step:9})
 // Oil and damp in the wheel tracks
 for(const [u,v,a,b,s] of [[41,-17,1.3,.5,4],[46,-18.5,1.5,.6,5],[52.5,-13.4,1.2,.7,6],[44,-12,1.2,.4,7]])
  K.ground('asph',0x4d4842,g,ring(u,v,a,b,s),.05,{step:9})

 const ragged=(p,seed,k=.06)=>p.flatMap(([a,b],j)=>{
  const [c,d]=p[(j+1)%p.length],l=hypot(c-a,d-b),N=max(1,round(l/.28))
  return Array.from({length:N},(_,i)=>{const s=i/N;return [a+(c-a)*s+(noise(seed,j,i)-.5)*2*k,b+(d-b)*s+(noise(seed,i,j+40)-.5)*2*k]})
 })
 // Sprayed colour in the places and tones of the film. The lettering itself is left out.
 // Every patch lies a little in front of the one before, so overlaps do not flicker.
 const spray=(w,list)=>detail(()=>{
  let lift=.008
  for(const [t,y,a,b,color,s,shape] of list){
   lift+=.0012
   const o=shape?ragged(shape,s,b):Array.from({length:11},(_,j)=>{const q=j/11*2*Math.PI,k=.7+.6*noise(j,s);return [t+cos(q)*a*k,y+sin(q)*b*k]})
   K.wall('white',color,[w.at(0,0)[0],w.at(0,0)[1]],[w.at(w.L,0)[0],w.at(w.L,0)[1]],o,w.n,{back:-lift})
  }
 })

 // ---- flat store ---------------------------------------------------------------------
 {
  const [a,b,c,d]=[19.16,31.8,-17,-4.8],H=4.0,W=0xc6c6c0,grille=[4.05,5.35,.3,3.4]
  K.raise(g(31,-11))
  // Front towards the yard: a window, a wide barred door and a second small window.
  const F=wall('bond',W,[b,c],[b,d],rect(0,d-c,-.5,H),[1,0],{holes:[rect(.35,1.35,2.3,3.4),rect(...grille)]})
  opening(F,[.35,1.35,2.3,3.4],{key:'bond',color:W,frame:0x55524c,bars:1,sill:0x8c8980})
  reveal('bond',shadeOf(W,.85),F,rect(...grille),0,.5)
  face('flat',0x15171a,[F.at(4.05,.3,.5),F.at(5.35,.3,.5),F.at(5.35,3.4,.5),F.at(4.05,3.4,.5)],F.n)
  detail(()=>{
   for(let t=4.05;t<=5.36;t+=.145)bar('sheet',0x2f2d2b,F.at(t,.3,.05),F.at(t,3.4,.05),.011,4)
   for(let y=.45;y<3.4;y+=.36)bar('sheet',0x2f2d2b,F.at(4.05,y,.05),F.at(5.35,y,.05),.013,4)
  })
  const R=(x,X,y,Y)=>[[x,y],[X,y],[X,Y],[x,Y]]
  spray(F,[
   ...Array.from({length:9},(_,j)=>[.75+1.5*noise(j,51),.65+.7*noise(j,52),.2+.2*noise(j,53),.1+.12*noise(j,54),[0x9a6a58,0xa67a68,0x8a5b4c][j%3],60+j]),
   ...Array.from({length:12},(_,j)=>[2.1+1.6*noise(j,55),.5+.95*noise(j,56),.18+.2*noise(j,57),.1+.14*noise(j,58),[0x6f8f95,0x4f6468,0x8aa4a6,0x565b5d][j%4],80+j]),
   [0,0,0,.07,0x5d3a45,101,R(5.75,11.75,.22,1.95)],[0,0,0,.06,0x363649,102,R(6.15,11.45,.5,1.85)],
   [0,0,0,.04,0x6d7475,103,R(6.55,7.75,.62,1.62)],[0,0,0,.04,0x656c6d,104,R(7.95,8.85,.66,1.68)],[0,0,0,.04,0x6f7677,105,R(9.0,9.85,.6,1.66)],[0,0,0,.04,0x676e70,106,R(10.05,11.1,.58,1.6)],
   ...Array.from({length:7},(_,j)=>[6.3+1.3*noise(j,61),.75+.75*noise(j,62),.16+.14*noise(j,63),.07+.08*noise(j,64),[0x566d84,0x8b99a5][j%2],110+j])
  ])
  const T=wall('bond',shadeOf(W,.97),[a,d],[b,d],rect(0,b-a,-.5,H),[0,1],{holes:[rect(8.3,9.4,2.3,3.2),rect(9.9,10.9,2.3,3.2)]})
  for(const q of [[8.3,9.4,2.3,3.2],[9.9,10.9,2.3,3.2]])opening(T,q,{key:'bond',color:W,frame:0x55524c,bars:1,sill:0x8c8980})
  spray(T,[
   ...Array.from({length:12},(_,j)=>[1.1+.92*j+.5*noise(j,71),.75+.5*noise(j,72),.75,.5+.25*noise(j,73),[0xaaa3ae,0xb1abb4][j%2],130+j]),
   ...Array.from({length:13},(_,j)=>[0,0,0,.05,[0xa17a86,0xa98a94][j%2],150+j,R(1.05+.84*j,1.68+.84*j+.1*noise(j,74),.3+.2*noise(j,75),1.4+.35*noise(j,77))]),
   ...Array.from({length:13},(_,j)=>[0,0,0,.05,0xb9b7b4,170+j,R(1.17+.84*j,1.55+.84*j+.1*noise(j,74),.42+.2*noise(j,75),1.26+.35*noise(j,77))])
  ])
  wall('bond',shadeOf(W,.95),[a,c],[b,c],rect(0,b-a,-.5,H),[0,-1]);wall('bond',shadeOf(W,.95),[a,c],[a,d],rect(0,d-c,-.5,H),[-1,0])
  // Brown metal edge that has slipped out of line, dark ribbed roofing behind it.
  const o=.16,tin=0x4b3a33
  for(const [p,q,n] of [[[a-o,d+o],[b+o,d+o],[0,1]],[[a-o,c-o],[b+o,c-o],[0,-1]],[[b+o,c-o],[b+o,d+o],[1,0]],[[a-o,c-o],[a-o,d+o],[-1,0]]]){
   const L=hypot(q[0]-p[0],q[1]-p[1]),k=round(L/2.1)
   for(let j=0;j<k;j++){
    const A=[p[0]+(q[0]-p[0])*j/k,p[1]+(q[1]-p[1])*j/k],B=[p[0]+(q[0]-p[0])*(j+1)/k,p[1]+(q[1]-p[1])*(j+1)/k],s=(noise(j,L)-.5)*.03
    const c1=shadeOf(tin,.88+.25*noise(j,L,2)),i=[A[0]-n[0]*.3,A[1]-n[1]*.3],e=[B[0]-n[0]*.3,B[1]-n[1]*.3]
    face('sheet',c1,[[...A,3.92+s],[...B,3.92+s],[...B,4.24+s],[...A,4.24+s]],[...n,0])
    face('sheet',c1,[[...A,4.24+s],[...B,4.24+s],[...e,4.24+s],[...i,4.24+s]],[0,0,1])
    face('sheet',shadeOf(tin,.6),[[...i,4.05],[...e,4.05],[...e,4.24+s],[...i,4.24+s]],[-n[0],-n[1],0])
    face('sheet',shadeOf(tin,.6),[[...A,3.92+s],[...B,3.92+s],[...e,3.95],[...i,3.95]],[0,0,-1])
   }
  }
  const n=9
  for(let j=0;j<n;j++){
   const p=a+(b-a)*j/n,q=a+(b-a)*(j+1)/n
   face('asph',shadeOf(0x514f4c,.88+.25*noise(j,9)),[[p,c,4.1],[q,c,4.1],[q,d,4.1],[p,d,4.1]],[0,0,1])
   if(j)box('asph',0x3b3937,p,(c+d)/2,4.09,.06,d-c,.05,{open:'dfb'})
  }
  for(const [u,v,p,q,s] of [[23.6,-7.6,1.3,.8,21],[28.8,-13.2,1.6,.9,22]])
   face('flat',0x3d4348,ring(u,v,p,q,s).map(([x,y])=>[x,y,4.112]),[0,0,1])
 }

 // ---- ruined goods shed ------------------------------------------------------------------
 {
  // The film gives heights above the ground in front of the yard gable.
  const foot=g(62,-.4);K.raise(foot)
  const tilt=atan2(.53,12.06),M=[56.07,-.39],e=[cos(tilt),sin(tilt),0],f=[-sin(tilt),cos(tilt),0]
  const Q=(a,b)=>[M[0]+e[0]*a+f[0]*b,M[1]+e[1]*a+f[1]*b],P=(a,b,y)=>[...Q(a,b),y]
  const hw=4.56,hl=6.04,ov=5.3,oe=6.45,E=3.2,R=9.6,m=(R-E)/ov,S=hypot(ov,R-E),hy=7.0,hh=(R-hy)/m,ins=1.35
  const W=0xc3c2bb,tone=(a,b,i,j)=>shadeOf([0x93503f,0x9e5a46,0x86493b,0xa5654d][floor(noise(i,j,6)*4)],.9+.2*noise(j,i))
  const at=y=>(y-E)/(R-E)*S
  for(const k of [1,-1])
   tiled('clay',P(-oe,k*ov,E),e,[-k*f[0]*ov/S,-k*f[1]*ov/S,(R-E)/S],[[0,0],[2*oe,0],[2*oe,at(hy)],[2*oe-ins,S],[ins,S],[0,at(hy)]],tone,{lift:.04})
  for(const k of [1,-1]){
   const l=hypot(ins,R-hy)
   tiled('clay',P(k*oe,-hh,hy),f,[-k*e[0]*ins/l,-k*e[1]*ins/l,(R-hy)/l],[[0,0],[2*hh,0],[hh,l]],tone,{lift:.04})
   for(const s of [1,-1])caps('flat',0x8d5543,P(k*oe,s*hh,hy+.05),P(k*(oe-ins),0,R+.05),.1)
  }
  caps('flat',0x8d5543,P(-oe+ins,0,R+.05),P(oe-ins,0,R+.05),.115)
  // Rafter ends and broken laths under the open eaves.
  for(const k of [1,-1]){
   for(let j=0;j<=12;j++){const a=-oe+.25+j*(2*oe-.5)/12;bar('timber',0x4a3d32,P(a,k*(ov-.03),E-.04),P(a,k*hw*.98,E+(ov-hw*.98)*m-.04),.05,4)}
   face('timber',0x3f352c,[P(-oe,k*ov,E-.02),P(oe,k*ov,E-.02),P(oe,k*hw*.97,E+(ov-hw*.97)*m-.02),P(-oe,k*hw*.97,E+(ov-hw*.97)*m-.02)],[0,k*-.2,-1])
  }
  detail(()=>{for(const [a,b,c] of [[5.2,.35,.1],[5.6,.5,-.05],[4.7,.28,.2]])bar('wood',0x6a5645,P(a,ov-.3,E+.15),P(a+c,ov+b,E-.35),.022,4)})
  const under=b=>R-m*abs(b)-.14
  const gable=[[0,-.6],[2*hw,-.6],[2*hw,under(hw)],[hw+hh,hy-.05],[hw-hh,hy-.05],[0,under(hw)]]
  const v0=M[1]-hw,t=v=>v-v0
  const win=[[t(-4.2),t(-2.1),2.6,3.3],[t(-.6),t(1.5),2.6,3.3]]
  const high=ragged([[t(-4.55),3.75],[t(-4.35),4.75],[t(-3.3),4.95],[t(-2.35),4.6],[t(-2.6),3.75]],2).slice()
  const low=ragged([[t(-4.8),.35],[t(-4.8),2.1],[t(-4.1),2.35],[t(-3.0),1.95],[t(-2.2),1.5],[t(-2.4),.4]],3)
  const mid=ragged([[t(-1.5),1.35],[t(-1.2),2.3],[t(.4),2.2],[t(1.1),1.6],[t(.2),1.1]],4)
  const end=ragged([[t(2.6),.7],[t(2.7),2.4],[t(3.4),2.9],[t(3.9),2.2],[t(3.85),.6]],5)
  const A=Q(hl,-hw),B=Q(hl,hw),out=[e[0],e[1]]
  const N=wall('plaster',W,A,B,gable,out,{holes:[...win.map(q=>rect(...q)),high,low,mid,end]})
  for(const [h,c] of [[high,0x9a5c49],[low,0xa87664],[mid,0xb9a08e],[end,0xa06a58]]){reveal('plaster',shadeOf(W,.6),N,h,0,.035);wall('brick',c,A,B,h,out,{back:.035})}
  for(const q of win)opening(N,q,{key:'plaster',color:W,frame:0x4d4a45,cols:4,rows:[],bars:1,sill:0x8d8a82})
  spray(N,[[4.0,1.15,1.0,.5,0x8a3b3c,31],[4.3,1.2,.55,.3,0xc7c0b8,32],[5.7,.85,.9,.35,0x4a8f7e,33],[3.5,.8,.4,.3,0x51454a,34]])
  wall('plaster',shadeOf(W,.95),Q(-hl,-hw),Q(-hl,hw),gable,[-e[0],-e[1]])
  for(const k of [1,-1]){
   const bare=ragged([[1.2,.3],[1.4,1.7],[3.4,2.1],[5.2,1.5],[5.0,.35]],7+k),bare2=ragged([[8.2,.8],[8.6,2.4],[10.3,2.6],[10.8,1.1]],11+k)
   const X=Q(-hl,k*hw),Y=Q(hl,k*hw),n=[f[0]*k,f[1]*k]
   const Z=wall('plaster',shadeOf(W,k>0?.98:.9),X,Y,rect(0,2*hl,-.6,3.98),n,{holes:[bare,bare2]})
   for(const h of [bare,bare2]){reveal('plaster',shadeOf(W,.6),Z,h,0,.035);wall('brick',0xa2705e,X,Y,h,n,{back:.035})}
  }
  // Stone foot
  for(const [p,q,n] of [[[hl+.05,-hw-.05],[hl+.05,hw+.05],e],[[-hl-.05,hw+.05],[hl+.05,hw+.05],f],[[-hl-.05,-hw-.05],[hl+.05,-hw-.05],f.map(x=>-x)],[[-hl-.05,-hw-.05],[-hl-.05,hw+.05],e.map(x=>-x)]]){
   const a=Q(...p),b=Q(...q)
   face('conc',0x868178,[[...a,-.5],[...b,-.5],[...b,.1],[...a,.1]],n)
   const i=[-n[0]*.06,-n[1]*.06];face('conc',0x868178,[[...a,.1],[...b,.1],[b[0]+i[0],b[1]+i[1],.1],[a[0]+i[0],a[1]+i[1],.1]],[0,0,1])
  }
 }

 K.raise(0)
 // ---- poles -----------------------------------------------------------------------------
 const WOOD=0x6f6353
 for(const [u,v,h,arm] of [[POLES[0][0],POLES[0][1],7.1,1],[POLES[1][0],POLES[1][1],7,1]]){
  const y=g(u,v)
  bar('timber',WOOD,[u,v,y-.3],[u,v,y+h],.125,9,.085)
  bar('sheet',0x5b5d5c,[u,v,y+h-.35],[u-.1,v+.95*arm,y+h-.12],.022,5)
  bar('sheet',0xd8d8d2,[u-.1,v+.95*arm,y+h-.05],[u-.1,v+1.02*arm,y+h-.42],.07,10,.2)
  bar('lamp',0xffffff,[u-.1,v+1.0*arm,y+h-.33],[u-.1,v+1.02*arm,y+h-.45],.09,8,.07)
 }
 {// the thin leaning lamp beside the path to the footbridge
  const [u,v]=POLES[2],y=g(u,v)
  bar('sheet',0x4d4f4e,[u,v,y-.3],[u+.2,v+.75,y+7.4],.07,8,.05)
  bar('sheet',0x4d4f4e,[u+.2,v+.75,y+7.4],[u+.22,v+1.25,y+7.5],.03,6)
  box('sheet',0xc9cbc8,u+.22,v+1.4,y+7.44,.2,.5,.1,{open:''})
 }
 // Telegraph poles of the old line: iron, two legs, racks of white insulators.
 for(const [u,v] of POLES.slice(3)){
  const y=g(u,v)
  bar('sheet',0x3f3c39,[u,v,y-.3],[u,v,y+8.2],.09,6,.07)
  bar('sheet',0x3f3c39,[u+1.3,v+.5,y-.3],[u,v,y+6.6],.06,6,.05)
  for(let r=0;r<4;r++){
   const q=y+6.75+r*.38
   box('sheet',0x3f3c39,u,v,q,.07,1.5,.07,{open:''})
   detail(()=>{for(let j=0;j<8;j++){const w=v-.68+j*.194;bar('flat',0xdedcd4,[u,w,q+.07],[u,w,q+.21],.04,7,.028)}})
  }
 }

 // ---- old sleepers and rails on the lawn beside the shed ------------------------------------
 PILES.forEach(([u,v,w,d],k)=>{
  const y=g(u,v),n=k?16:9
  for(let j=0;j<n;j++){
   const r=(noise(j,k)-.5)*(k?.34:.06),x=u-w/2+w*((j*.618)%1),l=k?2.45:3.4,z=y+(j%3)*(k?.17:.1)-.03
   // rails lie along the track, sleepers across it
   if(k)box('wood',[0x5b4d42,0x6b5c50,0x4c4038][j%3],x,v+(noise(k,j)-.5)*.5,z,.24,l,.15,{r,open:''})
   else box('rust',0x7d4a38,u-1.4+2.8*j/n,v+(noise(j,4)-.5)*.3,z,.13,l,.15,{r,open:''})
  }
 })
 K.commit()
 return bed
}

// Walkers and grass masks still use the original ballast triangles.
function ballast({T,D},K,g,place,cooked){
 const bed=[]
 for(const [kind,,line,,bridge] of D?.roads||[]){
  if(kind!=='rail'||bridge)continue
  for(let j=1;j<line.length;j++){
   const A=line[j-1],B=line[j],l=hypot(B[0]-A[0],B[1]-A[1]),n=ceil(l/3),e=[(B[0]-A[0])/l,(B[1]-A[1])/l]
   for(let i=0;i<n;i++){
    const m=[A[0]+(B[0]-A[0])*(i+.5)/n,A[1]+(B[1]-A[1])*(i+.5)/n],[u,v]=place(...m)
    if(abs(u)>190||v<5||v>30)continue
    for(const k of [-1,0,1]){
     const q=[[i/n*l,k*1.9-.95],[(i+1)/n*l+.02,k*1.9-.95],[(i+1)/n*l+.02,k*1.9+.95],[i/n*l,k*1.9+.95]].map(([a,b])=>place(A[0]+e[0]*a-e[1]*b,A[1]+e[1]*a+e[0]*b))
     bed.push(q)
     if(cooked)continue
     const c=q.map(([a,b])=>new T.Color(ballastTone(a,b)??0xb0a99c)),top=q.map(([a,b])=>[a,b,g(a,b)+.045])
     K.face('grav',0xffffff,top,[0,0,1],{uv:x=>[x[0],x[1]],rgb:c})
    }
   }
  }
 }
 return bed
}

export function stationYard(city,K,g,{ground,world,place,angle,scene,cooked=false}){
 const {T}=city
 const bed=cooked?ballast(city,K,g,place,true):yardSurfaces(city,K,g,place)
 // ---- wagons ----------------------------------------------------------------------------
 // One merged wagon per material, drawn as instances. No load, floor and inner walls seen.
 const holder=new T.Group(),W=stationKit(city,holder,'Parkirani teretni niz'),RED=0x4c302a,RIM=0x5d3c34,IN=0x31241f,INK=0x211f1e
 {
  const L=12.8,w=2.86,y0=1.18,y1=3.02
  W.box('sheet',INK,0,0,.92,L,1.1,.28,{open:''});for(const k of [1,-1])W.box('sheet',INK,0,k*1.28,.98,L,.16,.22,{open:''})
  W.box('rust',IN,0,0,1.14,L-.1,w-.12,.06,{open:''})
  for(const k of [1,-1]){
   // side: outer skin, inner skin, rim, posts and the two pairs of doors
   W.face('rust',RED,[[-L/2,k*w/2,y0],[L/2,k*w/2,y0],[L/2,k*w/2,y1],[-L/2,k*w/2,y1]],[0,k,0])
   W.face('rust',IN,[[-L/2,k*(w/2-.07),y0],[L/2,k*(w/2-.07),y0],[L/2,k*(w/2-.07),y1],[-L/2,k*(w/2-.07),y1]],[0,-k,0])
   W.box('rust',RIM,0,k*(w/2-.03),y1-.02,L+.1,.17,.13,{open:''})
   W.box('rust',shadeOf(RED,.85),0,k*(w/2+.02),y0-.06,L,.08,.14,{open:'l'})
   for(let j=0;j<=9;j++){const x=-L/2+.06+j*(L-.12)/9;W.box('rust',shadeOf(RED,.92),x,k*(w/2+.045),y0,.12,.09,y1-y0,{open:'td'});W.box('rust',shadeOf(IN,1.1),x,k*(w/2-.09),y0,.1,.04,y1-y0,{open:'td'})}
   for(const x of [-3.55,3.55]){W.box('rust',shadeOf(RED,1.1),x,k*(w/2+.02),y0+.1,1.2,.04,1.55,{open:''});W.detail(()=>{for(const y of [.35,1.15])W.box('rust',INK,x,k*(w/2+.05),y0+y,1.3,.03,.05,{open:''})})}
   // ends
   W.face('rust',RED,[[k*L/2,-w/2,y0],[k*L/2,w/2,y0],[k*L/2,w/2,y1],[k*L/2,-w/2,y1]],[k,0,0])
   W.face('rust',IN,[[k*(L/2-.08),-w/2,y0],[k*(L/2-.08),w/2,y0],[k*(L/2-.08),w/2,y1],[k*(L/2-.08),-w/2,y1]],[-k,0,0])
   W.box('rust',RIM,k*(L/2-.03),0,y1-.02,.17,w,.13,{open:''})
   for(const v of [-.9,-.3,.3,.9])W.box('rust',shadeOf(RED,.92),k*(L/2+.045),v,y0,.09,.11,y1-y0,{open:'td'})
   W.box('sheet',INK,k*(L/2+.02),0,.86,.2,w-.2,.34,{open:''})
   for(const s of [1,-1]){W.bar('sheet',INK,[k*(L/2+.1),s*.875,1.03],[k*(WAGON/2-.06),s*.875,1.03],.085,8);W.bar('sheet',0x3a3836,[k*(WAGON/2-.07),s*.875,1.03],[k*(WAGON/2-.01),s*.875,1.03],.21,12)}
   W.bar('sheet',INK,[k*(L/2+.1),0,1.0],[k*(WAGON/2-.05),0,.9],.05,6)
   // bogies
   W.box('sheet',INK,k*4.4,0,.52,.5,1.9,.36,{open:''})
   for(const s of [1,-1]){
    W.box('sheet',0x2c2a28,k*4.4,s*1.03,.42,2.35,.13,.26,{open:''})
    for(const a of [-.9,.9]){W.bar('sheet',0x3d3632,[k*4.4+a,s*.68,.46],[k*4.4+a,s*.81,.46],.46,16);W.box('sheet',0x2c2a28,k*4.4+a,s*1.03,.32,.3,.24,.3,{open:''})}
   }
   for(const a of [-.9,.9])W.bar('sheet',INK,[k*4.4+a,-.7,.46],[k*4.4+a,.7,.46],.07,6)
  }
  W.commit()
 }
 const poses=wagonPoses(),o=new T.Object3D(),groups=[],near=[]
 // Two strings, so that the far one can be left out when the visitor stands at the other.
 const cut=STRINGS[0][1]
 for(const list of [poses.slice(0,cut),poses.slice(cut)]){
  const root=new T.Group();root.name='Parkirani teretni niz'
  holder.traverse(m=>{
   if(!m.isMesh)return
   const q=new T.InstancedMesh(m.geometry,m.material,list.length)
   q.name='Parkirani teretni niz · '+m.name.split('| ')[1];q.castShadow=m.castShadow;q.receiveShadow=true
   list.forEach((p,j)=>{
    const [x,z]=world(p.u,p.v),[a,b]=world(p.u-4.4*cos(p.r),p.v-4.4*sin(p.r)),[c,d]=world(p.u+4.4*cos(p.r),p.v+4.4*sin(p.r))
    const ya=ground(a,b),yb=ground(c,d)
    o.position.set(x,(ya+yb)/2+.332,z)
    o.rotation.set(0,-angle+p.r+(j%3===1?Math.PI:0),(j%3===1?-1:1)*atan2(yb-ya,8.8),'YXZ');o.updateMatrix();q.setMatrixAt(j,o.matrix)
   })
   q.computeBoundingSphere();root.add(q);if(m.parent===W.close)near.push(q)
  })
  scene.add(root);groups.push(root)
 }
 return {wagons:groups,near,poses,bed}
}
