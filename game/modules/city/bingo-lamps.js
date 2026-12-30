// Old baked anchors with measured Y. Re-home four on outer paths and remove
// two duplicate fixtures instead of leaving one on a splitter or beside a twin.
// The moved ones go back into the rows of the street lights, so the next cook takes them
// with all others and a car can knock them over (engine/district-edits.js hides the old ones
// in the tiles of the first cook).
export const lampMoves=[
 [-592.541,4.753,-1038.300,-597.608,-1050.543],
 [-578.841,3.469,-1043.851,-575.841,-1043.851],
 [-591.290,3.232,-1076.001,-592.126,-1075.452],
 [-557.245,4.907,-1022.967,-560.782,-1031.514],
 [-576.809,3.510,-1010.930],
 [-593.199,4.001,-1045.780]]
export function moveBingoLights({rows,lamps,solids,poles,ground}){
 const moved=[]
 for(const [x,y,z,X,Z] of lampMoves){
  const near=(u,v)=>Math.abs(u-x)<.05&&Math.abs(v-z)<.05
  const i=rows.findIndex(r=>near(r[0],r[2]))
  if(i<0)continue
  const [old]=rows.splice(i,1)
  const remove=(a,test)=>{const n=a.findIndex(test);if(n>=0)return a.splice(n,1)[0]}
  const lamp=remove(lamps,l=>near(l.M.elements[12],l.M.elements[14]))
  const pole=remove(poles,l=>near(l.x,l.z))
  remove(solids,a=>near(...a))
  if(X==null)continue
  const Y=ground(X,Z)+.28,yaw=Math.atan2(Z-z,x-X)
  moved.push([X,Y-.015,Z,yaw,old[4]])
  if(lamp){lamp.M.makeRotationY(yaw).setPosition(X,Y,Z);lamps.push(lamp)}
  if(pole)poles.push({...pole,x:X,z:Z})
  solids.push([X,Z])
 }
 rows.push(...moved)
}
