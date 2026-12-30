// The tiling noise behind all weathering of surface.js. Pure code without any
// dependency, so it runs in the page, in a worker or offline and always gives
// the same bytes. One 2D array texture (one sampler) with three layers:
//   0 weather  r clouds, g vertical streaks, b fine grain, a blotches
//   1 mineral  rg normal of sand and plaster grain, b its height, a crack lines
//   2 worked   rg normal of brushing and wood pores, b scratches, a smudges
// The channels of layer 0 are equalised: a threshold of .7 always selects 30
// percent of the area, so wear strengths in the material table mean coverage.
function random(seed){let s=seed>>>0||1;return ()=>{s=(s+0x6d2b79f5)>>>0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}

// Adds one periodic octave with fx by fy lattice cells. Quintic weights keep
// the second derivative smooth, otherwise normals show the lattice.
function octave(out,n,fx,fy,gain,seed){
 const rnd=random(seed),grid=new Float32Array(fx*fy);for(let i=0;i<grid.length;i++)grid[i]=rnd()-.5
 const ix=new Int32Array(n),jx=new Int32Array(n),wx=new Float32Array(n)
 for(let x=0;x<n;x++){const u=(x+.5)*fx/n-.5,i=Math.floor(u),f=u-i;ix[x]=(i+fx)%fx;jx[x]=(i+1)%fx;wx[x]=f*f*f*(f*(f*6-15)+10)}
 for(let y=0;y<n;y++){
  const v=(y+.5)*fy/n-.5,j=Math.floor(v),f=v-j,w=f*f*f*(f*(f*6-15)+10),a=((j+fy)%fy)*fx,b=((j+1)%fy)*fx
  for(let x=0,o=y*n;x<n;x++,o++){
   const p=grid[a+ix[x]],q=grid[b+ix[x]],s=p+(grid[a+jx[x]]-p)*wx[x],t=q+(grid[b+jx[x]]-q)*wx[x]
   out[o]+=(s+(t-s)*w)*gain
  }
 }
}
function sum(n,list){const out=new Float32Array(n*n);for(const [fx,fy,gain,seed] of list)octave(out,n,Math.min(fx,n),Math.min(fy,n),gain,seed);return out}
// Replaces values by their rank, 0 to 255.
function equalise(f){
 const n=f.length;let lo=Infinity,hi=-Infinity;for(let i=0;i<n;i++){const v=f[i];if(v<lo)lo=v;if(v>hi)hi=v}
 const bins=new Uint32Array(4096),rank=new Uint8Array(4096),out=new Uint8Array(n),k=4095/(hi-lo||1);let c=0
 for(let i=0;i<n;i++)bins[(f[i]-lo)*k|0]++
 for(let i=0;i<4096;i++){rank[i]=Math.round((c+bins[i]/2)/n*255);c+=bins[i]}
 for(let i=0;i<n;i++)out[i]=rank[(f[i]-lo)*k|0]
 return out
}
// Distance in texels to the borders of a periodic Voronoi pattern. Some borders
// are missing, so the lines read as cracks and not as a net. Worked out on every
// second texel, because distances interpolate well and this is the slowest part.
function cracks(n,cells,seed,keep,warp){
 const rnd=random(seed),N=cells*cells,px=new Float32Array(N),py=new Float32Array(N),h=n/2,s=h/cells,open=new Uint8Array(N*N)
 for(let i=0;i<N;i++){px[i]=.12+.76*rnd();py[i]=.12+.76*rnd()}
 for(let i=0;i<N;i++)for(let j=0;j<i;j++)open[i*N+j]=open[j*N+i]=rnd()<keep?1:0
 const half=new Float32Array(h*h),wrap=v=>v<0?v+cells:v>=cells?v-cells:v
 for(let y=0;y<h;y++)for(let x=0;x<h;x++){
  const o=2*y*n+2*x,X=(x+warp[o]*15)/s,Y=(y+warp[(o+n*131+77)%(n*n)]*15)/s,cx=Math.floor(X),cy=Math.floor(Y)
  let best=9,bi=0,bx=0,by=0,ox=0,oy=0
  for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){
   const k=wrap(wrap(cy+j))*cells+wrap(wrap(cx+i)),dx=cx+i+px[k]-X,dy=cy+j+py[k]-Y,d=dx*dx+dy*dy
   if(d<best){best=d;bi=k;bx=dx;by=dy;ox=i;oy=j}
  }
  let edge=9
  for(let j=oy-2;j<oy+3;j++)for(let i=ox-2;i<ox+3;i++){
   const k=wrap(wrap(cy+j))*cells+wrap(wrap(cx+i));if(k===bi||!open[bi*N+k])continue
   const dx=cx+i+px[k]-X,dy=cy+j+py[k]-Y,ex=dx-bx,ey=dy-by,l=ex*ex+ey*ey;if(l<1e-9)continue
   const e=((bx+dx)*ex+(by+dy)*ey)*.5/Math.sqrt(l);if(e<edge)edge=e
  }
  half[y*h+x]=edge*s*2
 }
 const out=new Float32Array(n*n)
 for(let y=0;y<n;y++){const a=(y>>1)*h,b=((y+1>>1)%h)*h;for(let x=0;x<n;x++){const p=x>>1,q=(x+1>>1)%h;out[y*n+x]=(half[a+p]+half[a+q]+half[b+p]+half[b+q])*.25}}
 return out
}
function slope(h,n,k,out,o){
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=y*n+x,l=y*n+(x+n-1)%n,r=y*n+(x+1)%n,u=((y+n-1)%n)*n+x,d=((y+1)%n)*n+x
  // Rows run downwards, so the green axis points up like in OpenGL maps.
  const nx=(h[l]-h[r])*k,ny=(h[d]-h[u])*k,z=127.5/Math.sqrt(1+nx*nx+ny*ny)
  out[o+i*4]=nx*z+128|0;out[o+i*4+1]=ny*z+128|0
 }
}
export function noisePixels(n=512){
 const out=new Uint8Array(n*n*4*3),L=n*n*4
 const cloud=sum(n,[[3,3,1,11],[6,6,.6,12],[12,12,.36,13],[24,24,.2,14],[48,48,.11,15],[96,96,.06,16]])
 const streak=sum(n,[[40,2,1,21],[9,2,.7,22],[96,5,.55,23],[190,12,.25,24]])
 const fine=sum(n,[[24,24,1,31],[56,56,.7,32],[120,120,.55,33],[250,250,.4,34]])
 const warp=sum(n,[[9,9,1,41],[27,27,.4,42]])
 const blob=sum(n,[[7,7,1,43],[17,17,.75,44],[41,41,.4,45],[90,90,.2,46]])
 ;[cloud,streak,fine,blob].forEach((f,c)=>{const e=equalise(f);for(let i=0;i<n*n;i++)out[i*4+c]=e[i]})
 const grain=sum(n,[[60,60,.55,51],[128,128,.8,52],[230,230,1,53],[n,n,.5,54]])
 slope(grain,n,1.5,out,L);const ge=equalise(grain)
 const big=cracks(n,4,61,.55,warp),net=cracks(n,13,62,.62,warp),veil=sum(n,[[4,4,1,63],[8,8,.5,64]])
 for(let i=0;i<n*n;i++){
  out[L+i*4+2]=ge[i]
  // Long cracks everywhere, the fine net only where the ground has failed.
  const d=Math.min(big[i],veil[i]>.22?net[i]+Math.max(0,.36-veil[i])*22:9)
  out[L+i*4+3]=Math.round(255*Math.max(0,1-d/5))
 }
 const brush=sum(n,[[5,250,1,71],[11,n,.8,72],[2,120,.5,73],[60,n,.25,74]]),scratch=sum(n,[[3,n,1,75],[7,380,.7,76]])
 const smear=sum(n,[[14,5,1,81],[30,9,.6,82],[150,60,.35,83],[8,8,.8,84]])
 slope(brush,n,.8,out,2*L);const se=equalise(scratch),sm=equalise(smear)
 for(let i=0;i<n*n;i++){out[2*L+i*4+2]=se[i];out[2*L+i*4+3]=sm[i]}
 return {size:n,layers:3,data:out}
}
export function noiseTexture(T,pixels=noisePixels()){
 const t=new T.DataArrayTexture(pixels.data,pixels.size,pixels.size,pixels.layers)
 t.format=T.RGBAFormat;t.type=T.UnsignedByteType;t.wrapS=t.wrapT=T.RepeatWrapping
 t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4
 t.name='surface weather';t.needsUpdate=true
 return t
}
