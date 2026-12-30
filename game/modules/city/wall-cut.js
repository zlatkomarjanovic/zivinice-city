// An opening in a wall of the classic scene: a new geometry without the triangles inside it, or null.
// Used by the car park, the arcade and the house of Omega (parking.js, passage.js, omega-home-site.js).
export function cutWall(T,geo,c){
 if(geo.index||!geo.attributes.position)return null
 const p=geo.attributes.position.array
 const limit=Math.min(p.length,(geo.drawRange.count+geo.drawRange.start)*3)
 const attr=Object.values(geo.attributes),names=Object.keys(geo.attributes)
 const modified=[],cut=new Map()
 const R=c.radius??(c.w+1.35)
 for(let j=geo.drawRange.start*3;j<limit;j+=9){
  if(Math.min(p[j],p[j+3],p[j+6])>c.x+R||Math.max(p[j],p[j+3],p[j+6])<c.x-R||
     Math.min(p[j+2],p[j+5],p[j+8])>c.z+R||Math.max(p[j+2],p[j+5],p[j+8])<c.z-R||
     Math.min(p[j+1],p[j+4],p[j+7])>c.y+c.h||Math.max(p[j+1],p[j+4],p[j+7])<c.y+(c.bottom??.15))continue
  // foot: a crash also takes roofs and ceilings, but what lies level below this height is
  // pavement, road or foundation and stays whole.
  if(!c.planes||c.foot!==undefined&&Math.max(p[j+1],p[j+4],p[j+7])<c.y+c.foot){
   // The scene batches walls together with horizontal foundation slabs.
   // Use the actual triangle, not averaged vertex normals, for eligibility.
   const ux=p[j+3]-p[j],uy=p[j+4]-p[j+1],uz=p[j+5]-p[j+2]
   const vx=p[j+6]-p[j],vy=p[j+7]-p[j+1],vz=p[j+8]-p[j+2]
   const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx
   if(ny*ny>.23*(nx*nx+nz*nz))continue
  }
  const verts=[]
  for(let k=j;k<j+9;k+=3){
   const dx=p[k]-c.x,dz=p[k+2]-c.z
   const q=[dx*c.nz-dz*c.nx,p[k+1]-c.y,dx*c.nx+dz*c.nz]
   for(const a of attr)for(let h=0;h<a.itemSize;h++)q.push(a.array[k/3*a.itemSize+h])
   verts.push(q)
  }
  let inside=verts
  const out=[]
  for(const [a,b,d,u] of c.planes??[[0,0,1,.98],[0,0,-1,1.19],[0,-1,0,-.145],[0,1,0,c.h],[1,0,0,c.w],[-1,0,0,c.w],[1,1,0,c.w+c.h-.64],[-1,1,0,c.w+c.h-.42]]){
   const keep=[],drop=[]
   for(let k=0;k<inside.length;k++){
    const q=inside[k],r=inside[(k+1)%inside.length]
    const f=a*q[0]+b*q[1]+d*q[2]-u,t=a*r[0]+b*r[1]+d*r[2]-u
    ;(f<=0?keep:drop).push(q)
    if((f>0)!==(t>0)){
     const middle=q.map((v,n)=>v+(r[n]-v)*f/(f-t))
     keep.push(middle);drop.push(middle)
    }
   }
   for(let k=2;k<drop.length;k++)out.push(drop[0],drop[k-1],drop[k])
   inside=keep
   if(inside.length<3)break
  }
  if(inside.length>=3){cut.set(j/3,out);modified.push(j/3)}
 }
 if(!cut.size)return null
 const size=(limit/3)-modified.length*3+modified.reduce((v,k)=>v+cut.get(k).length,0)
 const g=new T.BufferGeometry()
 let offset=3
 for(let i=0;i<attr.length;i++){
  const a=attr[i],n=a.itemSize,buf=new a.array.constructor(size*n)
  let dst=0,src=0
  for(const k of modified){
   buf.set(a.array.subarray(src,k*n),dst);dst+=k*n-src
   for(const row of cut.get(k))for(let h=0;h<n;h++)buf[dst++]=row[offset+h]
   src=(k+3)*n
  }
  buf.set(a.array.subarray(src,limit/3*n),dst)
  offset+=n
  g.setAttribute(names[i],new T.BufferAttribute(buf,n,a.normalized))
 }
 g.boundingSphere=geo.boundingSphere?.clone()||null
 return g
}
