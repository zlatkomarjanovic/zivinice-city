// What stands round the filling stations of fuel.js: ways in from the road, kerbed islands,
// the amber masts and pylon of HIFA OptiMax. HIFA Petrol in I ulica is bingo-hifa.js.
// Sources: Drone.mp4 8:10 to 8:26 (OptiMax). For the other
// stations no picture shows the edge of the road: there the entries are drawn to the usual
// measure, 7 to 8 m wide with 5 m corners, where the plot touches the road.
import {builder,frame,inside} from './roadside-kit.js'
import {origin,angle} from './bingo-levels.js'
const {min,max,sqrt,ceil,round,abs,PI,cos,sin,hypot}=Math

// Local datum as in fuel.js. mouths: [u from, u to, v of the apron, v of the lane edge].
// islands: [u from, u to, v from, v to, hedge]. bench: range in u in which the slope of the
// M-18 falls evenly over the plot (bridges.js), so that the forecourt meets the lane.
export const YARDS={
 4786179738:{at:[597.13,514.69,1.489],islands:[[-8,16,9.75,11.9,0]],bench:[-16,25],half:4,mouths:[]},
 4755125572:{at:[593.5,1249.83,-1.708],islands:[[-9.6,8.6,9,11.6,0]],bench:[-5.6,17],half:4,mouths:[[-17,-10,14.9,16.3],[9,16.8,14.9,16.6]]},
 842390972:{at:[826.62,2038.48,1.395],islands:[[-23.4,-18.4,9.9,13.2,0],[-10.5,12,12.6,14.4,0]],bench:[-25,22],half:4,mouths:[]},
 842390977:{at:[-1884.03,-2563.22,.741],islands:[],bench:[-34,26],half:4,mouths:[[-25,-17,24.2,31.2],[8,16,24.2,30.9]]},
 // HIFA Petrol is built in bingo-hifa.js, only its way in from I ulica is read here.
 3718769978:{at:[...origin,angle],islands:[],mouths:[[-46,-37,54.5,57.4]]},
 optimax:{at:[337,-305,-2.107],islands:[],mouths:[]}
}
const smooth=q=>{q=max(0,min(1,q));return q*q*(3-2*q)}

// The even slope for bridges.js: share of the road height that the ground keeps at (x,z),
// for a point that lies d metres from the road axis. 0 outside the plot.
export function benches(D){
 D.benches=Object.values(YARDS).filter(y=>y.bench).map(({at,bench:[a,b]})=>{
  const f=frame(...at)
  return (x,z,d)=>{
   if(abs(x-at[0])>60||abs(z-at[1])>60)return 0
   const [u,v]=f.local(x,z);if(v>32)return 0
   return smooth(1-max(a-u,u-b,0)/3.4)*max(0,1-max(0,d-4.35)/21.6)
  }
 })
}
const gap=(f,[a,b,v0,v1])=>[f.at(a-5,v1),f.at(a,v0-.4),f.at(b,v0-.4),f.at(b+5,v1)]
// Where the raised pavements have to leave a way in, for clearRoadside in m18-strip.js.
export const wayIn=()=>Object.values(YARDS).flatMap(y=>y.mouths.map(m=>gap(frame(...y.at),m)))

export function stationYards({T,scene,D,pbr,kit},levels){
 const B=builder({T,D,scene,pbr},'Uređenje benzinskih pumpi',{range:900,near:140,atlas:1024})
 const {box,bar,post,face,detail}=B,plates=[]
 const solid=(f,u0,u1,v0,v1)=>D.blocks.push([[f.at(u0,v0),f.at(u0,v1),f.at(u1,v1),f.at(u1,v0)],'pumpa-'+D.blocks.length])
 // A sheet that follows the ground, for the part of a grid that lies inside a shape.
 const cover=(key,color,f,y,u0,u1,v0,v1,keep=null,step=1.2,shade=null)=>{
  const n=max(1,ceil((u1-u0)/step)),m=max(1,ceil((v1-v0)/step)),U=j=>u0+(u1-u0)*j/n,V=i=>v0+(v1-v0)*i/m
  for(let i=0;i<m;i++)for(let j=0;j<n;j++){
   if(keep&&!keep((U(j)+U(j+1))/2,(V(i)+V(i+1))/2))continue
   const q=[[U(j),V(i+1)],[U(j+1),V(i+1)],[U(j+1),V(i)],[U(j),V(i)]]
   face(key,color,f,q.map(([u,v])=>[u,y(u,v),v]),null,shade&&q.map(([u,v])=>shade(u,v)))
  }
 }
 // Kerb stones along a line of points, top .15 over the paving.
 const kerb=(f,y,line,closed=true)=>{
  const p=closed?[...line,line[0]]:line
  for(let i=1;i<p.length;i++){
   const [a,b]=p[i-1],[c,d]=p[i],l=hypot(c-a,d-b),n=max(1,round(l)),w=(b-d)/l*.06,h=(c-a)/l*.06
   for(let k=0;k<n;k++){
    const q=t=>[a+(c-a)*t,b+(d-b)*t],[u,v]=q(k/n),[s,t]=q((k+1)/n),e=y(u,v)+.15,g=y(s,t)+.15,col=k%2?0xb4b0a6:0xa9a59b
    for(const o of [1,-1]){const A=[u+w*o,e-.4,v+h*o],C=[s+w*o,g-.4,t+h*o],E=[s+w*o,g,t+h*o],G=[u+w*o,e,v+h*o];face('conc',col,f,o>0?[C,A,G,E]:[A,C,E,G])}
    face('conc',col,f,[[u+w,e,v+h],[s+w,g,t+h],[s-w,g,t-h],[u-w,e,v-h]])
   }
  }
 }
 // Island with rounded ends: kerb, grass and, where the film shows it, a clipped hedge.
 const island=(f,y,[u0,u1,v0,v1,hedge])=>{
  const r=min((v1-v0)/2,(u1-u0)/2),line=[],m=(v0+v1)/2
  for(let k=0;k<=6;k++){const t=-PI/2+PI*k/6;line.push([u1-r+cos(t)*r,m+sin(t)*r])}
  for(let k=0;k<=6;k++){const t=PI/2+PI*k/6;line.push([u0+r+cos(t)*r,m+sin(t)*r])}
  kerb(f,y,line)
  const c=(u,v)=>y(u,v)+.13,n=line.length
  line.forEach((a,i)=>{const b=line[(i+1)%n];face('grass',0x5f7146,f,[[(u0+u1)/2,c((u0+u1)/2,m),m],[b[0],c(...b),b[1]],[a[0],c(...a),a[1]]])})
  if(hedge){for(let u=u0+.7;u<u1-.6;u+=1.1){const w=min(1.1,u1-.6-u),h=.72+.05*sin(u*3);box('grass',0x4a6638,f,u+w/2,c(u,m)-.05,m,w+.02,h,hedge,{open:'u'});box('grass',0x56743f,f,u+w/2,c(u,m)+h-.05,m,w*.9,.06,hedge*.86,{open:'u'})}solid(f,u0+.6,u1-.6,m-hedge/2,m+hedge/2)}
 }
 const paint=(f,y,p,c=0xd8d6cf)=>face('flat',c,f,p.map(([u,v])=>[u,y(u,v)+.03,v]))
 const rect=(f,y,u,v,w,d,c)=>paint(f,y,[[u-w/2,v+d/2],[u+w/2,v+d/2],[u+w/2,v-d/2],[u-w/2,v-d/2]],c)
 // direction arrow, 3 m long: s 1 points towards +u
 const arrow=(f,y,u,v,s)=>{rect(f,y,u-s*.5,v,1.9,.16);const p=[[u+s*.45,v+.42],[u+s*1.4,v],[u+s*.45,v-.42]];paint(f,y,s>0?p:[...p].reverse())}

 for(const [id,o] of Object.entries(YARDS)){
  const L=levels.get(String(id));if(!L)continue
  const f=frame(...o.at,0),y=L.level
  B.at(id,o.at[0],o.at[1],y(0,0))
  for(const q of o.islands)island(f,y,q)
  for(const [a,b,v0,v1] of o.mouths){
   // corners of 5 m where the way meets the lane; the edge sinks to the height of the lane
   const r=5,wide=v=>{const t=v1-v;return t<r?r-sqrt(max(0,r*r-(r-t)**2)):0}
   const sink=(u,v)=>y(u,v)-.1*smooth((v-v0)/(v1-v0))
   const n=max(6,ceil((v1-v0)/.5)),m=8,V=i=>v0-.3+(v1-v0+.3)*i/n,U=(j,v)=>a-wide(v)+(b-a+2*wide(v))*j/m
   for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    const p=V(i),t=V(i+1),q=[[U(j,t),t],[U(j+1,t),t],[U(j+1,p),p],[U(j,p),p]]
    face('asph',0x5c5a56,f,q.map(([u,v])=>[u,sink(u,v),v]),null,q.map(([u,v])=>.94+.07*sin(u*.9+v*.6)))
   }
   plates.push({f,a,b,v0:v0-.4,v1,wide})
  }
  // Trapezoid sheet inside the edge of the canopy, laid across it, instead of a white lid.
  if(L.roof){const [m,w,a,b]=L.roof,c={optimax:0x857866,4786179738:0x7f9c84}[id]||0x9ba1a1;face('rib',c,f,[[m-w/2+.22,L.top,b-.22],[m+w/2-.22,L.top,b-.22],[m+w/2-.22,L.top,a+.22],[m-w/2+.22,L.top,a+.22]],[[a,0],[a,w],[b,w],[b,0]])}
  if(id==='optimax')optimax(f,y)
  if(id==='4786179738'){
   // the market building goes on behind the raised forecourt: its foot reaches the ground there
   for(const [u0,u1,v0,v1] of [[7.05,21.87,-16.4,-1.7]])for(const [u,v,w,d] of [[(u0+u1)/2,v0,u1-u0,.3],[u0,(v0+v1)/2,.3,v1-v0],[u1,(v0+v1)/2,.3,v1-v0]])box('conc',0x9d9a92,f,u,y(14,-2)-1.9,v,w,1.95,d,{open:'u'})
  }
 }

 function optimax(f,y){
  // The narrow island beside the lane with the hedge and two masts, and the one at the
  // side street with the third mast and the price pylon.
  island(f,y,[-9.2,6.6,9.75,11.15,.62]);island(f,y,[20.6,27.6,2.6,7.4,0])
  for(const [u,v] of [[-8.3,10.45],[5.6,10.45],[26.2,6.2]]){
   const g=y(u,v)
   post('sheet',0xe9a433,f,u,g-.3,v,.22,9.8,14,.12);post('zinc',0xb58127,f,u,g+.1,v,.3,.08,14)
   box('sheet',0xd99327,f,u,g+9.45,v,.16,.14,.9);box('lamp',0xffffff,f,u,g+9.4,v-.62,.2,.05,.5)
   D.circles?.push([...f.at(u,v),.26])
  }
  // shaped bushes on the corner island
  for(const [u,v,r] of [[21.7,3.7,.5],[22.8,3.4,.42],[21.6,6.3,.46],[26.9,3.6,.4]]){const g=y(u,v)+.1;bar('grass',0x3f5c33,f,[u,g,v],[u,g+r*1.1,v],r,9,r*.92);bar('grass',0x4d6d3c,f,[u,g+r*1.1,v],[u,g+r*1.7,v],r*.92,9,r*.4)}
  // The pylon: amber sheet, narrower in the middle, red foot, dark price fields without figures.
  B.paint('hifa',340,150,(g,w,h)=>{g.fillStyle='#e9a433';g.fillRect(0,0,w,h);B.text(g,'HIFA',w*.1,h*.24,w*.8,h*.52,{fill:'#c92720'})})
  B.paint('krug',160,160,(g,w,h)=>{g.fillStyle='#e9a433';g.fillRect(0,0,w,h);g.fillStyle='#c92720';g.beginPath();g.arc(w/2,h/2,w*.45,0,7);g.fill();g.strokeStyle='#e9a433';g.lineWidth=w*.07;for(const s of [-1,1]){g.beginPath();g.moveTo(w/2+s*w*.24,h*.72);g.lineTo(w/2+s*w*.1,h*.28);g.stroke()}g.beginPath();g.moveTo(w*.33,h*.55);g.lineTo(w*.67,h*.55);g.stroke()})
  const u=24,v=4.9,g=y(u,v),P=frame(...f.at(u,v),f.a+PI/2,0) // its faces look along the road
  box('conc',0x9b988f,P,0,g-.3,0,2.3,.45,1.1);box('sheet',0xb8261f,P,0,g+.15,0,1.75,1.05,.52)
  box('sheet',0xe9a433,P,0,g+1.2,0,1.62,3.9,.44);box('sheet',0xe9a433,P,0,g+5.1,0,1.86,2,.5)
  for(const s of [0,2]){const q=P.turn(0,0,s);for(let k=0;k<4;k++)box('flat',0x23211f,q,0,g+1.5+k*.86,.225,1.36,.66,.03,{open:'b'});B.sign(q,'hifa',0,g+5.25,.256,1.7,.75);B.sign(q,'krug',0,g+6.05,.256,.92,.92)}
  solid(P,-1.1,1.1,-.5,.5)
  // round red sign and flags at the corner of the canopy
  const e=y(6.4,8.6);post('sheet',0xe9a433,f,6.35,e+3.2,9.25,.06,3.5,8)
  for(const s of [0,2]){const q=frame(...f.at(6.35,9.25),f.a+PI/2,0).turn(0,0,s);B.sign(q,'krug',0,e+5.6,.05,.95,.95)}
  for(const [w,c] of [[-4.6,0xc92720],[-3.2,0xe9e6dc],[-1.8,0xe9a433]]){const g=y(w,10.5);post('zinc',0xc3c6c7,f,w,g,10.5,.035,6.4,8,.025);for(const s of [1,-1])face('fabric',c,f,s>0?[[w+.04,g+4.3,10.52],[w+.95,g+4.2,10.56],[w+.95,g+6.1,10.56],[w+.04,g+6.25,10.52]]:[[w+.95,g+4.2,10.55],[w+.04,g+4.3,10.51],[w+.04,g+6.25,10.51],[w+.95,g+6.1,10.55]])}
  // Lawn with the row of white stones round the south side of the shop.
  const lawn=(u,v)=>((u+7.6)/4.6)**2+((v+3.1)/3.9)**2<1&&u<-7.5,ring=[];for(let k=0;k<=14;k++){const t=PI/2+PI*k/14;ring.push([-7.6+cos(t)*4.6,-3.1+sin(t)*3.9])}
  kerb(f,y,ring,false);{const c=[-7.6,-3.1],h=(u,v)=>y(u,v)+.13;for(let k=1;k<ring.length;k++){const a=ring[k-1],b=ring[k];face('grass',0x5f7146,f,[[c[0],h(...c),c[1]],[a[0],h(...a),a[1]],[b[0],h(...b),b[1]]].reverse())}}
  B.reseed(41);for(let k=1;k<14;k++){const t=PI/2+PI*k/14,s=.17+B.rand()*.1,p=[-7.6+cos(t)*4.15,-3.1+sin(t)*3.45],g=y(...p)+.08;bar('conc',0xc9c4b6,f,[p[0],g,p[1]],[p[0]+.02,g+s*1.1,p[1]],s,7,s*.55)}
  for(const [a,b,r] of [[-9.4,-4.8,.42],[-8.6,-1,.36]]){const g=y(a,b)+.1;bar('grass',0x415f35,f,[a,g,b],[a,g+r*1.5,b],r,9,r*.5)}
  // vacuum stand on the north side
  const n=y(13.6,2.2);box('conc',0x9d9a92,f,13.6,n-.1,2.2,1.3,.2,.8);box('sheet',0xe9a433,f,13.6,n+.1,2.2,.62,1.75,.5);box('flat',0x26282a,f,13.6,n+1.05,2.46,.4,.42,.02);for(const s of [-1,1])bar('flat',0x25272a,f,[13.6+s*.33,n+1.5,2.2],[13.6+s*.52,n+.35,2.45],.035,6);solid(f,13,14.2,1.8,2.6)
  // bays and arrows on the forecourt
  for(const v of [2.6,8.4])for(const s of [-7.6,8.6])arrow(f,y,s,v,1)
  for(let k=0;k<7;k++)rect(f,y,-11.6,9.4-k*1.25,.1,.7)
  for(let k=0;k<5;k++)rect(f,y,12+k*1.5,8.6,.8,.1)
 }

 const total=B.commit()
 const paved=(x,z)=>plates.some(({f,a,b,v0,v1,wide})=>{const [u,v]=f.local(x,z);return v>=v0&&v<=v1&&u>=a-wide(v)&&u<=b+wide(v)})
 return {...total,groups:B.groups,paved,tick:(x,z,alt)=>B.tick(x,z,alt)}
}
