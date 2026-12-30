// HIFA Petrol in I ulica beside TC Bingo: retaining walls, lawn, wash and service building,
// two joined canopies, pumps, shop, planted island with the price pylon, lamps and flags.
// Read from Drone.mp4 (May 2026, frames 374 to 397, calibrated cameras). Coordinates are those of
// the mall: u north along its front, v out to the street, heights over the foot of the front.
// The position lies in one place, HIFA in bingo-levels.js.
//
// Measured (0.3 to 0.5 m): roof edges and heights, both walls, the outline of the service
// building, two pump columns, island, mast, cage. Estimated: what stands under the roofs, the
// shop behind the pumps, depth of the wash bays, the figures on the pylon (left out).
import {builder,frame} from './roadside-kit.js'
import {origin,angle,HIFA,toLocal} from './bingo-levels.js'
import {addFixture} from './fixture-lights.js'
const {min,max,ceil,round,hypot,PI,cos,sin}=Math

export const HIFA_STATION=3718769978
const RED=0xcf1f3c,GREY=0x9ba1a5,CAP=0x858c91,WHITE=0xf1f2ef,BLACK=0x1d1e20
// ground plan that other modules and the tests read
export const pumps=[[-29,42.72],[-21.9,42.6]],posts=[[-30.7,42.75],[-23.6,42.6],[-31,35.4],[-22.1,35.4],[-22.1,25.1]]
export const shop=[-30.9,-24.4,25,33.6]
const service=[[-51.1,34.5],[-51.1,41.8],[-49.4,44.4],[-42.5,44.4],[-42.5,34.5]]
export const island={u0:-34.4,u1:-13.6,v0:49.3,v1:54.6}
export const pylon=[-21.5,51.4]
// Outline of the lawn between the wash bays and the lane of the mall.
const lawnTo=u=>u<-46.4?18.4:u<-31.6?24.2:u<-20?23.2:23.2-11*((u+20)/6.6)**2

export function hifaStation({T,scene,D,pbr,kit=null},ground){
 const B=builder({T,scene,D,pbr},'HIFA Petrol',{range:900,near:140,atlas:2048})
 const {face,box,bar,post,wall,room,slab,sign,paint,text,detail}=B
 const F0=frame(...origin,angle,0),base=ground(...origin),F=F0.lift(base)
 const y=(u,v)=>ground(...F0.at(u,v))-base,top=(u,v)=>y(u,v)+.152
 B.at('sve',...F0.at(-32,34),base)
 let serial=0
 const block=ring=>D.blocks.push([ring.map(p=>F0.at(...p)),'fuel-hifa-'+serial++]),solid=(a,b,c,d)=>block([[a,c],[a,d],[b,d],[b,c]])
 const pole=(u,v,r)=>D.circles?.push([...F0.at(u,v),r])
 const lamp=(u,h,v,r=8,p=3,hex=0xfff3dc,by=0)=>{const [x,z]=F0.at(u,v);addFixture(scene,{x,y:base+h,z},hex,r,p,by)}

 // ---- walls that hold the plateau ----
 // The foot is taken on both sides, so a wall always reaches the lower ground.
 const hold=(a,b,rise,color,{thick=.3,cope=null,streak=true,step=2.4,seed=3}={})=>{
  const L=hypot(b[0]-a[0],b[1]-a[1]),n=round(L/step),x=(b[0]-a[0])/L,z=(b[1]-a[1])/L,G=frame(...F.at(...a),F.a+Math.atan2(z,x),F.y),t=thick/2
  const at=s=>[a[0]+x*s,a[1]+z*s],low=s=>{const [u,v]=at(s);return min(y(u-z*.7,v+x*.7),y(u+z*.7,v-x*.7))-.45}
  B.reseed(seed)
  for(let k=0;k<n;k++){
   const p=L*k/n,q=L*(k+1)/n,e=rise(p),h=rise(q),c=color[k%color.length]
   for(const s of [1,-1]){
    const A=s>0?[p,q]:[q,p],E=s>0?[e,h]:[h,e]
    face('cast',c,G,[[A[0],low(A[0]),s*t],[A[1],low(A[1]),s*t],[A[1],E[1],s*t],[A[0],E[0],s*t]],null,streak?[1,.95,.7+B.rand()*.2,.72+B.rand()*.2]:null)
    if(streak)detail(true,()=>{for(let i=0;i<2;i++){const u=A[0]+(A[1]-A[0])*(.12+B.rand()*.74),o=s*(t+.004),w=.03+B.rand()*.06,d=.35+B.rand()*.75,k=s*w;face('flat',0x625e56,G,[[u-k*.3,e-d,o],[u+k*.3,e-d,o],[u+k,min(e,h)-.01,o],[u-k,min(e,h)-.01,o]])}
     box('flat',0x57534c,G,A[0],min(e,h)-1.3,s*(t+.002),.02,1.28,.006,{open:'tu'})})
   }
   if(cope)box('sheet',cope,G,(p+q)/2,min(e,h)-.02,0,q-p+.01,.07,thick+.1);else face('cast',c,G,[[p,e,t],[q,h,t],[q,h,-t],[p,e,-t]])
  }
  for(const s of [0,L])box('cast',color[0],G,s,low(s),0,.05,rise(s)-low(s),thick)
  block([[a[0]-z*t,a[1]+x*t],[b[0]-z*t,b[1]+x*t],[b[0]+z*t,b[1]-x*t],[a[0]+z*t,a[1]-x*t]])
 }
 const {west,wall:front,wallEnd,step}=HIFA,concrete=[0xa7a297,0x9f9a90,0xaca79c],dark=[0x4a4b4a,0x525351]
 hold([west,step],[west,front],()=>2,concrete)
 hold([west,front],[wallEnd,front],s=>{const u=west+s;return u<-38?1.86-.1*(s/16.3):max(y(u,front+.4)+.86,.2)},dark,{thick:.26,streak:false,cope:0x3a3b3c})
 // Lower part towards the street with the posts of a former fence on it.
 hold([west,54.4],[west,step],s=>1.72-.012*s,concrete,{thick:.34,seed:9})
 for(let v=step+2.2;v<54;v+=2.9)post('zinc',0x7d7f7c,F,west,1.4,v,.025,1,6)
 // Wall under the rail of the car park.
 const railing=[[-108,49.72],[-92.5,50.05],[-82,50.9],[-64.5,53.35],[-57.5,54.25],[west,54.55]]
 for(let i=1;i<railing.length;i++){const a=railing[i-1],b=railing[i];hold(a,b,s=>{const k=s/hypot(b[0]-a[0],b[1]-a[1]);return y(a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k+.5)+.14},concrete,{thick:.3,seed:11+i})}

 // ---- ground that is not asphalt ----
 const sheet=(key,color,u0,u1,v0,v1,h=.12,keep=null,grain=1.3)=>{
  const n=max(1,ceil((u1-u0)/grain)),m=max(1,ceil((v1-v0)/grain)),U=i=>u0+(u1-u0)*i/n,V=j=>v0+(v1-v0)*j/m
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
   if(keep&&!keep((U(i)+U(i+1))/2,(V(j)+V(j+1))/2))continue
   face(key,color,F,[[U(i),V(j+1)],[U(i+1),V(j+1)],[U(i+1),V(j)],[U(i),V(j)]].map(([u,v])=>[u,y(u,v)+h,v]))
  }
 }
 const kerb=line=>{for(let i=1;i<line.length;i++){const [a,b]=line[i-1],[c,d]=line[i],l=hypot(c-a,d-b),n=ceil(l/1.2),r=Math.atan2(d-b,c-a);for(let k=0;k<n;k++){const u=a+(c-a)*(k+.5)/n,v=b+(d-b)*(k+.5)/n;box('conc',k%2?0xb3afa6:0xaaa69c,F,u,y(u,v)-.1,v,l/n+.01,.36,.12,{r:-r,open:'u'})}}}
 const W=west+.16,V=front+.14
 {
  // The strip behind the walls must be closed here: the mapped ground lies down beside them.
  const n=34,U=i=>W+(wallEnd-.1-W)*i/n
  for(let i=0;i<n;i++){const a=U(i),b=U(i+1),A=max(V,lawnTo(a)),C=max(V,lawnTo(b)),m=max(1,ceil(max(A,C)-V)/1.3|0);for(let j=0;j<m;j++){const q=(u,e,k)=>{const v=V+(e-V)*k/m;return [u,y(u,v)+.19,v]};face('grass',0x6b8345,F,[q(a,A,j+1),q(b,C,j+1),q(b,C,j),q(a,A,j)])}}
  const edge=[];for(let i=0;i<=n;i++)edge.push([U(i),max(V,lawnTo(U(i)))]);kerb([...edge].filter((p,i)=>i%2===0||i===n))
 }
 // Concrete pads with the hatches of the tanks, the lattice mast between them.
 sheet('conc',0xb0ada5,-53.2,-46.6,13.6,18,.215);sheet('conc',0xb0ada5,-45.4,-41.6,16.2,19.6,.215)
 for(const [u,v] of [[-51.6,15.4],[-49.4,16.6],[-43.5,17.9]]){box('conc',0xc0bdb4,F,u,y(u,v)+.16,v,1.5,.16,1.1,{open:'u'});box('zinc',0x8b9092,F,u,y(u,v)+.32,v,1.2,.03,.8,{open:'u'})}
 {
  const u=-48,v=15,g=y(u,v)+.2,H=7.4;for(const [a,b] of [[-.22,-.22],[.22,-.22],[.22,.22],[-.22,.22]])bar('zinc',0xa9a48a,F,[u+a,g,v+b],[u+a,g+H,v+b],.028,4)
  detail(true,()=>{for(let h=0;h<H-.4;h+=.5)for(let k=0;k<4;k++){const c=[[-.22,-.22],[.22,-.22],[.22,.22],[-.22,.22]],a=c[k],b=c[(k+1)%4];bar('zinc',0x9d9880,F,[u+a[0],g+h,v+a[1]],[u+b[0],g+h+.5,v+b[1]],.013,3)}})
  box('conc',0x9f9c94,F,u,g-.1,v,1,.3,1);pole(u,v,.45)
 }
 // Vacuum stand and bins beside the wall of the wash yard.
 for(const [u,v,w,h,d,c] of [[-52.3,21.2,1.1,1.1,.9,0x2b2d2f],[-52.4,23,1.2,.95,1.1,RED],[-52.2,24.6,1,1.2,.9,0x2f3638]]){box('sheet',c,F,u,top(u,v),v,w,h,d,{open:'u'});solid(u-w/2,u+w/2,v-d/2,v+d/2)}
 // Yellow mesh cage, its floor slabs and the cypress next to it.
 {
  const [a,b,c,d]=[-38.8,-25.2,12.9,19.4],col=0xd9ae1e,h=1.9,g=(u,v)=>y(u,v)+.18
  for(const [p,q,r,s] of [[a,c,b,c],[a,d,b,d],[a,c,a,d],[b,c,b,d]]){
   const l=hypot(r-p,s-q),n=round(l/2.2),at=k=>[p+(r-p)*k/n,q+(s-q)*k/n]
   for(let k=0;k<=n;k++){const [u,v]=at(k);box('sheet',col,F,u,g(u,v)-.2,v,.07,h+.2,.07,{open:'u'})}
   for(let k=0;k<n;k++){const [u,v]=at(k),[m,w]=at(k+1);for(const e of [.1,h/2,h-.04])bar('sheet',col,F,[u,g(u,v)+e,v],[m,g(m,w)+e,w],.02,4);detail(true,()=>{for(let i=1;i<11;i++){const t=i/11,x=u+(m-u)*t,z=v+(w-v)*t;box('sheet',col,F,x,g(x,z),z,.012,h,.012,{open:'tu'})}})}
  }
  solid(a,b,c,d)
  sheet('conc',0xb5b2aa,-37.2,-33.6,14.6,17.4,.215);sheet('conc',0xb5b2aa,-30.4,-26.8,14.2,18.2,.215)
  for(let k=0;k<7;k++){const u=-36.6+k*.5+(k>3?5.4:0),v=16+.3*(k%2);bar('sheet',[0xb8bcbd,0x4d5457,0x8b9092][k%3],F,[u,g(u,v),v],[u,g(u,v)+1.05,v],.17,10,.13)}
 }
 const bush=(u,v,r,h,c=0x4a6b36)=>{const g=y(u,v)+.12;bar('grass',c,F,[u,g,v],[u,g+h*.45,v],r*.8,9,r);bar('grass',c,F,[u,g+h*.45,v],[u,g+h,v],r,9,r*.35)}
 bush(-23.6,20.6,.42,2.3,0x34502c)

 // ---- wash and service building ----
 {
  const [a,b,c,d]=HIFA.wash,foot=min(y(a,c),y(a,d))-.4,H=5.6,red=4.42
  const S=F.turn(a,c,-1),w=d-c,holes=[[.55,4.75,foot,4.2],[5.3,w-.55,foot,4.2]]
  wall('sheet',GREY,S,0,w,foot,H,0,holes,.34);box('sheet',WHITE,S,5.02,foot,.02,.55,4.2-foot,.2)
  for(const [p,q] of holes){
   const f=top(a,c)
   face('cast',0x6b6c6a,S,[[p,f,0],[q,f,0],[q,f,-6.2],[p,f,-6.2]]);face('sheet',0x8a9093,S,[[p,f,-6.2],[q,f,-6.2],[q,4.2,-6.2],[p,4.2,-6.2]])
   face('sheet',0x7d8386,S,[[p,f,0],[p,f,-6.2],[p,4.2,-6.2],[p,4.2,0]]);face('sheet',0x7d8386,S,[[q,f,-6.2],[q,f,0],[q,4.2,0],[q,4.2,-6.2]]);face('flat',0xb9bcba,S,[[p,4.2,-6.2],[q,4.2,-6.2],[q,4.2,0],[p,4.2,0]])
   for(const v of [-1.6,-4.4])box('lamp',0xffffff,S,(p+q)/2,4.12,v,1.5,.05,.12)
   box('sheet',0x3b4043,S,q-.4,f+.9,-3,.5,1.1,.7);bar('flat',0x1c1e20,S,[q-.6,f+1.9,-3],[q-1.1,f+.7,-2.4],.022,5);box('sheet',RED,S,p+.1,f+1,-3.2,.08,.9,1.6)
   lamp(a+2.2,4,c+(p+q)/2,7,3.2,0xf4f7ff,.35)
  }
  const back=F.turn(b,d,1);wall('sheet',GREY,back,0,w,foot,H);wall('sheet',GREY,F.turn(b,c,2),0,b-a,foot,H)
  box('sheet',RED,S,w/2,red,.03,w+.06,.16,.08);box('sheet',CAP,S,w/2,H-.05,-.12,w+.14,.42,.34)
  for(const G of [F.turn(b,c,2)])box('sheet',RED,G,(b-a)/2,red,.03,b-a+.06,.16,.08)
  box('sheet',CAP,F,(a+b)/2,H-.05,c+.12,b-a,.42,.34);box('sheet',CAP,F,b-.12,H-.05,(c+d)/2,.34,.42,w)
  face('sheet',WHITE,F,[[a+.2,H+.12,d+.2],[b-.2,H+.12,d+.2],[b-.2,H+.12,c+.25],[a+.2,H+.12,c+.25]])
  // Bays stay open for a car: walls round them, no block over the whole plan.
  solid(a,b,c-.05,c+.5);solid(a,b,d-.5,d);solid(a,a+.5,c+4.8,c+5.3);solid(a+6.2,b,c,d)
 }
 {
  const foot=.6,H=5.6,red=4.42,q=service.map(p=>F.at(...p)),sides=[]
  for(let i=0;i<4;i++){const L=hypot(service[i+1][0]-service[i][0],service[i+1][1]-service[i][1]),G=frame(...q[i],Math.atan2(q[i+1][1]-q[i][1],q[i+1][0]-q[i][0]),F.y);sides.push([G,L])}
  const f=top(-51,42),holes=[[[3.3,4.25,f+.95,f+2.55]],[],[[.35,1.45,f,f+2.35],[1.9,6.3,f+.05,f+2.75]],[]]
  sides.forEach(([G,L],i)=>{
   wall('sheet',GREY,G,0,L,foot,H,0,holes[i],.14)
   box('sheet',RED,G,L/2,red,.03,L+.04,.16,.08);box('sheet',CAP,G,L/2,H-.05,-.12,L+.1,.42,.34)
   detail(true,()=>{for(let u=1.2;u<L-.2;u+=1.2)if(!holes[i].some(h=>u>h[0]-.05&&u<h[1]+.05))box('flat',0x858b8f,G,u,foot,.003,.014,red-foot,.008,{open:'tub'})})
  })
  const [south]=sides[0],[street]=sides[2]
  B.window(south,holes[0][0],0,{cols:1,rows:2,color:0xe9eae7,deep:.9});B.window(street,holes[2][0],0,{cols:1,rows:1,color:0x4b5154,deep:1.4});B.window(street,holes[2][1],0,{cols:4,rows:1,color:0x5a6063,pane:'shop',deep:3.2,tones:[0x5e6264,0x6b6f70,0x55585a]})
  // White figure of a bottle beside the corner and the panel of the service at the far end.
  paint('bottle',60,190,(g,w,h)=>{g.fillStyle='#f3f3ef';g.beginPath?.();if(g.ellipse){g.moveTo(w*.4,h*.02);g.lineTo(w*.6,h*.02);g.lineTo(w*.6,h*.2);g.bezierCurveTo(w*.62,h*.32,w*.9,h*.34,w*.9,h*.5);g.lineTo(w*.9,h*.98);g.lineTo(w*.1,h*.98);g.lineTo(w*.1,h*.5);g.bezierCurveTo(w*.1,h*.34,w*.38,h*.32,w*.4,h*.2);g.fill()}})
  sign(south,'bottle',6.55,f+.35,.02,.5,1.6,{cut:true})
  paint('servis',150,220,(g,w,h)=>{g.fillStyle='#eef0ee';g.fillRect(0,0,w,h);g.fillStyle='#cf1f3c';g.fillRect(w*.12,h*.08,w*.76,h*.05);g.fillStyle='#565c60';g.beginPath?.();if(g.arc){g.arc(w*.5,h*.42,w*.2,0,7);g.fill()}for(let i=0;i<3;i++)g.fillRect(w*.2,h*(.68+i*.08),w*.6,h*.035)})
  sign(street,'servis',6.6,f+.9,.03,.5,.9,{back:0xd9dbd8})
  slab('sheet',WHITE,F,service.map(([u,v])=>[u+(u<-50?.2:-.2),v+(v>42?-.2:.05)]),H-.2,H+.12,{sides:false})
  // Two outdoor units and the vents on the white roof.
  for(const [u,v] of [[-43.4,33.2],[-42.6,31.9]]){box('sheet',0xe6e8e6,F,u,H+.2,v,.38,.62,.86,{open:'u'});bar('flat',0x2c2f31,F,[u-.2,H+.52,v],[u-.21,H+.52,v],.24,12)}
  for(const [u,v,r,h] of [[-44.6,28.6,.07,.7],[-43.6,43.2,.2,.34],[-47.5,38,.08,.4]])post('zinc',0x9ba0a0,F,u,H+.1,v,r,h,10)
  block(service)
  for(const u of [-48.6,-45.2])lamp(u,3.4,45,6,2,0xfff0d4)
  // Paving round the corner of the building, as in the film.
  kerb([[-52,34.6],[-52.1,42.2],[-50,45.4],[-42.6,45.5]])
 }

 // ---- canopies ----
 const roof=(u0,u1,v0,v1,cut)=>{
  const H=7,L=5.95,w=u1-u0,d=v1-v0,m=(u0+u1)/2,n=(v0+v1)/2,FR=[F.turn(u0,v1,0),F.turn(u1,v0,2),F.turn(u0,v0,-1),F.turn(u1,v1,1)],len=[w,w,d,d]
  FR.forEach((G,i)=>{
   if(cut===i)return
   const s=len[i],e=s/2
   // from the top: yellow rim, black board, white strip, red strip
   box('sheet',0xd8b23a,G,e,H,-.12,s+.06,.07,.34);box('sheet',BLACK,G,e,L+.32,-.1,s+.02,H-L-.32,.24)
   box('sheet',0xf2f2ef,G,e,L+.17,-.1,s+.03,.15,.27);box('sheet',RED,G,e,L,-.1,s+.05,.17,.3)
  })
  const g=(a,b,c,d,h=H-.18)=>[[a,h,d],[b,h,d],[b,h,c],[a,h,c]]
  // Membrane in five lanes along the roof, light seams and darker folds between them.
  const k=5,at=i=>v0+.2+(d-.4)*i/k
  for(let i=0;i<k;i++)face('fabric',i%2?0x6a625c:0x756c66,F,g(u0+.2,u1-.2,at(i),at(i+1),H-.2+.03*(i%2)))
  for(let i=1;i<k;i++)box('sheet',i%2?0xb9b6b0:0x4e4844,F,m,H-.2,at(i),w-.4,.07,i%2?.16:.3,{open:'u'})
  face('sheet',0xe4e5e2,F,[[u0+.05,L+.06,v0+.05],[u1-.05,L+.06,v0+.05],[u1-.05,L+.06,v1-.05],[u0+.05,L+.06,v1-.05]])
  detail(true,()=>{for(let u=u0+.6;u<u1;u+=.6)box('flat',0xc4c7c5,F,u,L+.045,n,.02,.02,d-.2,{open:'t'})})
  for(let i=0,c=max(2,round(w/4.6));i<c;i++)for(let j=0;j<2;j++){const u=u0+w*(i+.5)/c,v=v0+d*(j+.5)/2;box('lamp',0xffffff,F,u,L,v,.95,.05,.5);lamp(u,L-.05,v,10,5.4,0xfaf6ea,.25)}
  return FR[0]
 }
 const main=roof(...HIFA.roof);roof(...HIFA.stem,0)
 paint('hifa',620,76,(g,w,h)=>text(g,'HIFA PETROL',4,h*.12,w-8,h*.74,{fill:'#d8203f'}));sign(main,'hifa',3.1,6.36,.03,5.2,.52,{cut:true})
 paint('hp',150,96,(g,w,h)=>text(g,'hp',6,h*.12,w-12,h*.62,{fill:'#f3f3f0',font:'italic 900 {}px Arial, sans-serif'}))
 for(const [u,v] of posts){const f=top(u,v);box('sheet',0xdfe1de,F,u,f-.3,v,.42,5.95-f+.3,.42,{open:'tu'});box('sheet',RED,F,u,f+.12,v,.46,.5,.46,{open:'u'});solid(u-.24,u+.24,v-.24,v+.24)}

 // ---- pumps ----
 paint('pump',120,170,(g,w,h)=>{g.fillStyle='#f0f1ee';g.fillRect(0,0,w,h);g.fillStyle='#1d2022';g.fillRect(w*.1,h*.08,w*.8,h*.36);g.fillStyle='#a9c4b0';g.fillRect(w*.17,h*.13,w*.66,h*.11);g.fillRect(w*.17,h*.29,w*.3,h*.09);g.fillStyle='#cf1f3c';g.fillRect(0,h*.52,w,h*.08);g.fillStyle='#2d3133';for(let i=0;i<4;i++)g.fillRect(w*(.12+i*.2),h*.68,w*.13,h*.2)})
 const raised=(u0,u1,v,r=.62)=>{const m=(u0+u1)/2,g=top(m,v)-.02,p=[];for(let k=0;k<=8;k++){const t=-PI/2+PI*k/8;p.push([u1-r+cos(t)*r,v+sin(t)*r])}for(let k=0;k<=8;k++){const t=PI/2+PI*k/8;p.push([u0+r+cos(t)*r,v+sin(t)*r])}slab('conc',0xb9b6ad,F,p,g-.25,g+.17);solid(u0+.1,u1-.1,v-.55,v+.55)}
 const dispenser=(u,v)=>{
  const f=top(u,v)+.15
  box('sheet',0xe9ebe8,F,u,f,v,1.05,1.95,.52,{open:'u'});box('sheet',BLACK,F,u,f+1.95,v,1.12,.34,.58);box('sheet',RED,F,u,f+1.9,v,1.13,.06,.6)
  for(const s of [0,2]){const G=F.turn(u,v+(s?-.27:.27),s);sign(G,'pump',0,f+.45,.005,.92,1.42)
   for(const k of [-1,1]){box('sheet',k<0?0x1c8a45:0x202325,G,k*.62,f+.95,-.1,.12,.42,.2);bar('flat',0x17191a,G,[k*.6,f+1.9,-.1],[k*.85,f+.55,.12],.022,5);bar('flat',0x17191a,G,[k*.85,f+.55,.12],[k*.64,f+1.05,.02],.022,5)}}
 }
 for(const [[a,b,v],...list] of [[[-31.5,-27.5,42.72],[-29,42.72]],[[-24.4,-20.4,42.6],[-21.9,42.6]]]){raised(a,b,v);for(const p of list)dispenser(...p);for(const u of [a-.35,b+.35]){post('sheet',0xe0b33a,F,u,top(u,v)-.1,v,.07,.95,10);pole(u,v,.1)}}
 // Slow lanes for lorries under the smaller roof.
 raised(-22.9,-20.6,28.2,.5);dispenser(-21.9,28.2)

 // ---- shop under the smaller roof ----
 {
  const [a,b,c,d]=shop,f=top((a+b)/2,d)+.02,H=4.75,foot=f-.7,G=F.turn(a,d,0),w=b-a
  const glass=[[.25,2.5,f+.05,f+2.6],[2.7,4.2,f,f+2.6],[4.4,w-.25,f+.05,f+2.6]]
  wall('sheet',0x2b2d30,G,0,w,foot,H,0,glass,.12);room(G,.2,w-.2,f,f+2.7,-.16,5.4,[0xb4ab99,0xa79f90,0x8d877b])
  for(const [i,h] of glass.entries()){B.face('shop',0xffffff,G,[[h[0],h[2],-.08],[h[1],h[2],-.08],[h[1],h[3],-.08],[h[0],h[3],-.08]]);for(const u of i===1?[h[0],(h[0]+h[1])/2,h[1]]:[h[0],h[1]])box('flat',0x1d2022,G,u,h[2],-.06,.07,h[3]-h[2],.09)}
  detail(true,()=>{for(let k=0;k<3;k++){const u=1.2+k*2;for(let j=0;j<4;j++){box('flat',0x595d5e,G,u,f+.25+j*.48,-3.4,1.6,.04,.5);for(let i=0;i<8;i++)box('flat',[0xb23b2c,0xd9a33a,0x3a6d9a,0xe2ddcf,0x4d7d45][(i+j*2+k)%5],G,u-.7+i*.2,f+.29+j*.48,-3.35,.16,.24+.06*(i%3),.2)}}box('wood',0x8a6a4a,G,w-1.4,f,-2.2,1.5,1.05,.7)})
  for(const v of [-1.4,-3.8])box('lamp',0xffffff,G,w/2,f+2.62,v,w-1.4,.05,.14);lamp((a+b)/2,f+2.5,d-1.6,6.4,3.4,0xffefd2,.3);lamp((a+b)/2,f+2.6,d+.8,5,1.8,0xffefd2)
  for(const [q,l] of [[F.turn(b,d,1),d-c],[F.turn(b,c,2),w],[F.turn(a,c,-1),d-c]])wall('sheet',0x8f959a,q,0,l,foot,H)
  box('sheet',RED,G,w/2,f+2.78,.04,w+.1,.95,.12)
  paint('shop',420,72,(g,w,h)=>text(g,'HP SHOP',8,h*.14,w-16,h*.7,{fill:'#f4f3f0'}));sign(G,'shop',w/2,f+2.98,.115,3.4,.56,{cut:true})
  solid(a,b,c,d-.05)
 }

 // ---- planted island, pylon, flags, lamps ----
 {
  const {u0,u1,v0,v1}=island,r=(v1-v0)/2,m=(v0+v1)/2,ring=[]
  for(let k=0;k<=10;k++){const t=PI/2+PI*k/10;ring.push([u0+r+cos(t)*r,m+sin(t)*r])}
  for(let k=0;k<=8;k++){const t=-PI/2+PI*k/8;ring.push([u1-1.2+cos(t)*1.2,m+(sin(t)*r)])}
  kerb([...ring,ring[0]])
  const inner=u=>{const a=u<u0+r?Math.sqrt(max(0,r*r-(u0+r-u)**2)):r;return a}
  const n=16;for(let i=0;i<n;i++){const a=u0+(u1-u0)*i/n,b=u0+(u1-u0)*(i+1)/n,A=inner(a),C=inner(b);face('grass',0x6b8345,F,[[a,m+A],[b,m+C],[b,m-C],[a,m-A]].map(([u,v])=>[u,y(u,v)+.24,v]))}
  B.reseed(23);for(let i=0;i<34;i++){const u=-31.8+B.rand()*15.6,v=m+(B.rand()-.5)*3.1;if(hypot(u-pylon[0],v-pylon[1])<1.3)continue;const s=.24+B.rand()*.26;bush(u,v,s,s*1.5,[0x40592c,0x5b6f38,0x6e4a44,0x4d6a35][i%4])}
  bush(-32.6,51.4,.34,1.9,0x2f4a28);for(let i=0;i<7;i++){const a=i*.9;bar('conc',0xd5d2c9,F,[-30+cos(a)*1.1,y(-30,51)+.2,51.2+sin(a)*.8],[-30+cos(a)*1.1,y(-30,51)+.42,51.2+sin(a)*.8],.16,6,.1)}
  post('sheet',RED,F,-31.6,y(-31.6,50.6)+.1,50.6,.15,.95,10);bar('sheet',RED,F,[-31.85,y(-31.6,50.6)+.75,50.6],[-31.35,y(-31.6,50.6)+.75,50.6],.07,8)
  solid(u0+1,u1-.6,v0+.35,v1-.35)
  // Price pylon: two red legs, black board, white mark, rows of prices that no frame resolves.
  const [pu,pv]=pylon,g=y(pu,pv)+.15
  paint('pylon',240,430,(c,w,h)=>{
   c.fillStyle='#1b1c1e';c.fillRect(0,0,w,h)
   text(c,'hp',w*.16,h*.05,w*.68,h*.15,{fill:'#f4f4f1',font:'italic 900 {}px Arial, sans-serif'});c.fillStyle='#cf1f3c';c.fillRect(w*.1,h*.255,w*.8,h*.018)
   text(c,'HIFA PETROL',w*.1,h*.3,w*.8,h*.06,{fill:'#d8203f'})
   for(let i=0;i<5;i++){c.fillStyle='#e9eae7';c.fillRect(w*.1,h*(.41+i*.115),w*.36,h*.07);c.fillStyle='#2c2f31';c.fillRect(w*.52,h*(.41+i*.115),w*.38,h*.07);c.fillStyle='#d9483a';for(let k=0;k<3;k++)c.fillRect(w*(.57+k*.1),h*(.425+i*.115),w*.06,h*.04)}})
  for(const s of [-.82,.82])box('sheet',RED,F,pu,g-.3,pv+s,.3,2.5,.42,{open:'u'})
  box('sheet',0xeceeeb,F,pu,g+2.1,pv,.5,.42,2.5);box('sheet',BLACK,F,pu,g+2.5,pv,.44,4.35,2.4)
  for(const k of [-1,1])sign(F.turn(pu-(k<0?.225:-.225),pv,k<0?-1:1),'pylon',0,g+2.6,.004,2.3,4.15)
  lamp(pu-1.2,5,pv,6,1.6,0xffffff);lamp(pu+1.2,5,pv,6,1.6,0xffffff)
  paint('flag',90,190,(c,w,h)=>{c.fillStyle='#26282b';c.fillRect(0,0,w,h);c.fillStyle='#cf1f3c';c.fillRect(0,h*.8,w,h*.05);text(c,'hp',w*.12,h*.25,w*.76,h*.22,{fill:'#e9e9e6',font:'italic 900 {}px Arial, sans-serif'})})
  for(const u of [-27.6,-26.2,-24.8]){const v=50.1,b=y(u,v);post('zinc',0xb9bdbd,F,u,b,v,.045,6.6,8,.03);pole(u,v,.12);const G=F.turn(u,v,-.35);sign(G,'flag',.48,b+4.3,.01,.85,1.95);sign(F.turn(u,v,1.65),'flag',-.48,b+4.3,.01,.85,1.95)}
  // White lamp post with two arms at the south end of the island and one at the car park.
  for(const [u,v] of [[-33.2,53.6],[-60.6,54.9]]){const b=y(u,v);post('conc',0xdcdcd7,F,u,b-.2,v,.16,9,10,.1);for(const s of [-1,1]){bar('zinc',0xbfc3c3,F,[u,b+8.6,v],[u+s*1.1,b+8.95,v-.5],.04,6);box('sheet',0xe6e8e6,F,u+s*1.35,b+8.9,v-.6,.7,.12,.28);box('lamp',0xffffff,F,u+s*1.35,b+8.87,v-.6,.5,.03,.2)}lamp(u,8.7,v-.7,15,8,0xffe9c4);pole(u,v,.22)}
 }
 // Billboard with a coffee picture between the wall and the way in, box of the water meter.
 paint('ploca',420,270,(g,w,h)=>{
  g.fillStyle='#17181a';g.fillRect(0,0,w,h);g.fillStyle='#e9e6df';g.fillRect(w*.07,h*.1,w*.3,h*.09);g.fillRect(w*.07,h*.24,w*.24,h*.07);g.fillStyle='#8c8b87';for(let i=0;i<4;i++)g.fillRect(w*.07,h*(.42+i*.075),w*(.26-.02*(i%2)),h*.028)
  if(!g.ellipse)return
  for(const [a,b,c] of [[.6,'#e2ddd0','#6d4a2f'],[.82,'#33363a','#191b1d']]){g.fillStyle=b;g.beginPath();g.ellipse(w*a,h*.4,w*.11,h*.13,0,0,7);g.fill();g.fillRect(w*(a-.09),h*.42,w*.18,h*.4);g.fillStyle=c;g.beginPath();g.ellipse(w*a,h*.39,w*.085,h*.095,0,0,7);g.fill()}})
 {
  const u=-51.6,v=53.6,b=y(u,v),G=frame(...F0.at(u,v),F.a+PI/2-.42,F.y+b)
  sheet('grass',0x6b8345,-54.1,-48.4,51,55.6,.2);kerb([[-54,51],[-48.4,51],[-48.4,55.6]])
  box('sheet',0x232527,G,0,0,-.18,.42,2.4,.34,{open:'u'});B.billboard(G,'ploca',4.3,2.75,{y:2.35,color:0x232527,legs:.1,rear:0x26282a});pole(u,v,.45);lamp(u-1.6,4.4,v-.6,6,1.6,0xffffff)
  box('conc',0xaaa69c,F,-53,b,51.9,1.5,.75,1.1,{open:'u'});solid(-53.8,-52.2,51.3,52.5)
 }
 // The black tanker that stands before the canopy in the film.
 {
  const at=[-19,47.55],t=frame(...F0.at(...at),F.a+PI/2,F.y+top(...at)),K=0x1b1c1e
  box('sheet',0x26282a,t,0,.72,-1.1,1,.24,6.4);bar('sheet',K,t,[0,1.95,-4.35],[0,1.95,1.55],1.12,18)
  for(const v of [-3.2,-1.2,.6])bar('zinc',0x4c5053,t,[0,3.05,v],[0,3.2,v],.26,10);box('sheet',0xb8261f,t,0,1.28,-1.4,2.28,.1,5.8)
  box('sheet',K,t,0,.75,3.3,2.44,2.25,1.9);box('pane',0xffffff,t,0,1.95,4.27,2.1,.85,.02,{open:'b'});box('flat',0x101214,t,0,1.95,4.255,2.14,.88,.02,{open:'b'});for(const s of [-1,1]){box('flat',0x14171a,t,s*1.225,1.95,3.5,.02,.7,.9);box('sheet',K,t,s*1.4,2,4.1,.12,.6,.24)}
  box('flat',0x2d3032,t,0,.42,4.2,2.44,.42,.22);for(const s of [-1,1])box('lamp',0xffffff,t,s*.9,.55,4.32,.36,.16,.03)
  for(const v of [-3.4,-2.1,3.1])for(const s of [-1,1]){bar('flat',0x17191a,t,[s*1.2,.5,v],[s*.88,.5,v],.5,14);bar('zinc',0xb9bdbf,t,[s*1.22,.5,v],[s*1.18,.5,v],.26,10)}
  paint('tank',300,70,(g,w,h)=>text(g,'HIFA PETROL',w*.05,h*.2,w*.9,h*.6,{fill:'#cb173d'}));for(const s of [-1,1])sign(t.turn(0,0,s),'tank',s*1.2,1.6,1.13,3,.56,{cut:true})
  block([[-4.5,-1.25],[-4.5,1.25],[4.4,1.25],[4.4,-1.25]].map(([v,u])=>{const [x,z]=t.at(u,v);return toLocal(x,z)}))
 }
 return {...B.commit(),groups:B.groups,tick:(x,z,alt)=>B.tick(x,z,alt)}
}
