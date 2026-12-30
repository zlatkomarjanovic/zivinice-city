// neighborhood.py baked a low wall with a clipped hedge and a short path before many houses. The
// plots have fences, gates and paths of their own now (yard-plan.js), so these stood inside them.
const near=(a,b)=>Math.abs(a-b)<.006
export function clearFronts(g,key){
 const high=key==='canopy'||key==='foliage'?[.57]:key==='stone'?[.74,1.29]:null
 if(!high&&key!=='path')return 0
 const p=g.attributes.position.array,keep=[],n=p.length/9,k=i=>Math.round(p[i]*100)+','+Math.round(p[i+1]*100)+','+Math.round(p[i+2]*100)
 let gone=0
 if(high){
  // A box: its upright sides have exactly this height, all its corners belong to them.
  const corners=new Set()
  for(let t=0;t<n;t++){
   const i=t*9,y=[p[i+1],p[i+4],p[i+7]],h=Math.max(...y)-Math.min(...y)
   if(!high.some(v=>near(v,h)))continue
   const up=[[0,3],[3,6],[6,0]].some(([a,b])=>near(p[i+a],p[i+b])&&near(p[i+a+2],p[i+b+2])&&near(Math.abs(p[i+a+1]-p[i+b+1]),h))
   if(up)for(const a of [0,3,6])corners.add(k(i+a))
  }
  for(let t=0;t<n;t++){const i=t*9;if([0,3,6].every(a=>corners.has(k(i+a))))gone++;else keep.push(t*3,t*3+1,t*3+2)}
 }else for(let t=0;t<n;t++){
  // The path: strips 1.22 m wide.
  const i=t*9,l=[[0,3],[3,6],[6,0]].map(([a,b])=>Math.hypot(p[i+a]-p[i+b],p[i+a+2]-p[i+b+2]))
  if(l.some(v=>near(v,1.22))&&Math.max(...l)<5.9)gone++;else keep.push(t*3,t*3+1,t*3+2)
 }
 if(!gone)return 0
 const had=g.index&&new Set(g.index.array)
 g.setIndex(had?keep.filter(v=>had.has(v)):keep)
 return gone
}
