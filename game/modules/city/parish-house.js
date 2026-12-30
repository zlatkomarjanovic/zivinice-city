// Parish house, garden shelter, lamps and the statue on the lawn. Measured on the drone
// film like the church, heights above the church floor. What no frame shows (the east
// wall, the lower windows of the south wall) follows the windows that are visible.
import {F,inset} from './church-parts.js'
import {courses} from './parish-garage.js'
export const house={W:15.95,E:31.75,N:3.7,S:15.1,mid:9.4,ridge:9.52,eave:4.85,foot:-1.42,porch:16.3,bay:[23.05,27.05]}
export const shelter={u:11.9,v:24.6,w:4.1,d:3.9}
export const lamps=[[-15.75,.1],[-4.4,27.3],[4.7,35.2],[4.2,-17.6],[30.5,26.2]]
export const statue={u:13,v:47}
const rect=(a,b,y,Y)=>[[a,y],[b,y],[b,Y],[a,Y]]
export function houseParts({T,b,terrain}){
 const {W,E,N,S,mid,ridge,eave,foot,porch}=house,pitch=(ridge-eave)/6.4
 // Side k: 0 south, 1 west, 2 north, 3 east. s runs to the right seen from outside, d outward.
 const frames=[p=>[p[0],F+p[1],S+p[2]],p=>[W-p[2],F+p[1],p[0]],p=>[-p[0],F+p[1],N-p[2]],p=>[E+p[2],F+p[1],-p[0]]]
 // The bay in front has walls of its own.
 frames.push(p=>[p[0],F+p[1],porch+p[2]],p=>[house.bay[0]-p[2],F+p[1],p[0]],p=>[house.bay[1]+p[2],F+p[1],-p[0]])
 function flat(k,key,outline,d,holes=[]){
  const V=l=>l.map(p=>new T.Vector2(...p)),points=[outline,...holes].flat()
  for(const t of T.ShapeUtils.triangulateShape(V(outline),holes.map(V))){
   let [x,y,z]=t.map(i=>points[i])
   if((y[0]-x[0])*(z[1]-x[1])-(z[0]-x[0])*(y[1]-x[1])<0)[y,z]=[z,y]
   b.poly(key,...[x,y,z].map(([s,h])=>frames[k]([s,h,d])))
  }
 }
 const box=(k,key,s,Z,y,Y,d,D,skip='n')=>b.box(key,[s,y,d],[Z,Y,D],{at:frames[k],skip})
 // Faces look into the opening. They looked into the wall until December 2026, so every
 // window had an open slit round its frame through which the garden behind showed.
 function reveal(k,key,o,d,D,upright=false){o.forEach((a,i)=>{if(upright&&i%2===0)return;const c=o[(i+1)%o.length];b.poly(key,...[[...a,D],[...c,D],[...c,d],[...a,d]].map(frames[k]))})}
 // Window: 11 cm reveal, white frame, dark pane, sill. shade: part closed by the shutter.
 function window(k,o,{n=2,shade=0,rows=1}={}){
  const [[a,y],[c],[,Y]]=o,q=inset(o,.07)
  reveal(k,'white',o,-.11,0);reveal(k,'frame',q,-.106,-.07)
  o.forEach((p,i)=>{const j=(i+1)%4;b.poly('frame',...[[...p,-.07],[...o[j],-.07],[...q[j],-.07],[...q[i],-.07]].map(frames[k]))})
  flat(k,'outside',q,-.105)
  for(let i=1;i<n;i++){const s=a+(c-a)*i/n;box(k,'frame',s-.045,s+.045,y+.07,Y-.07,-.105,-.065,'ntb')}
  for(let i=1;i<rows;i++){const h=y+(Y-y)*i/rows;box(k,'frame',a+.07,c-.07,h-.03,h+.03,-.105,-.067,'nwe')}
  if(shade)box(k,'panel',a+.03,c-.03,Y-(Y-y)*Math.min(shade,.96),Y,-.1,-.034,'nt')
  box(k,'sill',a-.06,c+.06,y-.05,y+.03,-.069,.09)
 }
 const windows=[
  // south, from west to east
  [[rect(19.95,22.2,2.9,4.05),{n:3,shade:.3}],[rect(19.95,22.2,-.35,.95),{n:3}],[rect(28.2,30.5,2.9,4.05),{n:3,shade:.45}],[rect(28.2,30.5,-.35,.95),{n:3}]],
  // west, s=v
  [[rect(7.9,9.95,6.2,7.25),{n:2,shade:.16}],[rect(7.9,9.95,3.25,4.4),{n:3,shade:.45}],[rect(4.7,5.35,.62,1.5),{n:1}]],
  // north, s=-u
  [[rect(-29.75,-27.5,3.05,4.2),{n:2,shade:1}],[rect(-25.25,-22.95,3.55,4.25),{n:3}],[rect(-20.5,-18.2,3.05,4.2),{n:2}],
   [rect(-29.85,-29.05,.78,1.42),{n:2}],[rect(-27.95,-27.15,.78,1.42),{n:2}],[rect(-23.55,-22.8,.78,1.42),{n:2}]],
  // east, s=-v
  [[rect(-13.2,-11.1,2.95,4.15),{n:3}],[rect(-7.6,-5.5,2.95,4.15),{n:3}],[rect(-10.4,-8.4,6.2,7.25),{n:2}],[rect(-13.2,-11.1,-.35,.95),{n:3}]]]
 // The corner to the church is an open loggia on both floors.
 const depth=2.75,V=10.6,U=W+depth,open=[[rect(W+.32,U,2.27,4.5),rect(W+.32,U,-1.3,1.95)],[rect(V,S-.32,2.27,4.5),rect(12.85,S-.32,-1.3,1.95)],[],[]]
 const base=[foot,foot,foot,foot].map(()=>Math.min(terrain(W,S),terrain(E,N),terrain(W,N))-F-.12)[0]
 const top=v=>ridge-pitch*Math.abs(v-mid)-.2
 const door=rect(-25.95,-25.02,-1.3,1.05)
 const shapes=[rect(W,E,base,top(S)),[[N,base],[S,base],[S,top(S)],[mid,top(mid)],[N,top(N)]],rect(-E,-W,base,top(N)),[[-S,base],[-N,base],[-N,top(N)],[-mid,top(mid)],[-S,top(S)]]]
 shapes.forEach((o,k)=>{
  flat(k,'white',o,0,[...windows[k].map(w=>w[0]),...open[k],...(k===2?[door]:[])])
  for(const [r,opt] of windows[k])window(k,r,opt)
  for(const h of open[k])reveal(k,'white',h,-.3,0,true)
 })
 // Plinth and the two blue-grey bands that run round the house. They stood 14 and 30 mm
 // before the wall, too little for the depth buffer beyond about 150 m: the house flickered
 // on the way up to the church. One band also ran across three windows of the north wall.
 const PROUD=.055
 const seg=(k,key,a,c,y,Y,d)=>box(k,key,a,c,y,Y,0,d,'n')
 seg(1,'plinth',N-PROUD,12.7,base,-1.12,PROUD);seg(2,'plinth',-E-PROUD,-26.05,base,-1.12,PROUD);seg(2,'plinth',-24.92,-W+PROUD,base,-1.12,PROUD)
 seg(3,'plinth',-S,-N+PROUD,base,-1.12,PROUD);seg(0,'plinth',U+.15,house.bay[0],base,-1.12,PROUD);seg(0,'plinth',house.bay[1],E,base,-1.12,PROUD)
 for(const [k,a,c,y] of [[2,-E,-W,2.25],[2,-E,-29.95,1.2],[2,-28.95,-28.05,1.2],[2,-27.05,-23.65,1.2],[2,-22.7,-W,1.2],[1,N,V-.02,2.42],[1,N,S,4.92],[3,-S,-N,2.42],[3,-S,-N,4.92],[0,U+.15,house.bay[0],2.2],[0,house.bay[1],E,2.2]])seg(k,'band',a,c,y,y+.2,PROUD)
 // North door with its step, air conditioner.
 {const q=inset(door,.07);reveal(2,'white',door,-.12,0);reveal(2,'frame',q,-.091,-.06);flat(2,'leaf',q,-.09)
  door.forEach((p,i)=>{const j=(i+1)%4;b.poly('frame',...[[...p,-.06],[...door[j],-.06],[...q[j],-.06],[...q[i],-.06]].map(frames[2]))})
  for(let j=0;j<3;j++)box(2,'glass',-25.6,-25.37,-.1+j*.34,.12+j*.34,-.09,-.055)
  box(2,'slab',-26.3,-24.7,base,-1.3,0,1.1);box(2,'panel',-22.1,-21.35,3.75,4.25,.02,.32);box(2,'joint',-22.02,-21.62,3.8,4.2,.32,.345)}
 // Inside of the loggia: back walls, floors, ceilings, a door, columns and rails.
 for(const [y,Y,v0] of [[-1.3,1.95,12.85],[2.27,4.5,V]]){
  const R=(key,...p)=>b.poly(key,...p.map(([u,h,v])=>[u,F+h,v]))
  R('white',[W+.3,y,v0],[U,y,v0],[U,Y,v0],[W+.3,Y,v0]);R('white',[U,y,v0],[U,y,S-.3],[U,Y,S-.3],[U,Y,v0])
  R('deck',[W,y,S],[U,y,S],[U,y,v0],[W,y,v0]);R('soffit',[W,Y,v0],[U,Y,v0],[U,Y,S],[W,Y,S])
  b.box('leaf',[U-.85,F+y,v0],[U-.05,F+y+2.05,v0+.05],{skip:'nb'});b.box('glass',[W+.65,F+y+.9,v0],[W+1.55,F+y+1.95,v0+.05],{skip:'nb'})
 }
 b.box('white',[W+.01,F+2.27,12.4],[W+.3,F+4.5,12.7],{skip:'tb'});
 for(let j=0;j<4;j++){
  const h=F+2.5+j*.25
  for(const [a,c] of [[V,12.4],[12.7,S-.32]])b.bar('iron',[W+.1,h,a],[W+.1,h,c],j===3?.05:.028)
  b.bar('iron',[W+.32,h,S-.1],[U,h,S-.1],j===3?.05:.028)
 }
 // Bay with the big white grid window and its own gable.
 const [B0,B1]=house.bay,c=(B0+B1)/2,peak=8.76,side=6.84,half=2.86,fall=(peak-side)/half,wall=u=>peak-fall*Math.abs(u-c)-.18
 const grid=rect(23.4,26.45,2.95,4.5),plate=rect(23.75,24.6,1.1,1.55)
 flat(4,'lilac',[[B0,base],[B1,base],[B1,wall(B1)],[c,wall(c)],[B0,wall(B0)]],0,[grid]);window(4,grid,{n:4,rows:2})
 box(4,'panel',plate[0][0],plate[1][0],1.1,1.55,0,.05);box(4,'joint',plate[0][0]+.05,plate[1][0]-.05,1.15,1.5,.05,.075)
 flat(5,'lilac',rect(S,porch,base,wall(B0)),0);flat(6,'lilac',rect(-porch,-S,base,wall(B1)),0)
 // The main roof has valleys ending above the wall. Continue the two
 // side walls of the projecting bay to the inside of the valley cuts.
 for(const [k,x,m] of [[5,B0,1],[6,B1,-1]]){
  const v=mid+(ridge-wall(x))/pitch-.3
  flat(k,'lilac',rect(...(m>0?[v,S]:[-S,-v]),top(S)-.08,wall(x)),0)
 }
 // Entrance on the east side of the bay is hidden by trees in every frame. A plain door
 // under a small slab stands at the wall next to it.
 {const o=rect(27.25,28.0,-1.05,1.05);box(0,'leaf',...[27.25,28.0,-1.05,1.05],-.0,.05);box(0,'frame',27.17,27.25,-1.05,1.13,0,.09);box(0,'frame',28,28.08,-1.05,1.13,0,.09);box(0,'frame',27.17,28.08,1.05,1.13,0,.09)
  box(0,'slab',27.08,28.6,base,-1.05,0,1.15);box(0,'slab',27.08,28.6,base,-1.2,1.15,1.5);box(0,'slab',27.08,28.3,1.3,1.42,0,.9)}
 // Roofs: tiles, brown verge, grey gutters.
 const A=W-.72,Z=E+.55,Vn=mid-6.4,Vs=mid+6.4,h=v=>F+ridge-pitch*Math.abs(v-mid),R=(key,p,l)=>b.poly(key,...(p?l:l.reverse()))
 // South plane is cut where the roof of the bay enters it.
 const meet=mid+(ridge-peak)/pitch,low=mid+(ridge-side)/pitch
 const on=(u,v)=>[u,h(v),v]
 // The film shows the courses of the tiles from the air, so they are real steps.
 const T3=(l,axis,low,high)=>courses(b.poly,'tiles',l,axis,low,high)
 T3([on(A,Vs),on(c-half,Vs),on(c-half,low),on(c,meet),on(c,mid),on(A,mid)],2,Vs,mid)
 T3([on(c+half,Vs),on(Z,Vs),on(Z,mid),on(c,mid),on(c,meet),on(c+half,low)],2,Vs,mid)
 T3([on(Z,Vn),on(A,Vn),on(A,mid),on(Z,mid)],2,Vn,mid)
 for(const s of [-1,1]){
  const e=c+s*half,front=16.86,l=[[c,F+peak,front],[e,F+side,front],[e,F+side,low],[c,F+peak,meet]]
  T3(s<0?[l[0],l[3],l[2],l[1]]:[l[1],l[2],l[3],l[0]],0,e,c)
  const w=l.map(([x,y,z])=>[x,y-.15,z]);R('fascia',s>0,[w[0],w[3],w[2],w[1]])
  b.bar('fascia',[c,F+peak-.08,front],[e,F+side-.08,front],.05,.2);b.bar('tube',[e+s*.05,F+side-.06,low],[e+s*.05,F+side-.06,front],.11)
  b.bar('ridgeTile',[c,F+peak+.02,front],[c,F+peak+.02,meet],.2,.1)
  // Eaves of the main roof.
  const v=mid+s*6.4
  for(const [a,z] of s<0?[[A,Z]]:[[A,c-half],[c+half,Z]]){
   b.bar('tube',[a,F+eave-.05,v+s*.07],[z,F+eave-.05,v+s*.07],.13)
   R('fascia',s<0,[[a,F+eave-.02,v],[z,F+eave-.02,v],[z,F+eave-.2,v],[a,F+eave-.2,v]])
   R('fascia',s>0,[[a,F+eave-.2,v],[a,F+top(s>0?S:N),s>0?S:N],[z,F+top(s>0?S:N),s>0?S:N],[z,F+eave-.2,v]])
  }
  for(const u of [A,Z]){
   b.bar('fascia',[u,F+ridge-.09,mid],[u,F+eave-.09,v],.05,.22)
   const i=u===A?W:E,q=[[u,F+ridge-.2,mid],[u,F+eave-.2,v],[i,F+eave-.2,v],[i,F+ridge-.2,mid]];R('fascia',(s>0)===(u===A),q)
  }
 }
 b.bar('ridgeTile',[A,F+ridge+.03,mid],[Z,F+ridge+.03,mid],.24,.12)
 // Pipes at the corners.
 for(const [u,v] of [[W-.08,N-.1],[E+.08,N-.1],[U+.25,S+.1],[E+.08,S+.1]])b.bar('tube',[u,F+base,v],[u,F+eave-.15,v],.09)
 // Snow stops in three staggered rows, as on the film.
 const stops=[]
 for(const s of [-1,1])for(let r=0;r<3;r++)for(let u=A+.6+(r%2)*.45;u<Z-.4;u+=.9){
  const v=mid+s*(5.95-r*.42);if(s>0&&Math.abs(u-c)<half+.25&&v<Vs)continue
  stops.push([u,h(v)+.06,v])
 }
 // Four brick chimneys with concrete caps, one roof window.
 for(const [u,v,t] of [[22.24,6.25,10.07],[21.44,10.7,10.81],[28.44,6.57,10.06],[28.3,11,10.6]]){
  b.box('brick',[u-.36,h(v)-.75,v-.27],[u+.36,F+t-.12,v+.27],{skip:'b'});b.box('coping',[u-.45,F+t-.12,v-.36],[u+.45,F+t,v+.36])
  for(const s of [-1,1])b.box('joint',[u+s*.17-.09,F+t,v-.09],[u+s*.17+.09,F+t+.035,v+.09],{skip:'b'})
  const m=v+(v>mid?.3:-.3);b.bar('fascia',[u-.42,h(m)+.02,m],[u+.42,h(m)+.02,m],.12,.03)
 }
 {const u=20.65,p=(du,v,l)=>[u+du,h(v)+l,v],q=(key,w,a,z,l)=>R(key,1,[p(-w,z,l),p(w,z,l),p(w,a,l),p(-w,a,l)])
  q('joint',.34,12.62,13.6,.05);q('glass',.27,12.7,13.4,.09);q('sheet',.34,13.6,13.78,.05)}
 return {stops,pitch:Math.atan(pitch)}
}
export function yardParts({T,b,terrain}){
 // Open shelter: red-brown posts, hipped tile roof with a short ridge, table and benches.
 {const {u,v,w,d}=shelter,g=(x,z)=>terrain(x,z),y=terrain(u,v),e=y+2.3,t=y+4.0,a=w/2+.45,c=d/2+.45,r=.85
  for(const i of [-1,0,1])for(const j of [-1,1])b.box('timber',[u+i*w/2-.08,g(u+i*w/2,v+j*d/2)-.1,v+j*d/2-.08],[u+i*w/2+.08,e+.1,v+j*d/2+.08],{skip:'tb'})
  for(const j of [-1,1])b.box('timber',[u-a+.1,e+.02,v+j*d/2-.07],[u+a-.1,e+.18,v+j*d/2+.07])
  for(const i of [-1,1])b.box('timber',[u+i*w/2-.07,e-.06,v-c+.15],[u+i*w/2+.07,e+.1,v+c-.15])
  const n=[[u-a,e,v-c],[u+a,e,v-c],[u+a,e,v+c],[u-a,e,v+c]],p=[u-r,t,v],q=[u+r,t,v]
  for(const [key,k] of [['shelterTile',0],['timber',-.09]]){
   const l=x=>[x[0],x[1]+k,x[2]],put=(...x)=>b.poly(key,...(k?x.map(l).reverse():x.map(l)))
   put(n[3],n[2],q,p);put(n[1],n[0],p,q);put(n[0],n[3],p);put(n[2],n[1],q)
  }
  for(let i=0;i<4;i++)b.bar('timber',[n[i][0],e-.04,n[i][2]],[n[(i+1)%4][0],e-.04,n[(i+1)%4][2]],.05,.12)
  for(const [x,o] of [[n[0],p],[n[3],p],[n[1],q],[n[2],q],[p,q]])b.bar('ridgeTile',[x[0],x[1]+.03,x[2]],[o[0],o[1]+.03,o[2]],.17,.08)
  b.box('slab',[u-w/2-.25,y-.1,v-d/2-.25],[u+w/2+.25,y+.07,v+d/2+.25],{skip:'b'})
  const f=y+.07
  b.box('bench',[u-1.5,f+.72,v-.42],[u+1.5,f+.78,v+.42])
  for(const i of [-1,1]){b.box('timber',[u+i*1.15-.05,f,v-.3],[u+i*1.15+.05,f+.72,v+.3],{skip:'tb'});b.box('bench',[u-1.5,f+.42,v+i*.85-.17],[u+1.5,f+.47,v+i*.85+.17]);for(const s of [-1,1])b.box('timber',[u+s*1.2-.05,f,v+i*.85-.14],[u+s*1.2+.05,f+.42,v+i*.85+.14],{skip:'tb'})}
 }
 // Two globes under flat shades on a dark post.
 const heads=[]
 for(const [u,v] of lamps){
  const y=terrain(u,v)
  b.box('slab',[u-.17,y-.1,v-.17],[u+.17,y+.06,v+.17],{skip:'b'});b.bar('iron',[u,y,v],[u,y+3.25,v],.075);b.bar('iron',[u-.42,y+3.2,v],[u+.42,y+3.2,v],.045)
  for(const s of [-1,1]){b.bar('iron',[u+s*.42,y+3.18,v],[u+s*.42,y+3.32,v],.05);heads.push([u+s*.42,y+3.46,v])}
 }
 // Statue place: a paved square, a block and a bronze figure with a raised arm.
 {const {u,v}=statue,y=terrain(u,v)
  b.box('slab',[u-2.1,y-.2,v-2.1],[u+2.1,y+.1,v+2.1],{skip:'b'});b.box('slab',[u+2.1,y-.2,v-.6],[26.2,y+.09,v+.6],{skip:'bw'})
  b.box('coping',[u-.75,y+.1,v-.75],[u+.75,y+.45,v+.75],{skip:'b'});b.box('stoneRough',[u-.48,y+.45,v-.48],[u+.48,y+1.75,v+.48],{skip:'b'});b.box('coping',[u-.56,y+1.75,v-.56],[u+.56,y+1.85,v+.56])}
 return {heads}
}
export {patron} from './patron-bronze.js'
