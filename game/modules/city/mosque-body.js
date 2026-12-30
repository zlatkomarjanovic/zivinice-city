import {meshes,noise,rnd,smooth} from './mosque-mesh.js'
import {copperShell,copperBand,concreteBand,grain} from './mosque-paint.js'
import {angle} from './mosque-shell.js'
// The building seen from the street, measured on the owner's drone film, Walk01
// and the street photograph with solved cameras (mosque-notes.md). It takes the
// place of the first Blender model, which had one round dome. In reality a tall
// shell stands behind the white arch and a smaller one in front of it, with a
// glazed crescent between the two.
//
// The dome axis, the two minarets and the hall inside are where they always were.
// Heights count from the datum of the building, 7.856 m, in metres.
export const datum=7.856,street=.354
const {sin,cos,PI,hypot,sqrt,max,min,abs,atan2}=Math
// The arch and the shells: half width a at the foot, height H above foot.
export const foot=6.65
const curve=(X,p,q)=>max(0,1-X**p)**q
export const arch={outer:{a:9.51,H:15.65,p:1.907,q:.549},inner:{a:8.78,H:14.72,p:1.907,q:.549},v:-.47,glass:-.98}
export const front={a:7.47,b:7.52,H:13.17,p:1.726,q:.498,v:-1.06}
export const rear={a:9.51,b:9.15,H:15.65,p:1.907,q:.549,v:-.47}
export function shellAt(s,phi,X){const w=curve(X,s.p,s.q);return [s.a*w*cos(phi),foot+s.H*X,s.v+s.b*w*sin(phi)]}
const archAt=(r,t)=>{
 // t runs over the arch from the right foot (0) to the left one (1).
 const x=1-abs(2*t-1),X=1-(1-x)**2
 return [(t<.5?1:-1)*r.a*curve(X,r.p,r.q),foot+r.H*X]
}
export const minaret={u:15.55,shaft:1.14,paint:16.96,tip:49.84}
// Line of the shops, wing axes. It runs along Oslobodjenja, turns the corner with
// one tight curve and follows the boulevard. The first model had one long bow,
// v = 14.18 - .047 u^2 in the mosque axes.
export const arcade={u:13,v:13.35,r:2.2,end:-11.7,cap:.9,low:2.72,high:4.3}
export function arcadeLine(step=.45){
 const {u,v,r,end,cap}=arcade,P=[]
 const arc=(a,b,R,from,to,n)=>{for(let i=0;i<=n;i++){const t=(from+(to-from)*i/n)*PI/180;P.push({u:a+R*sin(t),v:b+R*cos(t),n:[sin(t),cos(t)]})}}
 const line=(a,b,c,d,nu,nv)=>{const n=Math.ceil(hypot(c-a,d-b)/step);for(let i=1;i<n;i++)P.push({u:a+(c-a)*i/n,v:b+(d-b)*i/n,n:[nu,nv]})}
 arc(end,v-cap,cap,-90,0,8)
 line(end,v,u-r,v,0,1)
 arc(u-r,v-r,r,0,90,14)
 line(u,v-r,u,end,1,0)
 arc(u-cap,end,cap,90,180,8)
 let s=0;P.forEach((p,i)=>{if(i)s+=hypot(p.u-P[i-1].u,p.v-P[i-1].v);p.s=s})
 return P
}
// Any point of the line at length s, moved out by d.
export function onLine(P,s,d=0){
 let i=1;while(i<P.length-1&&P[i].s<s)i++
 const a=P[i-1],b=P[i],t=min(1,max(0,(s-a.s)/(b.s-a.s)))
 const n=[a.n[0]+(b.n[0]-a.n[0])*t,a.n[1]+(b.n[1]-a.n[1])*t],l=hypot(...n)
 return {u:a.u+(b.u-a.u)*t+d*n[0]/l,v:a.v+(b.v-a.v)*t+d*n[1]/l,yaw:atan2(n[0],n[1]),n:[n[0]/l,n[1]/l]}
}
export const glazing=-1.02
// Outline of the solid ground floor in wing axes, for the collision of way
// 198669875. Its rear and the link to the wing keep their old corners.
export function footprint(){
 const P=arcadeLine().filter(p=>p.v>arcade.v-arcade.r-1&&p.u>arcade.end||p.u>arcade.u-1)
 const ring=P.map(p=>[p.u+glazing*p.n[0],p.v+glazing*p.n[1]]).filter(([u,v],i,a)=>!i||hypot(u-a[i-1][0],v-a[i-1][1])>.3)
 return [[-34.43,0],[-13.03,0],[-13,-13],[13,-13],[12,-12.7],...ring.reverse(),[-12.6,12.33],[-13.01,14],[-34.43,14]]
}
const white=0xe6ebee
// Seven ribbed caps over the entrance side, [u,v,foot,radius]. The two rows were
// located in the drone film and the aerial photograph. The middle one is larger.
export const caps=[[0,-13.6,10.6,2.1],[-3.75,-13.2,10.6,1.42],[3.75,-13.2,10.6,1.42],[-8.15,-8.05,6.55,1.42],[8.15,-8.05,6.55,1.42],[-11.2,-5.35,6.35,1.42],[11.2,-5.35,6.35,1.42]]
export function ribbedCap(M,u,v,y,r,{ribs=20,sheet='patina',seam='seam',tone=1,finial=true}={}){
 const profile=[[1.09,0],[1.11,.05],[1.1,.13],[1.0,.15],[1.015,.32],[.99,.52],[.9,.75],[.74,.97],[.53,1.14],[.3,1.26],[.12,1.34],[.05,1.42]].map(([a,h])=>[a*r,y+h*r*.86])
 M.lathe(sheet,u,v,profile,ribs*2,{tint:(p,n)=>{const a=atan2(p[0]-u,p[2]-v),k=Math.floor((a+PI)/PI/2*ribs),d=.72+.3*rnd(k,Math.round(r*9+u));return [d*tone,d*tone*1.02,d*tone]}})
 for(let i=0;i<ribs;i++){
  const a=(i+.5)*2*PI/ribs
  for(let j=3;j<profile.length-1;j++){const [R,h]=profile[j],[Q,k]=profile[j+1];M.bar(seam,[u+R*sin(a),h,v+R*cos(a)],[u+Q*sin(a),k,v+Q*cos(a)],.035,.045)}
 }
 if(finial){const h=y+1.42*r*.86;M.lathe('spire',u,v,[[.05,h-.05],[.045,h+.1],[.1,h+.17],[.115,h+.23],[.05,h+.31],[.035,h+.38],[.07,h+.43],[.065,h+.49],[.015,h+.6],[0,h+.75]],8)}
}
// grime below ledges and at the foot of white walls
export const soil=(foot,strength=.3)=>(p,n)=>{
 const a=noise((p[0]+p[2])*1.7,p[1]*.6),b=noise((p[0]-p[2])*6,p[1]*.4)
 const d=1-strength*(.65*smooth(.7,0,p[1]-foot)+.35*smooth(.5,.85,.6*a+.4*b))
 return [d,d*.995,d*.975]
}
function dome(M){
 // Front shell and its flared foot in one skin. The rim reaches 8.4 x 7.95 m.
 const n=84,rows=34,strips=28
 const skin=(phi,j)=>{
  if(j>=5){const s=(j-5)/(rows-5),X=.045+(.9995-.045)*(1-(1-s)**1.7);return shellAt(front,phi,X)}
  const t=1-j/5,p=shellAt(front,phi,.045),R=[8.4*cos(phi),0,-.56+7.95*sin(phi)]
  return [p[0]+(R[0]-p[0])*t**1.35,p[1]-(p[1]-6.09)*(1-(1-t)**1.6),p[2]+(R[2]-p[2])*t**1.35]
 }
 M.grid('front',(i,_,k,j)=>skin(PI*(1-i),j),n,rows,{uv:(i,j,p)=>[i,(p[1]-6.09)/(foot+front.H-6.09)]})
 for(let k=0;k<=strips;k++){
  const phi=PI*(1-k/strips)
  M.grid('seam',(i,_,q,j)=>{
   const p=skin(phi,j),o=[0,.018,.018,0][q]*2.4,w=[-.034,-.017,.017,.034][q]*(j>rows-5?(rows-j+1)/6:1)
   const m=hypot(p[0]/front.a,(p[2]-front.v)/front.b)||1,e=[p[0]/front.a**2,(p[2]-front.v)/front.b**2],l=hypot(...e)||1
   return [p[0]+e[0]/l*o-sin(phi)*w,p[1]+(j>18?o*.7:o*.2)*min(1,m*2),p[2]+e[1]/l*o+cos(phi)*w]
  },3,rows,{flip:true,tint:p=>{const d=smooth(8,17,p[1]);return [.8+.9*d,.85+.95*d,.82+.9*d]}})
 }
 // White rim, soffit and the wall behind it.
 const ring=(a,b,v,h)=>i=>[a*cos(PI*(1-i)),h,v+b*sin(PI*(1-i))]
 const strip=(key,A,B,o={})=>M.grid(key,(i,j)=>(j?B:A)(i),56,1,{tint:soil(5.4,.18),...o})
 strip('white',ring(8.39,7.94,-.56,5.70),ring(8.43,7.98,-.56,6.11))
 strip('patina',ring(8.43,7.98,-.56,6.11),ring(8.3,7.84,-.56,6.15))
 strip('white',ring(7.45,7.0,-.56,5.62),ring(8.39,7.94,-.56,5.70))
 strip('white',ring(7.45,7.0,-.56,3.3),ring(7.45,7.0,-.56,5.62),{tint:soil(3.5,.4)})
 // Three round white bays carry the rim, two dark doors lead to the terrace.
 for(const a of [-45,0,45]){
  const t=a*PI/180,u=7.22*sin(t),v=-.56+6.77*cos(t)
  M.lathe('white',u,v,[[.98,3.3],[.98,5.66]],28,{tint:soil(3.5,.4)})
 }
 for(const a of [-68,-22,68]){
  const t=a*PI/180,u=7.46*sin(t),v=-.56+7.01*cos(t),yaw=atan2(sin(t)/7.45,cos(t)/7)
  if(a===-22){opening(M,u,v,yaw,1.3,4.35,.72,3)}
  else opening(M,u,v,yaw,1.05,3.52,1.98,2)
 }
}
// A small window or door set into a wall: frame, dark pane, sill.
export function opening(M,u,v,yaw,w,y,h,n){
 const c=cos(yaw),s=sin(yaw),at=(x,z)=>[u+c*x+s*z,v-s*x+c*z]
 const b=(key,x,y,z,W,H,D)=>{const [a,d]=at(x,z);M.box(key,a,y,d,W,H,D,yaw,{skip:'b'})}
 b('dark',0,y,.01,w,h,.02)
 b('pane',0,y+.05,.035,w-.1,h-.1,.012)
 for(const k of [-1,1])b('frame',k*(w/2),y-.02,.05,.07,h+.06,.1)
 for(const k of [0,1])b('frame',0,y+k*h-.035,.05,w+.07,.07,.1)
 for(let i=1;i<n;i++)b('frame',(i/n-.5)*w,y,.045,.05,h,.07)
 b('white',0,y-.1,.09,w+.22,.07,.2)
}
function vault(M){
 // The tall shell behind the arch.
 const n=72,rows=30
 const at=(i,j)=>{const X=1-(1-min(.9995,j))**1.8;return shellAt(rear,PI+PI*(1-i),X)}
 M.grid('rear',(i,j)=>{const p=at(1-i,j);return p},n,rows,{flip:true,uv:(i,j,p)=>[i,(p[1]-foot)/rear.H]})
 for(let k=1;k<30;k++){
  const phi=PI+PI*k/30
  M.grid('seam',(i,_,q,j)=>{
   const X=1-(1-min(.9995,j/rows))**1.8,p=shellAt(rear,phi,X),o=[0,.045,.045,0][q],w=[-.034,-.017,.017,.034][q]*(j>rows-4?(rows-j+1)/5:1)
   const e=[p[0]/rear.a**2,(p[2]-rear.v)/rear.b**2],l=hypot(...e)||1
   return [p[0]+e[0]/l*o-sin(phi)*w,p[1]+o*.7*X,p[2]+e[1]/l*o+cos(phi)*w]
  },3,rows,{flip:true})
 }
 // Wall under it, from the terrace to the copper, open at the entrance.
 for(const k of [-1,1])M.grid('white',(i,j)=>{const a=PI+k*(.17+(PI/2-.17)*i);return [9.52*sin(a),3.4+j*3.3,-.47+9.16*cos(a)]},24,1,{flip:k<0,tint:soil(3.6,.35)})
}
// The arch belongs to the street side: its crown is 30 cm lower than the vault of
// the hall, so both parts are never shown together.
function archway(M){
 // White arch: front face, both edges and the reveal in front of the glass.
 const N=72,A=(r,z,d=0)=>i=>{const [u,h]=archAt(r,i);const [a,b]=archAt(arch.outer,i),[c,e]=archAt(arch.inner,i);return [u+(a-c)*d,h+(b-e)*d,z]}
 const S=(key,P,Q,o)=>M.grid(key,(i,j)=>(j?Q:P)(1-i),N,1,o)
 const w={tint:p=>{const d=1-.2*smooth(.5,.8,noise(p[0]*2.3+p[1]*2.3,4));return [d,d,d*.985]}}
 S('white',A(arch.inner,arch.v),A(arch.outer,arch.v),w)
 S('white',A(arch.inner,arch.glass-.05),A(arch.inner,arch.v),w)
 S('frame',A(arch.outer,arch.v+.03),A(arch.outer,arch.v-.12,.06))
 S('frame',A(arch.outer,arch.v+.03,-.02),A(arch.outer,arch.v+.03))
 // Crescent of tinted glass down to the front shell, about 1.3 m panes with
 // dark bars. The inner edge lies behind the copper.
 const inner=t=>{const x=1-abs(2*t-1),X=1-(1-x)**2,w=curve(X,front.p,front.q);return [(t<.5?1:-1)*front.a*.97*w,foot+front.H*.985*X]}
 M.grid('crescent',(i,j)=>{const a=archAt(arch.inner,1-i),b=inner(1-i);return [b[0]+(a[0]-b[0])*j,b[1]+(a[1]-b[1])*j,arch.glass]},N,1,{smooth:false})
 // Bars at equal distances along the arch.
 const L=[0];for(let i=1;i<=400;i++){const a=archAt(arch.inner,i/400),b=archAt(arch.inner,(i-1)/400);L.push(L[i-1]+hypot(a[0]-b[0],a[1]-b[1]))}
 for(let k=1;k<32;k++){
  const s=L[400]*k/32;let i=0;while(L[i]<s)i++
  const a=archAt(arch.inner,i/400),b=inner(i/400)
  M.bar('frame',[b[0],b[1],arch.glass+.04],[a[0],a[1],arch.glass+.04],.06,.07)
 }
 for(const d of [0,.62])for(let i=0;i<N;i++){
  const p=t=>{const a=archAt(arch.inner,t),b=inner(t);return [a[0]+(b[0]-a[0])*d,a[1]+(b[1]-a[1])*d,arch.glass+.045]}
  if(!d||i>N*.4&&i<N*.6)M.bar('frame',p(i/N),p((i+1)/N),.06,.07)
 }
}
function towers(M){
 for(const k of [-1,1]){
  const u=k*minaret.u,v=0,L=M.lathe,seed=k+3
  // The painted foot ends in a hand-made row of points, 17 m above the street.
  const teeth=i=>minaret.paint+.27*(2*abs((i*9+seed*.37)%1-.5)-.5)+.2*(noise(i*31,seed)-.5)
  const shaft=h=>1.15-.07*smooth(5,38,h)
  const round=(key,y0,y1,n,o)=>M.grid(key,(i,j)=>{const a=i*2*PI,h=y0(i)+(y1(i)-y0(i))*j,r=shaft(h);return [u+r*sin(a),h,v+r*cos(a)]},72,n,{wrap:true,...o})
  round('mint',()=>9.6,teeth,8,{tint:p=>{const a=atan2(p[0]-u,p[2]);let d=1-.12*noise(a*5+9,p[1]*.4)-.25*smooth(10.6,9.7,p[1]);if(p[1]<11.3&&noise(a*2.2+k*3,p[1]*1.5)>.72)return [1.12,1.02,1.12];return [d,d,d]}})
  round('white',teeth,()=>38.1,12,{tint:p=>{const a=atan2(p[0]-u,p[2]),d=1-.1*noise(a*7,p[1]*.13)-.22*smooth(36.6,38,p[1]);return [d,d,d*.985]}})
  // Lower gallery: painted soffit, dark copper guard in twelve sheets.
  L('white',u,v,[[1.1,37.25],[1.42,37.48],[1.86,37.74],[2.0,37.78]],36,{tint:()=>[.74,.71,.64]})
  L('band2',u,v,[[2.0,37.78],[2.06,37.83],[2.06,39.17],[2.1,39.22],[1.98,39.22],[1.98,38.0]],36,{hard:true,tint:p=>{const a=(atan2(p[0]-u,p[2])+PI)*12/PI/2,d=.7+.7*rnd(Math.floor(a),seed);return [d,d,d*.94]}})
  L('band2',u,v,[[1.98,38.0],[1.05,38.0]],36)
  for(let i=0;i<12;i++){const a=i*PI/6;M.bar('seam',[u+2.08*sin(a),37.83,2.08*cos(a)],[u+2.08*sin(a),39.2,2.08*cos(a)],.05,.05);M.bar('white',[u+1.78*sin(a+.26),38,1.78*cos(a+.26)],[u+1.78*sin(a+.26),40.35,1.78*cos(a+.26)],.07,.07)}
  L('white',u,v,[[1.08,38.0],[1.08,40.4]],28,{tint:()=>[.8,.79,.76]})
  // Upper drum, wider at its top, and the shallow roof over it.
  L('white',u,v,[[1.08,40.3],[1.72,40.27]],36,{tint:()=>[.6,.58,.54]})
  L('band2',u,v,[[1.72,40.27],[1.78,40.3],[1.98,41.2],[2.08,41.3],[2.08,41.42]],36,{tint:p=>{const a=(atan2(p[0]-u,p[2])+PI)*14/PI/2,d=.7+.75*rnd(Math.floor(a),seed+5);return [d,d,d*.94]}})
  L('band2',u,v,[[2.08,41.42],[1.42,41.78]],36)
  for(let i=0;i<14;i++){const a=(i+.5)*PI/7;M.bar('seam',[u+1.79*sin(a),40.3,1.79*cos(a)],[u+2.0*sin(a),41.24,2.0*cos(a)],.045,.045);M.bar('seam',[u+2.07*sin(a),41.43,2.07*cos(a)],[u+1.43*sin(a),41.79,1.43*cos(a)],.045,.035)}
  // Painted ring: fresh green on the western minaret, older sea green on the other.
  L(k<0?'lime':'sea',u,v,[[1.42,41.74],[1.42,42.44],[1.33,42.46]],36,{hard:true})
  L('spire',u,v,[[1.36,42.44],[1.3,42.62],[1.08,43.3],[.84,44.35],[.62,45.6],[.45,46.8],[.33,47.8],[.27,48.36],[.2,48.42]],28)
  for(let i=0;i<14;i++){const a=i*PI/7,P=[[1.36,42.46],[1.09,43.3],[.85,44.35],[.63,45.6],[.46,46.8],[.28,48.36]];for(let j=1;j<P.length;j++)M.bar('seam',[u+P[j-1][0]*sin(a),P[j-1][1],P[j-1][0]*cos(a)],[u+P[j][0]*sin(a),P[j][1],P[j][0]*cos(a)],.035,.05)}
  L('spire',u,v,[[.1,48.4],[.09,48.5],[.24,48.62],[.27,48.74],[.2,48.86],[.07,48.93],[.18,49.04],[.2,49.13],[.14,49.24],[.05,49.3],[.12,49.38],[.12,49.46],[.03,49.55],[0,minaret.tip]],12)
 }
}
// Round bay on both sides of the front shell. It reaches into the full circle of
// the hall, so it belongs to the street side and steps aside with it.
function bays(M){
 for(const k of [-1,1]){
  const seam=(a,b)=>M.bar('seam',a,b,.035,.045)
  const c=k*8.4,w=1.2,R=2.05,o={a0:-PI/2-.1,a1:PI/2+.1},Q=(key,profile,t={})=>M.lathe(key,c,w,profile,24,{...o,...t})
  Q('white',[[1.7,5.66],[2.02,5.76],[2.1,5.95],[2.12,6.98],[2.0,7.0]],{tint:soil(5.6,.22)})
  M.lathe('curtain',c,w,[[R-.14,6.97],[R-.14,8.3]],8,{...o,hard:true,tint:blind(k+9)});Q('pane',[[R,6.97],[R,8.3]])
  Q('band',[[2.1,8.27],[2.13,8.31],[2.17,9.2],[2.22,9.33]],{uv:(i,j)=>[.55+.4*i,j]})
  Q('patina',[[2.22,9.33],[1.1,9.5],[.02,9.58]])
  for(let i=0;i<=8;i++){const a=(i/4-1)*PI/2;M.bar('frame',[c+R*sin(a),6.97,w+R*cos(a)],[c+R*sin(a),8.3,w+R*cos(a)],.065,.08);seam([c+2.21*sin(a),9.34,w+2.21*cos(a)],[c+.1*sin(a),9.59,w+.1*cos(a)])}
  M.grid('white',(i,j)=>[k*(7.4+1.35*i),3.3+2.5*j,.35],1,2,{flip:k<0,smooth:false,tint:soil(3.5,.42)})
 }
}
// Glazed gallery around each minaret, the bridge to the hall and the small round
// bay in front of the foot of the arch.
// Behind the gallery panes it is mostly dark, a few hold a light cloth.
const blind=seed=>p=>rnd(Math.floor(p[0]*1.05+p[2]*1.3),seed)>.74?[.62,.5,.33]:[.035,.05,.052]
function pods(M){
 for(const k of [-1,1]){
  const u=k*minaret.u,seam=(a,b)=>M.bar('seam',a,b,.035,.045)
  M.lathe('patina',u,0,[[2.62,9.27],[2.66,9.33],[1.9,9.62],[1.16,9.88]],48,{tint:p=>{const d=.75+.35*rnd(Math.floor((atan2(p[0]-u,p[2])+PI)*16/PI),k+4);return [d,d*1.03,d]}})
  for(let i=0;i<32;i++){const a=i*PI/16;seam([u+2.66*sin(a),9.34,2.66*cos(a)],[u+1.16*sin(a),9.89,1.16*cos(a)])}
  // Omit the inner arc shared with the glazed bridge, including its head band.
  const join={a0:-k*PI/2+.83,a1:-k*PI/2+2*PI-.83}
  M.lathe('band',u,0,[[2.53,8.27],[2.56,8.31],[2.6,9.15],[2.66,9.33]],40,{...join,uv:(i,j)=>[i,j]})
  M.lathe('pane',u,0,[[2.44,6.97],[2.44,8.3]],40,join)
  M.lathe('curtain',u,0,[[2.3,6.97],[2.3,8.3]],12,{...join,hard:true,tint:blind(k)})
  for(let i=0;i<=12;i++){const a=join.a0+(join.a1-join.a0)*i/12;M.bar('frame',[u+2.46*sin(a),6.97,2.46*cos(a)],[u+2.46*sin(a),8.3,2.46*cos(a)],.075,.09)}
  M.lathe('frame',u,0,[[2.54,6.99],[2.54,7.05],[2.44,7.05]],40,{...join,hard:true})
  M.lathe('white',u,0,[[1.35,5.32],[2.05,5.42],[2.42,5.62],[2.53,5.86],[2.56,6.6],[2.56,6.98],[2.44,7.0]],48,{tint:soil(5.6,.22)})
  // Mint pier with four white arms under the round floor.
  M.lathe('mint',u,0,[[1.28,3.3],[1.28,5.2],[1.36,5.34]],28,{tint:soil(3.5,.3)})
  for(let q=0;q<4;q++){
   const a=q*PI/2+PI/4,S=sin(a),C=cos(a),P=(r,h,w)=>[u+S*r+C*w,h,C*r-S*w],arc=t=>[2.4-1.15*sin(t*PI/2),3.5+2.0*(1-cos(t*PI/2))+0*t]
   // The arm leaves the pier high up and curves down to the edge of the roof.
   const inner=t=>[1.28+1.15*t,5.36-.0*t],low=t=>[1.28+1.15*t,5.36-1.5*(t*t)]
   for(const w of [-.11,.11])M.grid('white',(i,j)=>{const [r,h]=inner(i),[,l]=low(i);return P(r,l-.24+(h+.24-l+.05)*j,w)},8,1,{flip:w>0,smooth:false})
   M.grid('white',(i,j)=>{const [r,l]=low(i);return P(r,l-.24,(j-.5)*.22)},8,1)
   M.grid('white',(i,j)=>P(2.43,3.62+1.9*i,(j-.5)*.22),1,1,{smooth:false})
  }
  // Bridge. Both long sides are glazed, the copper roof is low and hipped.
  const x0=8.6,x1=13.98,z=1.95
  for(const e of [-1,1]){
   const f=e*k<0,at=(h0,h1,d0,d1)=>(i,j)=>[k*(x0+(x1-x0)*i),h0+(h1-h0)*j,e*(z+d0+(d1-d0)*j)]
   M.grid('white',at(5.74,6.98,0,.06),6,2,{flip:f,smooth:false,tint:soil(5.6,.22)})
   M.grid('curtain',at(6.97,8.3,-.16,-.16),6,1,{flip:f,smooth:false,tint:blind(k+e*3)})
   M.grid('pane',at(6.97,8.3,-.04,-.04),1,1,{flip:f,smooth:false})
   M.grid('band',at(8.27,9.3,.06,.13),1,1,{flip:f,smooth:false,uv:(i,j)=>[.1+.3*i,j]})
   M.grid('patina',(i,j)=>[k*(x0+(x1-x0)*i),9.3+.17*j,e*(z+.15)*(1-j)],1,1,{flip:f,smooth:false})
   for(let i=0;i<=6;i++){const s=k*(x0+.4+(x1-x0-.4)*i/6);M.bar('frame',[s,6.97,e*(z-.01)],[s,8.3,e*(z-.01)],.065,.08);seam([s,9.31,e*(z+.15)],[s,9.48,0])}
   M.bar('frame',[k*x0,7.02,e*z],[k*x1,7.02,e*z],.09,.07)
  }
  M.grid('white',(i,j)=>[k*(x0+(x1-x0)*i),5.74,(j-.5)*2*z],1,1,{flip:k>0,smooth:false,tint:()=>.8})
  // Set-back wall of the terrace below the bridge, with one long dark window.
  const wall=(a,b)=>M.grid('white',(i,j)=>[k*(a+(b-a)*i),3.3+2.5*j,.35],4,2,{flip:k<0,smooth:false,tint:soil(3.5,.42)})
  wall(8.75,14.4)
  opening(M,k*11.7,.36,0,3.3,4.45,.86,4)
 }
}
// Terrace over the shops, the concrete fascia and the shop fronts. Wing axes.
export const panels=(()=>{
 const P=arcadeLine(),L=P.at(-1).s,cap=arcade.cap*PI/2,leg=arcade.u-arcade.r-arcade.end,turn=arcade.r*PI/2,out=[0,cap+.35]
 for(let i=1;i<=7;i++)out.push(cap+leg*i/7)
 for(let i=0;i<7;i++)out.push(cap+leg+turn+leg*i/7)
 out.push(L-cap-.35,L)
 return {P,L,cuts:out.sort((a,b)=>a-b).filter((v,i,a)=>!i||v-a[i-1]>.6||i===a.length-1)}
})()
// Section of the fascia, outward and up: soffit, belly, folded coping, inner face.
const belly=[[-.62,2.80],[.1,2.72],[.38,2.77],[.59,2.93],[.71,3.17],[.75,3.46],[.71,3.74],[.6,3.99],[.43,4.17],[.24,4.27],[.1,4.3]]
function fascia(M){
 const {P,L,cuts}=panels,len=[0];for(let i=1;i<belly.length;i++)len.push(len[i-1]+hypot(belly[i][0]-belly[i-1][0],belly[i][1]-belly[i-1][1]))
 const at=(s,[d,h],shrink=0)=>{const p=onLine(P,s,d-shrink);return [p.u,h,p.v]}
 for(let k=1;k<cuts.length;k++){
  const a=cuts[k-1]+(k>1?.018:0),b=cuts[k]-(k<cuts.length-1?.018:0),bend=P.some(p=>p.s>a+.1&&p.s<b-.1&&abs(p.n[0]*p.n[1])>.02)
  const n=bend?Math.ceil((b-a)/.24):2
  M.grid('fascia',(i,_,q,j)=>at(a+(b-a)*i,belly[j]),n,belly.length-1,{uv:(i,j)=>[(a+(b-a)*i)/L,len[Math.round(j*(belly.length-1))]/len.at(-1)]})
  // Edges of the shell at the open joint.
  for(const [s,f] of [[a,true],[b,false]])M.grid('joint',(i,_,q,j)=>at(s,belly[j],q?0:.09),1,belly.length-1,{flip:!f,smooth:false})
  if(k>1){
   const s=cuts[k-1];M.grid('joint',(i,_,q,j)=>at(s-.03+.06*i,belly[j],.075),1,belly.length-1)
   // Every third joint was filled again with a white compound.
   if(k%3===1)M.grid('white',(i,_,q,j)=>at(s-.016+.032*i,belly[j],-.004-.012*noise(j*3,k)),1,belly.length-1,{tint:()=>.86})
  }
 }
 const N=P.length-1,seg=(key,f,o)=>M.grid(key,(i,j,q)=>f(P[q].s,j),N,1,o)
 // Thin folded coping, the back of the parapet and the floor of the terrace.
 const strip=(key,A,B)=>seg(key,(s,j)=>at(s,j?B:A))
 strip('alu',[.145,4.275],[.15,4.33]);strip('alu',[.15,4.33],[-.1,4.345]);strip('alu',[-.1,4.345],[-.1,4.27])
 strip('soffit',[-.1,4.27],[-.1,3.45])
 const ring=P.map(p=>[p.u-.08*p.n[0],p.v-.08*p.n[1]])
 // The terrace ends at the diagonal of the rear rooms.
 M.flat(THREE,'terrace',[...ring,[-12.6,-11.7],[-12.6,12.4]].map(([u,v])=>[u,-v]),[],(x,y)=>[x,3.49,-y],{tint:p=>.82+.25*noise(p[0]*.7,p[2]*.7)})
 // Soffit back to the shop windows.
 M.flat(THREE,'soffit',[...P.map(p=>[p.u-.6*p.n[0],p.v-.6*p.n[1]]),[8.6,-12.3],[8.6,9],[-12.3,9]].map(([u,v])=>[u,-v]),[],(x,y)=>[x,2.81,-y],{flip:true})
 // White opal globes on short stubs, at every second joint.
 for(let k=2;k<cuts.length-1;k+=2){
  const p=onLine(P,cuts[k],.02)
  M.lathe('alu',p.u,p.v,[[.035,4.3],[.035,4.44],[.07,4.46],[.075,4.5]],10)
  M.lathe('globe',p.u,p.v,Array.from({length:11},(_,i)=>[max(.0001,.2*sin(i*PI/10)),4.68-.2*cos(i*PI/10)]),20)
 }
}
let THREE=null
function shops(M,ground){
 const {P,L}=panels,cap=arcade.cap*PI/2,step=3.3
 const at=(s,d,h)=>{const p=onLine(P,s,d);return [p.u,h,p.v]}
 const N=P.length-1
 const low=min(...P.map(p=>ground(p.u,p.v)))-.35,floor=.46
 // Granite kerb of the shop floor and the plinth under the panes.
 M.grid('stone',(i,j,q)=>at(P[q].s,glazing+.16,low+(floor-low)*j),N,1,{tint:soil(.25,.3)})
 M.grid('stone',(i,j,q)=>at(P[q].s,glazing+.16-.03*j,floor),N,1)
 M.flat(THREE,'floor',[...P.filter(p=>p.u>arcade.end&&p.v>arcade.end).map(p=>[p.u+(glazing-.2)*p.n[0],p.v+(glazing-.2)*p.n[1]]),[8.6,-12],[8.6,9],[-12,9]].map(([u,v])=>[u,-v]),[],(x,y)=>[x,floor-.02,-y])
 // Rooms: back wall 2.6 m behind the glass, lit at night.
 const back=arcade.v+glazing-2.6,side=arcade.u+glazing-2.6,shade={smooth:false,tint:p=>.55+.45*noise(p[0]*2.2+p[2]*2.2,floor)}
 M.grid('room',(i,j)=>[-12.1+(side+12.1)*i,floor+2.4*j,back],12,1,shade)
 M.grid('room',(i,j)=>[side,floor+2.4*j,back+(-12.1-back)*i],12,1,shade)
 // Both ends are closed by a plain wall under the round nose.
 M.box('white',arcade.end-.2,low,arcade.v-2.3,.24,2.86-low,2.9,0,{tint:soil(.3,.34)})
 M.box('white',arcade.u-2.3,low,arcade.end-.2,2.9,2.86-low,.24,0,{tint:soil(.3,.34)})
 // Bays between white piers. s runs from the wing round the corner to the boulevard.
 const S=[];for(let i=0;i<=7;i++)S.push(cap+(arcade.u-arcade.r-arcade.end)*i/7)
 const turn=S.at(-1)+arcade.r*PI/2;for(let i=0;i<=7;i++)S.push(turn+(arcade.u-arcade.r-arcade.end)*i/7)
 const put=(key,s,d,h,w,H,D,o)=>{const p=onLine(P,s,d);M.box(key,p.u,h,p.v,w,H,D,p.yaw,o)}
 for(const s of S){
  put('white',s,glazing+.1,low,.42,2.86-low,.42,{tint:soil(.3,.34)})
  put('white',s,glazing+.12,2.56,.54,.26,.5,{tint:()=>.93})
 }
 // Two free columns stand under the fascia on each side of the corner.
 for(const s of columns())  {const p=onLine(P,s,-.22),g=ground(p.u,p.v)-.1;M.lathe('white',p.u,p.v,[[.24,g],[.24,g+.3],[.19,g+.33],[.19,2.5]],18,{tint:soil(g+.1,.5)});M.box('white',p.u,2.5,p.v,.5,.3,.5,p.yaw)}
 for(let i=1;i<S.length;i++){
  const a=S[i-1]+.21,b=S[i]-.21,mid=(a+b)/2,w=b-a,corner=i===8,door=[1,4,7,10,13].includes(i)
  const n=corner?6:1
  for(let k=0;k<n;k++){
   const s0=a+w*k/n,s1=a+w*(k+1)/n,m=(s0+s1)/2,W=(s1-s0)*(corner?.72:1)
   put('pane',m,glazing,floor+.06,W-.06,2.02,.02,{skip:'btulr'})
   put('frame',m,glazing+.01,floor,W,.09,.1);put('frame',m,glazing+.01,2.44,W,.09,.1)
   put('frame',s0,glazing+.01,floor,.06,2.1,.1)
   // Panel above the panes where the signs hang.
   put('white',m,glazing-.02,2.53,W+.04,.3,.06,{tint:()=>.8})
  }
  if(!corner){
   const parts=door?[-.17,.17]:[-.25,0,.25]
   for(const t of parts)put('frame',mid+w*t,glazing+.01,floor,.055,2.1,.09)
   if(door){put('frame',mid,glazing+.03,floor,w*.34,.24,.05);put('alu',mid+w*.12,glazing+.09,floor+.8,.03,.55,.03)}
   else{put('frame',mid,glazing+.005,1.0,w,.05,.08)}
   // Things that stand in the windows, all in quiet colours.
   for(let q=0;q<5;q++)put('goods',a+w*(q+.5)/5,glazing-.45-.5*rnd(i,q),floor,.28+.2*rnd(q,i),.5+.9*rnd(i,q+7),.25,{tint:()=>[[.85,.8,.72],[.4,.36,.33],[.6,.28,.22],[.3,.38,.45],[.75,.68,.5]][(i*3+q*2)%5]})
  }
 }
}
export const columns=()=>{const {L}=panels,m=L/2;return [m-8.1,m-4.8,m-2.0,m+2.0,m+4.8,m+8.1]}
// Rooms behind the hall: their wall to the boulevard, the roof and the parapet.
function rearRooms(M){
 // Wing axes. The entrance gallery covers u below -1.1.
 const z=-12.98,a=-1.05,b=12.4,n=4,w=(b-a)/n
 const W=(key,u,y,d,w,h,t,o)=>M.box(key,u,y,z-d,w,h,t,PI,o)
 W('white',(a+b)/2,3.12,-.12,b-a,.42,.36,{tint:soil(3,.3)})
 for(let i=0;i<n;i++){
  const c=a+w*(i+.5)
  for(const [y0,s,h] of [[-.6,.75,1.75],[3.4,4.1,1.35]]){
   const top=y0<0?3.12:6.32,half=1.2
   // Wall around the opening, 22 cm deep reveals.
   for(const k of [-1,1])W('white',c+k*(w/4+half/2),y0,0,w/2-half,top-y0,.24,{tint:soil(y0+.8,.3)})
   W('white',c,y0,0,half*2,s-y0,.24,{tint:soil(y0+.8,.3)});W('white',c,s+h,0,half*2,top-s-h,.24)
   W('dark',c,s,-.09,half*2,h,.02);W('pane',c,s,-.05,half*2,h,.02)
   for(const k of [-1,0,1])W('frame',c+k*(half-.03),s,-.03,.06,h,.07)
   for(const k of [0,1])W('frame',c,s+k*(h-.06),-.03,half*2,.06,.07)
   W('white',c,s-.06,.06,half*2+.16,.06,.3,{tint:()=>.9})
  }
 }
 for(let i=0;i<=n;i++)W('white',a+w*i,-.6,.1,.3,6.9,.16,{tint:soil(.3,.35)})
 W('white',(a+b)/2,6.32,0,b-a+.1,.42,.3,{tint:soil(6.2,.4)})
 W('patina',(a+b)/2,6.74,0,b-a+.24,.05,.42,{tint:()=>.6})
}
// Copper roof of these rooms, sloped to the diagonal. Mosque axes.
function rearRoof(M){
 for(const k of [-1,1]){
  const n=14
  M.grid('patina',(i,j)=>{
   const a=PI+k*(PI/2*.98-.02)*(1-i)+0,x=9.45*sin(a),z=-.47+9.1*cos(a),l=17.95/(abs(sin(a))+abs(cos(a)))
   const X=l*sin(a),Z=l*cos(a);return [x+(X-x)*j,6.98-.62*j,z+(Z-z)*j]
  },n,1,{flip:k<0,tint:p=>{const d=.16+.14*noise(p[0]*1.3,p[2]*1.3);return [d*1.05,d,d*1.02]}})
 }
}
const copies=(list,f)=>list.forEach(f)
// The baked shell deliberately omits the movable front. Keep the same mesh
// from the first lit street through entry into the prayer hall.
export function firstDome(T){
 const shell=new T.Group(),face=meshes()
 shell.name='Islamski centar · prednja kupola'
 shell.userData.live=true
 shell.position.set(115.63,datum,-305.72);shell.rotation.y=angle
 dome(face);archway(face);bays(face)
 const colors={front:0x599579,seam:0x426d59,patina:0x528167,frame:0x20282a,alu:0xb9bdbf,white:0xf3f0e6,pane:0x38585f,crescent:0x28535c,dark:0x141a1c}
 face.build(T,shell,key=>new T.MeshStandardMaterial({color:colors[key]??0xece8df,roughness:.64,vertexColors:true}),'Prednja kupola')
 return shell
}
export function bodyMeshes(T,ground=()=>.25,withFace=true){
 THREE=T
 const face=meshes(),still=meshes(),shop=meshes()
 if(withFace){dome(face);archway(face);bays(face)}
 vault(still);towers(still);pods(still);rearRoof(still)
 copies(caps,([u,v,y,r],i)=>ribbedCap(still,u,v,y,r,{ribs:i?18:24,tone:i>2?1:.94}))
 for(const [u,v,y,r] of caps.slice(3))still.lathe('patina',u,v,[[r*1.12,y-.75],[r*1.12,y]],24,{tint:()=>.55})
 fascia(shop);shops(shop,ground);rearRooms(shop)
 return {face,still,shop}
}
export function finishes(city){
 const {T,pbr}=city,own=new Map()
 const plain=(color,roughness,o={})=>new T.MeshStandardMaterial({color,roughness,metalness:0,...o})
 // vertexColors gives every set its own copy of the shared material.
 const scan=(key,color,rough,o={})=>{const m=pbr?.has(key)?pbr.get(key,{color,roughness:rough,envMapIntensity:.79,...o}):plain(color,rough);m.vertexColors=true;return m}
 const glass=(color,opacity,rough=.06)=>{const m=pbr?.has('glass_dark')?pbr.get('glass_dark',{color,opacity,roughness:rough,metalness:0}):plain(color,rough,{transparent:true,opacity});return m}
 const make={
  front:()=>plain(0xffffff,.6,{map:copperShell(T,640,512,{strips:28,height:13.73,north:x=>smooth(.12,.85,x)})}),
  rear:()=>plain(0xffffff,.62,{map:copperShell(T,512,384,{strips:30,height:15.65,north:x=>.12+.4*smooth(.6,.1,x)})}),
  patina:()=>scan('metal_painted',0x5f9678,.72,{normalScale:.35}),
  seam:()=>scan('metal_painted',0x416e58,.6,{normalScale:.3}),
  band:()=>plain(0xffffff,.55,{map:copperBand(T)}),
  band2:()=>scan('metal_painted',0x4a4841,.55,{normalScale:.35}),
  spire:()=>scan('metal_painted',0x3c423f,.5,{normalScale:.3}),
  lime:()=>scan('metal_painted',0x67b548,.55,{normalScale:.2}),
  sea:()=>scan('metal_painted',0x1f7f5c,.55,{normalScale:.2}),
  white:()=>scan('plaster_painted',white,.78,{normalScale:.35}),
  mint:()=>scan('plaster_painted',0xc4e3bd,.75,{normalScale:.35}),
  frame:()=>scan('metal_painted',0x20282a,.45,{normalScale:.2}),
  alu:()=>scan('metal_painted',0xb9bdbf,.42,{normalScale:.2}),
  dark:()=>plain(0x141a1c,.9),
  pane:()=>glass(0x38585f,.62),
  curtain:()=>plain(0xffffff,.95,{vertexColors:true}),
  crescent:()=>glass(0x28535c,.97,.05),
  fascia:()=>plain(0xffffff,.9,{map:concreteBand(T,panels.L,panels.cuts),normalMap:grain(T,2.6),normalScale:new T.Vector2(.22,.22)}),
  joint:()=>plain(0x24241f,.95),
  soffit:()=>scan('concrete',0x9a988f,.92),
  terrace:()=>scan('concrete_weathered',0x7d7b73,.95),
  stone:()=>scan('curb_concrete',0x8e8b85,.85),
  floor:()=>scan('tile_porcelain',0xb8b2a6,.4),
  room:()=>plain(0x6a5c4c,.95,{vertexColors:true,emissive:0xffc98a,emissiveIntensity:.03}),
  goods:()=>plain(0xffffff,.8,{vertexColors:true}),
  globe:()=>plain(0xf4f2ec,.25,{emissive:0xffe9c4,emissiveIntensity:.02})
 }
 return key=>{if(!own.has(key)){const m=make[key]?.();if(m){m.name='Džamija · '+key;if(key==='fascia')m.normalMap.repeat.set(panels.L/1.2,2.6/1.2)}own.set(key,m)}return own.get(key)}
}
// Hides the first model and puts the measured building in its place. Returns the
// parts that change with the visitor.
export function mosqueBody(city,material=finishes(city)){
 const {T,scene,ground,D}=city
 const old=scene.getObjectByName?.('landmark_islamski_centar')
 if(old){old.visible=false;old.userData.replaced=true}
 for(const m of city.centre||[]){m.visible=false;m.userData.replaced=true}
 const c=cos(street),s=sin(street)
 const h=(u,v)=>ground(115.63+c*u+s*v,-305.72-s*u+c*v)-datum
 const {face,still,shop}=bodyMeshes(T,h,!city.firstDome)
 const group=(name,a)=>{const g=new T.Group();g.name=name;g.position.set(115.63,datum,-305.72);g.rotation.y=a;scene.add(g);return g}
 const body=group('Islamski centar · zgrada',angle),shell=city.firstDome||group('Islamski centar · prednja kupola',angle),low=group('Islamski centar · arkada',street)
 // The tiles cannot step aside for the hall, so the front shell is drawn from here (engine/edits.mjs).
 shell.userData.live=true
 if(city.firstDome)for(const o of shell.children){
  const m=material(o.name.split(' · ').at(-1))
  if(m){o.material.dispose();o.material=m;o.castShadow=!m.transparent}
 }
 still.build(T,body,material,'Džamija');face.build(T,shell,material,'Prednja kupola');shop.build(T,low,material,'Arkada')
 // Seams, bars and window frames are finer than a pixel from far away.
 const fine=[];for(const g of [body,shell,low])for(const o of g.children)if(/ · (seam|frame|goods|joint|room)$/.test(o.name))fine.push([o,/seam|frame/.test(o.name)?280:120])
 // The outline for walking people follows the shop windows, no longer the bow.
 const block=D?.blocks?.find(([,id])=>id===198669875)
 if(block)block[0]=footprint().map(([u,v])=>[115.63+c*u+s*v,-305.72-s*u+c*v])
 if(D?.circles){
  for(const a of columns()){const p=onLine(panels.P,a,-.22);D.circles.push([115.63+c*p.u+s*p.v,-305.72-s*p.u+c*p.v,.26])}
 }
 return {body,shell,low,
  tick(x,z,night,inside){
   const d=hypot(x-115.63,z+305.72)
   // The hall keeps its full circle, which reaches past the slimmer front shell.
   shell.visible=!inside
   for(const [o,r] of fine)o.visible=d<r
   material('room').emissiveIntensity=.03+.85*night
   material('globe').emissiveIntensity=.02+1.5*night
  }}
}
