// Bosanska under the M-18 beside Limex: abutments, paving from wall to wall, footway on the east
// side, corners of the junction, rails and barriers on the trunk road, shoulders and drains.
// Facts: ../Reference/Master/limex.md (Street View 08 and 09/2025): one plain slab 0.6 m thick,
// 7.4 m between the walls, 5.9 m of asphalt, 1.5 m of footway in the east, limit sign 2,2 m,
// boulders at the east corners, barrier 15 to 20 m past the bridge and turned into the ground.
// Heights come from highway.js and bridges.js. Estimates: depth of the walls, stains, stones.
import {stationKit,noise} from './station-kit.js'
import {northKit,rounded,dense,smooth,mixTone} from './north-kit.js'
import {builder} from './roadside-kit.js'
import {bosanska,besideM18,slipRoad,OPENING,highwayLevel} from './highway.js'
const {min,max,abs,hypot,floor,ceil,round,sin,cos,atan2,PI}=Math
// Origin of the drawing and the crossing of the two axes.
export const O=[-145,-835],CROSS=[-144.9033,-829.7197]
const M=[-.8515,-.5244],N=[.5244,-.8515],S=[.5602,-.8284] // west along the M-18, north of it, along Bosanska
const J=[-139.62,-858.68],HALF=2.95,WALK=1.5,DECK=5.04
const FROM=-34,TO=22
// Place on Bosanska from station and metres east (straight pieces with a round bend).
const LINE=rounded([[-169.3,-795.18],[-165.51,-799.24],[-141.57,-834.65],[-140.33,-841.87],[-139.61,-849.02],J],[3,14,14,10],.8)
const meet=(p,d,q,e)=>{const D=d[0]*e[1]-d[1]*e[0],t=((q[0]-p[0])*e[1]-(q[1]-p[1])*e[0])/D;return [p[0]+d[0]*t,p[1]+d[1]*t]}
const off=(p,d,k)=>[p[0]-d[1]*k,p[1]+d[0]*k] // k metres to the right of the direction, z grows to the south
const unit=(a,b)=>{const l=hypot(b[0]-a[0],b[1]-a[1]);return [(b[0]-a[0])/l,(b[1]-a[1])/l]}
const NORTH=unit(J,[-130.05,-915.85]),UP=[0,-1],SLIP=unit(J,[-156.6,-852.4]),EAST=unit(J,[-108.5,-842.2])
// The four corners of the junction, where the edges of the asphalt would meet.
export const corners={
 sw:meet(off(J,UP,-HALF),UP,off(J,SLIP,-2.9),SLIP),
 nw:meet(off(J,NORTH,-HALF),NORTH,off(J,SLIP,2.9),SLIP),
 se:meet(off(J,UP,HALF),UP,off(J,EAST,2.6),EAST),
 ne:meet(off(J,NORTH,HALF),NORTH,off(J,EAST,-2.6),EAST)
}
export const junction={J,NORTH,SLIP,EAST,HALF,off,unit,LINE}

// What is solid beside the lower street and beside the trunk road.
const guards=[]
export function solidNorth(x,z,current=0){
 if(abs(x-O[0])>75||abs(z-O[1])>60)return false
 const n=(x-CROSS[0])*N[0]+(z-CROSS[1])*N[1]
 if(abs(n)<5.15&&current<1.6){
  const e=bosanska(x,z)[1]
  if(e>OPENING.west+.3&&e<OPENING.east-.3)return false
  if(e>OPENING.west-3.4&&e<OPENING.east+4.2)return true
 }
 for(const [a,b,ex,ez,l] of guards){const t=(x-a)*ex+(z-b)*ez;if(t>-.15&&t<l+.15&&abs((x-a)*ez-(z-b)*ex)<.3)return true}
 return false
}

export function limexUnderpass(city,land){
 const {T,D,mats={},chunks=[]}=city,root=new T.Group();root.name='Podvožnjak Bosanska'
 guards.length=0
 root.position.set(O[0],0,O[1])
 const K=stationKit(city,root,'Podvožnjak Bosanska',{near:90}),{face,box,bar,detail}=K
 const g=(u,v)=>land(u+O[0],O[1]-v),P=(x,z,y)=>[x-O[0],O[1]-z,y],flat=([x,z])=>[x-O[0],O[1]-z]
 const X=northKit(K,g),proxy=[]
 const keep=list=>{for(const v of list)proxy.push(v)}
 // ---- asphalt of Bosanska from wall to wall and through the junction ------------------------
 const axis=dense(LINE.map(flat),1),t0=bosanska(...LINE[0])[0],from=axis.filter(p=>p.s+t0>=FROM-1)
 const worn=(s,i)=>mixTone(0x7d7973,.92+.1*noise(i,3)+.04*sin(s*.7))
 for(let k=0;k<4;k++)keep(X.strip('asph',0,from,HALF-k*HALF/2,HALF-(k+1)*HALF/2,.152,.152,{tone:(s,i)=>worn(s,i+k*31)}))
 // under the slab the asphalt runs on to the west wall
 const inside=axis.filter(p=>abs(p.s+t0)<6.4)
 keep(X.strip('asph',0,inside,HALF+.25,HALF,.152,.152,{tone:worn}))
 const on=dense([flat(J),flat(off(J,NORTH,0)),flat([J[0]+NORTH[0]*9,J[1]+NORTH[1]*9])],1)
 for(let k=0;k<4;k++)keep(X.strip('asph',0,on,HALF-k*HALF/2,HALF-(k+1)*HALF/2,.152,.152,{tone:(s,i)=>worn(s,i+k*31+7)}))
 const side=dense([flat(J),flat([J[0]+EAST[0]*12,J[1]+EAST[1]*12])],1)
 for(let k=0;k<4;k++)keep(X.strip('asph',0,side,2.6-k*1.3,1.3-k*1.3,.152,.152,{tone:(s,i)=>worn(s,i+k*31+17)}))
 // round corners: a fan between the corner and its arc
 const arcs={}
 const corner=(name,a,b,r)=>{
  const c=corners[name],A=[c[0]+a[0]*(r+6),c[1]+a[1]*(r+6)],B=[c[0]+b[0]*(r+6),c[1]+b[1]*(r+6)],line=rounded([A,c,B],r,.4).map(flat),m=flat(c)
  arcs[name]=line
  for(let i=2;i<line.length-1;i++){const [p,q]=[line[i-1],line[i]],v=[m,p,q].map(([x,y])=>[x,y,g(x,y)+.152]);face('asph',worn(i,i),v,[0,0,1],{uv:p=>[p[0],p[1]]});proxy.push([...v,v[2]])}
  return line
 }
 const back=([a,b])=>[-a,-b]
 corner('sw',back(UP),SLIP,5);corner('nw',NORTH,SLIP,4.5);corner('ne',NORTH,EAST,4.5);corner('se',back(UP),EAST,5)
 // ---- footway on the east side: one kerb from the south end through under the bridge and round
 // the corner into Bosanska b ---------------------------------------------------------------
 const eastEdge=[];for(const p of axis)if(p.s+t0>=FROM&&p.s+t0<=TO-1.5)eastEdge.push([p.x-p.nx*HALF,p.y-p.ny*HALF])
 const c=flat(corners.se),run=[EAST[0],-EAST[1]]
 const path=rounded([...eastEdge.slice(0,-1).filter((_,i)=>i%2===0),c,[c[0]+run[0]*13,c[1]+run[1]*13]],[...eastEdge.slice(0,-1).filter((_,i)=>i%2===0).slice(1).map(()=>0),5],.35).reverse()
 const kerb=dense(path,.6),len=kerb.at(-1).s
 const low=s=>.13*smooth(min(s,len-s)/1.7),H=s=>.018+low(s)*.92
 X.kerb(kerb,H,{seed:5,base:.132})
 keep(X.strip('conc',0,kerb,.13,.13+(WALK-.13)/2,s=>H(s)+.128,s=>H(s)+.124,{tone:(s,i)=>mixTone(0x98948b,.88+.2*noise(floor(s/1.5),2))}))
 keep(X.strip('conc',0,kerb,.13+(WALK-.13)/2,WALK,s=>H(s)+.124,s=>H(s)+.122,{tone:(s,i)=>mixTone(0x948f86,.88+.2*noise(floor(s/1.5),9))}))
 // edging towards the grass
 X.strip('conc',0x8b877e,kerb,WALK,WALK+.08,s=>H(s)+.126,s=>H(s)+.126);X.strip('conc',0x77736b,kerb,WALK+.08,WALK+.1,s=>H(s)+.126,-.25)
 // paving from the footway to the east wall, no earth below the slab
 X.strip('conc',0x8f8b83,kerb.filter(p=>{const [t]=bosanska(p.x+O[0],O[1]-p.y);return abs(t)<6}),WALK,WALK+.16,.255)
 // west verge: a hand of gravel along the asphalt, a short curved kerb at the corner of the bridge
 const west=axis.filter(p=>{const t=p.s+t0;return t>=FROM&&t<-5.3}),north=axis.filter(p=>{const t=p.s+t0;return t>5.3&&t<21})
 for(const l of [west,north])if(l.length>1)X.strip('grav',0xa29c90,l,HALF,HALF+.7,.13,.06)
 {
  const p=(t,e)=>{const q=axis.reduce((a,b)=>abs(b.s+t0-t)<abs(a.s+t0-t)?b:a);return [q.x-q.nx*e,q.y-q.ny*e]}
  X.kerb(dense(rounded([p(5.2,OPENING.west-1.6),p(6.2,-3.1),p(12.5,-3.05)],2.2),.5),s=>.12*smooth((8.2-s)/2),{seed:8})
 }
 // ---- slab edges, walls ------------------------------------------------------------------------
 const top=f=>highwayLevel(4117.51+f)+.14-.6
 const at=(e,n,y)=>P(CROSS[0]+S[0]*n-S[1]*e,CROSS[1]+S[1]*n+S[0]*e,y) // e east, n north
 const eastN=[-S[1],-S[0],0],northN=[S[0],-S[1],0],neg=v=>v.map(q=>-q)
 const stain=(a,y,hi,lo,seed)=>{
  const d=(hi-y)/max(.4,hi-lo),n=floor(a/.8),f=a/.8-n,v=noise(n,seed,2)+(noise(n+1,seed,2)-noise(n,seed,2))*smooth(f)
  return max(.34,1-smooth((.2+.9*v-d)/.3)*.42*v-smooth((d-.7)/.3)*.33-.05*sin(a*6.1))
 }
 const cement=(p,q,lo,hi,out,seed,tone=0x9c9990)=>{
  const l=hypot(q[0]-p[0],q[1]-p[1]),n=ceil(l/.45),rows=6,A=i=>[p[0]+(q[0]-p[0])*i/n,p[1]+(q[1]-p[1])*i/n]
  for(let i=0;i<n;i++)for(let k=0;k<rows;k++){
   const v=[[i,k],[i+1,k],[i+1,k+1],[i,k+1]].map(([a,b])=>[...A(a),lo+(hi-lo)*b/rows])
   face('cast',tone,v,out,{shade:[[i,k],[i+1,k],[i+1,k+1],[i,k+1]].map(([a,b])=>stain(a/n*l,lo+(hi-lo)*b/rows,hi,lo,seed))})
  }
  // joints of the boards
  detail(()=>{for(let y=hi-.62;y>lo;y-=.62)bar('cast',0x77746c,[...p,y].map((v,j)=>j<2?v+out[j]*.002:v),[...q,y].map((v,j)=>j<2?v+out[j]*.002:v),.005,4,.005,false)
   for(let s=1.25;s<l;s+=1.25){const a=[p[0]+(q[0]-p[0])*s/l+out[0]*.002,p[1]+(q[1]-p[1])*s/l+out[1]*.002];bar('cast',0x807d74,[...a,lo],[...a,hi],.004,4,.004,false)}})
 }
 const FLOOR=3.25,D0=DECK-.12
 for(const [e,k,reach,seed] of [[OPENING.west,-1,3.2,3],[OPENING.east,1,4.05,11]]){
  const hi=top(-e)+.02
  cement(at(e,-D0,0).slice(0,2),at(e,D0,0).slice(0,2),FLOOR,hi,k<0?eastN:neg(eastN),seed)
  for(const n of [-D0,D0])cement(at(e,n,0).slice(0,2),at(e+k*reach,n,0).slice(0,2),FLOOR,hi,n>0?northN:neg(northN),seed+n)
  // bearing shelf below the slab and a foot that keeps the wheels off
  const r=atan2(S[1]*-1,S[0]),mid=at(e+k*.02,0,0)
  box('cast',0x8a877f,mid[0]-eastN[0]*k*.05,mid[1]-eastN[1]*k*.05,hi-.16,2*D0,.14,.1,{r})
  // chamfered corner beads in black and yellow, worn
  for(const n of [-D0,D0]){const q=at(e,n,0),lo=g(q[0],q[1]);detail(()=>{for(let i=0;i<5;i++)box('sheet',i%2?0x2c2b28:0xb79a35,q[0],q[1],lo+.3+i*.24,.06,.06,.235,{r:r+PI/4})})}
 }
 // edge beam of the slab with a drip groove, on both sides and past the ends
 const E0=7.0,E1=8.75
 for(const k of [-1,1]){
  const n=k*DECK,out=[k*N[0],-k*N[1],0]
  const a=[P(CROSS[0]+N[0]*n+M[0]*E0,CROSS[1]+N[1]*n+M[1]*E0,0),P(CROSS[0]+N[0]*n-M[0]*E1,CROSS[1]+N[1]*n-M[1]*E1,0)],ha=highwayLevel(4117.51+E0)+.14,hb=highwayLevel(4117.51-E1)+.14
  const len=hypot(a[1][0]-a[0][0],a[1][1]-a[0][1]),r=atan2(a[1][1]-a[0][1],a[1][0]-a[0][0]),steps=ceil(len/.5)
  for(let i=0;i<steps;i++){
   const q=j=>[a[0][0]+(a[1][0]-a[0][0])*j/steps,a[0][1]+(a[1][1]-a[0][1])*j/steps],h=j=>ha+(hb-ha)*j/steps,V=(j,d,y)=>[q(j)[0]+out[0]*d,q(j)[1]+out[1]*d,h(j)+y],sh=(j,y)=>.8+.2*noise(floor(j/2),k,y>0?1:5)-(y<-.3?.12:0)
   face('cast',0xa5a299,[V(i,.05,-.62),V(i+1,.05,-.62),V(i+1,.05,.16),V(i,.05,.16)],out,{shade:[sh(i,-.6),sh(i+1,-.6),sh(i+1,.1),sh(i,.1)]})
   face('cast',0xb0ada4,[V(i,.05,.16),V(i+1,.05,.16),V(i+1,-.42,.17),V(i,-.42,.17)],[0,0,1])
   face('cast',0x8f8c84,[V(i,-.42,.17),V(i+1,-.42,.17),V(i+1,-.42,.0),V(i,-.42,.0)],neg(out))
   face('cast',0x6f6d66,[V(i,.05,-.62),V(i+1,.05,-.62),V(i+1,-.2,-.62),V(i,-.2,-.62)],[0,0,-1])
  }
  for(const j of [0,steps]){const q=[a[0][0]+(a[1][0]-a[0][0])*j/steps,a[0][1]+(a[1][1]-a[0][1])*j/steps];box('cast',0xa09d94,q[0]-out[0]*.18,q[1]-out[1]*.18,(j?hb:ha)-1.6,.5,.52,1.78,{r})}
  const rail=dense([[a[0][0]-out[0]*.17,a[0][1]-out[1]*.17],[a[1][0]-out[0]*.17,a[1][1]-out[1]*.17]],1)
  X.railing(rail,{base:(u,v)=>{const s=((u-a[0][0])*(a[1][0]-a[0][0])+(v-a[0][1])*(a[1][1]-a[0][1]))/len;return ha+(hb-ha)*s/len+.17}})
  // drain pipes through the slab edge, with their stains
  detail(()=>{for(const s of [4.6,11.2]){const q=[a[0][0]+(a[1][0]-a[0][0])*s/len,a[0][1]+(a[1][1]-a[0][1])*s/len];bar('zinc',0x6d716f,[q[0],q[1],ha-.42],[q[0]+out[0]*.22,q[1]+out[1]*.22,ha-.5],.04,8);face('cast',0x55524b,[[q[0]+out[0]*.053-.05,q[1]+out[1]*.053,ha-.44],[q[0]+out[0]*.053+.05,q[1]+out[1]*.053,ha-.44],[q[0]+out[0]*.053+.07,q[1]+out[1]*.053,ha-.61],[q[0]+out[0]*.053-.06,q[1]+out[1]*.053,ha-.61]],out)}})
 }
 // ---- drain across the street at the north edge, gullies, lids ---------------------------------
 {
  const a=at(OPENING.west+.05,5.35,0),b=at(HALF-.02,5.35,0),r=atan2(b[1]-a[1],b[0]-a[0]),n=9
  for(let i=0;i<n;i++){const x=a[0]+(b[0]-a[0])*(i+.5)/n,y=a[1]+(b[1]-a[1])*(i+.5)/n,l=hypot(b[0]-a[0],b[1]-a[1])/n;box('rust',0x3f3e3b,x,y,g(x,y)+.11,l-.012,.3,.048,{r});detail(()=>{for(let k=-4;k<=4;k++)box('rust',0x5b5853,x+cos(r)*k*l/9.4,y+sin(r)*k*l/9.4,g(x,y)+.157,.02,.25,.006,{r})})}
  for(const t of [-6.6,14]){const p=axis.reduce((a,b)=>abs(b.s+t0-t)<abs(a.s+t0-t)?b:a);X.gully(p.x-p.nx*(HALF-.2),p.y-p.ny*(HALF-.2),atan2(p.ey,p.ex))}
  for(const [t,e] of [[-19,.6],[18.5,-.8],[33.5,.3]]){const p=t<30?axis.reduce((a,b)=>abs(b.s+t0-t)<abs(a.s+t0-t)?b:a):{x:flat(J)[0]+NORTH[0]*4,y:flat(J)[1]-NORTH[1]*4,nx:-1,ny:0};X.manhole(p.x-p.nx*e,p.y-p.ny*e)}
 }
 // ---- boulders at the east corners ---------------------------------------------------------------
 for(const [n0,k,seed] of [[5.2,1,2],[-5.2,-1,40]]){
  const list=[]
  for(let i=0;i<30;i++){
   const a=noise(i,seed)*1.5,d=.25+2.5*Math.sqrt(noise(i,seed,1)),e=OPENING.east+.35+d*cos(a)*1.15,n=n0+k*(.1+d*sin(a)),q=at(e,n,0),[t,E]=bosanska(q[0]+O[0],O[1]-q[1])
   if(E<HALF+WALK+.28)continue
   list.push([q[0],q[1],.2+.24*noise(i,seed,2)])
  }
  X.pile(list,seed,0xbab7ae)
 }
 // ---- trunk road: gravel shoulders and barriers --------------------------------------------------
 const way=[];for(const a of [66,65,64]){const q=D.roads[a]?.[2]||[];for(const p of q)if(p[0]>-262&&p[0]<-72&&p[1]<-770&&!way.some(w=>hypot(w[0]-p[0],w[1]-p[1])<.05))way.push(p)}
 way.sort((a,b)=>b[0]-a[0])
 if(way.length>2){
  const road=dense(way.map(flat),1.5),zero=road.reduce((a,p)=>hypot(p.x-flat(CROSS)[0],p.y-flat(CROSS)[1])<hypot(a.x-flat(CROSS)[0],a.y-flat(CROSS)[1])?p:a).s
  // left of the way to the west is south; q > 0 south, q < 0 north
  const open=s=>s-zero>16.5&&s-zero<66
  for(const k of [1,-1])for(let i=1;i<road.length;i++){
   const pair=[road[i-1],road[i]],s=road[i].s-zero;if(s>-8.6&&s<7||k<0&&open(road[i].s))continue
   X.strip('grav',mixTone(0x9f998e,.92+.16*noise(i,k)),pair,k*3.86,k*4.75,.142,.05)
  }
  const span=(a,b)=>road.filter(p=>p.s-zero>=a&&p.s-zero<=b)
  // The deck carries its own height, so the barrier takes the height of the trunk road.
  const levelAt=(x,y)=>{let best=1e9,s=0;for(const p of road){const d=(p.x-x)**2+(p.y-y)**2;if(d<best){best=d;s=p.s}}return highwayLevel(4117.51+s-zero)+.13}
  for(const k of [1,-1]){
   const line=dense(span(-26,k>0?25:16).map(p=>[p.x+p.nx*k*4.42,p.y+p.ny*k*4.42]),1)
   X.guard(line,{side:-k,every:2,floor:levelAt,sink0:4.5,sink1:4.5})
   for(let i=1;i<line.length;i+=1){const a=line[i-1],b=line[i],l=b.s-a.s;if(a.s<3||b.s>line.at(-1).s-3)continue;guards.push([a.x+O[0],O[1]-a.y,(b.x-a.x)/l,-(b.y-a.y)/l,l])}
  }
 }
 K.commit()
 // City 10 receives the same zinc geometry correction in tile-worker.
 // Its previous bounds no longer identify these two generated mesh batches.
 if(city.facts?.source==='a871a0a963ce8615')root.traverse(m=>{
  if(m.isMesh&&m.name.includes(' | zinc')){m.layers.mask=0;m.castShadow=false}
 })
 // ---- signs on the slab -------------------------------------------------------------------------
 if(typeof document!=='undefined'){
  const B=builder(city,'Znakovi podvožnjaka',{range:260,near:120,atlas:512})
  B.paint('limit',220,220,(p,w,h)=>{p.fillStyle='#c4221f';p.beginPath();p.arc(w/2,h/2,w*.485,0,7);p.fill();p.fillStyle='#eeece4';p.beginPath();p.arc(w/2,h/2,w*.37,0,7);p.fill();p.fillStyle='#1b1b1b';for(const k of [-1,1]){p.beginPath();p.moveTo(w/2-22,h/2+k*76);p.lineTo(w/2+22,h/2+k*76);p.lineTo(w/2,h/2+k*50);p.fill()};B.text(p,'2,2 m',w*.2,h*.37,w*.6,h*.24,{fill:'#1b1b1b',font:'700 {}px Arial, sans-serif'})})
  B.paint('tag',250,110,(p,w,h)=>{p.lineWidth=7;p.lineCap='round';p.strokeStyle='#a5282a';p.beginPath();for(let i=0;i<9;i++){const x=16+i*26;p.moveTo(x,24+noise(i,1)*24);p.bezierCurveTo(x+34*noise(i,2),10+h*noise(i,3),x-20+50*noise(i,4),h-10-30*noise(i,5),x+22,26+56*noise(i,6))}p.stroke()})
  for(const k of [1,-1]){
   const x=CROSS[0]+N[0]*k*(DECK+.07),z=CROSS[1]+N[1]*k*(DECK+.07),y=highwayLevel(4117.5)-.72
   B.at('znak'+k,x,z,y)
   const f=B.frame(x,z,k>0?atan2(-M[1],-M[0])+PI:atan2(-M[1],-M[0]),0)
   B.box('sheet',0x868b8c,f,0,y+.02,.02,.62,.62,.03,{soft:0});B.sign(f,'limit',0,y,.045,.68,.68,{cut:true})
   if(k>0){B.box('sheet',0xa3603a,f,-1.5,y+.2,.02,.34,.24,.02,{soft:0});B.box('sheet',0xcfcbc0,f,1.6,y+.12,.02,.5,.4,.012,{soft:0})}
  }
  {const q=at(OPENING.east-.02,1.5,0),x=q[0]+O[0],z=O[1]-q[1],y=g(...q)+.75;B.at('grafit',x,z,y);const f=B.frame(x,z,atan2(-S[1],-S[0]),0);B.sign(f,'tag',0,y,.02,2.1,.92,{cut:true})}
  root.userData.signs=B;B.commit()
 }
 // Shoes and grass read the paved triangles from the list of chunks (nature.js grassMask).
 const pos=[];for(const v of proxy)for(const k of [0,1,2,0,2,3])pos.push(v[k][0]+O[0],v[k][2],O[1]-v[k][1])
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2))
 geo.computeVertexNormals();geo.computeBoundingSphere()
 const copy=new T.Mesh(geo,mats.path);copy.name='Podvožnjak Bosanska, hodna ploha';copy.visible=false;copy.userData.replaced=true
 chunks.push([copy,geo.boundingSphere,false])
 return {root,close:K.close,proxy,signs:root.userData.signs}
}
