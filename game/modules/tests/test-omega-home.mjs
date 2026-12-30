// Omega Home without a graphics card: measures of the plans, sides of all faces, budgets,
// walls down to the ground, the open passage, the ramp and everything that stands on the plot.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {place,inside} from './school-kit.js'
import {prepareOmegaHome,frame,BASE,OLD,ground as foot,roof,floors,sixth,ramp,rampLevel,solids,young} from './omega-home-data.js'
import {omegaHome} from './omega-home.js'
import {landmarkShells} from './engine/landmark-shells.js'
import {sightlines,prepareSightlines} from './engine/sightlines.js'
import {bays,plot} from './omega-home-site.js'
import {oskova} from './mobility.js'
import {streetCut} from './highway.js'
// The first school is behind the Home apartments, above the walkable passage.
{
 const scene={blocks:[],landmarkShells},eye={x:-490,y:32.55,z:-625}
 for(const visible of [sightlines(scene),await prepareSightlines(scene)]){
  assert(!visible(eye,-440,11.5,-743))
  assert(visible(eye,-439.1,33.55,-669.3))
  assert(visible({...eye,y:90},-440,11.5,-743))
  assert(!visible({x:108,y:12,z:-550},108,11,-442))
 }
}
const D=JSON.parse(readFileSync('../Assets/Street/world.json','utf8'))
const ground=(x,z)=>{
 const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,at=r=>(1-a)*D.grid[r][i]+a*D.grid[r][i+1]
 return oskova(x,z)+streetCut(x,z)+(1-b)*at(j)+b*at(j+1)
}
globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){},strokeRect(){},clearRect(){}})})}
const row=D.blocks.findIndex(b=>b[1]===OLD),links={doors:[[row,1],[row+1,1]],links:[[row,2]],facades:[[row,3]]}
prepareOmegaHome(D,links);prepareOmegaHome(D,links)
assert.equal(links.doors.length,1);assert.equal(links.links.length+links.facades.length,0)
assert(D.openSites.includes(OLD)&&D.retired.has(OLD),'the old hall is still solid')
const before=D.blocks.length,scene=new T.Scene()
// A flat piece of town ground, to see the ramp cut.
const lawn=new T.PlaneGeometry(120,120,60,60).rotateX(-Math.PI/2).translate(-440,BASE-.2,-668).toNonIndexed(),turf=new T.Mesh(lawn,new T.MeshStandardMaterial())
lawn.computeBoundingSphere()
turf.userData.street=true // ground, like the materials that street-building.js leaves alone
const area=()=>{const p=turf.geometry.attributes.position;let a=0;for(let i=0;i<p.count;i+=3){const v=k=>new T.Vector3().fromBufferAttribute(p,i+k),q=v(0);a+=v(1).sub(q).cross(v(2).sub(q)).length()/2}return a}
const whole=area()
const o=omegaHome({D,T,scene,chunks:[[turf,lawn.boundingSphere]],ground,tex:{},mats:{}})
assert.equal(o.group.userData.cut,1,'the ground over the ramp is not cut')
// Streets and lawns are few large meshes, so the cut may only take the opening of the ramp.
assert(Math.abs(whole-area()-(ramp.cut+.1-ramp.west)*(ramp.s-ramp.n))<.1,'the cut takes more than the ramp')
// ---- faces, budgets ----
let far=0,near=0,calls=0,bad=0,low=Infinity,high=-Infinity
const box=new T.Box3()
for(const g of [o.group,o.detail])for(const m of g.children){
 const p=m.geometry.attributes.position,n=m.geometry.attributes.normal;calls++
 if(g===o.group)far+=p.count/3;else near+=p.count/3
 for(let i=0;i<p.count;i+=3){
  const v=k=>new T.Vector3().fromBufferAttribute(p,i+k),a=v(0),c=v(1).sub(a).cross(v(2).sub(a))
  if(c.length()>1e-7&&c.dot(new T.Vector3().fromBufferAttribute(n,i))<0)bad++
 }
 for(let i=0;i<p.count;i++){assert(Number.isFinite(p.getX(i)+p.getY(i)+p.getZ(i)),m.name)}
 if(/beige|white/.test(m.name)&&g===o.group)for(let i=0;i<p.count;i++){low=Math.min(low,p.getY(i)-BASE);high=Math.max(high,p.getY(i)-BASE)}
}
console.log({far,near,calls})
assert.equal(bad,0,'faces with the wrong side out')
assert(far<42000&&near<24000&&calls<62)
// Heights of the plans: five floors of 2.9 m, parapet of the roof 23.2, towers 25.4 (0.3 m).
floors.forEach((h,i)=>assert(Math.abs(h-4.5-2.9*i)<1e-9));assert.equal(sixth,19)
assert(Math.abs(high-25.4)<.35)
// The plinth goes below the ground of the town everywhere along the outline.
for(const [s,t] of foot){const [x,z]=place(frame,s,t);assert(BASE-1.6<ground(x,z)-.1,'floating at '+s+' '+t)}
// Every shop pane carries the name the engine reads as a shop, every flat the name of a home.
const names=[...o.group.children].map(m=>m.name);assert(names.includes('Omega Home izlog · glass')&&names.includes('Omega Home · glass'))
assert(!names.some(n=>/ · (rail|frost)$/.test(n)))
// ---- walking ----
const walls=D.blocks.slice(before).map(b=>b[0]);assert.equal(walls.length,solids.length)
const free=(s,t,r=.3)=>{const [x,z]=place(frame,s,t);return !walls.some(p=>inside(p,x,z)||[0,1,2,3,4,5,6,7].some(k=>inside(p,x+r*Math.cos(k*Math.PI/4),z+r*Math.sin(k*Math.PI/4))))}
const way=(list,name)=>{for(let i=0;i<list.length-1;i++)for(let k=0;k<=20;k++){const s=list[i][0]+(list[i+1][0]-list[i][0])*k/20,t=list[i][1]+(list[i+1][1]-list[i][1])*k/20;assert(free(s,t),name+' blocked at '+s.toFixed(1)+' '+t.toFixed(1))}}
way([[-14,11.5],[4.8,11.5],[4.8,10]],'passage');way([[-14,20],[3,20],[3.2,12]],'way in from the drive')
way([[-18,4.7],[9.2,4.7]],'ramp');way([[-6,15.9],[29.6,15.9],[29.6,9.6],[51.4,9.6],[51.4,-14.6],[4,-14.6]],'round the house')
way([[-17,-3],[-9,-3],[-9,-10.6]],'square')
for(const [s,t] of [[0,-5],[40,0],[20,10],[1.06,14.5],[10.5,4],[-3,1.42]])assert(!free(s,t,.05),'open wall at '+s+' '+t)
// Floor heights: no step above 0.35 m on the way in, the ramp goes down in small steps.
const level=(s,t)=>{const [x,z]=place(frame,s,t),h=o.height(x,z);assert(h!==null,'no floor at '+s+' '+t);return ground(x,z)+h-BASE}
let last=level(-14.5,4.7)
for(let s=-14.5;s<9.5;s+=.25){const h=level(s,4.7);assert(Math.abs(h-last)<.06);last=h}
assert(Math.abs(level(9.3,4.7)-ramp.floor)<.01&&rampLevel(ramp.west)>-.2)
assert(ramp.cut&&-.3-rampLevel(ramp.cut)>2.1,'headroom under the passage')
for(const [s,t] of [[3,11.5],[18.35,-15.3],[-9,-3],[30,-15.3]])assert(Math.abs(level(s,t))<.35,'door level at '+s)
assert.equal(o.height(0,0),null);assert.equal(o.paved(0,0),false)
// ---- things on the plot ----
// The outer bay lines lie on asphalt without a crease: the slope changes by less than 8 percent within half a metre.
for(let i=5;i<=bays.count;i++){const S=bays.from+bays.pitch*i,h=[];for(let t=bays.head;t<=bays.mouth;t+=.5)h.push(plot(S,t,-1.05));for(let k=1;k<h.length-1;k++)assert(Math.abs(h[k-1]-2*h[k]+h[k+1])<.04,'crease under bay line '+i)}
for(const [x,z] of D.trees){const dx=x-frame.x,dz=z-frame.z,s=dx*frame.c-dz*frame.s,t=dx*frame.s+dz*frame.c;assert(!(inside(roof,s,t)||inside([[ramp.west,1],[6,1],[6,8.4],[ramp.west,8.4]],s,t)),'tree in the house at '+s.toFixed(1)+' '+t.toFixed(1))}
assert(young.every(([s,t])=>free(s,t,1)))
assert.equal(o.cars.length,5);for(const [x,z] of o.cars){const dx=x-frame.x,dz=z-frame.z,s=dx*frame.c-dz*frame.s,t=dx*frame.s+dz*frame.c;assert(s>bays.from&&s<bays.from+bays.pitch*bays.count&&free(s,t,1))}
// Night: homes light up only after dark, details leave with the distance.
o.tick({x:-440,y:8,z:-640},1);assert(o.detail.visible);const lit=o.group.children.find(m=>/litCloth/.test(m.name));assert(lit.material.emissiveIntensity>.5)
o.tick({x:0,y:8,z:0},0);assert(!o.detail.visible);assert.equal(lit.material.emissiveIntensity,0)
assert(scene.userData.fixtures.length>=5)
console.log('Omega Home ok')
