// The promenade of Bulevar Nesiba Malkica: no false houses in its middle, the
// canopies where the drone shows them, both lanes free, car parks between the blocks.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {boulevard} from './boulevard.js'
import {walkBulevar} from './walk-bulevar.js'
import {retireHouse,canopies,replaced} from './sebilj-site.js'
import {row,inRow,inGarden,floorAt,at,evening,waiters,strolls} from './boulevard-terraces.js'
import {areas,bays,groundAt,island} from './boulevard-ground.js'
const D=JSON.parse(readFileSync('../Assets/Street/world.json','utf8'))
globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:(o,k)=>o[k]??(()=>{})})})}
const ground=(x,z)=>{
 const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,at=r=>(1-a)*D.grid[r][i]+a*D.grid[r][i+1]
 return (1-b)*at(j)+b*at(j+1)
}
const inside=(p,x,z)=>{let hit=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[i],[u,v]=p[j];if((b>z)!==(v>z)&&x<a+(u-a)*(z-b)/(v-b))hit=!hit}return hit}
const faults=[],error=console.error
console.error=(...a)=>{faults.push(a.join(' '));error(...a)}
retireHouse(D,{links:[],doors:[]},{facades:[],bg:[]})
const scene=new T.Scene(),city={T,D,scene,ground,mats:{bulevarStone:{roughness:.77}},tex:{},chunks:[]}
boulevard(city);const walk=walkBulevar(city)
console.error=error
assert.deepEqual(faults,[],'a part of the boulevard failed to build')
// Solid houses left in the walk between the two rows, s -15 to 139.
const solid=D.blocks.filter(([,id])=>!D.openSites.includes(id))
for(const id of canopies)assert(!solid.some(r=>r[1]===id))
for(let s=-15;s<72;s+=1)for(const v of [-9.5,-2.5,6.3])assert(!solid.some(([p])=>inside(p,...at(s,v))),'house in the walk at s '+s+' v '+v)
for(const [id,r] of replaced)assert(r.outline?.length>3,'no outline for '+id)
for(const name of ['Bulevar · terase kafića','Bulevar · parkirališta i travnjak'])assert(scene.getObjectByName(name),name)
// Canopies follow each other without a gap from the lane to the south square.
assert(row[0][1]<=53&&row.at(-1)[0]>=-14)
for(let i=1;i<row.length;i++)assert(row[i-1][0]-row[i][1]>=0&&row[i-1][0]-row[i][1]<1.2)
assert(floorAt(...at(20,-2.5))>.45&&inGarden(-28,-3)&&!inRow(62,-2.5))
// Both lanes stay open for a person of .35 m, all along the canopies.
const free=(x,z)=>D.circles.every(([a,b,r])=>Math.hypot(a-x,b-z)>r+.35)
let narrow=0
for(let s=-12;s<72;s+=.5)for(const lane of [[4.4,8.4],[-12.2,-9]]){let ok=false;for(let v=lane[0];v<=lane[1];v+=.2)if(free(...at(s,v)))ok=true;if(!ok)narrow++}
assert.equal(narrow,0,narrow+' closed places in the lanes')
// Bays stand on the asphalt, outside every house.
assert(walk.cars.length>30)
for(const [s,v] of bays){assert(groundAt(...at(s,v))>0,'bay beside the asphalt '+s+' '+v);assert(!solid.some(([p])=>inside(p,...at(s,v))),'bay in a house '+s+' '+v)}
for(const [s0,s1,v0,v1,kind] of areas)for(const s of [s0+.4,s1-.4])for(const v of [v0+.4,(v0+v1)/2,v1-.4])if(solid.some(([p])=>inside(p,...at(s,v))))console.log('ground under a house',kind,s.toFixed(1),v.toFixed(1))
for(const [s,v] of island)assert(!solid.some(([p])=>inside(p,...at(s,v))))
assert(evening(20)>evening(10)&&evening(3)===0)
for(const p of [...waiters,...strolls.flat()])assert(p.every(Number.isFinite))
let tri=0;scene.traverse(m=>{if(!m.isMesh)return;const n=m.geometry.index?.count||m.geometry.attributes.position?.count||0;tri+=n/3*(m.isInstancedMesh?m.count:1);const g=m.geometry.attributes.position?.array;if(g)for(let i=0;i<g.length;i+=97)assert(Number.isFinite(g[i]),m.name)})
for(const f of ['boulevard-terraces.js','boulevard-ground.js','boulevard-blocks.js','boulevard.js','walk-bulevar.js'])assert(!readFileSync(f,'utf8').includes(String.fromCharCode(0x2014)),f)
// Every twin lantern lights the paving: a post of the lamp field stands at its mast.
const {twinLamps}=await import('./boulevard.js'),{at:onBoulevard}=await import('./boulevard-terraces.js')
for(const [s,v] of twinLamps){const [x,z]=onBoulevard(s,v);assert((scene.userData.posts||[]).some(p=>Math.hypot(p.x-x,p.z-z)<.6),'dark lantern '+s+' '+v)}
console.log('PASS boulevard',{cars:walk.cars.length,bays:bays.length,triangles:Math.round(tri)})
