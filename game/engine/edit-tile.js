import {refitLots} from '../refit-lots.js'
// Takes single things out of a finished tile, between the decoder and the graphics card, so
// that a module can draw them itself without a new cook of the town.
//
// edits  {tris:[[material, m0..m11]], mats:[material], protos:[index], rows:[[index, x, y, z]]}
//   tris    triangles of this material inside a box. m is the 3 x 4 matrix (row major) that takes
//           a world point into the box -1 to 1
//   balls   [[material, x, y, z, radius]] the same for small round things
//   move    [[material, m0..m11, dx, dz]] corners inside a box go to another place, metres
//   mats    every triangle of this material
//   protos  every placement of this prototype
//   rows    one placement by its place, 5 cm
// Triangles are folded to a point: ranges, boxes and buffers keep their size.
// engine/edits.mjs writes the lists, tile-worker.js calls this for the tiles that have one.
import {levelGallery} from './aden-gallery.js'
import {trimPaving} from './paving-folds.js'
import {drops} from './grade-data.js'
import {M18_AT_LIMEX,besideM18,limexSurface,bosanska,slipRoad} from '../highway.js'
const STRIDE=12,view=(K,a)=>ArrayBuffer.isView(a)?new K(a.buffer,a.byteOffset,a.byteLength/K.BYTES_PER_ELEMENT):new K(a)
const inBox=(q,x,y,z)=>{for(let r=1;r<13;r+=4){const k=q[r]*x+q[r+1]*y+q[r+2]*z+q[r+3];if(k>1||k<-1)return false}return true}
// The part of a list for the whole town that reaches one tile: its square of 128 m (512 m at
// level 2) and 34 m around it, as far as a cluster may stick out.
export function forTile(edits,t,size=128){
 const x0=t.i*size-34,x1=t.i*size+size+34,z0=t.j*size-34,z1=t.j*size+size+34
 const reaches=q=>{
  let x=0,z=0,rx=0,rz=0
  for(let r=1;r<13;r+=4){const l=q[r]**2+q[r+1]**2+q[r+2]**2;x-=q[r+3]*q[r]/l;z-=q[r+3]*q[r+2]/l;rx+=Math.abs(q[r])/l;rz+=Math.abs(q[r+2])/l}
  return x+rx>x0&&x-rx<x1&&z+rz>z0&&z-rz<z1
 }
 return {mats:edits.mats||[],protos:edits.protos,tris:edits.tris.filter(reaches),move:edits.move.filter(reaches),balls:edits.balls.filter(([,x,,z,r])=>x+r>x0&&x-r<x1&&z+r>z0&&z-r<z1)}
}
export function editTile(tile,edits){
 const out={tris:0,rows:0};if(!edits)return out
 const {tris=[],mats=[],protos=[],rows=[],move=[],balls=[]}=edits
 if(edits.streetLots&&tile.i===-2&&tile.j===-6)out.gallery=levelGallery(tile,view(Uint16Array,tile.vertex))
 if(edits.limex){
  // Height deltas on the ground and paving only. Exclude bridge deck, piers,
  // steel and housing. Avoid lifting any part of the upper roadway.
  const p=view(Uint16Array,tile.vertex),{base,step}=tile,sy=tile.stepY||step
  for(let v=0;v<p.length;v+=STRIDE){
   const x=base[0]+p[v]*step,z=base[2]+p[v+2]*step
   if(x< -174||x> -104||z> -792||z< -920)continue
   const m=p[v+3]
   if(m!==121&&m!==259&&m!==260&&m!==395&&m!==445&&m!==614&&m!==1369)continue
   const [t,e]=bosanska(x,z),[d,vv]=slipRoad(x,z)
   const main=Math.max(0,Math.min(1,(6-Math.abs(e))/2,(42-t)/6,(t+27)/7))
   const arm=Math.max(0,Math.min(1,(7-Math.abs(vv))/3,(38-d)/5,(d+3)/3))
   const weight=Math.max(main,arm)
   if(!weight)continue
   const offset=m===121?.135:(m===259||m===260||m===395)?-.16:m===445?.26:.15
   // A raised bank was already baked into the old arm. Reconstruct the road
   // surface from the same elevation field as the wheels and feather its banks.
   // Where the slip lane meets the carriageway it rides the M18 bench,
   // including the part lifted by gradeM18 above the lower street grid.
   const bank=Math.max(0,Math.min(1,(besideM18(x,z)[1]-5.5)/4))
   let road=limexSurface(x,z)
   if(arm>0&&d>22)road+=(M18_AT_LIMEX-road)*(1-bank*bank*(3-2*bank))
   const target=road+offset
   const dy=(target-base[1]-p[v+1]*sy)*weight
   if(dy){p[v+1]=Math.max(0,Math.min(65535,p[v+1]+Math.round(dy/sy)));out.graded=(out.graded||0)+1}
  }
 }
 // Only apply to grass vertices in the tagged production survey. Identical
 // quantised positions at tile seams get identical corrections on both tiles.
 if(edits.streetLots&&drops[tile.level]){
  const nearby=drops[tile.level].filter(([x,z])=>Math.abs(x/256-tile.i*128-64)<99&&Math.abs(z/256-tile.j*128-64)<99)
  if(nearby.length){
   const p=view(Uint16Array,tile.vertex),{base,step}=tile,sy=tile.stepY||step
   for(let i=0;i<p.length;i+=STRIDE)if(p[i+3]===259||p[i+3]===260){
    const x=Math.round((base[0]+p[i]*step)*256),z=Math.round((base[2]+p[i+2]*step)*256)
    for(const q of nearby)if(q[0]===x&&q[1]===z){
     p[i+1]=Math.max(0,p[i+1]-Math.round(q[2]/(1000*sy)))
     break
    }
   }
  }
 }
 if(move.length){
  const p=view(Uint16Array,tile.vertex),{base,step}=tile,sy=tile.stepY||step
  for(let v=0;v<p.length;v+=STRIDE)for(const q of move)if(p[v+3]===q[0]&&inBox(q,base[0]+p[v]*step,base[1]+p[v+1]*sy,base[2]+p[v+2]*step)){
   p[v]=Math.max(0,Math.min(65535,p[v]+Math.round(q[13]/step)));p[v+2]=Math.max(0,Math.min(65535,p[v+2]+Math.round(q[14]/step)));out.moved=(out.moved||0)+1;break
  }
 }
 if(tris.length||mats.length||balls.length){
  const p=view(Uint16Array,tile.vertex),ix=view(tile.wide?Uint32Array:Uint16Array,tile.index)
  const all=new Set(mats),by=new Map(),{base,step}=tile,sy=tile.stepY||step
  for(const t of tris){if(!by.has(t[0]))by.set(t[0],[]);by.get(t[0]).push(t)}
  // Balls lie in cells of a metre, by material: thousands of them cost no search.
  const near=new Map(),key=(m,x,z)=>m+' '+Math.floor(x)+' '+Math.floor(z),mine=new Set(balls.map(q=>q[0]))
  for(const q of balls)for(let i=Math.floor(q[1]-q[4]);i<=Math.floor(q[1]+q[4]);i++)for(let j=Math.floor(q[3]-q[4]);j<=Math.floor(q[3]+q[4]);j++){const k=q[0]+' '+i+' '+j;if(!near.has(k))near.set(k,[]);near.get(k).push(q)}
  const inBall=(q,v)=>(base[0]+p[v]*step-q[1])**2+(base[1]+p[v+1]*sy-q[2])**2+(base[2]+p[v+2]*step-q[3])**2<=q[4]*q[4]
  const within=(q,v)=>inBox(q,base[0]+p[v]*step,base[1]+p[v+1]*sy,base[2]+p[v+2]*step)
  for(let k=0;k<ix.length;k+=3){
   const a=ix[k]*STRIDE,m=p[a+3];let gone=all.has(m)
   if(!gone){
    if(!by.size&&!mine.size)continue
    const list=by.get(m)||[],round=mine.has(m)&&near.get(key(m,base[0]+p[a]*step,base[2]+p[a+2]*step))||[];if(!list.length&&!round.length)continue
    const b=ix[k+1]*STRIDE,c=ix[k+2]*STRIDE
    for(const q of round)if(inBall(q,a)&&inBall(q,b)&&inBall(q,c)){gone=true;break}
    if(!gone)for(const q of list)if(within(q,a)&&within(q,b)&&within(q,c)){gone=true;break}
   }
   if(gone&&ix[k+1]!==ix[k]){ix[k+1]=ix[k+2]=ix[k];out.tris++}
  }
 }
 if(protos.length&&tile.sets){const n=tile.sets.length;tile.sets=tile.sets.filter(s=>!protos.includes(s.proto)||(out.rows+=s.count,false));out.sets=n-tile.sets.length}
 if(rows.length)for(const s of tile.sets||[]){
  const list=rows.filter(r=>r[0]===s.proto);if(!list.length)continue
  for(let k=0;k<s.count;k++){
   const o=k*12,m=s.matrix
   // The place stays, so the groups and boxes that were made from it remain true.
   if(list.some(r=>Math.abs(r[1]-m[o+9])<.05&&Math.abs(r[2]-m[o+10])<.2&&Math.abs(r[3]-m[o+11])<.05)){for(let i=0;i<9;i++)m[o+i]=0;out.rows++}
  }
 }
 if(edits.streetLots&&tile.i===-1&&tile.j===-3){
  for(const {proto,matrix:a,first,bound} of tile.sets||[])if(proto===47||proto===48){
   for(let j=0;j<a.length;j+=12)if(Math.hypot(a[j+9]+17.59,a[j+11]+370.43)<.09){
    a[j+9]=-19.805;a[j+11]=-372.7
    let g=0
    while(first[g+1]<=j/12)g++
    for(const k of [0,2]){
     const i=7*g+k
     bound[i]=Math.min(bound[i],a[j+9+k]-1.6)
     bound[i+3]=Math.max(bound[i+3],a[j+9+k]+1.6)
    }
   }
  }
 }
 if(edits.streetLots&&tile.i===-1&&tile.j===-4){
  // The old continuous street hedge crossed the steps at the bust.
  for(const {proto,matrix:a} of tile.sets||[])if(proto===1){
   for(let j=0;j<a.length;j+=12)if(Math.hypot(a[j+9]+44.81,a[j+11]+463.14)<5.4)a.fill(0,j,j+9)
  }
  // Older packages include the whole rectangular base, fence, lettering,
  // bust and pavement. Distant hedge colours were quantized differently.
  const p=view(Uint16Array,tile.vertex),ix=view(tile.wide?Uint32Array:Uint16Array,tile.index)
  const old=new Set([20058,14658,9500,10010,9756,10266,12079,9798,19803,11050,11306,14906])
  for(let j=0;j<ix.length;j+=3){
   const i=ix[j]*STRIDE,m=p[i+3]
   if(!(m===840&&old.has(p[i+10])||m===841||m===847))continue
   const x=tile.base[0]+p[i]*tile.step+44.81,z=tile.base[2]+p[i+2]*tile.step+463.14
   if(Math.hypot(x,z)<(m===847?.8:m===841?5.5:5.4))ix[j+1]=ix[j+2]=ix[j]
  }
 }
 if(edits.streetLots)refitLots(tile)
 if(edits.streetLots&&tile.part)out.unfolded=trimPaving(tile)
 return out
}
