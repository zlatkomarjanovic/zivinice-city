import {createServer} from 'node:http'
import {createReadStream,statSync} from 'node:fs'
createServer((req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname
 const file=/^\/(?:lib\/?)?$/.test(path)?'index.html':path.slice(1)
 if(!/^(index\.html|[\w.-]+\.(dat|gz|js|css|bin))$/.test(file)){res.writeHead(404);res.end();return}
 const url=new URL('dist/'+file,import.meta.url),s=statSync(url,{throwIfNoEntry:false})
 if(!s?.isFile()){res.writeHead(404);res.end();return}
 res.writeHead(200,{'Content-Type':file.endsWith('html')?'text/html; charset=utf-8':file.endsWith('js')?'text/javascript':'application/octet-stream','Content-Length':s.size,'Cache-Control':'no-store'})
 createReadStream(url).pipe(res)
}).listen(8794,'127.0.0.1')
