// The start of the streamed town in the real game (heavy: two full copies, 4 to 8 min).
//   node engine/test-tstart.mjs <preview>
// 1. the picture opens only when the ground around the visitor is there, no program of a tile
//    links inside a frame, and after a lost graphics context the same view comes back
// 2. without the files of the tiles the classic town starts, complete and without tiles
// Pictures: .venv/shots/<preview>/tiles-*.png
import {writeFileSync,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const {open}=await import('../chrome.mjs')
const name=process.argv[2]||'tstart',dir='.venv/shots/'+name+'/';mkdirSync(dir,{recursive:true})
let bad=0
const check=(ok,text)=>{console.log((ok?'PASS ':'FAIL ')+text);if(!ok)bad++}
const url=`http://127.0.0.1:8770/${name}?at=-127.77,-707.86,-0.2,0&time=12:00&traffic=0&engine=tiles`
async function visit(blocked,work){
 const page=await open({name:'tiles-'+name,width:1280,height:720,timeout:900,lead:false})
 const shot=async file=>{const {data}=await page.send('Page.captureScreenshot',{format:'png'});writeFileSync(dir+file+'.png',Buffer.from(data,'base64'));return data}
 const until=async(js,seconds)=>{for(const end=Date.now()+seconds*1e3;Date.now()<end;await page.sleep(300))try{if(await page.run(js))return true}catch{}return false}
 try{
  if(blocked)await page.send('Network.setBlockedURLs',{urls:blocked})
  await page.send('Page.navigate',{url})
  const began=Date.now();check(await until("!!globalThis.zv&&document.getElementById('boot').hidden",300),`the game starts, ${((Date.now()-began)/1e3).toFixed(0)} s`)
  await work({page,shot,until})
  const wrong=[...new Set(page.messages)].filter(m=>/City frame failed|Uncaught/.test(m));check(!wrong.length,'no failed frame '+wrong.slice(0,2).join(' | ').slice(0,300))
  console.log('messages',[...new Set(page.messages)].slice(0,6).map(m=>m.slice(0,200)))
 }catch(error){console.error(error);bad++}
 await page.close()
}
await visit(null,async({page,shot,until})=>{
 const grid=data=>page.run(`(async()=>{const i=await createImageBitmap(await (await fetch('data:image/png;base64,${data}')).blob()),c=new OffscreenCanvas(32,18),g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(i,0,0,32,18);return [...g.getImageData(0,0,32,18).data]})()`)
 check(await page.run('!!zv.city.town'),'it is the streamed town')
 check(await page.run("performance.getEntriesByName('zv:first-picture')[0]?.detail?.paved===true"),'the ground is there when the cover opens')
 await page.sleep(15000)
 const before=await grid(await shot('tiles-1-start'));console.log(JSON.stringify(await page.run('zv.city.town.report()')))
 await page.run("(()=>{const e=zv.renderer.getContext().getExtension('WEBGL_lose_context');window.__e=e;e.loseContext();return 1})()");await page.sleep(1500)
 await page.run('__e.restoreContext();1')
 check(await until("document.getElementById('boot').hidden&&!zv.renderer.getContext().isContextLost()",120),'the game comes back after a lost context')
 await until("!zv.gate.stats.queued&&!zv.gate.stats.linking&&!zv.gate.stats.skipped",150);await page.sleep(15000)
 const after=await grid(await shot('tiles-2-after')),d=before.map((v,k)=>Math.abs(v-after[k])).filter((_,k)=>k%4<3),mean=d.reduce((a,b)=>a+b,0)/d.length,worst=Math.max(...d)
 check(mean<6&&worst<60,`the same picture, mean difference ${mean.toFixed(1)}, worst field ${worst} of 255`)
})
await visit(['*/city/*'],async({page,shot})=>{
 check(await page.run('!zv.city.town'),'without its files the streamed town gives way')
 check(page.messages.some(m=>/classic town stays/.test(m)),'and says so')
 await page.sleep(4000);await shot('tiles-3-classic')
 // All draw calls of one second: info.render.calls only knows the last pass of a frame.
 const draws=await page.run("(async()=>{const G=WebGL2RenderingContext.prototype,old={};let n=0,f=0;for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){old[k]=G[k];G[k]=function(...a){n++;return old[k].apply(this,a)}}for(;f<10;f++)await new Promise(requestAnimationFrame);Object.assign(G,old);return Math.round(n/f)})()")
 check(draws>300,'the classic town is drawn, '+draws+' draws a frame')
})
process.exit(bad?1:0)
