// Many teams edit one tree at the same time, so at any moment some module may be half written.
// The shared copy of the game (look-host.mjs) therefore builds from a snapshot. A module that breaks
// the build or the start of the page is taken from the last snapshot that ran, and everybody
// is told its name. The live tree itself is never written here.
//   .venv/good   the modules of the last page that started, at first those of the last commit
//   .venv/next   the snapshot of the next page
import {readdirSync,statSync,mkdirSync,copyFileSync,existsSync,utimesSync,readFileSync,rmSync} from 'node:fs'
import {execFileSync,spawn} from 'node:child_process'
import {join,dirname} from 'node:path'
const GOOD='.venv/good/',NEXT='.venv/next/',code=/\.(js|mjs|cjs|json)$/
function files(root){
 const out=[]
 for(const f of readdirSync(root||'.',{withFileTypes:true}))if(f.isFile()&&code.test(f.name))out.push(f.name)
 const walk=d=>{for(const f of readdirSync(join(root,d),{withFileTypes:true})){const p=d+'/'+f.name;if(f.isDirectory()){if(!/\/(cook|lab|[a-z]+-lab)$/.test(p))walk(p)}else if(code.test(p))out.push(p)}}
 if(existsSync(join(root,'engine')))walk('engine')
 return out
}
const same=(a,b)=>{try{const x=statSync(a),y=statSync(b);return x.size===y.size&&Math.abs(x.mtimeMs-y.mtimeMs)<5}catch{return false}}
const copy=(a,b)=>{mkdirSync(dirname(b),{recursive:true});copyFileSync(a,b);const s=statSync(a);utimesSync(b,s.atime,s.mtime)}
const sync=(from,to)=>{const list=files(from),have=new Set(list);let n=0;for(const f of list)if(!same(join(from,f),join(to,f))){copy(join(from,f),join(to,f));n++};if(existsSync(to))for(const f of files(to))if(!have.has(f))rmSync(join(to,f));return n}
if(!existsSync(GOOD+'app.js')){
 mkdirSync(GOOD,{recursive:true})
 execFileSync('git',['archive','--format=tar','-o','.venv/good.tar','HEAD'],{maxBuffer:1<<30});execFileSync('tar',['-xf','.venv/good.tar','-C','.venv/good']);rmSync('.venv/good.tar')
}
const pack=name=>new Promise(ok=>{let text='';const c=spawn(process.execPath,['pack.cjs','--preview',name,'--live','--overlay=.venv/next'],{env:{...process.env,ZV_READABLE:'1'}});c.stdout.on('data',d=>text+=d);c.stderr.on('data',d=>text+=d);c.on('close',n=>ok(n?text:''))})
const held=new Map()
// Files named in an error that differ from their last good version.
const suspects=text=>[...new Set([...text.matchAll(/(?:\.stage-[\w-]+[\\/])?((?:engine[\\/])?[\w-]+\.(?:mjs|cjs|js|json))\b/g)].map(m=>m[1].replaceAll('\\','/')))].filter(f=>existsSync(GOOD+f)&&!held.has(f)&&!same(NEXT+f,GOOD+f))
const old=(f,why)=>{copy(GOOD+f,NEXT+f);held.set(f,why.replace(/\s+/g,' ').slice(0,300))}
// again: keep the replaced modules of the last try (the page did not start) and add more.
export async function build(name,{again=false}={}){
 if(!again){held.clear();sync('',NEXT)}
 for(let i=0;i<14;i++){
  const bad=await pack(name)
  if(!bad)return {ok:true,held:[...held].map(([file,why])=>({file,why}))}
  const errors=(bad.match(/(?:ERROR|Error)[^\n]*(?:\n[^\n]*){0,3}/g)||[bad]).join('\n'),list=suspects(errors)
  // Most half written states last a few seconds: look once more before the old version is taken.
  if(i===0&&!again){await new Promise(r=>setTimeout(r,9000));sync('',NEXT);continue}
  if(!list.length)return {ok:false,error:bad.slice(-1800)}
  for(const f of list)old(f,errors)
 }
 return {ok:false,error:'the build still fails after 14 tries'}
}
// The page did not start: which changed module does the stack of the error name?
export function blame(messages,name){
 let js='';try{const html=readFileSync('../Deliverables/Preview/'+name+'.html','utf8'),src=/<script src="([^"]*app[^"]*)"/.exec(html)?.[1];js=readFileSync('../Deliverables/Local/a/'+src.split('/').pop(),'utf8')}catch{return []}
 const lines=js.split('\n'),out=[]
 for(const m of messages)for(const [,n] of m.matchAll(/:(\d+):\d+/g)){
  let k=Math.min(+n,lines.length)-1;while(k>0&&!/^\s*\/\/ .*\.(js|mjs|cjs|json)$/.test(lines[k]))k--
  const f=/([\w-]+\.(?:js|mjs|cjs|json))$/.exec(lines[k])?.[1],full=f&&(/engine[\\/][\w-]+\.\w+$/.test(lines[k])?'engine/'+f:f)
  if(full&&existsSync(GOOD+full)&&!held.has(full)&&!same(NEXT+full,GOOD+full)&&!out.includes(full))out.push(full)
 }
 return out
}
export const replace=(list,why)=>{for(const f of list)old(f,why)}
export const keep=()=>sync(NEXT,GOOD)
export const replaced=()=>[...held].map(([file,why])=>({file,why}))
