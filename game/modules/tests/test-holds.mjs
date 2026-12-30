import {createGround} from './parkour-ground.js'
import assert from 'node:assert/strict'
let fails=0
const g=createGround({solid:async(i,j)=>{
 if(i===0&&j===0&&!fails++)throw Error('temporarily offline')
 return {kind:[],x0:128*i,z0:128*j,size:128}
}})
for(let i=0;i<64;i++){g.update(127,127);await new Promise(f=>setImmediate(f))}
assert.equal(g.tiles.size,4);assert(g.tiles.has('1,1'));assert.equal(fails,2)
for(let i=0;i<30;i++){g.update(i*128+61,65);await new Promise(f=>setImmediate(f))}
assert(g.tiles.size<=6)
console.log('PASS retry, corner, tile eviction')
