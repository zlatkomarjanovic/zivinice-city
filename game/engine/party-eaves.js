// Ways 238959804 and 238959805 have only a handspan between their
// walls. Shorten the old projecting eaves and their fascia together.
export function fittedEave(x,y,z){
 if(x<241||x>243.3||z< -211.2||z> -197.5||y<14.43||y>18)return x
 const line=242.09+.076*(z+203.5)
 if(Math.abs(x-(241.77+.108*(z+211.13)))<.022)return line-.02
 if(Math.abs(x-(241.43+.044*(z+208.84)))<.022)return line+.02
 return x
}
export function seatPartyEaves({head:h,vertex}){
 if(h.i!==1||h.j!==-2||!(h.level===0&&h.verts===51378&&h.tris===33309||h.level===1&&h.verts===56632&&h.tris===24733))return
 const p=new Uint16Array(vertex),[x,y,z]=h.base,d=h.step,v=h.stepY||d
 let count=0
 for(let k=0;k<p.length;k+=12){
  const m=p[k+3]
  if(m!==163&&m!==170&&m!==288&&m!==356)continue
  const a=x+p[k]*d,b=fittedEave(a,y+p[k+1]*v,z+p[k+2]*d)
  if(a!==b){p[k]=Math.round((b-x)/d);count++}
 }
 return count
}
