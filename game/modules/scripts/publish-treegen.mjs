// Stage only versioned files. No upload or deletion. Preserve every other pin.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {gzipSync,gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {packedModel} from './mesh-pack.mjs'
import {growth} from './treegen-data.js'
const root='../Deliverables/Files',pins=JSON.parse(readFileSync('public-world.json'))
const hash=b=>createHash('sha256').update(b).digest('hex')
const base=readFileSync(root+pins.world.url)
assert.equal(hash(base),pins.world.sha256)
const world=JSON.parse(gunzipSync(base))
function put(folder,name,b){
 const url='/'+folder+'/'+name+'-'+hash(b).slice(0,16)+'.gz'
 if(!existsSync(root+url))writeFileSync(root+url,b)
 assert.equal(hash(readFileSync(root+url)),hash(b))
 return {url,bytes:b.length}
}
let before=0,after=0
const names=Object.keys(world.kit).filter(n=>n.startsWith('tree_'))
assert.deepEqual(names.sort(),[...Object.keys(growth).map(n=>'tree_'+n),'tree_atlas'].sort())
for(const n of names){
 before+=(world.packed.kit[n]||world.kit[n]).bytes
 const glb=readFileSync('.venv/treegen/'+n+'.glb')
 const doc=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)))
 if(n==='tree_atlas')assert.deepEqual(Object.keys(doc.scenes[0].extras.cards.trees).sort(),Object.keys(growth).map(n=>'tree_'+n).sort())
 else assert.equal(doc.meshes.length,3)
 world.kit[n]=put('a',n,gzipSync(glb,{level:6}))
 if(n!=='tree_atlas'){
  const b=await packedModel(glb,n)
  if(b.length<world.kit[n].bytes)world.packed.kit[n]=put('a',n,b)
  else delete world.packed.kit[n]
 }
 after+=(world.packed.kit[n]||world.kit[n]).bytes
}
const out=gzipSync(JSON.stringify(world),{level:6})
pins.world={...put('w','world',out),sha256:hash(out)}
console.log({before,after},pins.world)
writeFileSync('public-world.json',JSON.stringify(pins,null,1)+'\n')
