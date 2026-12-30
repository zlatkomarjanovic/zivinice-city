// The two houses opposite the school on Školska, solved in the drone film of 2026.
// 238965764: pale pink, wine red barrel roof, round balcony towards the street.
// 238965762: brown tiled gable with stacked round balconies, a shop with a terrace on its roof
// and the lower corner part with a dark seam roof, which the map data does not hold.
// Frames: s along the street (A) or the ridge (B), t away from the street, y absolute.
import {kit,finishOf,turned,place,plan,inside,runs} from './school-kit.js'
const {PI,cos,sin,sqrt,hypot,abs,min,max,round,ceil}=Math
export const pink=turned(-437.85,-696.2,.2817),corner=turned(-454,-696.1,.3391)
export const ids={pink:238965764,corner:238965762}
const put=(f,p)=>p.map(q=>place(f,...q))
// Until December 2026: hipped roof and eleven vertices for the pink house (map outline), the
// map outline without the shop and the corner part for the other one.
export const outline={pink:put(pink,[[-5.35,5.7],[-5.35,-5.7],[5.35,-5.7],[5.35,5.7]]),
 corner:put(corner,[[-2.1,5.5],[-2.1,-5.05],[-18.2,-6.05],[-27.4,-5.2],[-27.4,5.5]])}
const yard=[[-2.1,-5.95],[3,-5.85],[3.2,-4.6],[2.5,4],[1.8,11.9],[-5.3,11.6],[-5.3,5.5],[-2.1,5.5]]
const ramp=[[-3.4,-5.7],[-.3,-5.7],[-.4,-10],[-3.5,-10.2]]
const link=[[3.1,-4.7],[2.5,4],[1.75,12],[-5.3,11.7]]
// The clipped trees and the low white fence stand 2 m closer to the house than in the film:
// Školska is that much wider here. The gap leads over the red ramp to the door.
const hedge=[[[10.9,-4.2],[7.8,-6.6],[4.8,-8.5],[1.4,-9.35],[-.1,-9.45]],[[-3.7,-9.5],[-6.5,-9.4],[-10.2,-9.1]]]
const posts=[-2.7,2.5].map(s=>[s,-7.6])
export const clipped=[[8.9,-4.6],[6.9,-6.3],[4.9,-7.6],[-4.9,-8.5],[-6.8,-8.5],[-8.8,-8.4]].map(([s,t],i)=>[...place(pink,s,t),2.9+.25*i,'thuja'])
export function prepareHouses(D){
 for(const [k,id] of Object.entries(ids)){const b=D.blocks.find(q=>q[1]===id);if(b)b[0]=outline[k].map(p=>p.slice())}
 for(const q of runs(corner,link))D.blocks.push([q,'school-house-fence-'+D.blocks.length])
 for(const line of hedge)for(const q of runs(pink,line))D.blocks.push([q,'school-house-fence-'+D.blocks.length])
 for(const p of posts)D.circles.push([...place(pink,...p),.2])
}
export function housesPaved(x,z){
 const a=plan(corner,x,z),b=plan(pink,x,z)
 return inside(yard,...a)||inside(ramp,...b)
}
export function schoolHouses(city,body,detail){
 let count=0
 // ---- pink house with the barrel roof ----
 {
  const K=kit(city,pink),{g,fine,poly,box,bar,tube,wall,window,sheet,archLine,downpipe,pave}=K
  K.seat(0,0)
  const w=5.35,S=5.7,N=-5.7,E=12.2,A=14.25,half=5.65,R=(half*half+(A-E)**2)/(2*(A-E))
  const vault=s=>A-R+sqrt(max(0,R*R-s*s)),low=g(0,0)-1.1,skin=[[g(0,0)+.42,'stoneWall'],[7.95,'pink'],[8.2,'band'],[99,'pink']]
  const pane=(F,q,o={})=>window(F,q,{depth:.12,w:.07,sill:'frame',curtain:['curtain',.05,.95],...o})
  // White roller shutters, some half down.
  const shutter=(F,q,part)=>{const y=q.Y-.03-(q.Y-q.y-.06)*part;poly('white',[F.W(q.u+.05,y,-.05),F.W(q.U-.05,y,-.05),F.W(q.U-.05,q.Y-.03,-.05),F.W(q.u+.05,q.Y-.03,-.05)],F.out)
   fine(()=>{for(let h=y+.07;h<q.Y-.05;h+=.09)poly('seamDark',[F.W(q.u+.06,h,-.048),F.W(q.U-.06,h,-.048),F.W(q.U-.06,h+.007,-.048),F.W(q.u+.06,h+.007,-.048)],F.out)})}
  // [middle t, sill, width, height, shutter] on the two long sides.
  const sides=[[[-1.55,9.75,.85,.95,1],[-.1,9.75,.85,.95,1],[2.75,9.35,1.05,1.4,.45],[-4,9.35,1.05,1.4,.3],[-3.4,5.95,1.3,1.35,0],[-.4,5.95,1.3,1.35,.5],[2.7,5.95,1.3,1.35,1]],
   [[-3.1,9.35,1.05,1.4,.4],[-.2,9.35,1.05,1.4,1],[2.6,9.35,1.05,1.4,0],[4.4,9.75,.7,.9,1],[-3.1,5.95,1.3,1.35,.2],[2.6,5.95,1.3,1.35,0]]]
  sides.forEach((list,k)=>{
   const a=k?[w,S]:[-w,N],b=k?[w,N]:[-w,S],holes=list.map(([t,y,b,h])=>{const m=k?S-t:t-N;return {u:m-b/2,U:m+b/2,y,Y:y+h}})
   const F=wall('pink',a,b,low,E+.05,holes,{skin})
   holes.forEach((q,i)=>{pane(F,q);if(list[i][4])shutter(F,q,list[i][4])})
  })
  // South end, closed up to the vault.
  {
   const holes=[[2.2,9.35,1.05,1.4],[8.4,9.35,1.05,1.4],[2.2,5.95,1.3,1.35],[8.4,5.95,1.3,1.35]].map(([m,y,b,h])=>({u:m-b/2,U:m+b/2,y,Y:y+h}))
   const F=wall('pink',[-w,S],[w,S],low,E,holes,{skin});holes.forEach(q=>pane(F,q))
   poly('pink',[[-w,E,S],[w,E,S],...Array.from({length:13},(_,i)=>{const s=w-2*w*i/12;return [s,vault(s)-.02,S]})],[0,0,1])
  }
  // Street end: recessed upper floor behind the balcony, corner piers, dark boards under the vault.
  {
   const n=-4.75,B=11.35,front=-5.9,holes=[{u:.95,U:1.85,y:8.4,Y:10.5},{u:2.9,U:4.2,y:9.25,Y:10.6},{u:5.3,U:6.25,y:8.4,Y:10.5},{u:7.3,U:8.6,y:9.25,Y:10.6}]
   const F=wall('pink',[w,n],[-w,n],8,B+.1,holes);holes.forEach((q,i)=>pane(F,q,{sill:i%2?'frame':'',reveal:'pink'}))
   for(const k of [-1,1]){
    const a=k*4.45,b=k*w,[p,q]=k>0?[b,a]:[a,b]
    wall('pink',[p,N],[q,N],low,B+.05,[],{skin})
    wall('pink',k>0?[a,N]:[a,n],k>0?[a,n]:[a,N],8,B+.05)
   }
   const G=wall('pink',[4.45,N],[-4.45,N],low,8.05,[{u:.9,U:3.1,y:5.75,Y:7.2},{u:5.9,U:6.95,y:g(-1.8,-6)+.14,Y:7.1},{u:7.3,U:8.4,y:5.95,Y:7.1}],{skin})
   pane(G,{u:.9,U:3.1,y:5.75,Y:7.2},{pattern:2});pane(G,{u:5.9,U:6.95,y:g(-1.8,-6)+.14,Y:7.1},{frame:'door',cross:.45,sill:'',curtain:''});pane(G,{u:7.3,U:8.4,y:5.95,Y:7.1})
   poly('fasciaBrown',[[-half,B,front],[half,B,front],...Array.from({length:15},(_,i)=>{const s=half-2*half*i/14;return [s,vault(s)-.05,front]})],[0,0,-1])
   poly('soffit',[[-half,B,front],[half,B,front],[half,B,n],[-half,B,n]],[0,-1,0])
   fine(()=>{for(let y=B+.22;y<14;y+=.22){const s=y<E?half:sqrt(max(0,R*R-(y+R-A)**2));if(s>.4)bar('seamDark',[-s+.05,y,front-.006],[s-.05,y,front-.006],.012,.012,false)}
    bar('fasciaBrown',[0,B,front-.03],[0,A-.08,front-.03],.14,.05)})
   // White striped awning over the balcony door.
   poly('white',[[3.3,10.95,n-.02],[.2,10.95,n-.02],[.2,10.72,n-.85],[3.3,10.72,n-.85]],[0,1,-.2]);poly('white',[[3.3,10.93,n-.02],[.2,10.93,n-.02],[.2,10.7,n-.85],[3.3,10.7,n-.85]],[0,-1,.2])
  }
  // Vault: ribbed sheet, its street edge swings out over the balcony.
  const edge=s=>-6.06-1.5*(1-(s/half)**2),m=14
  for(let i=0;i<m;i++){
   const a=-half+2*half*i/m,b=-half+2*half*(i+1)/m
   sheet('roofWine',[[a,vault(a),edge(a)],[b,vault(b),edge(b)],[b,vault(b),6.05],[a,vault(a),6.05]],{rib:'ribWine',pitch:.3,high:.03,width:.07,soffit:'soffit',thick:.07})
   bar('fasciaBrown',[a,vault(a)-.07,edge(a)-.01],[b,vault(b)-.07,edge(b)-.01],.05,.2,false);bar('fasciaBrown',[a,vault(a)-.07,6.06],[b,vault(b)-.07,6.06],.05,.2,false)
  }
  bar('ribWine',[0,A+.02,-7.5],[0,A+.02,6.05],.26,.05)
  for(const k of [-1,1]){bar('fasciaBrown',[k*(half+.02),E-.12,-6.05],[k*(half+.02),E-.12,6.05],.06,.24);K.gutter('fasciaBrown',[k*(half+.1),E-.02,-6],[k*(half+.1),E-.02,6],.075)
   poly('soffit',[[k*half,E-.2,-6],[k*half,E-.2,6],[k*w,E-.2,6],[k*w,E-.2,-6]],[0,-1,0])
   for(const t of [-5.45,5.45])downpipe('fasciaBrown',k*w,t,[k,0],E-.08,g(k*w,t),.055)}
  // Dormers with white half round windows and a small barrel roof of their own.
  for(const [k,t] of [[-1,-1.6],[-1,1.95],[1,0],[1,3.55]]){
   const r=1.05,y=E+.04,x=k*5.32,q=(a,s,e=r,h=y)=>[s,h+e*sin(a),t+e*cos(a)],n=10
   poly('room',Array.from({length:n+1},(_,i)=>q(PI*i/n,x-k*.2,r-.1)),[k,0,0]);poly('glass',Array.from({length:n+1},(_,i)=>q(PI*i/n,x-k*.12,r-.14)),[k,0,0])
   for(let i=0;i<n;i++){
    const a=PI*i/n,b=PI*(i+1)/n,o=[0,sin((a+b)/2),cos((a+b)/2)],back=e=>{const h=y+e*sin((a+b)/2);return k*max(0,sqrt(max(0,R*R-(h+R-A)**2))-.12)}
    poly('white',[q(a,x,r),q(b,x,r),q(b,x,r-.2),q(a,x,r-.2)],[k,0,0]);poly('white',[q(a,x,r-.2),q(b,x,r-.2),q(b,x-k*.12,r-.2),q(a,x-k*.12,r-.2)],o.map(v=>-v))
    const e=r+.1;poly('roofWine',[q(a,x+k*.22,e),q(b,x+k*.22,e),q(b,back(e),e),q(a,back(e),e)],o);poly('fasciaBrown',[q(a,x+k*.22,e),q(b,x+k*.22,e),q(b,x+k*.22,e-.09),q(a,x+k*.22,e-.09)],[k,0,0]);poly('soffit',[q(a,x+k*.22,e-.09),q(b,x+k*.22,e-.09),q(b,x,e-.09),q(a,x,e-.09)],o.map(v=>-v))
   }
   box('white',min(x,x-k*.13),y,t-r+.05,max(x,x-k*.13),y+.1,t+r-.05);box('white',min(x,x-k*.12),y,t-.045,max(x,x-k*.12),y+r-.1,t+.045)
  }
  // Round balcony on two columns: tiled floor, solid pink rim, brown rail.
  {
   const n=26,p=(i,r=1)=>[-.05-4*r*cos(PI*i/n),N-3*r*sin(PI*i/n)],F=8.33
   const ring=Array.from({length:n+1},(_,i)=>p(i))
   poly('terrace',ring.map(([s,t])=>[s,F,t]),[0,1,0]);poly('terrace',[[-4.45,F,N],[4.45,F,N],[4.45,F,-4.75],[-4.45,F,-4.75]],[0,1,0]);poly('pink',ring.map(([s,t])=>[s,7.95,t]),[0,-1,0])
   for(let i=0;i<n;i++){
    const a=p(i),b=p(i+1),c=p(i,.965),d=p(i+1,.965),o=[-cos(PI*(i+.5)/n),0,-sin(PI*(i+.5)/n)],q=(v,y)=>[v[0],y,v[1]]
    poly('pink',[q(a,7.95),q(b,7.95),q(b,8.8),q(a,8.8)],o);poly('pink',[q(c,F),q(d,F),q(d,8.8),q(c,8.8)],o.map(v=>-v));poly('band',[q(a,8.8),q(b,8.8),q(d,8.8),q(c,8.8)],[0,1,0])
    bar('fasciaBrown',q(p(i,.985),9.32),q(p(i+1,.985),9.32),.09,.07,false);bar('fasciaBrown',q(p(i,.985),9.05),q(p(i+1,.985),9.05),.04,.05,false)
    if(i%4===2)bar('fasciaBrown',q(p(i,.985),8.8),q(p(i,.985),9.3),.05,.05)
   }
   for(const [s,t] of posts){tube('white',[[s,g(s,t)-.2,t],[s,7.95,t]],.15,14);tube('band',[[s,g(s,t)-.2,t],[s,g(s,t)+.3,t]],.19,14)}
   // Blue table of the film and a bench.
   const y=F;box('blue',.9,y+.7,-7.5,2.5,y+.75,-6.65);for(const [s,t] of [[1,-7.4],[2.4,-7.4],[1,-6.75],[2.4,-6.75]])box('blue',s-.03,y,t-.03,s+.03,y+.7,t+.03,'tb')
  }
  // Chimney at the south end, dish and air conditioner on the west side.
  box('fasciaBrown',.55,13.2,4.8,1.35,14.85,5.5,'b');box('whiteSheet',.42,14.98,4.66,1.48,15.05,5.64);for(const [s,t] of [[.6,4.85],[1.3,4.85],[.6,5.45],[1.3,5.45]])box('steel',s-.03,14.85,t-.03,s+.03,14.98,t+.03,'tb')
  tube('steel',[[-w,10.7,-5.2],[-w-.35,10.75,-5.3]],.02,6);K.ball('white',-w-.42,10.8,-5.35,.36,{n:14,m:6,sy:1})
  box('machine',-w-.36,8.45,.5,-w-.06,9,1.3);fine(()=>tube('seamDark',[[-w-.362,8.72,.8],[-w-.37,8.72,.8]],.21,14))
  // Low white pickets on a concrete foot along the street.
  for(const line of hedge)for(let i=0;i<line.length-1;i++){
   const [a,b]=line[i],[c,d]=line[i+1],l=hypot(c-a,d-b),m=ceil(l/2),P=(k,h)=>{const s=a+(c-a)*k/m,t=b+(d-b)*k/m;return [s,g(s,t)+h,t]}
   for(let k=0;k<m;k++){bar('slabOld',P(k,.1),P(k+1,.1),.16,.4);for(const h of [.48,.98])bar('white',P(k,h),P(k+1,h),.03,.05);for(const u of k===m-1?[k,k+1]:[k])bar('fasciaBrown',P(u,0),P(u,1.2),.07)
    fine(()=>{const n=round(l/m/.14);for(let j=1;j<n;j++)bar('white',P(k+j/n,.36),P(k+j/n,1.12),.05,.018)})}
  }
  pave('ramp',ramp,.17,{skirt:'kerb',step:3})
  count+=K.finish(body,detail,finishOf(city),'Školska · kuća s bačvastim krovom')
 }
 // ---- tiled gable with shop and corner part ----
 {
  const K=kit(city,corner),{g,fine,poly,box,bar,tube,wall,window,sheet,cap,gutter,downpipe,pave}=K
  K.seat(-13,0)
  const slope=.61,top=t=>17.5-slope*abs(t),e=-2.1,W=-22.6,S=5.5,n1=-4,n2=-4.7,x=-6.8,x2=-18.2,low=y=>y-1.1
  // Front line of the shop: it follows the pavement of the game. In the film it runs straight
  // at t -7.7, where Školska lies here.
  const east=[e,-5.05],west=[x2,-6.05],shop=s=>east[1]+(west[1]-east[1])*(s-e)/(x2-e)
  const pane=(F,q,o={})=>window(F,q,{depth:.13,w:.065,sill:'frame',curtain:['curtain',.04,.96],...o})
  const row=(list,y,Y)=>list.map(([m,b])=>({u:m-b/2,U:m+b/2,y,Y}))
  const skin=[[g(-12,0)+.4,'plinth'],[99,'balcony']]
  // South side, three rows of windows as seen from the flat blocks.
  {
   const l=e-W,q=[...row([[2.2,1.9],[5.6,1.2],[8.4,1.2],[12.4,1.9],[16,1.2],[18.7,1.5]],11.35,12.75),...row([[2.2,1.9],[5.6,1.2],[8.4,1.2],[12.4,1.9],[16,1.2],[18.7,1.5]],8.65,10.05),...row([[4,1.2],[8.6,1.2],[14.6,1.2],[18.9,1.2]],5.95,7.2)]
   const door={u:11,U:12.1,y:g(-14,5.6)+.15,Y:7},F=wall('balcony',[W,S],[e,S],low(g(-14,5)),top(S)-.15,[...q,door],{skin});q.forEach((v,i)=>pane(F,v,{pattern:v.U-v.u>1.5?2:1,curtain:i%3?['curtain',.04,.96]:''}));pane(F,door,{frame:'door',cross:.4,sill:'',curtain:''})
   for(const s of [-10.4,-18.6])downpipe('fasciaBrown',s,S,[0,1],top(S)-.35,g(s,S),.055)
   // Small tiled hood over the back door.
   sheet('tileDark',[[-15.6,7.9,S],[-12.6,7.9,S],[-12.6,7.35,S+1.35],[-15.6,7.35,S+1.35]],{pitch:.33,width:.13,high:.045,soffit:'soffit'})
   for(const [u,y] of [[10.1,8.9],[17.9,8.9]]){box('machine',W+u-.42,y,S+.06,W+u+.42,y+.58,S+.36)}
  }
  // Street side above the terrace, stepped once.
  const terrace=8.3
  {
   const F=wall('balcony',[e,n1],[x,n1],terrace-.2,top(n1)-.15,[{u:.75,U:2.35,y:terrace+.1,Y:terrace+2.15},{u:.7,U:2.3,y:11.35,Y:12.65}])
   pane(F,{u:.75,U:2.35,y:terrace+.1,Y:terrace+2.15},{sill:'',curtain:['white',0,1]});pane(F,{u:.7,U:2.3,y:11.35,Y:12.65})
   box('machine',-6.05,10.5,n1-.36,-5.2,11.08,n1-.06);fine(()=>tube('seamDark',[[-5.75,10.79,n1-.361],[-5.75,10.79,n1-.368]],.21,14))
   wall('balcony',[x,n1],[x,n2],terrace-.2,top(n1)-.1)
   const holes=[{u:1,U:1.95,y:11.35,Y:12.65},{u:1,U:1.95,y:8.75,Y:10.05},{u:3.4,U:5.6,y:11.1,Y:13.05},{u:3.2,U:5,y:terrace+.08,Y:10.3},{u:6.2,U:8.2,y:11.1,Y:13.05},{u:6.2,U:7.3,y:8.95,Y:10.2}]
   const G=wall('balcony',[x,n2],[x2,n2],terrace-.2,top(n2)-.1,holes);holes.forEach((q,i)=>pane(G,q,{pattern:q.U-q.u>1.6?2:1,sill:q.y<8.5||q.y===11.1?'':'frame',curtain:i%2?'':['curtain',.04,.96]}))
   downpipe('fasciaBrown',x+.12,n1,[0,-1],top(n1)-.4,terrace,.05)
  }
  // Round balconies: three stacked at the gable end, one over the terrace.
  const balcony=(at,h,rim,rail)=>{
   const n=16,F=[],p=(i,r=1)=>at(cos(PI*i/n)*r,sin(PI*i/n)*r),q=(v,y)=>[v[0],y,v[1]]
   for(let i=0;i<=n;i++)F.push(p(i))
   poly('slabOld',F.map(v=>q(v,h)),[0,1,0]);poly('balcony',F.map(v=>q(v,h-.22)),[0,-1,0])
   for(let i=0;i<n;i++){
    const a=p(i),b=p(i+1),c=p(i,.93),d=p(i+1,.93),z=p(0),y=p(n),m=[(z[0]+y[0])/2,(z[1]+y[1])/2],o=[(a[0]+b[0])/2-m[0],0,(a[1]+b[1])/2-m[1]]
    poly('balcony',[q(a,h-.22),q(b,h-.22),q(b,h+rim),q(a,h+rim)],o);poly('balcony',[q(c,h),q(d,h),q(d,h+rim),q(c,h+rim)],o.map(v=>-v));poly('balcony',[q(a,h+rim),q(b,h+rim),q(d,h+rim),q(c,h+rim)],[0,1,0])
    if(rail)bar('iron',q(p(i,.97),h+rim+.22),q(p(i+1,.97),h+rim+.22),.04,.04,false)
   }
  }
  const lean=h=>(c,r)=>[e+1.5*r,1.6+3.4*c]
  balcony(lean(),7.85,.95);balcony(lean(),10.6,.95);balcony(lean(),13.4,.75,true)
  balcony((c,r)=>[-12+2.75*c,n2-1.6*r],11,.95)
  // Gable end towards the parking space.
  {
   const q=[{u:8.2,U:9.35,y:11.2,Y:12.6},{u:8.2,U:9.35,y:8.6,Y:10},{u:2,U:5.4,y:8.2,Y:10.3},{u:2,U:5.4,y:10.85,Y:12.9},{u:2.2,U:4.6,y:5.9,Y:7.1}]
   const F=wall('balcony',[e,S],[e,n1],low(g(e,0)),top(S)-.15,q,{skin});q.forEach((v,i)=>pane(F,v,{pattern:v.U-v.u>2?2:1,sill:i<2?'frame':'',curtain:i===1?['white',0,1]:['curtain',.1,.7]}))
   const y=top(S)-.15,r=.0;poly('balcony',[[e,y,S],[e,y,n1],[e,top(n1)-.15,n1],[e,17.35,0]],[1,0,0]);poly('room',[[e+.01,13.42,.5],[e+.01,13.42,2.7],[e+.01,15.2,2.7],[e+.01,15.2,.5]],[1,0,0])
   for(const [a,b,c,d] of [[.45,13.42,.55,15.2],[2.65,13.42,2.75,15.2],[.45,15.1,2.75,15.2],[1.55,13.42,1.65,15.1]])poly('frame',[[e+.015,b,a],[e+.015,b,c],[e+.015,d,c],[e+.015,d,a]],[1,0,0])
   const z=top(S)-.15;wall('balcony',[W,2],[W,S],low(g(W,3)),z,[],{skin});wall('balcony',[W,-3],[W,2],9,z);poly('balcony',[[W,z,S],[W,z,-S],[W,17.35,0]],[-1,0,0])
  }
  // Tiled roof. The verge at the balconies leans forward towards the ridge.
  const tileRoof={rib:'tileDark',pitch:.33,high:.045,width:.14,soffit:'soffit',thick:.12},Ey=14
  sheet('tileDark',[[0,17.5,0],[-24.1,17.5,0],[-22.7,Ey,5.75],[-1.35,Ey,5.75]],tileRoof)
  sheet('tileDark',[[0,17.5,0],[-24.1,17.5,0],[-22.7,Ey,-5.75],[-.95,Ey,-5.75]],tileRoof)
  cap('tileDark',[.05,17.52,0],[-24.1,17.52,0],.17,.08)
  for(const [a,b] of [[[0,17.5,0],[-1.35,Ey,5.75]],[[0,17.5,0],[-.95,Ey,-5.75]],[[-24.1,17.5,0],[-22.7,Ey,5.75]],[[-24.1,17.5,0],[-22.7,Ey,-5.75]]])bar('fasciaBrown',[a[0],a[1]-.08,a[2]],[b[0],b[1]-.08,b[2]],.09,.24)
  gutter('fasciaBrown',[-22.6,Ey-.03,5.84],[-1.4,Ey-.03,5.84],.075);gutter('fasciaBrown',[-6.4,Ey-.03,-5.84],[-1,Ey-.03,-5.84],.075)
  // Two hipped projections towards the street, one on top of the other.
  for(const [A,L,Q] of [[[-11.7,17.54,-.35],[-6.6,13.75,-6.5],[-17,13.75,-6.5]],[[-11.9,16.45,-3.1],[-8.6,13.85,-7.15],[-15.4,13.85,-7.15]]]){
   sheet('tileDark',[A,L,Q],tileRoof)
   for(const C of [L,Q]){
    const back=[C[0],A===L?0:Ey-.02,-5.74]
    poly('tileDark',[A,C,back],[C===L?1:-1,.8,0]);cap('tileDark',[A[0],A[1]+.02,A[2]],[C[0],C[1]+.02,C[2]],.15,.06)
    poly('soffit',[[C[0],C[1]-.1,C[2]],back,[(L[0]+Q[0])/2,Ey-.12,-5.6]],[0,-1,0])
   }
   bar('fasciaBrown',[L[0],L[1]-.08,L[2]],[Q[0],Q[1]-.08,Q[2]],.08,.2)
  }
  // Roof windows and chimneys, positions from the film. [s, t]
  const n=[0,1/hypot(1,slope),slope/hypot(1,slope)]
  for(const [s,t,b=.78,h=1.18,lift=0] of [[-3.75,-3.55,.95,1.6],[-6.2,-3.1],[-8.5,-2.5],[-10,-3.55,.7,1,.17],[-15.1,-2.5,.7,1.1,.12],[-18.4,-2.6],[-20.2,-2.7],[-21.9,-2.6,.95,1.7],[-3.8,3],[-6.3,2.95],[-9.5,2.65],[-14.5,2.5],[-17.8,2.45],[-20.3,2.3]]){
   const k=t<0?-1:1,p=(i,j,o)=>{const T=t+j/hypot(1,slope)*k;return [s+i,17.5-slope*abs(T)+n[1]*(o+lift),T+n[2]*(o+lift)*k]},quad=(key,a,d,o)=>poly(key,[p(-a,-d,o),p(a,-d,o),p(a,d,o),p(-a,d,o)],[0,1,0])
   quad('steel',b/2+.09,h/2+.09,.06);quad('seamDark',b/2+.03,h/2+.03,.085);quad('glass',b/2-.05,h/2-.05,.09)
   for(const [a,c] of [[[-1,-1],[1,-1]],[[1,-1],[1,1]],[[1,1],[-1,1]],[[-1,1],[-1,-1]]]){const u=(v,o)=>p(v[0]*(b/2+.09),v[1]*(h/2+.09),o);poly('steel',[u(a,0),u(c,0),u(c,.06),u(a,.06)],[a[0]+c[0],0,(a[1]+c[1])*k])}
  }
  for(const [s,t,b] of [[-7.55,-1.45,.6],[-6.75,-1.45,.6],[-13.9,-1.3,.62],[-16.5,-1.5,.75]]){box('fasciaBrown',s-b/2,top(t)-.5,t-.34,s+b/2,18.15,t+.34,'b');box('tileDark',s-b/2-.07,18.15,t-.41,s+b/2+.07,18.24,t+.41);tube('fasciaBrown',[[s,18.24,t],[s,18.5,t]],.14,10)}
  for(const [s,t] of [[-2.6,4.75],[-21.9,-5.1]]){box('slabOld',s-.32,top(t)-.4,t-.32,s+.32,15.9,t+.32,'b');box('steel',s-.45,16.02,t-.45,s+.45,16.07,t+.45);for(const i of [-.25,.25])for(const j of [-.25,.25])box('steel',s+i-.02,15.9,t+j-.02,s+i+.02,16.02,t+j+.02,'tb')}
  // Shop under the terrace: dark frames from the ground to the beige band.
  const front=(a,b,list,base)=>{
   const F=wall('balcony',a,b,base-1.1,terrace+.05,list.map(([u,U])=>({u,U,y:base+.42,Y:7.1})),{skin:[[base+.36,'plinth'],[99,'balcony']]})
   for(const [u,U] of list)window(F,{u,U,y:base+.42,Y:7.1},{depth:.16,w:.06,frame:'shopFrame',pattern:round((U-u)/1.15)-1,sill:'',room:1.6,reveal:'shopFrame'})
   return F
  }
  {
   const y=g(-8,-6)+.1,F=front(east,west,[[.35,4.4],[5,8.7],[9.4,12.2],[12.7,15.8]],y)
   front([e,n1],east,[[.2,1.1]],y)
   // Shop door with its handle, between the second and third pane.
   fine(()=>{bar('steel',F.W(6.95,y+1.05,-.1),F.W(6.95,y+1.6,-.1),.03);poly('beigeLow',[F.W(5,y+.06,.32),F.W(8.7,y+.06,.32),F.W(8.7,y+.06,0),F.W(5,y+.06,0)],[0,1,0]);poly('beigeLow',[F.W(5,y-.2,.32),F.W(8.7,y-.2,.32),F.W(8.7,y+.06,.32),F.W(5,y+.06,.32)],F.out)})
   const X=[x,shop(x)],flat=(k,p)=>poly(k,p.map(([s,t])=>[s,terrace,t]),[0,1,0])
   flat('terraceDark',[east,X,[x,n1],[e,n1]]);flat('terraceDark',[X,west,[x2,n2],[x,n2]])
   // White capped edge around the terrace and between its two halves.
   const rim=(a,b,h=.3)=>{bar('balcony',[a[0],terrace+h/2-.03,a[1]],[b[0],terrace+h/2-.03,b[1]],.2,h);bar('white',[a[0],terrace+h,a[1]],[b[0],terrace+h,b[1]],.29,.07)}
   rim([e-.1,east[1]+.1],[x2,west[1]+.1]);rim([e-.1,east[1]+.05],[e-.1,n1]);rim([x,X[1]+.1],[x,n1],.4)
  }
  // Lower corner part towards the roundabout, dark seam roof.
  {
   const l=x2,r=-27.4,back=5.5,E=11.3,o=.55,y=g(-23,-6)+.1,end=-5.2
   const up=row([[1.5,1.15],[4.9,1.15],[7.9,1.15]],9.85,11).concat(row([[1.5,1.15],[4.9,1.15],[7.9,1.15]],7.45,8.75)),down=[[.4,2.4],[3,6.1],[6.7,8.8]].map(([a,b])=>({u:a,U:b,y:y+.45,Y:6.75}))
   const F=wall('balcony',west,[r,end],y-1.1,E,[...up,...down],{skin:[[y+.38,'plinth'],[99,'balcony']]});up.forEach(q=>pane(F,q));down.forEach(q=>window(F,q,{depth:.16,w:.06,frame:'shopFrame',pattern:round((q.U-q.u)/1.15)-1,sill:'',room:1.6}))
   const side=row([[1.7,1.15],[4.6,1.15],[8.6,1.15]],9.85,11).concat(row([[1.7,1.15],[4.6,1.15],[8.6,1.15]],7.45,8.75),row([[2.6,2.4],[6.2,1.4]],y+.45,6.75))
   const G=wall('balcony',[r,end],[r,back],y-1.1,E,side,{skin:[[y+.38,'plinth'],[99,'balcony']]});side.forEach((q,i)=>pane(G,q,i>5?{frame:'shopFrame',curtain:'',pattern:q.U-q.u>2?2:1}:{}))
   wall('balcony',[r,back],[W,back],y-1.1,E,[],{skin:[[y+.38,'plinth'],[99,'balcony']]});wall('balcony',[l,n2],west,terrace,E)
   const a=[l+.35,E,west[1]-o],b=[r-o,E,end-o],c=[r-o,E,back+o],d=[-19.6,E,back+o],R1=[-22.55,13.6,-1.6],R2=[-22.55,13.6,1],seam={rib:'seamDark',pitch:.52,high:.045,width:.05,soffit:'soffit',thick:.1}
   sheet('asphaltDark',[a,b,R1],seam);sheet('asphaltDark',[b,c,R2,R1],seam);sheet('asphaltDark',[c,d,R2],seam);sheet('asphaltDark',[d,[l+.35,E,back+o],a,R1,R2].slice(0,1).concat([[l+.35,E+.0,back+o],a,R1,R2]).slice(1),{...seam,pitch:0})
   for(const p of [a,b])cap('slabOld',R1,p,.16,.05);cap('slabOld',R2,c,.16,.05)
   gutter('seamDark',[b[0],E-.03,b[2]-.08],[a[0],E-.03,a[2]-.08],.07);gutter('seamDark',[b[0]-.08,E-.03,c[2]],[b[0]-.08,E-.03,b[2]],.07)
   for(const p of [[l-.15,west[1]+.02,0,-1],[r+.15,end-.02,0,-1]])downpipe('seamDark',p[0],p[1],[p[2],p[3]],E-.1,g(p[0],p[1]),.05)
  }
  // Asphalt beside the gable and its wire fence.
  pave('asphaltDark',yard,.17,{skirt:'slabOld',step:4})
  for(let i=0;i<link.length-1;i++){
   const [a,b]=link[i],[c,d]=link[i+1],l=hypot(c-a,d-b),m=ceil(l/2.4),P=(k,h)=>{const s=a+(c-a)*k/m,t=b+(d-b)*k/m;return [s,g(s,t)+h,t]}
   for(let k=0;k<=m;k++)tube('steel',[P(k,-.1),P(k,1.5)],.03,7)
   for(let k=0;k<m;k++){bar('steel',P(k,1.46),P(k+1,1.46),.035);bar('slabOld',P(k,.16),P(k+1,.16),.12,.3)
    fine(()=>{for(let j=1;j<16;j++)bar('steel',P(k+j/16,.3),P(k+j/16,1.45),.006,.006,false);for(let h=.42;h<1.45;h+=.15)bar('steel',P(k,h),P(k+1,h),.006,.006,false)})}
  }
  count+=K.finish(body,detail,finishOf(city),'Školska · kuća s terasom')
 }
 return count
}
