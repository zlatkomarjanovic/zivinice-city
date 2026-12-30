// Limits how many copies of the game are open in browser tabs at once, so
// parallel workstreams do not exhaust GPU memory. See PRODUCTION.md.
//   node slot.mjs acquire <name>   exit 0 and prints the slot, or exit 1 when all are busy
//   node slot.mjs release <name>
import {mkdirSync,writeFileSync,readFileSync,statSync,unlinkSync,utimesSync} from 'node:fs'
const dir='.venv/slots/',max=3,stale=9*60e3,[,,verb,name]=process.argv
if(!/^[a-z0-9-]{1,24}$/.test(name||''))throw Error('Name must use a-z, 0-9 and hyphen')
mkdirSync(dir,{recursive:true})
const owner=f=>{try{return [readFileSync(f,'utf8'),Date.now()-statSync(f).mtimeMs]}catch{return null}}
for(let i=0;i<max;i++){
 const f=dir+i,held=owner(f)
 if(verb==='release'){if(held?.[0]===name)unlinkSync(f);continue}
 if(held&&held[0]!==name&&held[1]<stale)continue
 if(held&&held[0]===name){utimesSync(f,new Date(),new Date());console.log('slot',i);process.exit(0)}
 if(held)try{unlinkSync(f)}catch{}
 try{writeFileSync(f,name,{flag:'wx'});console.log('slot',i);process.exit(0)}catch{}
}
if(verb==='release')console.log('released')
else{console.log('busy');process.exit(1)}
