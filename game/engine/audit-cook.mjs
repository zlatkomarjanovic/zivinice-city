// Read-only. Run on the dump before spending time on the tile bake, or on
// the complete city and the candidate release pins before publication.
// node engine/audit-cook.mjs ../Assets/Cooked/raw-6 [../Assets/Cooked/city-6 [public-world.json]]
import {openSync,closeSync,readSync,readFileSync,statSync} from 'node:fs'
import {join,basename} from 'node:path'
import {createHash} from 'node:crypto'

const [raw,city,pins]=process.argv.slice(2)
if(!raw)throw Error('Pass a raw cook directory. Optional arguments: city directory, pins JSON')
const json=name=>JSON.parse(readFileSync(name,'utf8'))
const ledger=json(join(raw,'calls.json')),report=json(join(raw,'report.json')),start=json(join(raw,'start.json')),replaced=json(join(raw,'replaced.json'))
const errors=[],fail=text=>errors.push(text)
const {totals}=report
// An exception caught by app.js never reaches report.errors. The call's
// ledger entry is appended only on success. Check every registered module,
// including any future additions. No evaluation of code from the bake.
const bake=readFileSync(new URL('./cook/bake.mjs',import.meta.url),'utf8')
const list=bake.match(/\bconst calls=\{([\s\S]*?)\}\s*let wrapped=/)?.[1]
if(!list)throw Error('Cannot find the cook call registry in bake.mjs')
const pair=/(?:^|,)\s*(\w+)\s*:\s*('[^']*'|"[^"]*")/g
const expected=[...list.matchAll(pair)].map(m=>m[1])
if(!expected.length||list.replace(pair,'').trim())throw Error('Cook registry format changed')
const actual=ledger.calls.map(c=>c.name)
for(const name of expected){
 const n=actual.filter(k=>k===name).length
 if(n!==1)fail(name+' completed '+n+' times instead of once')
}
for(const name of actual)if(!expected.includes(name))fail('Unexpected module '+name+' (different bake version?)')
// Some constructors catch failures internally and still complete their call.
for(const {name,returns:r} of ledger.calls){
 if(r?.built===false||r?.built===0)fail(name+' reports that nothing was built')
 if(r?.missed?.length)fail(name+' missed '+JSON.stringify(r.missed).slice(0,150))
 if(r?.triangles===0)fail(name+' returned empty geometry')
}
for(const msg of report.errors||[])fail('Export: '+JSON.stringify(msg).slice(0,200))
for(const msg of report.messages||[])if(/^error:|\b(?:Type|Reference|Syntax|Range)Error\b|\[cook\] ledger|optional startup index skipped|street houses not built|missing kit asset/i.test(msg))fail(String(msg).split('\n')[0])
for(const note of report.notes||[]){
 if(/^(home gardens have no|forest\.js gives no)/.test(note))fail(note)
 else if(!note.endsWith(' stays live'))console.warn('Check:',note)
}
if(!ledger.source||ledger.source!==start.source||ledger.source!==replaced.source)fail('Mixed source revisions')
if(!start.parts||start.parts.includes('?'))fail('Unclassified geometry in startup index')
if(replaced.list.length!==totals.replaced)fail('Replacement list length differs from export')
for(const key of ['bytes','geos','materials','textures','meshes','sets','instances','trees','drawnTriangles'])if(!(totals[key]>0))fail('Empty '+key)
if(totals.lost)fail(totals.lost+' invalid geometry indices')
if(statSync(join(raw,'geo.bin')).size!==totals.bytes)fail('Binary length mismatch')
// The source hash and binary length are at the beginning of scene.json.
// Do not read geometry or allocate a second copy of the scene.
const fd=openSync(join(raw,'scene.json'),'r'),buf=Buffer.alloc(1024)
try{readSync(fd,buf)}finally{closeSync(fd)}
const header=buf.toString()
if(header.match(/"source":\{"hash":"([^"]+)"/)?.[1]!==ledger.source||Number(header.match(/"binary":(\d+)/)?.[1])!==totals.bytes)fail('Scene header differs from ledger')
if(city){
 const file=readFileSync(join(city,'city.json')),map=JSON.parse(file)
 if(map.source?.hash!==ledger.source||!map.tiles?.length)fail('City tiles differ from raw export')
 if(pins){
  const pin=json(pins).tileIndex
  if(!pin||pin.bytes!==file.length||pin.sha256!==createHash('sha256').update(file).digest('hex'))fail('Pinned tile index differs from candidate city')
 }
}
console.log(basename(raw),ledger.source,actual.length+'/'+expected.length+' calls, '+totals.meshes+' meshes')
if(errors.length){
 for(const e of errors)console.error('FAIL:',e)
 process.exitCode=1
}else console.log('Cook ledger and output checks passed')
