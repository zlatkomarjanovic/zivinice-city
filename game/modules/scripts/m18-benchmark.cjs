// Local measurement only. No debug driver or instrumentation in the shipped JS.
// Run node production.cjs first. Open http://127.0.0.1:8878/ in a foreground tab.
const fs=require('node:fs'),http=require('node:http'),es=require('esbuild')
const read=f=>fs.readFileSync(f,'utf8'),host=require('./public-world.json').host
const route='/drive?entry=0&stats&time=16:20&dry=1&engine=tiles&at=607.9,1165,-0.024,-0.15'
const version=JSON.parse(require('node:zlib').gunzipSync(fs.readFileSync('../Deliverables/Files'+require('./public-world.json').world.url))).city.v
const landing='<!doctype html><meta charset="utf-8"><title>Živinice · M-18</title><a href="'+route+'">Izmjeri vožnju na M-18</a><p><a href="/lab?surface=town&profile=high&memory=440&check=1&base=/t/'+version+'/">M-18 s kontrolisanim saobraćajem</a></p>'
function build(){
 const worker=es.buildSync({entryPoints:['engine/tile-worker.js'],bundle:true,minify:true,write:false,format:'iife',target:'es2022',legalComments:'none'}).outputFiles[0].text
 function patch(s,target,sub){
  if(s.split(target).length!==2)throw Error('Check hook '+target)
  return s.replace(target,()=>sub)
 }
 let s=read('app.js')
 s=patch(s,"if(query.get('drive')==='1')enter()",`if(query.has('stats')){
   life.ownCar();lift=span.height(x,z,lift);motor(true);chase.fresh=true
 }else if(query.get('drive')==='1')enter()`)
 s=patch(s,'const car=life.car.step(dt,v,steering,',`const inputs=pilot(life.car)
 const car=life.car.step(dt,inputs[0],inputs[1],`)
 s=patch(s,'sample("draw")','sample("draw");measure(now,life.car,renderer,renderView,perf,town)')
 s=patch(s,'function drive(dt){',read('m18-instruments.txt')+'\nfunction drive(dt){')
 const js=es.buildSync({stdin:{contents:"import {axis as roadLine} from './m18-axis.js'\n"+s,resolveDir:process.cwd()},define:{__PRIVATE_HOME__:'false',__TILE_WORKER__:JSON.stringify(worker),__POLE_ART__:JSON.stringify(require('./public-world.json').pole),__CITY_VERSION__:JSON.stringify(require('./package.json').version)},bundle:true,minify:true,write:false,legalComments:'inline'}).outputFiles[0].text
 if(!js.includes(read('house-file.js').match(/houses-[a-f0-9]+\.dat/)[0]))throw Error('houses')
 return js
}
function lab(){
 const worker=es.buildSync({entryPoints:['engine/tile-worker.js'],bundle:true,minify:true,write:false,format:'iife',target:'es2022'}).outputFiles[0].text
 const setup=`import {axis as roadLine} from '../../m18-axis.js'
 import {prepareLibrary} from '../house-parts.js'
 import {houseFile} from '../../house-file.js'
 import edits from '../edits.js'
 const pack=await fetch('/'+houseFile)
 const houses=prepareLibrary(await new Response(pack.body.pipeThrough(new DecompressionStream('gzip'))).json())
 `
 const code=read('engine/lab/lab.js').replace('createCity({T,renderer','createCity({houses,edits,T,renderer')
  .replace('const s=city.stats','if(S.running)recordRoute(t);const s=city.stats')
 return es.buildSync({stdin:{contents:[setup,code,read('m18-instruments.txt'),read('engine/lab/m18-route.txt')].join('\n'),resolveDir:process.cwd()+'/engine/lab'},format:'esm',define:{__TILE_WORKER__:JSON.stringify(worker)},bundle:true,write:false,minify:true}).outputFiles[0].text
}
const send=(res,body,type)=>{res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'});res.end(body)}
const server=http.createServer((req,res)=>{
 const path=req.url.split('?')[0]
 if(req.headers.host!=='127.0.0.1:8878'){res.writeHead(403);return res.end()}
 if(path==='/')return send(res,landing,'text/html; charset=utf-8')
 if(path==='/lab')return send(res,read('engine/lab/index.html'),'text/html')
 if(path==='/lab.js'){try{return send(res,lab(),'application/javascript')}catch(e){console.error(e);res.writeHead(500);return res.end()}}
 if(/^\/car_(fleet|m4|wheel_m4[fr])[.]glb$/.test(path))return send(res,fs.readFileSync('../Assets/Kit'+path),'model/gltf-binary')
 if(path==='/drive')return send(res,read('web-tour/public/world.html').replaceAll(host,'')
  .replace(/<script[^>]*src="\/(?:w\/)?world-[0-9a-f]+\.js"><\/script>/,'<script defer src="/data.js"></script>')
  .replace(/<script[^>]*src="\/(?:w\/)?game-[0-9a-f]+\.js"><\/script>/,'<script defer src="/run.js"></script>')
  .replaceAll('"/w/houses-','"/houses-').replaceAll('"/w/residential-','"/residential-'),'text/html; charset=utf-8')
 if(path==='/data.js')return send(res,'window.WORLD='+require('node:zlib').gunzipSync(fs.readFileSync('../Deliverables/Files'+require('./public-world.json').world.url)).toString()+';','application/javascript')
 if(path==='/run.js'){
  try{return send(res,build(),'application/javascript')}catch(e){console.error(e);res.writeHead(500);return res.end()}
 }
 if(path==='/report'&&req.method==='POST'&&req.headers.origin==='http://127.0.0.1:8878'){
  let out='';req.on('data',chunk=>{if(out.length<8192)out+=chunk})
  req.on('end',()=>{if(out.length<8192)fs.appendFileSync('.venv/m18-runs.log',out.replace(/[\r\n]/g,'')+'\n');res.end()})
  return
 }
 if(!/^\/(?:a\/|t\/|[a-z0-9-]+\.(?:dat|webp)$)/.test(path)||path.includes('..')||path.includes('\\')){res.writeHead(404);return res.end()}
 const file=path.startsWith('/a/')||path.startsWith('/t/')?'../Deliverables/Files'+path:/^\/(houses|residential)-/.test(path)?'public-data/'+path.split('-')[0].slice(1)+'.dat':'web-tour/public'+path
 if(!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end()}
 res.writeHead(200,{'Content-Type':path.endsWith('json')?'application/json':'application/octet-stream','Cache-Control':'public, max-age=31536000, immutable'})
 fs.createReadStream(file).on('error',()=>res.destroy()).pipe(res)
})
server.listen(8878,'127.0.0.1',()=>console.log('http://127.0.0.1:8878/'))
