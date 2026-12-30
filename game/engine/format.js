// Reference writer and reader of the tile container "ZVT1" (see ENGINE.md).
// Runs unchanged in Node, in the browser and in workers. The Rust packer must
// produce files this reader accepts; the worker uses decodeTile as is.
// Payload before gzip: u32 magic, u32 json length, json padded with spaces to 4
// bytes, then the binary sections at the offsets listed in json.sec.
export const MAGIC=0x3154565a
const zig=v=>(v<<1)^(v>>31),zag=v=>(v>>>1)^-(v&1)

// Planes: each component on its own, difference to the previous vertex, zigzag,
// then all low bytes, all second bytes and so on. wide is 2 or 4 bytes.
function plane(src,count,stride,at,wide,out,o){
 let last=0
 for(let k=0;k<count;k++){
  const v=src[k*stride+at]|0,d=wide===2?zig(((v-last)<<16)>>16)&0xffff:zig((v-last)|0)>>>0
  last=v
  for(let b=0;b<wide;b++)out[o+k+b*count]=d>>>(8*b)&255
 }
 return o+count*wide
}
function unplane(src,o,count,wide,dst,stride,at){
 let last=0
 if(wide===2)for(let k=0;k<count;k++){last=(last+zag(src[o+k]|src[o+count+k]<<8))&0xffff;dst[k*stride+at]=last}
 else for(let k=0;k<count;k++){last=(last+zag((src[o+k]|src[o+count+k]<<8|src[o+2*count+k]<<16|src[o+3*count+k]<<24)>>>0))|0;dst[k*stride+at]=last}
 return o+count*wide
}
// Octahedral normal, i16x2.
export function octEncode(x,y,z){
 const l=Math.abs(x)+Math.abs(y)+Math.abs(z)||1;let a=x/l,b=y/l
 if(z<0){const p=a;a=(1-Math.abs(b))*(p<0?-1:1);b=(1-Math.abs(p))*(b<0?-1:1)}
 return [Math.round(a*32767),Math.round(b*32767)]
}
export function octDecode(a,b){
 a/=32767;b/=32767;let z=1-Math.abs(a)-Math.abs(b);const t=Math.max(-z,0)
 a+=a>=0?-t:t;b+=b>=0?-t:t;const l=Math.hypot(a,b,z)||1;return [a/l,b/l,z/l]
}
// tile: {i,j,level,base,step,parts,sets?,extra?} with arrays
//   pos Uint16Array(3n), mat Uint16Array(n), nor Int16Array(2n) octahedral,
//   uv Float32Array(2n), col Uint8Array(4n), idx Uint32Array(m)
//   rows: Uint8Array of instance rows, addressed by sets[].off (bytes)
export function encodeTile(tile){
 const n=tile.mat.length,m=tile.idx.length,sec={},chunks=[];let at=0
 const add=(name,bytes)=>{const pad=(4-bytes.length%4)%4;sec[name]=[at,bytes.length];chunks.push(bytes,new Uint8Array(pad));at+=bytes.length+pad}
 let b=new Uint8Array(n*6),o=0;for(let c=0;c<3;c++)o=plane(tile.pos,n,3,c,2,b,o);add('pos',b)
 b=new Uint8Array(n*2);plane(tile.mat,n,1,0,2,b,0);add('mat',b)
 b=new Uint8Array(n*4);o=0;for(let c=0;c<2;c++)o=plane(tile.nor,n,2,c,2,b,o);add('nor',b)
 const bits=new Int32Array(tile.uv.buffer,tile.uv.byteOffset,n*2)
 b=new Uint8Array(n*8);o=0;for(let c=0;c<2;c++)o=plane(bits,n,2,c,4,b,o);add('uv',b)
 b=new Uint8Array(n*4);for(let c=0;c<4;c++)for(let k=0;k<n;k++)b[c*n+k]=tile.col[k*4+c];add('col',b)
 // Indices are stored against the running maximum, so fresh vertices cost a zero.
 const rel=new Int32Array(m);let top=0;for(let k=0;k<m;k++){rel[k]=top-tile.idx[k];if(tile.idx[k]>=top)top=tile.idx[k]+1}
 b=new Uint8Array(m*4);for(let k=0;k<m;k++){const v=zig(rel[k])>>>0;for(let q=0;q<4;q++)b[k+q*m]=v>>>(8*q)&255}add('idx',b)
 if(tile.rows)add('rows',tile.rows)
 const head={i:tile.i,j:tile.j,level:tile.level,base:tile.base,step:tile.step,verts:n,tris:m/3,parts:tile.parts,sets:tile.sets||[],sec,...tile.extra}
 let json=new TextEncoder().encode(JSON.stringify(head));const pad=(4-json.length%4)%4
 const out=new Uint8Array(8+json.length+pad+at),dv=new DataView(out.buffer)
 dv.setUint32(0,MAGIC,true);dv.setUint32(4,json.length+pad,true);out.fill(32,8,8+json.length+pad);out.set(json,8)
 o=8+json.length+pad;for(const c of chunks){out.set(c,o);o+=c.length}
 return out
}
// Returns GPU-ready buffers: vertex is interleaved, 24 bytes:
//   0 u16x4 position and material id, 8 i16x2 normal, 12 f32x2 uv, 20 u8x4 colour
export function decodeTile(buffer){
 const u8=new Uint8Array(buffer),dv=new DataView(buffer)
 if(dv.getUint32(0,true)!==MAGIC)throw Error('Not a ZVT1 tile')
 const len=dv.getUint32(4,true),head=JSON.parse(new TextDecoder().decode(u8.subarray(8,8+len))),base=8+len,n=head.verts,m=head.tris*3
 const vertex=new ArrayBuffer(n*24),a16=new Uint16Array(vertex),i16=new Int16Array(vertex),i32=new Int32Array(vertex),c8=new Uint8Array(vertex)
 const s=name=>base+head.sec[name][0]
 let o=s('pos');for(let c=0;c<3;c++)o=unplane(u8,o,n,2,a16,12,c)
 unplane(u8,s('mat'),n,2,a16,12,3)
 o=s('nor');for(let c=0;c<2;c++)o=unplane(u8,o,n,2,i16,12,4+c)
 o=s('uv');for(let c=0;c<2;c++)o=unplane(u8,o,n,4,i32,6,3+c)
 o=s('col');for(let c=0;c<4;c++)for(let k=0;k<n;k++)c8[k*24+20+c]=u8[o++]
 const index=n<=65536?new Uint16Array(m):new Uint32Array(m);o=s('idx');let top=0
 for(let k=0;k<m;k++){const v=top-zag((u8[o+k]|u8[o+m+k]<<8|u8[o+2*m+k]<<16|u8[o+3*m+k]<<24)>>>0);index[k]=v;if(v>=top)top=v+1}
 const rows=head.sec.rows?buffer.slice(s('rows'),s('rows')+head.sec.rows[1]):null
 return {head,vertex,index:index.buffer,wide:n>65536,rows}
}

// ---------------------------------------------------------------------------
// What the cook writes (engine/cook/tiles.rs and engine/cook/pack-tiles.mjs)
//
// city.json {version, hash, source, step, tile:128, bounds:[6], materials,
//   levels:[{level, size, cell}],            metres per tile and per culling cell
//   tiles:[{level,i,j,file,bytes,raw,tris,verts,rows,box:[6],hash}],
//   protos:{file,bytes,raw,hash,list:[{name,count,tris,box,near,far,shadowFar}]}, stats,
//   lines:{file,bytes,raw,hash,list:[{name,color,opacity,from,count}]} or null}
//   lines is gzip of f32x3 points in world metres, two per line. from and count are points.
//   A 128 m tile without entries of level 0 and 1 is far country: level 2 stays there.
//   Level 2 of country without any near tile comes in blocks of up to 4 x 4 tiles in one file,
//   listed under one of them. Use its box, not i and j, to know what it covers.
//   Soil beyond |x| 4540 or |z| 3540 m is not in the tiles, fields.js draws the hills there live.
//   bytes is the gzip size, raw the decoded size, box is in world metres.
//
// Tile head, beyond ENGINE.md: every part also has nv (its vertices are v0..v0+nv,
//   parts never share vertices, indices are absolute) and two (1: contains double
//   sided triangles, draw it without back face culling). small parts hold only
//   things under 0.35 m: skip them in shadows and beyond about 60 m.
//   Level 1 has one cell, level 2 has cells of 128 m, so far town can be skipped
//   per near tile. World position = base + value * step, for every level.
//   y uses head.stepY when it is present.
// Colour: rgb tint is sRGB encoded with 128 as one, see tintDecode. The alpha is
//   baked openness: 255 is open sky. Below the horizon it is the space in front of
//   the surface, so a wall base or a soffit is darker than a free wall.
// sets:[{proto,count,off,full,box,cast}]: rows of ROW bytes, or ROW_FULL bytes
//   when full is 1, starting at off inside the rows section. World metres.
//     compact: f32 x y z yaw scale, u8x4 tint
//     full:    f32 x 12, the three rows of the 3x4 matrix, u8x4 tint
//   The row tint multiplies the vertex tint, its alpha multiplies the openness.
//   The determinant is always positive. Normals of full rows need the inverse
//   transpose, most of them scale unevenly.
// protos.zt is the same container (level -1). head.protos[k]={name,count,box,near,
//   far,shadowFar, levels:[{base,step,v0,nv,i0,ni,tris,parts:[{cls,i0,ni,v0,nv,two}]}]}
//   Position in the prototype = base + value * step of that level.
export const ROW=24,ROW_FULL=52
const toSrgb=c=>c<=.0031308?c*12.92:1.055*c**(1/2.4)-.055,toLinear=c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4
export const tintEncode=v=>Math.max(0,Math.min(255,Math.round(toSrgb(Math.max(v,0))*128)))
export const tintDecode=b=>toLinear(b/128)
// Row k of a set as a column-major 4x4 matrix (three.js order) in out; returns the tint bytes.
export function rowMatrix(rows,set,k,out){
 const dv=new DataView(rows.buffer||rows,(rows.byteOffset||0)+set.off+k*(set.full?ROW_FULL:ROW)),f=i=>dv.getFloat32(i*4,true)
 if(set.full){for(let r=0;r<3;r++)for(let c=0;c<4;c++)out[c*4+r]=f(r*4+c)}
 else{const s=f(4),c=Math.cos(f(3))*s,n=Math.sin(f(3))*s;out[0]=c;out[1]=0;out[2]=-n;out[4]=0;out[5]=s;out[6]=0;out[8]=n;out[9]=0;out[10]=c;out[12]=f(0);out[13]=f(1);out[14]=f(2)}
 out[3]=out[7]=out[11]=0;out[15]=1
 const at=set.full?48:20;return [0,1,2,3].map(i=>dv.getUint8(at+i))
}
