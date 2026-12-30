// Bundles the lab and serves it on http://127.0.0.1:8782/ (this machine only).
//   node engine/surface-lab/serve.mjs            bundle at every page load
//   node engine/surface-lab/serve.mjs --build    bundle once and stop
import {createServer} from 'node:http'
import {readFile,stat} from 'node:fs/promises'
import {createReadStream} from 'node:fs'
import {resolve,join,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import esbuild from 'esbuild'
const here=dirname(fileURLToPath(import.meta.url)),root=resolve(here,'../..'),port=8782
const bundle=()=>esbuild.build({entryPoints:[join(here,'lab.js')],bundle:true,format:'esm',write:false,outdir:'.',loader:{'.json':'json'},define:{__PRIVATE_HOME__:'false'},logLevel:'error',absWorkingDir:root})
if(process.argv.includes('--build')){const r=await bundle();console.log('lab.js '+r.outputFiles[0].contents.length+' bytes');process.exit(0)}
const folders={'/lab/':join(root,'.venv/surface/lab/'),'/rooms/':join(root,'../Assets/Cooked/city/rooms/'),'/mat/':join(root,'../Assets/Cooked/city/mat/')},files={'/':join(here,'index.html'),'/daylight.dat':join(root,'../Assets/Street/daylight.dat')}
createServer(async(q,s)=>{
 try{
  const path=decodeURIComponent(new URL(q.url,'http://x').pathname)
  if(path==='/lab.js'){const r=await bundle();s.writeHead(200,{'content-type':'text/javascript','cache-control':'no-store'});return s.end(r.outputFiles[0].contents)}
  if(path==='/favicon.ico'){s.writeHead(204);return s.end()}
  let f=files[path];if(!f)for(const [k,d]of Object.entries(folders))if(path.startsWith(k)&&/^[\w.-]+$/.test(path.slice(k.length)))f=join(d,path.slice(k.length))
  if(!f)throw Error('404');await stat(f)
  s.writeHead(200,{'content-type':f.endsWith('.html')?'text/html; charset=utf-8':f.endsWith('.json')?'application/json':'application/octet-stream','cache-control':'no-store'});createReadStream(f).pipe(s)
 }catch(e){s.writeHead(e.errors?500:404,{'content-type':'text/plain'});s.end(String(e.message))}
}).listen(port,'127.0.0.1',()=>console.log('Surface lab on http://127.0.0.1:'+port+'/'))
