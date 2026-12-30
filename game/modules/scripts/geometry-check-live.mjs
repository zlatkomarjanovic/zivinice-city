// Which cooked objects does the running game not find, and why? And where does the player really
// bump into something? One visit answers both; geometry-check.mjs reads the answer.
//   node heavy.mjs node geometry-check-live.mjs [preview=geometry] [--quick]     --quick: no collision raster
// Writes .venv/geo/live.json (objects, houses, places) and .venv/geo/walls.bin (one bit per 50 cm of the town).
// Every object of the cook without a partner in the scene gets one of these answers:
//   facade    left out on purpose: walls of street-building.js, repaired asphalt of roadkit.js (tileFacades)
//   index     left out on purpose: the module asked city.drawn() and skipped the whole mesh
//   later     not there at the first count, found after a walk over the town
//   changed   the module draws something with the same names in another place or size: seen twice
//   tile      no such name in the scene any more: the tile alone shows it, nothing is missing or doubled
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import esbuild from 'esbuild'
import where from './engine/cook/where.cjs'
import {open} from './chrome.mjs'
const [name='geometry']=process.argv.slice(2).filter(a=>!a.startsWith('--')),quick=process.argv.includes('--quick')
const out='.venv/geo/';mkdirSync(out,{recursive:true})
const rows=new Map();for(const l of readFileSync(where.raw+'replaced.txt','utf8').split('\n')){const [id,module,called]=l.split('\t');if(called)rows.set(id,{module,called})}
const start=JSON.parse(readFileSync(where.city+'start.json','utf8')),owner=new Map();for(const [k,ids] of Object.entries(start.rest))for(const id of ids)owner.set(id,k)
const ident=esbuild.buildSync({entryPoints:['engine/identity.js'],bundle:true,write:false,format:'iife',globalName:'ident'}).outputFiles[0].text.replace(/^("use strict";\s*)?var ident ?=/,'globalThis.ident=')
const TOWN=[-1060,-1460,920,1140],STEP=.5
const page=await open({name:'geometry',width:1280,height:720,warm:true,timeout:1500})
try{
 const began=Date.now()
 await page.send('Page.navigate',{url:`http://127.0.0.1:8770/${name}?at=134,-288,0,0&time=13:00&traffic=0`})
 for(;;await page.sleep(1000)){
  if(await page.run("!!globalThis.zv?.city?.town&&document.getElementById('boot').hidden").catch(()=>false))break
  if(Date.now()-began>600e3)throw Error('The game was not ready\n'+page.messages.join('\n'))
 }
 console.log(`ready after ${((Date.now()-began)/1e3).toFixed(0)} s`);await page.sleep(20000)
 await page.run(ident+'\n;0')
 const count=()=>page.run('({stats:{...zv.city.town.report().replaced},left:zv.city.town.replacer.unmatched()})')
 const first=await count();console.log('first',JSON.stringify(first.stats))
 const spots=[[-128,-708],[114,-367],[396,-563],[-346,-775],[134,-288],[-592,-1045],[122,-17],[-458,744],[24,-361],[69,-516],[-717,-1272],[4,288],[296,-340],[-150,-830],[595,524],[472,-20],[-46,-463],[-113,-192],[80,-460],[-66,232],[-900,-900],[700,900],[-700,300]]
 await page.run(`(async()=>{const was=zv.test.pose();for(const [x,z] of ${JSON.stringify(spots)}){zv.test.place({x,z,yaw:0,pitch:0});await new Promise(r=>setTimeout(r,900));zv.city.town.replace(zv.scene)}zv.test.place(was);return 0})()`)
 const last=await count();console.log('last ',JSON.stringify(last.stats))
 const scene=await page.run(`(()=>{
  const {scene,T,city}=zv,list=[],b=new T.Box3(),tiles=city.town.city?.root
  const shown=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true}
  scene.traverse(o=>{
   if(!(o.isMesh||o.isLine||o.isPoints)||o.userData.cooked!==undefined)return
   for(let p=o;p;p=p.parent)if(p===tiles)return
   const g=o.geometry,p=g?.attributes?.position;if(!p)return
   if(o.isInstancedMesh&&!o.count)return
   let box=null;try{b.setFromObject(o);box=[b.min.x,b.min.y,b.min.z,b.max.x,b.max.y,b.max.z].map(v=>Math.round(v*100)/100)}catch{}
   let live='';for(let q=o;q&&!live;q=q.parent)if(q.userData.live)live=String(q.userData.live)
   list.push({d:ident.describe(o),on:shown(o)&&o.layers.mask!==0,n:o.isInstancedMesh?o.count:1,t:(Math.min(g.drawRange.count,g.index?g.index.count:p.count))/3|0,box,live})
  });return list})()`)
 const D=await page.run(`(()=>{const D=zv.city.D;return {blocks:D.blocks.map(([p,id])=>[p.map(q=>[+q[0],+q[1]]),id]),open:[...D.openSites],retired:[...(D.retired||[])],places:D.places.map(p=>p.slice(0,5)),circles:D.circles}})()`)
 // The parked cars and the paved bays under them, for the check of the kerb drives.
 const bays=await page.run(`(()=>{const l=zv.scene.userData.kerbCars||[];return {cars:[...l],drives:l.drives||[],why:l.why}})()`)
 let walls=null
 if(!quick){
  const [x0,z0,x1,z1]=TOWN,w=(x1-x0)/STEP,h=(z1-z0)/STEP,all=Buffer.alloc(w*h/8|0),t=Date.now()
  for(let z=0;z<h;z+=200){
   const s=await page.run(`(()=>{const w=${w},n=${Math.min(200,h-z)},a=new Uint8Array(w*n/8),f=zv.test.blocked;for(let j=0;j<n;j++)for(let i=0;i<w;i++)if(f(${x0}+(i+.5)*${STEP},${z0}+(${z}+j+.5)*${STEP}))a[(j*w+i)>>3]|=1<<((j*w+i)&7);let s='';for(let k=0;k<a.length;k+=8192)s+=String.fromCharCode(...a.subarray(k,k+8192));return btoa(s)})()`)
   Buffer.from(s,'base64').copy(all,z*w/8)
  }
  walls={x0,z0,w,h,step:STEP};writeFileSync(out+'walls.bin',all);console.log(`collision raster ${w} x ${h}, ${((Date.now()-t)/1e3).toFixed(0)} s`)
 }
 // ---- the answer for every one
 const parts=d=>d.split('|'),names=new Map()
 for(const o of scene){const [kind,n]=parts(o.d),k=kind+'|'+n;(names.get(k)||names.set(k,[]).get(k)).push(o)}
 const now=new Map(last.left),classes={facade:[],index:[],later:[],changed:[],tile:[]}
 const listed=new Map();for(const id of JSON.parse(readFileSync(where.city+'replaced.json','utf8')).list)listed.set(id,(listed.get(id)||0)+1)
 const facade=q=>q.module==='street-building'||q.module==='street-building.js'||/^mesh\|Kolovoz: patch\|/.test(q.called)
 const put=(k,id,n,more={})=>{const q=rows.get(id)||{module:owner.get(id)||'?',called:'?'};classes[k].push({id,n,module:q.module,called:q.called,...more})}
 for(const [id,n0] of first.left){
  const n=now.get(id)||0,q=rows.get(id)||{module:'?',called:''};if(n0>n)put('later',id,n0-n)
  if(!n)continue
  const [kind,nm]=parts(q.called),same=(names.get(kind+'|'+nm)||[]).filter(o=>o.on)
  if(facade(q)&&!same.length)put('facade',id,n)
  else if(nm&&same.length)put('changed',id,n,{live:same.slice(0,4).map(o=>({d:o.d,box:o.box,t:o.t,reason:o.live}))})
  else put('tile',id,n)
 }
 const skipped=last.stats.skipped||0,sum=k=>classes[k].reduce((s,q)=>s+q.n,0)
 console.log('cook lists',[...listed.values()].reduce((a,b)=>a+b,0),'skipped whole by modules',skipped)
 for(const k of Object.keys(classes)){
  console.log(k.padEnd(8),sum(k));if(k==='facade')continue
  const by={};for(const q of classes[k]){const m=by[q.module]??=[0,q.called];m[0]+=q.n}
  for(const [m,[n,c]] of Object.entries(by).sort((a,b)=>b[1][0]-a[1][0]))console.log('   ',String(n).padStart(4),m,c.slice(0,130))
 }
 writeFileSync(out+'live.json',JSON.stringify({when:new Date().toISOString(),cook:where.sourceOf(where.city),first:first.stats,last:last.stats,classes,scene,D,bays,balance:last.stats.balance,walls,messages:page.messages}))
 console.log('balance',JSON.stringify(last.stats.balance))
 for(const m of page.messages.slice(0,20))console.log('page:',m.slice(0,300))
}finally{await page.close()}
process.exit(0)
