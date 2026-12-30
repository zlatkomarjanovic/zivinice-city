// Serves private preview builds made with `node pack.cjs --preview <name>`
// at http://127.0.0.1:8770/<name> so several workstreams can check their
// changes in the live game without replacing the main local build.
import {createServer} from 'node:http'
import {createReadStream,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {pipeline} from 'node:stream'
import store from './asset-store.cjs'
import {houseFile} from './house-file.js'
import {residentialFile} from './residential-data.js'
const port=Number(process.env.ZV_PREVIEW_PORT||8770)
const at=path=>fileURLToPath(new URL(path,import.meta.url))
const sides={'dzeno-kud.webp':at('dzeno-kud.webp'),'nesib-cast.webp':at('nesib-cast.webp'),'district-wear.webp':at('district-wear.webp'),'civic-surface.dat':at('civic-surface.dat'),[houseFile]:at('public-data/houses.dat'),[residentialFile]:at('public-data/residential.dat')}
createServer((req,res)=>{
 if(store.serve(req,res))return
 const name=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname.slice(1))
 // The same side files the main host serves (see host.mjs).
 const side=sides[name]
 if(side&&existsSync(side)){res.writeHead(200,{'Content-Type':name.endsWith('.webp')?'image/webp':'application/octet-stream','Cache-Control':'no-store'});pipeline(createReadStream(side),res,()=>{});return}
 const file=fileURLToPath(new URL('../Deliverables/Preview/'+name+'.html',import.meta.url))
 if(!/^[a-z0-9-]{1,24}$/.test(name)||!existsSync(file)){res.writeHead(404);res.end('No preview named '+name);return}
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer'})
 // pipeline closes the file when the browser goes away mid-download. A bare
 // pipe() left it open, and Windows then refused to replace the preview.
 pipeline(createReadStream(file),res,()=>{})
}).listen(port,'127.0.0.1',()=>console.log('Previews on http://127.0.0.1:'+port+'/<name>'))
