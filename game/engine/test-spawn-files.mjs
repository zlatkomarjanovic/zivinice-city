import assert from 'node:assert/strict'
import {fileDesk} from './file-desk.js'
import {tileIndex} from './city.js'
import {fetchAhead} from './town.js'
import {scanLoader,pageOrder,zoneStream} from './atlas-zones.js'
import {zones} from './atlas-zone-data.js'

// Delay one centre tile until the last other file has been fetched.
const city={base:'/town/',v:'demo',files:{'rooms/rooms.bin':'/town/rooms.packed'}}
const map={protos:{file:'protos.zt'},tiles:[
 {level:1,i:0,j:0,file:'blocked.zt'},
 {level:0,i:1,j:0,file:'near.zt'},
 {level:0,i:-1,j:0,file:'opposite.zt'},
 {level:0,i:2,j:0,file:'outside.zt'},
 {level:2,i:0,j:1,file:'horizon.zt'}
]}
let release
const pending=new Promise(ok=>release=ok)
const calls=[]
const desk=fileDesk({doc:null,fetch:async url=>{
 const f=url.split('?')[0].replace('/town/','')
 calls.push(f)
 if(f==='blocked.zt')await pending
 if(f==='city.json')return Response.json(map)
 if(f==='mat/materials.json')return Response.json({table:{file:'table.bin'},tail:'tail.bin',mid:'mid.bin'})
 return new Response('test')
}})
desk.budget(4,1<<20)
const boot=fetchAhead(desk,city,[15,64],3)
try{
 await new Promise(resolve=>setImmediate(resolve))
 assert(calls.indexOf('protos.zt')>=0&&calls.indexOf('protos.zt')<calls.indexOf('blocked.zt'))
 assert(calls.includes('near.zt'),'113 m away, needed by the 118 m detail gate')
 assert(calls.includes('opposite.zt')&&calls.includes('horizon.zt'))
 assert(!calls.includes('outside.zt'))
 assert(calls.includes('rooms.packed'),'room textures start independently of the prototype worker')
}finally{release();await boot}
assert.equal((await desk.bring('/town/near.zt?v=demo')).byteLength,4)
assert.equal(calls.filter(f=>f==='near.zt').length,1)
await desk.bring('/town/rooms.packed')
assert.equal(calls.filter(f=>f==='rooms.packed').length,1)
const index=await desk.peek('/town/city.json?v=demo')
assert.equal(tileIndex(index),tileIndex(await desk.bring('/town/city.json?v=demo')))
assert.notEqual(tileIndex(index),tileIndex(index.slice(0)))
assert.deepEqual(tileIndex(index),map)

for(const half of [0,1]){
 const requests=[],position=[-500,-860]
 const source={position,ahead:items=>requests.push(...items),read:()=>new Promise(()=>{})}
 scanLoader(source,()=>{})
 const pair=pageOrder(...position).map(p=>zones.packs[p][0])
 assert.deepEqual(requests,[...zones.scans,...pair])
 const pages=zoneStream(source,half,()=>{},()=>{},()=>{})
 assert.equal(requests.length,zones.scans.length+zones.packs.length*(2-half))
 assert.equal(new Set(requests.map(([file])=>file)).size,requests.length)
 if(half)assert(!requests.some(row=>zones.packs.some(([,full])=>full===row)))
 pages.close()
}
console.log('PASS parallel spawn requests, exact radius, both atlas profiles')
