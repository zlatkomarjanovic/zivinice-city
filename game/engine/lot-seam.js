import {toWorld,mapped,siteCut} from '../bingo-levels.js'
import {hifaBank} from '../hifa-bank.js'

// Only for the cook 8fcbeeeff867bd9e (old-cook.js).
// This revision of the two close meshes has a cutout at the south lot edge.
// Continue the bank under the adjoining triangles, following the same grade.
export function lotSeam(decoded){
 const {head:h}=decoded
 if(h.i!==-5||h.j!==-7||h.verts!==[97513,30838][h.level]||h.tris!==[79981,18724][h.level])return decoded
 return addSheet(addSheet(decoded,-112,1.5,12,11,259),-104,-57,7,23,120)
}
// The city-7 export also lost the two south bank strips, including the
// distant mesh. Restrict the repair to these three tile signatures so a
// later export with repaired ground or different material IDs is untouched.
export function bankSeam(decoded){
 const {level,i,j,verts,tris}=decoded.head
 // City 10: the same cutouts persist in both near levels. Follow the
 // surveyed grade under the lot, using the adjoining terrain material.
 if(i===-5&&j===-7&&verts===[121540,38105][level]&&tris===[95710,23188][level]){
  return addSheet(addSheet(decoded,-112,1.5,12,11,259),-104,-57,7,23,259)
 }
 if(level===2){
  if(i!==-2||j!==-2||verts!==13475||tris!==7390)return decoded
  decoded=addSheet(decoded,0,0,hifaBank.length-1,1,259,hifaBank)
 }else if(i!==-5||j!==-7||verts!==[121689,38066][level]||tris!==[95965,23163][level])return decoded
 return addSheet(addSheet(decoded,-112,1.5,12,11,259),-104,-57,7,23,120)
}
function addSheet(decoded,left,back,nx,nz,material,strip){
 const {head:h}=decoded,box=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity]
 const stride=nx+1,nv=stride*(nz+1),verts=h.verts+nv
 const vertex=new ArrayBuffer(verts*24),b=new Uint8Array(vertex),q=new Uint16Array(vertex),f=new Float32Array(vertex)
 b.set(new Uint8Array(decoded.vertex))
 const wide=decoded.wide||verts>65535,ni=6*nx*nz,i0=h.tris*3
 const idx=wide?new Uint32Array(i0+ni):new Uint16Array(i0+ni)
 idx.set(decoded.wide?new Uint32Array(decoded.index):new Uint16Array(decoded.index))
 let k=i0
 for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
  const point=strip?.[i][j],[x,z]=toWorld(point?.[0]??i+left,point?.[1]??j+back)
  const y=point?.[2]??(mapped(x,z)+siteCut(x,z)-(h.level===2?.6:.035))
  const v=h.verts+j*stride+i,o=v*12
  q[o]=Math.round((x-h.base[0])/h.step)
  q[o+1]=Math.round((y-h.base[1])/(h.stepY||h.step))
  q[o+2]=Math.round((z-h.base[2])/h.step)
  // The distant wall grid rounds by up to 12.5 cm in either direction.
  const pad=strip?h.step/2+.01:.01
  box[0]=Math.min(box[0],x-pad);box[3]=Math.max(box[3],x+pad)
  box[1]=Math.min(box[1],y-pad);box[4]=Math.max(box[4],y+pad)
  box[2]=Math.min(box[2],z-pad);box[5]=Math.max(box[5],z+pad)
  q[o+3]=material
  q[o+5]=32767
  f[v*6+3]=x/3;f[v*6+4]=z/3
  b.fill(128,v*24+20,v*24+23);b[v*24+23]=201
  if(i<nx&&j<nz){idx.set([v,v+stride,v+1,v+1,v+stride,v+stride+1],k);k+=6}
 }
 const size=h.level===2?128:32
 const cell=(Math.floor((box[0]+box[3])/(2*size))&3)+4*(Math.floor((box[2]+box[5])/(2*size))&3)
 const patch={i0,ni,v0:h.verts,nv,box,cell:h.level===1?0:cell,cls:0,cast:0}
 return {...decoded,head:{...h,verts,tris:k/3,parts:[...h.parts,patch]},vertex,index:idx.buffer,wide}
}
