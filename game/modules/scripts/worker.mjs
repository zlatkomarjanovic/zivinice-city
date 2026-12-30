import {DurableObject} from 'cloudflare:workers'
import {roomName} from './lobby.mjs'
import {Room} from './net-protocol.mjs'
// One Durable Object per room. The rules are in net-protocol.mjs, here is only what Cloudflare
// needs: connections that survive the sleep of the object, and a table for what lasts.
export default {
 async fetch(req,env){
  const url=new URL(req.url),name=roomName(url.pathname)
  if(!name)return env.ASSETS?env.ASSETS.fetch(req):new Response('Not found',{status:404})
  if(req.method!=='GET'||req.headers.get('Origin')!==(env.GAME_ORIGIN||url.origin)||req.headers.get('Upgrade')?.toLowerCase()!=='websocket')return new Response('Invalid connection',{status:403})
  return env.ROOMS.get(env.ROOMS.idFromName(name)).fetch(req)
 }
}
export class WalkRoom extends DurableObject{
 constructor(ctx,env){
  super(ctx,env)
  this.known=new WeakMap()
  // The sign of life of a quiet player is answered without waking the object.
  try{ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('.',','))}catch{ /* Then message() answers. */ }
  const sql=ctx.storage.sql
  sql.exec('CREATE TABLE IF NOT EXISTS kept(slot TEXT PRIMARY KEY,till INTEGER,body TEXT) WITHOUT ROWID')
  sql.exec('CREATE TABLE IF NOT EXISTS facts(name TEXT PRIMARY KEY,value TEXT) WITHOUT ROWID')
  const fact=(name,make)=>{
   const row=sql.exec('SELECT value FROM facts WHERE name=?',name).toArray()[0];if(row)return row.value
   const value=make();if(value)sql.exec('INSERT OR REPLACE INTO facts VALUES(?,?)',name,value);return value
  }
  const kept=new Map(sql.exec('SELECT slot,body FROM kept').toArray().map(r=>[r.slot,JSON.parse(r.body)]))
  const store={all:()=>[...kept.values()],
   put(e){const k=e.kind+'|'+e.key;kept.set(k,e);sql.exec('INSERT OR REPLACE INTO kept VALUES(?,?,?)',k,e.until,JSON.stringify(e))},
   del(kind,key){const k=kind+'|'+key;if(kept.delete(k))sql.exec('DELETE FROM kept WHERE slot=?',k)},
   seed:()=>+fact('seed',()=>String(Math.floor(Math.random()*2**31)))}
  this.fact=fact
  this.room=new Room({name:fact('room',()=>''),store,perAddress:+env.PER_ADDRESS||undefined,links:()=>ctx.getWebSockets().filter(ws=>ws.readyState===1).map(ws=>this.link(ws))})
 }
 link(ws){
  let l=this.known.get(ws)
  if(!l){
   l={state:ws.deserializeAttachment()||{},save(){try{ws.serializeAttachment(l.state)}catch{ /* Closed meanwhile. */ }},send:t=>ws.send(t),close(code,why){try{ws.close(code,why)}catch{ /* Closed already. */ }}}
   // An object that slept in the middle of a sign-in starts it again.
   l.state.busy=false;this.known.set(ws,l)
  }
  return l
 }
 async fetch(req){
  const url=new URL(req.url),v=url.searchParams.get('v')==='2'?2:1
  if(!this.room.name)this.room.name=this.fact('room',()=>roomName(url.pathname))
  const [mine,theirs]=Object.values(new WebSocketPair())
  this.ctx.acceptWebSocket(theirs)
  const nonce=v===1&&url.searchParams.get('profile')==='1'?crypto.randomUUID():null
  if(!this.room.open(this.link(theirs),{v,nonce,address:req.headers.get('CF-Connecting-IP')||''})){
   if(v===2)theirs.send('{"k":"full"}')
   theirs.close(4029,'Full')
  }
  return new Response(null,{status:101,webSocket:mine})
 }
 async webSocketMessage(ws,msg){await this.room.message(this.link(ws),msg)}
 webSocketClose(ws){this.room.close(this.link(ws));try{ws.close(1000)}catch{ /* Closed already. */ }}
 webSocketError(ws){this.room.close(this.link(ws))}
}
