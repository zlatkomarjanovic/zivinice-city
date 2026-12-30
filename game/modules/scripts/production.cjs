// Vercel build. The program of the game is built from Git. Its models, pictures, sounds and
// the baked town are on the file host, the scroll tour is carried over as it was released.
// public-world.json pins all of it by SHA-256. See WEB-RELEASE.md.
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto'),z=require('node:zlib')
const trial=process.env.ZV_STAGE,list=trial?path.resolve(trial,'public-world.json'):'./public-world.json'
const pins=JSON.parse(fs.readFileSync(list,'utf8')),out=path.resolve(process.env.ZV_OUT||'web-tour/public'),read=f=>fs.readFileSync(f.startsWith('node_modules/')?'../../'+f:f,'utf8')
const HOST=process.env.ZV_FILES||pins.host,PRIVATE=/zivinice\.review\.device|Predsoblje|Radionica|orbit\.jpg|MapReview|__PAYLOAD__|__APP__/
const stage=process.argv.includes('--stage-cdn'),files=path.resolve(trial||'../Deliverables/Files')
const hash=b=>createHash('sha256').update(b).digest('hex')
function publish(name,body){
 const sha=hash(body)
 if(stage){
  fs.writeFileSync(path.join(files,'w',name),body)
  pins.cdn[name]=sha
 }
 return pins.cdn?.[name]===sha?HOST+'/w/'+name:'/'+name
}
if(stage)pins.cdn={}
async function get(url,pin){
 for(let i=0;;i++)try{
  const data=stage?fs.readFileSync(path.join(files,url)):await (async()=>{
  const r=await fetch(HOST+url,{signal:AbortSignal.timeout(60000)});if(!r.ok)throw Error(url+' HTTP '+r.status)
  return Buffer.from(await r.arrayBuffer())})()
  if(data.length!==pin.bytes||createHash('sha256').update(data).digest('hex')!==pin.sha256)throw Error(url+' failed the integrity check')
  return data
 }catch(error){if(i===2)throw error;await new Promise(r=>setTimeout(r,1000*(i+1)))}
}
// Pictures beside the page. With their content in the name they stay in the browser: before,
// a second visit asked for all four again.
const ART=['dzeno-kud.webp','nesib-cast.webp','district-wear.webp','street-art.webp']
const away=text=>text.replace(/(["'`])\/(a|t)\//g,(m,q,d)=>q+HOST+'/'+d+'/')
// ../Assets is not in Git: its few imported lists come from public-data.
const data={name:'public-data',setup(b){b.onResolve({filter:/\/Assets\/.*\.json$/},a=>({path:path.resolve('public-data',path.basename(a.path))}))}}
const beside=[]
function signArt(){
 const folder='art/atlas'
 if(!fs.existsSync(folder+'/index.json'))return null
 const {library,files,sources}=JSON.parse(read(folder+'/index.json'))
 for(const [file,expected] of Object.entries(sources)){
  if(hash(fs.readFileSync('art/signs/'+file))!==expected)throw Error('Rebuild sign patches after editing '+file)
 }
 for(const {file} of Object.values(files)){
  const data=fs.readFileSync(folder+'/'+file)
  if(file!=='signs-'+hash(data).slice(0,16)+'.dat')throw Error('Invalid sign overlay '+file)
  beside.push([file,data])
 }
 return {library,files}
}
async function game(world){
 const esbuild=require('esbuild')
 const worker=esbuild.buildSync({entryPoints:['engine/tile-worker.js'],bundle:true,minify:true,write:false,format:'iife',target:'es2022',legalComments:'none'}).outputFiles[0].text
 let js=away((await esbuild.build({plugins:[data],entryPoints:['app.js'],define:{
  __SIGN_PATCHES__:JSON.stringify(signArt()),
  __PRINT_SHADER__:JSON.stringify(read('print.glsl')),__PRIVATE_HOME__:'false',__TILE_WORKER__:JSON.stringify(worker),__POLE_ART__:JSON.stringify(pins.pole),__CITY_VERSION__:JSON.stringify(require('./package.json').version)
 },bundle:true,minify:true,write:false,legalComments:'inline'})).outputFiles[0].text)
 const extra={}
 for(const f of ART){
  const body=fs.readFileSync(f),name=f.replace('.','-'+hash(body).slice(0,16)+'.'),was=new RegExp('(["\'`])/'+f.replace('.','\\.')+'\\1','g')
  if(!was.test(js))throw Error('The game no longer asks for '+f)
  const url=publish(name,body);js=js.replace(was,()=>JSON.stringify(url));if(url[0]==='/')beside.push([name,body])
 }
 const safe=t=>t.replaceAll('&','&amp;').replaceAll('<','&lt;')
 const notices=['CREDITS.md','treegen-license.txt','CDLA-Permissive-2.0.txt','ara3d-license.txt','node_modules/three/LICENSE','node_modules/cannon-es/LICENSE','node_modules/meshoptimizer/LICENSE.md','node_modules/jolt-physics/LICENSE','node_modules/recast-navigation/LICENSE'].map(read).map(safe).join('\n\n')
 const name='game-'+createHash('sha256').update(js).digest('hex').slice(0,16)+'.js'
 const payload='window.WORLD='+away(world)+';\n'
 if(PRIVATE.test(payload)||PRIVATE.test(js))throw Error('Private game data')
 let scripts=""
 function script(name,body){
  const url=publish(name,body)
  const integrity=Buffer.from(hash(body),'hex').toString('base64')
  scripts+='<link rel="preload" as="script" crossorigin="anonymous" fetchpriority="high" integrity="sha256-'+integrity+'" href="'+url+'">'
  return '<script defer fetchpriority="high" onerror="window.bootUnavailable()" crossorigin="anonymous" integrity="sha256-'+integrity+'" src="'+url+'"></script>'
 }
 const worldName='world-'+hash(payload).slice(0,16)+'.js'
 for(const key of ['houses','residential']){
  const bytes=fs.readFileSync('public-data/'+key+'.dat')
  const file=key+'-'+hash(bytes).slice(0,16)+'.dat'
  if(!js.includes(file))throw Error('Stale catalogue '+key)
  extra[file]=publish(file,bytes)
 }
 const tags=`<script>window.bootUnavailable=function(slow){
  const panel=document.querySelector('#boot span')
  if(!panel||document.documentElement.dataset.version)return
  if(panel.querySelector('button')&&slow===1)return
  window.cancelArrival?.()
  const retry=document.createElement('button')
  retry.type='button'
  retry.textContent='Pokušaj ponovo'
  retry.onclick=()=>location.reload()
  panel.setAttribute('role','alert')
  panel.replaceChildren(slow===1?'Preuzimanje traje duže nego obično. ':'Preuzimanje igre nije uspjelo. ',retry)
 };
 (function(){
  // Script onerror covers download and integrity failures. Parsing or executing
  // the downloaded bundle can fail earlier than the game's own startup guard.
  const timer=setTimeout(()=>window.bootUnavailable(1),60000)
  function failed(e){if(e.filename&&[...document.scripts].some(s=>s.src===e.filename&&s.integrity))window.bootUnavailable()}
  addEventListener('error',failed)
  addEventListener('DOMContentLoaded',()=>{
   clearTimeout(timer);removeEventListener('error',failed)
   if(!document.documentElement.dataset.version)window.bootUnavailable()
  },{once:true})
 })()</script>`+'<script>window.ZV_HOST='+JSON.stringify(HOST)+';window.ZV_EXTRA='+JSON.stringify(extra)+'</script>'+script(worldName,payload).replace(' defer',' defer onload="window.arrive?.(18)"')+script(name,js)
 const manifest=JSON.parse(away(world))
 // Refuse a deployment where the runtime would silently discard every fitted home.
 const catalog=JSON.parse(z.gunzipSync(fs.readFileSync('public-data/houses.dat')))
 const city=manifest.city
 if(!city||city.base!==HOST+'/t/'+city.v+'/')throw Error('Unexpected tile origin')
 const mapPath='/t/'+city.v+'/city.json'
 if(stage){
  const buf=fs.readFileSync(path.join(files,mapPath))
  pins.tileIndex={url:mapPath,bytes:buf.length,sha256:hash(buf)}
 }
 if(pins.tileIndex?.url!==mapPath)throw Error('Re-stage the current city index')
 const map=JSON.parse(await get(mapPath,pins.tileIndex))
 require('./check-house-fit.cjs')(catalog,map)
 // A deferred script has a low priority by itself and waited behind 20 MB of light and church.
 // Now: the program, the terrain and the two lists every other request of the town waits for.
 const file=k=>manifest.packed?.[k]?.url||manifest[k]?.url,tile=f=>city.files?.[f]||city.base+f+'?v='+city.v
 // The first view cannot start until daylight and relief are decoded.
 // Discover the engine before the data preloads. Cross-origin mode and
 // integrity must match the deferred tags or Chrome downloads each twice.
 const {streetHints}=await import('./engine/street-hints.mjs')
 const street=streetHints(city,map)+require('./engine/street-weather.cjs')(city.files?.['mat/noise.bin'])
 const homes=extra[Object.keys(extra).find(name=>name.startsWith('houses-'))]
 const hinted=[[file('data'),'high'],[tile('city.json'),'high'],[tile('mat/materials.json'),'high'],
  [file('relief'),'high'],[file('geo'),'auto'],[homes,'high'],[tile('trees.json'),'high'],[tile('replaced.json'),'high'],[city.start&&tile('start.json'),'high'],[file('programs'),'auto'],[file('light'),'low'],[file('sky'),'auto'],[file('player'),'low'],[map.protos?.file&&tile(map.protos.file),'auto'],
  ...['mid.bin','atlas.tail.bin','tail.bin','table.bin'].map(f=>[city.files?.['mat/'+f],'high'])]
  .filter(([url])=>url?.startsWith(HOST+'/'))
 const hints='<script>window.arrivalCount=0;window.arrivalFiles='+hinted.length+'</script>'+hinted.map(([url,p])=>'<link rel="preload" as="fetch" crossorigin onload="window.arrivalCount++;window.arrive?.(Math.floor(30*window.arrivalCount/window.arrivalFiles))" fetchpriority="'+p+'" href="'+url+'">').join('')
 const views=["islamski-centar","gimnazija","bulevar-noc","kapelica","kugla-grad","monte","druga-osnovna","omega","crkva","bulevar-dan","opstina","prva-osnovna","panorama"].map(id=>{
  const data=fs.readFileSync('web-tour/arrival/'+id+'.webp'),file=id+'-'+hash(data).slice(0,16)+'.webp'
  beside.push([file,data])
  return '/'+file
 })
 const arrival=read('arrival-screen.html').replace('__FACTS__',()=>read('city-facts.js')).replace('__ARRIVAL__',()=>read('arrival-screen.js').replace('__VIEWS__',JSON.stringify(views)))
 const html=read('index.html').replace('<body>',()=>'<body class="arriving">').replace('<div id="boot"',()=>arrival+'<div id="boot"').replaceAll('\r\n','\n').replace('<title>','<base href="/"><link rel="preconnect" crossorigin href="'+HOST+'">'+scripts+street+hints+'<title>').replace('/*HUD*/',()=>read('hud.css')+'\n'+read('arrival-screen.css'))
  .replace('<!--LICENSES-->',()=>'<details><summary>Data and software licenses</summary><pre style="white-space:pre-wrap">'+notices+'</pre></details>')
  .replace('<script>window.WORLD=__PAYLOAD__</script><script>__APP__</script>',()=>tags)
 for(const t of [html,js])if(PRIVATE.test(t))throw Error('Private content in the public game: '+t.match(PRIVATE)[0])
 return {name,js,html,worldName,payload}
}
async function main(){
 const world=z.gunzipSync(await get(pins.world.url,pins.world)).toString()
 const {name,js,html,worldName,payload}=await game(world)
 fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true})
 const adjust=require('./web-tour/experience.cjs')(out)
 // The immutable tour packs already live on Files. Leave the small static
 // scripts and links manifest on the same origin, including the old preload.
 const remote=f=>f.endsWith('.dat')&&!f.startsWith('links-')
 const queue=Object.entries(pins.tour).filter(([f])=>!remote(f))
 await Promise.all(Array.from({length:6},async()=>{while(queue.length){
  const [f,pin]=queue.shift();let data=await get('/tour/'+f,pin)
  // The walk of the tour is the game now.
  if(f==='city.html'){
   let text=data.toString()
   const route='fetch("/"+Pt.url,'
   if(text.split(route).length!==2)throw Error('Tour loader changed')
   text=text.replace(route,()=> 'fetch('+JSON.stringify(HOST+'/tour/')+'+Pt.url,')
   for(const name of Object.keys(pins.tour).filter(remote)){
    text=text.replaceAll('href="/'+name+'"','href="'+HOST+'/tour/'+name+'"')
   }
   for(const [,name] of text.matchAll(/"url":"([^"]+[.]dat)"/g)){
    if(!pins.tour[name])throw Error('Tour pack not in manifest: '+name)
   }
   data=text
  }
  if(f==='tour.js'){const a="history.pushState({tour:true},'','/igra/'+location.search)",t=data.toString();if(t.split(a).length!==2)throw Error('tour.js has changed');data=t.replace(a,()=>"return location.assign('/igra')")}
  fs.mkdirSync(path.dirname(path.join(out,f)),{recursive:true});fs.writeFileSync(path.join(out,f),adjust(f,data))
 }}))
 require('./web-tour/cache-flight.cjs')(out,HOST)
 for(const [f,body] of beside)fs.writeFileSync(path.join(out,f),body)
 for(const f of ART)fs.copyFileSync(f,path.join(out,f))
 for(const f of ['geist-latin-wght-normal.woff2','geist-latin-ext-wght-normal.woff2','Geist-OFL.txt'])fs.copyFileSync(path.join('web-tour',f),path.join(out,f))
 if(stage)fs.writeFileSync(list,JSON.stringify(pins,null,1)+'\n')
 for(const [file,body] of [[name,js],[worldName,payload]])if(!html.includes(HOST+'/w/'+file))fs.writeFileSync(path.join(out,file),body)
 for(const key of ['houses','residential']){
  const body=fs.readFileSync('public-data/'+key+'.dat'),file=key+'-'+hash(body).slice(0,16)+'.dat'
  if(!html.includes(HOST+'/w/'+file))fs.writeFileSync(path.join(out,file),body)
 }
 fs.renameSync(path.join(out,'index.html'),path.join(out,'obilazak.html'))
 fs.writeFileSync(path.join(out,'index.html'),html)
 fs.writeFileSync(path.join(out,'world.html'),html)
 console.log('Public site',name,(html.length/1e6).toFixed(1)+' MB page',Object.keys(pins.tour).filter(remote).length+' remote tour packs')
}
main().catch(error=>{console.error(error);process.exitCode=1})
