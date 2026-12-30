// Writes web-tour/opening-programs.dat: the shader programs of the tour in the order the route needs them.
// Needed again whenever quick-flight.cjs or a material of the tour changes.
//   node web-tour/local.cjs .venv/tour-perf/record http://127.0.0.1:8816
//   node heavy.mjs node web-tour/record-tour.mjs .venv/tour-perf/record
import {createServer} from 'node:http'
import {readFileSync,existsSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {join,resolve,extname} from 'node:path'
import {open} from '../chrome.mjs'
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.jpg':'image/jpeg','.webp':'image/webp','.png':'image/png'}
const serve=(base,port)=>createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]).replace(/^\/tour\//,'/');if(p==='/')p='/index.html';const f=join(base,p)
 if(p.includes('..')||!existsSync(f)){r.writeHead(404);r.end();return}
 r.writeHead(200,{'Content-Type':types[extname(f)]||'application/octet-stream','Access-Control-Allow-Origin':'*','Cache-Control':'no-store'});r.end(readFileSync(f))}).listen(port,'127.0.0.1')
serve(resolve(process.argv[2]),8815);serve(resolve('.venv/live-old/tour'),8816)
const page=await open({name:'tour-record',width:1280,height:720,inject:'window.zvRecord=[]',timeout:1500}),{run,sleep}=page
const t0=Date.now(),say=(...a)=>console.log(((Date.now()-t0)/1e3).toFixed(0)+' s',...a)
try{
 await page.send('Page.navigate',{url:'http://127.0.0.1:8815/'})
 for(;;){await sleep(500);if(await run("document.body?.classList.contains('ready')").catch(()=>0))break;if(Date.now()-t0>600e3)throw Error('not ready')}
 const count=()=>run("document.querySelector('#city').contentWindow.zvRecord.length")
 say('ready',await count());await sleep(6000)
 // The whole route in small steps, then every stop, as a visitor may jump
 const at=async q=>{await run(`(()=>{const m=document.documentElement.scrollHeight-innerHeight;scrollTo(0,m*${q}/18);return 0})()`);await sleep(420)}
 for(let q=0;q<=18.001;q+=.1){await at(Math.min(18,q));if(Math.abs(q%2)<.05)say(q.toFixed(1),await count())}
 await run('go(19)');await sleep(5000)
 for(const i of [17,3,11,0,14,7,18]){await run(`go(${i})`);await sleep(3000)}
 say('end',await count())
 const n=await count(),list=[];for(let k=0;k<n;k+=20)list.push(...await run(`document.querySelector('#city').contentWindow.zvRecord.slice(${k},${k+20})`))
 const known=new Set,rows=list.filter(r=>!known.has(r[3])&&known.add(r[3])),first=rows.filter(r=>!r[5]),rest=rows.filter(r=>r[5])
 const names=new Map(),lines=[],pack=s=>s.split('\n').map(l=>{if(!names.has(l)){names.set(l,lines.length);lines.push(l)}return names.get(l)})
 const data=gzipSync(JSON.stringify([lines,[...first,...rest].map(([v,f,a,key])=>[pack(v),pack(f),a,key]),first.length]),{level:9})
 if(first.length<20)throw Error('too few programs')
 writeFileSync('web-tour/opening-programs.dat',data)
 say(first.length,'programs of the opening view,',rest.length,'of the route,',data.length,'bytes')
}catch(e){console.error(e)}
finally{console.log([...new Set(page.messages)].slice(0,12).join('\n'));await page.close();process.exit()}
