// The walking mesh of the town as it lies in the files: for every tile the kind of ground of each
// cell of 25 cm and the height. Detour makes its polygons from it in the worker (nav-core.js), so
// an obstacle can be cut in later, and the files stay small. Written by nav-bake.mjs.
export const AREA={paved:1,crossing:2,street:3,open:4,yard:5,rail:6}
export const CS=.25,CH=.15,TILE=128,SPAN=TILE*CS,AREA_TILES=10,ORIGIN=[-4000,-3008],COARSE=8,GRID=TILE/COARSE+1
const MAGIC=0x31304e5a
export const areaOf=(x,z)=>[Math.floor((x-ORIGIN[0])/SPAN/AREA_TILES),Math.floor((z-ORIGIN[1])/SPAN/AREA_TILES)]
export const tileOf=(x,z)=>[Math.floor((x-ORIGIN[0])/SPAN),Math.floor((z-ORIGIN[1])/SPAN)]
// rows: {tx,ty,layer,base,fine,heights:Uint8Array,cells:Uint8Array}
export function pack(rows){
 let n=8;for(const r of rows)n+=12+r.heights.length+r.cells.length
 const out=new Uint8Array(n),v=new DataView(out.buffer);v.setUint32(0,MAGIC,true);v.setUint32(4,rows.length,true)
 let o=8
 for(const r of rows){v.setUint16(o,r.tx,true);v.setUint16(o+2,r.ty,true);out[o+4]=r.layer;out[o+5]=r.fine?1:0;v.setFloat32(o+8,r.base,true);o+=12}
 for(const r of rows){out.set(r.heights,o);o+=r.heights.length}
 for(const r of rows){out.set(r.cells,o);o+=r.cells.length}
 return out
}
export function unpack(data){
 const v=new DataView(data.buffer,data.byteOffset,data.byteLength);if(v.getUint32(0,true)!==MAGIC)throw Error('nav: not a walking mesh')
 const rows=[],n=v.getUint32(4,true);let o=8
 for(let i=0;i<n;i++,o+=12)rows.push({tx:v.getUint16(o,true),ty:v.getUint16(o+2,true),layer:data[o+4],fine:data[o+5],base:v.getFloat32(o+8,true)})
 for(const r of rows){const k=r.fine?TILE*TILE:GRID*GRID;r.heights=data.subarray(o,o+k);o+=k}
 for(const r of rows){r.cells=data.subarray(o,o+TILE*TILE);o+=TILE*TILE}
 if(o!==data.byteLength)throw Error('nav: cut off')
 return rows
}
// Height of every cell in steps of CH above the base.
export function spread(row,out=new Uint8Array(TILE*TILE)){
 if(row.fine){out.set(row.heights);return out}
 const h=row.heights
 for(let j=0;j<TILE;j++){
  const v=(j+.5)/COARSE,b=Math.floor(v),t=v-b
  for(let i=0;i<TILE;i++){
   const u=(i+.5)/COARSE,a=Math.floor(u),s=u-a,k=b*GRID+a
   out[j*TILE+i]=(h[k]*(1-s)+h[k+1]*s)*(1-t)+(h[k+GRID]*(1-s)+h[k+GRID+1]*s)*t+.5
  }
 }
 return out
}
