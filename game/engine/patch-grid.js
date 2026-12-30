// Conservative buckets for the park's repeated paving and seam probes.
// Include both boundary cells and preserve insertion order for equal layers.
export function patchGrid(patches){
 const cells=new Map(),empty=[]
 const cell=x=>Math.floor(x/8)
 const key=(i,j)=>i*65536+j
 for(const patch of patches){
  const {x0,x1,z0,z1}=patch
  for(let i=cell(x0);i<=cell(x1);i++)for(let j=cell(z0);j<=cell(z1);j++){
   const k=key(i,j),bucket=cells.get(k)
   if(bucket)bucket.push(patch)
   else cells.set(k,[patch])
  }
 }
 return (x,z)=>cells.get(key(cell(x),cell(z)))||empty
}

// Bound a district once before testing every tree or road vertex against it.
export function boundsOf(points,padding=0){
 let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity
 for(const [x,z] of points){
  x0=Math.min(x0,x);x1=Math.max(x1,x)
  z0=Math.min(z0,z);z1=Math.max(z1,z)
 }
 return (x,z)=>x>=x0-padding&&x<=x1+padding&&z>=z0-padding&&z<=z1+padding
}
