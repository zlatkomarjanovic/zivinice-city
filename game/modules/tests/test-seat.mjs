import {Room,memoryStore} from './net-protocol.mjs'
import assert from 'node:assert/strict'
const links=['a','b','c'].map((id,i)=>({state:{id,v:2,in:true,name:id,p:[i,1,0,0,0,0,100]},log:[],save(){},send(t){this.log.push(JSON.parse(t))}}))
const [a,b,c]=links,r=new Room({links:()=>links,store:memoryStore(),later:()=>1})
a.state.car={id:'mine',m:'golf4'};a.state.p[5]=8
const sit=l=>r.seat(l,{to:'a'},l.state)
a.state.p[4]=10;sit(b);assert(!b.state.driver)
a.state.p[4]=0;b.state.p[1]=10;sit(b);assert(!b.state.driver)
b.state.p[1]=1;sit(b);sit(c);assert(!c.state.driver);assert.equal(b.state.driver,'a')
assert.equal(r.cardOf(b.state).driver,'a')
a.state.p[0]=91;r.move(b,{p:[2,1,1,0,0,0,74],t:2},b.state)
assert.deepEqual(b.state.p,[91,1,0,0,0,9,74])
r.car(a,{id:null},a.state);assert.equal(b.state.driver,null)
a.state.p[0]=0;a.state.car={id:'mine'};sit(c);assert.equal(c.state.driver,'a')
r.close(a);assert.equal(c.state.driver,null)
console.log('PASS passenger distance, speed, occupied, sync, exit and disconnect')
