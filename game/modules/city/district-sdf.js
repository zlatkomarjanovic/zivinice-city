// Half-metre texels. Negative inside, positive outside, saturated at 4 m.
export function signedField(blocks,excluded,n=1024,x0=-176,z0=-571){
 const bytes=new Uint8Array(n*n).fill(255)
 for(const [ring,id] of blocks){
  if(id===excluded||ring.length<3)continue
  let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity
  for(const [x,z] of ring){
   l=Math.min(l,x);r=Math.max(r,x);b=Math.min(b,z);t=Math.max(t,z)
  }
  const start=Math.max(0,Math.floor((l-x0-4)*2)),end=Math.min(n,(r-x0+4)*2)
  if(start>=end)continue
  for(let j=Math.max(0,Math.floor((b-z0-4)*2));j<Math.min(n,(t-z0+4)*2);j++){
   const z=z0+j*.5+.25
   for(let i=start;i<end;i++){
    const x=x0+i*.5+.25
    let inside=false,d2=16,a=ring[ring.length-1]
    for(const p of ring){
     const u=p[0]-a[0],v=p[1]-a[1],dx=x-a[0],dz=z-a[1]
     if((a[1]>z)!==(p[1]>z)&&dx<u*dz/v)inside=!inside
     const k=Math.max(0,Math.min(1,(dx*u+dz*v)/(u*u+v*v||1)))
     d2=Math.min(d2,(dx-u*k)**2+(dz-v*k)**2)
     a=p
    }
    const index=j*n+i
    bytes[index]=Math.min(bytes[index],Math.round(128+(inside?-31:31)*Math.sqrt(d2)))
   }
  }
 }
 return bytes
}
export function footprintTexture(T,blocks,excluded){
 const map=new T.DataTexture(signedField(blocks,excluded),1024,1024,T.RedFormat)
 map.minFilter=map.magFilter=T.LinearFilter
 map.needsUpdate=true
 return map
}
