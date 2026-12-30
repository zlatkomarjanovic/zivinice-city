// Match the game coordinate frame without a WebGL context.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import * as T from 'three'
import {prepareSchools} from './schools.js'
import {culture} from './culture.js'
const D=JSON.parse(readFileSync('../Assets/Street/world.json','utf8'))
const scene=new T.Scene(),mats={},chunks=[]
function ground(x,z){
 const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
 const at=r=>(1-a)*D.grid[r][i]+a*D.grid[r][i+1]
 return (1-b)*at(j)+b*at(j+1)
}
const ctx=new Proxy({}, {get:(obj,key)=>obj[key]??(()=>{})})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
prepareSchools(D)
// culture.js emits both complete shells from OSM plans. The older mesh.bin
// shells are retired in the browser and excluded from the Blender bake.
// The court axes match culture.js. Export terrain height including the
// local paving datum for sampling upward hemispheres in the Blender BVH.
const site={u:-56,v:-111,nx:414,nz:528,density:3,levels:[]}
for(let j=0;j<site.nz;j++)for(let i=0;i<site.nx;i++){
 const u=site.u+(i+.5)/site.density,v=site.v+(j+.5)/site.density
 const x=-167.55+u*Math.cos(.585)-v*Math.sin(.585),z=-683.49+u*Math.sin(.585)+v*Math.cos(.585)
 site.levels.push(Math.round(1000*(ground(x,z)-ground(-167.55,-683.49)+.17)))
}
const file='../Assets/Civic'
mkdirSync(file,{recursive:true})
culture({D,T,scene,chunks,ground,tex:{},mats,captureCivic({batches,panels,portals,stage,stageU,stageV}){
 const pack=[]
 for(const [id,b] of batches)pack.push({id,k:b.k,near:b.near,round:b.cylinder,data:b.data.map(([m,c])=>[m.elements,c])})
 writeFileSync(file+'/layout.json',JSON.stringify({pack,portals,stage,stageU,stageV,site,panels:[...panels.values()]}))
 console.log('Exported',pack.length,'groups and',portals.length,'entrances')
}})
