// Footbridge over the Oskova beside the station (path way of D.roads that starts at
// -94.6, 280.1). Drone.mp4 1:14 shows a cable-stayed deck: a pylon of two leaning concrete
// blades with the walkway between them, two pairs of stays towards the river, one slim
// pier on the station side. Lengths were measured in the frame at 1:16 on the upright
// plane through the axis. s runs from the first map point, heights are above the deck.
// bridges.js keeps the walking surface, this file only draws it.
import {stationKit} from './station-kit.js'
const {hypot,min,max,round}=Math
export const FOOTBRIDGE={start:-8.9,pier:1.6,pylon:[11.1,13.75],top:[12.75,13.6],height:8.2,tie:3.95,stays:[[7.35,26.4],[6.2,20]],post:1.83}
// Not seen in the film: the support on the far bank, beyond the stays.
export const FAR_PIER=40.5
export const isFootbridge=(kind,pts)=>kind==='path'&&hypot(pts[0][0]+94.6,pts[0][1]-280.1)<.6

export function footbridge(city,nodes,from,to,half,ground){
 const {T}=city,root=new T.Group(),o=nodes[0];root.name='Pješački most preko Oskove'
 root.position.set(o.x,o.y,o.z)
 const K=stationKit(city,root,'Pješački most'),{face,bar,detail}=K
 const CAST=0x9b9b95,DARK=0x7f807b,RAIL=0x4b5250,STEEL=0x5f6664,F=FOOTBRIDGE,wide=half+.2
 const S=n=>n.s-from
 // A point beside the axis: s along the bridge, l to the side, h above the deck.
 const at=(s,l,h)=>{
  let j=1;while(j<nodes.length-1&&S(nodes[j])<s)j++
  const a=nodes[j-1],b=nodes[j],t=(s-S(a))/(S(b)-S(a)||1),f=k=>a[k]+(b[k]-a[k])*t
  return [f('x')+f('nx')*l-o.x,-(f('z')+f('nz')*l-o.z),f('y')+h-o.y]
 }
 const land=(s,l)=>{const p=at(s,l,0);return ground(p[0]+o.x,o.z-p[1])-o.y-p[2]}
 const dir=(s,l)=>{const a=at(s,0,0),b=at(s,l,0);return [b[0]-a[0],b[1]-a[1],0]}
 const along=s=>{const a=at(s-.1,0,0),b=at(s+.1,0,0),l=hypot(b[0]-a[0],b[1]-a[1]);return [(b[0]-a[0])/l,(b[1]-a[1])/l,0]}
 // Block between two stations, l0..l1 to the side, with its own height at each end.
 function slab(key,color,s0,s1,l0,l1,h0,h1,{ends=true,g0=h0,g1=h1}={}){
  const P=(s,l,h)=>at(s,l,h),m=(s0+s1)/2,e=along(m),b=e.map(q=>-q)
  face(key,color,[P(s0,l0,h1),P(s1,l0,g1),P(s1,l1,g1),P(s0,l1,h1)],[0,0,1])
  face(key,DARK,[P(s0,l0,h0),P(s1,l0,g0),P(s1,l1,g0),P(s0,l1,h0)],[0,0,-1])
  face(key,color,[P(s0,l1,h0),P(s1,l1,g0),P(s1,l1,g1),P(s0,l1,h1)],dir(m,1))
  face(key,color,[P(s0,l0,h0),P(s1,l0,g0),P(s1,l0,g1),P(s0,l0,h1)],dir(m,-1))
  if(!ends)return
  face(key,color,[P(s0,l0,h0),P(s0,l1,h0),P(s0,l1,h1),P(s0,l0,h1)],b)
  face(key,color,[P(s1,l0,g0),P(s1,l1,g0),P(s1,l1,g1),P(s1,l0,g1)],e)
 }
 const s0=S(nodes[0]),s1=S(nodes.at(-1)),end=to-from
 // ---- walkway -------------------------------------------------------------------------
 const cuts=[...new Set([...nodes.map(S),F.start,end])].filter(s=>s>=s0-.001&&s<=s1+.001).sort((a,b)=>a-b)
 for(let j=1;j<cuts.length;j++){
  const a=cuts[j-1],b=cuts[j]
  if(b-a<.01)continue
  const over=a>=F.start-.001&&b<=end+.001
  const c=[0x88857b,0x848177,0x8c897f][j%3]
  if(over){
   slab('conc',c,a,b,-half,half,-.2,0,{ends:false})
   // edge beams under the rail
   for(const k of [-1,1])slab('cast',CAST,a,b,min(k*half,k*wide),max(k*half,k*wide),-.42,.03,{ends:false})
  }else{
   const g=-max(-land(a,0),-land(b,0),.05)-.3
   slab('conc',c,a,b,-half,half,g,0,{ends:false})
  }
 }
 // ---- supports --------------------------------------------------------------------------
 const column=(s,w,d)=>slab('cast',CAST,s-w/2,s+w/2,-d/2,d/2,land(s,0)-1.2,-.42)
 column(F.pier,.9,1.1);column(FAR_PIER,.9,1.1)
 for(const s of [F.start+.3,end-.3])slab('cast',CAST,s-.3,s+.3,-wide,wide,land(s,0)-1,-.2)
 // ---- pylon -----------------------------------------------------------------------------
 // Outline of one blade in [s,height]: leaning edge to the station, upright to the river.
 {
  const [p0,p1]=F.pylon,[t0,t1]=F.top,H=F.height,low=min(land(p0,2),land(p1,2),land(p0,-2),land(p1,-2))-1.2
  const lean=(t0-p0)/(H-.2),river=(t1-p1)/(H-.2)
  const shape=[[p0,low],[p1+.12,low],[p1,0],[t1,H-.12],[t0,H],[p0,0]]
  const thick=.3,inn=wide+.12
  for(const k of [-1,1]){
   for(const [l,o1] of [[k*inn,-k],[k*(inn+thick),k]])face('cast',l*k>inn+.1?CAST:0xa6a69f,shape.map(([s,h])=>at(s,l,h)),dir(12.6,o1))
   shape.forEach(([a,h],j)=>{
    const [b,q]=shape[(j+1)%shape.length],n=along(12.6),d=[b-a,q-h],out=[d[1],-d[0]]
    // outward in the plane of the blade: away from its middle
    const mid=[(a+b)/2-12.7,(h+q)/2-3],s=out[0]*mid[0]+out[1]*mid[1]<0?-1:1
    face('cast',CAST,[at(a,k*inn,h),at(b,k*inn,q),at(b,k*(inn+thick),q),at(a,k*(inn+thick),h)],[n[0]*out[0]*s,n[1]*out[0]*s,out[1]*s])
   })
  }
  // The tie slab over the passage, the closed head and the cross beam under the deck.
  const edge=h=>p0+lean*max(h,0),back=h=>p1+river*max(h,0)
  slab('cast',CAST,edge(F.tie)+.04,back(F.tie)-.05,-inn,inn,F.tie-.25,F.tie)
  slab('cast',CAST,edge(H-.5)+.05,back(H-.5)-.04,-inn,inn,H-.75,H-.12)
  slab('cast',DARK,p0+.05,p1-.05,-inn,inn,-1.0,-.42)
  // river side web between tie and head
  const q=[[F.tie,back(F.tie)-.06],[H-.7,back(H-.7)-.06]]
  for(const s of [-1,1])face('cast',s>0?0x8f908a:0xb0b0a8,[at(q[0][1],-inn,q[0][0]),at(q[0][1],inn,q[0][0]),at(q[1][1],inn,q[1][0]),at(q[1][1],-inn,q[1][0])],along(12.6).map(v=>v*s))
  // Two pairs of stays: anchored in the head, down to the edge beams over the river.
  for(const [h,s] of F.stays)for(const k of [-1,1]){
   const A=at(back(h)+.02,k*(inn+.1),h),B=at(s,k*(wide-.02),-.2)
   bar('sheet',STEEL,A,B,.028,6)
   const e=at(s,k*(wide+.05),-.45);bar('sheet',0x3f4442,e,at(s,k*(wide+.05),.12),.07,6)
   // turnbuckle near the deck
   const m=t=>A.map((v,i)=>v+(B[i]-v)*t);bar('sheet',0x474d4b,m(.9),m(.955),.05,6)
  }
 }
 // ---- rail: posts outside the edge beams, two rails and upright bars ------------------------
 const L=wide+.03,count=round((end-F.start)/F.post)
 for(const k of [-1,1])for(let j=0;j<=count;j++){
  const s=F.start+(end-F.start)*j/count
  bar('sheet',RAIL,at(s,k*L,-.33),at(s,k*L,1.1),.03,4)
  if(j===count)break
  const b=F.start+(end-F.start)*(j+1)/count
  bar('sheet',RAIL,at(s,k*L,1.1),at(b,k*L,1.1),.028,6,.028,false)
  bar('sheet',RAIL,at(s,k*L,.14),at(b,k*L,.14),.018,4,.018,false)
  const n=round((b-s)/.135)
  detail(()=>{for(let q=1;q<n;q++){const t=s+(b-s)*q/n;bar('sheet',RAIL,at(t,k*L,.14),at(t,k*L,1.1),.008,4,.008,false)}})
 }
 K.commit()
 return {root,close:K.close}
}
