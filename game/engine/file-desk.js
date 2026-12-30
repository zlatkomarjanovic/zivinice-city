// Fetches the files of the game and deals with those that do not arrive.
//
//   const desk=fileDesk()
//   await desk.get(url,{what,needed:true})   a Response. Three attempts, then the file is
//                                            named on the screen. The start waits until a
//                                            press on the button has brought it.
//   await desk.get(url,{what,late})          null after three attempts, the game goes on.
//                                            The button tries again, late(response) gets
//                                            what arrives then.
//   desk.ahead(urls)                         fetches them while the page is still building,
//                                            a few at a time. get() and take() find them.
//   await desk.take(url)                     {body,type} of such a file, else null
//   await desk.bring(url,{bytes})            the ArrayBuffer, three attempts, then it throws.
//                                            For parts that have an answer of their own.
//   desk.missing                             list of what is still not there
//
// The card is built here because it has to work before anything else is loaded.
const names=[[/^data\b|^geo\b/,'Teren i zgrade'],[/^light\b/,'Dnevno svjetlo'],[/^gpu\b/,'Prikaz slike'],[/^sky\b/,'Nebo'],[/^tree\b/,'Krošnje drveća'],
 [/^player\b/,'Igrač'],[/^rigs\b|^parish\b/,'Prolaznici'],[/^network\b|^roadedges\b/,'Mreža ulica'],[/^homes\b|^corridor\b|^details\b/,'Kuće i fasade'],[/^walks?\b/,'Trotoari i staze'],
 [/^landscape\b/,'Polja i šume'],[/^directory\b/,'Imenik mjesta'],[/^flight|^orbit/,'Fotografija iz zraka'],[/^tree_/,'Drvo'],[/^car_|^m4/,'Automobil'],[/^prop_|^lamp|^sign/,'Ulična oprema'],[/_(col|nor|arm|rough)$/,'Tekstura'],[/^shop_/,'Lokal']]
// /a/plaster_white_col-0123456789abcdef.jpg is the scan plaster_white_col.
export const fileName=url=>decodeURIComponent(String(url).split('?')[0].split('/').pop()).replace(/-[0-9a-f]{16}(?=\.)/,'')
export function describe(url){
 const file=fileName(url),stem=file.replace(/\.[a-z0-9]+$/,''),known=names.find(([p])=>p.test(stem))
 return known?known[1]+' ('+stem+')':stem
}
// Bosnian counts 2 to 4 (22, 23...) differently from 5 and more.
export function wording(count,needed){
 const few=count%10>1&&count%10<5&&!(count%100>11&&count%100<15),one=count===1
 return {title:one?'Datoteka nije učitana':few?count+' datoteke nisu učitane':count%10===1&&count%100!==11?count+' datoteka nije učitana':count+' datoteka nije učitano',
  text:needed?'Igra '+(one?'je':'ih')+' čeka da bi se pokrenula. Provjeri vezu i pokušaj ponovo.':one?'Igra radi i bez nje, samo taj dio izgleda jednostavnije.':'Igra radi i bez njih, samo ti dijelovi izgledaju jednostavnije.'}
}
const css=`#fileDesk{position:fixed;z-index:100;left:50%;bottom:max(16px,env(safe-area-inset-bottom));transform:translateX(-50%);width:min(430px,calc(100vw - 32px));max-height:calc(100dvh - 36px - env(safe-area-inset-bottom));overflow:auto;overscroll-behavior:contain;box-sizing:border-box;padding:18px 20px;border-radius:16px;border:1px solid rgba(255,255,255,.16);background:rgba(26,29,31,.96);color:#f1efe9;box-shadow:0 14px 44px rgba(0,0,0,.42);font:14px/1.45 system-ui,"Segoe UI",sans-serif;text-align:left;pointer-events:auto}
#fileDesk[hidden]{display:none}#fileDesk h2{margin:0 0 4px;font-size:15px;font-weight:600;display:flex;gap:10px;align-items:center}#fileDesk h2 svg{flex:none}
#fileDesk p{margin:0;color:#c3c0b8}#fileDesk ul{margin:8px 0 0;padding:0 0 0 18px;max-height:30vh;overflow:auto;overflow-wrap:anywhere}
#fileDesk div{display:flex;gap:10px;margin-top:14px}#fileDesk button{font:inherit;padding:8px 16px;border-radius:10px;border:1px solid rgba(255,255,255,.22);background:none;color:inherit;cursor:pointer}#fileDesk button:first-child{background:#f1efe9;color:#16191b;border-color:#f1efe9}#fileDesk button:focus-visible{outline:2px solid #e8b04a;outline-offset:2px}#fileDesk button:disabled{opacity:.55;cursor:default}`
// A time limit has to fit the file: with a fixed one of 15 or 30 s a slow line never got the
// large files, however often it asked. 45 s to the first byte, then 20 s and what the size
// needs at 25 kB/s. Without a size (compressed on the way) 180 s.
export async function whole(ask,url,options={},{first=45e3,rest=20e3,rate=25}={}){
 const stop=new AbortController(),outer=options.signal,end=()=>stop.abort(outer.reason)
 const limit=ms=>setTimeout(()=>stop.abort(new DOMException('Too slow','TimeoutError')),ms)
 if(outer)outer.aborted?end():outer.addEventListener('abort',end,{once:true})
 let timer=limit(first)
 try{
  const res=await ask(url,{...options,signal:stop.signal});clearTimeout(timer)
  if(!res.ok)throw Error('HTTP '+res.status)
  const size=res.headers?.get?.('content-encoding')?0:+res.headers?.get?.('content-length')||0
  timer=limit(size?rest+size/rate:rest+160e3)
  return {body:await res.arrayBuffer(),type:res.headers?.get?.('content-type')||''}
 }finally{clearTimeout(timer);outer?.removeEventListener('abort',end)}
}
export function fileDesk({doc=globalThis.document,fetch:ask=(...a)=>fetch(...a),wait=ms=>new Promise(r=>setTimeout(r,ms)),pauses=[0,350,1400]}={}){
 const missing=[];let card=null,required=false
 // One window for all speculative transfers. Direct reads never wait for spare lanes.
 const early=new Map(),taken=new Set(),held=new Map(),urgent=[],background=[]
 let ceiling=6,cap=96*1048576,retained=0,active=0
 const key=url=>globalThis.location?.href?new URL(url,location.href).href:url
 function release(url){
  const job=early.get(url)
  early.delete(url);retained-=held.get(url)||0;held.delete(url)
  return job
 }
 function trim(){
  while(held.size&&(retained>cap||held.size>1024))release(held.keys().next().value)
 }
 async function transfer({url,priority,resolve},speculative){
  let data=null
  try{data=await whole(ask,url,{priority})}catch{}
  if(early.has(url)){const size=data?.body.byteLength||0;held.set(url,size);retained+=size;trim()}
  resolve(data)
  if(speculative){active--;pump()}
 }
 function pump(){
  while(active<ceiling&&(urgent.length||background.length)){
   active++
   transfer(urgent.shift()||background.shift(),true)
  }
 }
 function budget(lanes,bytes){
  ceiling=Math.max(1,Math.min(8,lanes|0));cap=Math.max(0,bytes);trim();pump()
 }
 async function ahead(urls,{lanes=6,priority='low'}={}){
  const list=[...new Set(urls.map(key))]
  await Promise.all(Array.from({length:lanes},async()=>{
   while(list.length){
    const url=list.shift();if(taken.has(url)||early.has(url))continue
    const job=new Promise(resolve=>(priority==='high'?urgent:background).push({url,priority,resolve}))
    early.set(url,job);pump();await job
   }
  }))
 }
 // Given away once, so that nothing is held twice. What failed is asked for the normal way.
 function claimed(url){
  if(taken.size>=8192)taken.delete(taken.values().next().value)
  taken.add(key(url))
 }
 async function take(url){
  url=key(url);const job=release(url)
  claimed(url)
  // A direct read takes over queued work, keeping existing peek and ahead waiters.
  if(job)for(const queue of [urgent,background]){
   const i=queue.findIndex(item=>item.url===url)
   if(i<0)continue
   const [item]=queue.splice(i,1)
   item.priority='high';transfer(item,false);break
  }
  return job?await job:null
 }
 const peek=async url=>(await early.get(globalThis.location?.href?new URL(url,location.href).href:url))?.body||null
 async function once(url,again,bytes){
  const had=again?null:await take(url)
  if(had&&!(bytes&&had.body.byteLength!==bytes))return had
  // The body has to arrive too: a cut connection shows only there.
  const got=await whole(ask,url,{cache:again?'reload':'default'})
  if(bytes&&got.body.byteLength!==bytes)throw Error('Incomplete')
  return got
 }
 const answer=got=>new Response(got.body,{headers:{'content-type':got.type}})
 async function tries(url,bytes){
  let last
  for(const [k,ms] of pauses.entries()){
   if(ms)await wait(ms)
   try{return await once(url,k>0,bytes)}catch(error){last=error}
  }
  throw last
 }
 const bring=async(url,{bytes=0}={})=>(await tries(url,bytes)).body
 function draw(){
  if(!doc?.body)return
  if(!card){
   const style=doc.createElement('style');style.textContent=css;doc.head.append(style)
   card=doc.createElement('section');card.id='fileDesk';card.setAttribute('role','alert');card.hidden=true
   card.innerHTML='<h2><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#e8b04a" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3.2 18 16.6H2z"/><path d="M10 8.2v4M10 14.4v.1"/></svg><span></span></h2><p></p><ul></ul><div><button type="button">Pokušaj ponovo</button><button type="button">Zatvori</button></div>'
   doc.body.append(card)
   for(const type of ['keydown','keyup','keypress','click','pointerdown','pointerup','wheel','touchstart','touchmove'])
    card.addEventListener(type,e=>e.stopPropagation(),{passive:true})
   const [again,close]=card.querySelectorAll('button')
   again.onclick=()=>retry();close.onclick=()=>{card.hidden=true;for(const m of missing)m.seen=true}
  }
  const busy=missing.every(m=>m.retrying),needed=missing.filter(m=>m.needed),shown=missing.length&&(needed.length||missing.some(m=>!m.seen)||busy)
  card.hidden=!shown
  const focus=needed.length&&!required
  required=!!needed.length
  if(!shown)return
  const [again,close]=card.querySelectorAll('button')
  const words=wording(missing.length,needed.length>0)
  card.querySelector('h2 span').textContent=words.title
  card.querySelector('p').textContent=words.text
  card.querySelector('ul').replaceChildren(...missing.slice(0,8).map(m=>{const li=doc.createElement('li');li.textContent=m.what+' · '+m.why;return li}),...(missing.length>8?[Object.assign(doc.createElement('li'),{textContent:'i još '+(missing.length-8)})]:[]))
  const refocus=required&&again.disabled&&!busy&&doc.activeElement===doc.body
  close.hidden=!!needed.length;again.disabled=busy;again.textContent=busy?'Učitavam…':'Pokušaj ponovo'
  if(focus||refocus){
   if(doc.pointerLockElement)doc.exitPointerLock?.()
   again.focus({preventScroll:true})
  }
 }
 async function retry(){
  // A slow download or late callback must not block a newly missing dependency.
  const batch=missing.filter(m=>!m.retrying)
  if(!batch.length)return
  for(const m of batch)m.retrying=true
  draw()
  await Promise.all(batch.map(async m=>{
   try{
    await m.done(answer(await once(m.url,true,m.bytes)))
    missing.splice(missing.indexOf(m),1)
   }catch(error){m.why=reason(error);m.seen=false}
   finally{m.retrying=false;draw()}
  }))
 }
 const reason=error=>/^HTTP \d+$/.test(error?.message)?'greška '+error.message.slice(5):error?.message==='Incomplete'?'nepotpuna datoteka':error?.name==='TimeoutError'?'predugo čekanje':'nema veze'
 async function get(url,{what=describe(url),needed=false,late=null,bytes=0}={}){
  try{return answer(await tries(url,bytes))}catch(error){
   console.warn('[files]',fileName(url),error?.message||error)
   const entry={url,what,needed,bytes,why:reason(error),seen:false,done:()=>{}}
   missing.push(entry)
   if(needed)return new Promise(ok=>{entry.done=ok;draw()})
   if(late)entry.done=res=>late(res)
   draw();return null
  }
 }
 // The line is back: nobody has to press the button.
 globalThis.addEventListener?.('online',()=>{if(missing.length)retry()})
 return {get,bring,retry,missing,ahead,take,peek,budget,claimed,has:url=>early.has(key(url))}
}
