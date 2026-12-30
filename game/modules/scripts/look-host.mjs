// One open copy of the game that takes pictures for everybody: the page loads once, then every
// view is a small request. Uses the same place in the queue as every other copy, so there is
// never a second one next to it.
//   node look-host.mjs <preview> [--work] [--size=1600x900] [--idle=420] [--port=8771]
// --work   the live tree: a request with "since" (time of the last edit) newer than the build
//          makes a new build first. One build serves everything that waits. Two pictures of it:
//          near   the classic town, exactly what the next cook will hold, 300 m around the camera
//          tiles  the streamed town of the last cook with the new code of the engine
// Client: look.mjs
import {createServer} from 'node:http'
import {writeFileSync,mkdirSync} from 'node:fs'
import {resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const {open}=await import('./chrome.mjs'),tree=process.argv.includes('--work')?await import('./good-build.mjs'):null
const flag=(k,d)=>process.argv.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3)??d
const preview=process.argv.slice(2).find(a=>!a.startsWith('--'))||'lead',[W,H]=flag('size','1600x900').split('x').map(Number)
const idle=+flag('idle',420)*1e3,port=+flag('port',8771),work=process.argv.includes('--work')
const page=await open({name:'look',lead:true,warm:true,width:W,height:H,timeout:+flag('timeout',36000),
 // It stays open for hours next to the small scripts of the teams. What closed the owner's browser on 23 December
 // was memory that Windows could not hand out any more (commit), so that limit stays high.
 leave:work?{commit:4,physical:2}:undefined})
const began=Date.now(),js=v=>JSON.stringify(v)
let last=Date.now(),ready=false,failed='',built=Date.now(),builds=0,loads=0,opened=0,mode=work?flag('mode','near'):'tiles'
const end=async code=>{try{await page.close()}catch{}process.exit(code)}
async function load(){
 for(let tries=0;;tries++)try{await start();if(work)tree.keep();return}catch(e){
  // A changed module stops the page: take its last good version and start again.
  const list=work&&tries<6?tree.blame([...page.messages,String(e.message)],preview):[];if(!list.length)throw e
  tree.replace(list.slice(0,2),String(page.messages.find(m=>m.startsWith('exception'))||e.message));console.log('the page did not start, old version of '+list.slice(0,2).join(', '))
  const r=await tree.build(preview,{again:true});if(!r.ok)throw Error('build failed: '+r.error)
 }
}
async function start(){
 const t=Date.now(),url=/^https?:/.test(preview)?preview:`http://127.0.0.1:8770/${preview}?at=114,-367,2.65,0&time=13:00&gpu=full&${mode==='near'?'engine=classic&near=300&':''}${flag('query','')}`
 ready=false;page.messages.length=0
 await page.send('Page.navigate',{url:'about:blank'});await page.sleep(400);await page.send('Page.navigate',{url})
 for(;;await page.sleep(500)){
  if(await page.run("!!globalThis.zv&&document.getElementById('boot').hidden").catch(()=>false))break
  if(Date.now()-t>300e3)throw Error('the game did not start: '+page.messages.slice(0,8).join(' | '))
  if(await page.run("/nije pokre|Slika je stala/.test(document.getElementById('boot').innerText)").catch(()=>false))throw Error('the game stopped at the start: '+page.messages.slice(0,8).join(' | '))
 }
 loads++;ready=true;opened=Date.now();console.log(`${new Date().toTimeString().slice(0,8)} ready (${mode}) after ${((Date.now()-t)/1e3).toFixed(0)} s, build ${builds}`)
}
const wants=v=>work?v.mode||mode:mode
const fits=v=>ready&&wants(v)===mode&&!(work&&v.since>built)
async function prepare(v){
 if(fits(v))return
 if(work&&(v.since>built||queue.some(q=>q.v.since>built))){const t=Date.now(),r=await tree.build(preview);if(!r.ok)throw Error('build failed: '+r.error);built=t;builds++}
 mode=wants(v);await load()
}
async function shot(v){
 const {x,z,yaw=0,pitch=0,alt=0,hours=null,season=null,weather=null,settle=2500,hud=false,moon=null}=v
 await page.run(`(()=>{globalThis.zvClock.set(${js({hours,season,weather,moon})});zv.city?.weather?.set(${js(weather||'suncano')},{instant:true,keep:false});${hours==null?'':`zv.changeTime(${Math.round(hours*60)},true);`}document.body.classList.toggle('cinema',${!hud});zv.test.place({x:${x},z:${z},yaw:${yaw},pitch:${pitch},air:${!!alt}${alt?',alt:'+alt:''}});return 1})()`)
 const t=Date.now()
 await page.run(`new Promise(ok=>{const t=performance.now();let n=0;const tick=()=>{n++;performance.now()-t>${settle}&&n>20||performance.now()-t>20000?ok(n):requestAnimationFrame(tick)};requestAnimationFrame(tick)})`)
 const r=await page.send('Page.captureScreenshot',{format:'jpeg',quality:86}),file=resolve(v.file)
 mkdirSync(dirname(file),{recursive:true});writeFileSync(file,Buffer.from(r.data,'base64'))
 return {file,mode,build:builds,ms:Date.now()-t,...await page.run('({programs:zv.renderer.info.programs.length,pose:zv.test.pose()})'),errors:page.messages.filter(m=>/^(exception|error)/.test(m)).slice(0,3),old:work?tree.replaced():[]}
}
const queue=[];let busy=false
async function serve(){
 if(busy)return;busy=true
 while(queue.length){
  // What needs no new page first, but nobody waits longer than three minutes for that.
  // A client asks for its next picture only after the last one, so wait a moment before the open
  // page is given up. After four minutes on one page the oldest other request has its turn.
  const next=()=>queue.findIndex(q=>fits(q.v)),old=ready&&Date.now()-opened>240e3&&queue.some(q=>!fits(q.v)&&Date.now()-q.at>240e3)
  let k=old?queue.findIndex(q=>!fits(q.v)):next()
  if(k<0&&ready){await page.sleep(1500);k=next()}
  // Of the requests that need a new page, take the kind (near or tiles) most of them want.
  if(k<0){const n={};for(const q of queue)n[wants(q.v)]=(n[wants(q.v)]||0)+1+(Date.now()-q.at)/120e3;const m=Object.keys(n).sort((a,b)=>n[b]-n[a])[0];k=queue.findIndex(q=>wants(q.v)===m)}
  const {v,run,reply}=queue.splice(k,1)[0]
  try{await prepare(v);reply(200,run?{value:await page.run(v.code)}:await shot(v))}
  catch(e){reply(500,{error:String(e.message||e).slice(0,2000)});if(!ready&&!queue.length)break}
  last=Date.now()
 }
 busy=false
}
createServer((q,s)=>{
 let body='';q.on('data',d=>body+=d);q.on('end',()=>{
  const reply=(code,v)=>{last=Date.now();s.writeHead(code,{'content-type':'application/json'});s.end(js(v))}
  if(q.url==='/stop'){reply(200,{});return end(0)}
  if(q.url==='/state')return reply(200,{ready,failed,work,mode,builds,built,old:work?tree.replaced():[],waiting:queue.length,seconds:(Date.now()-began)/1e3,messages:page.messages.slice(0,30)})
  queue.push({at:Date.now(),run:q.url==='/run',v:JSON.parse(body||'{}'),reply});serve()
 })
}).listen(port,'127.0.0.1').requestTimeout=0
setInterval(()=>{if(!busy&&ready&&Date.now()-last>idle){console.log('idle, closing');end(0)}},5e3)
for(let n=0;;n++)try{
 busy=true
 if(work){const t=Date.now(),r=await tree.build(preview);if(!r.ok)throw Error(r.error);built=t}
 await load();last=Date.now();failed='';busy=false;serve();break
}catch(e){
 failed=String(e.message);console.error(failed)
 // The working copy tries again by itself, somebody is probably repairing the module just now.
 if(!work||n>40)await end(1)
 await page.sleep(20e3)
}
