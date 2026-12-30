// Both yards of Prva osnovna škola as in the drone film of 2026, in the frame of the building.
// South: one worn asphalt drive and yard with a single hoop, three planters with flags, a
// planted strip along the wing, a concrete edge, lawn with a round path and the yellow fence
// along Školska. North: asphalt between the wing, the workshop shed and the service rooms.
import {kit,finishOf,plan,place,inside,runs} from './school-kit.js'
import {frame,size} from './school-block.js'
import {fittings,footprint} from './school-fittings.js'
import {trees as parkTrees,yardTrees} from './school-park.js'
const {PI,cos,sin,hypot,ceil,round,min,max}=Math
// Walking height of paved ground in the game is terrain + .184.
const Q=.184
// The invented full court, cycle shed, lockers and tree circles of the earlier yard are gone:
// none of them exists in the film.
const south=[[.05,.02],[.05,18.95],[17.05,18.95],[17.05,29.2],[23.9,29.3],[28.4,27.15],[32,27.4],[50,29.2],[67.2,31],[69.7,31],[69.7,15],[80.4,15.6],[80.4,8.75],[62.75,8.75],[62.6,9.2],[40,9.5],[40,1],[38.4,1],[38.4,9.6],[24.2,9.2],[24.2,.02]]
const north=[[-3.9,-19.35],[20.2,-19.35],[20.2,-16.85],[28.2,-16.85],[28.2,-28.3],[52.2,-28.3],[52.2,-14.8],[65,-14.8],[65,-20.2],[68,-20.3],[68,-30],[52,-30.8],[51.6,-33.8],[33,-34],[30,-37],[24,-41],[18.9,-41],[18.9,-25.2],[6.2,-25.2],[6.2,-41],[-3.9,-41]]
const edge=[[28.4,27.15],[32,27.4],[50,29.2],[67.2,31],[69.7,31],[69.7,32.3],[67,32.35],[50,30.5],[32,28.7],[28.4,28.4]]
const bed1=[[24.2,1],[38.4,1],[38.4,9.6],[24.2,9.2]],bed2=[[40,1],[58.3,1],[58.3,4.6],[62.6,4.6],[62.6,9.2],[40,9.5]]
const wallwalk=[[24.2,.02],[58.3,.02],[58.3,1],[24.2,1]]
const lane=[[51.5,30.62],[53,30.78],[53,41.2],[51.5,41.2]],spur=[[53,38.6],[55.2,38.2],[55.4,39.6],[53,40.1]]
const island=[58.6,38.1,2.2,3.35]
const planters=[[25.6,15,28.6,18],[25.4,20.2,28.5,23.1],[25.6,25.2,28.6,28.1]]
const poles=[[25.6,16.3],[25.6,21.6],[25.9,26.8]]
const hoop=[69.9,22.4]
// Yellow fence along Školska. The gate stands open so that the courtyard can be walked.
// In the film the middle points are 1.6 to 2.6 m further out: [33.1,37.9],[40,41.5],[47.9,45.7].
// The pavement of the game lies there, so the fence stands at its back edge.
export const schoolFence=[[23.9,29.5],[25.2,32],[26.3,33.8],[27.9,34.7],[33.1,36.3],[40,38.9],[47.9,43.2],[62.5,51.2]]
const street=schoolFence
const mesh=[[87,19.3],[78.5,28.6],[71,31.3],[66.4,37.7],[66.2,42],[62.5,51.2]]
const benches=[[36.9,29.85],[43.6,30.5],[49.3,31.05],[55.4,31.7],[60.1,32.2],[66.6,32.85]]
// Furniture of both yards. The film shows the globe lamp, the hoop, the flags and the backless seats;
// the further lamps, seats, bins and the rack are estimates (status 'estimate').
const seatsBack=[[8.2,18.35,PI],[11.4,18.35,PI],[30.6,12.4,0],[34.4,12.5,0],[46,12.4,0],[-1.2,31.1,0],[3.6,31.1,0]]
const globes=[[18.2,27.9],[23.3,12.2],[38.95,10.4],[52.2,29.9],[62.4,13.2],[72.2,29.2],[1.2,31.4],[-6.8,-24.6],[31.5,-31.2],[56.6,-29.6]]
const troughs=[[14.4,30.05,0],[8.9,30.05,0],[33.3,-29.2,.05]]
const bins=[[13.2,8.4],[22.9,24.1],[45,12.3],[60.4,15.4],[16.9,30.2],[5.9,31.1],[29.4,-17.4]]
// Gate of the north yard towards II. ulica, seen in the film as brown rails between the AMK
// building and the house. Both leaves stand open.
const world=(x,z)=>plan(frame,x,z)
export const northGate=[world(-379,-774.3),world(-381.4,-779.3)]
export function preparedYard(D){
 // Collision of what stands in the yard. Called once from prepareSchools.
 const add=(p,name)=>D.blocks.push([p,'school-'+name+'-'+D.blocks.length])
 for(const [a,b,c,d] of planters)add([[a,b],[c,b],[c,d],[a,d]].map(p=>place(frame,...p)),'planter')
 for(const [name,line] of [['fence',street],['mesh',mesh],['gate',[[21.6,29.35],[23.9,29.5]]]])for(const q of runs(frame,line))add(q,name)
 for(const [s,t] of [hoop,[26.9,7.7],...globes])D.circles.push([...place(frame,s,t),.16])
 for(const [s,t] of bins)D.circles.push([...place(frame,s,t),.23])
 for(const p of northGate)D.circles.push([...place(frame,...p),.14])
 for(const [s,t,a] of seatsBack)add(footprint(frame,s,t,a,1.8,.5),'bench')
 for(const [s,t,a] of troughs)add(footprint(frame,s,t,a,2.4,.72),'trough')
 for(const q of runs(frame,[northGate[1],world(-379.4,-781.4)]))add(q,'fence')
}
export function yardPaved(x,z){
 const [s,t]=plan(frame,x,z)
 if(s<-5||s>82||t<-42||t>54)return false
 if([south,north,edge,wallwalk,lane,spur].some(p=>inside(p,s,t)))return true
 const r=hypot(s-island[0],t-island[1])
 return r>island[2]&&r<island[3]
}
export function schoolYard(city,body,detail){
 const {T,D}=city,K=kit(city,frame),{g,fine,poly,box,bar,tube,ball,pave,kerb,ring,at}=K
 const on=(s,t,h=Q)=>g(s,t)+h,fit=fittings(K,city,Q)
 D.campusBeds=[]
 let seed=7
 const rnd=()=>(seed=(seed*48271)%2147483647)/2147483647
 const plant=(style,s,t,h,size)=>{const [x,z]=at(s,t);D.campusBeds.push([style,x,g(s,t)+h,z,size,s+t])}
 const blob=(s,t,r,k=1,a=0,n=14)=>ring(0,0,1,n).map(([x,z],i)=>{const e=r*(1+.13*sin(i*1.35+s)+.07*sin(i*2.24+t)),u=x*e,v=z*e*k;return [s+u*cos(a)-v*sin(a),t+u*sin(a)+v*cos(a)]})

 // Surfaces. Every layer lies a few millimetres over the one below it.
 pave('asphalt',south,Q,{skirt:'slabOld'});pave('asphalt',north,Q,{skirt:'slabOld'})
 pave('paving',wallwalk,Q+.02,{skirt:'kerb'})
 pave('slabOld',edge,Q+.012,{skirt:'kerb'})
 // Darker repairs and puddle marks, and the rust stain in front of the platform.
 for(const [s,t,r,k,a] of [[47.9,24.4,2.6,.5,.3],[51.8,20.5,2.1,.45,.8],[44.8,17.9,1.8,.6,.1],[50.8,24.8,1.7,.5,1.1],[38.5,22.5,2.2,.45,.6],[57.5,17.6,1.9,.35,.2],[34.5,19.6,1.5,.6,.9],[12,-22,2.1,.5,.2],[23.5,-30,2.4,.5,.9],[59,-23,2.6,.45,.4]])pave('asphaltMark',blob(s,t,r,k,a,22),Q+.006,{step:3})
 // Slot drain along the drive and round covers.
 pave('iron',[[30,14.34],[69.6,14.34],[69.6,14.46],[30,14.46]],Q+.008)
 for(const [s,t] of [[18.9,21],[20.1,9.7],[50.2,16.2],[63.1,10.3],[65.4,9.5],[1.2,-28.2],[1.3,-23.9]]){
  pave('strip',ring(s,t,.42,18),Q+.01);pave('iron',ring(s,t,.33,18),Q+.016)
  fine(()=>{for(let i=-2;i<=2;i++)bar('strip',[s-.24,on(s,t,Q+.018),t+i*.1],[s+.24,on(s,t,Q+.018),t+i*.1],.025,.008)})
 }
 pave('iron',[[67.4,-27.5],[67.9,-27.5],[67.9,-26.6],[67.4,-26.6]],Q+.01)
 pave('lineYellow',[[32.4,-31.85],[55,-30.65],[55,-30.55],[32.4,-31.75]],Q+.009)
 for(const s of [38,44,50])pave('lineYellow',[[s,-32.1],[s+.1,-32.1],[s+.1,-31.5],[s,-31.5]].map(([a,b])=>[a,b+(a-32.4)*.053]),Q+.009)
 pave('gravel',[[33.5,-34],[50,-33.85],[50,-38.3],[36,-38.4]],.06,{step:3})
 // Loose slabs beside the first bed.
 for(let s=24.35,i=0;s<32;s+=.98,i++)if(i!==4){const y=on(s+.45,9.75,.17);box('slab',s,y,9.35+.03*(i%3),s+.9,y+.045,10.2+.03*(i%2),'b')}

 // Planted strips along the wing.
 for(const p of [bed1,bed2]){
  pave('lawn',p,Q+.045)
  kerb('kerb',[...p,p[0]],.1,Q+.07)
 }
 for(const [s,t] of [[24.9,6.7],[25.1,3.8],[27.1,6.5],[28.8,3.7],[30.4,3.6],[31.7,5.3],[32.3,3.1],[35.2,3.2],[37.3,2.2],[43.3,3.1],[47.7,4.3],[53.6,2.7],[41.4,6.2],[49.8,2.6]]){
  plant(0,s,t,Q+.04,.8+.35*rnd());plant(0,s+.5,t+.25,Q+.04,.55+.2*rnd())
 }
 for(let i=0;i<9;i++)plant(2,25+i*1.5,2+5.5*rnd(),Q+.04,.4+.2*rnd())
 // Globe lamp in the first bed.
 {
  const y=on(26.9,7.7,Q+.04)
  tube('iron',[[26.9,y,7.7],[26.9,7.42,7.7]],.045,8);tube('iron',[[26.9,y,7.7],[26.9,y+.35,7.7]],.08,8);ball('lamp',26.9,7.63,7.7,.22);fit.glow(26.9,7.7,7.6,8,2.2,2.6)
 }

 // Three concrete planters, low seats between them and the flags.
 for(const [a,b,c,d] of planters){
  const y=min(g(a,b),g(c,d))-.1,Y=5.45,w=.17
  for(const q of [[a,b,c,b+w],[a,d-w,c,d],[a,b+w,a+w,d-w],[c-w,b+w,c,d-w]])box('slabOld',q[0],y,q[1],q[2],Y,q[3],'b')
  poly('earth',[[a+w,Y-.09,b+w],[c-w,Y-.09,b+w],[c-w,Y-.09,d-w],[a+w,Y-.09,d-w]],[0,1,0])
  const h=(s,t)=>Y-.1-g(s,t)
  for(let i=0;i<4;i++){const s=a+.7+rnd()*(c-a-1.4),t=b+.7+rnd()*(d-b-1.4);plant(i%2?0:2,s,t,h(s,t),.5+.35*rnd())}
 }
 for(const [t,u] of [[18,20.2],[23.1,25.2]])box('slab',25.9,g(26,t)-.1,t,26.7,5.12,u,'bns')
 const flag=(i,[dx,dz])=>{
  const [s,t]=poles[i],y=5.35,Y=[12.26,12.17,12.55][i],w=1.25,h=2.5
  tube('iron',[[s,y,t],[s,Y,t]],.045,8);ball('steel',s,Y+.04,t,.06,{n:8,m:5})
  tube('iron',[[s,Y-.22,t],[s+dx*(w+.05),Y-.22,t+dz*(w+.05)]],.018,6)
  // Cloth in upright strips with a slow wave, both sides drawn.
  const n=10,o=[-dz,dx],P=(u,v)=>{const e=.07*sin(u*5+v*2.2+i)*(.3+v);return [s+dx*(.05+u*w)+o[0]*e,Y-.25-v*h,t+dz*(.05+u*w)+o[1]*e]}
  const cloth=(key,u,v,U,V,lift=0)=>{for(const k of [-1,1])poly(key,[P(u,v),P(U,v),P(U,V),P(u,V)].map(p=>[p[0]+o[0]*k*lift,p[1],p[2]+o[1]*k*lift]),[o[0]*k,0,o[1]*k])}
  for(let a=0;a<5;a++)for(let b=0;b<n;b++)cloth(['flagWhite','flagBlue','flagBlue'][i],a/5,b/n,(a+1)/5,(b+1)/n,.004)
  if(i===1){
   // National flag hung upright: triangle at the free side, stars along its long edge.
   for(let b=0;b<8;b++){const v=.14+b*.08,u=v=>1-(.64-(v-.14))*1.45;for(const k of [-1,1])poly('flagYellow',[P(max(.2,u(v)),v),P(1,v),P(1,v+.08),P(min(1,u(v+.08)),v+.08)].map(p=>[p[0]+o[0]*k*.012,p[1],p[2]+o[1]*k*.012]),[o[0]*k,0,o[1]*k])}
   fine(()=>{for(let b=0;b<9;b++){const v=.13+b*.084,u=max(.05,.24+(v-.14)*1.2-.1);for(const k of [-1,1])poly('flagWhite',ring(0,0,1,10).map(([x,z],j)=>{const r=j%2?.4:1,p=P(min(.97,u)+x*r*.045,v+z*r*.022);return [p[0]+o[0]*k*.016,p[1],p[2]+o[1]*k*.016]}),[o[0]*k,0,o[1]*k])}})
  }
  // The emblems of the outer flags are not readable: a plain ring, no arms and no text.
  if(i===0)fine(()=>{for(let b=0;b<16;b++)for(const k of [-1,1])poly('band',[[b,.17],[b+1,.17],[b+1,.13],[b,.13]].map(([c,r])=>{const p=P(.5+r*1.35*cos(c*PI/8),.47+r*.68*sin(c*PI/8));return [p[0]+o[0]*k*.012,p[1],p[2]+o[1]*k*.012]}),[o[0]*k,0,o[1]*k])})
 }
 flag(0,[-.97,.24]);flag(1,[-.98,.2]);flag(2,[.6,-.8])
 for(const [i,t] of [16.7,17.7,18.8].entries()){
  const y=on(29.3,t);box(['plasticGreen','plastic','iron'][i],29,y,t-.29,29.62,y+.95,t+.29,'b');box('iron',28.97,y+.95,t-.32,29.66,y+1.02,t+.32,'b')
  fine(()=>{for(const k of [-.24,.24])tube('iron',[[29.05,y+.08,t+k-.03],[29.05,y+.08,t+k+.03]],.09,10)})
 }

 // Faded paint of the half court with the one hoop.
 {
  const [hs,ht]=[69.1,22.4],R=6.7,k=(r,a,b,n=26)=>Array.from({length:n+1},(_,i)=>{const w=a+(b-a)*i/n;return [hs+r*cos(w),ht+r*sin(w)]})
  const half=k(R,PI/2,PI*1.5)
  pave('lineBlue',[...half.filter(p=>p[1]>=24.9),[63.4,24.9],[69.1,24.9]],Q+.009,{step:3});pave('lineBlue',[...half.filter(p=>p[1]<=19.9),[69.1,19.9],[63.4,19.9]],Q+.009,{step:3})
  pave('lineBlue',[[58.4,23.2],[61.6,22.2],[62.2,25.9],[64.8,28.6],[64.6,29.9],[58.8,29.3]],Q+.007,{step:3})
  const stroke=(pts,w=.06)=>{for(let i=0;i<pts.length-1;i++){const [a,b]=pts[i],[c,d]=pts[i+1],l=hypot(c-a,d-b),x=-(d-b)/l*w/2,z=(c-a)/l*w/2;pave('line',[[a+x,b+z],[c+x,d+z],[c-x,d-z],[a-x,b-z]],Q+.013)}}
  stroke(k(R+.08,PI/2,PI*1.5));stroke([[69.1,15.6],[69.1,29.2]]);stroke([[69.1,19.9],[63.4,19.9],[63.4,24.9],[69.1,24.9]])
  stroke(ring(63.4,22.4,1.8,20,PI/2,PI*1.5));stroke(ring(61.9,22.5,1.15,20));pave('strip',ring(61.9,22.5,1.1,20),Q+.01)
  // Post, arm, board with its square, ring and net. It faces the yard, west.
  const [s,t]=hoop,y=on(s,t),B=y+2.9,x=s-1.25
  box('slab',s-.3,y-.1,t-.3,s+.3,y+.04,t+.3,'b')
  tube('frame',[[s,y,t],[s-.12,y+2.3,t],[s-.55,y+3.15,t],[x+.05,y+3.35,t]],.075,10)
  box('hoopBlue',x-.03,B,t-.9,x+.02,B+1.08,t+.9)
  for(const [a,b,c,d] of [[-.93,0,.93,.05],[-.93,1.04,.93,1.09],[-.93,.05,-.88,1.04],[.88,.05,.93,1.04],[-.3,.16,.3,.2],[-.3,.58,.3,.62],[-.3,.2,-.26,.58],[.26,.2,.3,.58]])box('frame',x-.042,B+a*0+b,t+a,x-.03,B+d,t+c,'e')
  box('orange',x-.16,B+.1,t-.06,x-.03,B+.2,t+.06)
  const c=x-.4,rim=ring(c,t,.23,14)
  rim.forEach(([a,b],i)=>{const [p,q]=rim[(i+1)%14];bar('orange',[a,B+.15,b],[p,B+.15,q],.02,.02,false)})
  fine(()=>rim.forEach(([a,b],i)=>{for(const k of [2,12]){const [p,q]=rim[(i+k)%14];bar('net',[a,B+.14,b],[c+(p-c)*.6,B-.28,t+(q-t)*.6],.008,.008,false)}}))
 }
 // Backless seats on two concrete feet, along the lawn side of the edge strip.
 benches.forEach(([s,t],i)=>{
  const y=g(s,t),d=[.995,.1],o=[-.1,.995]
  for(const k of [-.7,.7])bar('slabOld',[s+d[0]*k-o[0]*.17,y+.2,t+d[1]*k-o[1]*.17],[s+d[0]*k+o[0]*.17,y+.2,t+d[1]*k+o[1]*.17],.12,.48)
  for(const k of [-.13,0,.13])bar('bench',[s-d[0]+o[0]*k,y+.47,t-d[1]+o[1]*k],[s+d[0]+o[0]*k,y+.47,t+d[1]+o[1]*k],.115,.045)
 })

 // Lawn path with its round grass island.
 pave('slabOld',lane,.1,{skirt:'kerb',step:2});pave('slabOld',spur,.1,{skirt:'kerb',step:2})
 {
  const [s,t,r,R]=island,n=28
  for(let i=0;i<n;i++){
   const p=(q,j)=>[s+q*cos(2*PI*j/n),t+q*sin(2*PI*j/n)]
   pave('slabOld',[p(r,i),p(R,i),p(R,i+1),p(r,i+1)],.1,{step:9})
  }
  const h=(a,b)=>g(a,b)+.1
  K.edge('kerb',ring(s,t,R,n),h,.2)
  for(const [a,b,k] of [[57.6,37.4,1],[59.6,39.2,.8]]){plant(0,a,b,0,k);}
  plant(2,58.6,38.1,0,.6)
 }

 // Yellow street fence: square posts, two rails, flat upright bars on a low wall.
 const run=(pts,job)=>{for(let i=0;i<pts.length-1;i++){const [a,b]=pts[i],[c,d]=pts[i+1],l=hypot(c-a,d-b),n=max(1,round(l/2.3));for(let k=0;k<n;k++)job([a+(c-a)*k/n,b+(d-b)*k/n],[a+(c-a)*(k+1)/n,b+(d-b)*(k+1)/n],i===pts.length-2&&k===n-1,l/n)}}
 const mid=(p,q,k)=>[p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k],up=(p,h)=>[p[0],g(...p)+h,p[1]]
 run(street,(p,q,last,l)=>{
  bar('kerb',up(p,.08),up(q,.08),.2,.36)
  for(const h of [.42,1.32])bar('yellow',up(p,h),up(q,h),.035,.045)
  for(const v of last?[p,q]:[p])bar('yellow',up(v,.1),up(v,1.55),.075)
  fine(()=>{const n=round(l/.135);for(let i=1;i<n;i++){const v=mid(p,q,i/n);bar('yellow',up(v,.3),up(v,1.45),.03,.012)}})
 })
 // Gate of the main yard: two plastered posts with caps, the sliding leaf pushed back behind the
 // fixed panel, its rail and rollers. The way in stays open, 4 m wide.
 {
  const y=g(20,29.3)
  for(const s of [17.35,21.6]){
   box('yellowWall',s-.19,y-.2,29.19,s+.19,y+1.86,29.57,'b');box('slab',s-.25,y+1.86,29.13,s+.25,y+1.95,29.63);box('plinth',s-.21,y-.2,29.17,s+.21,y+.42,29.59,'b')
   ball('lamp',s,y+2.14,29.38,.15);fit.glow(s,29.38,y+2.14,6,1.5)
  }
  fit.leaf('yellow',[21.8,29.32],[23.86,29.44],{low:.12,high:1.42});fit.leaf('yellow',[21.72,29.5],[24.5,30.75],{low:.12,high:1.42})
  bar('iron',[17.55,y+Q+.013,29.4],[21.45,y+Q+.013,29.4],.05,.02)
  fine(()=>{for(const s of [22.2,23.5])tube('steel',[[s,y+Q+.05,29.5],[s,y+Q+.05,29.56]],.05,10);box('machine',21.42,y+.9,29.3,21.44,y+1.12,29.46)})
 }
 // The railing and gate to the lot are now one live assembly in school-access.js.
 run(mesh,(p,q,last,l)=>{
  for(const v of last?[p,q]:[p])tube('steel',[up(v,-.1),up(v,1.5)],.024,6)
  tube('steel',[up(p,1.46),up(q,1.46)],.012,5)
  fine(()=>{for(let i=1;i<9;i++)bar('plasticGreen',up(p,.05+i*.165),up(q,.05+i*.165),.006,.006,false)
   const n=round(l/.17);for(let i=1;i<n;i++){const v=mid(p,q,i/n);bar('plasticGreen',up(v,.05),up(v,1.45),.006,.006,false)}})
 })
 furnish(K,city,fit)
 // Two old pots at the workshop, the only loose things in the north yard.
 for(const [s,t] of [[22.6,-32.8],[19.9,-36.3]]){const y=on(s,t);tube('slabOld',[[s,y,t],[s,y+.5,t]],.4,12);plant(0,s,t,Q+.45,.7)}
 return K.finish(body,detail,finishOf(city),'Prva dvorište')
}
// What makes a yard of the open asphalt: seats in groups with bins, lamps, a rack at the platform,
// a painted hopscotch, tree pits, the notice board and the gate of the north yard.
function furnish(K,city,fit){
 const {g,box,bar,tube,pave,kerb,fine,ring}=K
 for(const q of seatsBack)fit.bench(...q)
 for(const [s,t] of globes)fit.globe(s,t)
 for(const [s,t] of bins)fit.bin(s,t)
 for(const [s,t,a] of troughs)fit.trough(s,t,a)
 fit.rack(12.95,17.6,0,6);fit.board(18.4,18.4,-PI/2)
 // Trees of the forecourt and of the hard yard stand in pits.
 for(const [s,t] of [...parkTrees,...yardTrees])if(s>-10&&s<16&&t>29.6&&t<33.2)fit.pit(s,t,.68,.24)
 // Hopscotch beside the platform, white on the asphalt.
 const line=(a,b,w=.05)=>{const l=hypot(b[0]-a[0],b[1]-a[1]),x=-(b[1]-a[1])/l*w/2,z=(b[0]-a[0])/l*w/2;pave('line',[[a[0]+x,a[1]+z],[b[0]+x,b[1]+z],[b[0]-x,b[1]-z],[a[0]-x,a[1]-z]],Q+.012,{step:2})}
 const cell=(s,t,w)=>{for(const [a,b] of [[[s,t],[s+w,t]],[[s+w,t],[s+w,t+w]],[[s+w,t+w],[s,t+w]],[[s,t+w],[s,t]]])line(a,b)}
 for(const [i,two] of [0,0,0,1,0,1,0].entries()){const t=11.2+i*.62;if(two){cell(19.2,t,.62);cell(19.82,t,.62)}else cell(19.51,t,.62)}
 // Two small goals painted on the wall side and the line of the running track along the drive.
 for(let i=0;i<2;i++)line([25,13.1+i*1.05],[60,13.35+i*1.05],.06)
 for(let i=0;i<5;i++)line([31+i*7,13.14+i*.05],[31+i*7,14.2+i*.05],.05)
 // Steel handrails on both sides of the platform steps.
 for(const [a,b] of [[[4.2,6.95],[4.2,8]],[[8.8,6.95],[8.8,8]]]){const lift=0
  const y0=5.2,y1=g(...b)+Q;tube('steel',[[a[0],y0,a[1]],[a[0],y0+.9,a[1]],[b[0],y1+.9,b[1]],[b[0],y1,b[1]]],.022,8)}
 // North yard: concrete island for the containers with a low screen, the open gate.
 {
  const q=[[53.2,-29.6],[58.4,-29.35],[58.4,-27.2],[53.2,-27.4]]
  pave('slab',q,Q+.06,{skirt:'kerb',step:2})
  for(const [a,b] of [[[53.2,-29.6],[58.4,-29.35]],[[53.2,-29.6],[53.2,-27.4]]]){bar('slabOld',[a[0],g(...a)+.75,a[1]],[b[0],g(...b)+.75,b[1]],.14,1.25)}
  for(const [i,s] of [54.2,55.7,57.2].entries()){const y=g(s,-28.5)+Q+.06;box(['greenDark','plastic','yellow'][i],s-.6,y+.14,-28.95,s+.6,y+1.12,-28,'b');box('iron',s-.63,y+1.12,-28.98,s+.63,y+1.2,-27.97);fine(()=>{for(const u of [-.45,.45])for(const v of [-28.8,-28.15])tube('iron',[[s+u,y+.07,v-.03],[s+u,y+.07,v+.03]],.07,10)})}
 }
 {
  const [A,B]=northGate,l=hypot(B[0]-A[0],B[1]-A[1]),d=[(B[0]-A[0])/l,(B[1]-A[1])/l],n=[d[1],-d[0]],k=n[0]>0?-1:1,into=[n[0]*k,n[1]*k]
  for(const p of [A,B]){const y=g(...p);bar('brown',[p[0],y-.2,p[1]],[p[0],y+1.85,p[1]],.14);bar('steel',[p[0],y+1.85,p[1]],[p[0],y+1.89,p[1]],.18)}
  fit.leaf('brown',[A[0]+into[0]*.1,A[1]+into[1]*.1],[A[0]+into[0]*2.35-d[0]*.1,A[1]+into[1]*2.35-d[1]*.1]);fit.leaf('brown',[B[0]+into[0]*.1,B[1]+into[1]*.1],[B[0]+into[0]*2.35+d[0]*.1,B[1]+into[1]*2.35+d[1]*.1])
  const e=world(-379.4,-781.4);fit.leaf('brown',B,e,{high:1.3})
 }
}
