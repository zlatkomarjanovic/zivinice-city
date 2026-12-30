// Renders a minute of the town for several situations with the engine of the game in
// an OfflineAudioContext, in a small headless Chrome without the game.
//   node sound/mix.mjs [seconds=60] [situation ...]
// Writes .venv/scratch/sound/mix/<name>.wav and checks.json. sound/measure.py reads them.
import {spawn} from 'node:child_process'
import http from 'node:http'
import fs from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
import WebSocket from 'ws'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const [length=60,...only]=process.argv.slice(2),out='.venv/scratch/sound/mix/';fs.mkdirSync(out,{recursive:true})
const js=(await build({entryPoints:['sound/mix-page.js'],bundle:true,write:false,format:'iife'})).outputFiles[0].text
const server=http.createServer((q,r)=>{
 if(q.url==='/')return r.writeHead(200,{'content-type':'text/html'}).end('<!doctype html><title>mix</title><script src="/x.js"></script>')
 if(q.url==='/x.js')return r.writeHead(200,{'content-type':'text/javascript'}).end(js)
 const f='../Deliverables/Local'+q.url;if(/^\/a\/sound-[a-z0-9_.-]+$/.test(q.url)&&fs.existsSync(f))return r.end(fs.readFileSync(f))
 r.writeHead(404).end()
})
await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
const chrome=['/usr/bin/google-chrome','C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync)
const profile=join(tmpdir(),'zv-sound-'+process.pid),sleep=ms=>new Promise(r=>setTimeout(r,ms))
const child=spawn(chrome,['--headless=new','--remote-debugging-port=0','--user-data-dir='+profile,'--disable-gpu','--mute-audio','--no-first-run','--disable-extensions','about:blank'],{stdio:'ignore'})
let code=0
try{
 let port=0;for(let i=0;i<100&&!port;i++){await sleep(150);try{port=+fs.readFileSync(join(profile,'DevToolsActivePort'),'utf8').split('\n')[0]}catch{}}
 const page=(await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(p=>p.type==='page')
 const ws=new WebSocket(page.webSocketDebuggerUrl,{perMessageDeflate:false,maxPayload:1<<30});await new Promise((ok,no)=>{ws.once('open',ok);ws.once('error',no)})
 let id=0;const waiting=new Map();ws.on('message',m=>{m=JSON.parse(m);if(m.method==='Runtime.exceptionThrown')console.error(m.params.exceptionDetails.exception?.description);if(m.method==='Runtime.consoleAPICalled')console.log(...m.params.args.map(a=>a.value??a.description));waiting.get(m.id)?.(m)})
 const send=(method,params={})=>new Promise(ok=>{waiting.set(++id,ok);ws.send(JSON.stringify({id,method,params}))})
 const run=async e=>{const m=await send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true});if(m.result?.exceptionDetails)throw Error(m.result.exceptionDetails.exception?.description);return m.result?.result?.value}
 await send('Runtime.enable');await send('Page.enable');await send('Page.navigate',{url:`http://127.0.0.1:${server.address().port}/`});await sleep(700)
 const checks=await run('checks()');fs.writeFileSync(out+'checks.json',JSON.stringify(checks,null,1));console.log('checks',JSON.stringify(checks))
 for(const name of only.length?only:await run('Object.keys(SITUATIONS)')){
  const r=await run(`render(${JSON.stringify(name)},${+length})`)
  const pcm=Buffer.from(r.pcm,'base64'),h=Buffer.alloc(44);h.write('RIFF',0);h.writeUInt32LE(36+pcm.length,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(2,22);h.writeUInt32LE(r.rate,24);h.writeUInt32LE(r.rate*4,28);h.writeUInt16LE(4,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(pcm.length,40)
  fs.writeFileSync(out+name+'.wav',Buffer.concat([h,pcm]));delete r.pcm;fs.writeFileSync(out+name+'.json',JSON.stringify(r));console.log(name,JSON.stringify(r))
 }
 ws.close()
}catch(e){console.error(e);code=1}
child.kill();server.close();await sleep(500);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}
process.exit(code)
