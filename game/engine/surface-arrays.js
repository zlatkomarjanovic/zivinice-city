// Array textures for surface.js from texpack files, and the way out for graphics
// without BPTC and RGTC: the same blocks decoded to RGBA8 at 512 px.
// texpack writes BC7 blocks of mode 6 only, so the decoder stays small.
const W4=[0,4,9,13,17,21,26,30,34,38,43,47,51,55,60,64]
export function decodeBC7(src,w,h,out=new Uint8Array(w*h*4)){
 const bw=Math.max(1,w+3>>2),bh=Math.max(1,h+3>>2)
 const dest=new DataView(out.buffer,out.byteOffset,out.byteLength)
 for(let b=0;b<bw*bh;b++){
  const o=b*16;if((src[o]&127)!==64)throw Error('BC7 block is not mode 6')
  // Mode 6 endpoints start at bit 7. Each shares one low bit across RGBA.
  // Interpolate two channels per word. Even 255 * 64 + 32 fits in 16 bits.
  const p=src[o+7]>>7,q=src[o+8]&1
  const r0=((src[o]>>6|src[o+1]<<2)&254)|p,r1=((src[o+1]>>5|src[o+2]<<3)&254)|q
  const g0=((src[o+2]>>4|src[o+3]<<4)&254)|p,g1=((src[o+3]>>3|src[o+4]<<5)&254)|q
  const b0=((src[o+4]>>2|src[o+5]<<6)&254)|p,b1=((src[o+5]>>1|src[o+6]<<7)&254)|q
  const a0=(src[o+6]&254)|p,a1=(src[o+7]<<1&254)|q
  const rb=r0|(b0<<16),ga=g0|(a0<<16),dr=(r1|(b1<<16))-rb,dg=(g1|(a1<<16))-ga
  const red=(rb<<6)+0x200020,green=(ga<<6)+0x200020
  const x0=(b%bw)*4,y0=(b/bw|0)*4
  const cols=Math.min(4,w-x0),rows=Math.min(4,h-y0)
  for(let y=0;y<rows;y++){
   const i=((y+y0)*w+x0)*4,j=o+8+y*2
   // The anchor index uses just three bits after q.
   let indices=src[j]|src[j+1]<<8
   if(!y)indices=(indices&0xfff0)|(indices>>1&7)
   for(let x=0;x<cols;x++,indices>>>=4){
    const v=W4[indices&15]
    dest.setUint32(i+4*x,((red+dr*v)>>>6&0xff00ff)|((green+dg*v)<<2&0xff00ff00),true)
   }
  }
 }
 return out
}
// BC5 to RGBA8: x, y, 0, 255.
export function decodeBC5(src,w,h,out=new Uint8Array(w*h*4)){
 const bw=Math.max(1,w+3>>2),bh=Math.max(1,h+3>>2),r=new Uint8Array(16)
 const dest=new DataView(out.buffer,out.byteOffset,out.byteLength)
 for(let b=0;b<bw*bh;b++){
  const base=b*16
  for(let c=0;c<16;c+=8){
   const a=src[base+c],z=src[base+c+1];r[c]=a;r[c+1]=z
   if(a>z)for(let k=1;k<7;k++)r[c+k+1]=((7-k)*a+k*z)/7
   else{for(let k=1;k<5;k++)r[c+k+1]=((5-k)*a+k*z)/5;r[c+6]=0;r[c+7]=255}
  }
  // Each channel packs two rows into 24 bits. Read the two channels
  // together and write RGBA once, including unaligned staging buffers.
  const x0=(b%bw)*4,y0=(b/bw|0)*4
  const cols=Math.min(4,w-x0),rows=Math.min(4,h-y0)
  for(let y=0;y<rows;y++){
   const j=base+2+(y>>1)*3+(y&1),shift=(y&1)*4
   let red=(src[j]|src[j+1]<<8)>>>shift,green=(src[j+8]|src[j+9]<<8)>>>shift
   const i=((y0+y)*w+x0)*4
   for(let x=0;x<cols;x++,red>>>=3,green>>>=3){
    dest.setUint32(i+x*4,0xff000000|r[red&7]|r[8+(green&7)]<<8,true)
   }
  }
 }
 return out
}
export function supports(renderer){return renderer.extensions.has('EXT_texture_compression_bptc')&&renderer.extensions.has('EXT_texture_compression_rgtc')}
const bytes=(w,h)=>Math.max(1,w+3>>2)*Math.max(1,h+3>>2)*16
function finish(T,t,name,aniso){
 t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter
 t.generateMipmaps=false;t.anisotropy=aniso;t.name=name;t.needsUpdate=true;return t
}
// levels: [{w,h,layers:[Uint8Array]}] of one map, from large to small.
export function arrayTexture(T,levels,{kind,compressed=true,srgb=false,name='',aniso=8}){
 const n=levels[0].layers.length,join=parts=>{const o=new Uint8Array(parts.length*parts[0].length);parts.forEach((p,k)=>o.set(p,k*p.length));return o}
 if(!compressed){
  const from=levels.length>8?levels.slice(levels.findIndex(l=>l.w<=512)):levels,decode=kind==='bc7'?decodeBC7:decodeBC5
  // three takes no mip chain for plain arrays, the driver makes one.
  const {w,h,layers}=from[0],stride=w*h*4,data=new Uint8Array(n*stride)
  layers.forEach((src,i)=>decode(src,w,h,data.subarray(i*stride,(i+1)*stride)))
  const t=new T.DataArrayTexture(data,w,h,n)
  t.format=T.RGBAFormat;t.type=T.UnsignedByteType;t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace
  finish(T,t,name,aniso);t.generateMipmaps=true;return t
 }
 const t=new T.CompressedArrayTexture(levels.map(l=>({data:join(l.layers),width:l.w,height:l.h})),levels[0].w,levels[0].h,n,kind==='bc7'?T.RGBA_BPTC_Format:T.RED_GREEN_RGTC2_Format)
 t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace
 return finish(T,t,name,aniso)
}
// files: Uint8Array per layer as written by "texpack material".
export function materialArrays(T,files,size,compressed=true){
 const albedo=[],normal=[],surface=[]
 let at=0
 for(let w=size;w>=4;w>>=1){
  const s=Math.max(2,w>>1),a=bytes(w,w),c=bytes(s,s),cut=(o,n)=>files.map(f=>f.subarray(o,o+n))
  albedo.push({w,h:w,layers:cut(at,a)});normal.push({w,h:w,layers:cut(at+a,a)});surface.push({w:s,h:s,layers:cut(at+a*2,c)});at+=a*2+c
 }
 const o={compressed}
 return {albedo:arrayTexture(T,albedo,{...o,kind:'bc7',srgb:true,name:'surface albedo'}),normal:arrayTexture(T,normal,{...o,kind:'bc5',name:'surface normal'}),
  surface:arrayTexture(T,surface,{...o,kind:'bc5',name:'surface roughness',aniso:4})}
}
// rooms.bin: every picture as written by "texpack image" one after the other.
// meta: rooms.json {size,rooms:[{id,w,h,z,use}]}.
export function roomSet(T,data,meta,compressed=true){
 const n=meta.rooms.length,each=data.length/n,levels=[];let at=0
 for(let w=meta.size;w>=4;w>>=1){const b=bytes(w,w);levels.push({w,h:w,layers:Array.from({length:n},(_,k)=>data.subarray(k*each+at,k*each+at+b))});at+=b}
 const texture=arrayTexture(T,levels,{kind:'bc7',srgb:true,compressed,name:'rooms',aniso:1})
 texture.wrapS=texture.wrapT=T.ClampToEdgeWrapping
 return {texture,rooms:meta.rooms}
}
