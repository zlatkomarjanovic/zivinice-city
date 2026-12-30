// The corrections for the cook of 26 December are off with every other cook.
//   node engine/test-old-cook.mjs
import assert from 'node:assert/strict'
import {readFileSync,readdirSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {corrections,OLD} from './old-cook.js'
import {unpack} from './tile-worker.js'
import {decodeTile} from './format.js'
import {gunzipSync} from 'node:zlib'
import where from './cook/where.cjs'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const box=(i,j,level=0)=>({level,i,j,x0:i*128,z0:j*128,x1:i*128+128,z1:j*128+128})
let n=0
for(let i=-24;i<24;i++)for(let j=-24;j<24;j++)for(const level of [0,1,2]){assert.equal(corrections('0123456789abcdef',box(i,j,level)),null);assert.equal(corrections(undefined,box(i,j,level)),null);n++}
assert(corrections(OLD,box(-2,-6)).streetLots);assert.equal(corrections(OLD,box(-2,-6,2)),null)
assert(corrections(OLD,box(-2,-7)).limex)
console.log('PASS '+n+' tiles of another cook without a correction')
// Nobody else asks for the hash of a cook. Tests and the lists behind old-cook.js may name it.
const open=/old-cook\.js|district-edits\.js|^edits\.js|test-/,named=[]
for(const dir of ['','engine/'])for(const f of readdirSync(dir||'.'))if(f.endsWith('.js')&&!open.test(f)){
 const text=readFileSync(dir+f,'utf8').replace(/^\s*\/\/.*$/gm,'')
 if(/['"`][0-9a-f]{16}['"`]/.test(text)&&/cook|source\??\.hash/.test(text))named.push(dir+f)
}
assert.deepEqual(named,[],'the hash of a cook in '+named.join(', '));assert(!/from '\.\/edits\.js'/.test(readFileSync('engine/town.js','utf8')),'engine/edits.js belongs to a cook that is gone');console.log('PASS only old-cook.js knows the old cook')
// A tile comes out of the worker as it was cooked.
const dir=where.cityOf('city')
if(!existsSync(dir+'city.json')||where.sourceOf(dir)!==OLD)console.log('SKIP the old cook is not there')
else{
 let changed=0
 for(const file of ['0/-5_-7','1/-5_-7','0/-2_-6','1/-2_-7','0/0_-3','0/-7_-6']){
  const bytes=readFileSync(dir+file+'.zt'),raw=gunzipSync(bytes),b=raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length),want=decodeTile(b)
  const [level,at]=file.split('/'),[i,j]=at.split('_').map(Number),as=e=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length)
  const tile=await unpack(as(),corrections('0123456789abcdef',box(i,j,+level)))
  assert.equal(tile.verts,want.head.verts,file);assert.equal(tile.tris,want.head.tris,file);assert.equal(tile.edited,undefined);assert.equal(tile.removedFences,undefined)
  assert(Buffer.from(tile.vertex).equals(Buffer.from(want.vertex)),file+' was changed')
  const old=await unpack(as(),corrections(OLD,box(i,j,+level)));if(!Buffer.from(old.vertex).equals(Buffer.from(tile.vertex))||old.edited?.tris)changed++
 }
 assert(changed>=4,'the old corrections work on '+changed+' of 6 tiles')
 console.log('PASS 6 tiles stay as they were cooked, with the old hash '+changed+' of them are corrected')
}
