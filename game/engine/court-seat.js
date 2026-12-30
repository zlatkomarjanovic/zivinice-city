// Way 198669896. The old wall ends at 13.968 m, the underside of the
// replacement roof is at 14.916 m. Lift only the top seam, never the windows.
const seams=[
 [970274,754377,[175127,210342,210345,210346,210350,210351,210356,210357,210360,210362,210365,210366,210370]],
 [159261,89122,[112390,112392,112395,112397,141001,141002,141005,141008,141009,141012]]
]
export function seatCourtRoof({head:h,vertex}){
 if(h.i!==0||h.j!==-3)return
 const row=seams[h.level]
 if(!row||row[0]!==h.verts||row[1]!==h.tris)return
 const p=new Uint16Array(vertex),dy=h.stepY||h.step
 for(const id of row[2]){
  const k=id*12
  if(p[k+3]!==361||Math.abs(h.base[1]+p[k+1]*dy-13.968)>.01)return
 }
 for(const id of row[2])p[id*12+1]=Math.round((14.922-h.base[1])/dy)
 return row[2].length
}
