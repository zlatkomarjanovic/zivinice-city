import {readFileSync} from 'node:fs'
import * as T from 'three'
import {preparePark,parkLayout} from './park-layout.js'
import {prepareCulture,lobby} from './culture.js'
const D=JSON.parse(readFileSync('../Assets/Street/world.json','utf8'))
const ground=(x,z)=>{
 const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
 const at=r=>(1-a)*D.grid[r][i]+a*D.grid[r][i+1]
 return (1-b)*at(j)+b*at(j+1)
}
prepareCulture(D);preparePark(D)
const scene=new T.Scene(),park=parkLayout({D,T,scene,ground})
const c=Math.cos(.585),s=Math.sin(.585),court=(x,z)=>[-167.55+c*x-s*z,-683.49+s*x+c*z],local=([x,z])=>[(x+167.55)*c+(z+683.49)*s,(z+683.49)*c-(x+167.55)*s]
scene.updateMatrixWorld(true)

import {median,garden} from './civic-fork.js'
import {districtEdits} from './engine/district-edits.js'
import {forTile,editTile} from './engine/edit-tile.js'
import {unpack} from './engine/tile-worker.js'
import {existsSync} from 'node:fs'
import assert from 'node:assert/strict'
const bed=scene.children[0].children[0]
assert(bed.userData.live&&scene.getObjectByName('Park kerb').userData.live)
let n=0
function check(u,v,kind){
 const [x,z]=court(u,v),g=ground(x,z)
 const hits=new T.Raycaster(new T.Vector3(x,g+.55,z),new T.Vector3(0,-1,0),0,.57).intersectObject(bed).filter(h=>h.face.normal.y>.6)
 assert.equal(hits.length,1,'discontinuous surface at '+[u,v])
 assert.equal(bed.material[hits[0].face.materialIndex].userData.cityFinish,kind,'finish at '+[u,v])
 assert(Math.abs(hits[0].point.y-g-park.height(x,z))<.015,'walking height at '+[u,v])
 n++
}
for(let i=0;i<median.length;i++){
 const [x,z]=median[i],[a,b]=garden[i]
 for(const t of [.23,.53,.85])check(x+t*(a-x),z+t*(b-z),'paved')
}
for(const [x,z] of [[11.2,-39.43],[14.61,-38.92],[16.4,-34.45],[9.1,-42.3]])check(x,z,'grass')
for(let u=-3.07;u<16.62;u+=.19)for(let v=-57.77;v< -54.09;v+=.36)check(u,v,'paved')
for(let u=2.3;u<16.51;u+=.18)for(let v=-54.09;v< -51.74;v+=.39)check(u,v,'paved')
console.log(n,'ground rays at the sports hall and triangular island')
const dir='../Assets/Cooked/city/'
if(existsSync(dir+'city.json')&&JSON.parse(readFileSync(dir+'city.json')).source.hash===districtEdits.cook){
 for(const level of [0,1]){
  let count=0
  for(let i=-3;i<1;i++)for(let j=-7;j< -3;j++){
   const file=dir+level+'/'+i+'_'+j+'.zt'
   if(!existsSync(file))continue
   const tile=await unpack(readFileSync(file))
   const p=new Uint16Array(tile.vertex),ix=tile.wide?new Uint32Array(tile.index):new Uint16Array(tile.index)
   const active=()=>{
    let n=0
    for(let k=0;k<ix.length;k+=3){
     const m=p[ix[k]*12+3]
     if(m>=626&&m<=629&&ix[k]!==ix[k+1])n++
    }
    return n
   }
   count+=active()
   editTile(tile,forTile(districtEdits,tile))
   assert.equal(active(),0,'remaining old park faces '+file)
  }
  assert(count>0)
  console.log('Retired',count,'old bed and kerb faces on level',level)
 }
}
process.exit(0)
