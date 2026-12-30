// One heavy command at a time on this computer (owner's rule, BRIEF-MASTER.md section 02).
//   node heavy.mjs node geo-check.mjs --no-files
// Waits for its turn and for 5 GB of free memory, then runs the command and hands on its exit code.
import {spawn} from 'node:child_process'
import {writeFileSync,readFileSync,unlinkSync,statSync,utimesSync,mkdirSync} from 'node:fs'
import {freemem} from 'node:os'
import {fileURLToPath} from 'node:url'
const lock=fileURLToPath(new URL('.venv/slots/heavy',import.meta.url)),[cmd,...args]=process.argv.slice(2)
if(!cmd)throw Error('node heavy.mjs <command> [arguments]')
mkdirSync(fileURLToPath(new URL('.venv/slots',import.meta.url)),{recursive:true})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),began=Date.now();let told=0
for(;;){
 try{if(Date.now()-statSync(lock).mtimeMs>60e3)unlinkSync(lock)}catch{}
 // With the shared copy of the game open there is less left: 4 GB are enough to begin then.
 let open=false;try{open=Date.now()-statSync(lock.replace(/heavy$/,'0')).mtimeMs<60e3}catch{}
 if(freemem()/2**30>(open?4:5))try{writeFileSync(lock,process.pid+' '+[cmd,...args].join(' ').slice(0,200),{flag:'wx'});break}catch{}
 if(Date.now()-told>30e3){told=Date.now();let who='';try{who=readFileSync(lock,'utf8')}catch{};console.error(`waiting for a turn, ${((Date.now()-began)/1e3).toFixed(0)} s, ${(freemem()/2**30).toFixed(1)} GB free ${who}`)}
 if(Date.now()-began>1500e3)throw Error('no turn after 25 minutes')
 await sleep(700)
}
const beat=setInterval(()=>{try{utimesSync(lock,new Date(),new Date())}catch{}},10e3)
const free=()=>{clearInterval(beat);try{unlinkSync(lock)}catch{}}
const child=spawn(cmd==='node'?process.execPath:cmd,args,{stdio:'inherit'})
process.on('SIGINT',()=>{child.kill();free();process.exit(130)});process.on('SIGTERM',()=>{child.kill();free();process.exit(143)})
child.on('close',code=>{free();process.exit(code??1)})
child.on('error',e=>{free();console.error(e.message);process.exit(1)})
