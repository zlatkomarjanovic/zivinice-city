// Private headless Chrome on the real GPU, driven over the DevTools protocol.
// Used by perf.mjs and the traversal testers. Shares the GPU slots of shot.mjs,
// because three copies of the city are the most this graphics card holds.
import {spawn,execFileSync} from 'node:child_process'
import {mkdirSync,writeFileSync,readFileSync,readdirSync,existsSync,rmSync,statSync,unlinkSync,utimesSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import WebSocket from 'ws'
import {room,started,giveWay,LINUX,GPU,gpuEnv} from './room.mjs'
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
const slots='.venv/slots/',queue=slots+'queue/'
// The cook of the town draws nothing, so it does not take a place on the
// graphics card. It has one lane of its own and waits for free memory instead.
async function cookLane(name){
 mkdirSync(slots,{recursive:true})
 const f=slots+'cook'
 for(const began=Date.now();Date.now()-began<1800e3;await sleep(2000)){
  try{if(Date.now()-statSync(f).mtimeMs>9*60e3)unlinkSync(f)}catch{}
  if(existsSync(f)||!await room(name,{cook:true}))continue
  try{writeFileSync(f,name,{flag:'wx'})}catch{continue}
  started(name)
  const beat=setInterval(()=>{try{utimesSync(f,new Date(),new Date())}catch{}},20e3);beat.unref()
  return Object.assign(()=>{clearInterval(beat);try{unlinkSync(f)}catch{}},{slot:'cook'})
 }
 throw Error('No room for the cook after 30 minutes')
}
async function reserve(name,lead){
 if(name==='bake')return cookLane(name)
 mkdirSync(queue,{recursive:true})
 const ticket=queue+(lead?'0':String(Date.now()))+'-'+name+'-'+process.pid
 writeFileSync(ticket,'')
 const fresh=f=>{try{return Date.now()-statSync(queue+f).mtimeMs<20e3}catch{return false}}
 try{
  for(const began=Date.now();Date.now()-began<1800e3;await sleep(2000)){
   utimesSync(ticket,new Date(),new Date())
   if(readdirSync(queue).filter(fresh).sort()[0]!==ticket.slice(queue.length)||!await room(name))continue
   for(let i=0;i<3;i++){
    const f=slots+i
    try{if(Date.now()-statSync(f).mtimeMs>9*60e3)unlinkSync(f)}catch{}
    try{writeFileSync(f,name,{flag:'wx'})}catch{continue}
    started(name)
    const beat=setInterval(()=>{try{utimesSync(f,new Date(),new Date())}catch{}},20e3);beat.unref()
    return Object.assign(()=>{clearInterval(beat);try{if(readFileSync(f,'utf8')===name)unlinkSync(f)}catch{}},{slot:i})
   }
  }
 }finally{try{unlinkSync(ticket)}catch{}}
 throw Error('No free GPU slot after 30 minutes')
}
// inject: script source that runs in the page before any of its own scripts.
// warm: keep a browser profile per GPU slot, so linked shader programs come from
// Chrome's disk cache. Use it for looking at frames, never for cold load numbers.
export async function open({name,width=1280,height=720,inject='',flags=[],lead=false,warm=false,timeout=600,leave={commit:4,physical:4}}){
 const release=await reserve(name,lead)
 const chrome=['/usr/bin/google-chrome','C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
 const profile=warm?resolve('.venv/profiles/'+release.slot):join(tmpdir(),'zv-perf-'+name+'-'+process.pid)
 if(warm){
  // Only the holder of the slot uses this folder, so anything still open on it is a leftover of these tools.
  mkdirSync(profile,{recursive:true})
  if(!LINUX)try{execFileSync('powershell',['-NoProfile','-Command',`Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | Where-Object { $_.CommandLine -like '*${profile.replaceAll("'","''")}*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }`],{stdio:'ignore'})}catch{}
  try{unlinkSync(join(profile,'DevToolsActivePort'))}catch{}
 }
 const child=spawn(chrome,['--headless=new','--remote-debugging-port=0','--user-data-dir='+profile,`--window-size=${width},${height}`,
  ...GPU,'--ignore-gpu-blocklist','--enable-gpu','--enable-unsafe-webgpu','--no-first-run','--no-default-browser-check','--disable-extensions',
  '--mute-audio','--disable-background-timer-throttling','--disable-renderer-backgrounding','--hide-scrollbars','--enable-precise-memory-info',...flags,'about:blank'],{stdio:'ignore',env:gpuEnv(release.slot??0)})
 let closed=false,shut=null,calm=null
 const close=async()=>{
  if(closed)return;closed=true;calm?.()
  clearTimeout(guard);process.off('SIGINT',stop)
  if(warm)try{await Promise.race([shut?.(),sleep(2500)])}catch{}
  try{child.kill()}catch{}
  await sleep(700);release()
  if(!warm)try{rmSync(profile,{recursive:true,force:true})}catch{}
 }
 const stop=async()=>{await close();process.exit(130)}
 const guard=setTimeout(async()=>{console.error('Timed out after '+timeout+' s');await close();process.exit(4)},timeout*1e3);guard.unref()
 process.on('SIGINT',stop)
 calm=giveWay(async()=>{await close();process.exit(5)},leave)
 try{
  let port=0
  for(let i=0;i<100&&!port;i++){await sleep(150);try{port=+readFileSync(join(profile,'DevToolsActivePort'),'utf8').split('\n')[0]}catch{}}
  if(!port)throw Error('Chrome did not start')
  const pages=await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
  const ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl,{perMessageDeflate:false,maxPayload:1<<30})
  await new Promise((ok,no)=>{ws.once('open',ok);ws.once('error',no)})
  let id=0;const waiting=new Map(),messages=[],network={requests:0,bytes:0,list:[]},urls=new Map(),listeners=new Map()
  ws.on('message',raw=>{
   const m=JSON.parse(raw)
   if(m.id&&waiting.has(m.id)){const [ok,no]=waiting.get(m.id);waiting.delete(m.id);m.error?no(Error(m.error.message)):ok(m.result);return}
   const p=m.params
   if(m.method==='Runtime.exceptionThrown')messages.push('exception: '+(p.exceptionDetails.exception?.description||p.exceptionDetails.text).slice(0,500))
   else if(m.method==='Runtime.consoleAPICalled'&&(p.type==='error'||p.type==='warning'))messages.push(p.type+': '+p.args.map(a=>a.value??a.description??'').join(' ').slice(0,500))
   else if(m.method==='Network.requestWillBeSent')urls.set(p.requestId,[p.request.url,p.timestamp])
   else if(m.method==='Network.loadingFinished'){const [url,t]=urls.get(p.requestId)||[];network.requests++;network.bytes+=p.encodedDataLength;network.list.push({url:(url||'').slice(0,140),bytes:p.encodedDataLength,ms:Math.round((p.timestamp-t)*1e3),end:p.timestamp})}
   listeners.get(m.method)?.(p)
  })
  const send=(method,params={})=>new Promise((ok,no)=>{waiting.set(++id,[ok,no]);ws.send(JSON.stringify({id,method,params}))})
  shut=()=>send('Browser.close')
  const run=async expression=>{
   const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true})
   if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text)
   return r.result.value
  }
  await send('Runtime.enable');await send('Page.enable');await send('Network.enable')
  await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false})
  if(inject)await send('Page.addScriptToEvaluateOnNewDocument',{source:inject})
  return {send,run,messages,network,on:(k,f)=>listeners.set(k,f),close,sleep}
 }catch(error){await close();throw error}
}
