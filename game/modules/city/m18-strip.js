// The shops along the magistrala between the bus station and Oslobođenja (station 2860
// to 3375 of the M-18, east side). Measured from the owner's Drone.mp4, 7:23 to 8:12: the
// flight was fitted to the map outlines, and fronts and yards were read from the frames
// laid out on their own plane. Metres in s along the road and d to the east of its axis.
import {builder,front,frame} from './roadside-kit.js'
import {m18Ways} from './sidewalks.js'
import {retire} from './geo-shell.js'
import {pinkYard as PINK_YARD} from './pink-station.js'
import {wayIn} from './station-yards.js'
import {clearCrops} from './halls.js'
const {hypot,min,max,floor,ceil,round,PI,cos,sin}=Math

// Outlines of the map that these buildings replace. The rows of small sheds were pallet
// stock on the plot where Zeka Bau Centar stands now, 966828290 is older than the
// two halls Mega and deceuninck. -175712 was a house on the paved yard of the bus station,
// where Drone.mp4 7:23 shows only the fuel posts of the workshop.
export const REPLACED=[238959794,944714989,-52465,-127338,-131293,-76741,-153661,
 -45416,-48418,-73710,-92946,-175712,-112013,-119131,-147504,-168598,-182915,-193111,
 966828290,966828292,966828293,966828294]

// Plan of the large new buildings, for the trees and lamps of the map that would stand in them.
const SHOPS=[[[425.5,-310.1],[400.6,-297.3],[443.3,-214.3],[479.8,-233.1],[456.9,-277.5],[439.3,-311.6]],
 [[524.7,-141.8],[476.1,-118],[480.3,-108.5],[492.6,-95.3],[536.2,-115.5]],
 [[574.2,-83.6],[519.9,-58],[546.3,.8],[589,-19.4]],[[588,59.2],[560.4,72.3],[577.4,108.1],[604.9,95]]]

// Where the yards lie level. The slope of the M-18 has to end in front of them, see
// geo-bank.js: it stops at every outline in D.blocks. [s from, s to, d where it ends, d]
const LEVEL=[[3131,3196,11,28],[3196,3262,14.6,30],[3262,3350,11.4,34],
 [3059,3108,10.4,27],[3031,3054,15.5,27],[2960,3012,12.4,29],[2880,2956,12.4,30]]

// Station and offset on the road axis.
export function axisOf(D){
 const path=m18Ways(D).flatMap((w,i)=>w[2].slice(i?1:0)),run=[0]
 for(let j=1;j<path.length;j++)run.push(run[j-1]+hypot(path[j][0]-path[j-1][0],path[j][1]-path[j-1][1]))
 return path.length?(s,d=0)=>{
  let j=1;while(j<path.length-1&&run[j]<s)j++
  const [a,b]=path[j-1],[x,z]=path[j],l=run[j]-run[j-1],k=s-run[j-1],dx=(x-a)/l,dz=(z-b)/l
  return [a+dx*k-dz*d,b+dz*k+dx*d]
 }:null
}

// Before the M-18 is graded and the houses are dressed.
export function prepareStrip(D){
 if(D.m18Strip)return
 const at=axisOf(D)
 if(!at)return
 D.m18Strip={level:[]}
 for(const id of REPLACED)retire(D,id)
 for(const [a,b,near,far] of LEVEL){
  const n=ceil((b-a)/24)
  for(let k=0;k<n;k++){
   const p=a+(b-a)*k/n,q=a+(b-a)*(k+1)/n,id='m18-level-'+D.m18Strip.level.length
   D.m18Strip.level.push(id)
   // off the map and out of the contact shading from the start, only the bank sees it
   ;(D.retired??=new Set()).add(id)
   D.blocks.push([[at(p,near),at(p,far),at(q,far),at(q,near)],id])
  }
 }
 // no old trees in the yards and on the lanes, the avenue trees of the strip stay out too
 const yards=D.blocks.filter(([,id])=>REPLACED.includes(id)||typeof id==='string'&&id.startsWith('m18-level')).map(([p])=>p)
 const inYard=(x,z)=>yards.some(p=>hit(p,x,z))
 // and the green strip has no tall trees in any frame, only clipped ones further south
 const strip=[];for(let s=2872;s<3374;s+=20)strip.push([at(s,3.5),at(s,30),at(s+20,30),at(s+20,3.5)])
 const built=inZones(SHOPS)
 if(D.trees)D.trees=D.trees.filter(t=>!built(t[0],t[1]))
 // mapped lamp posts would stand in the parking bays and inside the new halls
 if(D.props)D.props=D.props.filter(([x,z])=>!(x>370&&x<640&&z>-320&&z<180&&(built(x,z)||inYard(x,z))))
 if(D.trees)D.trees=D.trees.filter(t=>!(t[0]>370&&t[0]<640&&t[1]>-320&&t[1]<180&&(inYard(t[0],t[1])||strip.some(q=>hit(q,t[0],t[1])))))
}
function hit(p,x,z){
 let q=false
 for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[j],[c,d]=p[i];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)q=!q}
 return q
}
// Reject remote points before checking individual yards.
function inZones(zones){
 const box=zones.map(q=>[min(...q.map(v=>v[0])),max(...q.map(v=>v[0])),min(...q.map(v=>v[1])),max(...q.map(v=>v[1])),q])
 const x0=min(...box.map(b=>b[0])),x1=max(...box.map(b=>b[1]))
 const z0=min(...box.map(b=>b[2])),z1=max(...box.map(b=>b[3]))
 return (x,z)=>x>=x0&&x<=x1&&z>=z0&&z<=z1&&box.some(([a,b,c,d,q])=>x>=a&&x<=b&&z>=c&&z<=d&&hit(q,x,z))
}
// Called from app.js with the data of the homes and pavements: entrance paths and doors of
// buildings that no longer stand, and the inferred raised pavements that would cross the
// shop yards and the forecourt of the pink station. The film shows one level sheet there.
export function clearRoadside(D,housing,walks,landscape){
 clearCrops(landscape)
 for(const k of ['links','doors'])if(housing?.[k])housing[k]=housing[k].filter(([i])=>!D.retired?.has(D.blocks[i]?.[1]))
 const at=axisOf(D),zones=[PINK_YARD(),...wayIn()]
 if(at)for(let s=2872;s<3374;s+=20)zones.push([at(s,s>3350?6:8.4),at(s,36),at(min(3374,s+20),36),at(min(3374,s+20),s>3330?6:8.4)])
 const p=walks?.points
 if(!p)return
 const inside=inZones(zones),tri=[],edge=[]
 for(let i=0;i<walks.tri.length;i+=3){
  const a=walks.tri[i],b=walks.tri[i+1],c=walks.tri[i+2]
  if(!inside((p[3*a]/100+p[3*b]/100+p[3*c]/100)/3,(p[3*a+1]/100+p[3*b+1]/100+p[3*c+1]/100)/3))tri.push(a,b,c)
 }
 for(let i=0;i<walks.edge.length;i+=2){
  const a=walks.edge[i],raw=walks.edge[i+1],b=raw<0?-raw-1:raw
  if(!inside((p[3*a]/100+p[3*b]/100)/2,(p[3*a+1]/100+p[3*b+1]/100)/2))edge.push(a,raw)
 }
 walks.tri=tri;walks.edge=edge
}
// After the bridges: the level fields are ground, no solids and nothing for the map.
export function openLevel(D){
 for(const id of D.m18Strip?.level||[]){
  D.openSites??=[];if(!D.openSites.includes(id))D.openSites.push(id)
 }
}

// Where a visitor lands: name, station and offset, and the point looked at.
export function stripPlaces(D){
 const at=axisOf(D)
 return at&&D.m18Strip?[['Zeka Bau Centar i Konzum · M-18',3300,14,3308,37],['BM-Company · M-18',3172,14,3163,30],['Mega i deceuninck · M-18',3078,18,3090,46],
  ['Limont, Home & Garden · M-18',2985,18,2975,45],['Autobuska stanica · M-18',2880,22,2908,52]].map(([name,s,d,S,E])=>{
   const [x,z]=at(s,d),[u,v]=at(S,E);return [name,x,z,Math.atan2(u-x,z-v)]}):[]
}

const GREY=0x626869,DARK=0x33383c,RED=0xb4202b,LIME=0x6fbe35,WHITE=0xe9eae7,INK=0x24282b
export function strip(city,land=city.ground){
 const {D}=city,at=axisOf(D)
 if(!at||!D.m18Strip)return null
 const B=builder(city,'M-18 trgovine'),{face,box,bar,post,wall,room,slab,sign,paint,text,goods,pallet,detail}=B
 const W=frame(0,0,0,0),level=(x,z)=>land(x,z)+.17,cars=[]
 const cells=new Map()
 const solid=(f,u0,u1,v0,v1)=>D.blocks.push([[f.at(u0,v0),f.at(u0,v1),f.at(u1,v1),f.at(u1,v0)],'m18-'+D.blocks.length])
 // ---- ground ----------------------------------------------------------------------
 const mask=q=>{
  const x=q.map(p=>p[0]),z=q.map(p=>p[1])
  for(let i=floor(min(...x)/12);i<=floor(max(...x)/12);i++)for(let k=floor(min(...z)/12);k<=floor(max(...z)/12);k++){const id=i*2048+k;if(!cells.has(id))cells.set(id,[]);cells.get(id).push(q)}
 }
 const paved=(x,z)=>!!cells.get(floor(x/12)*2048+floor(z/12))?.some(q=>hit(q,x,z))
 // A sheet between two offsets that may change along the road. Small cells follow the land.
 function sheet(key,color,s0,s1,near,far,{h=0,step=2,wear=.1,solid=true}={}){
  const f=typeof near==='function'?near:()=>near,g=typeof far==='function'?far:()=>far,n=ceil((s1-s0)/step)
  let m=1;for(let i=0;i<=n;i++)m=max(m,ceil((g(s0+(s1-s0)*i/n)-f(s0+(s1-s0)*i/n))/step))
  const P=(i,j)=>{const s=s0+(s1-s0)*i/n,a=f(s),b=g(s),[x,z]=at(s,a+(b-a)*j/m);return [x,level(x,z)+h,z]}
  const tone=([x,,z])=>1-wear*(.5+.5*sin(x*.31+z*.23)*cos(x*.13-z*.37))
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
   const q=[P(i,j),P(i,j+1),P(i+1,j+1),P(i+1,j)]
   face(key,color,W,[q[3],q[2],q[1],q[0]].reverse(),null,q.map(tone))
   if(solid)mask(q.map(([x,,z])=>[x,z]))
  }
 }
 // A painted or raised band along points [s,d].
 function band(key,color,pts,w,h,top=0){
  for(let i=1;i<pts.length;i++){
   const A=at(...pts[i-1]),C=at(...pts[i]),L=hypot(C[0]-A[0],C[1]-A[1]),n=max(1,ceil(L/2.4)),dx=(C[0]-A[0])/L,dz=(C[1]-A[1])/L,ox=-dz*w/2,oz=dx*w/2
   for(let k=0;k<n;k++){
    const e=t=>[A[0]+(C[0]-A[0])*t/n,A[1]+(C[1]-A[1])*t/n],[a,b]=e(k),[c,d]=e(k+1),y=level(a,b)+h,Y=level(c,d)+h
    face(key,color,W,[[a+ox,y,b+oz],[c+ox,Y,d+oz],[c-ox,Y,d-oz],[a-ox,y,b-oz]])
    if(top)for(const q of [1,-1]){const g=[[a+q*ox,y-top,b+q*oz],[c+q*ox,Y-top,d+q*oz],[c+q*ox,Y,d+q*oz],[a+q*ox,y,b+q*oz]];face(key,color,W,q>0?g:g.reverse())}
   }
  }
 }
 const kerb=(...pts)=>band('conc',0xb7b4ac,pts,.16,.1,.36)
 const line=(...pts)=>band('flat',0xd9d9d2,pts,.1,.012)
 // Bays from s0 to s1, open towards one side. Cars stand in the listed ones.
 function bays(s0,s1,d0,d1,n,taken=[],back=true){
  for(let i=0;i<=n;i++){const s=s0+(s1-s0)*i/n;line([s,d0],[s,d1])}
  if(back)line([s0,back<0?d1:d0],[s1,back<0?d1:d0])
  for(const i of taken){
   const s=s0+(s1-s0)*(i+.5)/n,A=at(s,(d0+d1)/2),C=at(s,(d0+d1)/2+1)
   cars.push([A[0],A[1],Math.atan2(C[0]-A[0],-(C[1]-A[1]))+(i%3?0:PI)])
  }
 }

 // ---- parts of buildings ---------------------------------------------------------------
 const baseOf=(f,...us)=>min(...us.map(u=>level(...f.at(u,.4))))
 // Closed sides and roof of a hall whose front (v=0, u 0 to L) is written by hand.
 function shell(f,L,deep,H,{key='rib',color=GREY,roof='seam',top=0x66788c,trim=RED,up=.35,left=true,right=true,back=true,down=1.4,u0=0,v0=0,bar:edge=.22}={}){
  const g=[]
  if(right)g.push([f.turn(L,v0,1),deep])
  if(back)g.push([f.turn(L,v0-deep,2),L-u0])
  if(left)g.push([f.turn(u0,v0-deep,3),deep])
  for(const [s,l] of g){
   wall(key,color,s,0,l,-down,H)
   box('conc',0x8b8a84,s,l/2,-down,.02,l,down+.32,.07,{open:'bu'})
   if(trim!==null)box('sheet',trim,s,l/2,H-edge,.02,l+.06,edge+.03,.1)
   for(let u=5;u<l-1;u+=9)bar('sheet',0x8b9092,s,[u,H-.25,.09],[u,.1,.09],.055,8)
  }
  if(roof){
   const y=H-up
   face(roof,top,f,[[u0,y,v0],[L,y,v0],[L,y+.02,v0-deep],[u0,y+.02,v0-deep]])
   if(up)for(const [a,b,c,d] of [[u0,v0,L,v0],[L,v0,L,v0-deep],[L,v0-deep,u0,v0-deep],[u0,v0-deep,u0,v0]]){const t=front([a,b],[c,d]);const q=[[0,y,-.12],[hypot(c-a,d-b),y,-.12]]
    const P=(u,w,h)=>{const [x,z]=t.at(u,w);return [x,h,z]};face('sheet',color,f,[P(q[1][0],-.12,y),P(0,-.12,y),P(0,-.12,H),P(q[1][0],-.12,H)]);face('sheet',trim??color,f,[P(0,0,H),P(q[1][0],0,H),P(q[1][0],-.12,H),P(0,-.12,H)])}
  }
 }
 // Lettering standing off the wall: some cut sheets behind each other give it an edge.
 function letters(f,key,u,y,v,w,h,edge=key+'~'){
  for(let k=0;k<3;k++)sign(f,edge,u,y,v+k*.035,w,h,{cut:true})
  sign(f,key,u,y,v+.105,w,h,{cut:true})
 }
 function word(key,s,w,h,fill,font,dark='#4d0d13',extra=null){
  paint(key,w,h,(g,W,H)=>{text(g,s,4,H*.12,W-8,H*.7,{fill,font});extra?.(g,W,H)})
  paint(key+'~',w,h,(g,W,H)=>{text(g,s,4,H*.12,W-8,H*.7,{fill:dark,font});extra?.(g,W,H,dark)})
 }
 const poster=(key,w,h,ground,spots)=>paint(key,w,h,(g,W,H)=>{
  g.fillStyle=ground;g.fillRect(0,0,W,H)
  let r=17;const rnd=()=>(r=r*16807%2147483647)/2147483647
  for(let i=0;i<46;i++){const x=rnd()*W,y=rnd()*H,q=(.05+rnd()*.12)*W;g.fillStyle=spots[floor(rnd()*spots.length)];g.beginPath();g.ellipse(x,y,q,q*(.6+rnd()*.5),rnd()*3,0,7);g.fill();g.fillStyle='rgba(255,255,255,.25)';g.beginPath();g.arc(x-q*.3,y-q*.3,q*.22,0,7);g.fill()}
 })
 const board=(key,w,h,draw)=>paint(key,w,h,draw)
 const plain=(key,w,h,bg,rows)=>paint(key,w,h,(g,W,H)=>{g.fillStyle=bg;g.fillRect(0,0,W,H);for(const [s,x,y,q,r,fill,font,align] of rows)text(g,s,x*W,y*H,q*W,r*H,{fill,...(font?{font}:{}),...(align?{align}:{})})})

 // ==== 1. Konzum, Home Centar, Kavgico and Zeka Bau Centar (8:00 to 8:10) ==================
 word('konzum','KONZUM',430,96,'#c81c28',undefined,undefined,(g,W,H,dark)=>{g.fillStyle=dark?'#1d5d22':'#2fae3d';g.save();g.translate(W*.17+W*.075,H*.1);g.rotate(.7);g.fillRect(-6,-6,13,13);g.restore()})
 word('home','Home',250,110,'#c81c28','italic 700 {}px "Segoe Script", "Brush Script MT", cursive')
 word('centar','Centar',300,110,'#c81c28','italic 700 {}px "Segoe Script", "Brush Script MT", cursive')
 word('kavgico','KAVGICO',360,80,'#c02632')
 word('namjestaj','namještaj',220,60,'#d8dad8','600 {}px Arial, sans-serif','#7d8284')
 word('zeka','ZEKA',300,110,'#f7f5f0','italic 900 {}px "Arial Black", Arial, sans-serif','#6b1118')
 word('bau','BAU CENTAR',260,44,'#f2efe9','700 {}px Arial, sans-serif','#6b1118')
 poster('fruit',300,150,'#c5d6a0',['#a8c952','#c42f2b','#e08a2d','#d9c23c','#7f1f24','#f0e4c4'])
 poster('food',300,150,'#dcc7a4',['#b5402c','#e9d9b0','#a65a2d','#f0ede2','#c9803a'])
 poster('room',300,150,'#dfdbd2',['#b9b2a4','#f1efe9','#8f7f6c','#c9c3b6','#a5aeb0'])
 board('pillar',150,470,(g,w,h)=>{
  g.fillStyle='#b51e2a';g.fillRect(0,0,w,h);g.strokeStyle='#f4efe8';g.lineWidth=5
  g.beginPath();g.moveTo(8,h*.27);g.lineTo(w*.5,h*.19);g.lineTo(w*.58,h*.205);g.lineTo(w*.58,h*.165);g.lineTo(w*.7,h*.165);g.lineTo(w*.7,h*.23);g.lineTo(w-6,h*.29);g.stroke()
  g.beginPath();g.moveTo(w*.62,h*.14);g.bezierCurveTo(w*.38,h*.09,w*.52,h*.04,w*.63,h*.075);g.bezierCurveTo(w*.76,h*.04,w*.88,h*.09,w*.62,h*.14);g.stroke()
  g.fillStyle='#c98f74';g.beginPath();g.ellipse(w*.48,h*.38,w*.17,h*.055,0,0,7);g.fill();g.fillStyle='#ecdcc9';g.beginPath();g.ellipse(w*.5,h*.5,w*.34,h*.1,0,0,7);g.fill();g.fillStyle='#5c3222';g.beginPath();g.ellipse(w*.46,h*.335,w*.19,h*.03,0,0,7);g.fill()
  // two handwritten lines that no frame resolves: the strokes without the words
  g.lineWidth=3;for(const [y,a,b] of [[.715,.12,.72],[.765,.08,.86]]){g.beginPath();for(let k=0;k<=40;k++)g.lineTo(w*(a+(b-a)*k/40),h*(y-.012*k/40)+Math.sin(k*1.9)*h*.007*(k%7?1:0));g.stroke()}
 })
 // Lettering that the frames do not resolve stays a plain light strip or a colour field.
 plain('ulaz1',420,36,'#dcdad4',[])
 board('akcija',100,130,(g,w,h)=>{g.fillStyle='#efe9dc';g.fillRect(0,0,w,h);g.fillStyle='#c0232c';g.fillRect(w*.12,h*.12,w*.76,h*.2);g.fillStyle='#d9a37c';g.fillRect(w*.2,h*.42,w*.6,h*.44)})
 board('panto',160,84,(g,w,h)=>{g.fillStyle='#eef0ea';g.fillRect(0,0,w,h);g.strokeStyle='#4f9c86';g.lineWidth=4;g.strokeRect(7,9,w-14,h-18);g.fillStyle='#c5503c';g.fillRect(w*.12,h*.32,w*.4,h*.34);g.fillStyle='#2f9a80';for(const x of [.58,.68,.78])g.fillRect(w*x,h*.32,w*.07,h*.34)})
 plain('marke',250,130,'#565c5d',[['incco',.46,.04,.5,.2,'#e8d21a','900 {}px Arial, sans-serif'],['Ceresit',.03,.42,.4,.18,'#f1f1ee'],['DK',.6,.36,.26,.26,'#53b7c4'],['TERRASIT',.44,.76,.5,.14,'#e9ecf4']])
 {
  // From the north corner of Konzum to the south corner of Zeka, 93.3 m in one line.
  const f0=front([400.6,-297.3],[443.3,-214.3]),K=43.4,L=93.34,y0=baseOf(f0,0,20,43,60,93)-.02
  const f=f0.lift(y0)
  B.at('Zeka',...f.at(50,-15),y0)
  solid(f0,0,K,-28,0);solid(f0,K,L,-41,0);solid(f0,5,K,-41,-28)
  // Konzum. Holes [u0,u1,y0,y1] in the wall, read from the elevation at 8:06.
  const low=[[.2,4.4,.14,3.6],[5,9.9,.14,3.6],[12.4,19.9,.14,3.7],[25,32.9,.1,3.2],[36.1,43,.1,3.2]]
  const upper=[[.1,4.5,4.95,7.95],[4.9,9.7,4.95,7.95],[12.4,19.9,4.95,7.95],[24.6,33,4.95,7.9],[35.9,42.9,4.95,7.9]]
  wall('sheet',GREY,f,0,K,-1.4,9.75,0,[...low,...upper],.34,DARK)
  for(const u of [10.9,34.5])detail(true,()=>box('sheet',0x4b5152,f,u,.1,.006,.02,9.5,.012))
  box('sheet',RED,f,K/2,9.72,-.08,K+.1,.24,.34)
  ;[['room',2],['room',2],['fruit',3],['door',5],['fruit',3]].forEach(([p,cols],i)=>{
   const q=low[i],[a,b,c,d]=q
   if(p==='door'){
    room(f,a,b,c,d,-.34,3.4,[0x6b6257,0x57504a,0x5d5a55])
    B.window(f,q,-.24,{cols,rows:1,split:[2.35],pane:'shop',color:0x202426,deep:.01,tones:[0,0,0]})
    box('sheet',0x202426,f,28.6,.1,-.2,3,.1,.1);sign(f,'food',31.6,.35,-.33,2.4,2.6)
    for(const u of [27.9,29.3])box('zinc',0xb9bdbf,f,u,.95,-.12,.04,.7,.05)
   }else{
    sign(f,p,(a+b)/2,c,-.3,b-a,d-c)
    for(let k=0;k<=cols*2;k++)box('sheet',0x202426,f,a+(b-a)*k/(cols*2),c,-.23,k%2?.05:.1,d-c,.09,{open:'btu'})
    for(const y of [c,c+(d-c)*.5,d-.07])box('sheet',0x202426,f,(a+b)/2,y,-.23,b-a,.07,.08,{open:'b'})
    if(i===4)for(const u of [40,41.2])sign(f,'akcija',u,1.1,-.17,.75,1)
   }
  })
  for(const q of upper)B.window(f,q,0,{cols:round((q[1]-q[0])/1.05),rows:2,split:[q[2]+1.9],color:0x202426,set:.2,deep:2.2,bar:.055,tones:[0x4a4f51,0x3f4446,0x35393a],sill:0x777d7e})
  // curtains and light walls seen behind the upper floor
  for(const [u,w,c] of [[14.8,1.2,0xbfc0ba],[17.2,1.6,0xc9cac4],[27.6,1.3,0xc4c5bf],[31.4,1.5,0xa58436],[40.6,1.4,0xc9c9c4]])box('fabric',c,f,u,5,-1.1,w,2.7,.06,{open:'btu'})
  box('sheet',RED,f,20.95+.55,-.3,.85,3,10.7,1.7,{open:'bu'});sign(f,'pillar',21.5,-.1,1.715,2.9,10.4)
  // entrance canopy
  box('sheet',RED,f,31.1,3.55,1.35,24.2,.95,2.7,{open:'b'});box('flat',0xd9d5cc,f,31.1,3.54,1.35,23.8,.02,2.5,{open:'bt'})
  detail(true,()=>{for(let u=21;u<43;u+=2.4)box('sheet',0x8c1720,f,u,3.55,2.705,.02,.95,.012);for(let u=26;u<43;u+=3)box('lamp',0xffffff,f,u,3.5,1.3,1.1,.04,.16)})
  sign(f,'ulaz1',26.6,3.2,.03,4.1,.35)
  letters(f,'kavgico',5.1,8.9,.1,7.9,1.35);for(const [a,b] of [[[.05,8.5,.08],[4.9,8.5,.08]],[[.05,8.5,.08],[-.1,10.6,.08]],[[-.1,10.6,.08],[1.2,10.75,.08]],[[1.2,10.75,.08],[1.3,11.55,.08]],[[1.3,11.55,.08],[4.9,11.6,.08]]])bar('sheet',0xe9eae8,f,a,b,.09,6);letters(f,'namjestaj',4,10.35,-.02,5.4,1.1);letters(f,'home',17.1,9.1,.12,5,2.3);letters(f,'centar',27.7,9,.12,6.4,2.4);letters(f,'konzum',39.1,9.98,-.02,9.7,2)
  for(const u of [36,38,40,42])bar('sheet',0x4a4f51,f,[u,9.9,-.1],[u,10.4,-1.4],.03,4)
  for(const u of [16.5,28.2,40])box('sheet',0x232729,f,u,8.15,.09,.4,.18,.18)
  shell(f,K,28,9.75,{right:false,top:0x55575a,roof:'rib',up:.45});face('sheet',INK,f.turn(K,0,1),[[0,7.2,0],[28,7.2,0],[28,9.75,0],[0,9.75,0]])
  shell(f,K,13,7.6,{u0:5,v0:-28,right:false,top:0x3f618f})
  for(const [u,v] of [[14,-9],[24,-12],[31,-10],[38,-13]]){bar('zinc',0xb6bbbd,f,[u,9.3,v],[u,10.7,v],.34,10);box('zinc',0xb6bbbd,f,u,10.5,v+.35,.75,.62,1)}
  // Zeka
  const cut=[[53.4,63,.14,4],[63.6,71.6,.1,3.5],[73,82.3,.14,4]]
  wall('rib',GREY,f,K,L,-1.4,7.5,0,cut,.3,DARK);box('conc',0x8b8a84,f,(K+53.4)/2,-1.4,.03,53.4-K,1.62,.07,{open:'bu'});box('conc',0x8b8a84,f,(82.3+L)/2,-1.4,.03,L-82.3,1.62,.07,{open:'bu'})
  box('sheet',RED,f,(K+L)/2,7.3,.02,L-K,.24,.14)
  for(const q of [cut[0],cut[2]]){
   B.window(f,q,0,{cols:9,rows:2,split:[2.9],color:0x1e2224,set:.18,deep:1.6,bar:.09,tones:[0x26292b,0x222527,0x303336]})
  }
  room(f,63.6,71.6,.1,3.5,-.3,7,[0x3e3a34,0x4a453e,0x6a6762])
  for(const [a,b,c] of [[63.6,65.2,1],[65.3,66.9,1]])box('sheet',0xd0641c,f,(a+b)/2,.12,-.2,b-a-.06,3.2,.09)
  detail(true,()=>{for(const v of [-3,-5.4])for(let u=67.6;u<71.4;u+=1.2)box('wood',0x7a6650,f,u,.1,v,.9,2,.5)
   for(let u=64.5;u<71.5;u+=2.2)box('lamp',0xffffff,f,u,3.42,-2.6,1.4,.05,.2)})
  // red portal with the yellow arch
  box('sheet',RED,f,62.9,-.2,.28,.55,8.5,.6);box('sheet',RED,f,72.7,-.2,.28,.55,8.5,.6)
  wall('sheet',RED,f,62.9,72.7,3.55,8.4,.42,[[63.9,72.1,3.95,4.85]],.35,INK);face('sheet',RED,f,[[62.9,8.4,.42],[72.7,8.4,.42],[72.7,8.4,0],[62.9,8.4,0]]);face('sheet',0x8c1720,f.turn(67.8,0,2),[[-4.9,7.4,0],[4.9,7.4,0],[4.9,8.4,0],[-4.9,8.4,0]])
  B.window(f,[63.9,72.1,3.95,4.85],.42,{cols:8,color:0x202426,set:.16,deep:1.2})
  letters(f,'zeka',67.6,6,.45,5.6,2.1);sign(f,'bau',67.6,5.15,.44,4.7,.62,{cut:true})
  {
   const p=k=>{const t=k/12;return [64.4+t*6.6,8.25+sin(PI*min(1,t*1.12))*1.05*(1-.25*t),.32]}
   for(let k=0;k<12;k++)bar('sheet',0xe0a51c,f,p(k),p(k+1),.12+.16*sin(PI*(k+.5)/12),8,.12+.16*sin(PI*(k+1.5)/12))
   for(let u=66;u<69.6;u+=.55)box('sheet',0xe9e4d8,f,u,8.4,.3,.1,.75,.08)
   bar('sheet',0xe0a51c,f,[66.1,9.75,.32],[68.6,9.35,.32],.09,8,.2)
  }
  box('sheet',RED,f,66.8,3.0,1.95,10.6,.85,3.9,{open:'b'});box('flat',0xcac5bb,f,66.8,2.99,1.95,10.2,.02,3.6,{open:'bt'})
  detail(true,()=>{for(let u=62.6;u<71.5;u+=2.1)box('lamp',0xffffff,f,u,2.95,1.9,1,.04,.18)})
  sign(f,'panto',60.6,5.7,.08,3.3,1.7,{back:0xdadcd8});sign(f,'marke',89.6,4.35,.05,5.4,3)
  for(const u of [44.4,51.6,84.3])box('sheet',0xd9dbd8,f,u,u<45?4.7:3.8,.16,.4,.2,.26)
  detail(true,()=>{for(let u=K+1;u<L;u+=1.05)if(!cut.some(([a,b])=>u>a-.1&&u<b+.1)&&(u<62.5||u>73.2))box('sheet',0x4d5354,f,u,.25,.004,.02,7,.01)})
  shell(f,L,41,7.5,{u0:K,left:false,top:0x62758b,color:GREY,up:.3})
  for(const u of [62,74,86])for(let v=-3;v>-39;v-=6)box('sheet',0xcfd6da,f,u,7.23,v,.7,.09,5.6)
  const g=f.turn(L,0,1);box('sheet',RED,g,14,-.4,.05,1.4,7.8,.08);box('sheet',WHITE,g,28,0,.05,1.1,2.1,.08)
  // Kavgico end wall towards Oslobođenja
  const n=f.turn(0,-28,3);for(const u of [8,17])B.window(n,[u,u+3.2,5,7.4],.03,{cols:3,color:0x202426,deep:.3});box('sheet',0x7d8385,n,22.6,0,.03,3.4,3.2,.1)
  // pallets along the front, as they stood on the day of the flight
  const yard=f0.lift(y0)
  B.reseed(31);goods(yard,44.4,52.6,2,['blocks','bags','wrap'],{gap:1.5,double:.5});goods(yard,46,60.5,3.6,['bags','blocks','tiles'],{gap:1.5})
  goods(yard,52,60,1.4,['tiles','blocks'],{gap:1.6,skip:.3});goods(yard,73.6,92,1.5,['tiles','blocks','wrap'],{gap:1.55});goods(yard,75,91.5,3.1,['tiles','blocks','bags','drums'],{gap:1.6,double:.2})
  solid(f0,44.2,60.7,.8,4.4);solid(f0,73.2,92.4,.6,3.9)
  // tilted sample walls of roof tiles
  for(const [u,c,r] of [[76.5,0x9b4a36,.12],[79.4,0x6f3a30,-.1],[56,0xa9a59c,.08],[58.6,0x8f3f33,-.14]]){const q=frame(...yard.at(u,5),yard.a-r,yard.y);face('tile',c,q,[[-1.2,.1,.55],[1.2,.1,.55],[1.2,1.75,-.35],[-1.2,1.75,-.35]]);face('wood',0x7a5c3a,q,[[1.2,.1,.5],[-1.2,.1,.5],[-1.2,1.7,-.4],[1.2,1.7,-.4]]);for(const x of [-1.1,1.1])bar('wood',0x7a5c3a,q,[x,1.6,-.4],[x,0,-1],.04,4)}
  // beach flags
  for(const [u,c] of [[85.6,0xa9aeb0],[88.4,0xc8cccd],[80.8,0xb9bdbf],[91.4,0x27468a]]){const v=5.6;post('sheet',0x9da2a4,yard,u,0,v,.035,4.5,6,.02);face('fabric',c,yard,[[u,1.7,v],[u+.85,2,v+.05],[u+.95,4.1,v+.05],[u,4.5,v]]);face('fabric',c,yard,[[u,4.5,v-.01],[u+.95,4.1,v+.04],[u+.85,2,v+.04],[u,1.7,v-.01]]);D.circles?.push([...yard.at(u,v),.12])}
  // tactile paving in front of the shops and the kerb of the raised edge
  for(let u=.5;u<43;u+=2){const a=u,b=min(43.4,u+2);const P=(U,V)=>{const [x,z]=f0.at(U,V);return [x,level(x,z)+.012,z]};face('pave',0x8b7f78,W,[P(a,2.9),P(b,2.9),P(b,.02),P(a,.02)])}
 }
 // yard of the two shops
 const lot=0x595855
 sheet('asph',lot,3262,3350.6,11.4,38);sheet('asph',lot,3350.6,3363,19,37.6);sheet('asph',lot,3363,3374.4,5.6,50)
 
 kerb([3262,11.4],[3351,11.4]);kerb([3351,19],[3361.5,19],[3363,17.5],[3363,8.5],[3361,5.2]);band('conc',0x4b4a48,[[3264,16.4],[3350,17.6]],.12,.006)
 line([3262,23.4],[3312,23.8]);bays(3268,3311.6,23.9,28.8,17,[2,5,6,11],-1);bays(3268,3349,11.8,16.6,31,[1,2,3,8,12,14,19,23,27,29],false)
 line([3318,24.2],[3338,24.4])
 // stop sign island at the mouth
 post('sheet',0x9da2a4,W,at(3362,25.7)[0],level(...at(3362,25.7)),at(3362,25.7)[1],.035,2.9,8)

 // ==== 2. The lane past the garden house and the building site ==============================
 B.at('BM',...at(3165,40),level(...at(3165,40)))
 sheet('asph',lot,3196,3262,14.6,22.2);sheet('pave',0xa09c94,3199,3250,22.2,24.1,{h:.1});kerb([3196,14.6],[3262,14.6]);kerb([3199,22.2],[3247,22.2],[3251,23.6],[3252.4,27])
 sheet('asph',lot,3250,3265,22.2,62)
 {
  // garden wall of cast stone panels between piers
  const P=[at(3213.4,24.4),at(3246,24.4),at(3252,28)]
  for(let k=1;k<P.length;k++){
   const A=P[k],C=P[k-1],F=front(A,C),l=hypot(A[0]-C[0],A[1]-C[1]),n=round(l/2.7)
   for(let i=0;i<=n;i++){const u=l*i/n,y=level(...F.at(u,0));box('conc',0xc6c3ba,F,u,y-.5,0,.26,2.05,.26);if(i===n||(k===1&&(i===5||i===6)))continue;const y2=level(...F.at(u+l/n,0));box('brick',0xd2cdc2,F,u+l/n/2,min(y,y2)-.4,0,l/n-.2,1.75,.16);box('conc',0xcfccc4,F,u+l/n/2,min(y,y2)+1.35,0,l/n-.2,.08,.24)}
   if(k===1){const a=l*5/n,b=l*7/n,y=level(...F.at((a+b)/2,0));box('sheet',0x6d7679,F,(a+b)/2,y+.08,0,b-a-.3,1.45,.06);detail(true,()=>{for(let u=a+.3;u<b-.2;u+=.32)box('sheet',0x5c6568,F,u,y+.1,.035,.04,1.4,.02)})}
   solid(F,0,l,-.12,.12)
  }
 }
 // white slab of the new building, with its starter bars
 sheet('grav',0x7d786f,3177,3212,22.2,s=>s>3205?27:50);
 {
  const p=[at(3206,33),at(3206,52),at(3181,52),at(3179,35),at(3186,30),at(3197,29.4)],y=max(...p.map(q=>level(...q)))
  slab('conc',0xd6d4cd,frame(0,0,0,y-1.4),p,0,2.1);D.blocks.push([p,'m18-ploca'])
  for(const [s,d] of [[3202,36],[3195,35],[3188,36],[3202,46],[3195,46],[3186,46]]){const q=at(s,d);detail(true,()=>{for(const x of [-.13,.13])for(const z of [-.13,.13])bar('sheet',0x7b4b34,W,[q[0]+x,y+.65,q[1]+z],[q[0]+x,y+1.65,q[1]+z],.012,4)});box('conc',0xbdb9b0,W,q[0],y+.6,q[1],.4,.3,.4)}
 }

 // ==== 3. BM-Company and FENES-BH (7:44 to 7:52) ============================================
 plain('bm',470,92,'#6c7271',[['BM-COMPANY',.04,.2,.92,.6,'#e9e4e2','900 {}px "Trebuchet MS", Arial, sans-serif'],['BM-COMPANY',.045,.225,.91,.55,'#bb222d','700 {}px "Trebuchet MS", Arial, sans-serif']])
 word('bmcentar','BM-CENTAR',470,86,'#27379c',undefined,'#c4c8cb');word('bmc','BM-COMPANY',360,56,'#2b2f5a',undefined,'#b8bdc0')
 plain('ulaz',220,60,'#b4202b',[['U L A Z',.18,.25,.64,.5,'#5a63d6','700 {}px Arial, sans-serif']])
 board('bmround',128,128,(g,w,h)=>{g.fillStyle='#e8eaea';g.fillRect(0,0,w,h);g.fillStyle='#b4202b';g.beginPath();g.arc(w/2,h/2,w*.44,0,7);g.fill();g.fillStyle='#f1f1ee';g.beginPath();g.arc(w/2,h/2,w*.37,0,7);g.fill();g.fillStyle='#2b2f33';g.fillRect(w*.1,h*.36,w*.8,h*.28);text(g,'BMC',w*.16,h*.41,w*.68,h*.17)})
 plain('fenes',360,92,'#8e2530',[['FENES-BH',.05,.16,.9,.66,'#f2eee6','900 {}px Rockwell, Georgia, serif']])
 {
  const f0=front([475.1,-120.4],[481,-106.9]),y0=baseOf(f0,2,13,25)-.02,f=f0.lift(y0)
  solid(f0,2.6,13,-6,0);solid(f0,2.6,30,-23,-6);solid(f0,.3,29,-54,-23)
  // cube: eleven columns of glass and red panels
  const a=2.75,w=(12.85-a)/11,rows=[.12,1,2,3,3.95,4.9,5.85,6.8,7.75,8.8,9.85]
  box('sheet',DARK,f,7.8,-1.4,-7.15,10.4,13.4,13.7,{open:'uf'});face('sheet',DARK,f,[[2.6,-1.4,-.3],[13,-1.4,-.3],[13,12,-.3],[2.6,12,-.3]])
  for(let r=0;r<10;r++)for(let c=0;c<11;c++){
   const red=r>=2&&(r===2||r===9||c===0||c===10),u=a+w*(c+.5),y=rows[r],h=rows[r+1]-y
   if(red)box('sheet',r===9&&(c===3||c===6)?0x9c2a33:RED,f,u,y+.02,-.06,w-.04,h-.04,.07,{open:'b'})
   else face('pane',0xffffff,f,[[u-w/2,y,-.08],[u+w/2,y,-.08],[u+w/2,y+h,-.08],[u-w/2,y+h,-.08]])
   if((r===6)&&(c===3||c===6))for(const [q,z,s,t] of [[u,y+.05,w-.1,.07],[u,y+h-.12,w-.1,.07],[u-w/2+.08,y+.05,.07,h-.1],[u+w/2-.08,y+.05,.07,h-.1]])box('sheet',0x7d8486,f,q,z,-.02,s,t,.06)
  }
  for(let c=0;c<=11;c++)box('sheet',0x6c7375,f,a+w*c,.05,-.03,c%11?.05:.12,9.85,.1,{open:'bu'})
  for(const y of rows)box('sheet',0x6c7375,f,7.8,y-.03,-.03,10.1,.06,.09,{open:'b'})
  for(const y of [3.6,6.5])box('conc',0x4a4d4e,f,7.8,y,-1.4,9.9,.35,2)
  box('sheet',0x575d5e,f,7.8,10,.12,11,1.95,.5);box('sheet',0x575d5e,f,7.7,11.95,.12,3.6,.95,.5)
  for(const [q,z,s] of [[7.8,9.98,11.1],[4,11.92,3.5],[11.5,11.92,3.7],[7.7,12.86,3.7]])box('sheet',RED,f,q,z,.12,s,.08,.54)
  sign(f,'bm',7.8,10.2,.375,9.4,1.55)
  box('zinc',0x9aa0a2,f,10,.1,.02,.05,2,.09);box('zinc',0x9aa0a2,f,8.2,.1,.02,.05,2,.09)
  for(let u=1.4;u<11;u+=1.45)box('conc',0xd9d8d2,f,u,.02,.75,1.05,.42,.42)
  for(const [u,y] of [[2.6,5],[13,5.2],[13.05,8]]){box('sheet',0xcfd2d0,f,u,y,.3,.16,.14,.6)}
  // glass wing, entrance and the dark south wall
  const g=f.turn(0,0,0),V=-6,H=11.6
  const wing=[14.2,30]
  wall('sheet',GREY,f,13,30,8,H,V);box('sheet',INK,f,21.5,H-.02,V-.05,17,.1,.25)
  B.window(f,[13,29.6,.1,8],V+.12,{cols:13,rows:7,split:[1.6,3,4.25,5.5,6.7],color:0x4a5052,set:.12,bar:.06,deep:5,tones:[0x3b3e3f,0x303334,0x55585a]})
  box('sheet',0x3f4547,f,21.5,3,V+.06,16.6,1.2,.05);box('sheet',DARK,f,29.8,-1.4,V-.1,.4,9.5,.25)
  detail(true,()=>{for(const [u,y,c] of [[17,.6,0x9b6b4a],[20,.6,0xc3c0b6],[23.5,.6,0x7d8486],[26.5,.5,0xb8a684],[19,4.4,0xd0cdc2],[24,4.4,0x8d7f6c],[27.5,4.4,0xb9b4a8]])box('wood',c,f,u,y,V-2.6,1.7,1.5,.9)})
  box('sheet',RED,f,17.2,-.2,V+1.9,7.2,4.55,3.8,{open:'ubf'});wall('sheet',RED,f,13.6,20.8,-.2,4.35,V+3.8,[[14.6,19.8,.08,3.2]],.12)
  room(f,14.6,19.8,.1,3.2,V+3.82,3,[0xcfcfca,0xb9b9b3,0x77746e]);sign(f,'ulaz',17.2,3.4,V+3.815,4.2,.95);sign(f,'bmround',17.2,.7,V+1.3,2.3,2.3)
  const S=f.turn(30,V,1)
  wall('sheet',DARK,S,0,17,-1.4,H,0,[[.25,8.9,-.05,8]],.2);B.window(S,[.25,8.9,-.05,8],0,{cols:7,rows:4,split:[1.9,3.2,4.7,6.4],color:0x1f2325,deep:4,tones:[0x34302b,0x2a2c2d,0x4c4741]})
  box('sheet',0x24282a,S,4.6,3.2,-.1,8.6,1.4,.06)
  for(const [u,y] of [[10.3,6.2],[10.3,2.5],[11.6,2.5]]){box('sheet',0xd4d6d3,S,u,y,.2,.95,.75,.34);bar('flat',0x3a3f42,S,[u-.1,y+.38,.37],[u-.1,y+.38,.39],.29,14)}
  face('rib',0x55595b,f,[[2.6,H-.35,V],[30,H-.35,V],[30,H-.35,V-17],[2.6,H-.35,V-17]])
  wall('sheet',DARK,f.turn(30,V-17,2),0,17,5,H);wall('sheet',DARK,f.turn(13,V-17,3),0,17,5,H)
  // the lower part with the company roof sign and the red hall behind
  const Q=f.turn(29,V-17,1)
  wall('sheet',DARK,Q,0,11,-1.4,6.3,0,[[2,4.4,3.6,5.1],[6.9,9.3,3.6,5.1]],.14);for(const q of [[2,4.4,3.6,5.1],[6.9,9.3,3.6,5.1]])B.window(Q,q,0,{cols:3,color:0xdcdfdc,deep:.6})
  letters(Q,'bmc',6,6.4,-.4,8.4,1.1);sign(Q,'bmround',1.6,6.3,-.1,1.5,1.5,{cut:false})
  wall('rib',0x7a2430,Q,11,31.3,2.6,6.3);wall('sheet',0xb9bcb8,Q,11,31.3,-1.4,2.6);detail(true,()=>{for(let u=12;u<30;u+=2.4)B.window(Q,[u,u+1.8,1.5,2.4],.05,{cols:2,color:0xdcdfdc,deep:.2})})
  {const R=f.turn(.3,V-48.3,3),N=f.turn(29,V-48.3,2);wall('rib',0x7a2430,N,0,28.7,-1.4,6.3);wall('rib',0x7a2430,R,0,31.3,-1.4,6.3)
   const e=[[-.2,6.2],[14.6,9.6],[29.4,6.2]];for(const [i,j] of [[0,1],[1,2]])face('rib',0x6e2630,f,[[e[i][0],e[i][1],V-17],[e[j][0],e[j][1],V-17],[e[j][0],e[j][1],V-48.6],[e[i][0],e[i][1],V-48.6]])
   face('rib',0x7a2430,f,[[.3,6.2,V-17.02],[29,6.2,V-17.02],[14.6,9.5,V-17.02]]);face('rib',0x7a2430,f.turn(29,V-48.3,2),[[0,6.2,0],[28.7,6.2,0],[14.4,9.5,0]])
  }
  // BM-CENTAR letters on a frame, readable from both sides
  {const y=11.7,v=-9;for(let u=4;u<20;u+=2)bar('zinc',0xd9dcda,f,[u,y-.2,v],[u,y+1.9,v],.035,4);for(const q of [.1,1.8])bar('zinc',0xd9dcda,f,[3.4,y+q,v],[20,y+q,v],.03,4);sign(f,'bmcentar',11.6,y+.1,v+.06,15.6,1.75,{cut:true});sign(f.turn(0,0,2),'bmcentar~',-11.6,y+.1,-v+.06,15.6,1.75,{cut:true})}
  // what stands in the corner: bins, umbrella, pallets
  for(const [u,c] of [[14,0xd9c216],[14.7,0xd9c216],[14.1,0x1f3f9c],[14.9,0x1f3f9c]])box('flat',c,f,u,.02,c===0x1f3f9c?-.9:-1.8,.6,1.15,.7)
  post('zinc',0xaab0b2,f,18.6,0,-.9,.03,2.4,6);for(let k=0;k<4;k++){const p=[[17.1,2.1,-2.4],[20.1,2.1,-2.4],[20.1,2.1,.6],[17.1,2.1,.6]];face('fabric',0xe5e4df,f,[p[(k+1)%4],p[k],[18.6,2.75,-.9]])}
  B.reseed(5);goods(f,22,29.5,-3.6,['bags','wrap','tiles'],{gap:1.5,skip:.05,double:.2});pallet(f,15.4,-3.1,'bags');pallet(f,16.9,-2.4,'bags',{h:.5});solid(f0,21.6,30,-4.5,-2.8)
  // zebra and forecourt bays
 }
 sheet('asph',lot,3128.5,3196,11,s=>s<3134?28:s<3156?38:s<3177?31:22.2);sheet('asph',lot,3118,3128.5,5.4,28)
 kerb([3131.5,6],[3131.5,10.4],[3133,11],[3196,11]);kerb([3196,11],[3196,14.6]);band('conc',0x4b4a48,[[3133,22.2],[3177,22.2]],.12,.006)
 bays(3134,3194.4,11.4,15.9,23,[17,18,20],true);bays(3157.4,3176,24.8,28.6,7,[],true);line([3140,25],[3140,30]);for(let k=0;k<8;k++)band('flat',0xd9d9d2,[[3149,25+k],[3151,25+k]],.45,.012)
 {
  const y0=min(level(496.9,-64.2),level(530,-81)),k0=front([493.2,-72.6],[496.9,-64.2]),k=k0.lift(y0),s=front([496.9,-64.2],[503.7,-67.2]).lift(y0)
  solid(k0,0,9.18,-7.4,0)
  // kiosk
  wall('plast',0xd8d2c6,k,0,9.18,-1,3.9,0,[[.8,8.4,-1,-.9]]);wall('plast',0x8a8883,s,0,7.4,-1,3.9,0,[[1,6.7,0,2.75]],.12)
  wall('plast',0xcac4b8,s.turn(7.4,0,1),0,9.18,-1,3.9);wall('plast',0xcac4b8,k.turn(0,-7.4,3),0,7.4,-1,3.9)
  for(let i=0;i<5;i++)box('sheet',0xd2d6d5,s,1.57+i*1.14,.02,-.09,1.1,2.7,.05);box('sheet',0x7a7f80,s,3.85,2.75,.03,5.9,.08,.08)
  box('sheet',WHITE,k,4.2,2.75,.09,8.4,1.05,.14);sign(s,'fenes',3.8,2.95,.06,3.4,.9,{back:0x6a6a66});box('sheet',0xd4d6d3,k,6.4,1.9,.2,.9,.62,.34)
  for(const [f,L] of [[k,9.18],[s,7.4]])box('sheet',0x5f6262,f,L/2,3.8,0,L+.3,.14,.36)
  face('rib',0xa63138,s,[[.3,3.6,-.1],[7.1,3.6,-.1],[7.1,4.5,-9],[.3,4.5,-9]]);box('sheet',0x1f7d5c,s,3.7,3.9,-9.05,7.4,.75,.1)
  // open stock shed behind the kiosk
  const h0=front([503.1,-70.5],[530.9,-82.6]),h=h0.lift(y0),l=30.3
  solid(h0,0,l,-7.9,-6.6);solid(h0,0,17,-6.6,0)
  wall('cast',0xa7a59e,h,0,17,-1,4.6,0,[[7.3,8.5,0,2.1]],.1);box('sheet',0x8d9293,h,7.9,.02,-.07,1.15,2.05,.05)
  wall('cast',0x86847e,h.turn(l,0,1),0,7.9,-1,4.4);wall('cast',0x86847e,h.turn(l,-7.9,2),0,l,-1,4.2);face('cast',0x6c6a65,h,[[17,0,-7.7],[l,0,-7.7],[l,4.3,-7.7],[17,4.3,-7.7]]);face('conc',0x85827b,h,[[17,.02,0],[l,.02,0],[l,.02,-7.7],[17,.02,-7.7]])
  face('rib',0x8d3b34,h,[[-.3,4.72,.6],[l+.3,4.72,.6],[l+.3,4.25,-8.2],[-.3,4.25,-8.2]]);face('rib',0x4d4a47,h,[[-.3,4.2,-8.2],[l+.3,4.2,-8.2],[l+.3,4.66,.6],[-.3,4.66,.6]]);box('sheet',0x96443b,h,l/2,4.55,.62,l+.6,.2,.05)
  for(const u of [5,10.7,16.9,22,27.2,30.1])box('sheet',0x8f9495,h,u,-.3,.1,.16,4.9,.16)
  B.reseed(77);goods(h,.8,4.4,1.6,['wrap'],{gap:1.4,skip:0,double:1});goods(h,4.6,9,1.8,['blocks','wrap'],{gap:1.35,skip:0,double:.7});goods(h,17,29.6,-2.4,['drums','boards','wrap'],{gap:1.7,skip:.1,double:.6});goods(h,18.5,30,1.5,['blocks','wrap','bags'],{gap:1.4,double:.1});solid(h0,.3,9.4,.6,2.6);solid(h0,17,30,.8,2.2)
  // blue tarpaulin and thujas between the shed and BM
  const t=front([505,-77],[532,-89]).lift(y0);for(let u=0;u<28;u+=3.5)box('fabric',0x1e4fa0,t,u+1.7,0,0,3.4,2.1+.12*sin(u),.05)
  for(let u=1;u<28;u+=1.35)bar('grass',0x35502f,t,[u,-.1,.8],[u,1.6+.25*sin(u*3),.8],.4,7,.05)
 }

 // ==== 4. Car wash, Mega and deceuninck (7:35 to 7:44) =======================================
 B.at('Mega',...at(3075,45),level(...at(3075,45)))
 word('veren','VEREN stan',360,70,'#6fce2f','italic 900 {}px Arial, sans-serif','#23410f')
 plain('wash',260,66,'#43a81f',[['CAR WASH',.16,.42,.68,.42,'#15260b','italic 900 {}px Arial, sans-serif']]);plain('veren2',260,66,'#3d4346',[['VEREN',.06,.28,.5,.44,'#6fce2f','italic 900 {}px Arial, sans-serif'],['stan',.58,.28,.34,.44,'#eceeec','italic 700 {}px Arial, sans-serif']])
 plain('box12',300,44,'#3d4346',[['BOX 1',.02,.24,.3,.5,'#eceeec','italic 900 {}px Arial, sans-serif'],['BOX 2',.66,.24,.3,.5,'#eceeec','italic 900 {}px Arial, sans-serif']]);plain('box3',150,60,'#43a81f',[['BOX 3',.14,.28,.72,.46,'#15260b','italic 900 {}px Arial, sans-serif']])
 plain('verenad',230,150,'#dfe9e2',[['VEREN stan',.08,.08,.84,.16,'#2f8f5a','italic 900 {}px Arial, sans-serif'],['Samouslužna autopraonica',.08,.32,.84,.08,'#3c5a4a','700 {}px Arial, sans-serif'],['0 - 24',.3,.55,.4,.26,'#2f8f5a']])
 {
  const f0=front([501,-44.4],[507.8,-30.2]),y0=baseOf(f0,1,8,15),f=f0.lift(y0),L=15.74,V=-7
  // floor with its drains, fascia, V shaped partitions, roof with the solar tubes
  slab('conc',0x8f8f8b,f,[[-.2,.5],[L+.2,.5],[L+.2,V-.4],[-.2,V-.4]],-.5,.02)
  detail(true,()=>{for(const u of [5,9.6,14])for(let v=-6;v<0;v+=.35)box('sheet',0x33383a,f,u,.021,v,.5,.012,.24)})
  box('sheet',0x3d4346,f,6,2.95,-.06,12,.95,.12);box('sheet',0x43a81f,f,13.87,2.5,-.06,3.74,1.4,.14);box('sheet',LIME,f,6,2.86,0,12,.1,.06)
  const S=f.turn(L,0,1);box('sheet',0x43a81f,S,1.75,2.6,-.06,3.5,1.3,.14);box('sheet',0x3d4346,S,5.25,2.9,-.06,3.5,1,.12);sign(S,'wash',1.75,2.72,.02,2.9,1);sign(S,'veren2',5.2,3,.012,2.9,.8)
  sign(f,'box12',6.2,3.05,.012,5,.7);sign(f,'box3',13.9,2.85,.02,1.9,.75);letters(f,'veren',6.6,3.75,.03,5.2,1.05)
  box('sheet',0x3d4346,f.turn(0,V,3),3.5,2.95,-.06,7,.95,.12);box('sheet',0x3d4346,f.turn(L,V,2),L/2,2.95,-.06,L,.95,.12)
  const skew=(u,w,c,e=1.7)=>{const g=c;for(const v of [-.25,V+.35]){face('sheet',g,f,[[u,0,v],[u+w,0,v],[u+w-e,2.95,v],[u-e,2.95,v]]);face('sheet',g,f,[[u-e,2.95,v-.18],[u+w-e,2.95,v-.18],[u+w,0,v-.18],[u,0,v-.18]])}
   for(const q of [0,w]){const p=[[u+q,0,-.25],[u+q,0,V+.17],[u+q-e,2.95,V+.17],[u+q-e,2.95,-.25]];face('sheet',q?g:0x9aa09f,f,q?p:p.reverse())}}
  skew(5.9,.5,0x3d4346);skew(10.4,.5,0x3d4346);skew(L-.2,.6,0x43a81f,-1.6);solid(f0,4.6,6.2,V,0);solid(f0,9.2,10.8,V,0);solid(f0,L-.4,L+.2,V,0)
  sign(S,'verenad',3.4,.45,-.3,4.2,2);box('sheet',WHITE,f,1.9,0,-2.2,2.8,2.7,3.6);box('sheet',0xbfc4c4,f,1.9,.1,-.38,1,2.1,.05);solid(f0,.5,3.3,-4,-.4)
  face('rib',0xd3d6d5,f,[[0,3.75,0],[L,3.75,0],[L,4.05,V],[0,4.05,V]]);face('sheet',0x5b6062,f,[[0,2.96,V],[L,2.96,V],[L,2.96,0],[0,2.96,0]])
  for(const u of [2.4,6.1]){const n=16;for(let i=0;i<n;i++)bar('flat',0x27303a,f,[u-1.7+3.4*i/n,4,-2.9],[u-1.7+3.4*i/n,5.4,-4.6],.05,6);for(const [y,v] of [[4,-2.9],[5.4,-4.6]])bar('zinc',0xb9bec0,f,[u-1.8,y,v],[u+1.8,y,v],.06,6)}
  for(const u of [4.3,8.9,13.3]){box('lamp',0xffffff,f,u,2.9,-3.4,1.4,.05,.2);box('flat',0x57b22a,f,u+1.1,0,.25,.36,.8,.36);detail(true,()=>{bar('flat',0x202426,f,[u,2.7,-3],[u+.6,1.4,-2.2],.02,5);bar('flat',0x202426,f,[u+.6,1.4,-2.2],[u+1.2,.9,-1.2],.018,5)})}
 }
 word('diskont','Diskont',250,60,'#f1f1ee','700 {}px Arial, sans-serif','#5b6062');word('mega','MEGA',240,80,'#cf2036','italic 900 {}px Arial, sans-serif')
 word('dece','deceuninck',320,56,'#1d86c8','italic 800 {}px Arial, sans-serif','#1a4f74')
 board('megaposter',360,190,(g,w,h)=>{g.fillStyle='#c41f3c';g.fillRect(0,0,w,h);for(const [x,y,r] of [[.12,.25,.32],[.36,.16,.2],[.62,.26,.34],[.86,.2,.22],[.3,.68,.3],[.8,.7,.32]])text(g,'%',w*x-h*r/2,h*y-h*r/2,h*r,h*r,{fill:'#f0e9e6'});g.fillStyle='#f0e9e6';g.beginPath();g.arc(w*.55,h*.76,h*.17,0,7);g.fill()})
 {
  const f0=front([519.9,-58],[529.92,-36.74]),y0=baseOf(f0,0,20,60)-.05,f=f0.lift(y0),U=12.4,E=64.4,V=1.2
  solid(f0,0,23.5,-60,0);solid(f0,23.5,E,-46,V);if(V>0)solid(f0,U,23.5,0,V)
  const holes=[[2.9,U,.08,5],[2.9,22,5.7,9.1]]
  wall('sheet',GREY,f,0,23.5,-1.4,11.9,0,holes,.3,INK)
  sign(f,'megaposter',4.55,.1,-.24,3.3,4.7);sign(f,'megaposter',11,.1,-.24,2.8,4.7);room(f,6.2,9.6,.08,3.6,-.25,4,[0x6d6a64,0x5a5751,0x64615b]);B.window(f,[6.2,9.6,.08,3.6],-.1,{cols:3,split:[2.4],pane:'shop',color:0x202426,deep:.01,tones:[0,0,0]});box('sheet',0x202426,f,7.65,3.6,-.2,9.5,1.4,.1)
  B.window(f,holes[1],0,{cols:12,rows:2,split:[8.1],color:0x23282a,set:.2,deep:3.4,tones:[0x4b4e4d,0x3e4141,0x585a57]})
  detail(true,()=>{for(let u=4;u<21;u+=1.6)box('sheet',0x8d9293,f,u,5.75,-1.6,.8,1.25,.5)})
  box('sheet',LIME,f,12.45,9.1,.1,19.3,.42,.4)
  // green portal, its leg leans outwards
  {const p=[[6.3,5.6,.9],[U,5.6,.9],[U,4.7,.9],[8.6,4.7,.9],[8.9,-.1,.9],[7.9,-.1,.9]];face('sheet',LIME,f,[p[5],p[4],p[3],p[0]]);face('sheet',LIME,f,[p[3],p[2],p[1],p[0]]);face('sheet',0x57992a,f,[[8.9,-.1,.9],[8.9,-.1,0],[8.6,4.7,0],[8.6,4.7,.9]]);face('sheet',0x57992a,f,[[7.9,-.1,0],[7.9,-.1,.9],[6.3,5.6,.9],[6.3,5.6,0]]);face('sheet',LIME,f,[[6.3,5.6,.9],[U,5.6,.9],[U,5.6,0],[6.3,5.6,0]]);face('sheet',0x57992a,f,[[8.6,4.7,0],[U,4.7,0],[U,4.7,.9],[8.6,4.7,.9]])}
  letters(f,'diskont',13,10.7,.06,4.2,.95);letters(f,'mega',12.6,11.6,.06,4.6,1.5)
  shell(f,23.5,60,11.9,{color:GREY,trim:null,top:0x6b6f71,up:.4});box('sheet',LIME,f.turn(0,-60,3),56,11.35,.06,8,.5,.1)
  {const s=f.turn(23.5,0,1);for(let u=8;u<56;u+=9)B.window(s,[u,u+5,8.4,10],.03,{cols:4,color:0x23282a,deep:.25});const n=f.turn(0,-60,3);for(let u=5;u<44;u+=9)B.window(n,[u,u+5,7.4,9.2],.03,{cols:4,color:0x23282a,deep:.25});B.window(n,[50,58.6,.1,8.6],.03,{cols:6,rows:4,color:0x23282a,deep:.5});box('sheet',0x8d9293,n,30,0,.05,4,4.2,.1)}
  // deceuninck
  const g=f0.lift(y0),H=6.35,q=[[15.9,31.6,.02,4],[38.8,54.8,.02,4]]
  wall('sheet',GREY,g,U,E,-1.4,H-.95,V,q,.35,INK);box('sheet',LIME,g,(U+E)/2,H-1,V-.02,E-U+.2,1,.22)
  for(const [a,b,c,d] of q){
   const m=(a+b)/2
   B.window(g,[a,b,2.6,d],V,{cols:9,color:0x23282a,set:.2,deep:3,tones:[0x34373a,0x2b2e30,0x44474a]})
   for(const [p,r] of [[a,m-4],[m+4,b]])B.window(g,[p,r,.02,2.6],V,{cols:2,color:0x23282a,set:.2,deep:3,tones:[0x34373a,0x2b2e30,0x44474a]})
   box('rib',0xa5a39d,g,m,.02,V-.3,8,2.6,.08);box('sheet',0x8a8e8f,g,m,2.55,V-.12,8.3,.18,.3);for(const s of [-1,1])box('sheet',0x8a8e8f,g,m+s*4.05,.02,V-.12,.16,2.6,.3)
  }
  detail(true,()=>{for(let u=U+3.4;u<E;u+=3.45)if(!q.some(([a,b])=>u>a&&u<b))box('sheet',0x474d4e,g,u,.1,V+.004,.03,5.2,.012)})
  for(const u of [20,35,49.6]){box('sheet',0x33383a,g,u,4.55,V+.14,.5,.14,.24)}
  {const s=g.turn(E,V,1);wall('sheet',DARK,s,0,46,-1.4,H-.95);box('sheet',0x1f6b3d,s,23,H-1,-.02,46.2,1,.22);for(let u=8;u<44;u+=6)B.window(s,[u,u+4.6,2.9,4.6],.03,{cols:4,color:0x23282a,deep:.3})
   const b=g.turn(E,V-46,2);wall('sheet',DARK,b,0,E-23.5,-1.4,H-.95);box('sheet',0x1f6b3d,b,(E-23.5)/2,H-1,-.02,E-23.4,1,.22)
   face('sheet',0xdadcd9,g,[[U,H-.12,V],[23.5,H-.12,V],[23.5,H-.12,0],[U,H-.12,0]]);face('sheet',0xdadcd9,g,[[23.5,H-.12,V],[E,H-.12,V],[E,H-.12,V-46],[23.5,H-.12,V-46]])
   box('sheet',0xe2e4e1,g,46,H-.2,-24,32,1.5,34,{open:'u'});sign(g,'dece',36,H+.35,-6.8,6.6,1.15,{cut:true,back:0xecedea})}
  // foil stacks of window profiles in the yard, the fence and the flags
  B.reseed(11)
  for(const v of [6,8.6,11.2,15,17.6])goods(g,36+v*.35,E-4+v*.2,v,['wrap'],{gap:1.42,skip:.08,double:.85});solid(f0,38,E-2,5,12.3);solid(f0,42,E-1,14,18.6)
 }
 // ==== 5. LIMONT, Home & Garden and the bus station (7:23 to 7:35) =============================
 B.at('Limont',...at(2965,50),level(...at(2965,50)))
 word('limont','LIMONT',300,64,'#58c4d8',undefined,'#dfe6e8');word('hg','HOME & GARDEN',430,64,'#62c62e',undefined,'#23410f')
 {
  const f0=front([534.5,34],[550.6,68.8]),y0=baseOf(f0,0,38)-.04,f=f0.lift(y0),L=38.34,V=-20.3,M=-7.5,LIGHT=0xb4b9ba,BLUE=0x5f7288,COL=0x9c2b30
  solid(f0,0,4,-20,0);solid(f0,4,27.6,-20,M);solid(f0,27.6,L,-20,0);solid(f0,4,14.4,M,-1)
  // two wings and the hall between them set back, all under the blue roof
  const wing=(a,b,holes)=>{wall('rib',LIGHT,f,a,b,-1,6,0,holes,.16);for(const u of [a+.15,b-.15])box('sheet',COL,f,u,-.3,.05,.32,6.2,.2);box('sheet',WHITE,f,(a+b)/2,5.9,.18,b-a+.5,.22,.5)}
  wing(0,4,[[.7,1.7,3.9,5.2],[.6,3.4,.05,2.9]]);B.window(f,[.7,1.7,3.9,5.2],0,{cols:2,color:0xdcdfdc});box('rib',0xc9c6bd,f,2,.05,-.1,2.8,2.85,.07)
  wing(27.6,L,[[28.6,31.8,3.4,5.6],[28.6,31.8,.1,2.7],[33.4,34.6,3.9,5.3]]);B.window(f,[28.6,31.8,3.4,5.6],0,{cols:3,rows:3,color:0xe4e6e3,bar:.09});B.window(f,[28.6,31.8,.1,2.7],0,{cols:3,rows:2,color:0xe4e6e3,bar:.09});B.window(f,[33.4,34.6,3.9,5.3],0,{cols:2,color:0xdcdfdc});box('sheet',0xd4d6d3,f,32.6,4.6,.2,.8,.6,.34)
  wall('rib',0x7a8a84,f,4,27.6,4.6,7.5,M);wall('rib',LIGHT,f,4,27.6,-1,4.6,M);for(const u of [4.2,9.2,14.2,19.2,23.8,27.4])box('sheet',COL,f,u,3.2,M+.06,.55,4.4,.24)
  for(const u of [8,17.8,26.4])B.window(f,[u-.5,u+.5,6.1,7.1],M+.02,{cols:2,color:0xdcdfdc,deep:.2})
  wall('rib',LIGHT,f.turn(4,0,1),0,-M,2.9,6);wall('rib',LIGHT,f.turn(27.6,M,3),0,-M,-1,6)
  // lean-to roof over the vans, rusty along the laps
  face('rib',0x9c9a97,f,[[4,3.35,.4],[27.6,3.35,.4],[27.6,4.75,M],[4,4.75,M]]);face('rib',0x6a6866,f,[[4,4.68,M],[27.6,4.68,M],[27.6,3.28,.4],[4,3.28,.4]]);for(const [u,w] of [[7,1.1],[11.4,2.2],[16.6,1.6],[21,1.2]])face('rib',0x8a6a56,f,[[u,3.365,.4],[u+w,3.365,.4],[u+w*.8,4.2,-4.3],[u+w*.2,4.2,-4.3]])
  box('sheet',WHITE,f,15.8,3.15,.42,23.8,.22,.1);for(const u of [4.3,14.6,20.4,24]){post('sheet',u===20.4?COL:0xd2d5d3,f,u,-.2,.1,.07,3.5,8);D.circles?.push([...f0.at(u,.1),.12])}
  box('rib',0xc4c6c3,f,9.4,0,-4,9.9,3.05,6.4,{open:'ut'});box('sheet',0xeceeeb,f,7.4,.05,-.77,2.6,2.3,.06)
  {const r=f.turn(L,0,1),l=f.turn(0,V,3),b=f.turn(L,V,2);for(const s of [r,l]){wall('rib',BLUE,s,0,-V,-1,6);face('rib',BLUE,s,s===r?[[0,6,0],[-V,6,0],[-V,7.4,0],[-M,7.4,0]]:[[0,6,0],[-V,6,0],[-V+M,7.4,0],[0,7.4,0]]);box('sheet',WHITE,s,-V/2,5.95,.05,-V,.12,.1)}
   wall('rib',BLUE,b,0,L,-1,7.4);box('sheet',0x7a2a2a,r,14.6,0,.04,1.6,2.4,.08);B.window(r,[17.6,19,2.6,3.8],.03,{cols:2,color:0xdcdfdc,deep:.2})}
  face('seam',0x6b7f96,f,[[-.2,6.05,.3],[4,6.05,.3],[4,7.55,M],[-.2,7.55,M]]);face('seam',0x6b7f96,f,[[27.6,6.05,.3],[L+.2,6.05,.3],[L+.2,7.55,M],[27.6,7.55,M]]);face('seam',0x6b7f96,f,[[-.2,7.55,M],[L+.2,7.55,M],[L+.2,7.4,V-.2],[-.2,7.4,V-.2]]);box('sheet',WHITE,f,15.8,7.35,M+.1,23.6,.2,.2)
  letters(f,'limont',31.8,6.25,-.2,5.4,1.05);box('sheet',WHITE,f.turn(L,0,1),12,-.5,.5,.9,9.4,.9)
  B.reseed(3);pallet(f,24.6,2.6,'boards');pallet(f,30.4,2,'wrap');for(const u of [16.5,21.6])cars.push([...f0.at(u,-2.6),-f0.a+PI])
 }
 plain('emka',150,150,'#4a2b2e',[['EMKA',.08,.38,.84,.24,'#e9e6e0']])
 {
  const f0=front([560.4,72.3],[577.4,108.1]),y0=baseOf(f0,0,38)-.04,f=f0.lift(y0),L=39.6,V=-30.6,TURQ=0x1e9c72,BR=0x4b2f2f
  solid(f0,0,L,-30.5,0);solid(f0,-1.6,28.5,0,2.4)
  const hol=[0,1,2,3,4].map(i=>[3.4+i*4.95,7.9+i*4.95,4.25,7])
  wall('plast',WHITE,f,0,L,-1,7.8,0,[...hol,...hol.map(([a,b])=>[a,b,.05,2.7])],.2)
  for(const q of hol){B.window(f,q,0,{cols:4,rows:2,split:[6.2],color:0xe6e8e5,bar:.08,pane:'shop',deep:4,tones:[0xb9a9a0,0xa99c93,0x8c8279]});B.window(f,[q[0],q[1],.05,2.7],0,{cols:3,color:0x3a3f40,deep:3,tones:[0x2e302f,0x272928,0x45443f]})}
  detail(true,()=>{let k=0;for(const q of hol)for(let u=q[0]+.8;u<q[1]-.3;u+=1.25)box('wood',[0x8c5b62,0xd8d2c8,0x5a4138,0xb88f92,0x9aa07c][k++%5],f,u,4.3,-1.6-(k%3)*.5,.8,.8+(k%4)*.35,.7)})
  for(let i=0;i<=5;i++)box('sheet',0x3b2a29,f,3.15+i*4.95,3.9,.05,.42,3.2,.28)
  box('sheet',TURQ,f,14,7,.2,28.6,.85,.5);box('sheet',0x3b2a29,f,L/2,7.82,.3,L+.8,.13,.9)
  slab('conc',0xb7b5ad,f,[[-1.6,0],[-1.6,2.5],[28.4,2.5],[28.4,0]],3.1,4.02,{under:true});box('grass',0x6c7a50,f,13.4,2.95,2.62,29.6,.5,.3);for(const u of [-1.2,4,9.6,15.2,20.8,26.4])post('sheet',0x8d9293,f,u,-.2,2.2,.07,3.4,8)
  // glazed porch at the head of the stairs
  for(const [a,b,c,d] of [[-1.5,2.4,3.1,2.4]])B.window(f,[-1.5,3.1,4.05,6.4],2.4,{cols:3,rows:2,split:[5.5],color:0xe6e8e5,pane:'shop',deep:2.2,tones:[0xb9a878,0xa99a70,0x9b978c]});face('sheet',WHITE,f,[[-1.7,6.45,2.6],[3.3,6.95,2.6],[3.3,7.3,-.1],[-1.7,6.8,-.1]])
  const r=f.turn(L,0,1),l=f.turn(0,V,3),b=f.turn(L,V,2);for(const s of [r,l])wall('plast',WHITE,s,0,-V,-1,7.8);wall('plast',WHITE,b,0,L,-1,7.8)
  {const e=7.95,t=10.9,o=.5,A=[-o,e,o],C=[L+o,e,o],E2=[L+o,e,V-o],G=[-o,e,V-o],R1=[9,t,V/2],R2=[L-9,t,V/2];face('seam',BR,f,[A,C,R2,R1]);face('seam',BR,f,[E2,G,R1,R2]);face('seam',BR,f,[C,E2,R2]);face('seam',BR,f,[G,A,R1])}
  letters(f,'hg',22,8.75,-1.8,7,1.15);for(let u=19;u<25.6;u+=1.6)bar('sheet',0xb6bbbd,f,[u,8.2,-1.9],[u,9,-1.9],.03,4)
  sign(f,'emka',16.7,8.5,-1.8,1.9,1.9);for(let k=0;k<14;k++){const p=q=>[16.7+1.12*cos(q),9.45+1.12*sin(q),-1.76],a=-2.2+k*.27;bar('sheet',LIME,f,p(a),p(a+.28),.09,6)}
  // The garden in front: benches with plants, pots, slabs, sheds with polycarbonate.
  B.reseed(23)
  for(const v of [6.5,9.6,12.7,15.8,18.9]){
   goods(f,1,27-v*.3,v,['tiles','blocks','drums','boards','bags'],{gap:2.3,skip:.36,double:.12})
   for(let u=2;u<27-v*.3;u+=1.15){if(B.rand()<.42)continue;const h=.35+B.rand()*.9,c=[0x3f5b33,0x587341,0x6d7f4c,0x35502f,0x8a5a50][floor(B.rand()*5)];bar('flat',0x7a4a37,f,[u,0,v+1.2],[u,.3,v+1.2],.14,7,.19);bar('grass',c,f,[u,.25,v+1.2],[u,.3+h,v+1.2],.3,7,.06)}
  }
  face('rib',0xd2d5d4,f,[[-3,3,13],[14,3,13],[14,3.5,7],[-3,3.5,7]]);face('rib',0x8b8f8f,f,[[-3,3.44,7],[14,3.44,7],[14,2.94,13],[-3,2.94,13]]);for(const u of [-2.8,2.8,8.4,13.8])for(const v of [7.2,12.8])post('sheet',0x9da2a4,f,u,-.2,v,.045,3.6,6)
 }
 plain('autobuska',620,52,'#ecebe6',[['AUTOBUSKA STANICA',.04,.2,.92,.62,'#a02430']]);plain('teselbig',330,104,'#eeeeea',[['TESEL',.05,.1,.26,.3,'#8f2a30','italic 900 {}px Arial, sans-serif'],['MONTAŽA GUMA, BALANSIRANJE',.36,.1,.6,.16,'#3c4043','700 {}px Arial, sans-serif'],['SVE NA JEDNOM MJESTU',.06,.6,.88,.24,'#8f2a30']])
 word('tesel','TESEL',170,60,'#a02430',undefined,'#5b1218');word('auger','auger',330,80,'#8f9496','italic 700 {}px Arial, sans-serif','#7b8082');plain('quad',220,44,'#a8202b',[['BH QUAD',.2,.24,.6,.5,'#f2efe9','italic 900 {}px Arial, sans-serif']])
 poster('parts',300,150,'#d8d9d6',['#9a9d9e','#7a5a5c','#c5c8c8','#5d6366','#b08a8c'])
 {
  // White block with a rounded west wall, the round tower on its corner and the long hall behind.
  const P=[[576.3,110.5],[562.7,117],[566.2,122.8],[568,128],[568.6,133],[574,140.2],[582.8,140.4],[583.3,129.7]],y0=min(...P.map(q=>level(...q)))-.03,HW=11.3
  const w=(i,holes,H=HW,deep=.2)=>{const f=front(P[i],P[i+1],y0),l=hypot(P[i+1][0]-P[i][0],P[i+1][1]-P[i][1]);wall('plast',0xe4e4df,f,0,l,-1,H,0,holes,deep);box('conc',0xa19e96,f,l/2,-1,.02,l,1.35,.06,{open:'bu'});return [f,l]}
  // the outline runs against the clock here, so each wall is taken from its left end
  D.blocks.push([P,'m18-stanica'])
  {const [f,l]=w(0,[[10.6,12.4,8.1,9.8],[7.6,9.4,8.1,9.8]]);for(const a of [10.6,7.6])B.window(f,[a,a+1.8,8.1,9.8],0,{cols:1,color:0xe6e8e5,deep:1.4,tones:[0xc9c9c2,0xb9b9b2,0xa3a29b]})}
  for(const i of [1,2,3]){
   const l=hypot(P[i+1][0]-P[i][0],P[i+1][1]-P[i][1]),n=i===3?1:2,h=[]
   for(let k=0;k<n;k++){const u=l*(k+.5)/n;h.push([u-.9,u+.9,4.6,6.2]);h.push(i===1?[u-.4,u+.4,1,2.3]:[u-1.2,u+1.2,.5,2.5])}
   const [f]=w(i,h,7.4);for(const q of h){B.window(f,q,0,{cols:q[3]>4?1:2,color:0xe6e8e5,deep:1.2,tones:[0x6b6d6c,0x5a5c5c,0x7b7a75]});if(q[3]<4&&i>1)sign(f,'parts',(q[0]+q[1])/2,q[2]+.1,-.16,q[1]-q[0]-.16,q[3]-q[2]-.2);if(q[3]>4)sign(f,'parts',(q[0]+q[1])/2,q[2]+.1,-.17,q[1]-q[0]-.2,1.3)}
   box('conc',0xd9d9d3,f,l/2,7.2,.35,l+.3,.35,1.2)
   bar('zinc',0xb9bec0,f,[0,8.55,.85],[l,8.55,.85],.03,6);for(let u=.3;u<l;u+=1.3){post('zinc',0xb9bec0,f,u,7.5,.85,.022,1.05,6);face('shop',0xffffff,f,[[u,7.65,.86],[min(l,u+1.2),7.65,.86],[min(l,u+1.2),8.45,.86],[u,8.45,.86]])}
  }
  sign(front(P[1],P[3],y0),'auger',7.4,4.75,.9,6.4,1.3,{cut:true})
  for(const i of [5,6,7]){const h=i===5?[[2.4,7.6,3.9,6]]:[];const j=(i+1)%8,f=front(P[i],P[j],y0),l=hypot(P[j][0]-P[i][0],P[j][1]-P[i][1]);wall('plast',0xe4e4df,f,0,l,-1,HW,0,h,.2);for(const q of h)B.window(f,q,0,{cols:4,color:0xe6e8e5,deep:1})}
  // recessed top floor behind the terrace, under the bent glass roof
  {const A=[571,114.6],C=[573.4,136],f=front(A,C,y0),l=hypot(C[0]-A[0],C[1]-A[1]);wall('plast',0xe4e4df,f,0,l,7.4,HW,0,[[2,5.4,7.55,9.9],[9,13,8.2,9.8]],.2);B.window(f,[2,5.4,7.55,9.9],0,{cols:3,color:0x3a3f40,deep:1.6});B.window(f,[9,13,8.2,9.8],0,{cols:3,color:0xe6e8e5,deep:1.2})
   for(let k=0;k<5;k++){const p=q=>[1.6*cos(q*.3),10+.75*sin(q*.3)];const [a,b]=[p(k),p(k+1)];face('shop',0xffffff,f,[[1,b[1],1.7-b[0]*0+k*-.35],[6.4,b[1],1.7+k*-.35],[6.4,a[1],2.05+k*-.35],[1,a[1],2.05+k*-.35]].reverse())}
   slab('plast',0xc9c9c3,frame(0,0,0,y0),[P[1],P[2],P[3],P[4],C,A],7.2,7.42)
   slab('rib',0xa9adae,frame(0,0,0,y0),[P[0],A,C,P[5],P[6],P[7]],HW-.3,HW-.1);const e=front(P[0],A,y0);box('sheet',WHITE,e,3,HW-.1,0,6.6,.2,.4);box('sheet',WHITE,f,l/2,HW-.1,.05,l+.3,.2,.5)}
  // tower: 24 sides, four rings of windows
  const c=frame(572.6,137.2,-.45,y0),R=4.7,N=24,p=k=>[R*sin(k*2*PI/N),R*cos(k*2*PI/N)],rings=[[.6,2.7],[4.1,6.2],[7.4,9],[10,11.6]]
  D.circles?.push([572.6,137.2,R])
  for(let k=0;k<N;k++){
   const A=p(k-.5),C=p(k+.5),q=front(c.at(...A),c.at(...C),y0),l=hypot(C[0]-A[0],C[1]-A[1]),glazed=(k<4||k>21)||(k>=5&&k<=8),holes=glazed?rings.map(([a,b])=>[.04,l-.04,a,b]):[]
   wall('plast',0xe4e4df,q,0,l,-1,12.7,0,holes,.18)
   for(const [i,h] of holes.entries()){B.window(q,h,0,{cols:1,color:0xe6e8e5,bar:.07,deep:1.5,tones:i>1?[0x2f4a4c,0x26393b,0x3c5152]:[0x6b6d6c,0x5a5c5c,0x7b7a75]});if(i<2)sign(q,'parts',l/2,h[2]+.12,-.15,l-.24,h[3]-h[2]-.24)}
   face('zinc',0x9fa6a8,frame(c.x,c.z,c.a,y0),[[...[A[0],12.7,A[1]]],[...[C[0],12.7,C[1]]],[C[0]*.93,12.7,C[1]*.93],[A[0]*.93,12.7,A[1]*.93]])
   face('shop',0xffffff,q,[[0,12.7,-.15],[l,12.7,-.15],[l,13.4,-.15],[0,13.4,-.15]]);bar('zinc',0xb9bec0,q,[0,13.42,-.15],[l,13.42,-.15],.03,5)
   face('plast',0xb5b5ae,frame(c.x,c.z,c.a,y0),[[A[0],12.4,A[1]],[C[0],12.4,C[1]],[0,12.4,0]])
  }
  // lettering follows the curve in strips
  for(const [key,y,h,r,from,to] of [['autobuska',11.75,.8,R+.05,-3.4,3.4],['teselbig',6.35,.95,R+.05,-2.6,2.6]]){
   const n=8,q=B.look('sign')&&B.uv(key)
   for(let k=0;k<n;k++){const t=k/n,s=(k+1)/n,a=(from+(to-from)*t)*2*PI/N,b=(from+(to-from)*s)*2*PI/N
    face('sign',0xffffff,c,[[r*sin(a),y,r*cos(a)],[r*sin(b),y,r*cos(b)],[r*sin(b),y+h,r*cos(b)],[r*sin(a),y+h,r*cos(a)]],[[q[0]+(q[2]-q[0])*t,q[1]],[q[0]+(q[2]-q[0])*s,q[1]],[q[0]+(q[2]-q[0])*s,q[3]],[q[0]+(q[2]-q[0])*t,q[3]]])}
  }
  {const d=1.9,t=17.3,m=13.3,q=[[-d,m,d],[d,m,d],[d,m,-d],[-d,m,-d]],T0=[0,t,0];box('plast',0xe4e4df,c,0,12.4,0,2*d+.2,.95,2*d+.2);for(let k=0;k<4;k++){const a=q[k],b=q[(k+1)%4];face('pane',0xffffff,c,[a,b,T0]);bar('sheet',WHITE,c,a,T0,.07,5,.04);bar('sheet',WHITE,c,a,b,.07,5);const u=a.map((v,i)=>v+(T0[i]-v)*.45),w2=b.map((v,i)=>v+(T0[i]-v)*.45);bar('sheet',WHITE,c,u,w2,.045,5);face('flat',0x2f5f68,c,[a,b,T0].map(([x,y,z])=>[x*.9,y-.1,z*.9]))};bar('sheet',WHITE,c,T0,[0,t+1.1,0],.03,5)}
  letters(front(P[3],P[4],y0),'tesel',3.4,3.1,.2,2.2,.75)
  // red entrance of the quad shop, east of the tower
  {const f=front([577.4,141],[583.4,141.2],y0);box('sheet',0xa8202b,f,3,2.7,.8,6.2,.6,2.6,{open:'b'});sign(f,'quad',1.7,2.78,2.11,2.4,.48);B.window(f,[0,5.9,.05,2.7],1.9,{cols:5,rows:2,split:[2.1],color:0xe6e8e5,pane:'shop',deep:1.6,tones:[0x5c5a56,0x4c4b48,0x6d6a64]})}
  // the hall behind, white with a grey sheet roof
  const h0=front([583.3,129.7],[627.3,108.5]),h=h0.lift(y0),l=48.8;D.blocks.push([[[643.3,123.2],[636.2,126.6],[627.3,108.5],[583.3,129.7],[576.3,110.5],[626.3,88.3]],'m18-hala'])
  wall('rib',0xd9dbd8,h,0,l,-1,7,0,[2,11,20,29,38].map(u=>[u,u+6,3.9,6]),.14);for(const u of [2,11,20,29,38]){B.window(h,[u,u+6,3.9,6],0,{cols:5,color:0xe6e8e5,deep:1.4});if(u%2)box('rib',0xa9adae,h,u+3,0,.05,3.6,3.2,.1)}
  wall('rib',0xd9dbd8,front([626.3,88.3],[577.1,112.1],y0),0,54.6,-1,7);{const e=front([636.2,126.6],[643.3,123.2],y0),g=front([643.3,123.2],[626.3,88.3],y0),i=front([627.3,108.5],[636.2,126.6],y0);wall('rib',0xd9dbd8,e,0,7.9,-1,7);wall('rib',0xd9dbd8,g,0,38.8,-1,7);wall('rib',0xd9dbd8,i,0,20.2,-1,7);B.window(i,[4,12,3.6,5.6],.03,{cols:6,color:0xe6e8e5,deep:.3})}
  slab('seam',0x8b9397,frame(0,0,0,y0),[[643.3,123.2],[636.2,126.6],[627.3,108.5],[583.3,129.7],[577.1,112.1],[626.3,88.3]],6.95,7.15,{sides:false});box('sheet',WHITE,h,l/2,6.85,.1,l,.25,.4)
 }

 // ==== 6. The lane, gravel lots and islands south of the car wash =============================
 // centre of the service lane, as mapped
 const mid=s=>{const q=[[2871,26],[2930,25],[2965,23],[3018,22],[3052,21],[3080,20.6],[3103,20.4],[3128,20.2]];for(let i=1;i<q.length;i++)if(s<=q[i][0]||i===q.length-1){const t=(s-q[i-1][0])/(q[i][0]-q[i-1][0]);return q[i-1][1]+(q[i][1]-q[i-1][1])*t}}
 const L0=s=>mid(s)-3.3,R0=s=>mid(s)+3.3
 B.at('Mega',...at(3075,45))
 sheet('asph',lot,3002,3118,L0,R0);band('conc',0x4b4a48,[[3004,L0(3004)],[3055,L0(3055)],[3116,L0(3116)]],.14,.01)
 sheet('grav',0x68645c,3060,3107,10.4,L0,{h:-.02});sheet('asph',0x605e5a,3066,3107,R0,34,{h:-.01});sheet('pave',0x9c8f86,3107,3118,R0,27.4,{h:.08});kerb([3107.4,27],[3107.4,R0(3107)],[3117.6,R0(3117)])
 sheet('grav',0x68645c,3018,3030.4,8.5,L0,{h:-.03});sheet('grav',0x68645c,3053,3060,10.4,L0,{h:-.02})
 sheet('asph',0x525150,3015,3069,27.6,s=>s>3050?50:56,{h:-.02});sheet('asph',0x525150,3066,3094,34,s=>47+(3094-s)*.12,{h:-.02});sheet('grav',0x7d786f,3094,3121,28,66,{h:-.03})
 B.at('Limont',...at(2965,50))
 sheet('asph',lot,2872,3002,L0,R0);band('conc',0x4b4a48,[[2876,L0(2876)],[2930,L0(2930)],[2965,L0(2965)],[3004,L0(3004)]],.14,.01);sheet('grav',0x68645c,2875,3018,s=>s>2995?12.4:s>2990||s<2902?8.5:s>2960||s<2925?12.4:11.6,L0,{h:-.03})
 
 sheet('asph',0x525150,2967,3015,27,s=>s>2972?47:60,{h:-.02});sheet('pave',0x9c978d,2934,2967,30,s=>58+(2967-s)*.06,{h:-.03});sheet('asph',lot,2872,2934,R0,s=>s<2898?64:s<2915?55:50);kerb([2902,R0(2902)],[2915,R0(2915)],[2927,R0(2927)])
 B.at('Mega',...at(3075,45))
 // fences: mesh along the stone yard, bars painted blue in front of LIMONT
 const F=(s,d,S,E,o)=>{const A=at(s,d),C=at(S,E);B.fence((x,z)=>level(x,z)-.05,A,C,o);const f=front(A,C),l=hypot(C[0]-A[0],C[1]-A[1]),g=o.gate;if(g){solid(f,0,g[0],-.08,.08);solid(f,g[1],l,-.08,.08)}else solid(f,0,l,-.08,.08)}
 F(3110,28.6,3066,28.4,{h:1.75,color:0x3d3a35,gate:[10,16]});F(3066,28.4,3018,27.6,{h:1.9,color:0x6b6f70,gate:[13,20]})
 F(3094,34.4,3098,49,{h:1.7,color:0x53585a})
 B.at('Limont',...at(2965,50))
 F(3017.4,27.4,2969,30.4,{h:1.45,color:0x2f6cb0,kind:'bars',base:.25,gate:[16,22]});F(3017.4,27.4,3012,40,{h:1.45,color:0x2f6cb0,kind:'bars',base:.25});F(2969,30.6,2934,43.4,{h:1.6,color:0x6b6f70,base:.35})
 {
  // gate leaves standing open, the flags of the window maker, the fuel posts of the workshop
  const g=(s,d,k)=>{const q=at(s,d),y=level(...q);post('sheet',0xd2d5d3,W,q[0],y-.2,q[1],.05,7.4,8,.035);const t=front(at(s+1,d),at(s-1,d),0);const u=frame(q[0],q[1],t.a,y);for(const [a,b,c] of k)face('fabric',c,u,[[.05,a,0],[1.35,a,.1],[1.35,b,.1],[.05,b,0]]),face('fabric',c,u,[[.05,b,-.01],[1.35,b,.09],[1.35,a,.09],[.05,a,-.01]])}
  g(3049,29.6,[[3.6,6.9,0x2458a5]]);g(3046.6,29.8,[[3.6,5.2,0x2458a5],[5.2,6.9,0xd8b92f]])
  const s=frame(...at(2893,38),front(at(2893,38),at(2893,39)).a,level(...at(2893,38)))
  for(const u of [0,5.6]){box('conc',0xb7b4ac,s,u,-.1,0,2.2,.22,1);box('sheet',0xd9b916,s,u-.45,.1,0,.6,1.75,.5);box('sheet',0x3a2f3b,s,u+.35,.1,0,.6,1.5,.5);solid(s,u-1.1,u+1.1,-.5,.5)}
  box('flat',0x2b2e30,s,-5,0,.3,2.6,1.7,1.1);solid(s,-6.4,-3.6,-.3,.9)
  // clipped avenue trees on the island in front of the station
  sheet('grass',0x5f7146,2914,2929,s=>R0(s)+.2,s=>R0(s)+5.4,{h:.09,solid:false})
  const round_=[],kit=city.kit;for(const [q,d] of [[2926,30.6],[2920.4,30.8],[2915.6,30.4],[2901,33],[2895,41],[2889,47]]){const p=at(q,d),y=level(...p);D.circles?.push([...p,.16]);if(kit?.has?.('tree_linden_a')){round_.push([p[0],y,p[1],q*1.7,.3]);continue}bar('wood',0x6a5a47,W,[p[0],y-.1,p[1]],[p[0],y+1.8,p[1]],.07,7,.05);for(const [r,h] of [[1.05,2.1],[1.25,2.55],[1,3]])bar('grass',0x4a6b30,W,[p[0],y+h-.42,p[1]],[p[0],y+h+.32,p[1]],r*.82,9,r*.6)}
  if(round_.length)city.scene.add(kit.field('tree_linden_a',round_,{near:[24,70],far:380,shadowFar:120,placed:true}).group)
  // trailers left on the gravel
  plain('decetruck',420,70,'#2a5da0',[['deceuninck',.08,.2,.84,.6,'#eef1f4','italic 800 {}px Arial, sans-serif']])
  const T1=(s0,d,o)=>{const p=at(s0,d),q=at(s0+1,d);const f=frame(p[0],p[1],Math.atan2(q[1]-p[1],q[0]-p[0])-PI/2,level(...p)-.02);B.trailer(f,o);solid(f,-1.3,1.3,-6.9,6.9)}
  T1(3029.4,15.6,{color:0x2a5da0,ends:0x9a2126,key:'decetruck'});T1(2981,15.8,{color:0x27405f,ends:0x23272b})
 }

 // ==== 7. Boards along the green strip =====================================================
 const A='900 {}px Arial, sans-serif',R7='700 {}px Arial, sans-serif'
 board('zidan',420,190,(g,w,h)=>{g.fillStyle='#4d2479';g.fillRect(0,0,w,h);g.fillStyle='#e6e2ea';g.fillRect(0,h*.52,w*.72,h*.36);text(g,'ZIDAN',w*.08,h*.12,w*.38,h*.18);text(g,'BOJE ZA ZIDOVE',w*.08,h*.36,w*.36,h*.07);text(g,'MAJSTORSKI',w*.38,h*.62,w*.24,h*.06,{fill:'#4d2479'});text(g,'POTEZ!',w*.38,h*.73,w*.15,h*.06,{fill:'#4d2479'});g.fillStyle='#efefec';g.beginPath();g.arc(w*.8,h*.68,h*.21,0,7);g.fill();g.fillStyle='#222';for(const [a,b] of [[.8,.68],[.735,.6],[.865,.6],[.76,.82],[.85,.8]]){g.beginPath();g.arc(w*a,h*b,h*.05,0,7);g.fill()}g.fillStyle='#2d1747';g.fillRect(w*.09,h*.6,w*.2,h*.26)})
 plain('mamic1',90,110,'#e9e9e4',[['"MAMIĆ"',.1,.4,.8,.16,'#2c2f31','900 {}px Georgia, serif'],['lijevo na uglu',.14,.68,.72,.07,'#555','700 {}px Arial, sans-serif']])
 plain('mamic',330,240,'#ecece8',[['MAMIĆ',.08,.07,.84,.2,'#a3283a','900 {}px Rockwell, Georgia, serif'],['LAMINATI',.1,.36,.8,.11,'#8f2a4a','900 {}px Rockwell, Georgia, serif'],['TEPISI',.22,.55,.52,.11,'#8f2a4a','900 {}px Rockwell, Georgia, serif'],['KERAMIKA',.05,.76,.9,.12,'#8f2a4a','900 {}px Rockwell, Georgia, serif']])
 plain('renesansa',200,104,'#efeeea',[['Renesansa',.1,.12,.8,.22,'#a3283a','italic 700 {}px Georgia, serif'],['NAMJEŠTAJ',.08,.5,.84,.18,'#33425e',A],['>>>',.38,.76,.3,.14,'#a3283a',A]])
 plain('aldy',330,160,'#d5dcd6',[['MOBIL SHOP',.5,.04,.42,.1,'#3a3d3f',R7],['aldymobile',.12,.2,.8,.2,'#24282a','italic 900 {}px Arial, sans-serif'],['<<<',.22,.46,.22,.13,'#b32a35',A],['TPC BEZISTAN ŽIVINICE',.05,.7,.52,.08,'#3a3d3f',R7]])
 board('majstor',330,150,(g,w,h)=>{g.fillStyle='#8fc6cf';g.fillRect(0,0,w,h);g.fillStyle='#e6e24a';g.fillRect(w*.47,h*.06,w*.24,h*.22);text(g,'Sve za',w*.07,h*.42,w*.14,h*.07,{fill:'#1e3a42',font:'italic 700 {}px Arial, sans-serif'});text(g,'majstora',w*.07,h*.53,w*.36,h*.14,{fill:'#16323a',font:'italic 900 {}px Arial, sans-serif'});text(g,'i njegove majstorluke!',w*.07,h*.72,w*.42,h*.07,{fill:'#1e3a42',font:'italic 700 {}px Arial, sans-serif'});g.fillStyle='#c98f6d';g.beginPath();g.ellipse(w*.81,h*.22,h*.12,h*.15,0,0,7);g.fill();g.fillRect(w*.68,h*.4,w*.27,h*.2);g.fillStyle='#22292c';g.fillRect(w*.74,h*.44,w*.15,h*.56);g.fillStyle='#1d7a4f';g.beginPath();g.arc(w*.12,h*.2,h*.12,0,7);g.fill()})
 board('grad',330,150,(g,w,h)=>{const q=g.createLinearGradient?.(0,0,0,h);if(q){q.addColorStop(0,'#5c5f47');q.addColorStop(1,'#1f2456');g.fillStyle=q}else g.fillStyle='#2b2f55';g.fillRect(0,0,w,h);g.fillStyle='#e8e9e6';g.fillRect(w*.08,h*.78,w*.62,h*.14);g.strokeStyle='#d5d7d8';g.lineWidth=3;for(const y of [.22,.8]){g.beginPath();g.arc(w*.88,h*y,h*.2,0,7);g.stroke()}g.fillStyle='#d9c23c';g.beginPath();g.arc(w*.88,h*.22,h*.13,0,7);g.fill()})
 plain('motel',150,150,'#ecece9',[['MOTEL',.06,.06,.88,.2,'#1f3472',A],['Jet Star',.1,.46,.8,.17,'#b02a4a','italic 900 {}px Georgia, serif'],['<<<',.32,.74,.32,.12,'#8f2a6a',A]])
 board('babylux',250,150,(g,w,h)=>{g.fillStyle='#cfe0e4';g.fillRect(0,0,w,h);text(g,'babylux',w*.06,h*.2,w*.36,h*.13,{fill:'#39566b',font:R7});text(g,'<<<',w*.06,h*.72,w*.32,h*.14,{fill:'#8a5a4a'});for(const [x,y,r,c] of [[.6,.2,.1,'#7fb0b6'],[.76,.22,.12,'#5e9aa3'],[.7,.45,.2,'#3a322c'],[.72,.62,.18,'#e4dfd2'],[.58,.82,.1,'#4a4038'],[.72,.86,.1,'#5a4a3e'],[.86,.8,.1,'#3a322c']]){g.fillStyle=c;g.beginPath();g.arc(w*x,h*y,h*r,0,7);g.fill()}})
 plain('selim',170,80,'#a5222d',[['<<<  BUTIK',.08,.1,.6,.18,'#efe6dd',R7],['Selimović',.08,.4,.84,.26,'#f2ece4','italic 700 {}px Georgia, serif'],['VJENČANICE',.14,.76,.72,.14,'#efe6dd',R7]])
 plain('tesel3',170,260,'#ecece8',[['TESEL',.34,.03,.6,.08,'#26364f',A],['PRODAJA I MONTAŽA GUMA',.06,.2,.88,.045,'#23272a',A],['PUTNIČKA I TERETNA VOZILA',.06,.27,.88,.045,'#23272a',A],['BHQUAD',.2,.39,.74,.09,'#23272a',A],['PRODAJA I SERVIS',.08,.55,.84,.055,'#23272a',A],['QUAD VOZILA',.16,.63,.68,.055,'#23272a',A],['babylux',.08,.74,.84,.09,'#39566b',R7],['<<<',.1,.9,.8,.07,'#a5222d',A]])
 board('miden',330,250,(g,w,h)=>{g.fillStyle='#24282c';g.fillRect(0,0,w,h);g.fillStyle='#eceeec';g.fillRect(0,0,w*.36,h*.22);text(g,'MIDEN',w*.06,h*.12,w*.25,h*.07,{fill:'#1c2a4a'});for(const [i,[a,b]] of [['KERAMIKA','PARKETI'],['SANITARIJA','TEPISI'],['LAMINATI','RASVJETA']].entries()){const y=h*(.26+i*.12);g.fillStyle='#a5222d';g.fillRect(0,y,w,h*.09);text(g,a,w*.06,y+h*.02,w*.28,h*.05);text(g,b,w*.68,y+h*.02,w*.27,h*.05)}g.fillStyle='#4a5a58';g.fillRect(0,h*.76,w,h*.24);text(g,'Ultamo',w*.33,h*.82,w*.34,h*.09,{fill:'#e3dcc8',font:'italic 700 {}px Georgia, serif'})})
 board('ziraat',330,240,(g,w,h)=>{g.fillStyle='#e9e9e6';g.fillRect(0,0,w,h);text(g,'Ziraat Bankkart',w*.26,h*.1,w*.48,h*.08,{fill:'#b32a35',font:R7});text(g,'neka vas vodi',w*.33,h*.22,w*.34,h*.05,{fill:'#444',font:R7});g.fillStyle='#c4313a';g.beginPath();g.arc(w*.48,h*.6,h*.2,0,7);g.fill();g.fillStyle='#e9a9a5';g.beginPath();g.arc(w*.46,h*.58,h*.12,0,7);g.fill();for(const [x,y] of [[.24,.48],[.28,.76],[.7,.72]]){g.fillStyle='#b32a35';g.beginPath();g.arc(w*x,h*y,h*.05,0,7);g.fill()}})
 plain('konak',260,190,'#2a2f6b',[['KONAK',.5,.08,.42,.12,'#eceb52',A],['APARTMANI',.5,.24,.42,.08,'#eceb52',A]]);plain('istanbul',250,190,'#d3dde0',[['ISTANBUL',.28,.34,.44,.1,'#3f5a66',A],['shop',.52,.24,.2,.07,'#3f5a66',R7],['ISTANBUL shop',.06,.76,.7,.1,'#2f8f5a',A]]);plain('saraj',220,190,'#7d2330',[['Sarajgarte',.2,.05,.6,.11,'#efe3d2','italic 700 {}px Georgia, serif'],['SALON TEPIHA',.12,.21,.76,.09,'#efe3d2',R7],['TEPISI  STAZE',.14,.58,.72,.08,'#efe3d2',A],['PROSTIRKE',.24,.7,.52,.08,'#efe3d2',A]])
 // [cell, s, d of the left post, width, height, foot, key, colour of the posts]
 for(const [c,s,d,w,h,y,key,col] of [
  ['Zeka',3360.6,14.2,4.6,2.1,2.5,'zidan',0x33383a],['Zeka',3359.8,12.1,1.5,1.9,2.1,'mamic1',0x53585a],['Zeka',3247,10,4.2,3,1.4,'mamic',0xaab0b2],['Zeka',3251,7.6,2.2,1.15,1.9,'renesansa',0xaab0b2],
  ['BM',3198.6,9.4,4.9,2.35,1.3,'aldy',0x6b6f70],['BM',3116.4,10.5,5,2.3,1.5,'majstor',0xb9bec0],['Mega',3051,10.6,4.8,2.2,1.7,'grad',0x26292b],['Mega',3002,6,2,2.1,1.5,'motel',0x33383a],
  ['Limont',2941,6.7,3.5,2.1,1.5,'babylux',0x33383a],['Limont',2924,7.4,2.3,1.1,1.6,'selim',0x7a3b3b],['Limont',2908.6,9.4,2.4,3.7,1.1,'tesel3',0x7a3b3b],['Limont',2886,7,4.4,3.35,1.5,'miden',0x26292b],
  ['BM',3146,-26,4.2,3,1.1,'konak',0x33383a],['BM',3146.4,-20.8,4.1,3,1.1,'istanbul',0x33383a],['BM',3146.8,-15.8,3.6,3,1.4,'saraj',0x33383a]]){
  const P=at(s,d),Q=at(s-.02*w,d+w),f0=front(P,Q),n=f0.at(w/2,0),g=frame(n[0],n[1],f0.a,min(level(...P),level(...Q))-.1)
  B.at(c,...n,g.y);B.billboard(g,key,w,h,{y,color:col});for(const e of [-1,1])D.circles?.push([...g.at(e*w*.36,-.09),.13])
 }
 {
  // the bank poster on one leg in the green north of the crossing
  B.at('Zeka',...at(3382,10))
  const p=at(3381,9),q=at(3381,14),f=front(p,q),c=f.at(2.5,0),g=frame(c[0],c[1],f.a,level(...c)-.15)
  box('sheet',0x8f9698,g,.6,-.6,-.2,.55,3.3,.3);B.billboard(g,'ziraat',4.4,3.1,{y:2.6,legs:0,color:0x8f9698});D.circles?.push([...g.at(.6,-.2),.35])
 }
 const total=B.commit()
 D.m18Strip.paved=paved;D.m18Strip.cars=cars
 return {paved,cars,tick:B.tick,groups:B.groups,...total}
}
