// The whole cook in one command, from the modules of the town to the files the game loads.
//
//   node engine/cook/cook.mjs --new            a fresh cook in folders of its own: raw-2 and city-2,
//                                              the next time raw-3 and city-3 ... The town that the
//                                              game shows now is not touched.
//   node engine/cook/cook.mjs --town=city-2    the same with a name, also to go on with one
//        --from=tiles --to=solid               only some steps: bake, rules, dump, materials, table,
//                                              tone, tiles, extras, solid
//        --bake=--reuse                        options for bake.mjs
//   node engine/cook/cook.mjs --list           all cooked towns, which one the game shows
//   node engine/cook/cook.mjs --use=city-2     the switch: checks the folder, then writes cooked.json.
//                                              --use=city is the way back. Build again after it.
//
// To cook over the town in use takes --over: then there is no way back.
// Every step checks the one before, and the first failure ends the run. The order
// matters: the material table counts materials by their place in one dump. city.json is
// read by the game only together with a replaced.json of the same dump (asset-store.cjs),
// so a cook that ends half way never gives a mixed town. See COOK-PARITY.md.
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {openSync,readSync,closeSync,readFileSync,writeFileSync,renameSync,existsSync,statSync,readdirSync,mkdirSync,linkSync,copyFileSync} from 'node:fs'
import where from './where.cjs'
process.chdir(fileURLToPath(new URL('../..',import.meta.url)))
const take=k=>process.argv.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3),has=k=>process.argv.includes('--'+k)
const began=performance.now()
const run=(file,...args)=>{
 const r=spawnSync(process.execPath,[file,...args.filter(Boolean)],{stdio:'inherit'})
 if(r.status!==0)throw Error(file+' ended with '+(r.status??r.signal))
}
// Small files next to the tiles that come straight from the dump.
import {hash as listHash,text as listText} from './ledger.js'
export function extras(raw,out){
 const scene=JSON.parse(readFileSync(raw+'/scene.json','utf8')),gone=JSON.parse(readFileSync(raw+'/replaced.json','utf8')),city=JSON.parse(readFileSync(out+'/city.json','utf8'))
 if(gone.source!==scene.source.hash)throw Error('replaced.json belongs to another dump')
 if(city.source.hash!==scene.source.hash)throw Error('the tiles belong to another dump, run pack-tiles.mjs first')
 // Fruit trees in the gardens are placed by homes-dress.js, which rests while the
 // tiles are on. The forest takes them as rows. All other trees place themselves.
 const list=[],fd=openSync(raw+'/geo.bin','r')
 for(const t of scene.trees)if(t.src==='homes-dress'){
  const b=Buffer.alloc(t.count*scene.treeRow.length*4)
  if(readSync(fd,b,0,b.length,t.rows)!==b.length)throw Error('geo.bin is too short for '+t.model)
  const rows=new Float32Array(b.buffer,b.byteOffset,b.length/4)
  if(!rows.every(Number.isFinite))throw Error('bad tree row in '+t.model)
  list.push({model:t.model,rows:Array.from(rows,v=>Math.round(v*1e3)/1e3)})
 }
 closeSync(fd)
 const put=(name,data)=>{writeFileSync(out+'/'+name+'.part',JSON.stringify(data));renameSync(out+'/'+name+'.part',out+'/'+name);return statSync(out+'/'+name).size}
 const a=put('trees.json',{version:1,source:gone.source,row:scene.treeRow,list}),b=put('replaced.json',gone)
 console.log(`extras: ${gone.list.length} replaced objects ${(b/1e3).toFixed(0)} kB, ${list.reduce((n,t)=>n+t.rows.length/9,0)} garden trees ${(a/1e3).toFixed(0)} kB`)

 // Which modules need not draw in the streamed town. Without this file the game starts as before.
 try{
  const first=JSON.parse(readFileSync(raw+'/start.json','utf8')),log=JSON.parse(readFileSync(raw+'/calls.json','utf8'))
  if(first.source!==gone.source||log.source!==gone.source)throw Error('belongs to another dump')
  if(first.version!==1||log.version!==1)throw Error('unknown index version')
  const name=o=>String(o||'').replace(/\.js$/,''),part=new Map(),rest={}
  for(const id of first.partIds)part.set(id,(part.get(id)||0)+1)
  for(const line of readFileSync(raw+'/replaced.txt','utf8').split('\n').filter(Boolean)){
   const [id,owner]=line.split('\t'),n=part.get(id)
   if(n>0&&name(owner)==='app'){part.set(id,n-1);continue}
   ;(rest[name(owner)]??=[]).push(id)
  }
  if([...part.values()].some(n=>n))throw Error('a base part is missing in replaced.txt')
  const mixed=new Set([...scene.liveWhy.map(r=>r[1]),...scene.lines.map(l=>name(l.owner)),
   ...scene.skipped.filter(r=>!/^(no instances|no triangles|never drawn|retired|replaced)/.test(r[3])).map(r=>r[1])])
  const whole=Object.keys(rest).filter(k=>!mixed.has(k)).sort()
  const calls=Object.fromEntries(log.calls.map(c=>[c.name,Object.fromEntries(Object.entries(c.D).map(([k,v])=>[k,v.hash]))]))
  if(Object.values(rest).flat().length+first.partIds.length!==gone.list.length)throw Error('replacement count mismatch')
  put('start.json',{version:1,source:gone.source,base:first.base,parts:first.parts,listHash:listHash(listText(gone.list)),rest,whole,signs:first.signs,calls})
  console.log(`start: ${first.partIds.length} base parts, ${whole.length} modules are wholly in the tiles`)
 }catch(e){console.warn('start.json was not written, the game starts as before: '+e.message)}
}
// The rooms behind the glass (rooms.json, rooms.bin) come from pictures, not from the dump. A new
// folder gets second names of the same files, which take no room on the disk.
export function rooms(out,from=where.cityOf('city')){
 if(existsSync(out+'/rooms/rooms.json')||!existsSync(from+'rooms/rooms.json'))return 0
 mkdirSync(out+'/rooms',{recursive:true});let n=0
 for(const f of readdirSync(from+'rooms')){n++;try{linkSync(from+'rooms/'+f,out+'/rooms/'+f)}catch{copyFileSync(from+'rooms/'+f,out+'/rooms/'+f)}}
 return n
}
// What is wrong with a cooked folder, in words. Empty: the game can use it.
export function faults(name){
 const out=where.cityOf(name),raw=where.rawOf(name),bad=[],json=f=>{try{return JSON.parse(readFileSync(f,'utf8'))}catch{bad.push('no '+f.slice(where.shelf.length+1));return null}}
 const city=json(out+'city.json'),gone=json(out+'replaced.json'),trees=json(out+'trees.json'),mat=json(out+'mat/materials.json'),rules=json(where.rulesOf(out))
 if(!city)return bad
 const hash=city.source.hash
 if(gone&&gone.source!==hash)bad.push('replaced.json belongs to another dump')
 if(existsSync(out+'start.json')&&json(out+'start.json')?.source!==hash)bad.push('start.json belongs to another dump')
 if(trees&&trees.source!==hash)bad.push('trees.json belongs to another dump')
 if(mat&&rules&&rules.hash!==mat.hash)bad.push('the rules belong to another material table')
 for(const t of [...city.tiles,city.protos,...(city.lines?[city.lines]:[]),...(city.solid?[city.solid]:[])]){let s=-1;try{s=statSync(out+t.file).size}catch{}if(s!==t.bytes)bad.push(t.file+' has '+s+' bytes, city.json says '+t.bytes)}
 if(!city.solid)bad.push('no solid.gz (step solid)')
 if(!existsSync(out+'rooms/rooms.json'))bad.push('no rooms/')
 try{const s=JSON.parse(readFileSync(raw+'replaced.json','utf8')).source;if(s!==hash)bad.push('raw is newer than the tiles')}catch{}
 return bad.length>8?[...bad.slice(0,8),'and '+(bad.length-8)+' more']:bad
}
const say=n=>{const out=where.cityOf(n),c=JSON.parse(readFileSync(out+'city.json','utf8')),bad=faults(n);console.log(`${n===where.name()?'*':' '} ${n.padEnd(12)} dump ${c.source.hash} of ${c.source.commit||'?'}, tiles ${c.hash}, ${statSync(out+'city.json').mtime.toISOString().slice(0,16).replace('T',' ')}, ${c.tiles.length} tiles ${(c.tiles.reduce((a,t)=>a+t.bytes,0)/1e6).toFixed(0)} MB${bad.length?'\n     '+bad.join('\n     '):', complete'}`)}
const KNOWN=['new','town','from','to','bake','raw','out','list','use','over']
function main(){
 // A cook takes ten minutes and most of the memory: a word it does not know never starts one.
 const odd=process.argv.slice(2).filter(a=>!KNOWN.includes(/^--([a-z]+)(=|$)/.exec(a)?.[1]))
 if(odd.length)throw Error('Not known: '+odd.join(' ')+'. Nothing was started. Options: --new, --town=NAME, --from=, --to=, --bake=, --raw=, --out=, --list, --use=NAME, --over')
 if(has('list')){for(const n of where.all())if(existsSync(where.cityOf(n)+'city.json'))say(n);else console.log('  '+n.padEnd(12)+' not finished');return}
 const use=take('use')
 if(use){
  const bad=faults(use);if(bad.length)throw Error(use+' is not complete:\n '+bad.join('\n '))
  writeFileSync('cooked.json.tmp',JSON.stringify({city:use})+'\n');renameSync('cooked.json.tmp','cooked.json')
  console.log('The next build shows '+use+'. Now: node pack.cjs --preview lead --live (or --local), then the steps after the switch in COOK-PARITY.md');return
 }
 const name=has('new')?where.next():take('town')||(has('over')?where.name():'')
 let raw=take('raw'),out=take('out')
 if(!name&&!out)throw Error('Say where to: --new makes '+where.next()+', --town=NAME goes on with one, --over cooks over '+where.name()+', the town the game shows now')
 if(name){raw??=where.rawOf(name).slice(0,-1);out??=where.cityOf(name).slice(0,-1)}
 raw??='../Assets/Cooked/raw'
 if(where.nameOf(out)===where.name()&&!has('over'))throw Error(out+' is the town the game shows now. --new makes a folder of its own, --over writes over it and leaves no way back')
 const steps={
  bake:()=>run('engine/cook/bake.mjs','--out='+raw,...(take('bake')||'').split(' ')),
  // A rule of export.js that is newer than the bake takes its objects out of the dump.
  rules:()=>run('engine/cook/rules.mjs','--raw='+raw),
  dump:()=>run('engine/test-dump.mjs',raw),
  materials:()=>run('engine/cook/materials.mjs','--raw='+raw,'--out='+out),
  table:()=>run('engine/test-materials.mjs','--raw='+raw,'--out='+out),
  // Colours that the classic look makes in shader hooks. Has to follow every fresh table.
  tone:()=>run('engine/cook/tone.mjs','--raw='+raw,'--out='+out),
  tiles:()=>run('engine/cook/pack-tiles.mjs','--raw='+raw,'--out='+out),
  extras:()=>{extras(raw,out);const n=rooms(out);if(n)console.log('rooms: '+n+' files taken over from the first town')},
  // What houses hide. Has to follow every new set of tiles.
  solid:()=>run('engine/cook/solid.mjs','--town='+out)
 }
 const names=Object.keys(steps),from=take('from')||'bake',to=take('to')||'solid'
 if(!steps[from]||!steps[to])throw Error('Steps: '+names.join(', '))
 console.log('from '+raw+' to '+out)
 for(const n of names.slice(names.indexOf(from),names.indexOf(to)+1)){const t=performance.now();console.log('=== '+n);steps[n]();console.log(`=== ${n} ${((performance.now()-t)/1e3).toFixed(0)} s, ${((performance.now()-began)/1e3).toFixed(0)} s in all`)}
 const made=where.nameOf(out);if(made&&to==='solid'){say(made);if(made!==where.name())console.log('The game still shows '+where.name()+'. To look at the new town: node pack.cjs --preview neu --live --city='+made+'; to switch: node engine/cook/cook.mjs --use='+made)}
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1])try{main()}catch(e){console.error(e.message);process.exit(1)}
