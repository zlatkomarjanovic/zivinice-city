// Build once when markers become visible. Test only intersected street blocks.
export function sightlines(D,height,ground){
 const it=buildSightlines(D,height,ground)
 for(;;){const step=it.next();if(step.done)return step.value}
}
// Populate the same index under the loading screen in short slices.
export async function prepareSightlines(D,height,ground,breathe){
 const it=buildSightlines(D,height,ground)
 for(;;){const step=it.next();if(step.done)return step.value;await breathe()}
}
function* buildSightlines(D,height,ground){
 const cells=new Map(),grid=x=>Math.floor(x/32),key=(i,j)=>i+4096*j
 let count=0
 const shells=D.landmarkShells||[]
 for(let k=0;k<D.blocks.length+shells.length;k++){
  const shell=shells[k-D.blocks.length],row=shell||D.blocks[k]
  if(++count%256===0)yield
  const poly=row[0],id=shell?null:row[1]
  if(poly.length<3||D.retired?.has(id))continue
  let l=Infinity,t=l,r=-l,b=r
  for(const [x,z] of poly){l=Math.min(l,x);t=Math.min(t,z);r=Math.max(r,x);b=Math.max(b,z)}
  const a={poly,id,l,t,r,b,y:shell?shell[1]:ground((l+r)*.5,(t+b)*.5)+height(row),seen:-1}
  for(let i=grid(l);i<=grid(r);i++)for(let j=grid(t);j<=grid(b);j++){
   const k=key(i,j)
   if(!cells.has(k))cells.set(k,[])
   cells.get(k).push(a)
  }
 }
 let n=0
 return (eye,x,y,z)=>{
  ++n
  const dx=x-eye.x,dz=z-eye.z,dy=y-eye.y,L=Math.hypot(dx,dz)
  if(L>1150)return false
  const steps=Math.ceil(L/12),end=1-4/Math.max(L,1)
  const minX=Math.min(eye.x,x),maxX=Math.max(eye.x,x),minZ=Math.min(eye.z,z),maxZ=Math.max(eye.z,z),low=Math.min(eye.y,y)
  let previous=NaN
  for(let i=0;i<=steps&&steps;i++){
   const px=eye.x+dx*i/steps,pz=eye.z+dz*i/steps
   const cell=key(grid(px),grid(pz))
   if(cell===previous)continue
   previous=cell
   const batch=cells.get(cell)
   if(!batch)continue
   for(const a of batch){
    if(a.seen===n)continue
    a.seen=n
    if(a.y<low||a.r<minX||a.l>maxX||a.b<minZ||a.t>maxZ||D.retired?.has(a.id))continue
    let last=a.poly.at(-1)
    for(const p of a.poly){
     const u=p[0]-last[0],v=p[1]-last[1],den=dx*v-dz*u
     const X=last[0]-eye.x,Z=last[1]-eye.z
     last=p
     if(Math.abs(den)<1e-6)continue
     const k=(X*v-Z*u)/den,h=(X*dz-Z*dx)/den
     if(k>.001&&k<end&&h>=0&&h<=1&&eye.y+k*dy<a.y-.3)return false
    }
   }
  }
  return true
 }
}
