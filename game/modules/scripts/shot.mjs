// Photographs the running game in a private headless Chrome and writes JPG
// frames, so a workstream can look at its own preview build without a browser
// tab. See PRODUCTION.md.
//   node shot.mjs <name> "<preview>?<query>" [x,z,yaw,pitch[,HH:MM] ...]
// Frames go to .venv/shots/<name>/<n>.jpg. With no positions it takes one frame
// of whatever the URL shows. Extra options: --size=1600x900 --settle=2.5
// --eval="js run in the page before each frame" --library=<asset id>
// --print="js whose value is printed once after loading" --prefix=<text>
import {spawn,execFileSync} from 'node:child_process'
import {room,started,giveWay,SLOTS,LINUX,GPU,gpuEnv} from './room.mjs'
import {mkdirSync,writeFileSync,readFileSync,readdirSync,existsSync,rmSync,statSync,unlinkSync,utimesSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import WebSocket from 'ws'

const {shoot}=LINUX?{shoot:()=>null}:await import('./away.mjs')
const args=process.argv.slice(2),flags={},rest=[]
for(const a of args){const m=/^--([a-z]+)=(.*)$/.exec(a);if(m)flags[m[1]]=m[2];else rest.push(a)}
const [name,target,...views]=rest
if(!/^[a-z0-9-]{1,24}$/.test(name||'')||!target){console.error('usage: node shot.mjs <name> "<preview>?<query>" [x,z,yaw,pitch[,HH:MM] ...]');process.exit(2)}
const number='-?\\d+(?:\\.\\d+)?',bad=views.find(v=>!new RegExp(`^${number},${number}(?:,${number}){0,2}(?:,\\d{1,2}:\\d{2})?$`).test(v))
if(bad){console.error(`Bad view "${bad}". A view is x,z[,yaw[,pitch[,HH:MM]]], for example 114,-367,2.65,0 or 114,-367,2.65,0,22:30`);process.exit(2)}
const [W,H]=(flags.size||'1600x900').split('x').map(Number),settle=+(flags.settle||2.5)
const url=/^https?:/.test(target)?target:'http://127.0.0.1:8770/'+target
const out=resolve(flags.out||'.venv/shots/'+name);mkdirSync(out,{recursive:true})
// On the rented machine (Linux, away.mjs) every call is its own holder of a place.
const who=LINUX?name+'~'+process.pid:name,STALE=LINUX?70e3:9*60e3
const sleep=ms=>new Promise(r=>setTimeout(r,ms))

// A preview built before the stable core last changed still contains the old
// core, so photographing it shows a build that no longer exists. Refuse early,
// before waiting in the queue.
{
 const page=/^http:\/\/127\.0\.0\.1:8770\/([a-z0-9-]+)/.exec(url)?.[1],file=page&&resolve('../Deliverables/Preview/'+page+'.html')
 const hhmm=t=>new Date(t).toTimeString().slice(0,5)
 if(page&&!['before','lead'].includes(page)){
  if(!existsSync(file)){console.error(`No preview "${page}". Run: node pack.cjs --preview ${page}`);process.exit(4)}
  let core=0;try{core=statSync('.venv/stable/manifest.json').mtimeMs}catch{}
  const built=statSync(file).mtimeMs
  if(built<core){console.error(`Preview "${page}" was built at ${hhmm(built)}, before the stable core changed at ${hhmm(core)}. Run "node pack.cjs --preview ${page}", check it ends with "Preview build ${page}", then run this again.`);process.exit(4)}
 }
}

// While a rented machine is there, the pictures are taken on it (away.mjs). The
// output is the same. --here=1 keeps one call on this computer.
{
 const code=await shoot(name,args,/^http:\/\/127\.0\.0\.1:8770\/([a-z0-9-]+)/.exec(url)?.[1])
 if(code!==null)process.exit(code)
}

// Stops headless Chromes this tool started earlier for a workstream and that
// outlived their script (for example after a tool timeout). They are found by
// the private profile folder name, so no other browser is ever touched.
const reap=who=>{if(!LINUX)try{execFileSync('powershell',['-NoProfile','-Command',`Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | Where-Object { $_.CommandLine -like '*zv-shot-${who}-*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }`],{stdio:'ignore',timeout:30e3})}catch{}}
reap(name)

// One of three shared slots, so parallel workstreams do not exhaust GPU memory.
const slots='.venv/slots/';mkdirSync(slots,{recursive:true})
let slot=-1
const take=()=>{
 for(let i=0;i<SLOTS;i++){
  const f=slots+i;let held=null
  try{held=[readFileSync(f,'utf8'),Date.now()-statSync(f).mtimeMs]}catch{}
  if(held&&held[0]!==who&&held[1]<STALE)continue
  if(held&&held[0]===who){utimesSync(f,new Date(),new Date());return i}
  if(held){reap(held[0]);try{unlinkSync(f)}catch{}}
  try{writeFileSync(f,who,{flag:'wx'});return i}catch{}
 }
 return -1
}
// Four copies of the game at once exhaust this GPU's memory and every copy
// loses its WebGL context, so the limit of three is hard. Waiters queue in
// arrival order (a ticket file each, refreshed while waiting) so no
// workstream starves; the lead's integration checks go to the front.
const queue=slots+'queue/';mkdirSync(queue,{recursive:true})
const ticket=queue+(name==='lead'?'0':String(Date.now()))+'-'+name+'-'+process.pid
const fresh=f=>{try{return Date.now()-statSync(queue+f).mtimeMs<20e3}catch{return false}}
const first=()=>readdirSync(queue).filter(fresh).sort()[0]===ticket.slice(queue.length)
const patience=+(flags.wait||1800),began=Date.now()
writeFileSync(ticket,'')
while(Date.now()-began<patience*1e3){
 utimesSync(ticket,new Date(),new Date())
 if(first()&&await room(who)&&(slot=take())>=0){started(who);break}
 await sleep(LINUX?400:2500)
}
try{unlinkSync(ticket)}catch{}
if(slot<0){console.error('No free slot after '+patience+' s. Other workstreams are photographing; try again later.');process.exit(3)}
if(Date.now()-began>5e3)console.error('Waited '+Math.round((Date.now()-began)/1e3)+' s in the queue')
const beat=setInterval(()=>{try{utimesSync(slots+slot,new Date(),new Date())}catch{}},20e3);beat.unref()
const release=()=>{clearInterval(beat);try{if(readFileSync(slots+slot,'utf8')===who)unlinkSync(slots+slot)}catch{}}

const chrome=['/usr/bin/google-chrome','C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
// One kept profile per slot: linked shaders come from Chrome's disk cache, so a
// frame arrives much sooner. Only the holder of the slot uses the folder.
const profile=resolve('.venv/profiles/'+slot);mkdirSync(profile,{recursive:true})
try{if(LINUX)execFileSync('pkill',['-f','user-data-dir='+profile+'( |$)']);else execFileSync('powershell',['-NoProfile','-Command',`Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | Where-Object { $_.CommandLine -like '*${profile.replaceAll("'","''")}*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }`],{stdio:'ignore'})}catch{}
try{unlinkSync(join(profile,'DevToolsActivePort'))}catch{}
const child=spawn(chrome,['--headless=new','--remote-debugging-port=0','--user-data-dir='+profile,`--window-size=${W},${H}`,
 ...GPU,'--ignore-gpu-blocklist','--enable-gpu','--no-first-run','--no-default-browser-check','--disable-extensions',
 '--mute-audio','--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding',
 '--hide-scrollbars','about:blank'],{stdio:'ignore',env:gpuEnv(slot)})
let done=false
const finish=async code=>{
 if(done)return;done=true
 try{child.kill()}catch{}
 release();await sleep(600)
 process.exit(code)
}
giveWay(()=>finish(5));process.on('SIGINT',()=>finish(130));setTimeout(()=>{console.error('Timed out');finish(4)},+(flags.timeout||420)*1e3).unref()

try{
 let port=0
 for(let i=0;i<100&&!port;i++){await sleep(150);try{port=+readFileSync(join(profile,'DevToolsActivePort'),'utf8').split('\n')[0]}catch{}}
 if(!port)throw Error('Chrome did not start')
 const pages=await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
 const ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl,{perMessageDeflate:false,maxPayload:256<<20})
 await new Promise((ok,no)=>{ws.once('open',ok);ws.once('error',no)})
 let id=0;const waiting=new Map(),errors=[]
 ws.on('message',raw=>{
  const m=JSON.parse(raw)
  if(m.id&&waiting.has(m.id)){const [ok,no]=waiting.get(m.id);waiting.delete(m.id);m.error?no(Error(m.error.message)):ok(m.result)}
  // Said at once too: a page that never starts would keep its reason to itself.
  else if(m.method==='Runtime.exceptionThrown'){errors.push('exception: '+(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text).slice(0,400));if(errors.length<6)console.error(errors.at(-1))}
  else if(m.method==='Runtime.consoleAPICalled'&&(m.params.type==='error'||m.params.type==='warning'))errors.push(m.params.type+': '+m.params.args.map(a=>a.value??a.description??'').join(' ').slice(0,400))
 })
 const send=(method,params={})=>new Promise((ok,no)=>{waiting.set(++id,[ok,no]);ws.send(JSON.stringify({id,method,params}))})
 const run=async expression=>{
  const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true})
  if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text)
  return r.result.value
 }
 await send('Runtime.enable');await send('Page.enable')
 await send('Emulation.setDeviceMetricsOverride',{width:W,height:H,deviceScaleFactor:1,mobile:false})
 await send('Page.navigate',{url})
 const t0=Date.now();let ready=false
 while(Date.now()-t0<150e3){
  await sleep(1000)
  try{ready=await run(`(()=>{const b=document.getElementById('boot');return !!b&&b.hidden})()`)}catch{}
  if(ready)break
 }
 if(!ready)errors.push('game did not finish loading within 150 s')
 const info=await run(`(()=>{const c=document.createElement('canvas').getContext('webgl2'),e=c&&c.getExtension('WEBGL_debug_renderer_info');return {gpu:c?(e?c.getParameter(e.UNMASKED_RENDERER_WEBGL):'webgl2'):'none',zv:!!window.zv}})()`)
 const printed=flags.print?await run(flags.print):undefined
 // --from=<n> skips the first n views and keeps their numbering, to resume a long run.
 const skip=Math.max(0,Math.floor(+(flags.from||0)))
 const frames=[],list=(flags.print&&!views.length?[]:views.length?views:[null]).slice(skip)
 // --library=id,id,... photographs kit assets one by one in the in-game
 // library (the URL needs library=1). Frames are named <id>.jpg.
 if(flags.library){
  list.length=0
  for(const asset of flags.library.split(',')){
   const found=await run(`(()=>{const s=document.getElementById('modelList');if(!s)return false;const e=window.zv&&zv.city.kit.entries.find(e=>e.id===${JSON.stringify(asset)}),want=e?e.title:${JSON.stringify(asset)};const o=[...s.options].find(o=>o.textContent===want)||[...s.options].find(o=>o.textContent.includes(want));if(!o)return false;s.value=o.value;s.onchange&&s.onchange();return true})()`)
   if(!found){errors.push('no library entry for '+asset);continue}
   if(flags.eval)await run(flags.eval)
   await sleep(settle*1e3)
   const shot=await send('Page.captureScreenshot',{format:'jpeg',quality:86})
   const file=join(out,(flags.prefix||'')+asset+'.jpg');writeFileSync(file,Buffer.from(shot.data,'base64'))
   frames.push({file,view:'library '+asset})
  }
 }
 for(let n=0;n<list.length;n++){
  if(list[n]){
   const [x,z,yaw=0,pitch=0,time]=list[n].split(',')
   await run(`(()=>{if(!window.zv)return;${time?`{const [h,m]=${JSON.stringify(time)}.split(':').map(Number);zv.changeTime(h*60+m)}`:''};zv.moveTo(${+x},${+z},${+yaw},${+pitch})})()`)
  }
  if(flags.eval)await run(flags.eval)
  // A jump over 80 m covers the view while new materials are prepared. Wait for
  // the cover to lift, then let the view settle.
  await sleep(400)
  for(const until=Date.now()+60e3;Date.now()<until&&await run(`!document.getElementById('boot').hidden`).catch(()=>true);)await sleep(250)
  await sleep(settle*1e3)
  const fps=await run(`new Promise(r=>{let n=0,t=performance.now();const f=()=>{n++;const d=performance.now()-t;d<1200?requestAnimationFrame(f):r(Math.round(n/d*1e3))};requestAnimationFrame(f)})`)
  if(await run(`!!(window.zv&&zv.renderer.getContext().isContextLost())`)){errors.push('WebGL context was lost (GPU memory exhausted); frames from here on are not the game. Run again.');break}
  // Draw calls and triangles for one whole frame (all passes). Unlike the
  // frame rate these do not depend on what else the GPU is doing.
  const load=await run(`window.zv?new Promise(r=>{const i=zv.renderer.info;requestAnimationFrame(()=>{i.autoReset=false;i.reset();requestAnimationFrame(()=>{const o={draws:i.render.calls,triangles:i.render.triangles,textures:i.memory.textures,geometries:i.memory.geometries};i.autoReset=true;r(o)})})}):null`)
  // A busy GPU sometimes refuses one screenshot: try again before giving up,
  // and keep the frames already taken when it really fails.
  let shot=null
  for(let tries=0;tries<4&&!shot;tries++){
   try{shot=await send('Page.captureScreenshot',{format:'jpeg',quality:86})}catch(error){await sleep(1500)}
  }
  if(!shot){errors.push('Screenshot refused at view '+n+' ('+(list[n]||'url')+'); frames before it are valid. Run again with --from='+(n+skip)+'.');break}
  const file=join(out,(flags.prefix||'')+(n+skip)+'.jpg');writeFileSync(file,Buffer.from(shot.data,'base64'))
  frames.push({file,view:list[n]||'url',fps,...load})
 }
 console.log(JSON.stringify({url,loadSeconds:Math.round((Date.now()-t0)/1e3)-Math.round(list.length*(settle+1.2)),...info,printed,frames,messages:[...new Set(errors)].slice(0,25)},null,1))
 ws.close();await finish(0)
}catch(e){console.error(e.stack||e);await finish(1)}
