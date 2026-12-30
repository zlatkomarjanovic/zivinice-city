// Measures the scroll tour in a browser of its own. Serves the folder itself.
//   node heavy.mjs node web-tour/measure-tour.mjs <label> <folder> [--net=50] [--size=1280x720] [--only=load,scroll,stops,sliders,leave] [--phone] [--profile] [--profile=load] [--profile=both] [--trace]
// Results: .venv/perf/tour-<label>.json, pictures of the stops: ../Deliverables/QA/perf/tour/<label>/
import {createServer} from 'node:http'
import {createReadStream,existsSync,readFileSync,statSync,mkdirSync,writeFileSync} from 'node:fs'
import {brotliCompressSync,constants} from 'node:zlib'
import {extname,join,resolve} from 'node:path'
import {open} from '../chrome.mjs'
const flags={},rest=[];for(const a of process.argv.slice(2)){const m=/^--(\w+)(?:=(.*))?$/.exec(a);if(m)flags[m[1]]=m[2]??'1';else rest.push(a)}
const [label,folder]=rest;if(!label||!folder)throw Error('node web-tour/measure-tour.mjs <label> <folder>')
const parts=(flags.only||'load,scroll,stops,sliders,leave').split(','),phone=!!flags.phone
const [width,height]=(flags.size||(phone?'390x844':'1280x720')).split('x').map(Number)
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.jpg':'image/jpeg','.webp':'image/webp','.png':'image/png','.ttf':'font/ttf'},packed=new Map()
const serve=(base,port,data)=>new Promise(ok=>{const s=createServer((q,r)=>{
 let p=decodeURIComponent(q.url.split('?')[0]);if(data)p=p.replace(/^\/tour\//,'/');if(p==='/')p='/index.html'
 if(!data&&/^\/igra\/?$/.test(p)){r.writeHead(200,{'Content-Type':types['.html']});r.end('<!doctype html><title>igra</title><a id="tourReturn">Tura</a><script>document.getElementById("tourReturn").href="/#stop-"+new URLSearchParams(location.search).get("tour")</script>');return}
 const f=join(base,p);if(p.includes('..')||!existsSync(f)||!statSync(f).isFile()){r.writeHead(404);r.end();return}
 const e=extname(f),h={'Content-Type':types[e]||'application/octet-stream','Access-Control-Allow-Origin':'*','Cache-Control':data||/-[0-9a-f]{14,16}\.(dat|js|png)$/.test(p)?'public, max-age=31536000, immutable':'public, max-age=0, must-revalidate',ETag:'"'+statSync(f).mtimeMs+'"'}
 if(q.headers['if-none-match']===h.ETag){r.writeHead(304,h);r.end();return}
 if(['.html','.js','.css'].includes(e)){const k=f+statSync(f).mtimeMs;if(!packed.has(k))packed.set(k,brotliCompressSync(readFileSync(f),{params:{[constants.BROTLI_PARAM_QUALITY]:5}}));const b=packed.get(k);r.writeHead(200,{...h,'Content-Encoding':'br','Content-Length':b.length});r.end(b);return}
 r.writeHead(200,{...h,'Content-Length':statSync(f).size});createReadStream(f).pipe(r)
}).listen(port,'127.0.0.1',()=>ok(s))})
await serve(resolve(folder),8815,false);await serve(resolve('.venv/live-old/tour'),8816,true)
const inject=`if(top===window&&location.protocol!=='about:'){const M=window.__m={long:[],marks:{},phases:[],on:false,gaps:[],cpu:[],at:[]}
 try{new PerformanceObserver(l=>{for(const e of l.getEntries())M.long.push([Math.round(e.startTime),Math.round(e.duration)])}).observe({type:'longtask',buffered:true})}catch{}
 try{new PerformanceObserver(l=>{for(const e of l.getEntries())M.marks[e.name]=Math.round(e.startTime)}).observe({type:'paint',buffered:true})}catch{}
 addEventListener('cityloaded',()=>M.marks.city=Math.round(performance.now()))
 let last=0;const raf=window.requestAnimationFrame.bind(window)
 window.requestAnimationFrame=f=>raf(t=>{const s=performance.now();f(t);const e=performance.now();if(M.on&&e-s>.4)M.cpu.push(+(e-s).toFixed(2))})
 const beat=t=>{if(M.on&&last)M.gaps.push([+(t-last).toFixed(1),+(window.routePosition||0).toFixed(2),Math.round(t)]);last=t;raf(beat)};raf(beat)
 let k=0;const look=setInterval(()=>{const now=Math.round(performance.now())
  if(typeof phase==='function'&&!phase.__w){const f=window.phase;window.phase=(a,b)=>{const s=a||'data '+Math.round(b*100)+'%';M.phases.push([Math.round(performance.now()),s]);return f(a,b)};window.phase.__w=1}
  if(document.body?.classList.contains('ready')&&!M.marks.ready)M.marks.ready=now
  if(k++>9000)clearInterval(look)},8)
 const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(...a){const c=get.apply(this,a);if(this.id==='intro'&&c&&!M.marks.introGL){M.marks.introGL=Math.round(performance.now());const d=c.drawElements;let n=0;c.drawElements=function(...b){if(!n++)raf(()=>M.marks.introDraw=Math.round(performance.now()));return d.apply(this,b)}};return c}
}`
const pct=(a,q)=>a.length?[...a].sort((x,y)=>x-y)[Math.floor((a.length-1)*q)]:null
const sum=a=>({n:a.length,mean:a.length?+(a.reduce((x,y)=>x+y,0)/a.length).toFixed(2):null,p50:pct(a,.5),p95:pct(a,.95),p99:pct(a,.99),max:pct(a,1),over25:a.filter(v=>v>25).length,over50:a.filter(v=>v>50).length,over100:a.filter(v=>v>100).length})
const pics=resolve('../Deliverables/QA/perf/tour',label);mkdirSync(pics,{recursive:true})
const page=await open({name:'tour-'+label.slice(0,14),width,height,inject,timeout:+(flags.timeout||560)})
const out={label,size:[width,height],net:flags.net||'none',date:new Date().toISOString()},{send,run,sleep}=page
const save=()=>writeFileSync('.venv/perf/tour-'+label+'.json',JSON.stringify(out,null,1))
const shoot=async(name,q=82)=>{const {data}=await send('Page.captureScreenshot',{format:'jpeg',quality:q});writeFileSync(join(pics,name+'.jpg'),Buffer.from(data,'base64'))}
const start=()=>run('__m.gaps=[];__m.cpu=[];__m.long=[];__m.on=true;0'),stop=async()=>{const r=await run('__m.on=false;({g:__m.gaps,c:__m.cpu,l:__m.long})');return {frame:sum(r.g.map(x=>x[0])),main:sum(r.c),long:r.l.filter(l=>l[1]>60).length,worst:r.g.filter(x=>x[0]>40).sort((a,b)=>b[0]-a[0]).slice(0,14)}}
const wait=async(e,s)=>{for(const t=Date.now();Date.now()-t<s*1e3;await sleep(100))try{if(await run(e))return true}catch{};return false}
const url='http://127.0.0.1:8815/'+(flags.query?'?'+flags.query:'')
const load=async name=>{
 const n0=page.network.list.length,b0=page.network.bytes;await send('Page.navigate',{url})
 const shots=[];if(name==='cold')for(const ms of [600,1500,3000]){await sleep(ms-(shots.at(-1)||0));shots.push(ms);await shoot('load-'+ms,70)}
 const ok=await wait('!!window.__m&&!!__m.marks.ready',150),r=await run('({marks:__m.marks,phases:__m.phases,long:__m.long,heap:performance.memory.usedJSHeapSize/1048576|0})')
 out[name]={ok,...r,longTotal:r.long.reduce((a,l)=>a+l[1],0),long:r.long.filter(l=>l[1]>150),MB:+((page.network.bytes-b0)/1e6).toFixed(1),files:page.network.list.slice(n0).map(f=>[f.url.replace(/^.*\/\/[^/]*/,''),Math.round(f.bytes/1e3),f.ms])}
 save();console.log(name,JSON.stringify(out[name].marks),'long',out[name].longTotal,'MB',out[name].MB)
}
try{
 if(phone)await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:2,mobile:true}),await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5})
 if(flags.net)await send('Network.emulateNetworkConditions',{offline:false,latency:+(flags.rtt||25),downloadThroughput:+flags.net*125000,uploadThroughput:2.5e6})
 if(flags.profile){await send('Profiler.enable');await send('Profiler.setSamplingInterval',{interval:500})}
 if(/load|both/.test(flags.profile||''))await send('Profiler.start')
 await load('cold')
 if(/load|both/.test(flags.profile||''))writeFileSync('.venv/perf/tour-'+label+'-load.cpuprofile',JSON.stringify((await send('Profiler.stop')).profile))
 if(parts.includes('load')){await sleep(4000);await load('warm')}
 await sleep(2500);await start();await sleep(6000);out.first=await stop();console.log('orbit',JSON.stringify(out.first))
 const travel=async(a,b,s)=>run(`new Promise(ok=>{const m=document.documentElement.scrollHeight-innerHeight,t0=performance.now();const f=()=>{const q=Math.min(1,(performance.now()-t0)/${s*1e3});scrollTo(0,m*(${a}+(${b-a})*q)/18);q<1?setTimeout(f,16):ok(1)};f()})`)
 if(parts.includes('scroll')){
  const part=[],over=new Promise(ok=>page.on('Tracing.tracingComplete',ok));page.on('Tracing.dataCollected',p=>part.push(...p.value.filter(e=>e.ph!=='X'||e.dur>1500)))
  if(flags.trace)await send('Tracing.start',{transferMode:'ReportEvents',traceConfig:{recordMode:'recordAsMuchAsPossible',includedCategories:['gpu','gpu.angle','disabled-by-default-gpu.angle','toplevel']}})
  if(flags.profile&&flags.profile!=='load')await send('Profiler.start')
  for(const [n,a,b,s] of [['forward',0,18,+(flags.seconds||45)],['reverse',18,0,45],['forwardAgain',0,18,45],['fastReverse',18,0,7]]){await start();await travel(a,b,s);await sleep(1500);out[n]=await stop();save();console.log(n,JSON.stringify(out[n]))
   if(n==='forward'&&flags.profile&&flags.profile!=='load')writeFileSync('.venv/perf/tour-'+label+'.cpuprofile',JSON.stringify((await send('Profiler.stop')).profile))
   if(n==='forward'&&flags.trace){await send('Tracing.end');await over;writeFileSync('.venv/perf/tour-'+label+'.trace.json',JSON.stringify(part))}}
 }
 if(parts.includes('stops')){
  out.stops=[];const order=(flags.stops||'5,17,1,13,3,9,0,14,7,11,4,16,2,10,19,6,12,8,15,18').split(',')
  for(const i of order){await start();await run(`(()=>{const s=document.querySelector('#places select');s.value=${i};s.onchange()})()`);await sleep(4300);const f=await stop()
   const r=await run(`({title:document.querySelector('h1').textContent,region:document.querySelector('#region').textContent,selected:document.querySelector('#places select').value,shown:document.querySelector('main').style.opacity,index:index,at:document.querySelector('#city').contentWindow.visitorStart(${i}).map(v=>+v.toFixed(3)),compare:!document.querySelector('#compare').hidden,cards:document.querySelector('#routeMap').getBoundingClientRect().toJSON()})`)
   await shoot('stop-'+i);out.stops.push({i:+i,...r,frame:f.frame,worst:f.worst.slice(0,3)});save()
   console.log('stop',i,r.title,'|',r.selected,r.at.join(' '),'max',f.frame.max,'p95',f.frame.p95)}
 }
 if(parts.includes('sliders')){
  out.sliders={};for(const i of [0,3,7]){await run(`(()=>{const s=document.querySelector('#places select');s.value=${i};s.onchange()})()`);const t=Date.now();const seen=await wait("!document.querySelector('#compare').hidden",9);const shown=Date.now()-t;await sleep(800);await start()
   await run(`new Promise(ok=>{const r=document.querySelector('#compare input');let k=0;const f=()=>{r.value=50+50*Math.cos(k*.05);r.dispatchEvent(new Event('input',{bubbles:true}));if(k++<240)setTimeout(f,12);else ok(1)};f()})`)
   out.sliders[i]={seen,shownMs:shown,...await stop()};await run(`(()=>{const r=document.querySelector('#compare input');r.value=45;r.dispatchEvent(new Event('input',{bubbles:true}))})()`);await sleep(250);await shoot('slider-'+i);await run(`(()=>{const r=document.querySelector('#compare input');r.value=100;r.dispatchEvent(new Event('input',{bubbles:true}))})()`);console.log('slider',i,JSON.stringify(out.sliders[i]))}
  await run('showMap()');await sleep(700);await shoot('map');await run("document.querySelector('dialog').close()")
 }
 if(parts.includes('leave')){
  const mem=async()=>run('performance.memory.usedJSHeapSize/1048576|0')
  out.leave={heapBefore:await mem(),gpuBefore:await card()}
  await run(`(()=>{const s=document.querySelector('#places select');s.value=13;s.onchange()})()`);await sleep(4500)
  const t=Date.now();await run("document.querySelector('#walk').click()");await wait("document.title==='igra'",20);out.leave.ms=Date.now()-t;out.leave.url=await run('location.href')
  await sleep(4000);out.leave.heapAfter=await mem();out.leave.gpuAfter=await card()
  await run("document.querySelector('#tourReturn').click()");await wait('!!window.__m&&!!__m.marks.ready',90);await sleep(4500)
  out.leave.back=await run("({title:document.querySelector('h1').textContent,hash:location.hash,ready:__m.marks.ready})");await shoot('back');await run('history.back()');await wait("document.title==='igra'",20);await run('history.back()');out.leave.history=await wait("document.body.classList.contains('ready')&&!!document.querySelector('#city').contentWindow.visitorStart",90);await sleep(4500);out.leave.backTitle=await run("document.querySelector('h1').textContent+' '+location.href");await shoot('back-history')
  console.log('leave',JSON.stringify(out.leave))
 }
}catch(e){out.error=String(e.stack);console.error(e)}
finally{out.messages=[...new Set(page.messages)].slice(0,30);console.log(out.messages.join('\n').slice(0,1500));save();await page.close();process.exit(0)}
// What Windows counts on the card and in memory for our own graphics process.
async function card(){const {execFile}=await import('node:child_process');return new Promise(ok=>execFile('powershell',['-NoProfile','-Command',`$all=Get-CimInstance Win32_Process -Filter "Name='chrome.exe'";$root=($all|?{$_.ParentProcessId -eq ${process.pid}}).ProcessId;$g=Get-CimInstance Win32_PerfFormattedData_GPUPerformanceCounters_GPUProcessMemory;$all|?{$_.ParentProcessId -in $root -and $_.CommandLine -match '--type=(gpu-process|renderer)'}|%{$id=$_.ProcessId;$k=if($_.CommandLine -match 'gpu-process'){'gpu'}else{'page'};$p=Get-Process -Id $id;$c=($g|?{$_.Name -like "pid_$($id)_*"}|Measure-Object DedicatedUsage -Sum).Sum;"$k $([int]($p.PrivateMemorySize64/1MB)) $([int]($c/1MB))"}`],{windowsHide:true,timeout:40e3},(e,t)=>ok(String(t).trim().split(/\r?\n/).map(l=>l.split(' ')).filter(l=>+l[1]>60).map(([k,p,c])=>({k,privateMB:+p,cardMB:+c})))))}
