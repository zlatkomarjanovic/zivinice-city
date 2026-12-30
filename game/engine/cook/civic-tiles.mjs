import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import where from './where.cjs'
import {hash} from './ledger.js'

// Select only the static BKC meshes owned by the current district tiles.
// Keep the materials that the lobby updates and all unbaked wear patches.
const facts=JSON.parse(readFileSync(where.city+'start.json','utf8'))
const ids=facts.rest['district-kit'],rows={}
for(const line of readFileSync(where.raw+'replaced.txt','utf8').split(/\r?\n/)){
 const [id,source,desc]=line.split('\t')
 if(source!=='district-kit.js'||!ids.includes(id))continue
 const hit=/^mesh\|BKC (\w+)( near)?<BKC · (?:detalji|Gradska dvorana · Ljetna scena)\|/.exec(desc)
 if(!hit||['wear','room','light'].includes(hit[1]))continue
 const key=hit[1]+(hit[2]?':near':'')
 assert(!rows[key])
 rows[key]=id
}
assert(Object.keys(rows).length)
const plan={source:facts.source,stamp:hash(JSON.stringify(ids)),rows}
const path=new URL('../civic-tiles.json',import.meta.url)
if(process.argv.includes('--write'))writeFileSync(path,JSON.stringify(plan,null,1)+'\n')
else assert.deepEqual(JSON.parse(readFileSync(path,'utf8')),plan)
console.log('BKC static batches in',where.name(),Object.keys(rows).length)
