// JU Druga osnovna škola Živinice, OSM way 238690823. The outline and its place are surveyed. No
// photograph of the fronts was found: windows, colours, yard and fence are estimates of a town
// school of this size, status 'estimated'.
import {kit,finishOf,inside} from './school-kit.js'
import {addFixture,addPost} from './fixture-lights.js'
const S1=m=>m?m.A[0]+m.d[0]*m.c:15
const {hypot,atan2,max,min,floor,cos,sin}=Math
const ID=238690823
export function secondSchool(city){
 const {T,D,scene,ground}=city,hit=D.blocks.find(b=>b[1]===ID)
 if(!hit)return
 const O=[313.38,233.5],a=atan2(259.55-233.5,331.79-313.38),f={x:O[0],z:O[1],c:cos(a),s:-sin(a)}
 // s runs along the west front to the south, t grows towards the street in the west.
 const k=kit(city,f),{box,wall,poly,pave,kerb,tube,ball,g,fine,bar}=k
 const local=(x,z)=>{const u=x-f.x,v=z-f.z;return [u*f.c-v*f.s,u*f.s+v*f.c]}
 const plan=hit[0].map(p=>local(...p)),floorY=max(...hit[0].map(p=>ground(...p)))+.12,low=min(...hit[0].map(p=>ground(...p)))-.3
 const H=3.2,N=3,top=floorY+.35+H*N+.55
 let turn=0;plan.forEach(([x,y],i)=>{const [u,v]=plan[(i+1)%plan.length];turn+=x*v-u*y})
 // The air must lie on the right hand of kit.wall.
 const line=turn>0?plan.slice().reverse():plan
 let main=null
 line.forEach((p,i)=>{
  const q=line[(i+1)%line.length],l=hypot(q[0]-p[0],q[1]-p[1]),d=[(q[0]-p[0])/l,(q[1]-p[1])/l],n=[-d[1],d[0]]
  const mid=[(p[0]+q[0])/2+n[0]*.3,(p[1]+q[1])/2+n[1]*.3]
  if(inside(plan,...mid))return
  const off=.14,A=[p[0]+n[0]*off-d[0]*off,p[1]+n[1]*off-d[1]*off],B=[q[0]+n[0]*off+d[0]*off,q[1]+n[1]*off+d[1]*off],L=l+2*off
  const front=n[1]>.8&&l>25,count=max(0,floor((L-1.2)/3.1)),holes=[]
  const w=2.1,step=count?L/count:0,door=front?floor(count/2):-1
  for(let j=0;j<count;j++)for(let e=0;e<N;e++){
   const c=step*(j+.5),y=floorY+.35+H*e
   if(j===door&&e===0){holes.push({u:c-1.25,U:c+1.25,y:floorY,Y:y+2.45,door:true});main={A,d,n,c}}
   else holes.push({u:c-w/2,U:c+w/2,y:y+.95,Y:y+2.7})
  }
  const face=wall('cream',A,B,low,top,holes,{skin:[[floorY+.3,'plinth'],[floorY+.35+H,'peachLow'],[floorY+.35+H+.22,'fascia']]})
  for(const h of holes){
   const W=(u,y,o)=>face.W(u,y,o),out=face.out,rect=(key,u,U,y,Y,o)=>poly(key,[W(u,y,o),W(U,y,o),W(U,Y,o),W(u,Y,o)],out)
   rect('room',h.u,h.U,h.y,h.Y,-.125);rect('glass',h.u,h.U,h.y,h.Y,-.09)
   // reveals and sill
   const mm=(m,n)=>m.map((v,j)=>(v+n[j])/2)
   for(const u of h.door?[h.u,(h.u+h.U)/2,h.U]:[h.u,h.u+(h.U-h.u)/3,h.u+(h.U-h.u)*2/3,h.U])bar('frame',W(u,h.y,-.06),W(u,h.Y,-.06),.075,.07)
   for(const y of h.door?[h.y+2.05,h.Y]:[h.y,h.y+(h.Y-h.y)*.7,h.Y])bar('frame',W(h.u,y,-.06),W(h.U,y,-.06),.07,.075)
   if(!h.door)bar('sill',W(h.u-.06,h.y-.03,.05),W(h.U+.06,h.y-.03,.05),.16,.05)
  }
  bar('whiteSheet',[A[0],top+.03,A[1]],[B[0],top+.03,B[1]],.5,.07)
 })
 poly('flatRoof',plan.map(p=>[p[0],top-.25,p[1]]),[0,1,0])
 const Q=.05
 if(main){
  const {A,d,n,c}=main,P=(u,o,y)=>[A[0]+d[0]*(c+u)+n[0]*o,y,A[1]+d[1]*(c+u)+n[1]*o],F=(u,o)=>{const p=P(u,o,0);return [p[0],p[2]]}
  // entrance: landing with two steps, canopy on posts, the board with the name
  for(const [o,y] of [[2.7,floorY-.02],[3.05,floorY-.17],[3.4,floorY-.32]])k.prism('step',[F(-2.6,0),F(2.6,0),F(2.6,o),F(-2.6,o)],low,y)
  k.prism('canopyRim',[F(-2.7,.02),F(2.7,.02),F(2.7,2.7),F(-2.7,2.7)],floorY+2.95,floorY+3.2,{bottom:true})
  for(const u of [-2.4,2.4])bar('steel',P(u,2.45,floorY-.02),P(u,2.45,floorY+2.95),.12)
  const cv=typeof document!=='undefined'?document.createElement('canvas'):null
  if(cv){
   cv.width=1024;cv.height=128;const x=cv.getContext('2d');x.fillStyle='#f3f1ea';x.fillRect(0,0,1024,128);x.strokeStyle='#23426f';x.lineWidth=6;x.strokeRect(8,8,1008,112)
   x.fillStyle='#23426f';x.font='700 58px Arial';x.textAlign='center';x.textBaseline='middle';x.fillText('JU DRUGA OSNOVNA ŠKOLA ŽIVINICE',512,66,960)
   const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
   const s=new T.Mesh(new T.PlaneGeometry(7.2,.9),new T.MeshStandardMaterial({map,roughness:.6}));s.name='Druga osnovna · natpis'
   const p=P(0,.07,floorY+3.62),w=k.at(p[0],p[2]),e=k.at(p[0]+n[0],p[2]+n[1]);s.position.set(w[0],p[1],w[1]);s.rotation.y=atan2(e[0]-w[0],e[1]-w[1]);scene.add(s)
  }
  // the yard between the front and the street
  const S0=A[0]+d[0]*c
  pave('paving',[[-2,.15],[-2,6],[33,6],[33,.15]],Q,{skirt:'kerb'})
  pave('paving',[[S0-1.8,6],[S0-1.8,24.5],[S0+1.8,24.5],[S0+1.8,6]],Q,{skirt:'kerb'})
 }
 // playground: court with lines, two goals, two hoops
 const C=[20.5,9,44.5,22.5]
 pave('lot',[[C[0],C[1]],[C[2],C[1]],[C[2],C[3]],[C[0],C[3]]],Q,{skirt:'kerb'})
 const stroke=(a,b)=>{const l=hypot(b[0]-a[0],b[1]-a[1]),x=-(b[1]-a[1])/l*.04,z=(b[0]-a[0])/l*.04;pave('line',[[a[0]+x,a[1]+z],[b[0]+x,b[1]+z],[b[0]-x,b[1]-z],[a[0]-x,a[1]-z]],Q+.014,{step:2})}
 const [s0,t0,s1,t1]=[C[0]+.8,C[1]+.8,C[2]-.8,C[3]-.8],sm=(s0+s1)/2,tm=(t0+t1)/2
 for(const [p,q] of [[[s0,t0],[s1,t0]],[[s1,t0],[s1,t1]],[[s1,t1],[s0,t1]],[[s0,t1],[s0,t0]],[[sm,t0],[sm,t1]]])stroke(p,q)
 const ringLine=k.ring(sm,tm,1.8,24);ringLine.forEach((p,i)=>stroke(p,ringLine[(i+1)%24]))
 const post=(s,t,r=.12)=>D.circles?.push([...k.at(s,t),r])
 for(const [s,o] of [[s0,-1],[s1,1]]){
  const y=g(s,tm)+Q
  tube('white',[[s,y,tm-1.5],[s,y+2,tm-1.5],[s,y+2,tm+1.5],[s,y,tm+1.5]],.045,8)
  for(const e of [-1.5,1.5]){tube('white',[[s,y+2,tm+e],[s+o*.9,y,tm+e]],.025,6);post(s,tm+e)}
  bar('hoopBlue',[s+o*.55,y,tm],[s+o*.55,y+3.5,tm],.12);box('white',s+o*.3-.03,y+2.9,tm-.9,s+o*.3+.03,y+3.95,tm+.9)
  tube('orange',k.ring(s+o*.02,tm,.225,16).map(p=>[p[0],y+3.05,p[1]]),.012,6)
 }
 for(const [s,t] of [[S1(main)-3,7.5],[S1(main)+3,7.5],[S1(main)-2.6,18],[45.5,9],[19.5,22.5]]){const y=g(s,t);tube('steel',[[s,y,t],[s,y+3.6,t]],.05,8);ball('lamp',s,y+3.8,t,.2);const [x,z]=k.at(s,t);addFixture(scene,{x,y:y+3.7,z},0xffe6c4,10,3);addPost(scene,{x,y:y+3.7,z});post(s,t)}
 // flags, seats, bins, fence along the street with an open gate
 for(const [i,s] of [2.2,4,5.8].entries()){const y=g(s,8);tube('steel',[[s,y,8],[s,y+7,8]],.045,8);post(s,8);poly(['flagBlue','flagWhite','flagYellow'][i],[[s+.05,y+6.8,8.01],[s+1.6,y+6.7,8.16],[s+1.6,y+5.8,8.16],[s+.05,y+5.8,8.01]],[0,0,1]);poly(['flagBlue','flagWhite','flagYellow'][i],[[s+.05,y+6.8,8],[s+1.6,y+6.7,8.15],[s+1.6,y+5.8,8.15],[s+.05,y+5.8,8]],[0,0,-1])}
 for(const s of [1.5,6,24,29]){const y=g(s,5.2)+Q;for(const e of [-.7,.7])box('slab',s+e-.08,y,5,s+e+.08,y+.42,5.4);for(const e of [-.13,.02,.17])box('bench',s-.95,y+.42,5.2+e-.06,s+.95,y+.47,5.2+e+.06);post(s-.5,5.2,.3);post(s+.5,5.2,.3)}
 const gate=main?main.A[0]+main.d[0]*main.c:15
 for(let s=-6;s<46;s+=2.5){
  if(s+2.5>gate-2.2&&s<gate+2.2)continue
  const t=24.4,y=g(s,t),Y=g(s+2.5,t)
  box('slabOld',s,min(y,Y)-.3,t-.1,s+2.5,max(y,Y)+.28,t+.1);bar('greenDark',[s,y+.2,t],[s,y+1.35,t],.06)
  for(const h of [.45,1.28])bar('greenDark',[s,y+h,t],[s+2.5,Y+h,t],.035)
  for(let j=1;j<17;j++)bar('greenDark',[s+j*2.5/17,y+(Y-y)*j/17+.3,t],[s+j*2.5/17,y+(Y-y)*j/17+1.36,t],.018)
  for(let j=0;j<5;j++)post(s+.25+j*.5,t,.26)
 }
 if(D.trees)for(const [s,t,h] of [[-4,12,8],[-4,20,9],[3,21,7.5],[9,22,8],[8,13,7],[47,12,8.5],[47,20,8]]){const p=k.at(s,t);if(!D.trees.some(q=>hypot(q[0]-p[0],q[1]-p[1])<3))D.trees.push([p[0],p[1],h,'linden'])}
 const body=new T.Group(),detail=new T.Group();body.name='Druga osnovna škola';detail.name='Druga osnovna škola · detalji'
 k.finish(body,detail,finishOf(city),'Druga osnovna');scene.add(body,detail)
}
