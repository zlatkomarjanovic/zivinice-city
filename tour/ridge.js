// Project the outer Copernicus grid into three angular bands. Foreground
// streets, trees and buildings still occlude this sky at their actual depth.
function ridgeProfile(grid,x,y,z,width=1536){
 const {size,step,meters}=grid,mid=(size-1)*.5
 const out=new Uint8Array(width*3*2)
 for(let i=0;i<width;i++){
  const a=(i+.5)*Math.PI*2/width,dx=Math.cos(a),dz=Math.sin(a)
  const peaks=[-.29,-.29,-.29]
  for(let r=400;r<21000;r+=64){
   const X=x+dx*r,Z=z+dz*r
   if(Math.abs(X)<4200&&Math.abs(Z)<3240)continue
   const u=X/step+mid,v=Z/step+mid
   if(u<0||v<0||u>=size-1||v>=size-1)break
   const j=Math.floor(u),k=Math.floor(v),o=k*size+j,s=u-j,t=v-k
   const h=(meters[o]*(1-s)+meters[o+1]*s)*(1-t)+(meters[o+size]*(1-s)+meters[o+size+1]*s)*t
   const b=r<5700?0:r<8700?1:2
   peaks[b]=Math.max(peaks[b],(h-y)/r)
  }
  for(let j=0;j<3;j++){
   const q=Math.min(65535,Math.round((peaks[j]+.3)*65535))
   const o=2*(j*width+i)
   out[o]=q>>8;out[o+1]=q&255
  }
 }
 return out
}

function movingRidges(grid,uniforms,ground){
 let prev=null,X=Infinity,Y=Infinity,Z=Infinity,start=-1000
 const dem={...grid,meters:new Float32Array(grid.meters)}
 return (x,z,h)=>{
  const now=performance.now()
  let y=ground(x,z)+h
  if(Math.hypot(x+411.37,z+452.67)<57&&h>20&&h<43){
   x=-411.37;z=-452.67;y=38.314
  }
  const weight=Math.min(1,(now-start)/275)
  uniforms.ridgeMix.value=weight
  if(prev&&(weight<1||Math.hypot(x-X,z-Z)<76&&Math.abs(y-Y)<9))return
  const next=ridgeProfile(dem,x,y,z)
  const texture=uniforms.horizonDEM.value,bytes=texture.image.data
  if(!prev)prev=next
  for(let i=0;i<next.length;i+=2){
   bytes[2*i]=prev[i];bytes[2*i+1]=prev[i+1]
   bytes[2*i+2]=next[i];bytes[2*i+3]=next[i+1]
  }
  texture.needsUpdate=true
  prev=next;X=x;Z=z;Y=y;start=now;uniforms.ridgeMix.value=0
 }
}
if(typeof module!=='undefined')module.exports=ridgeProfile
