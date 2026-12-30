import http from 'node:http'
import fs from 'node:fs'
import {build} from 'esbuild'
const base='../Deliverables/Files/t/7631866ba58bb9ff/mat/'
http.createServer(async(req,res)=>{
 const name=req.url.split('?')[0]
 if(name==='/'){
  res.setHeader('content-type','text/html')
  return res.end('<pre>starting</pre><script type=module src=/lab.js></script>')
 }
 if(name==='/lab.js'){
  const pack=await build({entryPoints:['engine/relief-lab.js'],bundle:true,write:false,format:'esm'})
  res.setHeader('content-type','text/javascript');return res.end(pack.outputFiles[0].contents)
 }
 if(/^\/mat\/[\w.-]+\.(bin|json)$/.test(name)&&fs.existsSync(base+name.slice(5)))return fs.createReadStream(base+name.slice(5)).pipe(res)
 res.writeHead(404);res.end()
}).listen(8839,'127.0.0.1')