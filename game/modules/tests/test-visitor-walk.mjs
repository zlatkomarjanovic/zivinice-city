import assert from 'node:assert/strict'
import {streetActs} from './street-acts.js'
import {netPlay} from './net-play.js'
const acts=streetActs({floor:()=>0,wall:()=>false,lane:()=>false,rng:()=>.5})
const visitor={id:5,x:.6,z:0,turn:0,pace:0,speed:1,activity:'',distanceWalked:0}
for(const feature of ['fight','fights','topple','struck','enlist','meetings'])assert(!(feature in acts))
assert(acts.aside(visitor,{x:0,z:0,yaw:0},true))
const first=visitor.act.body
assert(!first.fall)
let cleared=false
for(let i=0;i<240;i++){
 acts.tick(1/60,[visitor])
 assert(!first.down)
 assert(Number.isFinite(visitor.x+visitor.z))
 if(Math.abs(visitor.x)>.8)cleared=true
}
assert(cleared,'pedestrian should move out of the path')
const seen=[],messages=[]
const net={mode:'world',online:true,peers:new Map(),on:key=>seen.push(key),tick:s=>messages.push(s),claim:()=>{},release:()=>{}}
const v={x:0,z:0,y:0,yaw:0}
const city={},life={join:()=>({tick(){}}),seat:()=>({serial:1,key:'mine',model:'field',look:null}),nameSeat(){},car:{},leftCar:()=>null}
const play=netPlay({net,events:{on(){}},life,city,view:{state:()=>v,night:()=>0},doc:{getElementById:()=>null}})
for(const mode of ['idle','talk','drive','idle']){
 v.driving=mode==='drive';v.talking=mode==='talk'
 play.tick(.016)
 assert.equal(messages.at(-1).state,mode)
}
assert(!seen.includes('strike')&&!seen.includes('hurt'))
console.log('PASS walking visitor, NPC avoidance, conversation and car transitions without combat')
