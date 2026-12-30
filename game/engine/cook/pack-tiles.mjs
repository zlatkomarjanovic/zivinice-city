// Cook, second half in one command: raw dump to shipped tiles.
//   node engine/cook/pack-tiles.mjs                 ../Assets/Cooked/raw to ../Assets/Cooked/city
//   --raw=DIR --out=DIR      other folders
//   --materials=FILE         rules of materials.mjs, default those of the town in --out (where.cjs)
//   --now                    do not wait for free memory or for the owner to stop looking
//   --packonly               only compress what an earlier run left with --keep
//   --keep                   leave the uncompressed files in <out>/.raw
// Any other option goes to tiles.rs (--rays=, --threads=, --only=, --no-sky, --no-split).
// Builds tiles.rs when it changed, runs it, compresses the files on all threads and
// writes city.json last, so a reader never sees an index without its files. Other
// files in the folder (texture arrays, material table) are not touched.
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import {fileURLToPath} from 'node:url'
import {existsSync,mkdirSync,readFileSync,writeFileSync,renameSync,rmSync,statSync} from 'node:fs'
import {join,resolve} from 'node:path'
import os from 'node:os'
import where from './where.cjs'
if(!isMainThread){
 const {raw,out}=workerData
 parentPort.on('message',([k,from,to])=>{
  const data=readFileSync(join(raw,from)),packed=gzipSync(data,{level:9,memLevel:9})
  // The header byte for the operating system is the only one that is not content.
  packed[9]=255
  writeFileSync(join(out,to),packed)
  parentPort.postMessage([k,packed.length,createHash('sha256').update(data).digest('hex').slice(0,12)])
 })
}else{
 const root=fileURLToPath(new URL('../..',import.meta.url)),began=performance.now()
 const take=k=>process.argv.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3)
 const raw=resolve(take('raw')||where.raw),out=resolve(take('out')||where.city)
 const own=/^--(raw|out|materials|keep|packonly|now)\b/,rest=process.argv.slice(2).filter(a=>!own.test(a))
 const rules=take('materials')??where.rulesOf(out)
 const source=['tiles.rs','simplify.rs'].map(f=>join(root,'engine/cook',f)),exe=join(root,'.venv/cook/tiles.exe')
 if(!existsSync(exe)||source.some(f=>statSync(f).mtimeMs>statSync(exe).mtimeMs)){
  mkdirSync(join(root,'.venv/cook'),{recursive:true})
  const rustc=join(os.homedir(),'.cargo/bin/rustc'+(process.platform==='win32'?'.exe':''))
  const r=spawnSync(rustc,['--edition=2021','-O','-C','target-cpu=native',source[0],'-o',exe],{encoding:'utf8'})
  if(r.status)throw Error('tiles.rs does not compile\n'+(r.stderr||r.error))
 }
 const args=[raw,out,...rest]
 // The table counts materials by their place in the dump. One that belongs to another dump
 // would hand out wrong materials without any error, so it is refused.
 // --materials= (empty) cooks without a table: ids are then the numbers of the dump.
 const packonly=process.argv.includes('--packonly')
 if(!packonly&&rules&&existsSync(rules)){
  const table=JSON.parse(readFileSync(rules,'utf8')),has=Object.keys(table).filter(k=>/^\d+$/.test(k)).length,list=JSON.parse(readFileSync(join(raw,'scene.json'),'utf8')).materials
  // Same mark as sceneMark in materials.mjs, written out here because that file loads sharp.
  const mark=createHash('sha256').update(list.map(m=>m.key).join('\n')).digest('hex').slice(0,16)
  if(has!==list.length||table.scene&&table.scene!==mark)throw Error(`${rules} was made for another dump (${has} materials, the dump has ${list.length}). Run engine/cook/materials.mjs for this dump first, or cook with --materials=`)
  args.push('--materials='+rules)
 }else if(!packonly&&rules)console.warn('no material table yet: ids are the numbers of the dump, uv stay as they are')
 // --packonly takes the .raw folder an earlier run left behind with --keep.
 if(!packonly){
  // Room for the cook (up to 3.3 GB for the whole town) and 3 GB for the owner's own programs,
  // and never while the owner looks at the game. --now starts at once.
  if(!process.argv.includes('--now')&&existsSync(join(root,'room.mjs'))){
   const from=process.cwd();process.chdir(root);const {freeCommit,watched,GROWING}=await import(new URL('../../room.mjs',import.meta.url)),base=3.6+Math.min(3,statSync(join(raw,'geo.bin')).size/4e8)
   for(let told=false;;told=true){
    // A copy of the game that has just started still takes most of its 8 to 10 GB.
    let since=1e9;try{since=Date.now()-statSync('.venv/slots/last-start').mtimeMs}catch{}
    const need=base+(since<GROWING?8:0),free=await freeCommit();if(!watched()&&(free===null||free>=need))break;if(!told)console.log(`waiting: ${need.toFixed(1)} GB needed, ${free?.toFixed(1)} GB free`);await new Promise(ok=>setTimeout(ok,10e3))}
   process.chdir(from)
  }
  const r=spawnSync(exe,args,{stdio:'inherit'})
  if(r.status!==0)throw Error('tiles.exe ended with '+(r.status??r.signal))
 }
 const index=JSON.parse(readFileSync(join(out,'.raw/index.json'),'utf8')),next=join(out,'.new')
 rmSync(next,{recursive:true,force:true})
 for(const l of [0,1,2])mkdirSync(join(next,String(l)),{recursive:true})
 const jobs=index.tiles.map(t=>[t.from,`${t.level}/${t.i}_${t.j}.zt`,t.raw]);jobs.push(['protos.bin','protos.zt',statSync(join(out,'.raw/protos.bin')).size])
 const wires=index.lines.length>0;if(wires)jobs.push(['lines.bin','lines.gz',statSync(join(out,'.raw/lines.bin')).size])
 const order=jobs.map((_,k)=>k).sort((a,b)=>jobs[b][2]-jobs[a][2]),done=[]
 await Promise.all(Array.from({length:Math.min(os.availableParallelism(),jobs.length)},()=>new Promise((ok,fail)=>{
  const w=new Worker(new URL(import.meta.url),{workerData:{raw:join(out,'.raw'),out:next}})
  const give=()=>{const k=order.shift();if(k===undefined){w.terminate().then(ok);return}w.postMessage([k,jobs[k][0],jobs[k][1]])}
  w.on('message',([k,bytes,hash])=>{done[k]={bytes,hash};give()});w.on('error',fail);give()
 })))
 const tiles=index.tiles.map((t,k)=>({level:t.level,i:t.i,j:t.j,file:jobs[k][1],bytes:done[k].bytes,raw:t.raw,tris:t.tris,verts:t.verts,rows:t.rows,box:t.box,hash:done[k].hash}))
 const pi=index.tiles.length,last=done[pi],wire=done[pi+1],bounds=[0,1,2,3,4,5].map(c=>tiles.reduce((a,t)=>c<3?Math.min(a,t.box[c]):Math.max(a,t.box[c]),c<3?Infinity:-Infinity))
 const {seconds,...stats}=index.stats
 const city={version:1,hash:createHash('sha256').update(done.map(d=>d.hash).join('')).digest('hex').slice(0,16),source:index.source,
  step:1/256,tile:128,bounds,materials:index.materials,
  levels:[{level:0,size:128,cell:32},{level:1,size:128,cell:128},{level:2,size:512,cell:128}],tiles,
  protos:{file:'protos.zt',bytes:last.bytes,raw:jobs[pi][2],hash:last.hash,list:index.protos},lines:wires?{file:'lines.gz',bytes:wire.bytes,raw:jobs[pi+1][2],hash:wire.hash,list:index.lines}:null,stats:{...stats,families:index.families}}
 for(const f of ['0','1','2','protos.zt',...(wires?['lines.gz']:[])]){const to=join(out,f),old=to+'.old';rmSync(old,{recursive:true,force:true});if(existsSync(to))renameSync(to,old);renameSync(join(next,f),to);rmSync(old,{recursive:true,force:true})}
 writeFileSync(join(next,'city.json'),JSON.stringify(city).replaceAll('{"level":','\n{"level":'));renameSync(join(next,'city.json'),join(out,'city.json'))
 rmSync(next,{recursive:true,force:true});if(!process.argv.includes('--keep'))rmSync(join(out,'.raw'),{recursive:true,force:true})
 const mb=v=>(v/1e6).toFixed(2).padStart(8)+' MB'
 for(const l of city.levels){const t=tiles.filter(t=>t.level===l.level),s=k=>t.reduce((a,t)=>a+t[k],0),big=t.reduce((a,t)=>t.bytes>a.bytes?t:a,{bytes:0})
  console.log(`level ${l.level}: ${String(t.length).padStart(5)} tiles ${mb(s('bytes'))} packed ${mb(s('raw'))} raw ${(s('tris')/1e6).toFixed(2).padStart(7)} M triangles, largest ${big.file} ${mb(big.bytes)}`)}
 console.log(`protos : ${String(index.protos.length).padStart(5)} kinds ${mb(last.bytes)} packed; city.json ${mb(statSync(join(out,'city.json')).size)}; hash ${city.hash}; ${((performance.now()-began)/1e3).toFixed(1)} s`)
}
