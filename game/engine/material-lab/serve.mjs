// Shows every row of the material table on a wall and a floor, from the cooked
// files and through surface.js, http://127.0.0.1:8783/ (this machine only).
//   node engine/material-lab/serve.mjs            bundle at every page load
//   node engine/material-lab/serve.mjs --build    bundle once and stop
import {createServer} from 'node:http'
import {stat} from 'node:fs/promises'
import {createReadStream} from 'node:fs'
import {resolve,join,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import esbuild from 'esbuild'
const here=dirname(fileURLToPath(import.meta.url)),root=resolve(here,'../..'),port=8783
const bundle=()=>esbuild.build({entryPoints:[join(here,'lab.js')],bundle:true,format:'esm',write:false,outdir:'.',logLevel:'error',absWorkingDir:root})
if(process.argv.includes('--build')){const r=await bundle();console.log('lab.js '+r.outputFiles[0].contents.length+' bytes');process.exit(0)}
createServer(async(q,s)=>{
 try{
  const path=new URL(q.url,'http://x').pathname
  if(path==='/lab.js'){const r=await bundle();s.writeHead(200,{'content-type':'text/javascript','cache-control':'no-store'});return s.end(r.outputFiles[0].contents)}
  if(path==='/favicon.ico'){s.writeHead(204);return s.end()}
  const f=path==='/'?join(here,'index.html'):path.startsWith('/mat/')&&/^[\w.-]+$/.test(path.slice(5))?join(root,'../Assets/Cooked/city/mat/',path.slice(5)):null
  if(!f)throw Error('404');await stat(f)
  s.writeHead(200,{'content-type':f.endsWith('.html')?'text/html; charset=utf-8':f.endsWith('.json')?'application/json':'application/octet-stream','cache-control':'no-store'});createReadStream(f).pipe(s)
 }catch(e){s.writeHead(e.errors?500:404,{'content-type':'text/plain'});s.end(String(e.message))}
}).listen(port,'127.0.0.1',()=>console.log('Material lab on http://127.0.0.1:'+port+'/'))
