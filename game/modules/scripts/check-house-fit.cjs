const assert=require('node:assert/strict')
module.exports=function check(catalog,map){
 assert.equal(catalog.version,map.hash,'Refit houses for this city')
 assert.equal(catalog.cook,map.source.hash,'House source mismatch')
 const tiles=new Map(map.tiles.filter(t=>t.level===0).map(t=>[t.i+'_'+t.j,t]))
 const bins=new Map()
 const separate=(a,b)=>{
  const x=b.x-a.x,z=b.z-a.z
  const cos=Math.abs(a.c*b.c+a.s*b.s),sin=Math.abs(a.c*b.s-a.s*b.c)
  return Math.abs(a.c*x+a.s*z)*2>=a.d+b.d*cos+b.w*sin||
   Math.abs(a.c*z-a.s*x)*2>=a.w+b.w*cos+b.d*sin
 }
 for(const [key,g] of Object.entries(catalog.addresses)){
  const t=tiles.get(key)
  assert(t&&t.tris===g.tris&&t.verts===g.verts,'Stale geometry '+key)
  const removed=new Set()
  for(const p of g.sites){
   assert(p.w>0&&p.d>0&&Math.hypot(p.w,p.d)<32&&p.runs.length&&catalog.models[p.id],key)
   assert.equal(Math.floor(p.x/128)+'_'+Math.floor(p.z/128),key)
   for(const [start,n] of p.runs){
    assert(start>=0&&n>0&&start+n<=g.tris,key)
    for(let i=start;i<start+n;i++){
     if(removed.has(i))throw Error('Shared replacement triangle '+key+' '+i)
     removed.add(i)
    }
   }
   const x=Math.floor(p.x/32),z=Math.floor(p.z/32)
   for(let i=x-1;i<=x+1;i++)for(let j=z-1;j<=z+1;j++){
    for(const q of bins.get(i+','+j)||[])assert(separate(p,q)||separate(q,p),'Overlapping homes '+key)
   }
   const bin=x+','+z
   if(!bins.has(bin))bins.set(bin,[])
   bins.get(bin).push(p)
  }
 }
 assert(bins.size,'No fitted houses')
}
