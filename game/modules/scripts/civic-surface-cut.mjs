// Take measured surface marks off walls that no longer exist.
//   node civic-surface-cut.mjs <in.dat> <out.dat>
// The Gaussians of civic-surface.dat were fitted to the earlier shells. The
// hall (zone 0), the BKC (zone 1) and the tower (zone 3) have since been
// rebuilt with recessed openings, so their marks and folded trims would float
// in front of or inside the new walls. Of the stage (zone 2) only the seats
// keep theirs: the wedge house is clean white render in Drone 414 s, and the
// marks laid a patchy beige over it.
import {readFileSync,writeFileSync} from 'node:fs'
const [from,to]=process.argv.slice(2)
const b=readFileSync(from),d=new DataView(b.buffer,b.byteOffset,b.byteLength)
const n=d.getUint32(4,true),edge=8+19*n,nv=d.getUint32(edge,true),nt=d.getUint32(edge+4,true)
const verts=edge+8,tris=verts+15*nv,frame=tris+6*nt,sh=frame+36
const keep=[]
for(let i=0;i<n;i++){
 const p=8+19*i,zone=d.getUint8(p+18)
 if(zone!==2||d.getInt16(p,true)/250<42||Math.abs(d.getInt8(p+7))>70)continue
 keep.push(i)
}
// trims of the stage house stand east of u = 26
const at=i=>d.getInt32(verts+15*i,true)/10000,map=new Map(),faces=[]
for(let i=0;i<nt;i++){
 const t=[0,2,4].map(k=>d.getUint16(tris+6*i+k,true))
 if(t.some(v=>at(v)<26))continue
 faces.push(t.map(v=>{if(!map.has(v))map.set(v,map.size);return map.get(v)}))
}
const out=Buffer.alloc(8+19*keep.length+8+15*map.size+6*faces.length+36+25*keep.length)
b.copy(out,0,0,4);out.writeUInt32LE(keep.length,4)
keep.forEach((i,j)=>b.copy(out,8+19*j,8+19*i,8+19*i+19))
let q=8+19*keep.length
out.writeUInt32LE(map.size,q);out.writeUInt32LE(faces.length,q+4);q+=8
for(const v of map.keys()){b.copy(out,q,verts+15*v,verts+15*v+15);q+=15}
for(const t of faces)for(const v of t){out.writeUInt16LE(v,q);q+=2}
b.copy(out,q,frame,frame+36);q+=36
for(const i of keep){b.copy(out,q,sh+25*i,sh+25*i+25);q+=25}
if(q!==out.length)throw Error('size')
writeFileSync(to,out)
console.log('marks',n,'->',keep.length,'trim faces',nt,'->',faces.length,'bytes',b.length,'->',out.length)
