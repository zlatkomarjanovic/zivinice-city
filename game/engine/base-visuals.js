// The streamed renderer needs original positions for clipping, ray tests, roads and
// object identity. Only a reader or the classic renderer needs these visual arrays.
// Keep attributes enumerable for three.js copies, road cutting and export.
function attribute(g,key,defer,make){
 if(!defer){g.setAttribute(key,make());return}
 const save=value=>Object.defineProperty(g.attributes,key,{value,enumerable:true,writable:true,configurable:true})
 Object.defineProperty(g.attributes,key,{enumerable:true,configurable:true,
  get(){const result=make();save(result);return result},set:save})
}

// Base files contain unindexed triangle soup. Match Three's float32 cross
// product and normalize once per triangle before any road or facade cuts.
function faceNormals(T,p){
 const normals=new Float32Array(p.length)
 for(let i=0;i<p.length;i+=9){
  const x=p[i+6]-p[i+3],y=p[i+7]-p[i+4],z=p[i+8]-p[i+5]
  const a=p[i]-p[i+3],b=p[i+1]-p[i+4],c=p[i+2]-p[i+5]
  const u=Math.fround(y*c-z*b),v=Math.fround(z*a-x*c),w=Math.fround(x*b-y*a)
  const s=1/(Math.sqrt(u*u+v*v+w*w)||1)
  normals[i]=normals[i+3]=normals[i+6]=u*s
  normals[i+1]=normals[i+4]=normals[i+7]=v*s
  normals[i+2]=normals[i+5]=normals[i+8]=w*s
 }
 return new T.BufferAttribute(normals,3)
}
export function baseNormals(T,g,defer){
 const original=g.attributes.position
 attribute(g,'normal',defer,()=>faceNormals(T,original.array))
}

// Input is always a packed, unnormalized XYZ array with no morph targets.
export function baseSphere(T,g){
 const p=g.attributes.position.array
 let x=Infinity,y=Infinity,z=Infinity,X=-Infinity,Y=-Infinity,Z=-Infinity
 for(let i=0;i<p.length;i+=3){
  const a=p[i],b=p[i+1],c=p[i+2]
  x=Math.min(x,a);X=Math.max(X,a)
  y=Math.min(y,b);Y=Math.max(Y,b)
  z=Math.min(z,c);Z=Math.max(Z,c)
 }
 const bounds=g.boundingSphere=new T.Sphere()
 if(!p.length){bounds.radius=0;return}
 x=(x+X)*.5;y=(y+Y)*.5;z=(z+Z)*.5
 bounds.center.set(x,y,z)
 let rr=0
 for(let i=0;i<p.length;i+=3){
  const a=x-p[i],b=y-p[i+1],c=z-p[i+2]
  rr=Math.max(rr,a*a+b*b+c*c)
 }
 bounds.radius=Math.sqrt(rr)
}

export function baseColour(T,g,material,ground,defer){
 const pos=g.attributes.position.array,count=pos.length/3,neutral=!!material.aoMap
 const clamp=T.MathUtils.clamp
 if(material.vertexColors)attribute(g,'color',defer,()=>{
  const tones=new Uint8Array(count*3)
  for(let i=0;i<count;i++){
   const ix=3*i,a=pos[ix],b=pos[ix+2],h=neutral?0:pos[ix+1]-ground(a,b)
   const v=.5+.25*Math.sin(.14*a+.23*b)+.25*Math.cos(.301*a-.07*b)
   const gain=neutral ? .79+.21*v:clamp(.62+.43*h,.56,1)*(.89+.11*v)
   tones[ix]=Math.round(255*gain);tones[ix+1]=Math.round(255*gain);tones[ix+2]=Math.round(255*(.07+.93*gain))
  }
  return new T.BufferAttribute(tones,3,true)
 })
 if(neutral)attribute(g,'uv1',defer,()=>{
  const uv2=new Float32Array(count*2)
  for(let i=0;i<count;i++){
   uv2[i*2]=(1344+1.45*pos[i*3])/2048
   uv2[i*2+1]=1-(1640+1.45*pos[i*3+2])/2048
  }
  return new T.BufferAttribute(uv2,2)
 })
}
