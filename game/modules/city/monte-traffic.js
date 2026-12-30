// Monte lies on the transition between the two-way and one-way stretches
// of Alije. Keep the original road graph for vehicle placement. Stitch the
// moving lanes only, and only when all four junctions match the map.
const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const same=(a,b)=>gap(a,b)<.06
const points=r=>[...r.seg.map(s=>[s.x,s.z]),r.sample(r.total).slice(0,2)]
const unit=(a,b)=>[(b[0]-a[0])/gap(a,b),(b[1]-a[1])/gap(a,b)]
const advance=(p,d,u)=>[p[0]+d[0]*u,p[1]+d[1]*u]

function turnCircuit(legs,path){
 // Offset each surveyed segment to the right before fitting its corner.
 // A miter at the original junction would swing the car over the kerb.
 const lines=[]
 for(const [r,p] of legs){
  // Collapse tiny near-collinear mapping splits immediately before and
  // after a corner. At Rudarska a 4.64 m stub splits the approach.
  for(const end of [0,-1]){
   if(end)p.reverse()
   while(p.length>2&&gap(p[0],p[1])<12){
    const a=unit(p[0],p[1]),b=unit(p[1],p[2])
    if(a[0]*b[0]+a[1]*b[1]<.965)break
    p.splice(1,1)
   }
  }
  p.reverse()
  for(let i=0;i<p.length-1;i++){
   const a=p[i],b=p[i+1],dir=unit(a,b),side=[-dir[1],dir[0]]
   lines.push({a:advance(a,side,.218*r.w),dir,len:gap(a,b),w:r.w,corner:i===0})
  }
 }
 // Start on the long straight, so the lap seam has continuous velocity.
 let split=0
 for(let i=1;i<lines.length;i++)if(lines[i].len>lines[split].len)split=i
 const mid=advance(lines[split].a,lines[split].dir,lines[split].len*.5)
 const lane=[mid],turns=[]
 let length=0
 function push(p){
  const d=gap(lane.at(-1),p)
  if(d>.05){length+=d;lane.push(p)}
 }
 for(let k=1;k<=lines.length;k++){
  const a=lines[(split+k-1)%lines.length],b=lines[(split+k)%lines.length]
  const [x,z]=a.dir,[u,v]=b.dir,den=x*v-z*u
  if(Math.abs(den)<.001){push(b.a);continue}
  const t=((b.a[0]-a.a[0])*v-(b.a[1]-a.a[1])*u)/den
  const corner=advance(a.a,a.dir,t)
  if(!b.corner){push(corner);continue}
  // A nodal sliver may be shorter than the turn. Limit the fillet to
  // leave space for the next bend without reversing along either lane.
  const width=Math.min(a.w,b.w)
  const trim=Math.min(x*u+z*v<-.45?7.3:width*.73,t*.74,b.len*.74)
  if(trim<1)return null
  const entry=advance(corner,a.dir,-trim),exit=advance(corner,b.dir,trim)
  push(entry)
  const start=length
  for(let i=1;i<=16;i++){
   const f=i/16,h=1-f
   // Bias the curve toward the lane intersection on narrow approaches.
   // Use cubic handles rather than steering on to the inside pavement.
   const q=width<6?.36:.48
   const startWeight=h*h*(h+q*f),endWeight=f*f*(f+q*h)
   const p=entry.map((val,j)=>val*startWeight+(1-startWeight-endWeight)*corner[j]+endWeight*exit[j])
   if(Math.max(a.w,b.w)<6){
    // The two five metre legs need a wider swing past the inside kerb.
    const bias=.19*16*f*f*h*h
    p[0]+=(z+v)*bias;p[1]-=(x+u)*bias
   }
   push(p)
  }
  turns.push({start,end:length,side:Math.sign(den)})
 }
 push(mid)
 const r=path(lane,7,'Alije Izetbegovića')
 return Object.assign(r,{oneWay:true,loop:true,centered:true,turns,spacing:86,
  indices:legs.flatMap(([road])=>road.indices),speedLimit:Math.min(...legs.map(([road])=>road.speedLimit))})
}

export function connectMonte(routes,path){
 const byIndex=id=>routes.find(r=>r.indices.includes(id))
 const [from,link,to,osl,pasa,rud]=[82,1121,1122,13,21,4].map(byIndex)
 if(!from?.oneWay||!to?.oneWay||[link,osl,pasa,rud].some(r=>!r?.seg||r.oneWay))return
 const middle=points(link),south=middle[0],north=middle.at(-1)
 if(!same(north,[20.27,-238.54])||!same(south,[183.49,106.1]))return
 const one=points(from),two=points(to),west=points(osl),cross=points(pasa),back=points(rud)
 if(!same(one.at(-1),south)||!same(two[0],north)||!same(cross.at(-1),south))return
 const start=west.findIndex(p=>same(p,north))
 const east=back.findIndex(p=>same(p,cross[0])),turn=back.findIndex(p=>same(p,west.at(-1)))
 if(start<1||east<=turn||turn<0)return
 const loop=turnCircuit([[osl,west.slice(start).reverse()],[link,middle.slice().reverse()],
  [pasa,cross.slice().reverse()],[rud,back.slice(turn,east+1).reverse()]],path)
 if(!loop)return
 const through=path([...one.slice(0,-1),...middle,...two.slice(1)],link.w,link.name)
 Object.assign(through,{indices:[...from.indices,...link.indices,...to.indices],oneWay:true,
  through:true,spacing:55,speedLimit:Math.min(from.speedLimit,link.speedLimit,to.speedLimit)})
 from.moving=[through]
 link.moving=[loop]
 to.moving=[]
}
