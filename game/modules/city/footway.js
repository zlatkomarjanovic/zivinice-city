// Room to walk past a post. A post may stand on a footway when 0.8 m stay free on one side of it.
// On narrow footways it goes to the kerb first, and behind the paving when that is not enough.
const {hypot,max}=Math
export const PASS=.8,EDGE=.32
// kerb.gap: metres behind the asphalt. walks.paved, walks.height: the footways. free: nothing stands there.
export function settler(kerb,walks,free=()=>true){
 // The footway around a post: towards the houses (u) and towards the road (w), or null outside of one.
 function look(x,z){
  if(kerb.none||!walks)return null
  const g=kerb.gap(x,z)
  if(!(g>=.02&&g<=4)||!walks.paved(x,z)||walks.height(x,z)<.2)return null
  const a=kerb.gap(x+.05,z)-kerb.gap(x-.05,z),b=kerb.gap(x,z+.05)-kerb.gap(x,z-.05),l=hypot(a,b)||1,ux=a/l,uz=b/l
  let u=0,w=0
  while(u<3&&walks.paved(x+ux*(u+.02),z+uz*(u+.02)))u+=.02
  while(w<g&&walks.paved(x-ux*(w+.02),z-uz*(w+.02)))w+=.02
  return {g,ux,uz,u,w}
 }
 const narrow=(q,r)=>!!q&&max(q.u-r,q.w-r)<PASS+.03&&q.u+q.w>1
 const tight=(x,z,r=.12)=>narrow(look(x,z),r)
 function settle(x,z,r=.12){
  const q=look(x,z)
  if(!narrow(q,r))return [x,z]
  const {g,ux,uz,u}=q,d=g-EDGE
  if(d>0&&u+d-r>=PASS+.03&&free(x-ux*d,z-uz*d))return [x-ux*d,z-uz*d]
  for(let o=u+r+.15;o<u+r+1.6;o+=.15){
   const p=[x+ux*o,z+uz*o]
   if(!walks.paved(...p)&&kerb.gap(...p)>=.4&&free(...p))return p
  }
  return [x,z]
 }
 settle.tight=tight
 return settle
}
// Single trees of the map that stood in the middle of a footway: old place, new place on the
// ground beside it (moved by us, the real place is not known).
export const treeMoves=[[-228.72,-288.82,-227.56,-289.6],[-435.256,-704.863,-435.26,-703.86]]
export const moveTrees=trees=>trees.map(t=>{const m=treeMoves.find(([x,z])=>Math.abs(t[0]-x)<.08&&Math.abs(t[1]-z)<.08);return m?[m[2],m[3],...t.slice(2)]:t})
