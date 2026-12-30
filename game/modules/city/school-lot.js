// The real parking beside the gym of Prva osnovna, traced in the drone film (second 8, seen from
// above, corners good to about half a metre), with the white AMK building at its west side.
// OpenStreetMap leads a street through the middle of it, way 30348517 between Prvog maja and
// II. ulica. The film shows one open lot there, so openLot() takes that stretch out of the road
// rows, the asphalt and the footways before anything reads them. See schools.md.
import {kit,finishOf,inside,runs,turned,place,plan} from './school-kit.js'
import {boundsOf} from './engine/patch-grid.js'
import {kerbOf} from './road-surface.js'
const {hypot,min,max,abs,PI,cos,sin,round,atan2}=Math
export const AMK=238691539
const flat={x:0,z:0,c:1,s:0}
// Roof edge of the AMK building, world metres.
export const amk=[[-378.4,-773.2],[-366.3,-774.4],[-366.1,-763],[-371,-754.6],[-377.4,-757.4]]
// Frame of the footway in front of the lot: s along its kerbstones towards the south east, n from
// the kerbstones into the lot. The film shows one straight, narrow footway from the lane to the
// AMK corner, flush where cars cross it.
export const front=turned(-352.78,-779.28,-atan2(8.21,11.89))
const FP=(s,n)=>place(front,s,n)
// Frame of the lane, Prvog maja: t from its bend towards II. ulica, o from the centre line into the lot.
const laneFrame=turned(-344.01,-720.32,-atan2(-39.4,23.9))
const LP=(t,o)=>place(laneFrame,t,-o)
// Rounded rectangle of a frame, corner radius r.
const pill=(P,a,A,b,B,r,n=5)=>[[A-r,B-r,0],[a+r,B-r,1],[a+r,b+r,2],[A-r,b+r,3]].flatMap(([u,v,q])=>Array.from({length:n+1},(_,k)=>{const w=PI/2*(q+k/n);return P(u+r*cos(w),v+r*sin(w))}))
const back=2.02
export const lot=[[-375.5,-738.5],[-371,-733.5],[-362,-728.5],[-352,-722],[-346.6,-718.4],[-343.4,-722],[-341.4,-729.6],[-328.3,-751.2],[-326.7,-753.3],[-326.2,-754.8],[-326.1,-757.4],[-326.6,-759.4],[-328.2,-760.7],
 FP(28,back),FP(0,back),FP(-22.6,back),[-374.2,-787],[-379,-781.7],[-389,-788],[-397.9,-782.9],[-408.4,-782.7],[-408.4,-779.2],[-396.6,-770.2],[-380.7,-771.9],
 [-378.5,-773.4],[-366.2,-774.6],[-366,-763],[-371,-754.4],[-369.6,-752],[-368,-750],[-371,-744.6]]
// Bare strip beside the lane with a fringe of grass (film), and the narrow green between the
// footway and the bays. Both have a kerb all round and round ends.
const dirt=pill(LP,9.4,32.6,2.78,6.5,1.7),verge=pill(FP,11.2,28.4,back+.02,back+1.32,.62)
const garden=[[-365.7,-774.6],[-360.6,-778.4],[-358.9,-777.4],[-360.2,-773.4],[-363.4,-770.6],[-365.7,-770.2]]
// Straight step from the school yard down to the lot, beside the gym.
const step=[[-380.4,-742.4],[-377.6,-743.4],[-371,-744.6],[-375.5,-738.5],[-378.4,-739.4]]
// Bays: origin of the row, direction along it, direction into the aisle, number, width. The film
// shows where the cars stand and remains of white lines, the exact division is an estimate.
const slope=(a,b)=>{const l=hypot(b[0]-a[0],b[1]-a[1]);return [(b[0]-a[0])/l,(b[1]-a[1])/l]}
const rows=[
 {at:FP(12.6,back+1.5),e:slope(FP(0,0),FP(1,0)),n:6,taken:[1,2,3,5],nose:-1},
 {at:LP(11,6.75),e:slope(LP(0,0),LP(1,0)),n:7,taken:[1,2,4,6],nose:1},
 {at:[-370.5,-733.75],e:slope([-371.2,-733.6],[-352.4,-722.2]),n:7,taken:[0,2,3,5],nose:-1},
 {at:[-370.6,-754.1],e:slope([-371,-754.6],[-366.1,-763]),n:3,taken:[0,2],nose:1}
]
const BAY=2.55,DEEP=5
for(const r of rows){const [x,z]=r.e,m=[-z,x],c=[-352,-745];r.m=(c[0]-r.at[0])*m[0]+(c[1]-r.at[1])*m[1]>0?m:[-m[0],-m[1]]}
// x, z, heading as the crowd wants it: every car stands in a bay, a hand's width off its middle.
export const lotCars=rows.flatMap((r,j)=>r.taken.map((k,i)=>{
 const off=.12*sin(k*4.1+j*2.3),d=2.62+.16*cos(k*3.7+j),x=r.at[0]+r.e[0]*((k+.5)*BAY+off)+r.m[0]*d,z=r.at[1]+r.e[1]*((k+.5)*BAY+off)+r.m[1]*d
 return [x,z,PI-atan2(r.m[0]*r.nose,-r.m[1]*r.nose)+.025*sin(k*7+j)+(i%4===3?PI:0)]}))
export const lotTrees=[[-368.9,-748.2,5.4],[-373.2,-730.6,5.8],[-366.4,-726.4,4.6]]
export const lotLamps=[FP(20.6,back+.68),LP(21,4.7),[-368.3,-731.2]]
const near=(line,x,z)=>{
 let best=1e9
 for(let i=1;i<line.length;i++){
  const [a,b]=line[i-1],u=line[i][0]-a,v=line[i][1]-b,t=max(0,min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)))
  best=min(best,hypot(a+u*t-x,b+v*t-z))
 }
 return best
}
// Metres along the front: the two crossings over II. ulica, and the stretches cars drive over.
const crossings=[-2.4,15.4],drives=[[-19.6,-8.6],[1,9.6]]
const opened=new WeakMap()
// No grain grows between the houses beside the secondary school: rough meadow in the photograph
// of March 2024 and in the film. The crop polygons of the map are dropped there.
export function meadow(landscape){
 let gone=0
 for(const f of landscape?.fields||[]){
  const keep=[]
  for(let i=0;i+2<f.tri.length;i+=3){
   const q=f.tri.slice(i,i+3),x=(q[0][0]+q[1][0]+q[2][0])/3,z=(q[0][1]+q[1][1]+q[2][1])/3
   if(x>200&&x<400&&z>-150&&z<40)gone++;else keep.push(...q)
  }
  f.tri=keep
 }
 return gone
}
export function openLot(D,walkData){
 if(opened.has(D))return opened.get(D)
 const has=(r,x,z)=>r[2].findIndex(p=>hypot(p[0]-x,p[1]-z)<.3)
 const wrong=D.roads.find(r=>r[0]==='road'&&has(r,-346.08,-777.71)>0&&has(r,-344.01,-720.32)===0)
 const street=D.roads.find(r=>r!==wrong&&has(r,-346.08,-777.71)>=0&&has(r,-320.05,-759.71)>=0)
 const lane=D.roads.find(r=>r!==wrong&&has(r,-344.01,-720.32)>=0&&has(r,-320.05,-759.71)>=0)
 if(!wrong||!street||!lane){opened.set(D,null);return null}
 const k=has(wrong,-346.08,-777.71),gone=wrong[2].slice(0,k+1),rest=wrong[2].slice(k)
 for(const s of D.streets||[])if(s[1]===wrong[2]||s[1]?.length===wrong[2].length&&s[1].every((p,i)=>p[0]===wrong[2][i][0]&&p[1]===wrong[2][i][1]))s[1]=rest
 wrong[2]=rest
 const S=street[2],L=lane[2]
 const F=(x,z)=>plan(front,x,z)
 // Asphalt of the invented stretch only. Every face that touches one of the two real streets stays,
 // what reaches past the kerbstones lies under the footway or under the surface of the lot.
 const within=boundsOf(gone,8.01)
 const asphalt=(x,z)=>within(x,z)&&near(gone,x,z)<8&&F(x,z)[1]>.35&&near(L,x,z)>2.62
 // Footway of the invented stretch: both its sides, the four round corners at its ends, and the lot
 // side of the lane, where the film has a bare strip up to the asphalt.
 const walk=(x,z)=>{
  if(x<-372||x>-322||z>-718||z<-796)return false
  const [s,n]=F(x,z),l=near(L,x,z)
  if(n>-.4&&n<3.2&&s<36)return s>0&&s<14.45||n>2.12&&s<14.45
  if(l<4.6&&z<-721&&(x+344.01)*.855+(z+720.32)*.519<0)return z>-755.6
  return n>-.4&&x<-340&&near(gone,x,z)<6.2
 }
 let faces=0,tiles=0
 const road=walkData?.road
 if(road){
  const P=road.points,check=i=>asphalt(P[2*i]/100,P[2*i+1]/100)
  for(const no of Object.keys(road.faces||{})){
   const f=road.faces[no]
   let out
   for(let k=0;k<f.length;k+=3){
    if(check(f[k])&&check(f[k+1])&&check(f[k+2])){
     out??=Array.from(f.slice(0,k))
     faces++
    }else if(out)out.push(f[k],f[k+1],f[k+2])
   }
   if(out)road.faces[no]=out
  }
  let part
  for(const no of Object.keys(road.paint||{})){
   const f=road.paint[no],out=[]
   for(let k=0;k<f.length;k+=9){
    const x=(f[k+1]+f[k+3]+f[k+5]+f[k+7])/400,z=(f[k+2]+f[k+4]+f[k+6]+f[k+8])/400
    if(abs(x+336)<9&&abs(z+772)<9)part??=no
    if(within(x,z)&&near(gone,x,z)<4.2&&(near(S,x,z)>2.6||x<-346&&near(S,x,z)>1.6)&&near(L,x,z)>1.6)continue
    for(let i=0;i<9;i++)out.push(f[k+i])
   }
   if(out.length!==f.length)road.paint[no]=out
  }
  // The two crossings over II. ulica in the film, one on each side of the side street, and the stop
  // line at the mouth of the lane. Bars of .5 m, 3 m long, worn unevenly.
  if(part){
   const cm=p=>p.map(v=>round(v*100)),list=road.paint[part]=[...road.paint[part]]
   for(const c of crossings)for(let i=0;i<5;i++){const n=-.62-i*.96,a=c-1.5,b=c+1.5;list.push(12,...cm(FP(a,n)),...cm(FP(b,n)),...cm(FP(b,n-.5)),...cm(FP(a,n-.5)))}
   list.push(12,...cm(LP(36.6,-.1)),...cm(LP(37,-.1)),...cm(LP(37,-2.2)),...cm(LP(36.6,-2.2)))
  }
 }
 if(walkData?.tri){
  const P=walkData.points,used=new Set(),cut=new Set(),cutVertices=new Set(),all=walkData.tri
  const mark=(a,b)=>a<b?a+'/'+b:b+'/'+a
  const kept=[]
  for(let k=0;k<all.length;k+=3){
   const a=all[k],b=all[k+1],c=all[k+2]
   const x=(P[3*a]+P[3*b]+P[3*c])/300,z=(P[3*a+1]+P[3*b+1]+P[3*c+1])/300
   if(walk(x,z)){
    tiles++
    cutVertices.add(a).add(b).add(c)
    cut.add(mark(a,b)).add(mark(b,c)).add(mark(c,a))
    continue
   }
   kept.push(a,b,c)
   used.add(a).add(b).add(c)
  }
  if(tiles){
   walkData.points=P.slice()
   const Q=walkData.points,edge=[],add=(p,h)=>{Q.push(round(p[0]*100),round(p[1]*100),h);return Q.length/3-1}
   for(let k=0;k<walkData.edge.length;k+=2){
    const a=walkData.edge[k],b=walkData.edge[k+1];if(used.has(a)&&used.has(b<0?-b-1:b))edge.push(a,b)
   }
   // One footway instead of the two corners: from the kerbstone at s 0 to the one at s 14.45.
   const nearest=(s,n)=>{const [x,z]=FP(s,n);let best=-1,d=.09;for(const i of used){const e=hypot(P[3*i]/100-x,P[3*i+1]/100-z);if(e<d){d=e;best=i}}return best}
   const a0=nearest(0,0),b0=nearest(.54,2.055),a1=nearest(14.45,0),b1=nearest(14.7,2.07),bridge=[a0,b0,a1,b1].every(i=>i>=0)
   if(bridge){
    const steps=[1.6,3.1,4.7,6.3,7.9,9.5,11.1,12.8],K=[a0,...steps.map(s=>add(FP(s,0),28)),a1],B=[b0,...steps.map(s=>add(FP(s+.4*(1-s/14.45),2.06),28)),b1]
    for(let i=0;i+1<K.length;i++){kept.push(K[i],B[i],K[i+1],K[i+1],B[i],B[i+1]);edge.push(K[i],-K[i+1]-1,B[i+1],B[i])}
    cut.delete(mark(a0,b0));cut.delete(mark(a1,b1))
    for(const i of [...K,...B])used.add(i)
   }
   // The ends of what is left get their riser, seen from the inside of the footway.
   for(let k=0;k<kept.length;k+=3)for(let i=0;i<3;i++){
    const a=kept[k+i]
    if(!cutVertices.has(a))continue
    const b=kept[k+(i+1)%3],c=kept[k+(i+2)%3]
    if(!cut.has(mark(a,b)))continue
    const left=(Q[3*b]-Q[3*a])*(Q[3*c+1]-Q[3*a+1])-(Q[3*b+1]-Q[3*a+1])*(Q[3*c]-Q[3*a])>0
    edge.push(...left?[a,b]:[b,a])
   }
   // Lowered kerbstones: at the three crossings, over the drives into the lot and into the north
   // yard, and where the footway ends at the lane.
   const outer=new Set();for(let k=0;k<edge.length;k+=2)if(edge[k+1]<0){outer.add(edge[k]);outer.add(-edge[k+1]-1)}
   const drop=(i,h)=>{Q[3*i+2]=min(Q[3*i+2],h)}
   for(const i of used){
    const x=Q[3*i]/100,z=Q[3*i+1]/100;if(x<-376||x>-318||z<-800||z>-712)continue
    const [s,n]=F(x,z),side=outer.has(i)
    if(side&&abs(n)<.4&&crossings.some(c=>abs(s-c)<1.75)||side&&n<-4&&n>-6.2&&crossings.some(c=>abs(s-c)<1.75))drop(i,17)
    if(abs(n-1)<1.5&&drives.some(([a,b])=>s>a&&s<b))drop(i,n>1?18:17)
    const [u,v]=[(x+342.6)*.5406-(z+783.14)*.8413,(x+342.6)*.8413+(z+783.14)*.5406]
    if(side&&abs(u)<1.6&&abs(v)<5.4)drop(i,17)
    if(z>-756.5&&z<-754.6&&x>-328&&x<-325)drop(i,17)
    if(hypot(x+346.6,z+718)<1.1)drop(i,17)
   }
   walkData.tri=kept;walkData.edge=edge
  }
 }
 // Blue plates in front of the two crossings, both directions. sign-plan.js finds the footing.
 for(const c of crossings)for(const k of [1,-1]){const [x,z]=FP(c-k*2.6,k>0?.45:-5.4),[u,v]=slope(FP(0,0),FP(k,0));(D.signWish??=[]).push({kind:'prop_sign_crossing',x,z,yaw:atan2(-u,-v)})}
 // Lamps, bins and signs ask how far the asphalt is. The invented street must not answer.
 const made=kerbOf(D.roads)
 if(!made.none){const gap=made.gap,nearby=boundsOf(gone,6.6)
  made.gap=(x,z)=>nearby(x,z)&&near(gone,x,z)<6.5&&near(S,x,z)>2.5&&near(L,x,z)>2.5?min(near(rest,x,z)-2.5,max(.6,min(near(S,x,z),near(L,x,z))-2.5)):gap(x,z)}
 const done={gone,faces,tiles,street:S,lane:L}
 opened.set(D,done)
 return done
}
export function prepareLot(D){
 for(const [name,line] of [['fence',[[-375.7,-738.7],[-371.2,-733.6],[-362.2,-728.6]]]])for(const q of runs(flat,line))D.blocks.push([q,'school-lot-'+name+'-'+D.blocks.length])
 D.circles.push([-359.2,-727.3,.17],...lotLamps.map(([x,z])=>[x,z,.14]),[...FP(12,back+.7),.06])
 const nearby=boundsOf([...lot,...amk,...verge,...dirt])
 D.trees=D.trees.filter(([x,z])=>!nearby(x,z)||!inside(lot,x,z)&&!inside(amk,x,z)&&!(x>-372&&x<-324&&z>-776&&z<-722&&(inside(verge,x,z)||inside(dirt,x,z))))
 D.trees.push(...lotTrees)
}
export const lotPaved=(x,z)=>x>-409&&x<-325&&z>-790&&z<-717&&(inside(lot,x,z)||inside(step,x,z))&&!inside(garden,x,z)&&!inside(dirt,x,z)&&!inside(verge,x,z)

export function schoolLot(city,body,detail){
 const {T,D}=city,K=kit(city,flat),{g,fine,poly,box,bar,tube,pave,kerb,ring,edge}=K,Q=.15
 D.campusBeds??=[]
 let seed=77
 const rnd=()=>(seed=(seed*48271)%2147483647)/2147483647
 const plant=(style,x,z,h,size)=>D.campusBeds.push([style,x,g(x,z)+h,z,size,x+z])
 const blob=(s,t,r,k=1,a=0,n=16)=>ring(0,0,1,n).map(([x,z],i)=>{const e=r*(1+.16*sin(i*1.35+s)+.09*sin(i*2.24+t)),u=x*e,v=z*e*k;return [s+u*cos(a)-v*sin(a),t+u*sin(a)+v*cos(a)]})
 pave('lot',lot,Q,{skirt:'slabOld'})
 pave('paving',step,.2,{skirt:'kerb',step:2})
 // The strip beside the lane: grass at its rim, trodden earth in the middle, kerb all round.
 const inset=(p,k)=>{const c=p.reduce((m,[x,z])=>[m[0]+x/p.length,m[1]+z/p.length],[0,0]);return p.map(([x,z])=>{const l=hypot(x-c[0],z-c[1]);return [x-(x-c[0])/l*k,z-(z-c[1])/l*k]})}
 const round_=p=>[...p,p[0]]
 pave('lawn',dirt,Q+.1,{skirt:'earth',step:1.5});kerb('kerb',round_(dirt),.13,Q+.12,-.06)
 for(const [t,o,r] of [[13,4.7,1.35],[17.4,4.5,1.6],[22.6,4.8,1.25],[27.6,4.55,1.55]])pave('dirtDry',blob(...LP(t,o),r,1.05,.6,24),Q+.108,{step:2})
 for(let i=0;i<16;i++){const p=LP(10.6+i*1.38+.4*rnd(),3.3+(i%2?2.7:.1)+.2*rnd());if(i%5!==3)plant(i%4===1?2:0,p[0],p[1],Q+.08,.42+.3*rnd())}
 // The narrow green towards the street: lawn with a clipped hedge, broken where people walk through.
 pave('lawn',verge,Q+.1,{skirt:'earth',step:1.2});kerb('kerb',round_(verge),.13,Q+.12,-.06)
 for(let i=0;i<24;i++){const u=12.2+i*.62;if(abs(u-20.6)<1||abs(u-15.4)<.9||u>27.6)continue;const p=FP(u,back+.68+.04*sin(i*2.3));plant(0,p[0],p[1],Q+.06,.62+.12*rnd())}
 // Repairs, washed out gravel and wet marks, on the ways the cars take.
 for(const [x,z,r,k,a] of [[-353.4,-751,3,.4,.7],[-351.6,-764.6,2.6,.4,.5],[-357.6,-740.6,2.8,.42,.55],[-369,-737.4,1.8,.55,.8],[-362.4,-782.6,3,.4,.6],[-384,-777,2.8,.4,.1],[-394,-778.4,2.4,.5,.4]])pave('asphaltMark',blob(x,z,r,k,a,22),Q+.007,{step:3})
 for(const [x,z,r,k,a] of [[-346.4,-766.8,1.5,.45,.5],[-349.4,-727.4,1.6,.4,-1]])pave('gravel',blob(x,z,r,k,a,20),Q+.011,{step:3})
 // White bay lines, worn at the end where the wheels turn in.
 const stripe=(p,q,w=.1)=>{const l=hypot(q[0]-p[0],q[1]-p[1]),a=-(q[1]-p[1])/l*w/2,b=(q[0]-p[0])/l*w/2;pave('line',[[p[0]+a,p[1]+b],[q[0]+a,q[1]+b],[q[0]-a,q[1]-b],[p[0]-a,p[1]-b]],Q+.013,{step:1.6})}
 for(const r of rows){
  const at=(u,d)=>[r.at[0]+r.e[0]*u+r.m[0]*d,r.at[1]+r.e[1]*u+r.m[1]*d]
  for(let i=0;i<=r.n;i++){const cut=.7*rnd();stripe(at(i*BAY,.1),at(i*BAY,DEEP-cut));if(cut>.45)stripe(at(i*BAY,DEEP-cut+.18),at(i*BAY,DEEP))}
  // Concrete wheel stops where a bay looks at a railing or a wall.
  if(r.nose<0||r.n<4)for(let i=0;i<r.n;i++){const a=at(i*BAY+.42,.55),b=at(i*BAY+BAY-.42,.55);bar('slabOld',[a[0],g(...a)+Q+.05,a[1]],[b[0],g(...b)+Q+.05,b[1]],.15,.11)}
 }
 // Two arrows for the way round, the drain grates of the film.
 for(const [x,z,a] of [[-352.6,-756.4,-2.2],[-345.6,-746,.52]]){
  const c=cos(a),e=sin(a),q=(u,v)=>[x+u*c-v*e,z+u*e+v*c]
  pave('line',[q(-1.2,-.08),q(.4,-.08),q(.4,.08),q(-1.2,.08)],Q+.013,{step:3});pave('line',[q(.4,-.3),q(1.3,0),q(.4,.3)],Q+.013,{step:3})
 }
 for(const [x,z] of [[-355.3,-736.9],[-353,-758.8],[-387.8,-779.6]]){pave('strip',ring(x,z,.42,18),Q+.014,{step:9});pave('iron',ring(x,z,.33,18),Q+.02,{step:9})}
 for(const s of [3,8.2]){const q=(a,b)=>FP(s+a,-.42+b);pave('iron',[q(-.28,-.2),q(.28,-.2),q(.28,.2),q(-.28,.2)],.142,{step:9})}
 // Low kerb of the lane where no footway runs, past the strip up to both openings.
 kerb('kerb',[LP(9.6,2.6),LP(33.6,2.6),LP(35.4,2.66)],.13,.25,-.1)
 // Parking sign, bin and two lamps with an arm.
 {const [x,z]=FP(12,back+.7),y=g(x,z);tube('steel',[[x,y-.1,z],[x,y+2.75,z]],.03,8);const d=front,N=[-d.s,0,-d.c],u=[d.c,-d.s]
  const S=(a,h,o)=>[x+u[0]*a+N[0]*o,y+h,z+u[1]*a+N[2]*o]
  poly('lineBlue',[S(-.3,2.1,.04),S(.3,2.1,.04),S(.3,2.7,.04),S(-.3,2.7,.04)],N);poly('steel',[S(-.3,2.1,.03),S(.3,2.1,.03),S(.3,2.7,.03),S(-.3,2.7,.03)],[-N[0],0,-N[2]])
  for(const [a,A,b,B] of [[-.13,-.05,2.2,2.6],[-.05,.13,2.53,2.6],[-.05,.13,2.36,2.43],[.06,.14,2.4,2.56]])poly('line',[S(a,b,.045),S(A,b,.045),S(A,B,.045),S(a,B,.045)],N)}
 for(const [x,z] of lotLamps){const y=g(x,z),dx=-352-x,dz=-745-z,l=hypot(dx,dz),e=[dx/l,dz/l]
  tube('slabOld',[[x,y-.1,z],[x,y+.5,z]],.13,10);tube('steel',[[x,y+.1,z],[x,y+5.7,z],[x+e[0]*.25,y+6.1,z+e[1]*.25],[x+e[0]*1.1,y+6.25,z+e[1]*1.1]],.055,8)
  bar('machine',[x+e[0]*.95,y+6.24,z+e[1]*.95],[x+e[0]*1.65,y+6.28,z+e[1]*1.65],.24,.1);bar('lamp',[x+e[0]*1.05,y+6.18,z+e[1]*1.05],[x+e[0]*1.58,y+6.21,z+e[1]*1.58],.17,.03)}

 // Bent pipe railing between the lot and the school lawn, on a low wall.
 const run=(pts,job)=>{for(let i=0;i<pts.length-1;i++){const [a,b]=pts[i],[c,d]=pts[i+1],l=hypot(c-a,d-b),n=max(1,round(l/2.1));for(let k=0;k<n;k++)job([a+(c-a)*k/n,b+(d-b)*k/n],[a+(c-a)*(k+1)/n,b+(d-b)*(k+1)/n],i===pts.length-2&&k===n-1)}}
 const up=(p,h)=>[p[0],g(...p)+h,p[1]]
 run([[-375.7,-738.7],[-371.2,-733.6],[-362.2,-728.6],[-352.4,-722.2]],(p,q,last)=>{
  bar('slabOld',up(p,.12),up(q,.12),.24,.5)
  // Hit by cars for years: the rail sags and leans a little from post to post.
  const e=p=>.86+.09*sin(p[0]*2.1),lean=p=>.07*sin(p[1]*1.7)
  const top=p=>[p[0]+lean(p),g(...p)+e(p),p[1]-lean(p)]
  tube('pipe',[top(p),top(q)],.028,7);fine(()=>tube('pipe',[[p[0],g(...p)+.56,p[1]],[q[0],g(...q)+.56,q[1]]],.02,6))
  for(const v of last?[p,q]:[p])tube('pipe',[up(v,.2),top(v)],.03,7)
 })
 // Planted slope between the gym, the AMK building and the lot, dark in the film.
 {
  const bed=[[-377.2,-756.8],[-371,-754],[-369.6,-752],[-368,-750],[-371,-744.6],[-378,-743.6]]
  pave('earth',bed,.12,{step:2});edge('slabOld',[[-371,-754],[-369.6,-752],[-368,-750],[-371,-744.6]],(x,z)=>g(x,z)+.34,.5)
  bar('slabOld',[-369.8,g(-369.8,-752)+.24,-752.3],[-368,g(-368,-750)+.24,-750],.2,.36);bar('slabOld',[-368,g(-368,-750)+.24,-750],[-371,g(-371,-744.6)+.24,-744.6],.2,.36)
  for(let i=0;i<22;i++){const x=-377+rnd()*7.4,z=-755+rnd()*10;if(inside(bed,x,z))plant(i%3?0:2,x,z,.1,.6+.5*rnd())}
 }
 // Small garden with white stones and a clipped hedge at the corner towards the street.
 pave('lawn',garden,Q+.09,{skirt:'kerb',step:2})
 for(let i=0;i<garden.length-1;i++){
  const [a,b]=garden[i],[c,d]=garden[i+1],n=round(hypot(c-a,d-b)/.62)
  for(let k=0;k<n;k++){
   const x=a+(c-a)*(k+.5)/n,z=b+(d-b)*(k+.5)/n
   if(i<1)plant(0,x,z,Q+.05,.95);else fine(()=>K.ball('white',x,g(x,z)+Q+.1,z,.17+.07*rnd(),{n:7,m:5,sy:.75}))
  }
 }
 for(const [x,z,k] of [[-362.6,-774.6,.9],[-364,-772.6,.7],[-361.2,-776,.7]])plant(2,x,z,Q+.08,k)
 // Concrete pole of the power line at the fence of the houses.
 {const [x,z]=[-359.2,-727.3],y=g(x,z);tube('slabOld',[[x,y-.2,z],[x,y+8.6,z]],.15,10);bar('steel',[x-.9,y+8.2,z-.6],[x+.9,y+8.2,z+.6],.08);tube('steel',[[x,y+7,z],[x+.7,y+7.5,z-1],[x+1.2,y+7.55,z-1.7]],.035,6);box('machine',x+1,y+7.48,z-2.1,x+1.35,y+7.62,z-1.5)}

 // AMK: one storey, flat roof behind a wide dark band. Outline and band from the film. The
 // openings towards the lot, and the height, are estimated.
 {
  const base=min(...amk.map(p=>g(...p))),top=base+4,Y=base+5.25,line=amk.slice().reverse()
  const c=amk.reduce((a,p)=>[a[0]+p[0]/5,a[1]+p[1]/5],[0,0]),shrink=k=>line.map(([x,z])=>{const l=hypot(x-c[0],z-c[1]);return [x-(x-c[0])/l*k,z-(z-c[1])/l*k]})
  const W=shrink(.42),out=line,sides=line.map((_,i)=>i)
  for(const i of sides){
   const a=W[i],b=W[(i+1)%5],l=hypot(b[0]-a[0],b[1]-a[1]),dx=b[0]-a[0],dz=b[1]-a[1]
   const east=abs(dx)<2&&a[0]>-370,west=abs(dx)<2.2&&a[0]<-374
   const holes=[],glaze=[]
   if(east){
    // towards the lot: glazed entrance, two office windows and one roller door
    glaze.push([{u:.8,U:3,y:base+.95,Y:base+2.55},2],[{u:3.6,U:5.5,y:base+.2,Y:base+2.75},1]);holes.push({u:6.6,U:10.4,y:base+.18,Y:base+3.3})
   }else if(west)for(const u of [2.4,6,9.6,12.6])glaze.push([{u,U:u+1.05,y:base+2.35,Y:base+3},0])
   else if(l<9)for(const u of [2.4,5])glaze.push([{u,U:u+1,y:base+2.35,Y:base+3},0])
   const F=K.wall('wallWhite',a,b,base-1.4,top+.1,[...glaze.map(q=>q[0]).filter(q=>q.U<l-.2),...holes],{skin:[[base+.34,'plinth'],[99,'wallWhite']]})
   for(const [q,n] of glaze)if(q.U<l-.2)K.window(F,q,{pattern:n,frame:n?'anthracite':'frame',curtain:'',room:.8})
   for(const q of holes){
    K.ringFaces(F,'wallWhite',[[q.u,q.y],[q.U,q.y],[q.U,q.Y],[q.u,q.Y]],0,-.16)
    poly('machine',[F.W(q.u,q.y,-.16),F.W(q.U,q.y,-.16),F.W(q.U,q.Y,-.16),F.W(q.u,q.Y,-.16)],F.out)
    fine(()=>{for(let y=q.y+.16;y<q.Y;y+=.16)bar('sill',F.W(q.u,y,-.155),F.W(q.U,y,-.155),.012,.02,false)})
   }
   // Band with thin joints and the green corner piece.
   const A=out[i],B=out[(i+1)%5],N=[dz*-1/l,0,dx/l],m=Math.ceil(l/1.25)
   poly('anthracite',[[A[0],top,A[1]],[B[0],top,B[1]],[B[0],Y,B[1]],[A[0],Y,A[1]]],N)
   poly('soffit',[[a[0],top,a[1]],[b[0],top,b[1]],[B[0],top,B[1]],[A[0],top,A[1]]],[0,-1,0])
   fine(()=>{for(let k=1;k<m;k++){const x=A[0]+(B[0]-A[0])*k/m,z=A[1]+(B[1]-A[1])*k/m;bar('pipe',[x+N[0]*.004,top,z+N[2]*.004],[x+N[0]*.004,Y,z+N[2]*.004],.015,.01,false)}})
   bar('paleSheet',[A[0],Y,A[1]],[B[0],Y,B[1]],.34,.07)
   if(east){const P=k=>[A[0]+(B[0]-A[0])*k+N[0]*.03,A[1]+(B[1]-A[1])*k+N[2]*.03];for(const [p,q,y,h] of [[0,1,top,top+.16]])poly('green',[[P(p)[0],y,P(p)[1]],[P(q)[0],y,P(q)[1]],[P(q)[0],h,P(q)[1]],[P(p)[0],h,P(p)[1]]],N)
    if(typeof document!=='undefined'){
     const cv=document.createElement('canvas');cv.width=1024;cv.height=160;const x=cv.getContext('2d')
     x.fillStyle='#363b45';x.fillRect(0,0,1024,160);x.fillStyle='#f2f3f1';x.font='bold 104px Arial';x.textBaseline='middle';x.textAlign='center';x.fillText('AMK ŽIVINICE',512,86)
     const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
     const s=new T.Mesh(new T.PlaneGeometry(5,.78),new T.MeshStandardMaterial({map,roughness:.6})),p=P(.5)
     s.name='AMK · natpis';s.position.set(p[0]+N[0]*.02,top+.72,p[1]+N[2]*.02);s.rotation.y=Math.atan2(N[0],N[2]);detail.add(s)
    }
    fine(()=>{for(const u of [1.9,8.5])box('machine',...(()=>{const w=F.W(u,0,.06);return [w[0]-.1,top-.5,w[2]-.2,w[0]+.12,top-.36,w[2]+.2]})())})
   }
   if(k5(i))K.downpipe('pipe',a[0],a[1],[N[0],N[2]],top,g(a[0],a[1]),.045)
  }
  poly('flatPale',line.map(([x,z])=>[x,Y-.16,z]),[0,1,0])
  for(const [x,z] of [[-374.2,-764.4],[-369.4,-770],[-373.6,-757.6],[-371,-761]]){box('steel',x-.28,Y-.2,z-.28,x+.28,Y+.3,z+.28,'b');fine(()=>box('pipe',x-.34,Y+.3,z-.34,x+.34,Y+.36,z+.34))}
 }
 function k5(i){return i===1||i===3}
 return K.finish(body,detail,finishOf(city),'Parking uz Prvu')
}
