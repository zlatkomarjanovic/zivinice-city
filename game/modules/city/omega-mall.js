// The department store TC Omega with the Sinsay front, on map outline 198669889.
// Measures, sources and estimates are in omega.md, section TC Omega.
import {kit,place} from './school-kit.js'
import {clear} from './street-building.js'
import {addFixture} from './fixture-lights.js'
import {MALL,frame,BASE,TOP,hall,east,block,drum,lift,lean,frontAt,terrace,panel,drumLine,pillars,vestibule,solids,height,paved,cars} from './omega-mall-data.js'
import {omegaConnections} from './omega-connections.js'
import {surround,tidy} from './omega-mall-site.js'
export {prepareOmegaMall} from './omega-mall-data.js'
const {min,max,abs,round,hypot,cos,sin,PI}=Math
// Colours of the film (28 September 2024) and of the evening photograph against white frames.
const finishes={
 // Flat paint: the scan of painted metal has knots a metre wide that turned the sheets into planks.
 maroon:['paint',{color:0x593c39,roughness:.62}],faded:['paint',{color:0x6c4d49,roughness:.7}],maroonLow:['paint',{color:0x3f2a28,roughness:.7}],
 dark:['paint',{color:0x3f322e,roughness:.62}],darkLow:['paint',{color:0x2a211f,roughness:.7}],
 pale:['paint',{color:0xaba9a8,roughness:.5}],paleLow:['paint',{color:0x888684,roughness:.55}],worn:['paint',{color:0x958b86,roughness:.6}],
 panel:['paint',{color:0x1c1b1b,roughness:.6}],yellow:['plaster_painted',{color:'#e2c469'}],yellowLow:['plaster_painted',{color:'#d3b25a'}],
 cap:['metal_galvanized',{color:'#8f9294'}],capDark:['paint',{color:0x2f2a2a,roughness:.55}],trim:['metal_painted',{color:'#c9c6c4',roughness:.5}],
 plinth:['concrete_weathered',{color:'#8d8781'}],frame:['pvc_white',{color:0xdfe0de}],post:['paint',{color:0x2b2625,roughness:.55}],
 white:['plaster_white',{color:'#dededc'}],door:['paint',{color:0x5a2f26,roughness:.6}],louvre:['metal_painted',{color:'#4a322a'}],
 membrane:['concrete_weathered',{color:'#3f3f42'}],roofRib:['metal_painted',{color:'#4c3532',roughness:.65}],vent:['plaster_white',{color:'#d2d2cf'}],
 metal:['metal_galvanized',{color:'#a4a8aa'}],unit:['pvc_white',{color:0xd6d7d3}],hole:['paint',{color:0x17181a,roughness:1}],
 floor:['tile_porcelain',{color:'#b9b4ac'}],deck:['wood_planks',{color:'#7a5a42'}],wood:['wood_natural',{color:'#7b5233'}],
 cloth1:['fabric_awning',{color:'#2d2f36'}],cloth2:['fabric_awning',{color:'#c9b9a4'}],cloth3:['fabric_awning',{color:'#a54a4a'}],cloth4:['fabric_awning',{color:'#6d86a0'}],
 glass:['glass',{opacity:.3}],glassDark:['glass',{opacity:.62,color:0x3c4a52}],rail:['glass',{opacity:.3,color:0xa9bdc4}],canopy:['glass',{opacity:.62,roughness:.55,color:0xe6eaec}],
 slab:['concrete',{color:'#b3a898'}],asphalt:['asphalt_worn',{color:'#7b7874'}],lawn:['grass_lawn',{color:'#53602f'}],kerb:['curb_concrete',{color:'#a5a19a'}],
 line:['paint',{color:0xcfcdc4,roughness:.9}],pot:['paint',{color:0xd29a2b,roughness:.45}],soil:['earth',{}],pole:['paint',{color:0x4f352d,roughness:.6}],
 slat:['wood_planks',{color:'#4e3f36'}],flag:['fabric_awning',{color:'#d9ae2b'}],steel:['metal_galvanized',{color:'#a4a7a8'}],stone:['plaster_painted',{color:'#a08f80'}],
 parasol:['paint',{color:0xe9dfae,roughness:.85}],clipped:['paint',{color:0x35603d,roughness:1}],redbush:['paint',{color:0x57231f,roughness:1}]
}
// name: colour, colour of the light, strength by day, strength at night
const lights={
 shopWall:[0xe9e2d4,0xffe9c4,.16,.62],shopCeil:[0xf0eee8,0xfff1d8,.3,1.15],hallWall:[0xd9c48c,0xffd873,.05,.5],hallCeil:[0xe8d9a4,0xffdc7a,.08,.62],
 spot:[0xfff6df,0xffefc6,.35,3.2],letter:[0xf7f8fa,0xf2f7ff,.45,2.1],globe:[0xeeede6,0xffe7bd,0,1.5],flood:[0xe9ecee,0xfff0cc,0,3.4],stair:[0x7b8083,0xdfe8f2,0,.1]
}
function finishing({T,pbr}){
 const own=new Map(),lit=[]
 const get=key=>{
  if(own.has(key))return own.get(key)
  let m
  if(lights[key]){
   const [c,e,day,dark]=lights[key]
   m=new T.MeshStandardMaterial({color:c,roughness:.8,emissive:e,emissiveIntensity:day});m.name='tc omega '+key;m.userData.range=[day,dark];lit.push(m)
  }else{
   const [name,opts]=finishes[key];m=pbr?.get?.(name,opts)
   if(!m){m=new T.MeshStandardMaterial({color:opts.color??0x8b98a0,roughness:opts.roughness??.8});m.name=key;if(opts.opacity){m.transparent=true;m.opacity=opts.opacity}}
  }
  own.set(key,m);return m
 }
 get.night=v=>{for(const m of lit){const [a,b]=m.userData.range;m.emissiveIntensity=a+(b-a)*v}}
 get.lit=lit
 return get
}
// Heavy rounded strokes of the shop sign, one unit is the height of a small letter.
const curve=(x,y,a,b,from,to,n=9)=>Array.from({length:n+1},(_,i)=>{const t=(from+(to-from)*i/n)*PI/180;return [x+a*cos(t),y+b*sin(t)]})
const sign={
 s:[.82,[[...curve(.41,.68,.25,.19,28,255),...curve(.41,.31,.26,.19,75,-155)]]],
 i:[.3,[[[.15,0],[.15,.74]],[[.15,1.14],[.15,1.44]]]],
 n:[.84,[[[.15,0],[.15,1]],[[.15,.5],...curve(.42,.57,.27,.3,165,0),[.69,0]]]],
 a:[.88,[[[.72,1],[.72,0]],[...curve(.41,.5,.27,.35,0,360,16)]]],
 y:[.84,[[[.1,1],[.42,.14]],[[.76,1],[.36,-.3],[.24,-.42],[.05,-.42]]]]
}
export function omegaMall(city){
 const {T,D:map,scene}=city,at=(s,t)=>place(frame,s,t)
 const outline=map.blocks.find(b=>b[1]===MALL)?.[0]
 if(outline)clear(city,outline,{margin:1.3,above:.1,shell:true})
 tidy(city)
 const own={...city,ground:(x,z)=>city.ground(x,z)-BASE},K=kit(own,frame),shop=kit(own,frame),mat=finishing(city)
 const {poly,box,bar,tube,ball,fine,prism}=K
 const {w:W,e:E,low:LOW,glass:G}=hall
 // Point on a wall: u along it, h up, o in front of it.
 const north=t=>(u,h,o=0)=>[u,h,t-o],south=t=>(u,h,o=0)=>[u,h,t+o],west=s=>(u,h,o=0)=>[s-o,h,u],eastern=s=>(u,h,o=0)=>[s+o,h,u]
 const nh=lean/hypot(1,lean),nt=1/hypot(1,lean),front=(u,h,o=0)=>[u,h+o*nh,frontAt(h)-o*nt]
 const eastFront=(u,h,o=0)=>[u,h+o*nh,east.foot+(h-LOW)*lean-o*nt]
 const N=[0,0,-1],S=[0,0,1],Wo=[-1,0,0],Eo=[1,0,0],F=[0,nh,-nt]
 // Trapezoid sheet: broad raised strips with narrow grooves, 0.4 m apart as counted in the film.
 function sheet(P,out,u0,u1,lo,hi,colour,{pitch=.4,deep=.05,off=0}={}){
  const f=v=>typeof v==='function'?v:()=>v,a=f(lo),b=f(hi),n=max(1,round((u1-u0)/pitch)),w=(u1-u0)/n
  for(let i=0;i<n;i++){
   const u=u0+i*w,pair=typeof colour==='function'?colour(u+w/2,i):colour,p=[[0,0],[.3,0],[.38,deep],[.92,deep],[1,0]]
   for(let k=0;k<4;k++){
    const [x,d]=p[k],[X,e]=p[k+1],m=u+x*w,M=u+X*w
    if(b(m)-a(m)<.02&&b(M)-a(M)<.02)continue
    poly(pair[k===0?0:1],[P(m,a(m),d+off),P(M,a(M),e+off),P(M,b(M),e+off),P(m,b(m),d+off)],out)
   }
  }
 }
 const flat=(key,P,out,u0,u1,h0,h1,o=0,k=K)=>k.poly(key,[P(u0,h0,o),P(u1,h0,o),P(u1,h1,o),P(u0,h1,o)],out)
 const maroon=(u,i)=>['maroonLow',(i*i*7+i*3)%11<4?'faded':'maroon'],plain=['maroonLow','maroon'],dark=['darkLow','dark'],pale=['paleLow','pale'],mixed=['darkLow','worn'],black=['darkLow','panel']
 // Yellow wall with deep folds. centres: ridge lines, dir: side of the steep flank.
 function folds(P,out,u0,u1,centres,{h0=-1,h1=TOP,dir=1,deep=.36,high=TOP-.62,foot=.48,openings=[]}={}){
  const cuts=[u0,...openings.flatMap(q=>[q[0],q[1]]),u1].sort((a,b)=>a-b)
  for(let i=0;i<cuts.length-1;i++){
   const a=cuts[i],b=cuts[i+1];if(b-a<.01)continue
   const m=(a+b)/2;let y=h0
   for(const q of openings.filter(q=>q[0]<m&&q[1]>m).sort((a,b)=>a[2]-b[2])){flat('yellow',P,out,a,b,y,q[2]);y=q[3]}
   flat('yellow',P,out,a,b,y,h1)
  }
  flat('plinth',P,out,u0,u1,-1,.14,.02)
  for(const c of centres){
   // Slanted flank, narrow ridge, steep flank, chamfered at the head and at the foot.
   const q=[[c-dir*.4,0],[c-dir*.08,deep],[c+dir*.06,deep],[c+dir*.14,0]]
   for(let k=0;k<3;k++){
    const [u,d]=q[k],[U,e]=q[k+1],lo=d?foot:foot-.2,Lo=e?foot:foot-.2,hi=d?high:high+.24,Hi=e?high:high+.24
    poly('yellow',[P(u,lo,d),P(U,Lo,e),P(U,Hi,e),P(u,hi,d)],k===1?out:P(k===0?-dir:dir,0,0).map((v,j)=>(v-P(0,0,0)[j])*.8+out[j]*.6))
   }
   const up=[0,1,0].map((v,j)=>v+out[j]*.7),down=[0,-1,0].map((v,j)=>v+out[j]*.7)
   poly('yellow',[P(q[1][0],high,deep),P(q[2][0],high,deep),P(q[3][0],high+.24,0),P(q[0][0],high+.24,0)],up)
   poly('yellow',[P(q[1][0],foot,deep),P(q[2][0],foot,deep),P(q[3][0],foot-.2,0),P(q[0][0],foot-.2,0)],down)
  }
 }
 const pairs=(from,to)=>{const l=[];for(let c=from;c<to;c+=2.63)for(const d of [0,1.18])if(c+d<to)l.push(c+d);return l}
 // Metal cover of the parapet, slightly uneven as on the drone picture.
 const cover=(a,b,key='cap')=>{bar(key,a,b,.34,.07);bar('capDark',[a[0],a[1]-.09,a[2]],[b[0],b[1]-.09,b[2]],.28,.1)}

 // ---- south wall: folds in the west, corrugated sheet over plaster in the east ----
 const seam=12.1,door=[13.4,15.2,0,2.55]
 folds(south(0),S,0,seam,pairs(1.47,seam-.3),{openings:[]})
 for(const h of [[.3,1.2],[1.45,3]]){
  flat('hole',south(0),S,9.72,10.4,...h,.012)
  for(let y=h[0]+.05;y<h[1]-.04;y+=.09)fine(()=>poly('louvre',[south(0)(9.74,y,.05),south(0)(10.38,y,.05),south(0)(10.38,y+.07,.015),south(0)(9.74,y+.07,.015)],[0,.5,1]))
  box('louvre',9.66,h[0]-.05,0,9.72,h[1]+.05,.06);box('louvre',10.4,h[0]-.05,0,10.46,h[1]+.05,.06)
 }
 box('louvre',10.95,.05,0,11.72,1.95,.26,'n')
 fine(()=>{for(const s of [2.75,5.4,8,10.65])flat('hole',south(0),S,s-.008,s+.008,.2,TOP-.1,.004);tube('capDark',[[.62,.2,.045],[.62,TOP-.2,.045]],.02,6,false);for(const s of [5.9,8.1,9.1]){tube('capDark',[[s,3.1,0],[s,3.1,.3]],.03,6);ball('capDark',s,3.05,.33,.07,{n:8,m:5})}})
 {
  const F0=K.wall('yellowLow',[seam,0],[E,0],-1,3.05,[{u:door[0]-seam,U:door[1]-seam,y:door[2],Y:door[3]}],{skin:[[.12,'plinth']]}),q={u:door[0]-seam,U:door[1]-seam,y:door[2],Y:door[3]}
  K.ringFaces(F0,'yellowLow',[[q.u,q.y],[q.U,q.y],[q.U,q.Y],[q.u,q.Y]],0,-.16)
  const d=south(-.16);flat('door',d,S,door[0],door[1],0,door[3]);fine(()=>{for(const s of [door[0]+.05,14.3,door[1]-.05])flat('louvre',d,S,s-.02,s+.02,0,door[3],.01);for(let y=2.05;y<2.45;y+=.09)flat('louvre',d,S,door[0]+.12,door[1]-.12,y,y+.05,.012);box('capDark',14.22,1,-.13,14.27,1.2,-.09)})
  sheet(south(0),S,seam,E,3,TOP,plain,{off:.03})
  poly('maroonLow',[[seam,3,.08],[E,3,.08],[E,3,0],[seam,3,0]],[0,-1,0]);poly('yellow',[[seam,3,0],[seam,3,.08],[seam,TOP,.08],[seam,TOP,0]],Wo)
  fine(()=>{tube('capDark',[[14.3,3.2,.05],[14.3,3.3,.3]],.03,6);ball('capDark',14.3,3.26,.32,.09,{n:8,m:5})})
 }
 // ---- west wall of the south-west block with its folds, then the glazed stair tower ----
 folds(west(0),Wo,lift.s,0,[-1.2,-2.5,-3.8,-5.1,-6.4,-7.6],{dir:-1})
 flat('yellow',west(0),Wo,block.n,lift.s,-1,TOP)
 // ---- north wall of the block, in front of it the round tower ----
 flat('yellow',north(block.n),N,-.02,.7,-1,TOP);sheet(north(block.n),N,.7,drum.w+.1,LOW-.3,TOP,dark);sheet(north(block.n),N,drum.e-.1,W,LOW-.3,TOP,dark)
 for(const [a,b] of [[.7,drum.w+.05],[drum.e-.05,W]]){
  poly('darkLow',[[a,LOW-.3,block.n],[b,LOW-.3,block.n],[b,LOW-.3,block.n-.06],[a,LOW-.3,block.n-.06]],[0,-1,0])
  window_(north(block.n),N,a,b,.35,LOW-.3,{room:1.2,bars:max(0,round((b-a)/1.1)-1)});flat('plinth',north(block.n),N,a,b,-1,.35,.02)
 }
 {
  const mid=(drum.w+drum.e)/2,c=drum.tip+(drum.e-drum.w)/2,slit=.24,line=drumLine,p=[[drum.w,block.n],...line,[drum.e,block.n]]
  for(let i=0;i<p.length-1;i++){
   const [a,b]=p[i],[x,z]=p[i+1],m=[(a+x)/2-mid,(b+z)/2-c],out=i===0?Wo:i===p.length-2?Eo:[m[0],0,m[1]]
   const isSlit=abs((a+x)/2-mid)<.2
   if(!isSlit){poly('yellow',[[a,.5,b],[x,.5,z],[x,TOP-.05,z],[a,TOP-.05,b]],out)}
   else{
    poly('yellow',[[a,TOP-.55,b],[x,TOP-.55,z],[x,TOP-.05,z],[a,TOP-.05,b]],out)
   }
   poly('capDark',[[a,-1,b],[x,-1,z],[x,.5,z],[a,.5,b]],out)
  }
  // The two middle facets carry the tall slot: reveals, dark glass and cross bars.
  const zf=drum.tip,sl=line.filter(([s])=>abs(s-mid)<.4).map(q=>q[0]),a=min(...sl),b=max(...sl),zb=zf+.3
  const za=line.find(q=>q[0]===a)[1]
  for(const [s,o] of [[a,Eo],[b,Wo]])poly('yellowLow',[[s,.5,za],[s,.5,zb],[s,TOP-.55,zb],[s,TOP-.55,za]],o)
  poly('glassDark',[[a,.5,zb],[b,.5,zb],[b,TOP-.55,zb],[a,TOP-.55,zb]],N);poly('hole',[[a,.5,zb+.25],[b,.5,zb+.25],[b,TOP-.55,zb+.25],[a,TOP-.55,zb+.25]],N)
  for(let y=.5;y<TOP-.5;y+=1.32)box('post',a,y,zb-.04,b,y+.05,zb+.02,'s')
  for(const s of [a+.04,b-.04])box('post',s-.03,.5,zb-.05,s+.03,TOP-.55,zb+.02,'s')
  prism('capDark',[[drum.w-.05,block.n],...line.map(([s,t])=>[mid+(s-mid)*1.035,c+(t-c)*1.035]),[drum.e+.05,block.n]],TOP-.05,TOP+.06)
  void slit
 }
 // Glazed opening with a plain dark or lit room, for the small ground floor strips.
 function window_(P,out,u0,u1,h0,h1,{room=1,bars=1,key='hole',glass='glassDark',o=-.12}={}){
  flat(glass,P,out,u0,u1,h0,h1,o);flat(key,P,out,u0,u1,h0,h1,o-room)
  for(let i=0;i<=bars+1;i++){const u=u0+(u1-u0)*i/(bars+1),a=max(u0,u-.04),b=min(u1,u+.04),q=[P(a,h0,o-.03),P(b,h1,o+.05)];box('frame',min(q[0][0],q[1][0]),h0,min(q[0][2],q[1][2]),max(q[0][0],q[1][0]),h1,max(q[0][2],q[1][2]))}
  for(const h of [h0,h1-.07]){const q=[P(u0,h,o-.03),P(u1,h,o+.05)];box('frame',min(q[0][0],q[1][0]),h,min(q[0][2],q[1][2]),max(q[0][0],q[1][0]),h+.07,max(q[0][2],q[1][2]))}
 }
 // ---- west wall of the hall ----
 const Y=hall.yellow,slant=t=>min(TOP,LOW+(t-hall.foot)/lean)
 sheet(west(W),Wo,hall.foot,Y,LOW-.3,slant,maroon)
 // Pale cover strip along the leaning edge.
 bar('trim',[W-.03,LOW-.3,hall.foot],[W-.03,TOP,hall.head],.16,.12)
 poly('maroonLow',[[W-.05,LOW-.3,hall.foot],[W-.05,LOW-.3,Y],[W+.95,LOW-.3,Y],[W+.95,LOW-.3,hall.foot]],[0,-1,0])
 const upper=[-18.85,-17.95,10.35,11.95],service=[-18.82,-18,0,2.6]
 folds(west(W),Wo,Y,block.n,[-21.9,-19.7,-17.2,-15.1],{dir:-1,openings:[upper,service]})
 for(const [a,b,h,H,key] of [[...upper,'louvre'],[...service,'door']]){
  flat(key,west(W+.18),Wo,a,b,h,H);for(const [t,o] of [[a,S],[b,N]])poly('yellowLow',[[W,h,t],[W+.18,h,t],[W+.18,H,t],[W,H,t]],o)
  for(const [y,o] of [[h,[0,1,0]],[H,[0,-1,0]]])poly('yellowLow',[[W,y,a],[W+.18,y,a],[W+.18,y,b],[W,y,b]],o)
 }
 // Air conditioners on brackets: one double unit in the north, two beside it.
 for(const t of [-21.1,-18.35,-16.75])for(const h of [3.3,4.25]){
  box('unit',W-.62,h,t-.45,W-.26,h+.88,t+.45);tube('capDark',[[W-.635,h+.44,t],[W-.62,h+.44,t]],.34,16);tube('metal',[[W-.645,h+.44,t],[W-.63,h+.44,t]],.1,10)
  for(const k of [-.36,.36])box('metal',W-.66,h-.06,t+k-.02,W,h-.01,t+k+.02)
 }
 // ---- leaning front ----
 const lower=u=>u<9.73?u<8.42?dark:mixed:u<10.82?pale:u<11.97?dark:u<13.26?mixed:u<17.18?pale:mixed
 const M=9.65
 sheet(front,F,W,panel.w,LOW,M,lower);sheet(front,F,panel.e,E,LOW,M,pale)
 sheet(front,F,W,terrace.w,M,TOP,(u,i)=>u<8.4?dark:i%2?mixed:['darkLow','dark'],{off:.02});sheet(front,F,terrace.e,E,M,TOP,u=>u<33?dark:pale,{off:.02})
 sheet(front,F,terrace.w,terrace.e,terrace.head,TOP,dark,{off:.05})
 for(const [a,b] of [[W,terrace.w],[terrace.e,E]])bar('capDark',front(a,M,.05),front(b,M,.05),.05,.05)
 // Sign panel: dark sheet at the foot, a smooth black field above, raised by a hand.
 sheet(front,F,panel.w,panel.e,panel.low,4.9,black);flat('panel',front,F,panel.w,panel.e,4.9,M,.09)
 poly('panel',[front(panel.w,4.9,.09),front(panel.e,4.9,.09),front(panel.e,4.9,0),front(panel.w,4.9,0)],[0,-1,-.2])
 for(const [u,o] of [[panel.w,Wo],[panel.e,Eo]])poly('panel',[front(u,4.9,0),front(u,4.9,.09),front(u,M,.09),front(u,M,0)],o)
 for(const u of [panel.w,panel.e])bar('trim',front(u,LOW,.06),front(u,4.9,.06),.05,.05)
 poly('darkLow',[[W,LOW,hall.foot],[E,LOW,hall.foot],[E,LOW,G],[W,LOW,G]],[0,-1,0]);bar('capDark',[W-.05,LOW,hall.foot-.03],[E,LOW,hall.foot-.03],.08,.12)
 // Letters: 5.1 m wide, base 6.1 m above the ground, seen from the north.
 {
  const text='sinsay',size=1.02,gap=.09;let x=0
  const stroke=(line,u0)=>{
   const closed=hypot(line[0][0]-line.at(-1)[0],line[0][1]-line.at(-1)[1])<1e-6,n=closed?line.length-1:line.length,q=i=>line[closed?(i+n)%n:i]
   const side=(i,k)=>{const p=q(i),a=closed||i>0?q(i-1):null,b=closed||i<n-1?q(i+1):null,d=(m,o)=>{const l=hypot(o[0]-m[0],o[1]-m[1])||1;return [(o[0]-m[0])/l,(o[1]-m[1])/l]},u=a?d(a,p):d(p,b),v=b?d(p,b):u;let X=-(u[1]+v[1]),Z=u[0]+v[0];const l=hypot(X,Z)||1;X/=l;Z/=l;const m=min(1.9,1/max(.4,-X*u[1]+Z*u[0]));return [p[0]+X*k*m,p[1]+Z*k*m]}
   const P=([a,b],o)=>front(25.12-(u0+a)*size,6.1+b*size*.98,o),c=closed?n:n-1,w=.128
   for(let i=0;i<c;i++){
    const a=side(i,w),b=side(i+1,w),d=side(i+1,-w),e=side(i,-w),mid=[(a[0]+d[0])/2,(a[1]+d[1])/2]
    poly('letter',[P(a,.27),P(b,.27),P(d,.27),P(e,.27)],F)
    for(const [m,o] of [[a,b],[e,d]]){const g=[(m[0]+o[0])/2-mid[0],(m[1]+o[1])/2-mid[1]];poly('letter',[P(m,.27),P(o,.27),P(o,.13),P(m,.13)],[-g[0],g[1],0])}
    if(!closed&&i===0)poly('letter',[P(a,.27),P(e,.27),P(e,.13),P(a,.13)],[(q(1)[0]-q(0)[0]),q(0)[1]-q(1)[1],0])
    if(!closed&&i===c-1)poly('letter',[P(b,.27),P(d,.27),P(d,.13),P(b,.13)],[-(q(c)[0]-q(c-1)[0]),q(c)[1]-q(c-1)[1],0])
   }
  }
  for(const ch of text){const [w,lines]=sign[ch];for(const l of lines)stroke(l,x);x+=w+gap}
  const [lx,lz]=at(22.6,frontAt(6.5)-1.4);addFixture(scene,{x:lx,y:BASE+6.6,z:lz},0xf4f4f6,6,1.4)
 }
 // ---- terrace in the front ----
 {
  const {w,e,floor:f,head:h,back:b}=terrace,edge=frontAt(f),top=frontAt(h)
  poly('deck',[[w,f,edge],[e,f,edge],[e,f,b],[w,f,b]],[0,1,0]);poly('hallCeil',[[w,h,top],[e,h,top],[e,h,b],[w,h,b]],[0,-1,0])
  poly('dark',[[w,h,top-.05],[e,h,top-.05],[e,h+.02,top+.3],[w,h+.02,top+.3]],[0,-1,0])
  for(const [s,o] of [[w,Eo],[e,Wo]]){poly('hallWall',[[s,f,edge],[s,f,b],[s,h,b],[s,h,top]],o);poly('hallWall',[[s,f,b],[s,f,b+3.2],[s,h,b+3.2],[s,h,b]],o)}
  // Glazed wall of the café behind the tables, a warm room behind it.
  flat('glass',north(b),N,w,e,f,h);flat('hallWall',north(b+3.2),N,w,e,f,h);poly('hallCeil',[[w,h,b],[e,h,b],[e,h,b+3.2],[w,h,b+3.2]],[0,-1,0]);poly('floor',[[w,f,b],[e,f,b],[e,f,b+3.2],[w,f,b+3.2]],[0,1,0])
  for(let i=0;i<=9;i++){const s=w+(e-w)*i/9;box('post',s-.04,f,b-.06,s+.04,h,b+.04)}
  box('wood',16,f,b+2.1,24,f+1.1,b+2.7);fine(()=>{for(const y of [1.6,2.1,2.6])box('wood',16.4,f+y,b+2.95,23.6,f+y+.04,b+3.2)})
  for(let i=0;i<14;i++){const s=w+(e-w)*(i+.5)/14;poly('rail',[[s-.65,f+.04,edge-.02],[s+.65,f+.04,edge-.02],[s+.65,f+1.08,edge-.02],[s-.65,f+1.08,edge-.02]],N);poly('rail',[[s-.65,f+.04,edge-.02],[s+.65,f+.04,edge-.02],[s+.65,f+1.08,edge-.02],[s-.65,f+1.08,edge-.02]],S)}
  box('capDark',w,f-.12,edge-.08,e,f+.05,edge+.06);fine(()=>box('metal',w,f+1.08,edge-.035,e,f+1.11,edge+.005))
  for(const s of [17.2,23.4,29.6])tube('metal',[[s,f,edge+1.05],[s,h,edge+1.05]],.06,10,false)
  // Recessed round ceiling lights in three rows, as in the evening photograph.
  for(let i=0;i<9;i++)for(const [j,t] of [top+1,top+2.6,top+4].entries()){const s=w+1+(e-w-2)*(i+(j%2?.5:0)+.1)/9;if(s<e-.4)tube('spot',[[s,h-.03,t],[s,h+.02,t]],.11,10)}
  fine(()=>{for(let i=0;i<8;i++)for(const t of [edge+1.2,edge+3.1]){
   const s=w+1.3+(e-w-2.6)*i/7+(t>edge+2?.6:0);if(s>e-.9)continue
   box('white',s-.4,f+.72,t-.4,s+.4,f+.75,t+.4);box('metal',s-.03,f,t-.03,s+.03,f+.72,t+.03)
   for(const [a,c] of [[-.68,0],[.68,0],[0,-.68],[0,.68]]){box('cloth2',s+a-.2,f+.42,t+c-.2,s+a+.2,f+.47,t+c+.2);box('cloth2',s+a-(a<0?.2:c?.2:-.16),f+.47,t+c-(c<0?.2:a?.2:-.16),s+a+(a>0?.2:c?.2:-.16),f+.86,t+c+(c>0?.2:a?.2:-.16));for(const x of [-.17,.17])for(const z of [-.17,.17])box('post',s+a+x-.012,f,t+c+z-.012,s+a+x+.012,f+.42,t+c+z+.012)}
  }})
  for(const s of [16.5,22.3,28.1]){const [x,z]=at(s,-36.2);addFixture(scene,{x,y:BASE+h-.5,z},0xffd98a,9,7)}
 }
 // ---- shops of the ground floor: glass on the north and west, furnished depth behind ----
 {
  const back=-33.4,inner=13.2,H=LOW-.06,g0=.32,wGlass=W+.9
  const room=(key,pts,o)=>shop.poly(key,pts,o)
  room('floor',[[wGlass,.03,G],[E-.2,.03,G],[E-.2,.03,back],[wGlass,.03,back]],[0,1,0]);room('floor',[[wGlass,.03,back],[inner,.03,back],[inner,.03,Y],[wGlass,.03,Y]],[0,1,0])
  room('shopCeil',[[wGlass,H,G],[E-.2,H,G],[E-.2,H,back],[wGlass,H,back]],[0,-1,0]);room('shopCeil',[[wGlass,H,back],[inner,H,back],[inner,H,Y],[wGlass,H,Y]],[0,-1,0])
  room('shopWall',[[inner,0,back],[E-.2,0,back],[E-.2,H,back],[inner,H,back]],N);room('shopWall',[[inner,0,back],[inner,0,Y],[inner,H,Y],[inner,H,back]],Wo)
  room('shopWall',[[E-.2,0,G],[E-.2,0,back],[E-.2,H,back],[E-.2,H,G]],Wo);room('shopWall',[[wGlass,0,Y],[inner,0,Y],[inner,H,Y],[wGlass,H,Y]],N)
  // Panes with white frames, ventilation strips above, a pale panel below.
  const run=(P,out,u0,u1,n)=>{
   shop.poly('glass',[P(u0,g0,0),P(u1,g0,0),P(u1,2.82,0),P(u0,2.82,0)],out);flat('white',P,out,u0,u1,-1,g0,.03);poly('white',[P(u0,g0,.03),P(u1,g0,.03),P(u1,g0,-.05),P(u0,g0,-.05)],[0,1,0])
   const b=(a,c,h,k,o=.05)=>{const q=P(a,h,o),r=P(c,k,-.05);box('frame',min(q[0],r[0]),h,min(q[2],r[2]),max(q[0],r[0]),k,max(q[2],r[2]))}
   for(let i=0;i<=n;i++){const u=u0+(u1-u0)*i/n;b(max(u0,u-.045),min(u1,u+.045),g0,H)}
   b(u0,u1,g0,g0+.07);b(u0,u1,2.8,2.88);flat('hole',P,out,u0,u1,2.88,LOW,-.04)
   for(const h of [2.93,3.07,3.21])poly('frame',[P(u0,h,.03),P(u1,h,.03),P(u1,h+.1,-.02),P(u0,h+.1,-.02)],out.map((v,j)=>v+(j===1?.4:0)))
  }
  const Pn=north(G),Pw=west(wGlass)
  run(Pn,N,8.4,16,4);run(Pn,N,16.9,20.2,2);run(Pn,N,25.6,32.6,4);run(Pn,N,33.5,E,1);run(Pw,Wo,G,-31.6,4)
  // Second shop with white piers and rolled blinds, then the café below the awning.
  run(Pw,Wo,-30.9,-27.2,2);run(Pw,Wo,-26.5,Y,2);for(const [a,b] of [[-31.6,-30.9],[-27.2,-26.5]])box('white',wGlass-.12,-1,a,wGlass+.3,LOW-.3,b)
  flat('white',west(W+.86),Wo,G,Y,LOW-.34,LOW-.02)
  // The set-back shop front ends against the yellow block.
  flat('yellow',north(Y-.02),N,W-.06,W+.94,-1,LOW);flat('plinth',north(Y-.02),N,W-.06,W+.94,-1,.2,.02)
  for(const p of pillars)prism('post',p,-1,LOW,{top:false})
  // Vestibule with automatic doors.
  const [v0,,v1]=vestibule,vz=v0[1],vh=2.65
  shop.poly('glass',[[v0[0],.1,vz],[v1[0],.1,vz],[v1[0],vh,vz],[v0[0],vh,vz]],N);for(const [s,o] of [[v0[0],Wo],[v1[0],Eo]])shop.poly('glass',[[s,.1,vz],[s,.1,G],[s,vh,G],[s,vh,vz]],o)
  for(const s of [v0[0],21.6,22.9,24.2,v1[0]])box('frame',s-.05,0,vz-.05,s+.05,vh,vz+.05);for(const s of [v0[0],v1[0]])box('frame',s-.04,0,G-.1,s+.04,vh,G)
  box('frame',v0[0]-.08,vh,vz-.08,v1[0]+.08,vh+.16,G);for(const [a,b] of [[v0[0],21.6],[24.2,v1[0]]])box('frame',a,0,vz-.03,b,.12,vz+.03);box('frame',21.6,2.2,vz-.04,24.2,2.28,vz+.04)
  flat('shopWall',north(G),N,v0[0],v1[0],vh,H,-.02);poly('floor',[[v0[0],.04,vz],[v1[0],.04,vz],[v1[0],.04,G],[v0[0],.04,G]],[0,1,0]);poly('shopCeil',[[v0[0],vh-.01,vz],[v1[0],vh-.01,vz],[v1[0],vh-.01,G],[v0[0],vh-.01,G]],[0,-1,0])
  // Ceiling lights, rails with clothes, tables and a counter.
  for(let s=10;s<34;s+=2.4)for(const t of [-38.4,-36.2,-34.4])shop.poly('spot',[[s-.5,H-.015,t-.1],[s+.5,H-.015,t-.1],[s+.5,H-.015,t+.1],[s-.5,H-.015,t+.1]],[0,-1,0])
  for(let t=-32;t<-23;t+=2.2)shop.poly('spot',[[10.4,H-.015,t-.5],[10.6,H-.015,t-.5],[10.6,H-.015,t+.5],[10.4,H-.015,t+.5]],[0,-1,0])
  shop.fine(()=>{
   let n=0
   const rail=(s,t,turn)=>{
    const q=(a,b)=>turn?[s+b,t+a]:[s+a,t+b],B=(key,a,h,b,c,k,d)=>{const m=q(a,b),r=q(c,d);shop.box(key,min(m[0],r[0]),h,min(m[1],r[1]),max(m[0],r[0]),k,max(m[1],r[1]),'b')}
    for(const a of [-.7,.7])B('metal',a-.02,.03,-.02,a+.02,1.42,.02);B('metal',-.72,1.4,-.02,.72,1.44,.02)
    for(let i=0;i<9;i++){const k='cloth'+(1+(n*7+i*i)%4),x=-.62+i*.15;B(k,x,.55+.12*((n+i)%3),-.21,x+.1,1.38,.21)};n++
   }
   for(let s=9.8;s<34.5;s+=1.95)for(const t of [-38.7,-37.1,-35.4])if(!(s>19.6&&s<26&&t<-36.5)&&!((s*10+t*3)%5<1))rail(s,t,(round(s*3)%2)>0)
   for(let t=-31.5;t<-23;t+=1.8)rail(11.3,t,true)
   for(let s=14;s<34;s+=3.2)shop.box('white',s-1.4,.4,back-.42,s+1.4,2.4,back-.02,'s')
   for(const [s,t] of [[14.6,-39.2],[18.6,-39.2],[28,-39.2],[30.5,-39.2],[12,-39.2]]){shop.box('white',s-.7,.03,t-.3,s+.7,.45,t+.3,'b');shop.ball('white',s,1.92,t,.12,{n:8,m:6});shop.box('cloth'+(1+round(s)%4),s-.2,.95,t-.11,s+.2,1.72,t+.11);shop.box('cloth1',s-.15,.45,t-.09,s+.15,.95,t+.09)}
  })
  for(const [s,t] of [[12,-37.5],[18.5,-37.5],[29,-37.5],[33.8,-37.5],[10.6,-28]]){const [x,z]=at(s,t);addFixture(scene,{x,y:BASE+2.9,z},0xffebc8,7.5,4)}
  for(const s of [12.2,22.9,29.5]){const [x,z]=at(s,-42.3);addFixture(scene,{x,y:BASE+2.6,z},0xffe7c2,6,2.4)}
 }
 // Curved translucent canopy over the entrance, hung from the front.
 {
  const a=18.9,b=28.6,n=9,line=Array.from({length:n+1},(_,i)=>{const k=i/n;return [hall.foot-2.7*k,3.42-.95*(1-Math.sqrt(1-.93*k*k))]})
  for(let i=0;i<n;i++){const [t,h]=line[i],[z,y]=line[i+1];for(const o of [1,-1])poly('canopy',[[a,h,t],[b,h,t],[b,y,z],[a,y,z]],[0,o,-.3*o])}
  for(let k=0;k<=7;k++){const s=a+(b-a)*k/7;for(let i=0;i<n;i++)bar('frame',[s,line[i][1]-.03,line[i][0]],[s,line[i+1][1]-.03,line[i+1][0]],.045,.05,false)}
  bar('frame',[a,line.at(-1)[1],line.at(-1)[0]],[b,line.at(-1)[1],line.at(-1)[0]],.09,.1);bar('frame',[a,3.4,hall.foot-.05],[b,3.4,hall.foot-.05],.08,.1)
  for(const s of [a+.15,b-.15])tube('frame',[[s,0,line.at(-1)[0]+.1],[s,line.at(-1)[1],line.at(-1)[0]+.1]],.05,8,false)
 }
 // Two cream parasols of the café hang from one mast between them, film of 28 September 2024.
 {
  const s0=1.95,s1=7.2,ms=(s0+s1)/2,mt=-34.9,edge=2.52,top=3.5
  for(const k of [-1,1]){
   const t0=mt+k*.06,t1=mt+k*5.5,c=[ms,top,(t0+t1)/2],ring=[[s0,edge,min(t0,t1)],[s1,edge,min(t0,t1)],[s1,edge,max(t0,t1)],[s0,edge,max(t0,t1)]]
   for(let i=0;i<4;i++){
    const a=ring[i],b=ring[(i+1)%4],m=[(a[0]+b[0])/2-c[0],0,(a[2]+b[2])/2-c[2]],l=hypot(m[0],m[2]),low=q=>[q[0],q[1]-.2,q[2]]
    for(const o of [1,-1]){poly('parasol',[a,b,c],[m[0]/l*.35*o,o,m[2]/l*.35*o]);poly('parasol',[a,b,low(b),low(a)],[m[0]/l*o,0,m[2]/l*o])}
    fine(()=>bar('unit',[a[0]*.98+c[0]*.02,a[1]-.02,a[2]*.98+c[2]*.02],[c[0],c[1]-.05,c[2]],.035,.05,false))
   }
   bar('unit',[ms,edge+.3,mt],[ms,top+.22,c[2]],.09,.12,false);bar('unit',[ms,top+.32,mt],[ms,top+.24,c[2]],.05,.05,false);tube('unit',[[ms,top-.05,c[2]],[ms,top+.27,c[2]]],.05,8)
   tube('spot',[[ms,edge+.52,c[2]],[ms,edge+.56,c[2]]],.12,12);const [x,z]=at(ms,c[2]);addFixture(scene,{x,y:BASE+2.6,z},0xffd9a0,7,3)
  }
  box('unit',ms-.07,-.2,mt-.07,ms+.07,top+.36,mt+.07);box('plinth',ms-.42,-.2,mt-.42,ms+.42,.27,mt+.42)
 }
 // ---- glazed stair tower ----
 {
  const {w,n,s,top}=lift,e=-.02,first=5.32,pitch=1.09,q=(P,out,u0,u1,side)=>{
   for(let i=0;i<8;i++){const y=first+i*pitch;flat('glassDark',P,out,u0+.16,u1-.16,y,y+pitch-.24,-.05)}
   for(let i=0;i<=8;i++){const y=first+i*pitch-.24;const a=P(u0,y,0),b=P(u1,y+.24,-.12);box('frame',min(a[0],b[0]),y,min(a[2],b[2]),max(a[0],b[0]),y+(i===8?top-y:.24),max(a[2],b[2]))}
   for(const u of [u0,u1-.17]){const a=P(u,0,.01),b=P(u+.17,0,-.14);box('frame',min(a[0],b[0]),0,min(a[2],b[2]),max(a[0],b[0]),top,max(a[2],b[2]))}
   if(side)flat('white',P,out,u0,u1,0,first-.2,-.03)
  }
  q(south(s),S,w,e,true);q(west(w),Wo,n,s,true);q(north(n),N,w,e,false)
  // Ground floor entrance in the north.
  flat('glass',north(n),N,w+.2,e-.2,.1,2.5,-.06);flat('white',north(n),N,w,e,2.5,first-.2,-.03);box('frame',(w+e)/2-.04,0,n,(w+e)/2+.04,2.5,n+.08)
  // Flights and landings behind the glass, back wall against the house.
  for(let i=0;i<9;i++){const y=1.6+i*1.45,a=i%2?n+1:s-1,b=i%2?s-1:n+1;bar('stair',[(i%2?w+.75:e-.7),y-.72,a],[(i%2?w+.75:e-.7),y+.72,b],1.05,.16);box('stair',w+.15,y+.66,(i%2?s-1.05:n+.15),e,y+.8,(i%2?s-.12:n+1.1))}
  flat('stair',west(-.03),Wo,n,s,0,top,0)
  prism('white',[[w-.42,n-.35],[e+.35,n-.35],[e+.35,s+.4],[w-.42,s+.4]],top,top+.16,{bottom:true});for(const t of [n+1.1,s-1.1]){tube('spot',[[w+1.2,top-.12,t],[w+1.2,top-.06,t]],.14,10)}
  const [x,z]=at(-1.2,-10.3);addFixture(scene,{x,y:BASE+8,z},0xe8f0ff,6,.9)
 }
 // ---- east side: lower volume, gap and delivery gate ----
 sheet(eastFront,F,E,east.e,LOW,east.top,dark);flat('yellowLow',north(east.foot),N,E,east.e,-1,LOW,-1);flat('plinth',north(east.foot),N,E,east.e,-1,.2,-.98);poly('darkLow',[[E,LOW,east.foot],[east.e,LOW,east.foot],[east.e,LOW,east.foot+1],[E,LOW,east.foot+1]],[0,-1,0])
 const slantE=t=>min(east.top,LOW+(t-east.foot)/lean)
 sheet(eastern(east.e),Eo,east.foot,east.s,LOW-.3,slantE,dark);sheet(south(east.s),S,E,east.e,LOW-.3,east.top,dark);sheet(eastern(E),Eo,east.s,0,LOW-.3,TOP,plain);sheet(eastern(E),Eo,hall.foot,east.foot+2.3,LOW,slant,dark)
 {
  const wall=(a,b,holes=[])=>{const f=K.wall('yellowLow',a,b,-1,LOW-.28,holes,{skin:[[.15,'plinth']]});for(const q of holes){K.ringFaces(f,'yellowLow',[[q.u,q.y],[q.U,q.y],[q.U,q.Y],[q.u,q.Y]],0,-.2);poly(q.key,[f.W(q.u,q.y,-.2),f.W(q.U,q.y,-.2),f.W(q.U,q.Y,-.2),f.W(q.u,q.Y,-.2)],f.out);for(let i=1;i<6&&q.key==='metal';i++){const y=q.y+(q.Y-q.y)*i/6;poly('capDark',[f.W(q.u,y,-.19),f.W(q.U,y,-.19),f.W(q.U,y+.025,-.19),f.W(q.u,y+.025,-.19)],f.out)}}return f}
  wall([E,0],[E,east.s],[{u:4,U:7.4,y:.05,Y:3,key:'metal'},{u:9.6,U:10.6,y:.05,Y:2.2,key:'door'}])
  wall([E,east.s],[east.e,east.s],[{u:2.2,U:3.4,y:.05,Y:2.25,key:'door'}]);wall([east.e,east.s],[east.e,east.foot+1]);wall([E,east.foot+1],[E,G])
  box('capDark',E,3.02,-7.7,E+1.5,3.12,-3.7)
  const [x,z]=at(E+.8,-5.7);addFixture(scene,{x,y:BASE+2.9,z},0xffe0b0,7,3);tube('spot',[[E+.75,2.97,-5.7],[E+.75,3.01,-5.7]],.12,10)
 }
 // ---- roofs ----
 {
  const low=13.05,step=-24.2,mid=[[W+.25,step],[E-.25,step],[E-.25,-.25],[.25,-.25],[.25,block.n+.25],[W+.25,block.n+.25]]
  prism('membrane',mid,low-.2,low);K.sheet('roofRib',[[W,TOP-.02,hall.head],[E,TOP-.02,hall.head],[E,TOP+.02,step],[W,TOP+.02,step]],{rib:'dark',pitch:.8,high:.05,thick:.04})
  sheet(south(step),S,W+.05,E,low,TOP,dark,{deep:.03})
  poly('membrane',[[E,east.top-.05,east.head],[east.e,east.top-.05,east.head],[east.e,east.top-.05,east.s],[E,east.top-.05,east.s]],[0,1,0]);sheet(eastern(E),Eo,east.head,east.s,east.top-.1,TOP,dark,{deep:.03})
  // Inner sides of the parapets.
  flat('membrane',north(-.25),N,.25,E,low,TOP);flat('membrane',eastern(.25),Eo,block.n,0,low,TOP);flat('membrane',west(E-.25),Wo,step,0,low,TOP);flat('membrane',south(block.n+.25),S,.25,W+.25,low,TOP);flat('membrane',eastern(W+.25),Eo,step,block.n+.25,low,TOP)
  cover([0,TOP+.04,-.12],[E,TOP+.04,-.12]);cover([.12,TOP+.04,0],[.12,TOP+.04,block.n]);cover([0,TOP+.04,block.n+.12],[W,TOP+.04,block.n+.12]);cover([W+.12,TOP+.04,block.n],[W+.12,TOP+.04,hall.head]);cover([E-.12,TOP+.04,0],[E-.12,TOP+.04,hall.head]);bar('capDark',[W-.06,TOP+.02,hall.head-.06],[E,TOP+.02,hall.head-.06],.22,.14)
  cover([E,east.top+.03,east.head],[east.e,east.top+.03,east.head],'capDark');cover([east.e-.1,east.top+.03,east.head],[east.e-.1,east.top+.03,east.s],'capDark');cover([E,east.top+.03,east.s-.1],[east.e,east.top+.03,east.s-.1],'capDark')
  // Raised box, roof cab, chimney, vents (drone picture; heights of the box from the film).
  for(const [P,out,a,b] of [[west(9.8),Wo,-20.2,-16.4],[eastern(13.4),Eo,-20.2,-16.4],[north(-20.2),N,9.8,13.4],[south(-16.4),S,9.8,13.4]])sheet(P,out,a,b,low,15.9,dark);prism('capDark',[[9.7,-20.3],[13.5,-20.3],[13.5,-16.3],[9.7,-16.3]],15.9,16)
  box('white',17.2,low,step,20.8,15.1,step+2.6,'n');box('capDark',17,15.1,step-.3,23.5,15.24,step+2.9);box('hole',17.4,low+.1,step+2.6,18.3,low+2,step+2.62)
  box('membrane',3.1,low,-4.8,4.5,14.9,-3.6);box('vent',3,14.9,-4.9,4.6,15.2,-3.5);box('metal',1.7,low,-4.6,2.7,low+1.1,-3.7)
  for(const [s,t,h] of [[6,-6,1],[8.6,-9,.7],[12,-4,1.2],[18,-8,.8],[22.4,-12,.7],[27,-6,1],[30.5,-15,.8],[14.6,-13,.7],[25,-19,.9]]){tube('vent',[[s,low,t],[s,low+h,t]],.09,8,false);tube('vent',[[s,low+h,t],[s,low+h+.09,t]],.17,8)}
  for(const [s,t] of [[15,-18.6],[19.5,-16],[26,-10]]){box('unit',s,low,t,s+1.3,low+1.1,t+.8);tube('capDark',[[s+.65,low+1.1,t+.4],[s+.65,low+1.12,t+.4]],.3,12)}
 }
 // ---- flood lamps on the roof edge ----
 const flood=(s,t,dx,dz,h=TOP+.1,power=5.5)=>{
  const a=[s+dx*.75,h+.42,t+dz*.75];tube('capDark',[[s,h,t],[s,h+.35,t],a],.03,6);const l=[a[0]+dx*.16,a[1]-.1,a[2]+dz*.16]
  bar('capDark',[a[0]-dz*.2,a[1],a[2]-dx*.2],[a[0]+dz*.2,a[1],a[2]+dx*.2],.2,.22);bar('flood',[l[0]-dz*.18,l[1],l[2]-dx*.18],[l[0]+dz*.18,l[1],l[2]+dx*.18],.12,.18)
  const [x,z]=at(s+dx*2,t+dz*2);addFixture(scene,{x,y:BASE+h-.6,z},0xffe9bd,15,power)
 }
 flood(10,hall.head,0,-1);flood(34,hall.head,0,-1);flood(W,-37.6,-1,0);flood(W,-23,-1,0);flood(3.47,drum.tip,0,-1);flood(0,-13.6,-1,0,TOP+.1,4);flood(0,-3.2,-1,0,TOP+.1,4)
 // ---- printed signs: one picture for all of them ----
 const signs=posters(T,mat)
 const card=(cell,P,u0,u1,h0,h1,o=.02)=>signs.add(cell,[P(u0,h0,o),P(u1,h0,o),P(u1,h1,o),P(u0,h1,o)])
 card('suppleman',south(lift.s),lift.w+.14,-.46,4.32,5.02,.0);card('preventiva',south(lift.s),lift.w+.14,-.46,3.36,4.2,.0);card('monogram',south(lift.s),lift.w+.14,-.46,.12,3.26,.0)
 card('monogram',west(lift.w),lift.n+.2,lift.n+2.1,.12,3.22,.0);card('suppleman',west(lift.w),lift.n+.2,lift.n+3,3.9,4.95,.0)
 // North and west faces are read from outside, so u runs the other way on the north side.
 const flip=P=>(u,h,o)=>P(-u,h,o)
 for(const s of [13.15,19.38,28.22])card('sale',flip(north(G)),-s-.6,-s+.6,.75,2.25,.05)
 card('sale',flip(north(vestibule[0][1])),-24.8,-24.2,1.1,1.9,.06);card('omega',west(W+.86),-35.6,-32.6,LOW-.33,LOW-.03,.02);card('shop',west(W+.86),-30.6,-27.4,LOW-.33,LOW-.03,.02)
 // ---- collision, groups, night ----
 for(const p of solids)map.blocks.push([p.map(q=>at(...q)),0])
 const far=new T.Group(),near=new T.Group(),props=new T.Group();far.name='TC Omega';near.name='TC Omega · detalji';props.name='TC Omega · oprema'
 surround(city,K,{far:props})
 let triangles=K.finish(far,near,mat,'TC Omega')
 triangles+=shop.finish(far,near,mat,'TC Omega unutra')
 const printed=signs.mesh(at);if(printed)far.add(printed)
 for(const group of [far,near]){
  group.userData.street=true
  group.traverse(m=>{if(!m.isMesh)return;m.geometry.translate(0,BASE,0);m.geometry.computeBoundingSphere();m.userData.street=true
   if(/glass|rail|canopy|hole|spot|flood|globe|line|shopCeil|shopWall|hallCeil/.test(m.name))m.castShadow=false})
  scene.add(group)
 }
 scene.add(props)
 const links=omegaConnections(city,mat)
 const [cx,cz]=at(20,-22);let last=-1
 function tick(p,night=0){
  links.tick(p)
  near.visible=hypot(p.x-cx,p.z-cz)<95&&(p.y===undefined||abs(p.y-BASE)<70)
  if(abs(night-last)>.01||night!==last&&(night===0||night===1)){last=night;mat.night(night);signs.night(night)}
 }
 tick({x:cx,z:cz},0)
 return {group:far,detail:near,props,tick,links,height:(x,z)=>links.height(x,z)??height(x,z),paved:(x,z)=>links.height(x,z)!=null||paved(x,z),cars,triangles:triangles+links.triangles,view:[...at(-2.75,-60.5),2.2985,.2]}
}
// Texts of the shops drawn once into one canvas, no picture files.
function posters(T){
 const cells={suppleman:[0,0,512,192],preventiva:[0,192,512,192],monogram:[512,0,512,1024],sale:[0,384,256,320],omega:[0,704,512,64],shop:[0,768,512,64]},p=[],u=[],n=[]
 let m=null
 const add=(cell,q)=>{
  const [x,y,w,h]=cells[cell],a=x/1024+.001,b=(x+w)/1024-.001,c=1-(y+h)/1024+.001,d=1-y/1024-.001,uv=[[a,c],[b,c],[b,d],[a,d]]
  for(const i of [0,1,2,0,2,3]){p.push(q[i]);u.push(...uv[i])}
  const e=q[1].map((v,k)=>v-q[0][k]),f=q[3].map((v,k)=>v-q[0][k]),r=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],l=hypot(...r)||1
  for(let i=0;i<6;i++)n.push([r[0]/l,r[1]/l,r[2]/l])
 }
 function draw(){
  const c=document.createElement('canvas');c.width=c.height=1024
  const g=c.getContext('2d');if(!g?.fillText||!g.beginPath)return c
  const rect=(k,x,y,w,h)=>{g.fillStyle=k;g.fillRect(x,y,w,h)},text=(s,x,y,font,k='#fff')=>{g.fillStyle=k;g.font=font;g.fillText(s,x,y)}
  g.textAlign='center';g.textBaseline='middle'
  rect('#17171a',0,0,512,192);g.fillStyle='#e8c31c';g.beginPath();g.moveTo(70,40);g.lineTo(26,104);g.lineTo(62,100);g.lineTo(36,150);g.lineTo(104,82);g.lineTo(66,86);g.closePath();g.fill();text('SUPPLEMAN',306,92,'italic 900 56px Arial');rect('#e8c31c',120,140,150,12)
  rect('#dedfdd',0,192,512,192);text('STOMATOLOŠKA ORDINACIJA',256,222,'22px Arial','#55595b');text('PREVENTIVA',270,284,'500 58px Arial','#3b4346');g.strokeStyle='#6f7c80';g.lineWidth=5;g.strokeRect(36,262,40,40);text('1. SPRAT',256,344,'26px Arial','#55595b')
  rect('#25383a',512,0,512,1024);g.strokeStyle='#e9e6da';g.lineWidth=8;g.beginPath();g.arc(768,150,66,0,7);g.stroke();for(const [x,y] of [[768,122],[768,178],[740,150],[796,150]]){g.save();g.translate(x,y);g.rotate(.785);rect('#e9e6da',-13,-13,26,26);g.restore()}
  text('MONOGRAM',768,282,'bold 64px Georgia','#efece2');text('CAFFE & RESTAURANT',768,338,'28px Georgia','#d8d4c4');text('Dobrodošli',768,424,'italic 64px Georgia','#efece2')
  // A laid table in plain colours below the greeting.
  for(const [x,y,a,b,k] of [[768,800,246,170,'#c9b48a'],[768,800,190,126,'#efe9dc'],[700,770,70,46,'#7d9a3f'],[820,760,80,44,'#b5442e'],[760,840,96,40,'#d59a3a'],[860,840,46,34,'#5d7f33'],[655,850,40,30,'#c2452f'],[790,800,40,26,'#e9d9a0']]){g.fillStyle=k;g.beginPath();g.ellipse(x,y,a,b,0,0,7);g.fill()}
  rect('#c51f2a',0,384,256,320);text('SNIŽENJE',128,500,'900 44px Arial');text('sinsay',128,580,'bold 40px Arial');rect('#fff',40,530,176,5)
  rect('#dedfdd',0,704,512,64);text('Robna kuća OMEGA',256,738,'bold 42px Arial','#6a3a2c');rect('#dedfdd',0,768,512,64);text('CAFFE MONOGRAM',256,802,'bold 40px Arial','#25383a')
  return c
 }
 return {add,night(v){if(m)m.emissiveIntensity=.55*v},mesh(at){
  if(!p.length)return null
  const g=new T.BufferGeometry(),q=[],w=[]
  p.forEach(([s,h,t],i)=>{const [x,z]=at(s,t);q.push(x,h,z);const [a,b,c]=n[i];w.push(a*frame.c+c*frame.s,b,-a*frame.s+c*frame.c)})
  g.setAttribute('position',new T.Float32BufferAttribute(q,3));g.setAttribute('normal',new T.Float32BufferAttribute(w,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2))
  const map=new T.CanvasTexture(draw());map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  m=new T.MeshStandardMaterial({map,emissive:0xffffff,emissiveMap:map,emissiveIntensity:0,roughness:.55});m.name='tc omega natpisi'
  const mesh=new T.Mesh(g,m);mesh.name='TC Omega · natpisi';mesh.receiveShadow=true
  return mesh
 }}
}
