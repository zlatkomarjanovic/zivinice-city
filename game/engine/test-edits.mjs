// What the tiles must not show any more is really taken out of them, and nothing else.
//   node engine/test-edits.mjs      needs the cooked town, about 10 s
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const {editTile,forTile}=await import('./edit-tile.js'),{unpack}=await import('./tile-worker.js'),edits=(await import('./edits.js')).default
{
 // A tile by hand: three triangles, one inside the box, one half out of it, one of another material.
 const v=new Uint16Array(9*12),at=[[1,1,1],[2,1,1],[1,2,1],[1,1,1],[9,1,1],[1,2,1],[1,1,1],[2,1,1],[1,2,1]];at.forEach((p,i)=>v.set([p[0]*10,p[1]*10,p[2]*10,i<6?5:6],i*12))
 const t={vertex:v.buffer,index:new Uint16Array(9).map((_,i)=>i).buffer,wide:false,base:[100,0,0],step:.1,stepY:.1,sets:[{proto:3,count:2,matrix:new Float32Array(24)},{proto:4,count:1,matrix:new Float32Array(12)}]}
 const box=[5,.5,0,0,-51,0,.5,0,-1,0,0,.5,-1],out=editTile(t,{tris:[box],protos:[4]})
 assert.equal(out.tris,1);assert.deepEqual([...new Uint16Array(t.index)],[0,0,0,3,4,5,6,7,8]);assert.equal(out.rows,1);assert.equal(t.sets.length,1)
 editTile(t,{move:[[...box,1,0]]});assert.equal(new Uint16Array(t.vertex)[0],20,'corners move by a metre')
 t.index=new Uint16Array(9).map((_,i)=>i).buffer;assert.equal(editTile(t,{balls:[[5,102,1.3,1,1.3]]}).tris,1,'a ball takes what lies in it')
 assert.equal(editTile(t,null).tris,0)
 console.log('PASS triangles, prototypes and corners')
}
const dir='../Assets/Cooked/city/'
if(!existsSync(dir+'city.json')){console.log('skipped: no cooked town');process.exit(0)}
const city=JSON.parse(readFileSync(dir+'city.json'))
if(city.source.hash!==edits.cook){console.log('PASS edits.js belongs to an older cook ('+edits.cook+') and has no effect');process.exit(0)}
const {collect}=await import('./edits.mjs'),{count}=collect(),want=Object.values(count).reduce((a,b)=>a+b,0)
const open=t=>{let b=readFileSync(dir+(t.file||''));if(t.from>=0)b=b.subarray(t.from,t.from+t.bytes);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}
let tris=0,rows=0,moved=0,far=0
for(const t of city.tiles){
 const e=forTile(edits,t);if(t.level!==0||!e.tris.length&&!e.balls.length&&!e.move.length)continue
 const tile=await unpack(open(t),e);tris+=tile.edited.tris;rows+=tile.edited.rows;moved+=tile.edited.moved||0
}
for(const t of city.tiles){const e=forTile(edits,t);if(t.level===1&&(e.tris.length||e.balls.length))far+=(await unpack(open(t),e)).edited.tris}
console.log('level 0: triangles',tris,'of',want,'placements',rows,'corners moved',moved,'; level 1:',far)
// The cook drops triangles without area, about a sixth of a tube.
assert(tris<=want&&tris>want*.8,'the boxes of edits.js do not fit the tiles');assert(moved>200&&moved<2000)
console.log('PASS edits of the cooked town')
