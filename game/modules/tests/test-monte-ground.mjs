// Keeps the ground around Monte in one piece: no pavement lies through another, no
// apron lies on the asphalt of the junction, and one kind of paving reaches the kerb.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {roundMonte,montePlan,monteOutline} from './monte-plan.js'
import {splitWalk,brickSheet,osloWalk,slabs,zone} from './monte-walk.js'
import {aprons} from './alije-2-data.js'
import {strip} from './alije-roads.js'
const D=JSON.parse(readFileSync('../Assets/Street/world.json'))
const ground=(x,z)=>{
 const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
 const at=r=>(1-a)*D.grid[r][i]+a*D.grid[r][i+1]
 return (1-b)*at(j)+b*at(j+1)
}
const plan=JSON.parse(readFileSync('../Assets/Street/walk.json'))
roundMonte(plan,D,ground)
const monte=montePlan(monteOutline(D),ground)
const tris=[...plan.tile,...plan.edge]
let checked=0,over=0,worst=0
const cells=new Map()
for(let i=0;i<tris.length;i+=3){
 const t=tris.slice(i,i+3),xs=t.map(p=>p[0]),zs=t.map(p=>p[1])
 for(let a=Math.floor(Math.min(...xs));a<=Math.max(...xs);a++)for(let b=Math.floor(Math.min(...zs));b<=Math.max(...zs);b++){const k=a+','+b;(cells.get(k)||cells.set(k,[]).get(k)).push(t)}
}
for(let x=5;x<72;x+=.23)for(let z=-296;z<-240;z+=.23){
 if(monte.clearance(x,z)<.2||!monte.band(x,z))continue
 const top=monte.paving(x,z)
 for(const [a,b,c] of cells.get(Math.floor(x)+','+Math.floor(z))||[]){
  const d=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]);if(Math.abs(d)<1e-7)continue
  const u=((x-a[0])*(c[1]-a[1])-(c[0]-a[0])*(z-a[1]))/d,v=((b[0]-a[0])*(z-a[1])-(x-a[0])*(b[1]-a[1]))/d
  if(u<0||v<0||u+v>1)continue
  const h=(a[2]??.28)*(1-u-v)+(b[2]??.28)*u+(c[2]??.28)*v
  checked++;if(h>top-.02){over++;worst=Math.max(worst,h-top)}
 }
}
assert(checked>5000,'Sheet not found under Monte: '+checked)
assert(over/checked<.004,`${over} of ${checked} places of the sheet reach through the pavers of Monte, worst ${worst.toFixed(3)} m`)
// Level with the general pavement at the kerb.
for(const f of [7,6,5,4].map(i=>monte.edges[i]))for(const t of [.2,.5,.8]){const v=f.depth(t*f.L),[x,z]=f.at(f.lo(v)*(1-t)+f.hi(v)*t,v);assert(Math.abs(monte.paving(x,z)-.281)<.004)}
// The aprons of Alije Izetbegovića stay out of the junction with Oslobođenja.
for(const a of aprons)for(const [x,z] of strip(a.from,a.to,a.inner,a.outer,1))assert(!(x>8&&x<34&&Math.abs((z+238.5)*.948+(x-20)*.318)<6),`Apron on the junction at ${x.toFixed(1)}, ${z.toFixed(1)}`)
// Pavers in front of Monte, slabs on the boulevard, nothing lost.
const {brick,rest:stone}=splitWalk(plan.tile)
const area=l=>{let s=0;for(let i=0;i<l.length;i+=3)s+=Math.abs((l[i+1][0]-l[i][0])*(l[i+2][1]-l[i][1])-(l[i+2][0]-l[i][0])*(l[i+1][1]-l[i][1]))/2;return s}
assert(Math.abs(area(brick)+area(stone)-area(plan.tile))<1);assert(brick.length>3000&&stone.length>30)
assert(osloWalk(40,-256)&&osloWalk(0,-232)&&!osloWalk(20,-300)&&slabs(145,-310))
// The diagonal Oslobođenja corner originally changed from brick to grey halfway through.
for(let i=0;i<=80;i++)for(const d of [4.1,6.4,8.9]){
 const t=i/80,x=-21+31*t+.33534*d,z=-222.08-(x-.33534*d+25.97)*16.46/46.24+.9421*d
 assert(zone(x,z),'brick cut across the south footway '+[x,z])
}
const q=brickSheet(T,ground,brick).geometry.attributes.position,V=[0,1,2].map(()=>new T.Vector3())
let down=0
for(let i=0;i<q.count;i+=3){V.forEach((v,k)=>v.fromBufferAttribute(q,i+k));if(V[1].sub(V[0]).cross(V[2].sub(V[0])).y< -1e-6)down++}
assert.equal(down,0)
assert(zone(14,-262)&&zone(17,-268)&&!zone(2,-280),'The side of Monte has one kerb up to the town hall')
console.log(`PASS ground at Monte: ${checked} places, ${over} through, ${brick.length/3} brick and ${stone.length/3} slab triangles`)
