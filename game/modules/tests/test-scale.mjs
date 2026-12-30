import assert from 'node:assert/strict'
import {renderScale} from './render-scale.js'
for(const reduced of [false,true]){
 const step=renderScale(reduced),floor=reduced?.5:.6
 const feed=(fps,secs,still,busy=0)=>{let q;for(let i=0;i<fps*secs;i++)q=step(1/fps,still,busy);return q}
 for(let i=0;i<18;i++){
  assert.equal(feed(60,1,true),1)
  assert.equal(feed(60,1,false),1)
 }
 // The full size is the ceiling. History rebuilds the edges, so drawing more
 // pixels than the screen has would only heat the card.
 assert.equal(feed(72,5,true),1)
 // A page that is busy itself keeps its sharpness, a slow GPU does not.
 assert.equal(feed(30,20,false,.9),1)
 assert.equal(feed(50,4,false),.92)
 assert.equal(feed(23,14,true),floor)
 assert.equal(feed(45,10,false),floor)
 assert.equal(feed(60,30,false),1)
 assert.equal(step(8,false),1)
}
// A card that is too slow for the next size up must settle, not swing for ever.
{
 const step=renderScale(false);let r=1,t=0,changes=0
 while(t<120){const dt=Math.max(1/60,(4+18*r*r)/1000);t+=dt;const q=step(dt,false,.4);if(q!==r&&t>60)changes++;r=q}
 assert(changes<=2,'the picture size swings: '+changes+' changes in the second minute')
}
console.log('PASS frame pacing, no target churn on stop/start, sustained load, busy page, recovery, compact caps')

import {hardware,frameClock,readers,lines} from './device-budget.js'
for(const fps of [30,45,60]){
 const step=renderScale(),due=frameClock()
 let count=0
 for(let k=0;k<1440;k++){if(due(k*1000/144,fps))count++;assert.equal(step(1/fps,false,.1,fps),1)}
 assert(Math.abs(count-10*fps)<=1)
}
const gpu=hardware({getExtension:()=>null,getParameter:()=> 'NVIDIA GeForce RTX 3070 Ti'}, {hardwareConcurrency:20},'',false,false,false,{auto:true,distance:'high'})
assert(gpu.strong&&gpu.profile==='high')
const size=renderScale()
for(let i=0;i<500;i++)assert.equal(size(.05,false,.1,60,gpu.strong),1)

import {districtWork,streamedPhone} from './device-budget.js'
{
 const seen=[],work=districtWork(Array.from({length:8},(_,i)=>()=>seen.push(i)),()=>seen.length)
 work.request()
 for(let j=0;j<8;j++){work.request();assert.equal(work.frame(.5),1)}
 assert.deepEqual(seen,[0,1,2,3,4,5,6,7])
 work.request(true)
 assert.equal(work.frame(),0)
 assert.deepEqual(seen.slice(8),[0,1,2,3,4,5,6,7])
 work.request();assert.equal(work.frame(99),3)
 let frames=0;while(work.frame(99))assert(++frames<6)
 assert.equal(seen.length,24)
 const nav={hardwareConcurrency:8,deviceMemory:8}
 assert(streamedPhone(nav,null,{}, {auto:true}))
 assert(!streamedPhone(nav,'compact',{}, {auto:true}))
 assert(!streamedPhone({...nav,deviceMemory:4},null,{}, {auto:true}))
 assert(!streamedPhone({},null,{}, {auto:true}))
}
{
 const mac={platform:'MacIntel',hardwareConcurrency:12}
 const config=(nav,mode,name='Apple M3',bc=true)=>hardware({getExtension:n=>bc&&n.startsWith('EXT_texture')?{}:null,getParameter:()=>name},nav,mode,false,false,false,{auto:true,distance:'high'})
 assert.equal(readers(mac),2)
 assert.equal(config(mac).profile,'desktop')
 assert.equal(config(mac).strong,false)
 const fallback=config(mac,null,'WebKit WebGL',false)
 assert.equal(fallback.light,false)
 assert.equal(fallback.limitedTextures,true)
 assert.equal(fallback.profile,'desktop')
 assert.equal(config({...mac,hardwareConcurrency:4}).light,true)
 assert.equal(config(mac,null,'Intel Iris').light,true)
 assert.equal(config(mac,'light').profile,'low')
 const defaults=(settings={})=>hardware({},mac,null,false,false,false,{auto:true,distance:'standard',...settings})
 assert.equal(defaults().profile,'desktop')
 assert.equal(defaults({preset:'svoje'}).profile,'standard')
 assert.equal(defaults({distance:'low'}).profile,'low')
 assert.equal(defaults({auto:false}).profile,'standard')
 assert.equal(config(mac,'full','WebKit WebGL',false).light,false)
 assert.equal(config({...mac,maxTouchPoints:5}).mac,false)
 assert.equal(config({userAgent:'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)'},null,'WebKit WebGL').mac,true)
 assert.equal(config(mac,'full').pixels,8294400)
 assert.equal(config(mac,'light').light,true)
}
// Threads and files at a time follow the computer and the line.
assert.deepEqual([[2,8],[4,8],[8,8],[20,8],[8,4],[8,2]].map(([hardwareConcurrency,deviceMemory])=>readers({hardwareConcurrency,deviceMemory})),[1,1,3,4,2,1])
assert.deepEqual(['4g','3g','2g',undefined].map(effectiveType=>lines({hardwareConcurrency:12,connection:{effectiveType}})),[6,3,2,6])
assert.equal(lines({hardwareConcurrency:12,connection:{effectiveType:'4g',saveData:true}}),2)
