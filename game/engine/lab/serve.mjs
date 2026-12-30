// Static server of the lab on http://127.0.0.1:8781, files from .venv/lab and, as
// /cooked/, the real town from ../Assets/Cooked/city. /packed/ is the same town with
// its far tiles in two files, as the cook could write them, and with
// .venv/lab/solid.gz (node engine/cook/solid.mjs --out=.venv/lab/solid.gz).
import {createServer} from 'node:http'
import {createReadStream,statSync,readFileSync,existsSync} from 'node:fs'
import {pipeline} from 'node:stream'
import {fileURLToPath} from 'node:url'
const at=p=>fileURLToPath(new URL(p,import.meta.url)),types={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',json:'application/json'}
const town=at('../../../Assets/Cooked/city/')
let packed=null
export function farPacks(){
 const index=JSON.parse(readFileSync(town+'city.json','utf8')),parts={}
 for(const t of index.tiles)if(t.level===2){
  const b=t.box,name='2/'+(Math.hypot(b[0]+b[3],b[2]+b[5])<8000?'near':'rest')+'.pack',p=parts[name]??={size:0,list:[]},data=readFileSync(town+t.file)
  t.file=name;t.from=p.size;t.bytes=data.length;p.size+=data.length;p.list.push(data)
 }
 // The map of what houses hide, until the cook writes it into the town itself.
 const own=at('../../.venv/lab/solid.gz'),solid=!index.solid&&existsSync(own)?readFileSync(own):null
 if(solid)index.solid={file:'solid.gz',bytes:solid.length}
 return {...(solid?{'solid.gz':solid}:{}),'city.json':Buffer.from(JSON.stringify(index)),...Object.fromEntries(Object.entries(parts).map(([k,p])=>[k,Buffer.concat(p.list)]))}
}
export function serve(port=8781){
 return new Promise((ok,no)=>{
  const s=createServer((req,res)=>{
   const path=decodeURIComponent(new URL(req.url,'http://x').pathname),name=path==='/'?'/index.html':path
   if(!/^\/[a-zA-Z0-9_./-]+$/.test(name)||name.includes('..')){res.writeHead(404);res.end();return}
   const part=name.startsWith('/packed/')?(packed??=farPacks())[name.slice(8)]:null
   if(part){res.writeHead(200,{'Content-Type':'application/octet-stream','Content-Length':part.length,'Cache-Control':'no-store'});res.end(part);return}
   const file=/^\/(cooked|packed)\//.test(name)?town+name.slice(8):at('../../.venv/lab')+name
   let size;try{const f=statSync(file);if(!f.isFile())throw 0;size=f.size}catch{res.writeHead(404);res.end();return}
   res.writeHead(200,{'Content-Type':types[name.split('.').pop()]||'application/octet-stream','Content-Length':size,'Cache-Control':'no-store'})
   pipeline(createReadStream(file),res,()=>{})
  })
  s.once('error',no);s.listen(port,'127.0.0.1',()=>ok(s))
 })
}
if(process.argv[1]===fileURLToPath(import.meta.url)){await serve();console.log('Lab on http://127.0.0.1:8781/')}
