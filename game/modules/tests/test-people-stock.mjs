import assert from 'node:assert/strict'
import {peopleStock} from './people-stock.js'

// Minimal empty meshes exercise the streaming scheduler without GPU or network.
const people=Array.from({length:14},(_,id)=>({id,files:['body','near','color','normal'].map(key=>key+id)}))
const doc={people,poseLib:{rigs:{},texture:{image:{data:new Uint8Array()}}}}
const loads=[]
const stock=peopleStock(doc,{load:async name=>{loads.push(name);return new Uint8Array(16)}})
const list=stock.people
const tick=async()=>{stock.tend();await new Promise(resolve=>setImmediate(resolve))}
stock.wish(list[0],9,true);stock.wish(list[1],2);stock.wish(list[0],1)
stock.wish(list[2],3);stock.wish(list[3],4)
stock.tend()
assert.deepEqual(loads,['body0','body1','body2'])
stock.wish(list[3],1);await tick()
assert.equal(loads.length,3)
stock.wish(list[3],1);await tick()
assert.equal(loads.at(-1),'body3')
while(stock.busy())await tick()
assert.equal(stock.stats.loaded,4)
const original=globalThis.createImageBitmap
globalThis.createImageBitmap=async()=>({close(){}})
try{
 for(let i=0;i<12;i++){
  const p=list[i]
  p.state=2
  stock.wish(p,10,true);stock.wish(p,1,false)
  await tick()
 }
 assert.equal(stock.stats.near,12)
 for(let i=0;i<79;i++)await tick()
 assert.equal(stock.stats.near,12)
 for(let i=0;i<2;i++)stock.tend(p=>p===list[0])
 assert.equal(stock.stats.near,11)
 assert.equal(list[0].near.state,2)
 assert.equal(list[1].near,null)
}finally{
 if(original)globalThis.createImageBitmap=original
 else delete globalThis.createImageBitmap
}
console.log('PASS wardrobe priority, busy frame, duplicate outfits and protected eviction')
