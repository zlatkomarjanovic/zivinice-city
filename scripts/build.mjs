import {fileURLToPath} from 'node:url'
import {mkdirSync,readFileSync,writeFileSync,readdirSync,copyFileSync,cpSync,existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {resolve,basename,join} from 'node:path'
import {createHash} from 'node:crypto'

process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const dir=resolve('.build/game')
const env={...process.env,ZV_OUT:resolve('dist')}
mkdirSync(dir,{recursive:true})
// Reproduce the flat paths expected by legacy tooling in a generated directory.
// Each production file has only one editable source in the repository.
const outputs=new Set()
function add(file,dest=basename(file)){
 if(outputs.has(dest))throw Error('Duplicate module '+dest)
 outputs.add(dest)
 const path=join(dir,dest)
 if(file.startsWith('playground/')){
  const code=readFileSync(file,'utf8').replace(/from '(\.\.?\/[^']+)'/g,(_,p)=>{
   const leaf=basename(p)
   return "from './"+(leaf==='gzip.js'?'engine/':'')+leaf+"'"
  })
  writeFileSync(path,code)
 }else copyFileSync(file,path)
}
for(const name of readdirSync('game')){
 if(name==='modules')continue
 cpSync('game/'+name,join(dir,name),{recursive:true})
}
for(const group of readdirSync('game/modules')){
 const base='game/modules/'+group
 for(const file of readdirSync(base)){
  if(file==='dzeno-kud.webp'||file==='nesib-cast.webp')continue
  add(base+'/'+file)
 }
}
for(const group of readdirSync('playground/src')){
 const base='playground/src/'+group
 for(const file of readdirSync(base))add(base+'/'+file,(['drone-clearance.js','gzip.js'].includes(file)?'engine/':'')+file)
}
for(const file of readdirSync('docs/city'))add('docs/city/'+file)
const pins=JSON.parse(readFileSync(join(dir,'public-world.json'),'utf8'))
// Reference art stays on the original game host. Verify the pinned hash.
await Promise.all(['dzeno-kud.webp','nesib-cast.webp'].map(async file=>{
 const name=Object.keys(pins.cdn).find(k=>k.startsWith(file.slice(0,-5)+'-'))
 const path=join(dir,file)
 const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
 if(existsSync(path)&&hash(readFileSync(path))===pins.cdn[name])return
 const response=await fetch(pins.host+'/w/'+name,{signal:AbortSignal.timeout(30000)})
 if(!response.ok)throw Error(file+' HTTP '+response.status)
 const bytes=Buffer.from(await response.arrayBuffer())
 if(hash(bytes)!==pins.cdn[name])throw Error('Invalid image '+file)
 writeFileSync(path,bytes)
}))
for(const task of ['production.cjs',...(process.argv.includes('--verify')?['test-release-cdn.cjs']:[])]){
 execFileSync(process.execPath,[task],{cwd:dir,env,stdio:'inherit'})
}
