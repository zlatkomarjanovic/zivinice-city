// file-desk.js: a file that does not arrive is named, can be tried again and stops nothing
// that can do without it.
import assert from 'node:assert/strict'
import {fileDesk,whole,fileName,describe,wording} from './file-desk.js'
assert.equal(fileName('/a/plaster_white_col-0123456789abcdef.jpg?v=1'),'plaster_white_col.jpg')
assert.match(describe('/a/plaster_white_col-0123456789abcdef.jpg'),/^Tekstura \(plaster_white_col\)$/)
assert.match(describe('/a/geo-0123456789abcdef.gz'),/Teren i zgrade/)
let up=false,calls=0
const ask=async url=>{calls++;if(!up)return new Response('no',{status:503});return new Response('body of '+url)}
const desk=fileDesk({doc:null,fetch:ask,wait:async()=>{}})
// Optional: goes on with nothing, the button brings it later.
let got=null
assert.equal(await desk.get('/a/x_col-0123456789abcdef.jpg',{late:async r=>{got=await r.text()}}),null)
assert.equal(calls,3);assert.equal(desk.missing.length,1);assert.equal(desk.missing[0].why,'greška 503')
await desk.retry();assert.equal(desk.missing.length,1,'still down')
// Needed: the promise stays open until the retry works.
let there=false;const wait=desk.get('/a/geo-0123456789abcdef.gz',{needed:true}).then(async r=>{there=await r.text()})
await new Promise(r=>setTimeout(r,20));assert.equal(there,false);assert.equal(desk.missing.length,2)
up=true;await desk.retry();await wait
assert.equal(there,'body of /a/geo-0123456789abcdef.gz');assert.equal(got,'body of /a/x_col-0123456789abcdef.jpg');assert.equal(desk.missing.length,0)
// One hiccup is not worth a message.
let n=0;const shaky=fileDesk({doc:null,wait:async()=>{},fetch:async()=>{if(n++===0)throw TypeError('Failed to fetch');return new Response('ok')}})
assert.equal(await (await shaky.get('/a/b.gz')).text(),'ok');assert.equal(shaky.missing.length,0)
for(const [n,t] of [[1,'Datoteka nije učitana'],[2,'2 datoteke nisu učitane'],[5,'5 datoteka nije učitano'],[12,'12 datoteka nije učitano'],[21,'21 datoteka nije učitana'],[23,'23 datoteke nisu učitane']])if(wording(n,true).title!==t)throw Error('wording of '+n)
console.log('file desk ok')
{
 // Fetched ahead: asked for once, given away once, a failure falls back to the normal way.
 const asked=[],desk=fileDesk({doc:null,wait:async()=>{},fetch:async url=>{asked.push(url);if(url==='/b'&&asked.filter(u=>u==='/b').length===1)throw Error('cut');return new Response('body of '+url,{headers:{'content-type':'text/x'}})}})
 await desk.ahead(['/a','/a','/b','/c'],{lanes:2})
 assert.deepEqual(asked,['/a','/b','/c'])
 const a=await desk.get('/a');assert.equal(await a.text(),'body of /a');assert.equal(a.headers.get('content-type'),'text/x')
 assert.deepEqual(asked,['/a','/b','/c'],'a file that is here is not fetched again')
 assert.equal(await (await desk.get('/b')).text(),'body of /b')
 assert.equal(new TextDecoder().decode(await desk.peek('/c')),'body of /c')
 assert(await desk.take('/c'));assert.equal(await desk.take('/c'),null)
 await desk.ahead(['/c']);assert.equal(asked.filter(u=>u==='/c').length,1,'what was used is not fetched a second time')
 assert.equal((await desk.get('/a',{bytes:10})).status,200)
 console.log('files ahead: once each, failures asked again')
}

{
 const order=[]
 let active=0,peak=0
 const desk=fileDesk({doc:null,fetch:async url=>{
  order.push(url);peak=Math.max(peak,++active)
  await new Promise(r=>setTimeout(r,2))
  active--;return new Response('1234')
 }})
 desk.budget(2,8)
 const a=desk.ahead(['/1','/2','/3','/4'])
 const b=desk.ahead(['/2','/index'],{priority:'high'})
 const held=desk.peek('/index')
 const one=desk.take('/1')
 await Promise.all([a,b])
 assert.equal(peak,2)
 assert.deepEqual(order,['/1','/2','/index','/3','/4'])
 assert.equal((await one).body.byteLength,4)
 assert.equal((await held).byteLength,4)
 assert.equal(desk.has('/2'),false)
 assert.equal(desk.has('/index'),false)
 assert(desk.has('/3')&&desk.has('/4'))
 await desk.take('/3');await desk.ahead(['/5'])
 assert(desk.has('/4')&&desk.has('/5'))
 console.log('shared speculative lanes, priority, byte cap and eviction ok')
}

{
 // bring: bytes or an error, never a card. A line that stops is given up and asked again.
 let n=0;const slow=(url,{signal})=>new Promise((ok,no)=>{if(n++)ok(new Response('1234'));else signal.addEventListener('abort',()=>no(signal.reason))})
 await assert.rejects(whole(slow,'/a',{},{first:20}),{name:'TimeoutError'})
 assert.equal((await whole(slow,'/a',{},{first:20})).body.byteLength,4)
 const body=new ReadableStream({start(c){c.enqueue(new Uint8Array(2))}})
 await assert.rejects(whole(async(u,{signal})=>{const r=new Response(body,{headers:{'content-length':'4'}});return {ok:true,headers:r.headers,arrayBuffer:()=>new Promise((_,no)=>signal.addEventListener('abort',()=>no(signal.reason)))}},'/a',{},{rest:20,rate:25}),{name:'TimeoutError'})
 let k=0;const desk=fileDesk({doc:null,wait:async()=>{},fetch:async()=>{k++;return new Response(k<3?'12':'1234')}})
 assert.equal((await desk.bring('/m',{bytes:4})).byteLength,4);assert.equal(k,3)
 await assert.rejects(desk.bring('/n',{bytes:9}),/Incomplete/);assert.equal(desk.missing.length,0)
 console.log('time by size, stalled lines, bring ok')
}
