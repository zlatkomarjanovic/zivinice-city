// Is there memory for one more copy of the game? One place protects the graphics
// card, but the whole computer can still run out: Windows then refuses memory to
// every program and a running copy loses its picture. A copy grows to 8 to 10 GB
// (page plus graphics process) while it loads, so a copy
// starts only while no other runs. 4 GB always stay free for the owner's own
// programs: on 23 December 2026 a shortage closed their browser. Used by shot.mjs and chrome.mjs.
import {execFile} from 'node:child_process'
import {readFileSync,writeFileSync,statSync} from 'node:fs'
const slots='.venv/slots/',last=slots+'last-start'
// 26 December 2026, asked for by the owner: one heavy thing at a time on this computer. A copy with
// the classic town (the cook, or ZV_CLASSIC=1) was seen with 15 GB, one with tiles takes less.
// Measured 27 December 2026: closing the copy with tiles gave back 6.0 GB of RAM (5.7 to 11.7 free).
// 6 plus the 4 that stay free for the owner make 10. The copy still gives way by itself (giveWay).
export const NEED=10,CLASSIC=17,GROWING=75e3
// The bake draws nothing: no pictures on the card, no shadow maps. bake.mjs measures the private
// memory of its Chrome and leaves the peak in bake-memory.json. Needed is that peak, the 4 GB of
// giveWay and half a GB of play. Without a measurement 12: an estimate from the parts of a copy
// (page 4.5 to 5 GB, graphics process up to 1, browser and writing 0.5, plus 4 and some play).
export const BAKE=(()=>{try{const p=JSON.parse(readFileSync('../Assets/Cooked/bake-memory.json','utf8')).peak;return p>2?p+4.5:12}catch{return 12}})()
// The rented Linux machine (away.mjs) has two cards of 24 GB and 248 GB of memory.
export const LINUX=process.platform==='linux',SLOTS=LINUX?+(process.env.ZV_SLOTS||12):1
export const GPU=LINUX?['--no-sandbox','--use-angle='+(process.env.ZV_ANGLE||'gl-egl')]:['--use-angle=d3d11']
// Odd places draw on the second card: hide-card.so hides the first one from that Chrome.
export const gpuEnv=slot=>LINUX&&process.env.ZV_HIDE!=='0'?{...process.env,LD_PRELOAD:'/work/hide-card.so',ZV_HIDDEN_CARD:slot%2?'/dev/nvidia0':'/dev/nvidia3'}:process.env
// Free memory for new programs in GB: what Windows can still hand out, plus what the
// page file may still grow to within the limit set on this computer. physical: free RAM.
export const memory=()=>new Promise(ok=>execFile('powershell',['-NoProfile','-Command','$o=Get-CimInstance Win32_OperatingSystem;$g=0;foreach($s in Get-CimInstance Win32_PageFileSetting){$u=Get-CimInstance Win32_PageFileUsage|?{$_.Name -eq $s.Name};if($s.MaximumSize -gt $u.AllocatedBaseSize){$g+=$s.MaximumSize-$u.AllocatedBaseSize}};"$($o.FreeVirtualMemory) $($o.FreePhysicalMemory) $g"'],{timeout:15e3,windowsHide:true},(e,out)=>{const [v,p,g]=String(out||'').trim().split(/\s+/).map(Number);ok(e||!v?null:{commit:v/1048576+(g||0)/1024,physical:p/1048576})}))
export const freeCommit=()=>memory().then(m=>m&&m.commit)
// A running copy gives way before the owner's own programs run short. It stops only itself.
export function giveWay(stop,{commit=4,physical=4}={}){
 if(LINUX)return ()=>{}
 let low=0,busy=false
 const timer=setInterval(async()=>{
  if(busy)return;busy=true
  const m=await memory();busy=false
  low=m&&(m.commit<commit||m.physical<physical)?low+1:0
  if(low>=2){clearInterval(timer);console.error(`Memory is short (${m.commit.toFixed(1)} GB to hand out, ${m.physical.toFixed(1)} GB RAM): this copy stops, run it again later`);stop()}
 },6000);timer.unref()
 return ()=>clearInterval(timer)
}
const held=(now=Date.now())=>[0,1,2].flatMap(i=>{try{return now-statSync(slots+i).mtimeMs<9*60e3?[readFileSync(slots+i,'utf8')]:[]}catch{return []}})
const LOOKS=/^(viewer|owner)$/
// While a person looks at the game (hold.mjs), no other copy or cook should run.
export const watched=()=>held().some(n=>LOOKS.test(n))
// busy: other test copies, without the places kept for the person.
export function verdict({free,busy,since,person=false,cook=false}){
 if(busy||person)return false
 if(free===null)return false
 return free>=(cook?BAKE:process.env.ZV_CLASSIC?CLASSIC:NEED)
}
export async function room(name,{cook=false}={}){
 if(LINUX)return +/MemAvailable:\s+(\d+)/.exec(readFileSync('/proc/meminfo','utf8'))[1]/1048576>25
 const all=held().filter(n=>n!==name),busy=all.filter(n=>!LOOKS.test(n)).length
 // The cook and a copy never run together.
 try{if(!cook&&Date.now()-statSync(slots+'cook').mtimeMs<9*60e3)return false}catch{}
 let since=1e9;try{since=Date.now()-statSync(last).mtimeMs}catch{}
 const m=await memory()
 if(!m||m.physical<(cook?BAKE:NEED))return false
 return verdict({free:m.commit,busy,since,person:all.length>busy,cook})
}
export const started=name=>{try{writeFileSync(last,name)}catch{}}
