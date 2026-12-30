// Match the surveyed access lanes used by the traffic model. The baked
// road mesh is trimmed against old footprints. An asphalt subgrade closes
// those cuts without covering the original PBR asphalt or road markings.
export function civicLanes(D,court,add){
 const lanes=[]
 const [X,Z]=court(0,0),[X1,Z1]=court(1,0),c=X1-X,s=Z1-Z
 const local=([x,z])=>[(x-X)*c+(z-Z)*s,(z-Z)*c-(x-X)*s]
 for(const id of [61,256,257,258,280,942,1080,1082]){
  const road=D.roads?.[id]
  if(!road||road[0]!=='road'||road[1]>5)continue
  const [,w,path]=road
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i],[u,v]=local(a),[U,V]=local(b)
   if(Math.max(u,U)<-56||Math.min(u,U)>81||Math.max(v,V)<-108||Math.min(v,V)>26)continue
   const length=Math.hypot(b[0]-a[0],b[1]-a[1])
   if(length<.01)continue
   const dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length
   const offset=(k,r)=>[a[0]+dx*k-dz*r,a[1]+dz*k+dx*r]
   // Keep a small overlap with the baked road for centimetre quantisation.
   const r=w*.5-.035
   const q=[offset(-.22,-r),offset(length+.22,-r),offset(length+.22,r),offset(-.22,r)]
   const lane=add(q,.109,0x797a78)
   lane.lane=true
   lanes.push(lane)
  }
 }
 return lanes
}

// Subtract the union of convex footprints before draping on the terrain.
// Keep the outside fragments on each cut. Only the inside continues.
export function clipApron(poly,cuts,emit){
 let parts=[poly]
 for(const cut of cuts){
  const next=[]
  for(const piece of parts){
   if(piece.every(p=>p[0]>=cut.x1)||piece.every(p=>p[0]<=cut.x0)||
      piece.every(p=>p[1]>=cut.z1)||piece.every(p=>p[1]<=cut.z0)){
    next.push(piece);continue
   }
   let part=piece
   for(let i=0;i<cut.points.length&&part.length>2;i++){
    const [x,z]=cut.points[i],[u,v]=cut.points[(i+1)%cut.points.length]
    const side=([a,b])=>(b-z)*(u-x)-(a-x)*(v-z)
    const inner=[],outer=[]
    let prev=part.at(-1),h=side(prev)
    for(const p of part){
     const d=side(p)
     if((d<0)!==(h<0)){
      const t=h/(h-d),q=[prev[0]+(p[0]-prev[0])*t,prev[1]+(p[1]-prev[1])*t]
      outer.push(q);inner.push(q)
     }
     ;(d<0?outer:inner).push(p)
     prev=p;h=d
    }
    if(outer.length>=3)next.push(outer)
    part=inner
   }
  }
  parts=next
 }
 for(const piece of parts)for(let i=2;i<piece.length;i++){
  const [a,b]=piece[0],[u,v]=piece[i-1],[x,z]=piece[i]
  if(Math.abs((u-a)*(z-b)-(x-a)*(v-b))>1e-6)emit(piece[0],piece[i-1],piece[i])
 }
}
