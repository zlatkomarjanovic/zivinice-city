import {generate,verify,prove} from './identity.mjs'
import assert from 'node:assert/strict'
import WS from 'ws'
import {once} from 'node:events'
import {valid,roomName,localOrigin} from './lobby.mjs'
const local='127.0.0.1:8765'
assert.equal(localOrigin('http://'+local,local),true)
assert.equal(localOrigin('http://127.0.0.1, http://'+local,local),true)
for(const origin of [undefined,'null','http://127.0.0.1','http://127.0.0.1:8766',
                     'http://example.org, http://'+local,'http://'+local+'.example.org']){
 assert.equal(localOrigin(origin,local),false)
}
assert.equal(localOrigin('http://'+local,'example.org'),false)
assert.equal(valid('oops'),null)
assert.equal(valid('{"name":"Alice","x":9999,"z":0,"yaw":0}'),null)
assert.equal(roomName('/meet/tiny'),undefined)
const host=process.argv[2]||'127.0.0.1:8765'
const timer=setTimeout(()=>{throw Error('Room test timeout')},10000)
const join=async code=>{
 const s=new WS('ws://'+host+'/meet/'+code,{origin:'http://'+host})
 await once(s,'open');return s
}
const alice=await join('townwalk01'),bob=await join('townwalk01'),third=await join('different01')
let leak=false
third.on('message',()=>leak=true)
let next=once(bob,'message')
alice.send(JSON.stringify({name:'Azra',x:143,z:-272,yaw:1,drive:false}))
let p=JSON.parse((await next)[0]);assert.equal(p.name,'Azra');assert.equal(p.z,-272)
next=once(alice,'message')
bob.send(JSON.stringify({name:'Mirza',x:145,z:-276,yaw:1,drive:true}))
assert.equal(JSON.parse((await next)[0]).drive,true)
next=once(bob,'message');alice.close()
let exit=JSON.parse((await next)[0]);assert.equal(exit.left,true);assert.equal(exit.id,p.id)
assert.equal(leak,false)
const player=await joinWithProof()
async function joinWithProof(){
 const client=new WS('ws://'+host+'/meet/townwalk01?profile=1',{origin:'http://'+host})
 const nonce=JSON.parse((await once(client,'message'))[0]).nonce
 const key=await generate()
 const proof=JSON.stringify(await prove(key,nonce,'townwalk01','Aida'))
 assert.equal(await verify(proof,nonce+'x','townwalk01'),null)
 assert.equal(await verify(proof,nonce,'townwalk02'),null)
 const response=once(client,'message')
 client.send(proof)
 const {signed}=JSON.parse((await response)[0])
 assert.equal(signed.length,12)
 const recv=once(bob,'message')
 client.send(JSON.stringify({name:'Fake',x:156,z:-287,yaw:1,drive:true}))
 const remote=JSON.parse((await recv)[0])
 assert.equal(remote.name,'Aida')
 assert.equal(remote.player,signed)
 assert.equal((await verify(JSON.stringify(await prove(key,'new','townwalk01','Aida')),'new','townwalk01')).player,signed)
 console.log('PASS   device profile, challenge binding and signed identity')
 return client
}
player.close();bob.close();third.close();clearTimeout(timer)
console.log('Guest movement, driving, departure and room isolation passed',host)
