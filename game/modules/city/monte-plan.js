import {levelCouncil} from './council-paving.js'
import {sinkSheet} from './monte-walk.js'
// Dimensions in metres. Storefront planes follow the source footprint.
// The gallery outer edge is a true parallel offset with mitred corners.
export const MONTE=944704830
const {hypot,min,max}=Math
// The imported pedestrian sheet, raised granite border and walking grid share
// vertices. Bend all three before registration, keeping the straight wings
// unchanged outside the tangent points. Preserve the 48 cm border width.
const radius=6.4
const axes=(x,z)=>[.94798*(x-20.27)-.31835*(z+238.54)-3.5,-.31535*(x-20.27)-.94897*(z+238.54)-3.5]
const world=(a,b)=>{
 const d=.94798*.94897+.31835*.31535
 return [20.27+(.94897*(3.5+a)-.31835*(3.5+b))/d,-238.54-(.31535*(3.5+a)+.94798*(3.5+b))/d]
}
// A single corrected outline for facades, walking surfaces, the map and solids.
// Keep the eastern end clear of the walkway to the bank.
export function monteOutline(D){
 const footprint=D.blocks.find(b=>b[1]===MONTE)
 return footprint?D.monteOutline??=footprint[0].map(([x,z],i)=>[x+([3,4].includes(i)?.36:1.84),z-2.16]):null
}
export function roundMonte(plan,D,ground){
 const near=([x,z])=>{
  if(x<17||x>32||z< -254||z> -242)return false
  const [a,b]=axes(x,z)
  return min(a,b)>-.025&&max(a,b)<radius
 }
 function bend(p){
  if(!near(p))return p
  const [a,b]=axes(...p),s=min(a,b),r=radius-s
  const delta=(2*r-Math.abs(a-b)-Math.sqrt(2*r*r-(a-b)**2))*.5
  return world(a+delta,b+delta)
 }
 for(const key of ['tile','edge']){
  const src=plan[key],out=[]
  function split(a,b,c){
   if(!near(a)&&!near(b)&&!near(c)){out.push(a,b,c);return}
   // Split the longest edge first so adjoining triangles agree exactly.
   const len=(a,b)=>hypot(a[0]-b[0],a[1]-b[1])
   const ab=len(a,b),bc=len(b,c),ca=len(c,a)
   if(max(ab,bc,ca)<.44){out.push(bend(a),bend(b),bend(c));return}
   if(bc>ab&&bc>=ca)[a,b,c]=[b,c,a]
   else if(ca>ab&&ca>bc)[a,b,c]=[c,a,b]
   const m=[(a[0]+b[0])/2,(a[1]+b[1])/2]
   split(a,m,c);split(m,b,c)
  }
  for(let i=0;i<src.length;i+=3)split(src[i],src[i+1],src[i+2])
  plan[key]=out
 }
 const kerbs=[]
 for(const row of plan.curb){
  if(!near(row)){kerbs.push(row);continue}
  const [x,z,r,l]=row,at=t=>bend([x+t*Math.cos(r),z+t*Math.sin(r)])
  const [a,b]=at(-l/2),[u,v]=at(l/2)
  kerbs.push([(a+u)/2,(b+v)/2,Math.atan2(v-b,u-a),hypot(v-b,u-a)])
 }
 plan.curb=kerbs
 levelCouncil(plan)
 // The sheet lay up to 8 cm above the pavers of Monte near the street and cut through them
 // further in: the flickering stripes in front of the shops on Oslobođenja.
 const outline=D&&ground&&monteOutline(D)
 if(outline){
  const monte=montePlan(outline,ground)
  for(const key of ['tile','edge'])plan[key]=sinkSheet(plan[key],monte.covered,[2,76,-298,-238])
 }
}
// The road strips intersect at right angles. Fill the exposed wedge all
// the way under the new kerb, matching the asphalt height at both ends.
export function cornerAsphalt(batch,ground,base){
 const point=(a,b)=>{
  const [x,z]=world(a,b)
  return [x,ground(x,z)-base+.135,z]
 }
 for(let i=0;i<8;i++)for(let j=0;j<8;j++){
  const p=[point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1)]
  batch.quad(...p,0xd4d4d4,[0,1,0],p.map(([x,,z])=>[x/4,z/4]))
 }
}
// The street line of the building as one curve: the Alije wing, the bow of the
// corner and the Oslobođenja wing. The bow is a circle of 17.2 m (seconds 312 to
// 325 of the walk film, solved against the columns), and short bends of 6 m lead
// it into both wings, so no vertical edge is left. s runs from the north end of
// the Alije wing, v points to the street.
export const BOW=17.2161,EASE=6
export function frontLine(P){
 const heading=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0])
 const first=heading(P[8],P[7]),last=heading(P[5],P[4]),turn=first-last,step=.05
 const wing=Math.hypot(P[7][0]-P[8][0],P[7][1]-P[8][1]),far=Math.hypot(P[4][0]-P[5][0],P[4][1]-P[5][1])
 const across=(x,z)=>(z-P[5][1])*Math.cos(last)-(x-P[5][0])*Math.sin(last)
 // The bow starts where its end meets the line of the other wing.
 const bend=BOW*.735,ease=EASE*(turn-bend/BOW)/2,curve=2*ease+bend
 const head=t=>t<ease?first-t/EASE:t<ease+bend?first-ease/EASE-(t-ease)/BOW:last+(curve-t)/EASE
 const path=[[0,0]]
 for(let t=0;t<curve-1e-6;t+=step){const q=Math.min(step,curve-t),a=head(t+q/2),[x,z]=path.at(-1);path.push([x+q*Math.cos(a),z+q*Math.sin(a)])}
 const [ex,ez]=path.at(-1)
 let lo=wing-8,hi=wing+2
 const from=a=>[P[8][0]+a*Math.cos(first),P[8][1]+a*Math.sin(first)]
 const miss=a=>{const [x,z]=from(a);return across(x+ex,z+ez)}
 const up=miss(hi)>miss(lo)
 for(let i=0;i<40;i++){const m=(lo+hi)/2;if(miss(m)>0===up)hi=m;else lo=m}
 const start=lo,[sx,sz]=from(start),end=start+curve
 const [fx,fz]=[sx+ex,sz+ez],rest=(P[4][0]-fx)*Math.cos(last)+(P[4][1]-fz)*Math.sin(last),L=end+rest
 function at(s,v=0){
  let x,z,a
  if(s<=start){a=first;[x,z]=from(s)}
  else if(s>=end){a=last;x=fx+(s-end)*Math.cos(a);z=fz+(s-end)*Math.sin(a)}
  else{
   const t=s-start,i=Math.min(path.length-2,Math.floor(t/step)),p=path[i],q=path[i+1]
   const k=(t-i*step)/Math.min(step,curve-i*step)
   a=head(t);x=sx+p[0]+(q[0]-p[0])*k;z=sz+p[1]+(q[1]-p[1])*k
  }
  return [x-Math.sin(a)*v,z+Math.cos(a)*v]
 }
 const angle=s=>s<=start?first:s>=end?last:head(s-start)
 // Corner points between two places, 40 cm apart in the bow.
 function path2(a,b,v=0){
  const out=[at(a,v)],p=Math.max(a,start),q=Math.min(b,end)
  if(q>p){
   const n=Math.max(1,Math.ceil((q-p)/.4))
   for(let i=0;i<=n;i++){const s=p+(q-p)*i/n;if(s>a+.02&&s<b-.02)out.push(at(s,v))}
  }
  out.push(at(b,v));return out
 }
 function where(x,z){
  const u=(x-P[8][0])*Math.cos(first)+(z-P[8][1])*Math.sin(first)
  if(u<=start)return [u,(z-P[8][1])*Math.cos(first)-(x-P[8][0])*Math.sin(first)]
  const w=(x-fx)*Math.cos(last)+(z-fz)*Math.sin(last)
  if(w>=0)return [end+w,across(x,z)]
  let s=start+curve/2
  for(let i=0;i<6;i++){
   const [a,b]=at(s),h=angle(s);s+=((x-a)*Math.cos(h)+(z-b)*Math.sin(h))*(i<3?.7:1)
   s=Math.max(start,Math.min(end,s))
  }
  const [a,b]=at(s),h=angle(s)
  return [s,(z-b)*Math.cos(h)-(x-a)*Math.sin(h)]
 }
 return {at,angle,path:path2,where,start,end,L,wing}
}
export function montePlan(P,ground){
 const base=ground(...P[5])+.211
 // Heights and depths from the film, metres above the pavement at the corner.
 const deck=4.15,shop=1.6,cafe=2.2,casino=1.1,sill=.14
 const beds=[],posts=[]
 const edges=P.map(([x,z],i)=>{
  const [u,v]=P[(i+1)%P.length],L=hypot(x-u,z-v),tx=(x-u)/L,tz=(z-v)/L
  const at=(a,b)=>[u+tx*a-tz*b,v+tz*a+tx*b]
  const pt=(a,h,b)=>[u+tx*a-tz*b,h,v+tz*a+tx*b]
  return {L,at,pt,tx,tz,uv:(x,z)=>[(x-u)*tx+(z-v)*tz,(z-v)*tx-(x-u)*tz]}
 })
 const faces=[7,6,5,4].map(i=>edges[i])
 for(let j=0;j<4;j++){
  const f=faces[j]
  const join=q=>(q.tx*f.tz-q.tz*f.tx)/(1+q.tx*f.tx+q.tz*f.tz)
  const a=j?join(faces[j-1]):0,b=j<3?join(faces[j+1]):0
  f.lo=d=>a*d;f.hi=d=>f.L+b*d
 }
 const front=frontLine(P),west=edges[7]
 // The open terrace between the wing and the tower, and the stair up to it. The
 // wing is 41 m long in reality, 31.6 m to the corner here (the narrow lane at the
 // town hall was confirmed), so its shops are a little narrower.
 const wing=22,A=front.wing+.1,B=front.end-.55,back=-9
 const stair={u0:22.12,u1:23.55,v0:-.7,tread:.27,count:24,rise:deck/25}
 stair.v1=stair.v0-stair.tread*stair.count;stair.open=-2.95
 // Side of the tower: 90 degrees to the chord of the bow, as in the satellite.
 const T0=front.at(A),T1=front.at(B),bx=.47,bz=-.8826
 const cut=(p)=>{const [a,b]=[P[1],P[2]],dx=b[0]-a[0],dz=b[1]-a[1],t=((a[0]-p[0])*dz-(a[1]-p[1])*dx)/(bx*dz-bz*dx);return [p[0]+bx*t,p[1]+bz*t]}
 const tower=[T0,T1,P[2],cut(T0)]
 const beside=(x,z)=>(x-T0[0])*-bz+(z-T0[1])*bx
 // Everything that stands on the ground and has no floor for a visitor.
 const garage=west.at(wing,back),wall=(()=>{const [x,z]=garage,t=-((x-T0[0])*-bz+(z-T0[1])*bx)/(west.tx*-bz+west.tz*bx);return west.at(wing+t,back)})()
 const outline=[west.at(0,-shop),west.at(wing,-shop),garage,wall,...front.path(A,B,-cafe),...[front.at(B,-shop),front.at(front.L,-shop)],P[3],P[2],P[1],P[0]].reverse()
 function band(x,z){
  if(x<3||x>74||z< -297||z> -240)return null
  for(const f of faces){
   const [u,v]=f.uv(x,z)
   if(v<0||v>16||u<f.lo(v)-.001||u>f.hi(v)+.001)continue
   return {u,v,f}
  }
  return null
 }
 // Places behind the street line: which floors exist there.
 function inner(x,z){
  if(x<3||x>74||z< -297||z> -240)return null
  const [s,v]=front.where(x,z)
  if(v>=0||s<0||s>front.L||v<back)return null
  const terrace=s>wing-.01&&v<0&&beside(x,z)<0
  const bow=!terrace&&s>wing&&s<=B
  if(!terrace&&v< -(bow?cafe:shop))return null
  return {s,v,terrace,bow}
 }
 function step(q){return !!q?.terrace&&q.s>=stair.u0&&q.s<=stair.u1&&q.v<=stair.v0&&q.v>stair.v1}
 // Intersection of the two surveyed kerb lines, with a tangent 6.4 m radius.
 function clearance(x,z){
  const [a,b]=axes(x,z)
  return a>=radius||b>=radius?min(a,b):radius-hypot(radius-a,radius-b)
 }
 // Level with the general pavement (.28) at the kerb, on the floor of the shops at the wall.
 const paving=(x,z)=>{
  const t=min(1,max(0,clearance(x,z)/4.6)),s=t*t*(3-2*t)
  return .281*(1-s)+s*(.196+max(0,base-ground(x,z)-.23))
 }
 const inside=(x,z)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++)if((P[i][1]>z)!==(P[j][1]>z)&&x<(P[j][0]-P[i][0])*(z-P[i][1])/(P[j][1]-P[i][1])+P[i][0])c=!c;return c}
 // Where the pavers of Monte or its floors lie: height of that surface above the terrain.
 const covered=(x,z)=>clearance(x,z)<=.02?null:band(x,z)||inner(x,z)?paving(x,z):inside(x,z)?-.1:null
 function height(x,z,previous){
  const q=inner(x,z)
  if(q){
   const g=ground(x,z)
   if(step(q))return base-g+stair.rise*(1+Math.floor((stair.v0-q.v)/stair.tread))
   if(previous>2.95)return base+deck-g
   return q.bow&&q.v< -.55?base+sill-g:paving(x,z)
  }
  if(!band(x,z))return null
  if(clearance(x,z)>=-.003)return paving(x,z)
  return null
 }
 for(const f of faces){
  // Stop before the carriageway on each arm of the junction.
  f.depth=u=>{
   const t=max(0,min(1,u/f.L))
   let lo=0,hi=16
   for(let i=0;i<18;i++){
    const v=(lo+hi)/2
    if(clearance(...f.at(f.lo(v)*(1-t)+f.hi(v)*t,v))>0)lo=v
    else hi=v
   }
   return lo
  }
 }
 function stop(x,z,a,b,previous){
  const from=inner(x,z),to=inner(a,b)
  if(!to&&!from)return false
  const climbing=step(from),arriving=step(to),up=previous>2.95
  if(climbing||arriving){
   if(climbing!==arriving){
    // On and off at the two ends only: from the street side at the bottom, from
    // the landing at the top.
    const q=climbing?to:from
    if(!q)return true
    if(q.v>stair.v0?previous>1:!(q.v<=stair.v1&&previous>2.95))return true
   }
   const s=(arriving?to:from).s
   return s<stair.u0+.27||s>stair.u1-.24
  }
  if(up&&from){
   if(!to||to.v>-.3||to.s<.4||to.s>front.L-.4)return true
   if(!to.terrace&&to.v< -(to.bow?cafe:shop)+.4)return true
   if(to.terrace&&(to.v<back+.35||to.s<wing+.35||to.v< -cafe+.4&&beside(a,b)>-.4))return true
   return beds.some(([x,z,r])=>(a-x)**2+(b-z)**2<r*r)
  }
  if(!to)return false
  if(to.bow)return to.v< -casino+.32
  if(to.terrace)return to.v<back+.35||to.v< -casino+.35&&beside(a,b)>-.35||to.v<stair.v0&&to.s<stair.u1+.25&&!(from?.v<stair.v0&&to.s>=from.s)
  return to.v< -shop+.3
 }
 return {base,deck,shop,cafe,casino,sill,back,wing,A,B,front,tower,stair,edges,outline,beds,posts,stop,height,band,inner,step,paving,beside,covered,clearance}
}
