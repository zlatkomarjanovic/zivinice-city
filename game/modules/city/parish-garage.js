// The parish garage, way/198926090, in the north-east corner of the churchyard. The export of
// the map drew it as a house of 6.5 m with two roofs inside each other, 4 to 12 cm apart: that
// is the building beside the church that flickered. Drone.mp4 4:48 to 5:26 shows one storey,
// a gable roof with an orange south side and a dark weathered north side, a small lean-to roof
// at the west gable and three dark red double doors with white piers towards the lawn.
// Plan from the map, heights estimated against the doors and the rectory (about 10 percent).
import {trim} from './church-parts.js'
export const GARAGE=198926090
// Middle, half length (east), half width (south) and turn in the church frame.
export const garage={u:29.51,v:-18.54,l:5.37,w:3.59,turn:-.0578,eave:2.55,ridge:4.95,side:.42,end:.38}
const C=Math.cos(garage.turn),S=Math.sin(garage.turn)
export const place=(a,b)=>[garage.u+a*C-b*S,garage.v+a*S+b*C]
export const outline=()=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>place(a*garage.l,b*garage.w))
export const covers=(u,v,pad=0)=>{const x=u-garage.u,z=v-garage.v;return Math.abs(x*C+z*S)<garage.l+pad&&Math.abs(z*C-x*S)<garage.w+pad}
// A tiled plane as courses with a real lower edge. pts is a polygon [x,y,z] in any frame whose
// slope runs along one axis; low is the value of that axis at the eave.
export function courses(emit,key,pts,axis,low,high,{step=.29,lip=.034}={}){
 const s=Math.sign(high-low),n=Math.max(1,Math.round(Math.abs(high-low)/step))
 for(let i=0;i<n;i++){
  const a=low+(high-low)*i/n,b=low+(high-low)*(i+1)/n,p=trim(trim(pts,axis,-s,a),axis,s,b)
  if(p.length<3)continue
  const up=q=>{const t=(q[axis]-a)/(b-a);return [q[0],q[1]+lip*(1-t)+.004,q[2]]}
  emit(key,...p.map(up))
  // The lip under the lower edge of the course.
  const edge=p.filter(q=>Math.abs(q[axis]-a)<1e-6)
  if(edge.length<2)continue
  const cross=axis===0?2:0,lo=edge.reduce((x,y)=>y[cross]<x[cross]?y:x),hi=edge.reduce((x,y)=>y[cross]>x[cross]?y:x)
  const q=[[lo[0],lo[1]-.02,lo[2]],[hi[0],hi[1]-.02,hi[2]],up(hi),up(lo)],flip=axis===2?s>0:s<0
  emit(key,...(flip?q.reverse():q))
 }
}
export function garageParts({b,terrain}){
 const {l,w,eave,ridge,side,end}=garage,g=(x,z)=>terrain(...place(x,z))
 const Y=Math.max(g(-l,-w),g(l,-w),g(l,w),g(-l,w)),foot=Math.min(g(-l,-w),g(l,-w),g(l,w),g(-l,w))-.4-Y
 const P=([x,y,z])=>{const [u,v]=place(x,z);return [u,Y+y,v]},at=P
 const poly=(key,...p)=>b.poly(key,...p.map(P)),box=(key,a,c,skip='')=>b.box(key,a,c,{at,skip})
 const pitch=(ridge-eave)/w,roof=z=>ridge-pitch*Math.abs(z)
 // Walls. The south wall is three bays between four white piers.
 const doors=[-3.42,0,3.42],half=1.32,top=2.18
 poly('garageWall',[l,foot,-w],[-l,foot,-w],[-l,eave,-w],[l,eave,-w])
 const cuts=[-l,...doors.flatMap(x=>[x-half,x+half]),l]
 for(let i=0;i<cuts.length;i+=2)poly('garageWall',[cuts[i],foot,w],[cuts[i+1],foot,w],[cuts[i+1],eave,w],[cuts[i],eave,w])
 for(const x of doors){
  const a=x-half,c=x+half
  poly('garageWall',[a,top,w],[c,top,w],[c,eave,w],[a,eave,w]);poly('garageWall',[a,top,w-.16],[c,top,w-.16],[c,top,w],[a,top,w])
  poly('garageWall',[a,foot,w],[a,foot,w-.16],[a,top,w-.16],[a,top,w].slice());poly('garageWall',[c,foot,w-.16],[c,foot,w],[c,top,w],[c,top,w-.16])
  poly('slab',[a,.02,w],[c,.02,w],[c,.02,w-.16],[a,.02,w-.16])
  for(const s of [-1,1]){
   const p=s<0?a+.03:x+.012,q=s<0?x-.012:c-.03
   box('garageDoor',[p,.05,w-.15],[q,top-.03,w-.09],'n')
   // Frame boards and cross rails of each leaf.
   for(const h of [.05,1.02,top-.17])box('garageDoor',[p,h,w-.09],[q,h+.13,w-.055],'n')
   for(const h of [p,q-.1])box('garageDoor',[h,.18,w-.09],[h+.1,top-.17,w-.055],'ntb')
   for(const h of [.35,1.75])box('iron',[s<0?p:q-.42,h,w-.055],[s<0?p+.42:q,h+.05,w-.03],'n')
  }
  box('iron',[x+.06,1.0,w-.055],[x+.1,1.22,w-.005],'n')
  box('slab',[a-.1,-.25,w-.02],[c+.1,.025,w+1.05],'nb')
 }
 // Gable ends: the west one has a loft opening and a dark window.
 for(const s of [-1,1]){
  const x=s*l,o=[[x,foot,s*w],[x,foot,-s*w],[x,roof(w)-.02,-s*w],[x,roof(0)-.12,0],[x,roof(w)-.02,s*w]]
  poly('garageWall',...o)
 }
 const hole=(z0,z1,y0,y1)=>{const x=-l-.012;box('fascia',[x-.03,y0-.06,z0-.06],[x,y1+.06,z1+.06],'e');box('joint',[x-.055,y0,z0],[x-.03,y1,z1],'e')}
 hole(-.32,.3,2.95,3.65);hole(-1.75,-.72,.85,1.65)
 // Lean-to at the south corner of the west gable.
 const p0=.55,p1=w+.25,out=-l-1.55
 courses((k,...p)=>poly(k,...p),'garageTile',[[out,1.95,p1],[-l,2.6,p1],[-l,2.6,p0],[out,1.95,p0]],0,out,-l)
 poly('timber',[out,1.88,p0],[-l,2.53,p0],[-l,2.53,p1],[out,1.88,p1])
 poly('timber',[out,1.88,p1],[-l,2.53,p1],[-l,2.6,p1],[out,1.95,p1]);poly('timber',[-l,2.53,p0],[out,1.88,p0],[out,1.95,p0],[-l,2.6,p0])
 box('fascia',[out-.075,1.84,p0],[out-.04,1.955,p1])
 for(const z of [p0+.1,p1-.2])box('timber',[out+.1,foot,z-.06],[out+.22,1.93,z+.06],'tb')
 box('slab',[out-.1,-.3,p0-.1],[-l,.05,p1],'be')
 // Roof: two planes in courses, boards, ridge, gutter to the lawn.
 const A=-l-end,Z=l+end,q=w+side,e=roof(q)
 courses((k,...p)=>poly(k,...p),'garageTile',[[A,e,q],[Z,e,q],[Z,ridge,0],[A,ridge,0]],2,q,0)
 courses((k,...p)=>poly(k,...p),'garageDark',[[Z,e,-q],[A,e,-q],[A,ridge,0],[Z,ridge,0]],2,-q,0)
 for(const s of [-1,1]){
  const m=[[A,e-.07,s*q],[Z,e-.07,s*q],[Z,ridge-.07,0],[A,ridge-.07,0]];poly('timber',...(s>0?m.reverse():m))
  for(const x of [A,Z])b.bar('fascia',P([x,ridge-.03,0]),P([x,e-.03,s*q]),.05,.17)
  b.bar('fascia',P([A,e-.09,s*(q-.06)]),P([Z,e-.09,s*(q-.06)]),.04,.12)
 }
 b.bar('tube',P([A,e-.03,q+.08]),P([Z,e-.03,q+.08]),.11);b.bar('tube',P([Z-.3,e-.05,q+.06]),P([l+.07,e-.35,w+.07]),.07);b.bar('tube',P([l+.07,e-.35,w+.07]),P([l+.07,.05,w+.07]),.07)
 b.bar('garageTile',P([A,ridge+.045,0]),P([Z,ridge+.045,0]),.24,.12)
 // Firewood under the lean-to and a heap of bricks beside it.
 for(let r=0;r<5;r++)for(let i=0;i<9;i++)box('timber',[-l-.62+(i%3)*.015,.05+r*.15,p0+.35+i*.2],[-l-.06,.17+r*.15,p0+.52+i*.2],'eb')
 for(let r=0;r<3;r++)box('garageHeap',[-l-1.35,-.05+r*.16,-2.7+r*.1],[-l-.35-r*.1,.11+r*.16,-1.6-r*.12],'b')
}
