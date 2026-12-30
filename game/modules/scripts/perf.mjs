// Repeatable performance measurement of the running game.
//   node perf.mjs <label> <url> [--routes=walk,drive,drone] [--profile] [--cpu] [--trace] [--warm] [--revisit] [--size=1280x720]
// --warm keeps Chrome's shader cache between runs (second visit), the default is a first visit.
// Records load phases, transferred bytes, blocked main-thread time, then frame
// interval, main-thread and GPU time along fixed routes that are identical for
// every build. Results: .venv/perf/<label>.json and a short table on stdout.
// Also apart from each other: first visible scene, first movement that answers a key,
// long tasks before and after the first picture, shader programs and their link time,
// waiting for answers of the driver, picture decoding, uploads, memory of the page and
// of the graphics process, textures and buffers on the card.
// Processor seconds of the page and of the graphics process compare two builds even when
// other programs run at the same time, the times on the clock do not.
// --trace writes what the graphics process did while loading, --revisit goes to five
// districts twice and compares the memory, --census lists the owners of the memory.
import {writeFileSync,mkdirSync} from 'node:fs'
import {open} from './chrome.mjs'
import {execFile} from 'node:child_process'
import {cpus} from 'node:os'
const args=process.argv.slice(2),flags={},rest=[]
for(const a of args){const m=/^--([a-z]+)(?:=(.*))?$/.exec(a);if(m)flags[m[1]]=m[2]??'1';else rest.push(a)}
const [label,url]=rest
if(!label||!url){console.error('usage: node perf.mjs <label> <url> [--routes=walk,drive,drone] [--profile] [--size=WxH]');process.exit(2)}
const [width,height]=(flags.size||'1280x720').split('x').map(Number)
const wanted=(flags.routes??'walk,drive,drone').split(',').filter(Boolean)
// Metres in the city frame. walk: past the hall, BKC and II ulica. drive: down
// Ulica Alije Izetbegovica. drone: BKC to the centre and back over the river.
const routes={
 walk:{speed:4.2,alt:1.68,points:[[-127.77,-707.86],[-144.59,-723.02],[-137.8,-689.4],[-120,-660],[-84.5,-678.4],[-62,-610]]},
 drive:{speed:13.5,alt:2.2,points:[[-47.4,-435.1],[-23.2,-368.3],[2.2,-293.7],[20.2,-239],[62.3,-126.4],[111.2,-11.6],[182.8,105.7],[236,181.3]]},
 drone:{speed:30,alt:46,air:true,pitch:-.34,points:[[-120,-760],[-60,-560],[20,-330],[110,-300],[300,-340],[120,-60],[-60,180]]}
}
const inject=`(()=>{
 const P=window.__perf={stages:[],long:[],cpu:[],gpu:[],gaps:[],on:false,first:0}
 try{new PerformanceObserver(l=>{for(const e of l.getEntries())P.long.push([Math.round(e.startTime),Math.round(e.duration)])}).observe({type:'longtask',buffered:true})}catch{}
 const M=P.gl={links:0,linkMs:0,linkWorst:0,compiles:0,asks:0,askMs:0,texUploads:0,texUploadMs:0,texUploadMB:0,texMB:0,texPeakMB:0,textures:0,bufUploads:0,bufUploadMs:0,bufUploadMB:0,bufMB:0,bitmaps:0,bitmapMs:0,waits:[],drawMs:0}
 const G=WebGL2RenderingContext.prototype,now=()=>performance.now(),MB=1048576
 const wrap=(name,after,limit=40)=>{const f=G[name];G[name]=function(...a){const t=now(),r=f.apply(this,a),d=now()-t;after.call(this,d,a,r);if(d>limit&&M.waits.length<400)M.waits.push([Math.round(t),Math.round(d),name,d>400?(new Error().stack||'').split('\\n').slice(2,8).map(l=>l.trim().replace(/^at /,'').replace(/ ?\\(?https?:.*\\/[^:]*:(\\d+):\\d+\\)?/,' $1')).join(' < '):'']);return r}}
 // Questions that have to wait for the graphics process.
 for(const n of ['getProgramInfoLog','getShaderInfoLog','getShaderParameter','getActiveUniform','getActiveAttrib','getUniformLocation','getAttribLocation','getError','readPixels','checkFramebufferStatus','getUniformBlockIndex','getBufferSubData','clientWaitSync'])wrap(n,d=>{M.asks++;M.askMs+=d})
 const running=new Map(),DONE=0x91B1
 wrap('getProgramParameter',(d,a)=>{if(a[1]!==DONE){M.asks++;M.askMs+=d}})
 wrap('compileShader',()=>{M.compiles++})
 wrap('linkProgram',function(d,a){M.links++;running.set(a[0],[now(),this])})
 setInterval(()=>{for(const [p,[t,c]] of running){let ok=true;try{ok=c.getProgramParameter(p,DONE)}catch{}if(ok!==false){running.delete(p);const d=now()-t;M.linkMs+=d;M.linkWorst=Math.max(M.linkWorst,Math.round(d))}}},25)
 // Bytes on the card, estimated from size, format and mip levels.
 const bits={0x8058:32,0x8C43:32,0x881A:64,0x8814:128,0x8229:8,0x822B:16,0x822F:32,0x822D:16,0x822E:32,0x8230:64,0x823C:64,0x81A5:16,0x81A6:32,0x8CAC:32,0x88F0:32,0x1908:32,0x1907:24,0x8051:24,0x8C41:24,0x8D62:16,0x8E8C:8,0x8E8D:8,0x8E8E:8,0x8E8F:8,0x8DBD:8,0x83F0:4,0x83F1:4,0x83F3:8,0x8C4D:4,0x8C4F:8}
 const size=(f,w,h,d,l)=>{let n=0;for(let k=0;k<l;k++)n+=Math.max(1,w>>k)*Math.max(1,h>>k)*d;return n*(bits[f]||32)/8/MB}
 const held=new Map(),hold=(o,mb,what)=>{if(!o)return;const was=held.get(o)||0;held.set(o,mb);M.texMB+=mb-was;M.texPeakMB=Math.max(M.texPeakMB,M.texMB);M.textures=held.size}
 const bound=(c,t)=>c.getParameter(t===0x0DE1?0x8069:t===0x8C1A?0x8C1D:t===0x806F?0x806A:0x8514)
 wrap('texStorage2D',function(d,a){hold(bound(this,a[0]),size(a[2],a[3],a[4],a[0]===0x8513?6:1,a[1]))})
 wrap('texStorage3D',function(d,a){hold(bound(this,a[0]),size(a[2],a[3],a[4],a[5],a[1]))})
 wrap('texImage2D',function(d,a){if(a.length>6&&a[1]===0)hold(bound(this,a[0]),size(a[2],a[3],a[4],1,1));M.texUploads++;M.texUploadMs+=d})
 wrap('deleteTexture',function(d,a){if(held.has(a[0])){M.texMB-=held.get(a[0]);held.delete(a[0]);M.textures=held.size}})
 wrap('renderbufferStorage',function(d,a){hold(this.getParameter(0x8CA7),size(a[1],a[2],a[3],1,1))})
 wrap('renderbufferStorageMultisample',function(d,a){hold(this.getParameter(0x8CA7),size(a[2],a[3],a[4],a[1]||1,1))})
 wrap('deleteRenderbuffer',function(d,a){if(held.has(a[0])){M.texMB-=held.get(a[0]);held.delete(a[0])}})
 for(const n of ['texSubImage2D','texSubImage3D','compressedTexSubImage2D','compressedTexSubImage3D'])wrap(n,(d,a)=>{const s=a[a.length-1];M.texUploads++;M.texUploadMs+=d;M.texUploadMB+=(s?.byteLength||(s?.width||0)*(s?.height||0)*4)/MB})
 const buffers=new Map()
 wrap('bufferData',function(d,a){M.bufUploads++;M.bufUploadMs+=d;const b=this.getParameter(a[0]===0x8893?0x8895:a[0]===0x8A11?0x8A28:0x8894),mb=(typeof a[1]==='number'?a[1]:a[1]?.byteLength||0)/MB;M.bufUploadMB+=mb;if(b){M.bufMB+=mb-(buffers.get(b)||0);buffers.set(b,mb)}})
 wrap('bufferSubData',(d,a)=>{M.bufUploads++;M.bufUploadMs+=d;M.bufUploadMB+=(a[4]?a[4]*a[2].BYTES_PER_ELEMENT:a[2]?.byteLength||0)/MB})
 wrap('deleteBuffer',function(d,a){if(buffers.has(a[0])){M.bufMB-=buffers.get(a[0]);buffers.delete(a[0])}})
 const bitmap=window.createImageBitmap;window.createImageBitmap=function(...a){const t=now();M.bitmaps++;const r=bitmap.apply(window,a);r.then(()=>M.bitmapMs+=now()-t,()=>{});return r}
 P.report=()=>Object.fromEntries(Object.entries(M).filter(([k])=>k!=='waits').map(([k,v])=>[k,Math.round(v*10)/10]))
 // The time from a key press to the first change of the position.
 addEventListener('keydown',e=>{if(e.code!=='KeyW'||P.moved||!window.zv?.test)return;const a=zv.test.pose(),t=e.timeStamp;P.moved=[t,0];const look=()=>{const b=zv.test.pose();if(Math.hypot(a.x-b.x,a.z-b.z)>.002)P.moved[1]=now();else setTimeout(look,0)};setTimeout(look,0)},true)
 const get=HTMLCanvasElement.prototype.getContext;let gl,ext;const pending=[]
 HTMLCanvasElement.prototype.getContext=function(k,...a){const c=get.call(this,k,...a);if(k==='webgl2'&&c&&!gl&&this.id==='world'){gl=c;ext=c.getExtension('EXT_disjoint_timer_query_webgl2')}return c}
 const raf=window.requestAnimationFrame;let last=0,open=false
 window.requestAnimationFrame=function(f){return raf.call(window,t=>{
  if(!P.on)return f(t)
  let q=null
  if(ext&&!open&&pending.length<8){q=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,q);open=true}
  const s=performance.now();f(t);const e=performance.now()
  if(q){gl.endQuery(ext.TIME_ELAPSED_EXT);open=false;if(e-s>.35)pending.push(q);else gl.deleteQuery(q)}
  if(e-s>.35){P.cpu.push(e-s);if(last)P.gaps.push(s-last);last=s}
  while(pending.length&&gl.getQueryParameter(pending[0],gl.QUERY_RESULT_AVAILABLE)){const d=pending.shift();if(!gl.getParameter(ext.GPU_DISJOINT_EXT))P.gpu.push(gl.getQueryParameter(d,gl.QUERY_RESULT)/1e6);gl.deleteQuery(d)}
 })}
 P.start=()=>{P.cpu=[];P.gpu=[];P.gaps=[];last=0;P.on=true};P.stop=()=>{P.on=false}
 const watch=setInterval(()=>{const b=document.getElementById('boot');if(!b)return
  const s=b.hidden?'READY':b.querySelector('span')?.textContent.replace(/\\d+/g,'#')
  if(s&&P.stages.at(-1)?.[1]!==s){P.stages.push([Math.round(performance.now()),s]);(P.steps??=[]).push([s,P.report()])}
  if(b.hidden)clearInterval(watch)},20)
})()`
const pct=(a,q)=>{if(!a.length)return null;const s=[...a].sort((x,y)=>x-y);return +s[Math.floor((s.length-1)*q)].toFixed(2)}
const summary=a=>({n:a.length,mean:a.length?+(a.reduce((x,y)=>x+y,0)/a.length).toFixed(2):null,p50:pct(a,.5),p95:pct(a,.95),p99:pct(a,.99),max:pct(a,1),over33:a.filter(v=>v>33.4).length})
// Private memory of the page, of the graphics process and what Windows counts on the card for it.
const processes=()=>new Promise(ok=>execFile('powershell',['-NoProfile','-Command',`$all=Get-CimInstance Win32_Process -Filter "Name='chrome.exe' or Name='msedge.exe'";$root=($all|?{$_.ParentProcessId -eq ${process.pid}}).ProcessId;$g=Get-CimInstance Win32_PerfFormattedData_GPUPerformanceCounters_GPUProcessMemory;$all|?{$_.ParentProcessId -in $root}|%{$id=$_.ProcessId;$kind=if($_.CommandLine -match '--type=([a-z-]+)'){$matches[1]}else{'main'};$p=Get-Process -Id $id -ErrorAction SilentlyContinue;$card=($g|?{$_.Name -like "pid_$($id)_*"}|Measure-Object DedicatedUsage -Sum).Sum;"$kind $([int]($p.PrivateMemorySize64/1MB)) $([int]($p.WorkingSet64/1MB)) $([int]($card/1MB)) $([int]($p.CPU))"}`],{windowsHide:true,timeout:40e3},(e,text)=>{
 const out={};for(const l of String(text||'').trim().split(/\r?\n/)){const [kind,own,ram,card,cpu]=l.split(' ');if(!own||!/^(renderer|gpu-process)$/.test(kind))continue;const k=kind==='renderer'?'page':'graphics',o=out[k]??={privateMB:0,ramMB:0,cardMB:0,cpuSeconds:0};if(+own>o.privateMB)Object.assign(o,{privateMB:+own,ramMB:+ram,cardMB:+card,cpuSeconds:+cpu||0})}
 ok(out)}))
// Everything the page itself holds on to, by owner. Shared arrays and pictures count once.
const census=`(()=>{const {scene,renderer,city,kit}=zv,T=zv.T,geo=new Map(),pics=new Map(),mats=new Set(),seen=new Set(),out={}
 const mb=v=>Math.round(v/10485.76)/100,add=(m,k,v)=>m.set(k,(m.get(k)||0)+v)
 const attrs={};let objects=0,instances=0
 const look=(o,owner)=>{objects++;const g=o.geometry
  if(g?.attributes){for(const [n,a] of [...Object.entries(g.attributes),['index',g.index],...(o.isInstancedMesh?[['instanceMatrix',o.instanceMatrix],['instanceColor',o.instanceColor]]:[]),...Object.entries(g.morphAttributes||{}).flatMap(([n,l])=>l.map(a=>['morph',a]))]){const b=(a?.data||a)?.array;if(!b||seen.has(b.buffer))continue;seen.add(b.buffer);add(geo,owner,b.buffer.byteLength);const k=n+' '+b.constructor.name;attrs[k]=(attrs[k]||0)+b.buffer.byteLength}}
  for(const m of [o.material].flat())if(m){mats.add(m);for(const k in m){const t=m[k];if(t?.isTexture)tex(t,m.name||m.type)}}
  for(const c of o.children)look(c,owner)}
 const kinds={},tex=(t,who)=>{const i=t.source.data;if(!i||seen.has(i))return;seen.add(i);const v=(i.width||i.videoWidth||0)*(i.height||0)*(i.depth||1)*4,k=i.constructor.name;kinds[k]=(kinds[k]||0)+v;pics.set((t.name||who)+' '+k+' '+i.width+'x'+i.height+'#'+t.source.id,v)}
 for(const c of scene.children)look(c,c.name||c.geometry?.name||c.material?.name||c.type)
 const inScene=[...geo.values()].reduce((a,b)=>a+b,0)
 if(city.kit?.models)for(const [n,m] of city.kit.models)look(m.scene,'kit:'+n)
 for(const m of Object.values(city.mats))for(const k in m)if(m[k]?.isTexture)tex(m[k],m.name)
 const top=(m,n=40)=>[...m].sort((a,b)=>b[1]-a[1]).slice(0,n).map(([k,v])=>[k,mb(v)])
 const programs=renderer.info.programs,by={};for(const p of programs)by[p.name||'?']=(by[p.name||'?']||0)+1
 return {objects,materials:mats.size,geometryMB:mb([...geo.values()].reduce((a,b)=>a+b,0)),inSceneMB:mb(inScene),attributes:Object.fromEntries(Object.entries(attrs).sort((a,b)=>b[1]-a[1]).map(([k,v])=>[k,mb(v)])),pictureMB:mb([...pics.values()].reduce((a,b)=>a+b,0)),pictureKinds:Object.fromEntries(Object.entries(kinds).map(([k,v])=>[k,mb(v)])),geometry:top(geo),pictures:top(pics,60),programs:programs.length,byName:by,keys:programs.map(p=>[p.name,p.usedTimes,p.cacheKey.length>20000?'long':'',p.cacheKey.slice(-700)])}})()`
const page=await open({name:'perf-'+label.slice(0,16),width,height,inject,lead:!flags.queue,warm:!!flags.warm,timeout:+(flags.timeout||560)})
try{
 if(flags.profile){await page.send('Profiler.enable');await page.send('Profiler.setSamplingInterval',{interval:1000});await page.send('Profiler.start')}
 let traced=null
 if(flags.trace){traced=new Promise(ok=>page.on('Tracing.tracingComplete',ok));await page.send('Tracing.start',{transferMode:'ReturnAsStream',traceConfig:{recordMode:'recordAsMuchAsPossible',includedCategories:['gpu','gpu.angle','disabled-by-default-gpu.service','__metadata']}})}
 // Other programs change every time on this page, but hardly the processor seconds that the
 // game itself uses. busy is the share of the whole computer that was in use meanwhile.
 const clocks=()=>cpus().reduce((n,{times:t})=>[n[0]+t.idle,n[1]+t.idle+t.user+t.sys+t.nice+t.irq],[0,0]),clock0=clocks()
 const t0=Date.now()
 await page.send('Page.navigate',{url})
 let ready=false
 while(Date.now()-t0<240e3&&!ready){await page.sleep(250);try{ready=await page.run(`(()=>{const b=document.getElementById('boot');return !!b&&b.hidden})()`)}catch{}}
 const clock1=clocks(),busyPercent=Math.round(100-100*(clock1[0]-clock0[0])/(clock1[1]-clock0[1])),asked=ready?processes():Promise.resolve({})
 // Walk one step as soon as the scene is there, then let the rest arrive.
 const press=async type=>page.send('Input.dispatchKeyEvent',{type,code:'KeyW',key:'w',windowsVirtualKeyCode:87})
 let moved=null
 if(ready){await press('keyDown');for(let k=0;k<200&&!moved?.[1];k++){await page.sleep(50);moved=await page.run('__perf.moved||null')}await press('keyUp')}
 const computer={busyPercent,...await asked}
 // Builds that finish loading in play say so with a mark.
 let complete=null
 for(let k=0;ready&&k<480;k++){complete=await page.run(`(()=>{const m=performance.getEntriesByName('zv:complete')[0];return m?Math.round(m.startTime):performance.getEntriesByName('zv:first-picture')[0]?null:-1})()`);if(complete!==null)break;await page.sleep(250)}
 const boot=await page.run(`({stages:__perf.stages,steps:__perf.steps,long:__perf.long,gl:__perf.report(),waits:__perf.gl.waits,now:performance.now()})`)
 const shown=boot.stages.find(s=>s[1]==='READY')?.[0]??null,part=list=>({count:list.length,totalMs:list.reduce((n,[,d])=>n+d,0),longest:Math.max(0,...list.map(l=>l[1])),over1s:list.filter(l=>l[1]>1000).length})
 const load={computer:{busyPercent:computer.busyPercent,pageCpuSeconds:computer.page?.cpuSeconds,graphicsCpuSeconds:computer.graphics?.cpuSeconds},ready,readyMs:boot.stages.find(s=>s[1]==='READY')?.[0]??null,stages:boot.stages,bytes:page.network.bytes,requests:page.network.requests,
  firstPictureMs:shown,firstMovementMs:moved?.[1]?Math.round(moved[1]):null,keyAnsweredInMs:moved?.[1]?Math.round(moved[1]-moved[0]):null,completeMs:complete>0?complete:shown,
  longTasksBefore:part(boot.long.filter(l=>l[0]<shown)),longTasksAfter:part(boot.long.filter(l=>l[0]>=shown)),driver:boot.gl,driverSteps:boot.steps,waits:[...boot.waits].sort((a,b)=>b[1]-a[1]).slice(0,30),
  blockedMs:boot.long.reduce((s,[,d])=>s+Math.max(0,d-50),0),longest:boot.long.sort((a,b)=>b[1]-a[1]).slice(0,8),files:page.network.list.sort((a,b)=>b.bytes-a.bytes).slice(0,24)}
 if(flags.profile){const {profile}=await page.send('Profiler.stop');mkdirSync('.venv/perf',{recursive:true});writeFileSync('.venv/perf/'+label+'.cpuprofile',JSON.stringify(profile))}
 if(traced){
  await page.send('Tracing.end');const {stream}=await traced;let text='';for(;;){const r=await page.send('IO.read',{handle:stream,size:4<<20});text+=r.base64Encoded?Buffer.from(r.data,'base64').toString():r.data;if(r.eof)break}
  mkdirSync('.venv/perf',{recursive:true});writeFileSync('.venv/perf/'+label+'.trace.json',text)
 }
 const result={label,url,cache:flags.warm?'warm':'cold',size:[width,height],when:new Date().toISOString(),load,routes:{}}
 const memory=()=>page.run(`(()=>{const i=window.zv?.renderer.info;return {heapMB:Math.round(performance.memory.usedJSHeapSize/1048576),geometries:i?.memory.geometries,textures:i?.memory.textures,programs:i?.programs?.length,cardTexturesMB:Math.round(__perf.gl.texMB),cardBuffersMB:Math.round(__perf.gl.bufMB)}})()`)
 const full=async()=>({...await memory(),...await processes()})
 result.memoryAtStart=await full()
 // What the list of programs was good for (engine/program-bank.js), and the driver calls after the start.
 result.bank=await page.run('window.zv?.bank?{...zv.bank.stats,left:zv.bank.left(),asked:zv.bank.asked()}:null').catch(()=>null)
 // The page gives pictures away that are on the card by now. Builds that do so leave a mark.
 if(complete>0){for(let k=0;k<240&&!await page.run("performance.getEntriesByName('zv:tidy').length>0");k++)await page.sleep(500);await page.send('HeapProfiler.collectGarbage');await page.sleep(1500);result.memorySettled=await full();result.pictures=await page.run('window.zv?.pictures?.stats||null')}
 if(flags.census)result.census=await page.run(census)
 if(ready&&await page.run('!!window.zv?.test'))for(const key of wanted){
  const r=routes[key]
  await page.run(`(()=>{const p=${JSON.stringify(r)};zv.moveTo(...p.points[0],0);})()`)
  await page.sleep(3500)
  const before=await page.run('({at:performance.now(),gl:__perf.report()})')
  if(flags.cpu){await page.send('Profiler.enable');await page.send('Profiler.setSamplingInterval',{interval:500});await page.send('Profiler.start')}
  const frames=await page.run(`new Promise(done=>{
   const p=${JSON.stringify(r)},T=zv.test;let i=0,t=0,x=p.points[0][0],z=p.points[0][1],before,draws=[],tris=[]
   const info=zv.renderer.info;__perf.start();info.autoReset=false
   const step=now=>{
    const dt=before?Math.min(.05,(now-before)/1000):0;before=now
    draws.push(info.render.calls);tris.push(info.render.triangles);info.reset()
    let go=p.speed*dt
    while(go>0&&i<p.points.length-1){const [a,b]=p.points[i+1],d=Math.hypot(a-x,b-z);if(d<=go){x=a;z=b;go-=d;i++}else{x+=(a-x)/d*go;z+=(b-z)/d*go;go=0}}
    if(i>=p.points.length-1){__perf.stop();info.autoReset=true;return setTimeout(()=>done({cpu:__perf.cpu,gpu:__perf.gpu,gaps:__perf.gaps,draws,tris}),400)}
    const [a,b]=p.points[i+1],want=Math.atan2(a-x,z-b),cur=T.pose().yaw,turn=Math.atan2(Math.sin(want-cur),Math.cos(want-cur))
    T.place({x,z,yaw:cur+turn*Math.min(1,dt*2.6),pitch:p.pitch??0,...(p.air?{air:true,alt:p.alt}:{})})
    requestAnimationFrame(step)}
   requestAnimationFrame(step)})`)
  if(flags.cpu){const {profile}=await page.send('Profiler.stop');mkdirSync('.venv/perf',{recursive:true});writeFileSync(`.venv/perf/${label}-${key}.cpuprofile`,JSON.stringify(profile))}
  result.routes[key]={seconds:+(frames.gaps.reduce((a,b)=>a+b,0)/1e3).toFixed(1),interval:summary(frames.gaps),cpu:summary(frames.cpu),gpu:summary(frames.gpu),draws:summary(frames.draws.slice(2)),triangles:summary(frames.tris.slice(2)),memory:await full()}
  const after=await page.run(`({gl:__perf.report(),long:__perf.long.filter(l=>l[0]>=${before.at}),waits:__perf.gl.waits.filter(l=>l[0]>=${before.at})})`)
  Object.assign(result.routes[key],{longTasks:part(after.long),newPrograms:after.gl.links-before.gl.links,uploadMs:Math.round(after.gl.texUploadMs+after.gl.bufUploadMs-before.gl.texUploadMs-before.gl.bufUploadMs),waits:after.waits.sort((a,b)=>b[1]-a[1]).slice(0,12)})
 }
 // The same districts twice: the second visit must not need more memory.
 if(ready&&flags.revisit){
  const places=[[-127.77,-707.86],[127,-277],[134,-288],[-54,178],[590,1140]]
  result.revisit=[]
  for(let round=0;round<2;round++){for(const [x,z] of places){await page.run(`zv.moveTo(${x},${z},0)`);await page.sleep(6000);for(const a of [1.6,3.1,4.7]){await page.run(`zv.moveTo(${x},${z},${a})`);await page.sleep(1200)}}result.revisit.push(await full())}
 }
 result.memoryAtEnd=await full()
 result.messages=[...new Set(page.messages)].slice(0,20)
 mkdirSync('.venv/perf',{recursive:true});writeFileSync('.venv/perf/'+label+'.json',JSON.stringify(result,null,1))
 console.log(`${label}: ready ${load.readyMs} ms, ${(load.bytes/1048576).toFixed(1)} MiB in ${load.requests} requests, blocked ${load.blockedMs} ms`)
 console.log(`  first picture ${load.firstPictureMs} ms, a key answers after ${load.firstMovementMs} ms (${load.keyAnsweredInMs} ms after the press), all there ${load.completeMs} ms`)
 console.log('  long tasks before',JSON.stringify(load.longTasksBefore),'after',JSON.stringify(load.longTasksAfter))
 console.log('  processor',JSON.stringify(load.computer))
 console.log('  driver',JSON.stringify(load.driver))
 console.log('  memory at start',JSON.stringify(result.memoryAtStart),'at the end',JSON.stringify(result.memoryAtEnd))
 if(result.bank)console.log('  program list',JSON.stringify(result.bank))
 if(result.memorySettled)console.log('  memory after tidying',JSON.stringify(result.memorySettled),JSON.stringify(result.pictures))
 if(result.revisit)console.log('  districts twice',JSON.stringify(result.revisit))
 for(const [t,s] of load.stages)console.log(String(t).padStart(8)+' '+s)
 for(const [k,r] of Object.entries(result.routes))console.log(k.padEnd(6),'interval',JSON.stringify(r.interval),'\n       cpu',JSON.stringify(r.cpu),'\n       gpu',JSON.stringify(r.gpu),'\n       draws',r.draws.mean,'max',r.draws.max,'tris M',(r.triangles.mean/1e6).toFixed(2),'mem',JSON.stringify(r.memory),'\n       long tasks',JSON.stringify(r.longTasks),'new programs',r.newPrograms,'upload ms',r.uploadMs)
 if(result.messages.length)console.log('messages',result.messages)
}catch(error){console.error(error);process.exitCode=1}
await page.close();process.exit(process.exitCode||0)
