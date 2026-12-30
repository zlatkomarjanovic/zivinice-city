// The lossless container of mesh-pack.mjs. unpackBytes() gives back the original file byte
// for byte. It has to stay one closed function without imports: mesh-pack.js sends its text
// to a worker, so no extra file and no change in the build scripts is needed.
//
// File: 'ZVP1', u32 length of the JSON head, head {n,parts}, blocks in the order of the parts.
// A part is one of
//   {k:'raw',n}                n bytes as they are
//   {k:'planes',c,n}           n rows with columns of c[i] bytes: each column as difference to
//                              the row before (small columns signed), the bytes in planes
//   {k:'same',c,n,u}           the same for u different rows, before them for each of n rows
//                              how far back its row was first seen (0: a new one)
//   {k:'grid',w,h,n,left}      n bytes of four channel pictures w x h, each value as difference
//                              to a guess from its neighbours (median edge detector, as in
//                              LOCO-I). left: the file itself held differences to the left
//   {k:'b64',of}               the base64 text of another part
//   {k:'numbers',n,t,s,m}      JSON text: m bytes of text with \x01 for every number, n counts
//                              of decimals, n whole numbers as difference to the one s before
export function unpackBytes(input){
 const src=new Uint8Array(input)
 if(src[0]!==90||src[1]!==86||src[2]!==80||src[3]!==49)return input
 const size=new DataView(input).getUint32(4,true),head=JSON.parse(new TextDecoder().decode(src.subarray(8,8+size)))
 const out=new Uint8Array(head.n),POW=[1e-6,1e-5,1e-4,1e-3,1e-2,1e-1,1,10,100,1e3,1e4,1e5,1e6]
 let from=8+size
 const length=p=>p.k==='planes'||p.k==='same'?p.n*p.c.reduce((a,b)=>a+b,0):p.k==='b64'?Math.ceil(length(p.of)/3)*4:p.k==='numbers'?p.t:p.n
 function rows(c,n,dst,at){
  const row=c.reduce((a,b)=>a+b,0);let col=at
  for(const w of c){
   const a=from,b=a+n,d=b+n,e=d+n;let last=0,q=col
   if(w===1)for(let k=0;k<n;k++,q+=row){const z=src[a+k];last=last+(z>>>1^-(z&1))|0;dst[q]=last}
   else if(w===2)for(let k=0;k<n;k++,q+=row){const z=src[a+k]|src[b+k]<<8;last=last+(z>>>1^-(z&1))|0;dst[q]=last;dst[q+1]=last>>8}
   else for(let k=0;k<n;k++,q+=row){const z=src[a+k]|src[b+k]<<8|src[d+k]<<16|src[e+k]<<24;last=last+(z>>>1^-(z&1))|0;dst[q]=last;dst[q+1]=last>>8;dst[q+2]=last>>16;dst[q+3]=last>>24}
   from+=w*n;col+=w
  }
 }
 function put(p,dst,at){
  if(p.k==='raw'){dst.set(src.subarray(from,from+p.n),at);from+=p.n;return}
  if(p.k==='planes')return rows(p.c,p.n,dst,at)
  if(p.k==='same'){
   const n=p.n,row=p.c.reduce((a,b)=>a+b,0),a=from,b=a+n,d=b+n,e=d+n,own=new Uint8Array(p.u*row);from+=4*n;rows(p.c,p.u,own,0)
   let top=0
   for(let k=0,q=at;k<n;k++){
    const back=src[a+k]|src[b+k]<<8|src[d+k]<<16|src[e+k]<<24;let r=(top-back)*row;if(!back)top++
    for(let i=0;i<row;i++)dst[q++]=own[r++]
   }
   return
  }
  if(p.k==='grid'){
   const {w,h,left}=p,area=w*h,n=p.n/4,px=new Uint8Array(area)
   for(let c=0;c<4;c++)for(let o=0;o<n;o+=area){
    const base=from+c*n+o;let q=at+o*4+c
    for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++,q+=4){
     let g=0
     if(x){const a=px[i-1];if(y){const u=px[i-w],d=px[i-w-1],lo=a<u?a:u,hi=a<u?u:a;g=d>=hi?lo:d<=lo?hi:a+u-d}else g=a}else if(y)g=px[i-w]
     const v=px[i]=src[base+i]+g
     dst[q]=left&&x?v-px[i-1]:v
    }
   }
   from+=p.n;return
  }
  if(p.k==='b64'){
   const n=length(p.of),raw=new Uint8Array(n);put(p.of,raw,0)
   const abc=new TextEncoder().encode('ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/');let q=at,k=0
   for(;k+2<n;k+=3){const v=raw[k]<<16|raw[k+1]<<8|raw[k+2];dst[q++]=abc[v>>18];dst[q++]=abc[v>>12&63];dst[q++]=abc[v>>6&63];dst[q++]=abc[v&63]}
   if(k<n){const two=k+1<n,v=raw[k]<<16|(two?raw[k+1]<<8:0);dst[q++]=abc[v>>18];dst[q++]=abc[v>>12&63];dst[q++]=two?abc[v>>6&63]:61;dst[q++]=61}
   return
  }
  if(p.k==='numbers'){
   const {n,s,m}=p,text=from,dec=from+m,a=dec+n,b=a+n,d=b+n,e=d+n,val=new Int32Array(n),digit=new Uint8Array(12);let q=at,k=0
   for(let i=0;i<m;i++){
    const ch=src[text+i];if(ch!==1){dst[q++]=ch;continue}
    const z=src[a+k]|src[b+k]<<8|src[d+k]<<16|src[e+k]<<24,t=src[dec+k]
    const v=val[k]=(z>>>1^-(z&1))+(k>=s?Math.round(val[k-s]*POW[6+t-src[dec+k-s]]):0)|0;k++
    let r=v<0?-v:v,c=0;if(v<0)dst[q++]=45
    do{digit[c++]=48+r%10;r=r/10|0}while(r||c<=t)
    while(c){if(c===t)dst[q++]=46;dst[q++]=digit[--c]}
   }
   from+=m+5*n;return
  }
  throw Error('Unknown part '+p.k)
 }
 let at=0
 for(const p of head.parts){put(p,out,at);at+=length(p)}
 if(at!==head.n||from!==src.length)throw Error('Damaged pack')
 return out.buffer
}
