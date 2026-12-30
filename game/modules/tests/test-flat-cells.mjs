// flat-cells.js against the Map of lists it replaced: same rows, same order, any key.
import assert from 'node:assert/strict'
import {flatCells} from './flat-cells.js'
let seed=7;const r=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const old=new Map(),g=flatCells(3)
for(let n=0;n<40000;n++){
 const row=[r()*4000,r(),n],id=g.row(row)
 for(let k=0;k<1+r()*4;k++){const key=Math.floor((r()-.5)*900)*65536+Math.floor((r()-.5)*4);if(!old.has(key))old.set(key,[]);old.get(key).push(row);g.add(key,id)}
}
g.close();assert.equal(g.find(1e9),-1);assert.equal(g.data.length,120000)
for(const [key,rows] of old){const at=g.find(key),mine=[];for(let i=g.from[at];i<g.from[at+1];i++)mine.push([...g.data.subarray(g.list[i]*3,g.list[i]*3+3)]);assert.deepEqual(mine,rows)}
console.log('flat cells ok')
