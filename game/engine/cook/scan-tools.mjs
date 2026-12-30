// What pbr-fetch.mjs and materials.mjs both do to a scan. 8 bit sRGB in, 8 bit out.
export const linear=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4
export const encode=v=>v<=.0031308?Math.max(v,0)*12.92:1.055*v**(1/2.4)-.055
export const LIN=Float32Array.from({length:256},(_,i)=>linear(i/255))
export const luminance=c=>.2126*c[0]+.7152*c[1]+.0722*c[2]

// Chips of paint repeat with every tile. Covers them in the colour of the paint
// around them; their edges stay in the normal map, like a coat over old damage.
export function heal(col,rough){
 const n=col.length/3,l=new Float32Array(n);let m=0
 for(let i=0;i<n;i++){l[i]=.2126*LIN[col[i*3]]+.7152*LIN[col[i*3+1]]+.0722*LIN[col[i*3+2]];m+=l[i]/n}
 let k=0,r=0;const paint=[0,0,0]
 for(let i=0;i<n;i++)if(l[i]>m*.88){k++;for(let c=0;c<3;c++)paint[c]+=LIN[col[i*3+c]];if(rough)r+=rough[i]}
 for(let c=0;c<3;c++)paint[c]/=k
 r/=k
 for(let i=0;i<n;i++){
  const w=Math.min(1,Math.max(0,(m*.98-l[i])/(m*.1)));if(!w)continue
  for(let c=0;c<3;c++)col[i*3+c]=Math.round(255*encode(LIN[col[i*3+c]]*(1-w)+paint[c]*.97*w))
  if(rough)rough[i]=Math.round(rough[i]*(1-w)+r*w)
 }
}
