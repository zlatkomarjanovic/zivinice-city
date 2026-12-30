import {Room,memoryStore} from './net-protocol.mjs'
import assert from 'node:assert/strict'
const links=['a','b','c'].map((id,i)=>({state:{v:2,id,name:id,in:true,p:[i*i*20,0,0]},inbox:[],save(){},send(t){this.inbox.push(JSON.parse(t))}}))
const [a,b,c]=links,room=new Room({links:()=>links,store:memoryStore()})
let t=1000
const send=(l,op,to,channel)=>{room.social(l,{op,to,channel,text:'test'},l.state,t+=500)}
send(a,'chat','b','whisper');send(a,'chat',null,'local')
assert.equal(c.inbox.length,0);assert.equal(b.inbox.length,2)
send(c,'accept','a');assert(!c.state.party)
send(a,'invite','b');send(b,'accept','a');assert.equal(a.state.party,b.state.party);assert(b.state.party)
send(a,'chat',null,'party');assert.equal(b.inbox.at(-1).text,'test');assert.equal(c.inbox.length,1)
send(a,'chat',null,'global');assert.equal(c.inbox.at(-1).text,'test')
room.close(b);assert(!a.state.party)
console.log('PASS room channels, private recipients, party permissions and disconnect')

