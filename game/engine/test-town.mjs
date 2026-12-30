// The game with the streamed town, seen and measured in one page load.
//   node engine/test-town.mjs [preview] [--engine=tiles|classic] [--out=name] [--time=13:00] [--views=x,z,yaw,pitch;...]
// Photos go to .venv/shots/<out>/<n>.jpg, numbers to .venv/shots/<out>/report.json.
// Numbers are only comparable when nothing else uses the graphics card.
import {writeFileSync,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const {open}=await import('../chrome.mjs')
const flag=(k,d)=>process.argv.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3)??d
const preview=process.argv.slice(2).find(a=>!a.startsWith('--'))||'lead',engine=flag('engine','tiles'),out='.venv/shots/'+flag('out','town-'+engine)
const views=flag('views','-127.77,-707.86,-.2,.05;114,-367,2.65,0;396.5,-562.8,-.03,0;143,-293,-1.14,.3;-70,-503,1.26,.1;-150,-690,.4,.05;40,-190,.6,0;-411,-712,-.3,.1').split(';').map(v=>v.split(',').map(Number))
mkdirSync(out,{recursive:true})
const page=await open({name:'town',width:1600,height:900,lead:preview==='lead',timeout:900})
const report={preview,engine,views:[]}
try{
 await page.send('Page.navigate',{url:`http://127.0.0.1:8770/${preview}?at=${views[0].join(',')}&time=${flag('time','13:00')}&traffic=0&stats&engine=${engine}`})
 const began=Date.now()
 for(;;await page.sleep(500)){
  if(await page.run("!!globalThis.zv&&document.getElementById('boot').hidden").catch(()=>false))break
  if(Date.now()-began>400e3)throw Error('The game was not ready: '+await page.run("document.getElementById('boot').innerText").catch(()=>'?'))
 }
 report.ready=(Date.now()-began)/1e3
 report.stages=await page.run('zv.test.timings');report.town=await page.run('zv.city.town?zv.city.town.report():null')
 console.log('ready after '+report.ready.toFixed(1)+' s, '+(page.network.bytes/2**20).toFixed(0)+' MiB');console.log((report.stages||[]).join(' | '));console.log(JSON.stringify(report.town))
 for(const [k,[x,z,yaw,pitch=0]] of views.entries()){
  if(k)await page.run(`zv.test.place({x:${x},z:${z},yaw:${yaw},pitch:${pitch}})`)
  const t=Date.now(),full=await page.run(`(async()=>{const t=zv.city.town;return t?await Promise.race([t.ready(${x},${z},200),new Promise(r=>setTimeout(r,20000,'late'))]):null})()`)
  const wait=Date.now()-t;await page.sleep(4000)
  const f=await page.run(`new Promise(done=>{const n=[];let last=performance.now();const step=()=>{const t=performance.now();n.push(t-last);last=t;n.length<90?requestAnimationFrame(step):done(n)};requestAnimationFrame(step)})`)
  f.sort((a,b)=>a-b)
  const row={view:[x,z,yaw,pitch],full,wait,p50:+f[45].toFixed(1),p95:+f[85].toFixed(1),...await page.run("({calls:zv.renderer.info.render.calls,tris:zv.renderer.info.render.triangles,heap:Math.round(performance.memory.usedJSHeapSize/2**20),stats:document.getElementById('renderStats')?.dataset.gl||''})")}
  report.views.push(row);console.log(k,JSON.stringify(row))
  const r=await page.send('Page.captureScreenshot',{format:'jpeg',quality:86});writeFileSync(`${out}/${k}.jpg`,Buffer.from(r.data,'base64'))
 }
 report.end=await page.run('zv.city.town?zv.city.town.report():null');report.messages=page.messages
 console.log('at the end',JSON.stringify(report.end));for(const m of [...new Set(page.messages)].slice(0,20))console.log('page:',m.slice(0,400))
 writeFileSync(out+'/report.json',JSON.stringify(report,null,1));await page.close();process.exit(0)
}catch(error){
 console.error(error.message);for(const m of [...new Set(page.messages)].slice(0,20))console.log('page:',m.slice(0,600))
 try{const r=await page.send('Page.captureScreenshot',{format:'jpeg',quality:80});writeFileSync(out+'/failed.jpg',Buffer.from(r.data,'base64'))}catch{}
 await page.close();process.exit(1)
}
