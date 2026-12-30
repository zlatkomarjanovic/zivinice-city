// Fill transparent RGB with neighbouring colours to keep atlas edges clean at a distance.
export function bleed(p,w,h){
 let open=false;for(let i=3;i<p.length;i+=4)if(p[i]<8){open=true;break}
 if(!open)return
 const d=new Float32Array(w*h*4)
 for(let i=0;i<d.length;i+=4){
  for(let c=0;c<3;c++)d[i+c]=p[i+c]*p[i+3]/255
  d[i+3]=p[i+3]/255
 }
 const levels=[{w,h,d}]
 for(let l=levels[0];l.w>1||l.h>1;){
  const W=Math.max(1,l.w>>1),H=Math.max(1,l.h>>1),d=new Float32Array(W*H*4)
  for(let y=0;y<l.h;y++)for(let x=0;x<l.w;x++){const o=(Math.min(H-1,y>>1)*W+Math.min(W-1,x>>1))*4,i=(y*l.w+x)*4;for(let c=0;c<4;c++)d[o+c]+=l.d[i+c]}
  for(let i=0;i<d.length;i+=4)if(d[i+3]>1)for(let c=0;c<4;c++)d[i+c]/=d[i+3]
  for(let i=3;i<d.length;i+=4)d[i]=Math.min(1,d[i])
  levels.push(l={w:W,h:H,d})
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=(y*w+x)*4;if(p[i+3]>=128)continue
  for(let k=1;k<levels.length;k++){const l=levels[k],o=(Math.min(l.h-1,y>>k)*l.w+Math.min(l.w-1,x>>k))*4;if(l.d[o+3]>.02){for(let c=0;c<3;c++)p[i+c]=Math.min(255,Math.round(l.d[o+c]/l.d[o+3]));break}}
 }
}
