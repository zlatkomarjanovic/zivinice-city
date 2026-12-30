import {houseFile} from './house-file.js'
import {residentialFile} from './residential-data.js'
import {reviewApi} from './review-store.mjs'
import {Room,memoryStore} from './net-protocol.mjs'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {WebSocketServer} from 'ws'
import {roomName,localOrigin} from './lobby.mjs'
import {statSync} from 'node:fs'
import store from './asset-store.cjs'
const address='127.0.0.1',port=Number(process.env.ZIVINICE_PORT||8765)
const review=reviewApi(port)
const http=createServer(async(req,res)=>{
 if(req.url==='/review')return review(req,res)
 if(store.serve(req,res))return
 const artwork=req.url.split('?')[0]
 if(artwork==='/'+residentialFile||artwork==='/'+houseFile){
  try{const data=await readFile(new URL(artwork==='/'+houseFile?'./public-data/houses.dat':'./public-data/residential.dat',import.meta.url));res.writeHead(200,{'Content-Type':'application/octet-stream'});res.end(data)}
  catch{res.writeHead(404);res.end()}
  return
 }
 if(['/dzeno-kud.webp','/nesib-cast.webp','/district-wear.webp','/civic-surface.dat'].includes(artwork)){
  try{
   const image=await readFile(new URL('.'+artwork,import.meta.url))
   res.writeHead(200,{'Content-Type':artwork.endsWith('.dat')?'application/octet-stream':'image/webp'})
   res.end(image)
  }catch{res.writeHead(404);res.end()}
  return
 }
 if(!['/','/lib','/lib/'].includes(req.url.split('?')[0])){res.writeHead(404);res.end();return}
 try{
  // The newer of the two local forms: small page with files, or one file.
  const forms=(process.env.ZIVINICE_PAGE?[process.env.ZIVINICE_PAGE]:['../Deliverables/Local/index.html','../Deliverables/Zivinice.html']).map(p=>new URL(p,import.meta.url)).map(p=>{try{return [statSync(p).mtimeMs,p]}catch{return [0,p]}}).sort((a,b)=>b[0]-a[0])
  const page=await readFile(forms[0][1])
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer'})
  res.end(page)
 }catch{res.writeHead(503);res.end('Rebuilding')}
})
// The same rooms as on the web (worker.mjs), with the same rules (net-protocol.mjs).
const wss=new WebSocketServer({noServer:true,maxPayload:4096}),rooms=new Map()
function roomOf(name){
 let r=rooms.get(name)
 if(!r){const links=new Set();r=new Room({name,store:memoryStore(),links:()=>[...links].filter(l=>l.ws.readyState===1)});r.all=links;rooms.set(name,r)}
 return r
}
http.on('upgrade',(req,socket,head)=>{
 const url=new URL(req.url,'http://127.0.0.1'),name=roomName(url.pathname)
 if(!name||!localOrigin(req.headers.origin,req.headers.host,port))return socket.destroy()
 wss.handleUpgrade(req,socket,head,ws=>{
  const room=roomOf(name),v=url.searchParams.get('v')==='2'?2:1
  const link={ws,state:{},save(){},send:t=>ws.send(t),close:(code,why)=>ws.close(code,why)}
  room.all.add(link)
  ws.on('message',(raw,binary)=>room.message(link,binary?null:raw.toString()).catch(e=>{console.error('[rooms]',e);ws.close(1011)}))
  ws.on('error',()=>ws.terminate())
  ws.on('close',()=>{room.close(link);room.all.delete(link)})
  if(!room.open(link,{v,nonce:v===1&&url.searchParams.get('profile')==='1'?crypto.randomUUID():null})){
   if(v===2)ws.send('{"k":"full"}')
   ws.close(4029,'Full')
  }
 })
})
http.listen(port,address,()=>console.log('Ready on http://'+address+':'+port))
