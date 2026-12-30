// keep-canvas.js: drawn signs survive a reset of the graphics card. Resets the card of a
// private browser (not of the computer) and reads the same sign with and without the file.
import {spawn} from 'node:child_process'
import {readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import WebSocket from 'ws'
const wait=ms=>new Promise(r=>setTimeout(r,ms)),profile=join(tmpdir(),'zv-canvas-'+process.pid)
const child=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--remote-debugging-port=0','--user-data-dir='+profile,'--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu','--no-first-run','--disable-extensions','--mute-audio','about:blank'],{stdio:'ignore'})
let code=1
try{
 let port=0;for(let i=0;i<100&&!port;i++){await wait(150);try{port=+readFileSync(join(profile,'DevToolsActivePort'),'utf8').split('\n')[0]}catch{}}
 const get=async f=>(await fetch(`http://127.0.0.1:${port}/json/${f}`)).json()
 const connect=async url=>{const ws=new WebSocket(url);await new Promise((ok,no)=>{ws.once('open',ok);ws.once('error',no)});let id=0;const open=new Map();ws.on('message',raw=>{const m=JSON.parse(raw);open.get(m.id)?.(m)});return (method,params={})=>new Promise(ok=>{open.set(++id,ok);ws.send(JSON.stringify({id,method,params}))})}
 const page=await connect((await get('list')).find(p=>p.type==='page').webSocketDebuggerUrl),browser=await connect((await get('version')).webSocketDebuggerUrl)
 const run=async expression=>{const m=await page('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(m.result?.exceptionDetails)throw Error(JSON.stringify(m.result.exceptionDetails).slice(0,400));return m.result.result.value}
 const draw=`(name=>{const c=document.createElement('canvas');c.width=1024;c.height=512;const g=c.getContext('2d');g.fillStyle='#1b5e20';g.fillRect(0,0,1024,512);g.fillStyle='#fff';g.font='700 180px sans-serif';g.fillText('KONJUH',90,310);globalThis[name]=c;
  const v=document.createElement('canvas'),gl=v.getContext('webgl2'),t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);return gl.getError()})`
 // Upload to a fresh WebGL context, as the game does after the reset.
 const read=`(async name=>{for(let k=0;k<40;k++){const v=document.createElement('canvas'),gl=v.getContext('webgl2');if(gl&&!gl.isContextLost()){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,globalThis[name]);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);const p=new Uint8Array(4);gl.readPixels(5,5,1,1,gl.RGBA,gl.UNSIGNED_BYTE,p);return [...p]}await new Promise(r=>setTimeout(r,250))}return null})`
 await run(draw+"('before')")
 await run(readFileSync(fileURLToPath(new URL('keep-canvas.js',import.meta.url)),'utf8')+';0')
 await run(draw+"('after')");await wait(600)
 const fresh=[await run(read+"('before')"),await run(read+"('after')")]
 await browser('Browser.crashGpuProcess');await wait(2500)
 const lost=[await run(read+"('before')"),await run(read+"('after')")]
 console.log('drawn',JSON.stringify(fresh),'after the reset',JSON.stringify(lost))
 const same=(a,b)=>a&&b&&a.every((v,i)=>Math.abs(v-b[i])<3)
 const green=[27,94,32,255]
 if(!same(fresh[0],green)||!same(fresh[1],green))console.log('FAIL the sign was wrong before the reset')
 else if(!same(lost[1],green))console.log('FAIL the sign is lost')
 else{console.log('PASS sign survives,',same(lost[0],green)?'the plain canvas survived here too':'the plain canvas is lost as in the fault');code=0}
}finally{child.kill();await wait(700);try{rmSync(profile,{recursive:true,force:true,maxRetries:4,retryDelay:300})}catch{}}
process.exit(code)
