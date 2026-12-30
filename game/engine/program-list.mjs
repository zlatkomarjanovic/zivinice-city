// Writes ../Assets/Cooked/programs.json: the sources of all shader programs that the
// game uses, in the order in which it needs them. program-bank.js links them in the
// background while the town is still being built, on the cores that have nothing to do.
//   node engine/program-list.mjs <preview or url> [--modes=full,compact,tiles] [--heap=<file>]
// full and compact are the classic town, tiles and tiles-compact the streamed one. Each keeps
// its own mark in m, because the page links only what its way of drawing needs.
// Run it again after a change of materials, lights or shaders. An old list does no harm:
// the build leaves out what does not fit any more (program-age.cjs) and says how many.
import {writeFileSync,mkdirSync,existsSync,readFileSync} from 'node:fs'
import {open} from '../chrome.mjs'
import {packPrograms,plainText} from './program-bank.js'
import age from './program-age.cjs'
const args=process.argv.slice(2),flags={},rest=[]
for(const a of args){const m=/^--([a-z]+)(?:=(.*))?$/.exec(a);if(m)flags[m[1]]=m[2]??'1';else rest.push(a)}
const target=rest[0];if(!target){console.error('usage: node engine/program-list.mjs <preview or url>');process.exit(2)}
const base=/^https?:/.test(target)?target:'http://127.0.0.1:8770/'+target
const out=flags.out||'../Assets/Cooked/programs.json'
// Works on what the game really hands to the driver, whoever made it.
const inject=`(()=>{const G=WebGL2RenderingContext.prototype,text=new WeakMap(),parts=new WeakMap(),list=window.__programs=[],seen=new Set()
 const own=(name,f)=>{const old=G[name];G[name]=function(...a){f.call(this,...a);return old.apply(this,a)}}
 own('shaderSource',(s,t)=>text.set(s,t))
 own('attachShader',(p,s)=>{const r=parts.get(p)||{s:[],b:[]};r.s.push(s);parts.set(p,r)})
 own('bindAttribLocation',(p,i,n)=>{const r=parts.get(p)||{s:[],b:[]};r.b.push([i,n]);parts.set(p,r)})
 own('linkProgram',p=>{const r=parts.get(p);if(!r||r.s.length!==2)return;const row={v:text.get(r.s[0]),f:text.get(r.s[1]),b:r.b,t:Math.round(performance.now()),w:window.__where||'start'};if(!performance.getEntriesByName('zv:early-picture').length)row.s=1;const k=row.v+'|'+row.f+'|'+JSON.stringify(row.b);if(seen.has(k))return;seen.add(k);list.push(row)})
})()`
const places=[[-127.77,-707.86],[-84,-640],[134,-288],[127,-277],[29,-232],[-54,178],[150,-519],[337,-305],[590,1140],[-654,-641],[1440,-720],[-1200,-1700],[-51,-468],[60,-126],[182,106]]
const all=new Map(),BIT={full:1,compact:2,tiles:4,'tiles-compact':8},modes=(flags.modes||'full,compact,tiles').split(',')
if(modes.some(m=>!BIT[m]))throw Error('modes: '+Object.keys(BIT).join(', '))
for(const [k,mode] of modes.entries()){
 const page=await open({name:'programs-'+mode,width:1280,height:720,inject,lead:!flags.queue,timeout:1500})
 try{
  if(flags.heap){await page.send('HeapProfiler.enable');await page.send('HeapProfiler.startSampling',{samplingInterval:262144})}
  const url=new URL(base);const tiles=mode.startsWith('tiles');url.searchParams.set('gpu',mode==='tiles-compact'?'light':mode.endsWith('compact')?'compact':'full');url.searchParams.set('engine',tiles?'tiles':'classic');url.searchParams.set('at','-127.77,-707.86,-0.2,0');url.searchParams.set('time',tiles?'14:00':'16:20');url.searchParams.set('bank','0')
  if(tiles)url.searchParams.set('weather','suncano')
  await page.send('Page.navigate',{url:url.href})
  for(let i=0;i<1000;i++){await page.sleep(500);let ok=false;try{ok=await page.run("document.getElementById('boot')?.hidden===true")}catch{}if(ok)break;if(i===999)throw Error('The game did not finish loading')}
  await page.sleep(4000)
  // A list of the classic town under the name of the streamed one would be worse than none.
  if(tiles&&!await page.run('!!zv.city.town'))throw Error('The streamed town did not start: '+[...new Set(page.messages)].slice(0,4).join(' | '))
  if(flags.heap&&!k){
   console.log('heap',JSON.stringify(await page.send('Runtime.getHeapUsage')))
   const {profile}=await page.send('HeapProfiler.stopSampling');writeFileSync(flags.heap,JSON.stringify(profile))
   await page.send('HeapProfiler.collectGarbage');console.log('after collection',JSON.stringify(await page.send('Runtime.getHeapUsage')))
  }
  const visit=async(name,js,rest=1600)=>{await page.run(`window.__where=${JSON.stringify(name)};${js};0`);await page.sleep(rest)}
  // Without an address the game starts in the centre. That view counts as a start too.
  await visit('start',"zv.moveTo(...zv.city.D.places[0].slice(1))",6000)
  for(const [x,z] of places){for(const yaw of [0,1.57,3.14,4.71])await visit('walk',`zv.moveTo(${x},${z},${yaw})`,yaw?900:3500)}
  await visit('air',"zv.test.place({x:-120,z:-700,yaw:2,pitch:-.4,air:true,alt:46})",4000)
  await visit('air',"zv.test.place({x:120,z:-300,yaw:0,pitch:-.6,air:true,alt:180})",4000)
  await visit('air',"zv.test.place({air:false})",800)
  await visit('drive',"zv.moveTo(-23,-368,2.8);zv.test.enter()",5000);await visit('drive',"zv.test.exitCar()",1500)
  for(const t of [1170,1320,420])for(const [x,z] of [places[0],places[3],places[5]])await visit('time',`zv.changeTime(${t});zv.moveTo(${x},${z},1)`,2500)
  await visit('rain',"zv.changeTime(800);document.getElementById('water').click()",3000)
  const rows=await page.run('JSON.stringify(__programs)').then(JSON.parse)
  const times=new Map()
  for(const r of rows){r.v=plainText(r.v);r.f=plainText(r.f);const key=r.v+'|'+r.f+'|'+JSON.stringify(r.b),was=all.get(key),n=(times.get(key)||0)+1;times.set(key,n);if(was){was.m|=BIT[mode];was.n=Math.max(was.n,n);if(r.s)was.s=1}else all.set(key,{...r,n,m:BIT[mode]})}
  const by={};for(const r of rows)by[r.w]=(by[r.w]||0)+1
  console.log(mode,rows.length,'programs',JSON.stringify(by),'messages',[...new Set(page.messages)].slice(0,8))
 }finally{await page.close()}
}
// The programs of the tiles are the largest and the first picture needs all of them: they go first.
const tile=r=>/^#define ZV_(TILE|DISSOLVE)\b/m.test(r.v)?0:1
// Modes that were not recorded this time keep what they had.
const others=Object.keys(BIT).filter(k=>!modes.includes(k)).reduce((n,k)=>n|BIT[k],0)
if(others&&existsSync(out)){
 const old=JSON.parse(readFileSync(out,'utf8')),text=l=>l.map(i=>old.lines[i]).join('\n');let kept=0
 for(const p of old.programs)if(p.m&others){
  const v=text(p.v),f=text(p.f),key=v+'|'+f+'|'+JSON.stringify(p.b),was=all.get(key);kept++
  if(was){was.m|=p.m&others;was.n=Math.max(was.n,p.n||1)}else all.set(key,{v,f,b:p.b,m:p.m&others,n:p.n||1,w:['start','walk','air','time'][p.w]||'walk'})
 }
 console.log('kept',kept,'programs of the modes that were not recorded')
}
const when={start:0,walk:1,air:2,drive:2,time:3,rain:3}
const body={made:new Date().toISOString().slice(0,10),...packPrograms([...all.values()].map((r,i)=>({v:r.v,f:r.f,b:r.b,m:r.m,n:r.n,...(r.s?{s:1}:{}),w:when[r.w]??1,i,tile:tile(r)})).sort((a,b)=>(b.s||0)-(a.s||0)||a.w-b.w||a.tile-b.tile||a.i-b.i).map(({i,tile,...r})=>r))}
mkdirSync('../Assets/Cooked',{recursive:true});age.mark(body);writeFileSync(out,JSON.stringify(body))
console.log('written',body.programs.length,'programs,',body.lines.length,'lines,',(JSON.stringify(body).length/1e6).toFixed(1),'MB')
process.exit(0)
