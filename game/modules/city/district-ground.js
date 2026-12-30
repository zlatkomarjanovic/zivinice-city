// Ground finish of the first district: kerbs and edgings along every exposed
// border of the paving, worn paint, bay numbers, repairs, covers and gullies,
// the checker skirt of the tower and the street lights of the M-18 side.
// Coordinates are the BKC frame of culture.js, heights come from the walked
// surface. Evidence: Drone 414.6 to 441.3 s, .venv/study/district.md 6 to 11.
import {districtKit} from './district-kit.js'
import {addFixture,addPost} from './fixture-lights.js'
const {hypot,cos,sin,PI,min,max,ceil,round}=Math
const concrete=0xb4b1a8,edging=0xa9a69c

// Lamp columns: single arm along the M-18, double arm along the promenade.
// Places read from the drone frames, good to about a metre.
export const districtLamps=[[14.6,-125.2],[44.6,-124.3],[74.6,-123.2],[24.9,-61.6],[26.3,-33.4],[31.4,-7.8]]
export function districtGround(o){const run=districtGroundSteps(o);for(;;){const r=run.next();if(r.done)return r.value}}
export function* districtGroundSteps({city,court,rim,fork,surface,topAt,inLane,patches,buildings,rows,paint,towerAt,crossings}){
 const {T,D,scene,ground}=city
 const X=-167.55,Z=-683.49,A=.585,C=cos(A),S=sin(A)
 const local=([x,z])=>[(x-X)*C+(z-Z)*S,(z-Z)*C-(x-X)*S]
 const base=ground(X,Z)
 const kit=districtKit(city,'Park'),F=kit.frame((u,y,v)=>[u,y,v])
 const lv=(u,v)=>{const [x,z]=court(u,v);return ground(x,z)-base+surface(x,z)}
 let seed=4711
 const rnd=(a=1,b=0)=>{seed=(seed*16807)%2147483647;return b+(a-b)*seed/2147483647}
 const shade=(hex,k)=>{const q=v=>max(0,min(255,round(v*k)));return q(hex>>16)<<16|q(hex>>8&255)<<8|q(hex&255)}

 // ------------------------------------------------------------- decals
 // A print lying on the ground. "up" points to the top of the print as seen
 // by the reader. Long prints are cut so that they follow the camber.
 function print(name,u,v,w,h,up=[0,-1],{tint=0xffffff,lift=.014,near=true,n=max(1,ceil(max(w,h)/2.2))}={}){
  const l=hypot(...up),dx=up[0]/l,dz=up[1]/l,r=kit.region(name)
  const at=(a,b)=>{const p=u-dz*(a-.5)*w+dx*(b-.5)*h,q=v+dx*(a-.5)*w+dz*(b-.5)*h;return [p,lv(p,q)+lift,q]}
  const uv=(a,b)=>[r[0]+(r[2]-r[0])*a,r[1]+(r[3]-r[1])*b]
  const nx=max(1,round(n*w/max(w,h))),ny=max(1,round(n*h/max(w,h)))
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
   const a=i/nx,b=(i+1)/nx,c=j/ny,d=(j+1)/ny
   F.sheet('wear',tint,at(a,c),at(b,c),at(b,d),at(a,d),{uv:[uv(a,c),uv(b,c),uv(b,d),uv(a,d)],near})
  }
 }
 // Painted stripe from a to b, worn through, following the ground.
 const stripe=(a,b,w,name='line',tint=0xffffff)=>{
  const l=hypot(b[0]-a[0],b[1]-a[1]),n=max(1,round(l/4.6))
  for(let i=0;i<n;i++){const t=(i+.5)/n;print(name,a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,l/n,w,[(b[1]-a[1])/l,-(b[0]-a[0])/l],{tint,near:false})}
 }
 for(const [a,b,w,name] of paint){yield;stripe(a,b,w,name)}

 // -------------------------------------------------------------- kerbs
 // Walk every border of every paved patch. A pavement above asphalt gets a
 // kerbstone, asphalt beside a lawn a raised one, a path in the grass a thin
 // edging. Nothing where two pavements meet, inside walls or on a road.
 const roads=(D.roads||[]).filter(r=>r[0]==='road').map(([,w,p])=>[w,p.map(local)]).filter(([,p])=>p.some(([u,v])=>u>-90&&u<110&&v>-150&&v<50))
 // Both kerb probes use gaps below half a metre. Index each segment
 // with a margin, then keep the exact distance check at the boundary.
 const lanes=new Map()
 for(const [w,p] of roads)for(let i=1;i<p.length;i++){
  const [a,b]=p[i-1],[x,y]=p[i],dx=x-a,dz=y-b,r=w/2+.5
  const segment={a,b,dx,dz,len:dx*dx+dz*dz||1,half:w/2}
  for(let j=Math.floor((min(b,y)-r)/8);j<=Math.floor((max(b,y)+r)/8);j++){
   if(!lanes.has(j))lanes.set(j,[])
   lanes.get(j).push(segment)
  }
 }
 function onRoad(u,v,gap){
  const row=lanes.get(Math.floor(v/8))
  if(!row)return false
  for(let i=0;i<row.length;i++){
   const {a,b,dx,dz,len,half}=row[i],t=max(0,min(1,((u-a)*dx+(v-b)*dz)/len))
   if(hypot(a+dx*t-u,b+dz*t-v)<half+gap)return true
  }
  return false
 }
 const inRing=(ring,u,v)=>{let yes=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [a,b]=ring[i],[c,d]=ring[j];if((b>v)!==(d>v)&&u<a+(v-b)*(c-a)/(d-b))yes=!yes}return yes}
 const indoors=(u,v)=>buildings.some(r=>inRing(r,u,v))
 const what=(u,v)=>{
  const [x,z]=court(u,v)
  if(indoors(u,v))return 'wall'
  if(inLane(x,z))return 'road'
  const p=topAt(x,z)
  if(p)return p.stone?'stone':'asphalt'
  return onRoad(u,v,.35)?'road':'grass'
 }
 // Spills and cracks belong to hard ground. Over a lawn they read as holes.
 const stain=(name,u,v,...rest)=>{if(what(u,v)!=='grass')print(name,u,v,...rest)}
 const dropped=(u,v)=>crossings.some(([a,b,l,w])=>u>a-.2&&u<a+l+.2&&Math.abs(v-b)<w)
 let kerbs=0
 // The outer kerb returns into a lowered, flush apron at the crossing.
 // Its inner edge encloses the planting without a break at the three bends.
 for(const p of [rim,fork]){
  yield
  if(!p)continue
  const ring=p.points.map(local),pts=[]
  for(let i=0;i<ring.length;i++){
   const [a,b]=ring[i],[x,z]=ring[(i+1)%ring.length],n=ceil(hypot(x-a,z-b)/.36)
   for(let j=0;j<n;j++){
    const u=a+(x-a)*j/n,v=b+(z-b)*j/n
    const [X1,Z1]=court(u,v)
    const drop=p===rim?max(0,min(1,(u-17.65)/1.18,(1.87-Math.abs(v+29.4))/.77)):0
    pts.push([u,v,ground(X1,Z1)-base+.171-.05*drop*drop*(3-2*drop)])
   }
  }
  F.trim('kerb',p===rim?concrete:edging,pts,[[.015,-.084],[.015,.006],[0,.023],[-.105,.023],[-.12,.008],[-.12,-.016]],{side:1,closed:true})
  kerbs+=pts.length
 }
 for(const p of patches){
  if(p===rim||p.lane||p.turf)continue
  yield
  const ring=p.points.map(local),area=ring.reduce((s,[a,b],i)=>{const [c,d]=ring[(i+1)%ring.length];return s+a*d-c*b},0)
  if(!ring.some(([u,v])=>u>-58&&u<84&&v>-120&&v<27))continue
  const kinds=[]
  for(let i=0;i<ring.length;i++){
   const a=ring[i],b=ring[(i+1)%ring.length],l=hypot(b[0]-a[0],b[1]-a[1]),n=max(1,ceil(l/.24))
   if(l<.05)continue
   // outward normal
   const k=area>0?1:-1,nx=k*(b[1]-a[1])/l,nz=-k*(b[0]-a[0])/l
   for(let j=0;j<n;j++){
    const at=t=>[a[0]+(b[0]-a[0])*t/n,a[1]+(b[1]-a[1])*t/n],m=at(j+.5)
    const [ix,iz]=court(m[0]-nx*.1,m[1]-nz*.1)
    let kind=null
    if(topAt(ix,iz)===p&&!inLane(ix,iz)&&!indoors(m[0]-nx*.1,m[1]-nz*.1)&&!onRoad(m[0],m[1],.1)){
     const o=what(m[0]+nx*.13,m[1]+nz*.13)
     if(p.stone)kind=o==='road'||o==='asphalt'?(dropped(...m)?'drop':'kerb'):o==='grass'?'edge':null
     else kind=o==='grass'?'raised':null
    }
    kinds.push({kind,a:at(j),b:at(j+1),n:[nx,nz]})
   }
  }
  // chains of equal pieces
  for(let i=0;i<kinds.length;){
   const s=kinds[i]
   if(!s.kind){i++;continue}
   let j=i+1
   while(j<kinds.length&&kinds[j].kind===s.kind)j++
   const list=kinds.slice(i,j);i=j
   // a chip between two patches is no kerbstone
   if(list.reduce((t,q)=>t+hypot(q.b[0]-q.a[0],q.b[1]-q.a[1]),0)<.36)continue
   // Borders are read every 24 cm, so that a stone stops at the corner and does
   // not run over the next walk. Stones stay about a metre long.
   for(let k=0,run=0;k<list.length;k++){
    const q=list[k],w=list[k+1],len=hypot(q.b[0]-q.a[0],q.b[1]-q.a[1])
    run+=len
    if(w&&run+hypot(w.b[0]-w.a[0],w.b[1]-w.a[1])<1.02&&w.n[0]*q.n[0]+w.n[1]*q.n[1]>.9999){list.splice(k--,2,{kind:q.kind,a:q.a,b:w.b,n:q.n});run-=len}
    else run=0
   }
   const path=[list[0].a,...list.map(q=>q.b)]
   const inner=(q,n)=>{const [x,z]=court(q[0]-n[0]*.06,q[1]-n[1]*.06);const h=surface(x,z);return ground(x,z)-base+(h||p.y)}
   const pts=path.map((q,k)=>[q[0],q[1],inner(q,(list[k]||list[k-1]).n)])
   const side=area>0?1:-1,c=shade(s.kind==='edge'?edging:concrete,rnd(1.06,.94))
   const sec=s.kind==='raised'?[[.03,-.14],[.03,.085],[.012,.105],[-.085,.105],[-.1,.09],[-.1,-.02]]
    :s.kind==='edge'?[[.02,-.12],[.02,.0],[.008,.014],[-.045,.014],[-.05,-.02]]
    :s.kind==='drop'?[[.03,-.12],[.03,-.022],[.0,.004],[-.12,.008],[-.12,-.02]]
    :[[.025,-.14],[.025,.006],[.006,.026],[-.115,.026],[-.12,-.02]]
   F.trim('kerb',c,pts,sec,{side,bare:true});kerbs+=list.length
   // open joint every metre
   const top=sec[2][1],w0=sec.at(-1)[0],w1=sec[1][0]
   for(let k=1;k<pts.length;k++){
    const [u,v,y]=pts[k],n=list[k-1].n,tx=-n[1]*.004,tz=n[0]*.004,q=(d,e,h)=>[u+n[0]*d+tx*e,y+h,v+n[1]*d+tz*e]
    F.face('plain',0x5b574e,[q(w0,-1,top+.002),q(w0,1,top+.002),q(w1-.018,1,top+.002),q(w1-.018,-1,top+.002)],{near:true,up:[0,1,0]})
    if(s.kind!=='edge')F.face('plain',0x4f4b44,[q(w1+.001,-1,-.1),q(w1+.001,1,-.1),q(w1+.001,1,top-.02),q(w1+.001,-1,top-.02)],{near:true,up:[n[0],0,n[1]]})
   }
  }
 }

 // ------------------------------------------------ parking bays in rows
 // One yellow number at the mouth of each bay, read from the aisle.
 yield
 for(const {n,at,head,first=1} of rows)for(let i=0;i<n;i++){
  if(!i)yield
  const m=at(i),h=head(i),l=hypot(h[0]-m[0],h[1]-m[1]),up=[(h[0]-m[0])/l,(h[1]-m[1])/l]
  if(i+first<=16)print('n'+(i+first),m[0]+up[0]*.42,m[1]+up[1]*.42,.44,.44,up)
  if((i*7+n)%3===0)stain(i%2?'oil1':'oil2',m[0]+up[0]*rnd(3.4,2.2),m[1]+up[1]*rnd(3.4,2.2),1.1,1.1,up,{tint:0xffffff})
  if((i*5+n)%4===1)print('leaves',h[0]-up[0]*.75,h[1]-up[1]*.75,1.9,.9,[-up[0],-up[1]])
 }

 // -------------------------------------------------- repairs and stains
 const road=[[-30,-91.8,.0],[-8,-92.1,.1],[18.1,-74,1.5],[18.6,-58,1.5],[20,-36,1.35],[25.6,-10,1.2],[29.5,6,1.3],[-20,-47.2,.02],[4,-47.7,.2],[-53.6,-26,1.55],[-54.2,-66,1.55],[75.5,-54,1.4],[60,-22,.9],[42,-8,.6],[78.5,-72,1.4]]
 road.forEach(([u,v,a],i)=>{
  const up=[cos(a),sin(a)]
  stain('crack2',u+rnd(1,-1),v+rnd(.6,-.6),5.6,2.8,up,{near:false})
  stain(i%3?'patch2':'patch1',u+rnd(6,3),v+rnd(.7,-.7),i%3?2.3:3.1,i%3?1.5:2.2,i%2?up:[-up[1],up[0]],{tint:i%2?0x4c4b49:0x6a6864,near:false})
  if(i%2)stain('pond',u-rnd(6,3),v+rnd(.6,-.6),3.4,2.6,up,{near:false})
 })
 for(const [u,v,w] of [[2,-6.5,0],[-14,12.4,0],[14,12.6,0],[30,-92,0],[-9,-79.5,0],[22,-100,0],[44,-114.5,0],[60,-111.8,0],[50,-78.6,0],[70,-20,0]]){
  stain('pond',u,v,4.2,3,[1,.2],{near:false});stain('crack2',u+2.4,v+.7,4.6,2.2,[.3,1],{near:false})
 }
 for(const [u,v] of [[10,9.1],[-1,17.2],[16.4,.9],[22.4,-41.5],[21.6,-63],[7.5,-57],[-20,-57.4],[23.4,-10.4]])stain('pond',u,v,2.6,2,[1,.4],{tint:0xc9c2b4})
 // Trodden corners and thin spots in the lawns.
 for(const [u,v,w,h,a] of [[29.6,-45.6,4.4,2.2,.3],[33.4,-62.4,5.2,2.4,1.1],[27.4,-66.8,3.6,1.7,.2],[45.4,-72.8,4.8,2,.5],[58.6,-73.6,4,1.8,.1],[35.6,-28.2,3.6,1.8,.9],[50.2,-28.4,4.4,2.1,.4],[31.6,-13.4,3.8,1.9,1.4],[13.2,-42.9,3.8,1.9,.2],[8.6,-44.2,3,1.4,.1],[64.4,-52.4,4.4,2.2,1.3],[67.6,-66,3.8,1.8,1.2],[37.4,-40.6,3.6,1.7,.4],[42.6,-23.2,3.2,1.6,.8],[36.4,-79.4,4,1.9,.2]]){
  const [x,z]=court(u,v)
  if(what(u,v)==='grass'||!topAt(x,z))print('bare',u,v,w,h,[cos(a),sin(a)],{lift:.022,near:false,n:4})
 }

 // ------------------------------------------------- covers and gullies
 const iron=0x55554f
 const cover=(u,v)=>{
  const y=lv(u,v)
  F.lathe('kerb',0x8f8c83,u,y-.03,v,[[.44,0],[.44,.036],[.34,.04],[.335,.03]],{sides:28})
  F.lathe('sheet',iron,u,y-.02,v,[[.33,.022],[.325,.027],[.29,.028],[.285,.022],[.02,.024],[0,.024]],{sides:28})
  for(let i=-3;i<=3;i++){const l=.25*Math.sqrt(1-(i/4)**2);F.box('sheet',0x6b6b64,u,y+.006,v+i*.072,2*l,.007,.024,{near:true,bevel:.002});}
  for(const s of [-1,1])F.box('plain',0x23231f,u+s*.2,y+.0085,v,.05,.004,.02,{near:true,bevel:0})
  stain('pond',u+.05,v,1.5,1.5,[1,.3],{lift:.006})
 }
 yield
 for(const [u,v] of [[2.6,-47.3],[18.5,-69.4],[20.4,-34.2],[-30.4,-92.3],[29.2,10.4],[-53.2,-23.6],[14.6,16.6],[-24,-51.3],[76.6,-58.5],[40.6,-6.6],[11.2,-97.6],[52,-112.6],[21.8,-60.2],[2.4,12.6],[24.2,-45.2]])cover(u,v)
 // Square chamber of the water line, a loose slab in a cast collar.
 const chamber=(u,v,a=0)=>{
  const y=lv(u,v),o={rot:[0,a,0]},c=shade(0xaaa79c,rnd(1.05,.92))
  F.box('cast',c,u,y+.03,v,1.02,.24,1.02,{...o,bevel:.02});F.box('cast',shade(c,.88),u,y+.165,v,.8,.045,.8,{...o,bevel:.012})
  for(const s of [-1,1])F.tube('sheet',0x6e4a34,[[u+s*.2-.045,y+.19,v],[u+s*.2-.04,y+.21,v],[u+s*.2+.04,y+.21,v],[u+s*.2+.045,y+.19,v]],.012,{near:true,sides:5})
  print('moss',u,v+.75,1.8,.7,[0,-1],{lift:.02})
 }
 for(const [u,v,a] of [[36.6,-76.4,.1],[38.4,-75.2,.12],[30.4,-60.6,.05],[31.6,-32.6,.5],[48.6,-22.6,.4],[63.6,-70.2,.1],[14.2,-36.6,.7]])if(!inLane(...court(u,v)))chamber(u,v,a)
 // Gully against the kerb: frame, seven bars, a dark shaft below.
 const gully=(u,v,a)=>{
  const y=lv(u,v),c=cos(a),s=sin(a),at=(p,q)=>[u+c*p-s*q,v+s*p+c*q],o={rot:[0,-a,0]}
  const bar=(p,q,w,d,h,k=.016)=>{const [x,z]=at(p,q);F.box('sheet',h,x,y+.004,z,w,k,d,{...o,near:true,bevel:.003})}
  const [x,z]=at(0,0);F.box('plain',0x191a19,x,y-.002,z,.46,.01,.32,{...o,bevel:0})
  for(const d of [-1,1]){bar(0,d*.17,.52,.035,iron);bar(d*.245,0,.035,.34,iron)}
  for(let i=-3;i<=3;i++)bar(i*.062,0,.022,.31,0x63635c)
 }
 for(const [u,v,a] of [[16.35,-73.2,1.52],[17.2,-53.6,1.52],[21.4,-32.6,1.3],[24.7,-17.8,1.25],[-12,-48.9,.02],[-36,-48.9,.02],[-20,-90.2,0],[-51.9,-34,1.57],[-51.9,-9,1.57],[8,18.6,.05],[-14,18.2,.05]])gully(u,v,a)

 // --------------------------------------------- checker skirt of the tower
 // Terracotta and ochre squares inside a darker border, 30 cm,
 // laid on the park side and
 // round the corner towards the hall (Drone 414.6 s).
 {
  const g=.3,cream=0xd9bd86,red=0xb0694f
  function* lay(s0,s1,d0,d1){
   const nx=round((s1-s0)/g),ny=round((d1-d0)/g)
   for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
    if(!(i&7)&&!j)yield
    const p=[[0,1],[1,1],[1,0],[0,0]].map(([a,b])=>{const [u,v]=towerAt(s0+(i+a)*g-(a?.006:-.006),d0+(j+b)*g-(b?.006:-.006));return [u,lv(u,v)+.012,v]})
    const rim=!i||!j||i===nx-1||j===ny-1
    F.sheet('slab',shade(rim?0x9c5a46:(i+j)%2?cream:red,rnd(1.07,.93)),...p)
   }
  }
  yield* lay(-1.8,38.4,.12,1.62)
  yield* lay(-1.8,-.3,-16.98,.12)
 }

 // -------------------------------------------------------- street lights
 // Single arm on the M-18 verge, green-grey paint over galvanised steel.
 const lens=[]
 const lamp=(u,v,a,{h=8.2,arm=1.5,color=0x77827c,double=false}={})=>{
  const y=lv(u,v),dx=cos(a),dz=sin(a),q={sides:10}
  F.box('cast',0x9c998f,u,y+.03,v,.5,.22,.5,{bevel:.03,rot:[0,-a,0]})
  F.lathe('sheet',color,u,y+.14,v,[[.15,0],[.15,.02],[.085,.03],[.08,1.4],[.066,1.46],[.045,h]],{sides:12})
  F.box('sheet',shade(color,.9),u+dx*.075,y+.95,v+dz*.075,.02,.42,.1,{near:true,bevel:.004,rot:[0,-a,0]})
  for(let i=0;i<4;i++){const b=a+PI/4+i*PI/2;F.lathe('zinc',0x8d8d88,u+cos(b)*.15,y+.155,v+sin(b)*.15,[[.016,0],[.016,.03],[0,.03]],{near:true,sides:6})}
  for(const s of double?[1,-1]:[1]){
   const P=(d,e)=>[u+dx*s*d,y+.14+h+e,v+dz*s*d]
   F.tube('sheet',color,double?[P(0,-.5),P(.5,.05),P(1.05,.62)]:[P(0,-.06),P(.12,.28),P(.5,.52),P(arm,.66)],.055,q)
   const e=double?1.2:arm+.3,l=P(e,double?.7:.68)
   F.box('sheet',double?color:0x9aa19c,...l,.72,.09,.27,{bevel:.03,rot:[0,-a,0]});F.box('plain',0xe9e4d2,l[0],l[1]-.05,l[2],.5,.02,.19,{near:true,bevel:.004,rot:[0,-a,0]})
   lens.push([l[0],l[1]-.1,l[2]])
  }
 }
 yield
 for(const [u,v] of districtLamps.slice(0,3)){yield;lamp(u,v,-PI/2)}
 for(const [i,[u,v]] of districtLamps.slice(3).entries()){yield;lamp(u,v,[.02,.1,.3][i],{h:6.1,color:0x33291f,double:true})}
 for(const [u,y,v] of lens){const [x,z]=court(u,v);addFixture(scene,{x,y:y+base,z},0xffd9a6,14,3.4);addPost(scene,{x,y:y+base,z},6,.8)}

 const body=new T.Group(),detail=new T.Group()
 for(const g of [body,detail]){g.position.set(X,base,Z);g.rotation.y=-A;scene.add(g)}
 body.name='Park | ground finish';detail.name='Park | ground detail'
 yield* kit.finishSteps(body,detail)
 body.traverse(m=>{
  if(m.isMesh&&/kerb|slab/.test(m.name))m.castShadow=false
  if(m.isMesh&&m.name==='Park kerb')m.userData.live=true
 })
 return {kerbs,tick(x,z,alt){
  const d=hypot(x+130,z+725)
  body.visible=d<520+min(alt,900);detail.visible=d<150&&alt<70
 }}
}
