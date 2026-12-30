// Cell parts never enter the scene. Forest.submit copies their data into
// the species draw batches, so avoid creating an Object3D and GPU state
// for every cell, LOD and material. Keep Three's float32 sphere order.
const partBound=new T.Sphere()
function build(c, lod) {
 if(!c.groups)c.groups=groupsOf(c)
 const out=[]
 for(const g of c.groups.values())for(const part of g.model.parts[lod]){
  const geometry=part.geometry,buffer=new Float32Array(g.n*16)
  if(!geometry.boundingSphere)geometry.computeBoundingSphere()
  const boundingSphere=new T.Sphere()
  for(let i=0;i<g.n;i++){
   tmp.fromArray(g.m,i*16)
   mm.multiplyMatrices(tmp,part.matrix).toArray(buffer,i*16)
   mm.fromArray(buffer,i*16)
   boundingSphere.union(partBound.copy(geometry.boundingSphere).applyMatrix4(mm))
  }
  const partData={geometry,material:part.material,boundingSphere,count:g.n,
   instanceColor:{itemSize:3,array:g.col},instanceMatrix:{itemSize:16,array:buffer},
   userData:{wood:g.wood,total:g.n}}
  register(partData)
  out.push(partData)
 }
 return out
}
// Preserve original cell order and include cells that just left the range
// so their visibility and existing batches are reset when the camera jumps.
let previousCells=[]
let ordinal=0
for(const c of cells.values())c.ordinal=ordinal++
function nearbyCells(x,z,reach){
 const next=[]
 for(let i=Math.floor((x-reach)/CELL);i<=Math.floor((x+reach)/CELL);i++)
  for(let j=Math.floor((z-reach)/CELL);j<=Math.floor((z+reach)/CELL);j++){
   const c=cells.get(KEY(i+512,j+512))
   if(c){next.push(c);c.current=true}
  }
 const all=next.slice()
 for(const c of previousCells)if(!c.current)all.push(c)
 for(const c of next)c.current=false
 previousCells=next
 return all.sort((a,b)=>a.ordinal-b.ordinal)
}
