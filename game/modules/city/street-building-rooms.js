// Which room stands behind which shop front of a street building. The fronts of a house share the
// space inside: named shops choose first, two fronts of one corner look into the same room, fronts
// on opposite walls meet in the middle, a long front without a name is several shops.
// What stands in the rooms is in room-window.js.
import {inside,edgeDistance as edgeDist} from './street-building-geo.js'
import {shopKind,kindsIn,windowRoom,roomFrame} from './room-window.js'
const {min,max,abs,hypot,round}=Math

// Free depth behind an opening: how far a room may reach before it leaves the house again.
export function roomDepth(P,PT,u0,u1,w,want){
 let d=0
 for(let t=.3;t<=want+1e-6;t+=.15){
  for(let k=0;k<=8;k++){const [x,,z]=PT(u0+(u1-u0)*k/8,0,w-t);if(!inside(P,x,z)||edgeDist(P,x,z)<.12)return d}
  d=t
 }
 return want
}
// Do two convex outlines share more than a seam? (separating axes)
function overlap(A,B){
 for(const S of [A,B])for(let i=0;i<S.length;i++){
  const [x,z]=S[i],[u,v]=S[(i+1)%S.length],l=hypot(u-x,v-z)||1,nx=(v-z)/l,nz=(x-u)/l,of=Q=>{let a=1e9,b=-1e9;for(const p of Q){const t=p[0]*nx+p[1]*nz;a=min(a,t);b=max(b,t)}return [a,b]}
  const [a,b]=of(A),[c,d]=of(B);if(b-.03<c||d-.03<a)return false
 }
 return true
}
const plan=(r,D=r.D)=>[[r.u0,0],[r.u1,0],[r.u1,-D],[r.u0,-D]].map(([u,v])=>{const p=r.PT(u,0,r.w+v);return [p[0],p[2]]})
const PLAIN=/^(shop|lokal|door|kiosk|stall|passage|prolaz)?$/i

// fronts: {e,PT,n,unit,u0,u1,w,y,head,top,door:[u,u]|null}. Fills ctx.room, ctx.lamps, ctx.trades.
export function furnish(ctx,fronts){
 const {P,spec}=ctx,id=spec.id||ctx.seed,list=[]
 for(const f of fronts){
  const name=[f.unit.sign||f.unit.name,f.unit.sub].filter(Boolean).join(' ').trim(),known=!PLAIN.test(name),W=f.u1-f.u0,n=known||W<8.6?1:round(W/6.2)
  for(let k=0;k<n;k++)list.push({...f,name,known,f0:f.u0,f1:f.u1,u0:f.u0+W*k/n,u1:f.u0+W*(k+1)/n,open:{}})
 }
 // Trades. The name of the house speaks for the shops that have no sign of their own, once.
 const used=new Set()
 for(const r of list)if(r.known||r.unit.kind){r.kind=r.unit.kind||shopKind(r.name,id+r.name);used.add(r.kind)}
 const more=spec.trade?[spec.trade]:kindsIn(spec.name).filter(k=>!used.has(k)),rank=r=>(r.known?4:0)+(r.e.side==='street'?2:0)+min(1,(r.u1-r.u0)/20)
 list.sort((a,b)=>rank(b)-rank(a)||a.e.index-b.e.index||a.u0-b.u0)
 for(const r of list)r.kind??=r.e.side==='street'&&more.length?more.shift():shopKind('',id+':'+r.e.index+':'+r.u0.toFixed(1))
 for(const r of list)r.D=roomDepth(P,r.PT,r.u0,r.u1,r.w,r.known||r.e.side==='street'?r.u1-r.u0>4?5.1:4.2:3.3)
 // Opposite walls share the depth of the house.
 for(const a of list)for(const b of list)if(a!==b&&a.n[0]*b.n[0]+a.n[1]*b.n[1]<-.4)while(max(a.D,b.D)>.4&&overlap(plan(a),plan(b)))a.D>=b.D?a.D-=.15:b.D-=.15
 const rooms=[]
 for(const r of list){
  // Which part of the glass already looks into another room? That one loses its shelves on this side.
  let best=null,from=null;const seen=new Set()
  for(let u=r.u0;u<r.u1+.05;u+=.1){
   const at=min(u,r.u1),[x,,z]=r.PT(at,0,r.w-.4),other=rooms.find(q=>inside(plan(q),x,z))
   if(other){seen.add(other);from=null}else{from??=at;if(!best||at-from>best[1]-best[0])best=[from,at]}
  }
  for(const q of seen){const c=r.PT((r.u0+r.u1)/2,0,0),o=q.PT((q.u0+q.u1)/2,0,0),t=q.PT(q.u1,0,0);q.open[(c[0]-o[0])*(t[0]-o[0])+(c[2]-o[2])*(t[2]-o[2])>0?'end':'start']=true}
  if(!best||best[1]-best[0]<1.15&&seen.size)continue
  if(seen.size){r.u0=best[0]+(best[0]>r.u0+.01?.12:0);r.u1=best[1]-(best[1]<r.u1-.01?.12:0)}
  while(r.D>.3&&rooms.some(q=>overlap(plan(q),plan(r))))r.D-=.15
  if(r.D>.25)rooms.push(r)
 }
 for(const r of rooms){
  // A corner room reaches to the glass of the other street.
  const uc=(r.u0+r.u1)/2,H=min(4.1,max(r.head-r.y,min(r.top-.16,r.head+.55)-r.y)),grow=s=>{if(!r.open[s])return 0;let g=0;while(g<.6){const u=s==='end'?r.u1+g+.05:r.u0-g-.05,a=r.PT(u,0,r.w-.3),b=r.PT(u,0,r.w-max(.4,r.D-.2));if([a,b].some(([x,,z])=>!inside(P,x,z)||edgeDist(P,x,z)<.24))break;g+=.05}return g}
  const g0=grow('start'),g1=grow('end'),F=roomFrame(...r.PT(uc,r.y,r.w),...r.n),t=r.PT(uc+1,0,r.w),c=F.P(0,0,0),q=F.P(1,0,0),way=(t[0]-c[0])*(q[0]-c[0])+(t[2]-c[2])*(q[2]-c[2])>0?1:-1
  const at=(u,v)=>way>0?[u,v]:[-v,-u],[a0,a1]=at(r.u0-uc-g0,r.u1-uc+g1),front=at(max(r.u0,r.f0)-uc,min(r.u1,r.f1)-uc),d=r.door&&r.door[0]>=r.u0-.2&&r.door[1]<=r.u1+.2?r.door:null
  const lamps=windowRoom(ctx.room,F,{kind:r.kind,simple:!r.known&&r.e.side!=='street',a0,a1,D:r.D,H,front:[...front,r.head-r.y],open:way>0?{low:r.open.start,high:r.open.end}:{low:r.open.end,high:r.open.start},seed:id+':'+r.e.index+':'+r.u0.toFixed(1),name:r.unit.sign,door:d&&{a:way*((d[0]+d[1])/2-uc),w:d[1]-d[0]}})
  for(const l of lamps){const [x,y,z]=F.P(l.a,l.y,l.d);ctx.lamps.push({...l,x,y,z})}
  ctx.trades.push({kind:r.kind,name:r.name,width:r.u1-r.u0,depth:r.D,street:r.e.side==='street',at:[...[0,2].map(k=>r.PT(uc,0,3.2)[k]),Math.atan2(-r.n[0],r.n[1])]}) // at: where to stand to look in
 }
}
