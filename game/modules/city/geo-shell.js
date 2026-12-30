// What happens to the map's own building when a surveyed one takes its place.
// The base city carries every OpenStreetMap footprint twice: as wall triangles in
// the exported mesh and as a solid in D.blocks. Both have to go together, or a
// wall is left that can be walked through, or a solid nobody can see.
import {inside,edgeDistance} from './street-building-geo.js'
const {ceil,hypot,max}=Math

// True when a part of the old outline lies further than `reach` outside the new one.
export function reaches(old,next,reach=.25){
 for(let i=0;i<old.length;i++){
  const [x,z]=old[i],[u,v]=old[(i+1)%old.length],n=max(1,ceil(hypot(u-x,v-z)))
  for(let k=0;k<n;k++){
   const a=x+(u-x)*k/n,b=z+(v-z)*k/n
   if(!inside(next,a,b)&&edgeDistance(next,a,b)>reach)return true
  }
 }
 return false
}
export const middle=p=>[p.reduce((s,q)=>s+q[0],0)/p.length,p.reduce((s,q)=>s+q[1],0)/p.length]

// D.openSites lifts the collision (app.js), D.retired also takes the outline off the
// map and out of the contact shading. Rows stay in D.blocks, so every index keeps
// its building.
const owned=new WeakMap()
const ownedBy=D=>{let s=owned.get(D);if(!s)owned.set(D,s=new Set());return s}
export function retire(D,id){
 // 0 is shared by many small solids of the landmark modules, and a split house has
 // two rows with one id. Neither can be retired by name.
 if(typeof id!=='number'||!id||ownedBy(D).has(id))return false
 let rows=0
 for(const b of D.blocks)if(b[1]===id)rows++
 if(rows!==1)return false
 D.openSites??=[]
 if(!D.openSites.includes(id))D.openSites.push(id)
 ;(D.retired??=new Set()).add(id)
 return true
}
// A surveyed building stands on this outline, whichever of the two was built first.
export function own(D,id){
 if(id==null)return
 ownedBy(D).add(id)
 if(!D.retired?.delete(id))return
 D.openSites=D.openSites.filter(q=>q!==id)
}
