// Park between Hotel Konjuh and Plasticno: place of the workout ground, soft paths, clear ways.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {parkFields} from './culture.js'
import {GYM,GYM_BEFORE,ways,lamps,bins,benches,lot} from './konjuh-park.js'
import {prepareKonjuh,konjuhSite} from './konjuh.js'
const load=name=>JSON.parse(readFileSync(new URL('../Assets/Street/'+name+'.json',import.meta.url)))
const D=load('world'),scene=new T.Scene()
const ground=(x,z)=>{const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v),r=k=>D.grid[k][i]*(1-u+i)+D.grid[k][i+1]*(u-i);return r(j)*(1-v+j)+r(j+1)*(v-j)}
const {gym,football,tennis}=parkFields
prepareKonjuh(D,load('homes-graded'),load('corridor-graded'),load('details'))
// Beside Plasticno: across the path from the pitch, no longer behind the hotel.
assert.deepEqual([gym.x,gym.z],[GYM.x,GYM.z])
assert(Math.hypot(gym.x-football.x,gym.z-football.z)<31&&Math.hypot(gym.x-GYM_BEFORE[0],gym.z-GYM_BEFORE[1])>40)
for(const u of [-9.35,0,9.35])for(const v of [-7.6,0,7.6]){const p=gym.at(u,v);assert(!football.inside(...p,1)&&!tennis.inside(...p,1));for(const [q,id] of D.blocks)if(!D.openSites.includes(id))assert(!within(q,...p),'workout ground runs into house '+id)}
function within(p,x,z){let y=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[i],[c,d]=p[j];if((b>z)!==(d>z)&&x<a+(z-b)*(c-a)/(d-b))y=!y}return y}
const site=konjuhSite({T,D,chunks:[],ground,mats:{},scene})
const root=scene.children.find(o=>o.name.startsWith('Park iza hotela Konjuh · staze'))
assert(root&&root.children.length===6)
// Every kind of ground is there in quantity, with soft borders.
for(const m of root.children.slice(0,4)){
 const c=m.geometry.attributes.color;let full=0,soft=0
 assert.equal(c.itemSize,4)
 for(let i=0;i<c.count;i++){const a=c.getW(i);if(a>.9)full++;else if(a>.08)soft++}
 assert(full>300&&soft>full*.15,m.name+' '+full+' '+soft)
 for(const a of Object.values(m.geometry.attributes))assert(a.array.every(Number.isFinite))
}
// Paths can be walked, stay clear of trunks, furniture and houses, and never step.
const clear=[...D.circles.filter(([x,z])=>x>-90&&x<100&&z>-700&&z<-555),...D.trees.map(([x,z])=>[x,z,.2])]
for(const [kind,w,...p] of ways)for(let i=1;i<p.length;i++){
 const [a,b]=p[i-1],[c,d]=p[i],l=Math.hypot(c-a,d-b);let last=null
 for(let s=0;s<=l;s+=.25){
  const x=a+(c-a)*s/l,z=b+(d-b)*s/l,h=site.height(x,z)
  assert(h>.12&&h<.5,kind+' path missing at '+x+','+z);if(last!==null)assert(Math.abs(h-last)<.06);last=h
  for(const [X,Z,r] of clear)if(Math.hypot(X-x,Z-z)<=r+.25)assert.fail(`${kind} path blocked at ${x.toFixed(1)},${z.toFixed(1)} by ${X},${Z}`)
 }
}
assert(site.paved(-26,-595)&&!site.paved(-60,-600))
for(const [x,z] of [...lamps,...bins,...benches])assert(!football.inside(x,z,.4)&&!tennis.inside(x,z,.4)&&!gym.inside(x,z,.3),x+','+z)
for(const [x,z] of site.cars.slice(0,3))assert(within(lot,x,z))
// Parked cars stand clear of walls, courts and the lanes of the drives.
for(const [x,z] of site.cars){
 for(const [q,id] of D.blocks)assert(!within(q,x,z),'car in house '+id)
 assert(!tennis.inside(x,z,1.5)&&!football.inside(x,z,1.5))
 for(const [k,w,p] of D.roads)if(k==='road')for(let i=1;i<p.length;i++){const [a,b]=p[i-1],[c,d]=p[i],t=Math.max(0,Math.min(1,((x-a)*(c-a)+(z-b)*(d-b))/((c-a)**2+(d-b)**2)));assert(Math.hypot(x-a-t*(c-a),z-b-t*(d-b))>w/2+1.9,'car on a drive at '+x+','+z)}
}
// The wall pieces of the first survey at the former gate go, the next yard keeps its own.
{
 const {retirePortal}=await import('./konjuh-gate.js'),stone={},at=(x,z)=>[x,6,z,x+1,6,z,x,6.6,z]
 const array=new Float32Array([...at(-237,-173),...at(-258,-200),...at(-216,-215),...at(-190,-200)])
 const mesh={material:stone,geometry:{attributes:{position:{array}}}}
 const F={x:-214.22,z:-202.36,local:()=>[99,99]}
 assert.equal(retirePortal({chunks:[[mesh,{center:{x:-230,z:-190},radius:60}]],mats:{stone}},F),3)
 assert.ok(array[3]===array[0]&&array[30]!==array[27])
}
console.log('PASS park behind Hotel Konjuh',site.stats)
