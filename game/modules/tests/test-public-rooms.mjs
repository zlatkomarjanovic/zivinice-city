import WS from 'ws'
import {once} from 'node:events'
import {randomBytes} from 'node:crypto'
import assert from 'node:assert/strict'
import {generate,prove} from './identity.mjs'
const room=randomBytes(12).toString('hex')
const clients=[]
const timer=setTimeout(()=>{throw Error('Room test timeout')},25000)
const connect=async(code,profile=false)=>{
 const ws=new WS('wss://zivinice-3d-rooms.zlatkomarjanovic-zm.workers.dev/meet/'+code+(profile?'?profile=1':''),{origin:'https://zivinice-3d.vercel.app'})
 clients.push(ws)
 const queue=[],waiting=[]
 ws.on('message',msg=>{
  const player=JSON.parse(msg.toString())
  if(waiting.length)waiting.shift()(player)
  else queue.push(player)
 })
 ws.next=()=>queue.length?Promise.resolve(queue.shift()):new Promise(done=>waiting.push(done))
 ws.pending=queue
 await once(ws,'open')
 return ws
}
try{
 const [a,b,other]=await Promise.all([connect(room),connect(room),connect(randomBytes(12).toString('hex'))])
 const pose={x:134,z:-287.7,yaw:-.8,drive:false}
 a.send(JSON.stringify({...pose,name:'Prvi'}))
 const first=await b.next()
 assert.equal(first.name,'Prvi')
 assert.equal(first.x,134)
 const c=await connect(room,true)
 const {nonce}=await c.next()
 assert(nonce)
 c.send(JSON.stringify(await prove(await generate(),nonce,room,'Treći')))
 const {signed}=await c.next()
 assert.equal(signed.length,12)
 assert.deepEqual(await c.next(),first)
 c.send(JSON.stringify({...pose,x:141,name:'wrong',drive:true}))
 for(const client of [a,b]){
  const p=await client.next()
  assert.equal(p.name,'Treći');assert.equal(p.drive,true);assert.equal(p.player,signed)
 }
 b.send(JSON.stringify({...pose,x:138,name:'Drugi'}))
 const second=await a.next()
 assert.equal(second.name,'Drugi');assert.deepEqual(await c.next(),second)
 b.close()
 for(const client of [a,c])assert.deepEqual(await client.next(),{id:second.id,left:true})
 assert.equal(other.pending.length,0)
 console.log('PASS public rooms: 3 players, guest, signed profile, join snapshot, driving, leaving and separate room')
}finally{
 clearTimeout(timer)
 for(const client of clients)client.close()
}
