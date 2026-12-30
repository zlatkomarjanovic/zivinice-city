import {cuts} from './kerb-data.js'

// Keep draw ranges and indices of every unaffected face. Rebuild the
// few simplified kerb triangles which ran back across the asphalt.
// Called between decoding and culling for a single known survey only.
export function trimPaving(tile){
 if(tile.level!==1)return 0
 const plan=cuts[tile.i+','+tile.j]
 if(!plan)return 0
 const src=new Uint16Array(tile.vertex),old=tile.wide?new Uint32Array(tile.index):new Uint16Array(tile.index)
 const srcUV=new Float32Array(tile.vertex),bytes=new Uint8Array(tile.vertex)
 let add=0
 for(const r of plan){
  if(src[old[r[0]]*12+3]!==445)return 0
  for(let i=1;i<r.length;i+=2)if(r[i]<0||r[i+1]<0||r[i]+r[i+1]>65536)return 0
  add+=(r.length-1)/2
 }
 const n=tile.verts+add,buffer=new ArrayBuffer(n*24)
 const dst=new Uint16Array(buffer),uv=new Float32Array(buffer),rgba=new Uint8Array(buffer)
 dst.set(src)
 const wide=n>=65535||tile.wide
 const indices=new (wide?Uint32Array:Uint16Array)(old.length+add-3*plan.length)
 const changes=new Map(plan.map(r=>[r[0],r]))
 let v=tile.verts,k=0
 for(let j=0;j<tile.part.length;j+=2){
  const start=tile.part[j],end=start+tile.part[j+1]
  tile.part[j]=k
  for(let i=start;i<end;i+=3){
   const r=changes.get(i),a=old[i],b=old[i+1],c=old[i+2]
   if(!r){indices[k++]=a;indices[k++]=b;indices[k++]=c;continue}
   for(let t=1;t<r.length;t+=2){
    const u=r[t]/65535,w=r[t+1]/65535,h=1-u-w
    const interp=(data,stride,offset)=>data[a*stride+offset]*u+data[b*stride+offset]*w+data[c*stride+offset]*h
    const pivot=u>w&&u>h?a:w>h?b:c
    for(let j=0;j<3;j++)dst[12*v+j]=Math.round(interp(src,12,j))
    for(let j=3;j<6;j++)dst[12*v+j]=src[12*pivot+j]
    for(let j=3;j<5;j++)uv[6*v+j]=interp(srcUV,6,j)
    for(let j=20;j<24;j++)rgba[24*v+j]=Math.round(interp(bytes,24,j))
    indices[k++]=v++
   }
  }
  tile.part[j+1]=k-tile.part[j]
 }
 tile.index=indices.buffer;tile.wide=wide;tile.vertex=buffer;tile.verts=v;tile.tris=k/3
 return plan.length
}
