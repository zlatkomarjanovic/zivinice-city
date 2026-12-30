// Bake each city's walking clip once. Native code interpolates by distance travelled.
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {createHash} from 'node:crypto'
export async function pedestrians(out){
 const people=JSON.parse(read('../Assets/Street/rigs.json'))
 const selected=[0,8,1,11,2,9,3,10,4,13,5,12,6,14,15,16,17,19,20,21,22,23,24,25]
 const atlas=createCanvas(4096,4096),ctx=atlas.getContext('2d')
 const chunks=[]
 for(let k=0;k<selected.length;k++){
  const rig=people[selected[k]],g=rig.lod1
  const get=(s,type)=>{const b=Buffer.from(s,'base64');return new type(b.buffer,b.byteOffset,b.length/type.BYTES_PER_ELEMENT)}
  const pos=get(g.p,Int16Array),norm=get(g.n,Int8Array),uv=get(g.uv,Uint16Array)
  const weights=get(g.weight,Uint8Array),ids=get(g.joint,Uint8Array),frames=get(rig.frames,Int16Array)
  const {count,start}=rig.clips.Walk,N=pos.length/3
  const col=k%5,row=Math.floor(k/5)
  const pic=await loadImage(Buffer.from(rig.atlas,'base64'))
  ctx.drawImage(pic,col*819+2,row*819+2,815,815)
  const head=Buffer.alloc(16)
  head.writeUInt32LE(N);head.writeUInt32LE(g.triangles*3,4);head.writeUInt32LE(count,8);head.writeFloatLE(rig.stride,12)
  chunks.push(head,Buffer.from(g.index,'base64'))
  const coords=new Float32Array(N*2)
  for(let i=0;i<N;i++){
   coords[i*2]=(col*819+2+815*uv[i*2]/65535)/4096
   coords[i*2+1]=(row*819+2+815*uv[i*2+1]/65535)/4096
  }
  chunks.push(Buffer.from(coords.buffer))
  const anim=new Int16Array(N*count*6)
  for(let f=0;f<count;f++)for(let i=0;i<N;i++){
   const v=i*3,q=i*4,base=6*(f*N+i)
   const sum=weights[q]+weights[q+1]+weights[q+2]+weights[q+3]||1
   for(let d=0;d<3;d++){
    let p=0,n=0
    const axis=(d+2)%3,dir=d===1?-1:1
    for(let j=q;j<q+4;j++){
     if(!weights[j])continue
     const a=12*((start+f)*rig.joints+ids[j])+axis*4,w=dir*weights[j]/(8191*sum)
     p+=w*((frames[a]*pos[v]+frames[a+1]*pos[v+1]+frames[a+2]*pos[v+2])/15000+frames[a+3])
     n+=w*(frames[a]*norm[v]+frames[a+1]*norm[v+1]+frames[a+2]*norm[v+2])/127
    }
    anim[base+d]=Math.round(10000*p)
    anim[base+3+d]=Math.round(30000*n)
   }
  }
  chunks.push(Buffer.from(anim.buffer))
 }
 const png=atlas.toBuffer('image/png'),tex='T_'+createHash('sha256').update(png).digest('hex').slice(0,16)
 write(out+tex+'.png',png)
 write(out+'Cast.bin',Buffer.concat(chunks))
 return tex
}
