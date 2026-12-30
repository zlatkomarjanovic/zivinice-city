// The start of the real game when something goes wrong (heavy: one full copy, 2 to 5 min).
//   node engine/test-start.mjs <preview>
// 1. a file the game needs is blocked: the page names it and waits, the button brings it
// 2. a picture it can do without is blocked: the game starts, the button brings it later
// 3. the graphics context is lost in play: the same view comes back, with all pictures,
//    also those whose pixels the page has given away (picture-store.js)
// Pictures of every step: .venv/shots/<preview>/start-*.png
import {writeFileSync,mkdirSync} from 'node:fs'
import {open} from '../chrome.mjs'
const name=process.argv[2]||'startup',dir='.venv/shots/'+name+'/';mkdirSync(dir,{recursive:true})
const page=await open({name:'start-'+name,width:1280,height:720,timeout:900})
let bad=0
const check=(ok,text)=>{console.log((ok?'PASS ':'FAIL ')+text);if(!ok)bad++}
const shot=async file=>{const {data}=await page.send('Page.captureScreenshot',{format:'png'});writeFileSync(dir+file+'.png',Buffer.from(data,'base64'));return data}
const until=async(js,seconds)=>{for(const end=Date.now()+seconds*1e3;Date.now()<end;await page.sleep(300))try{if(await page.run(js))return true}catch{}return false}
const card=`(()=>{const c=document.getElementById('fileDesk');return c&&!c.hidden?c.innerText:''})()`
// Average colour of a 32 by 18 grid, to compare two pictures of the same view.
const grid=data=>page.run(`(async()=>{const i=await createImageBitmap(await (await fetch('data:image/png;base64,${data}')).blob()),c=new OffscreenCanvas(32,18),g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(i,0,0,32,18);return [...g.getImageData(0,0,32,18).data]})()`)
try{
 await page.send('Network.setBlockedURLs',{urls:['*/a/geo-*','*/a/asphalt_02-*']})
 await page.send('Page.navigate',{url:`http://127.0.0.1:8770/${name}?at=-127.77,-707.86,-0.2,0&time=12:00&traffic=0`})
 check(await until(card+".includes('Teren i zgrade')",120),'a blocked file is named: '+(await page.run(card)).replace(/\s*\n\s*/g,' | '))
 check(await page.run("!document.getElementById('boot').hidden"),'the start waits for it')
 await shot('start-1-needed')
 await page.send('Network.setBlockedURLs',{urls:['*/a/asphalt_02-*']})
 await page.run("document.querySelector('#fileDesk button').click()")
 check(await until("document.getElementById('boot').hidden",400),'after the button the game starts')
 check(await until(card+".includes('asphalt_02')",20),'the picture is named while the game runs: '+(await page.run(card)).replace(/\s*\n\s*/g,' | '))
 await shot('start-2-optional')
 await page.send('Network.setBlockedURLs',{urls:[]})
 await page.run("document.querySelector('#fileDesk button').click()")
 check(await until(`${card}===''&&zv.desk.missing.length===0`,60),'the button brings the picture')
 // Until the page has given the pixels away.
 await until("performance.getEntriesByName('zv:tidy').length>0&&!zv.gate?.stats.queued",150)
 console.log('pictures',JSON.stringify(await page.run('zv.pictures.stats')))
 const naked=await page.run('zv.pictures.naked()')
 check(!naked.length,'every picture on the card can come back: '+(naked.join(', ')||'all'))
 const before=await grid(await shot('start-3-before'))
 await page.run("(()=>{const e=zv.renderer.getContext().getExtension('WEBGL_lose_context');window.__e=e;e.loseContext();return 1})()")
 await page.sleep(1500);await shot('start-4-lost')
 check(await page.run("!document.getElementById('boot').hidden"),'the loss is shown: '+(await page.run("document.querySelector('#boot').innerText")).replace(/\s*\n\s*/g,' | '))
 await page.run('__e.restoreContext();1')
 check(await until("document.getElementById('boot').hidden&&!zv.renderer.getContext().isContextLost()",120),'the game comes back')
 await until("!zv.gate.stats.queued&&!zv.gate.stats.linking&&!zv.gate.stats.skipped",150);await page.sleep(12000)
 const after=await grid(await shot('start-5-after')),d=before.map((v,k)=>Math.abs(v-after[k])).filter((_,k)=>k%4<3)
 const mean=d.reduce((a,b)=>a+b,0)/d.length,worst=Math.max(...d)
 check(mean<6&&worst<60,`the same picture, mean difference ${mean.toFixed(1)}, worst field ${worst} of 255`)
 console.log('pictures',JSON.stringify(await page.run('zv.pictures.stats')),'messages',[...new Set(page.messages)].slice(0,12))
}catch(error){console.error(error);bad++}
await page.close();process.exit(bad?1:0)
