// Local, read-only server for the test track. Serve only code and the demo.
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'

const mime={js:'text/javascript',mjs:'text/javascript',css:'text/css',html:'text/html'}
createServer(async(req,res)=>{
 const path=req.url.split('?')[0]
 if(path==='/'||path==='/contributors')return res.writeHead(302,{location:'/contributors/'}).end()
 const file=path==='/contributors/'?'/contributors/index.html':path
 if(!['GET','HEAD'].includes(req.method)||
  !/^\/(?:contributors\/demo\.css|contributors\/index\.html|(?:contributors|src\/(?:player|people|parkour|flight|vehicle|render)|node_modules\/three\/(?:build|examples\/jsm\/(?:geometries|utils|libs|loaders)))\/[\w.-]+\.m?js)$/.test(file)){
   res.writeHead(404).end()
   return
 }
 try{
  const url=new URL('.'+file,import.meta.url)
  const bytes=await readFile(url).catch(error=>{
   if(error.code!=='ENOENT'||!file.startsWith('/node_modules/three/'))throw error
   return readFile(new URL('..'+file,import.meta.url))
  })
  res.writeHead(200,{'content-type':mime[file.split('.').pop()]+'; charset=utf-8','cache-control':'no-store'})
  res.end(req.method==='HEAD'?undefined:bytes)
 }catch{res.writeHead(404).end()}
}).listen(8795,'127.0.0.1',()=>console.log('Živinice 3D | http://127.0.0.1:8795/contributors/'))
