// Specialize the large plain number lists built by the street modules.
// Keep three's implementation for morphs, packed and interleaved attributes.
import * as Three from 'three'
export * from 'three'

export class Float32BufferAttribute extends Three.BufferAttribute {
 constructor(input,size,normalized=false){
  let data
  if(Array.isArray(input)&&input.length>=512){
   data=new Float32Array(input.length)
   for(let i=0;i<input.length;i++)data[i]=input[i]
  }else data=new Float32Array(input)
  super(data,size,normalized)
 }
}

export class BufferGeometry extends Three.BufferGeometry {
 setIndex(indices){
  if(!Array.isArray(indices)||indices.length<512)return super.setIndex(indices)
  let wide=false
  for(let i=indices.length;i--;)if(indices[i]>=65535){wide=true;break}
  const values=wide?new Uint32Array(indices.length):new Uint16Array(indices.length)
  for(let i=0;i<indices.length;i++)values[i]=indices[i]
  return super.setIndex(new Three.BufferAttribute(values,1))
 }
 computeVertexNormals(){
  const p=this.attributes.position,old=this.attributes.normal
  const index=this.index
  if((index&&(index.itemSize!==1||index.normalized||index.count%3||
      !(index.array instanceof Uint16Array||index.array instanceof Uint32Array)))||
     !p||p.count<128||(!index&&p.count%3)||p.itemSize!==3||p.normalized||
     p.isInterleavedBufferAttribute||!(p.array instanceof Float32Array)||
     (old&&(old.count!==p.count||old.itemSize!==3||old.normalized||
     old.isInterleavedBufferAttribute||!(old.array instanceof Float32Array))))return super.computeVertexNormals()
  // A non-indexed triangle shares one face normal. Match the float store
  // before normalization so baked lighting has the same inputs as three.
  const a=p.array,normal=old||new Three.BufferAttribute(new Float32Array(a.length),3),out=normal.array
  if(!old)this.setAttribute('normal',normal)
  if(index){
   // One float store per face, including a shared vertex. Match Three's
   // order of accumulation and normalization for sloping terrain.
   const ids=index.array
   if(old)out.fill(0)
   for(let i=0;i<ids.length;i+=3){
    const b=3*ids[i+1],c=3*ids[i+2],d=3*ids[i]
    const x=a[c]-a[b],y=a[c+1]-a[b+1],z=a[c+2]-a[b+2]
    const u=a[d]-a[b],v=a[d+1]-a[b+1],w=a[d+2]-a[b+2]
    const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u
    out[d]+=nx;out[d+1]+=ny;out[d+2]+=nz
    if(b!==d){out[b]+=nx;out[b+1]+=ny;out[b+2]+=nz}
    if(c!==b&&c!==d){out[c]+=nx;out[c+1]+=ny;out[c+2]+=nz}
   }
   for(let i=0;i<out.length;i+=3){
    const x=out[i],y=out[i+1],z=out[i+2]
    const inv=1/(Math.sqrt(x*x+y*y+z*z)||1)
    out[i]=x*inv;out[i+1]=y*inv;out[i+2]=z*inv
   }
   normal.needsUpdate=true
   return
  }
  for(let i=0;i<a.length;i+=9){
   const x=a[i+6]-a[i+3],y=a[i+7]-a[i+4],z=a[i+8]-a[i+5]
   const u=a[i]-a[i+3],v=a[i+1]-a[i+4],w=a[i+2]-a[i+5]
   const nx=Math.fround(y*w-z*v),ny=Math.fround(z*u-x*w),nz=Math.fround(x*v-y*u)
   const inv=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1)
   out[i]=out[i+3]=out[i+6]=nx*inv
   out[i+1]=out[i+4]=out[i+7]=ny*inv
   out[i+2]=out[i+5]=out[i+8]=nz*inv
  }
  normal.needsUpdate=true
 }
 computeBoundingSphere(){
  const p=this.attributes.position
  if(!p||p.count<128||p.itemSize!==3||p.normalized||p.isInterleavedBufferAttribute||
     this.morphAttributes.position||!(p.array instanceof Float32Array))return super.computeBoundingSphere()
  const a=p.array,n=p.count*3
  let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity
  for(let i=0;i<n;i+=3){
   const x=a[i],y=a[i+1],z=a[i+2]
   if(x<x0)x0=x;if(y<y0)y0=y;if(z<z0)z0=z
   if(x>x1)x1=x;if(y>y1)y1=y;if(z>z1)z1=z
  }
  const x=(x0+x1)*.5,y=(y0+y1)*.5,z=(z0+z1)*.5
  let r2=0
  for(let i=0;i<n;i+=3){
   const u=x-a[i],v=y-a[i+1],w=z-a[i+2]
   r2=Math.max(r2,u*u+v*v+w*w)
  }
  if(!Number.isFinite(r2))return super.computeBoundingSphere()
  const sphere=this.boundingSphere??=new Three.Sphere()
  sphere.center.set(x,y,z);sphere.radius=Math.sqrt(r2)
 }
}
