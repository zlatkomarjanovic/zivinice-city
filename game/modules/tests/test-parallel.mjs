// Runs every test of `npm run test:city`, several at a time, and lists the failures.
// A test starts only while the computer has 6 GB to spare, other work may need the rest.
//   node test-parallel.mjs [at once, default 3] [word that the file name must contain]
import {spawn} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {freeCommit} from './room.mjs'
const at=+(process.argv[2]||3),word=process.argv[3]||'',list=JSON.parse(readFileSync('package.json','utf8')).scripts['test:city'].split('&&').map(s=>s.trim()).filter(s=>s.includes(word))
const began=Date.now(),failed=[];let next=0,done=0
// one question at a time, so that two starts never count the same free memory
let turn=Promise.resolve()
const memory=()=>turn=turn.then(async()=>{for(let i=0;i<120;i++){const f=await freeCommit();if(f===null||f>=6)break;await new Promise(r=>setTimeout(r,3000))}await new Promise(r=>setTimeout(r,700))})
const one=command=>new Promise(ok=>{
 const [bin,...args]=command.split(/\s+/),t=Date.now(),p=spawn(bin==='node'?process.execPath:bin,args,{stdio:['ignore','pipe','pipe'],shell:bin!=='node'});let out=''
 const stop=setTimeout(()=>{out+='\nstopped after 240 s';p.kill()},240e3)
 for(const s of [p.stdout,p.stderr])s.on('data',d=>{out=(out+d).slice(-3000)})
 p.on('close',code=>{clearTimeout(stop);done++;if(code)failed.push([command,code,out.trim().split('\n').filter(l=>/error|assert|expected|actual|stopped|\.m?js:\d/i.test(l)).slice(0,6).join('\n   ')||out.slice(-400)]);const s=(Date.now()-t)/1e3;if(s>20)console.log('slow',s.toFixed(0)+' s',command);ok()})
 p.on('error',e=>{out+=e.message})
})
await Promise.all(Array.from({length:at},async()=>{while(next<list.length){const c=list[next++];await memory();await one(c)}}))
for(const [c,code,why] of failed)console.log('FAIL',c,'exit',code,'\n  ',why)
console.log(done-failed.length+' of '+list.length+' passed in '+((Date.now()-began)/1e3).toFixed(0)+' s')
process.exit(failed.length?1:0)
