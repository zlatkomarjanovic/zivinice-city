// Cook, first half: runs the classic town once in headless Chrome and saves
// the finished scene as the raw dump of ENGINE.md.
//
//   node engine/cook/bake.mjs                     whole town to ../Assets/Cooked/raw
//   node engine/cook/bake.mjs --out=DIR           another target folder
//   node engine/cook/bake.mjs --query=aden=2024   a variant of the town
//   node engine/cook/bake.mjs --reuse             the town of the last bake again, page and script,
//                                                 also when modules changed since
//   node engine/cook/bake.mjs --check             only: do app.js, forest.js, life.js and courtyard.js
//                                                 still have the places this script needs? No Chrome
//   node engine/cook/bake.mjs --ledger --out=../Assets/Cooked/raw-2
//                                                 no export: the streamed game against that dump. Does every
//                                                 module change the same data as in the cook? (PLAN-START.md, 3)
//   node engine/cook/bake.mjs --hold=240          no export, page stays open and runs
//                                                 .venv/bake/in/*.js, answers in .venv/bake/out
//
// The page is the normal preview page. Only its application script is replaced
// by a readable bundle with five small additions made in memory (see seams),
// so app.js needs no code for the cook. forest.js and life.js hand out their
// lists the same way. Nothing is rendered: frames stop at the
// point where the scene is complete, which keeps the graphics card free.
import {createServer} from 'node:http'
import {createHash} from 'node:crypto'
import {spawnSync,execFileSync,execFile} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {createReadStream,existsSync,mkdirSync,openSync,closeSync,writeSync,readFileSync,readdirSync,rmSync,renameSync,writeFileSync,statSync} from 'node:fs'
import {join,resolve} from 'node:path'
import esbuild from 'esbuild'
process.chdir(fileURLToPath(new URL('../..',import.meta.url)))
const {default:store}=await import('../../asset-store.cjs')
const {open}=await import('../../chrome.mjs')
const {compare}=await import('./ledger.js')
// Differences of --ledger that are meant: [pattern of the message, reason]. Empty is right.
const ALLOWED=[]
const flag=(k,d='')=>{const a=process.argv.find(v=>v.startsWith('--'+k+'='));return a?a.slice(k.length+3):process.argv.includes('--'+k)?'1':d}
const check=flag('check')==='1'
// The game with its tiles instead of the bare town. Nothing is written into the folder of the dump.
const ledger=flag('ledger')==='1'
const work='.venv/bake/',hold=+flag('hold','0'),query=flag('query')
const out=resolve(hold?work+'raw':flag('out','../Assets/Cooked/raw'))
const stamp=()=>((performance.now()-began)/1e3).toFixed(1).padStart(6)+' s'
const began=performance.now(),say=(...a)=>console.log(stamp(),...a)
mkdirSync(work,{recursive:true})

// ---- page ---------------------------------------------------------------------
const pagePath='../Deliverables/Preview/'+(ledger?'ledger':'bake')+'.html'
let target=null
if(ledger){
 target=JSON.parse(readFileSync(out+'/calls.json','utf8'))
 const town='city'+(/raw(-[a-z0-9]+)?$/.exec(out)?.[1]||'')
 process.env.ZV_CITY=town;say('against '+target.calls.length+' calls of dump '+target.source+', tiles of '+town)
}
if(!check&&(!flag('reuse')||!existsSync(pagePath))){
 const r=spawnSync(process.execPath,['pack.cjs','--preview',ledger?'ledger':'bake','--live'],{encoding:'utf8',maxBuffer:1<<26})
 if(r.status)throw Error('pack.cjs failed\n'+r.stderr)
 say(r.stdout.trim().split('\n').at(-1))
}
// Every anchor must exist exactly once. A changed app.js stops the bake here
// instead of giving a dump with something silently missing.
const locals=`city,D,span,waterways,railway,west,apartments,walks,crossing,trgovina,parish,eastSide,works,art,parkArea,konjuh,
campus,strip,walkFilm,firstBlock,parkWalk,market,markana,skolaWalk,trafficLights,meadows,court,yards,district,trim,stations,lastBlock,
mall,lamps,hall,squareDetail,plaza,parkBar,garage,furnishings,streetSigns,energy,solids,circles,grove,groveCells,plants,life,rails,exposed,
network,lanes,catalog,tour,sections,adenCars,bankCars,haremCars,streetCars,lightingCycle,terrainCity,mainStreet,ground,blocked,walkable,place,pose,
changeTime,updateWorld,floorStep,pavingHeight,bayHeight,haremHeight,sky,sun,cam,kit,pbr,mats,tex,chunks`.replace(/\s+/g,'')
const seams=[
 ["import * as T from './engine/street-geometry.js'\n",m=>m+"import {flush as bakeFlush} from './alije-roads.js'\nimport {homeHooks as bakeHomes} from './homes-hooks.js'\nglobalThis.bakeStart?.(T)\n"],
 ["const pbr=createPBR(T,bundle.pbr,streetPicture,reduced,{lazy:tiled})\n",m=>m+'globalThis.bakePBR?.(pbr)\n'],
 ['if(kit)useCarKit(kit)\n',m=>'globalThis.bakeCity?.(city)\n'+m],
 [' if(prepare){\n',m=>' if(globalThis.bakeStart)return\n'+m],
 // Export stops the animation loop. Geometry is final after the first simulation
 // step, before the public loader awaits rendered frames and GPU fences.
 ["stepFrame(performance.now());timing('Frame')\n",m=>m+"if(globalThis.bakeStart){resume.hidden=true;return}\n"],
 ['if(__PRIVATE_HOME__)window.zv={',m=>`globalThis.bakeLocals={${locals},homes:bakeHomes,flush:()=>bakeFlush(),step:now=>stepFrame(now,true),get woodland(){return woodland},get air(){return air}}\n`+m]
]
let app=readFileSync('app.js','utf8').replaceAll('\r\n','\n')
for(const [anchor,edit] of seams){
 if(app.split(anchor).length!==2)throw Error('bake.mjs: anchor not found exactly once in app.js: '+anchor.trim())
 app=app.replace(anchor,()=>edit(anchor))
}
// Which call changes what (engine/cook/ledger.js). courtyard and boundaries are left out on
// purpose: private home and private parcels. What they change is kept as a number only.
// A call that app.js no longer has is reported and does not stop the bake.
const calls={bridges:'bridges(city)',rivers:'rivers(city,span)',station:'station(city,span)',passage:'passage(city)',centreWalk:'centreWalk(city,plan)',
 promenade:'promenade(city,plan,details)',south:'south(city)',sidewalks:'sidewalks(terrainCity,span,plan,walkData)',roadInfill:'roadInfill({...terrainCity,land:ground})',
 bingoCross:'bingoCross(terrainCity)',elvisa:'elvisa(terrainCity)',church:'church(city)',east:'east(city)',sites:'sites(city)',
 culture:'culture({...city,highwayGround:span.land})',parkLayout:'parkLayout(terrainCity)',konjuhSite:'konjuhSite(city)',schools:'schools(city,works)',
 boulevard:'boulevard(city)',walkBulevar:'walkBulevar(city)',walkStart:'walkStart(city)',walkCentre:'walkCentre(city)',pijaca:'pijaca(city)',
 markanova:'markanova(city)',walkSchool:'walkSchool(city)',signals:'signals(terrainCity,network,lanes)',homes:'homes(terrainCity,housingData)',corridor:'corridor(city,corridorData)',
 windows:'windows(city,corridorData)',fuel:'fuel({...city,forecourtGround:span.land})',walkEnd:'walkEnd(city)',parking:'parking(city)',
 lighting:'lighting(terrainCity)',alije:'alije(terrainCity,stage)',omegaMall:'omegaMall(city)',omegaHome:'omegaHome(city)',schoolStreet:'schoolStreet(city)',
 healthCentre:'healthCentre(city)',sweep:'sweep(city)',prayerHall:'prayerHall(city)',centreSquare:'centreSquare(city)',civicWalk:'civicWalk(city)',parkCafe:'parkCafe(city)',
 motorPool:'motorPool(terrainCity,lanes,network,mall)',transportFinish:'transportFinish({...terrainCity,mall,span})',residentialFinish:'residentialFinish(terrainCity)',
 boulevardFinish:'boulevardFinish(city)',bingoForecourt:'bingoForecourt(city,span.land)',campusFinish:'campusFinish(city)',shopStreet:'shopStreet(city,lanes,network.rules)',
 publicOffices:'publicOffices(city)',lanterns:'lanterns(city)',urban:'urban(terrainCity,network,walks,blocked,housingData)',streetPlates:'streetPlates(terrainCity,lanes,walks,crossing,blocked)',
 groundHoles:"groundHoles(city)",secondSchool:"secondSchool(city)",
 raiseSigns:'raiseSigns(terrainCity,{roads:D.roads,crossing,blocked})'}
let wrapped=0
for(const [name,call] of Object.entries(calls)){
 if(app.split(call).length!==2){say('not in the ledger: '+name);continue}
 app=app.replace(call,()=>`bakePart('${name}',()=>${call})`);wrapped++
}
// The private interior must not reach the dump, so its two modules are bundled
// in their public form. The rest of the page stays the local build.
const closed={name:'closed-home',setup(b){b.onLoad({filter:/[\\/](courtyard|residence)\.js$/},a=>{
 const text=readFileSync(a.path,'utf8')
 return {contents:text.replaceAll('__PRIVATE_HOME__','false'),loader:'js'}
})}}
// The woods are placed cell by cell around the visitor. The dump needs all of
// them, so the module hands out its full list (kept in memory until forest.js
// has a placements function of its own).
const woods={name:'all-trees',setup(b){b.onLoad({filter:/[\\/]forest\.js$/},a=>{
 let text=readFileSync(a.path,'utf8')
 if(!/placements\s*\(/.test(text)){
  const anchor=/(const api = \{\r?\n)/
  if(!anchor.test(text)||!text.includes('groupsOf(c)'))throw Error('bake.mjs: anchor for the tree list not found in forest.js')
  text=text.replace(anchor,'$1    placements() { const out = []; for (const c of cells.values()) for (const g of (c.groups || groupsOf(c)).values()) out.push({model: g.model.name, n: g.n, m: g.m, col: g.col, wood: g.wood}); return out },\n')
 }
 return {contents:text,loader:'js'}
})}}
// The parked cars are rows of an instanced fleet inside life.js.
const parked={name:'parked-cars',setup(b){b.onLoad({filter:/[\\/]life\.js$/},a=>{
 const text=readFileSync(a.path,'utf8')
 if(text.split('parkedCars=[]').length!==2)throw Error('bake.mjs: the list of parked cars was not found in life.js')
 return {contents:text.replace('parkedCars=[]','parkedCars=globalThis.bakeParked=[]'),loader:'js'}
})}}
const version=JSON.parse(readFileSync('package.json','utf8')).version
const art='../Assets/Lighting/Zivinice2024/Concept.png'
// minifySyntax removes the branches that the public form never takes.
const common={bundle:true,minifySyntax:true,write:false,legalComments:'none',charset:'utf8',logLevel:'error'}
const kept=work+(ledger?'ledger.js':'app.js'),again=flag('reuse')&&existsSync(kept)
const js=again&&!check?readFileSync(kept,'utf8'):(await esbuild.build({...common,stdin:{contents:app,resolveDir:process.cwd(),sourcefile:'app.js',loader:'js'},plugins:[closed,woods,parked],
 define:{__POLE_ART__:JSON.stringify(existsSync(art)?store.store('pole-art',readFileSync(art)).url:''),__PRIVATE_HOME__:'true',__CITY_VERSION__:JSON.stringify(version)}})).outputFiles[0].text
if(/Predsoblje|Radionica/.test(js))throw Error('bake.mjs: the private interior is still in the bundle')
if(check){
 // A name of the list that app.js no longer has would stop the bake only after its start.
 const bare=app.replace('globalThis.bakeLocals={'+locals,''),lost=locals.split(',').filter(n=>!new RegExp('(^|[^\\w$.])'+n+'\\s*(=[^=]|,|\\}|\\(|\\])','m').test(bare))
 if(lost.length)throw Error('bake.mjs: app.js no longer has '+lost.join(', '))
 say('all '+seams.length+' places and '+locals.split(',').length+' names found, '+wrapped+' of '+Object.keys(calls).length+' calls in the ledger, bundle '+(js.length/1e6).toFixed(1)+' MB, nothing written');process.exit(0)
}
if(!again)writeFileSync(kept,js)
const exporter=(await esbuild.build({...common,entryPoints:['engine/cook/export.js'],format:'iife',globalName:'cook'})).outputFiles[0].text.replace(/^("use strict";\s*)?var cook ?=/,'globalThis.cook=')
const books=(await esbuild.build({...common,entryPoints:['engine/cook/ledger.js'],format:'iife',globalName:'bakeLedger'})).outputFiles[0].text.replace(/^("use strict";\s*)?var bakeLedger ?=/,'globalThis.bakeLedger=')
// The readable bundle names its modules in comments. With them a stack line
// gives the module that made an object.
const modules=[]
js.split('\n').forEach((line,i)=>{const m=/^\s*\/\/ ([\w@./-]+\.(?:js|mjs|cjs|json))$/.exec(line);if(m)modules.push([i+1,m[1]])})
let html=readFileSync(pagePath,'utf8')
{
 const parted=/<script src="\/a\/app-[^"]+"><\/script>/
 if(parted.test(html))html=html.replace(parted,()=>'<script src="/bake-app.js"></script>')
 else{const at=html.lastIndexOf('<script>');if(at<0)throw Error('bake.mjs: application script not found in the page');html=html.slice(0,at)+'<script src="/bake-app.js"></script></body></html>'}
}
const sourceHash=createHash('sha256').update(js).digest('hex').slice(0,16)

// ---- known asset files, so a texture keeps the name of its source ---------------
const sha=b=>createHash('sha256').update(b).digest('hex')
const known=new Map()
for(const [dir,kind] of [['../Assets/PBR','scan'],['../Assets/Council','scan'],['../Assets/Street','image'],['../Assets','image']])
 for(const f of existsSync(dir)?readdirSync(dir):[])if(/\.(jpe?g|png|webp)$/i.test(f)){const h=sha(readFileSync(join(dir,f)));if(!known.has(h))known.set(h,{kind,name:f.replace(/\.\w+$/,'')})}

// ---- local server: page, assets and the receiver of the dump ----------------------
const next=out+'.part'
const files=new Map()
if(!ledger){rmSync(next,{recursive:true,force:true});mkdirSync(join(next,'tex'),{recursive:true})}
const sides={'/dzeno-kud.webp':'image/webp','/nesib-cast.webp':'image/webp','/district-wear.webp':'image/webp','/street-art.webp':'image/webp','/civic-surface.dat':'application/octet-stream'}
const server=createServer((req,res)=>{
 const url=new URL(req.url,'http://127.0.0.1')
 if(req.method==='GET'){
  if(store.serve(req,res))return
  if(sides[url.pathname]){res.writeHead(200,{'Content-Type':sides[url.pathname]});createReadStream(url.pathname.slice(1)).pipe(res);return}
  const body={'/bake':['text/html; charset=utf-8',html],'/bake-app.js':['text/javascript; charset=utf-8',js]}[url.pathname]
  if(!body){res.writeHead(404);res.end();return}
  res.writeHead(200,{'Content-Type':body[0],'Cache-Control':'no-store'});res.end(body[1]);return
 }
 // POST /put?file=geo.bin&at=123   or   POST /tex?ext=jpg (named by content)
 const chunks=[]
 req.on('data',c=>chunks.push(c)).on('end',()=>{
  try{
   if(ledger)throw Error('The check writes nothing')
   const data=Buffer.concat(chunks);let answer={}
   if(url.pathname==='/put'){
    const file=url.searchParams.get('file')
    if(!/^[a-z.]{3,20}$/.test(file))throw Error('Bad file name')
    if(!files.has(file))files.set(file,{fd:openSync(join(next,file),'w'),size:0})
    const f=files.get(file),at=Number(url.searchParams.get('at'))
    if(at===0&&f.size&&hold){closeSync(f.fd);f.fd=openSync(join(next,file),'w');f.size=0}
    if(at!==f.size)throw Error(file+': chunk at '+at+' but '+f.size+' bytes were received')
    writeSync(f.fd,data,0,data.length,at);f.size+=data.length;answer={size:f.size}
   }else if(url.pathname==='/tex'){
    const h=sha(data),ext=data[0]===0xff&&data[1]===0xd8?'jpg':data[0]===0x89&&data[1]===0x50?'png':data.toString('latin1',0,4)==='RIFF'?'webp':'bin'
    const file='tex/'+h.slice(0,20)+'.'+ext
    if(!existsSync(join(next,file)))writeFileSync(join(next,file),data)
    answer={file,hash:h,...known.get(h)}
   }else throw Error('Unknown target')
   res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(answer))
  }catch(error){res.writeHead(500);res.end(String(error.message))}
 })
})
await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
const address='http://127.0.0.1:'+server.address().port+'/bake'+(query?'?'+query:'')

// ---- before any script of the page ----------------------------------------------
const prelude=`(()=>{
 const lines=${JSON.stringify(modules)},ledger=${ledger}
 ${books}
 Error.stackTraceLimit=48
 // Same dump from the same source: no wall clock seeds.
 let s=0x5eed;Math.random=()=>{s=s+0x6d2b79f5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
 // Painted textures stay in main memory. On the graphics card they come out empty
 // after its driver ran short of memory once.
 for(const C of [HTMLCanvasElement,OffscreenCanvas]){
  const get=C.prototype.getContext
  C.prototype.getContext=function(kind,options){return get.call(this,kind,kind==='2d'?{...options,willReadFrequently:true}:options)}
 }
 // Frames are stepped by the exporter.
 if(!ledger)window.requestAnimationFrame=f=>{window.bakeFrame=f;return 1}
 // Keep the original bytes of every decoded picture.
 const blobs=globalThis.bakeBlobs=new WeakMap(),decode=createImageBitmap.bind(window)
 // Pictures that are only textures: nobody draws them here, so their pixels are not needed.
 // One that was ever painted onto a canvas, or decoded again, stays. The size remains readable.
 const plain=new Map(),use=im=>plain.delete(im)
 window.createImageBitmap=async(...a)=>{use(a[0]);const b=await decode(...a);if(a[0] instanceof Blob){blobs.set(b,{blob:a[0],options:a.length<4?a[1]:a[5]});plain.set(b,performance.now())}return b}
 for(const C of [CanvasRenderingContext2D,OffscreenCanvasRenderingContext2D])for(const k of ['drawImage','createPattern']){const draw=C.prototype[k];C.prototype[k]=function(im,...a){use(im);return draw.call(this,im,...a)}}
 globalThis.bakeRelease=()=>{
  let sum=0;const now=performance.now()
  for(const [b,at] of plain)if(now-at>5000){
   const w=b.width,h=b.height;sum+=w*h*4;plain.delete(b)
   Object.defineProperty(b,'width',{value:w});Object.defineProperty(b,'height',{value:h});b.close()
  }
  return Math.round(sum/1048576)
 }
 // Which module put an object into the scene: the innermost frame that is not a shared helper.
 // branches.js wraps scene.add and stands in every stack, so it counts as one of them.
 const owners=globalThis.bakeOwners=new WeakMap()
 const shared=/^(node_modules|engine\\/branches\\.js|kit\\.js|landmark-kit\\.js|square-kit\\.js|facade-finish\\.js|windows-kit\\.js|parts\\.js|fixture-lights\\.js|world-transforms\\.js)/
 const moduleAt=n=>{let a=0,b=lines.length-1;while(a<b){const m=a+b+1>>1;if(lines[m][0]<=n)a=m;else b=m-1}return lines[a]?.[1]||''}
 const whose=()=>{
  let last=''
  for(const m of new Error().stack.matchAll(/bake-app\\.js:(\\d+):/g)){
   const name=moduleAt(+m[1])
   if(!name)continue
   last=name
   if(!shared.test(name))return name
  }
  return last
 }
 // What every module call does to the plain data. bakePart stands around the calls of app.js (see calls).
 globalThis.bakeCalls=[];globalThis.bakeFacts={}
 // A module may hand out the plain result of a long calculation: globalThis.bakeFact?.('roadkit',plan)
 globalThis.bakeFact=(name,value)=>{try{bakeFacts[name]=JSON.parse(bakeLedger.text(value))}catch(e){console.log('[cook] fact '+name+': '+e.message)}}
 const made={};let last=null
 globalThis.bakePart=(name,run)=>{
  const city=globalThis.bakeTown;if(!city)return run()
  const {shot,changes,marks,text}=bakeLedger,seen=o=>new Set(Object.keys(o)),news=(o,s)=>Object.keys(o).filter(k=>!s.has(k))
  let a,u,c,before,t
  // The book must never stop the town: what fails here is only missing in it.
  try{a=shot(city.D);before=last?marks(changes(last,a)):{};last=null;u=seen(city.scene.userData);c=seen(city)}catch(e){console.log('[cook] ledger '+name+': '+e.message)}
  const end=r=>{const ms=Math.round(performance.now()-t);made[name]=r
   if(a)try{
    const b=shot(city.D);last=b
    bakeCalls.push({name,ms,before,D:changes(a,b),userData:news(city.scene.userData,u),city:news(city,c),
     returns:r&&typeof r==='object'?Object.fromEntries(Object.entries(r).map(([k,v])=>{const s=text(v,2e4);return [k,s.length<2e5?JSON.parse(s):'#large']})):typeof r})
   }catch(e){console.log('[cook] ledger '+name+': '+e.message)}
   return r}
  t=performance.now()
  const r=run();return r instanceof Promise?r.then(end):end(r)
 }
 // The floor at fixed places: of the dump, or with its list of places the same questions again.
 globalThis.bakeAsk=points=>{const L=globalThis.bakeLocals;points??=bakeLedger.spots(L,made);return globalThis.bakeFloors={points,said:bakeLedger.ask(points,L,made)}}
 // The check: the tiles are on, so app.js has to find no bakeStart.
 if(!ledger)globalThis.bakeStart=T=>{
  globalThis.bakeT=T
  const add=T.Object3D.prototype.add
  T.Object3D.prototype.add=function(...list){
   const w=whose()
   for(const o of list)if(o?.isObject3D&&(!owners.has(o)||!shared.test(w)))owners.set(o,w)
   return add.apply(this,list)
  }
 }
 // pbr.get returns shared materials. Their name and options are the family.
 globalThis.bakePBR=pbr=>{
  const get=pbr.get
  pbr.get=(name,opts)=>{const m=get(name,opts);if(m&&!m.userData.pbrKey)m.userData.pbrKey=name+(opts&&Object.keys(opts).length?'|'+JSON.stringify(opts):'');return m}
 }
 globalThis.bakeCity=city=>{globalThis.bakeTown=city;for(const [k,m] of Object.entries(city.mats))if(m?.isMaterial&&!m.userData.matsKey)m.userData.matsKey=k}
})()`

const page=await open({name:ledger?'ledger':'bake',width:1280,height:720,inject:prelude,timeout:3600,flags:['--disable-accelerated-2d-canvas','--js-flags=--max-old-space-size=5120 --optimize-for-size --expose-gc']})
// Private memory of this Chrome and all its processes in GB, every 12 seconds. The peak goes into
// report.json and into bake-memory.json, where room.mjs reads how much a bake needs.
const memory={peak:0,parts:{},when:'',samples:[]}
let asking=false,phase=''
const meter=process.platform==='win32'?setInterval(()=>{
 if(asking)return;asking=true
 execFile('powershell',['-NoProfile','-Command',`Get-CimInstance Win32_Process -Filter "Name='chrome.exe' or Name='msedge.exe'"|?{$_.CommandLine -like '*zv-perf-bake-${process.pid}*'}|%{$t=if($_.CommandLine -match '--type=([a-z-]+)'){$matches[1]}else{'main'};"$t $($_.PrivatePageCount)"}`],{timeout:20e3,windowsHide:true},(e,text)=>{
  asking=false;if(e||!text)return
  const parts={};let sum=0;for(const l of text.trim().split(/\r?\n/)){const [t,v]=l.trim().split(' '),g=+v/1073741824;if(!g)continue;parts[t]=+((parts[t]||0)+g).toFixed(2);sum+=g}
  memory.samples.push([Math.round((performance.now()-began)/1e3),+sum.toFixed(2)])
  if(sum>memory.peak)Object.assign(memory,{peak:+sum.toFixed(2),parts,when:phase})
 })
},12e3):null
meter?.unref()
let over=false
const finish=async code=>{if(over)return;over=true;clearInterval(meter);for(const f of files.values())try{closeSync(f.fd)}catch{};await page.close();server.close();process.exit(code)}
// The town takes more than 2 GB of script memory. When Windows has none left the renderer dies,
// often without a word: then the page stops answering. Nothing is lost, the
// same town is started again.
const attempt=+flag('attempt','1')
const crashed=async()=>{
 if(over)return
 console.error('The page died, probably for lack of memory (attempt '+attempt+')')
 over=true;for(const f of files.values())try{closeSync(f.fd)}catch{}
 await page.close();server.close()
 if(hold||attempt>=5)process.exit(5)
 await page.sleep(45e3)
 const rest=process.argv.slice(2).filter(a=>!/^--(attempt|reuse)/.test(a))
 process.exit(spawnSync(process.execPath,[process.argv[1],...rest,'--reuse','--attempt='+(attempt+1)],{stdio:'inherit'}).status??5)
}
page.on('Inspector.targetCrashed',crashed)
const alive=setInterval(async()=>{
 let late;const answer=await Promise.race([page.run('1').then(()=>1,()=>1),new Promise(ok=>{late=setTimeout(ok,150e3,0)})])
 clearTimeout(late);if(!answer){clearInterval(alive);crashed()}
},20e3);alive.unref()
page.on('Runtime.consoleAPICalled',p=>{const text=p.args.map(a=>a.value??a.description??'').join(' ');if(text.startsWith('[cook]')){phase=text.slice(7,67);say(text.slice(7),memory.peak?'('+memory.samples.at(-1)[1]+' GB)':'')}})
try{
 await page.send('Inspector.enable').catch(()=>{})
 await page.send('Page.navigate',{url:address})
 say('page opened')
 const opened=performance.now()
 for(let last='';;await page.sleep(500)){
  const s=await page.run(`(()=>{const b=document.getElementById('boot');return b?{text:b.innerText,done:b.hidden&&!!globalThis.bakeLocals}:{}})()`).catch(()=>({}))
  if(s.done)break
  if(s.text&&s.text!==last){last=s.text;say(last.replace(/\s+/g,' ').slice(0,120))}
  if(/Unable to load|Rendering paused/.test(s.text||''))throw Error(s.text+'\n'+page.messages.join('\n'))
  if(performance.now()-opened>1200e3)throw Error('The town was not ready after 20 minutes\n'+page.messages.join('\n'))
 }
 say('town ready')
 {
  const said=await page.run('try{const f=bakeAsk('+(target?.floors?JSON.stringify(target.floors.points):'')+');bakeCalls.length+" calls in "+bakeCalls.reduce((s,c)=>s+c.ms,0)+" ms, "+f.points.length+" places asked"}catch(e){"places: "+e.message}').catch(e=>'places: '+e.message)
  say('ledger: '+said)
 }
 if(ledger){
  const now=await page.run('({tiled:!!bakeTown?.tileFacades,facts:!!bakeTown?.facts,calls:bakeCalls,floors:globalThis.bakeFloors||null})')
  if(!now.tiled)throw Error('The tiles are not on, this would compare the cook with itself')
  if(!now.facts)say('start.json is not used here: nothing is left out, only the two starts are compared')
  const {bad,told}=compare(target,now,ALLOWED)
  for(const t of told)console.log('  '+t)
  for(const t of bad.slice(0,60))console.log('  DIFFERENT '+t)
  say(bad.length?bad.length+' differences between the cook and the game':'the game stands on the same data as the cook: '+now.calls.length+' calls, '+(target.floors?.points.length||0)+' places')
  await finish(bad.length?1:0)
 }
 await page.run(exporter+'\n;0')
 if(hold){
  rmSync(work+'in',{recursive:true,force:true});rmSync(work+'out',{recursive:true,force:true})
  mkdirSync(work+'in',{recursive:true});mkdirSync(work+'out',{recursive:true})
  say('holding for '+hold+' s without work')
  for(let idle=Date.now();Date.now()-idle<hold*1e3;await page.sleep(300)){
   for(const f of readdirSync(work+'in').filter(f=>f.endsWith('.js')).sort()){
    let answer;try{answer=await page.run(readFileSync(work+'in/'+f,'utf8'))}catch(error){answer={error:String(error.message||error).slice(0,2000)}}
    rmSync(work+'in/'+f,{force:true})
    writeFileSync(work+'out/'+f.replace(/\.js$/,'.json.tmp'),typeof answer==='string'?answer:JSON.stringify(answer,null,1)??'null')
    renameSync(work+'out/'+f.replace(/\.js$/,'.json.tmp'),work+'out/'+f.replace(/\.js$/,'.json'))
    idle=Date.now()
   }
   if(existsSync(work+'in/stop'))break
  }
  await finish(0)
 }
 let commit='';try{commit=execFileSync('git',['rev-parse','--short','HEAD'],{encoding:'utf8'}).trim()}catch{}
 const report=await page.run(`cook.run(${JSON.stringify({hash:sourceHash,commit,version,query})})`)
 for(const f of files.values())closeSync(f.fd)
 for(const [name,f] of files)if(statSync(join(next,name)).size!==f.size)throw Error(name+' is incomplete')
 writeFileSync(join(next,'report.json'),JSON.stringify({...report,memory,messages:page.messages},null,1))
 if(memory.peak){writeFileSync('../Assets/Cooked/bake-memory.json',JSON.stringify({peak:memory.peak,parts:memory.parts,when:memory.when,seconds:Math.round((performance.now()-began)/1e3),source:sourceHash,date:new Date().toISOString()}));say('largest memory',memory.peak,'GB',JSON.stringify(memory.parts),'at',memory.when)}
 // Readers keep the old dump until the new one is complete.
 const old=out+'.old'
 rmSync(old,{recursive:true,force:true})
 if(existsSync(out))renameSync(out,old)
 renameSync(next,out);rmSync(old,{recursive:true,force:true})
 say('dump written to '+out,JSON.stringify(report.totals))
 for(const m of page.messages.slice(0,40))console.log('page:',m)
 await finish(0)
}catch(error){
 if(over)await new Promise(()=>{})
 console.error(error);for(const m of page.messages.slice(0,40))console.error('page:',m)
 await finish(1)
}
