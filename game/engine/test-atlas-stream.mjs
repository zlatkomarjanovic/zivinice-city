import assert from 'node:assert/strict'
import {atlasStream} from './material-files.js'
const tick=()=>new Promise(resolve=>setImmediate(resolve))
// Actual dimensions from the cooked atlas. Model transfers without allocating
// the 121 MB that a whole pass would need. Make every batch arrive backwards.
const A={pages:22,size:2048,big:3}
for(const half of [0,1]){
 const q=[],found=new Set(),shown=[],lanes=half?2:4
 let frame=0,peak=0,total=0,peakBytes=0
 const load=file=>new Promise(resolve=>{
  const [,page,level]=/^a(\d+)\.m(\d+)\.bin$/.exec(file)
  const p=Number(page),m=Number(level),byteLength=(A.size>>m)**2
  assert.equal(m,A.big-1-shown.length)
  q.unshift(()=>resolve({byteLength,p,m}))
 })
 const feed=atlasStream(A,half,load,(m,p,n,data)=>{
  assert.equal(n,1);assert.equal(p,data.p);assert.equal(m,data.m-half)
  assert.equal(found.has([p,m].join()),false)
  found.add([p,m].join());frame+=data.byteLength;total+=data.byteLength
 },(base,m)=>{
  for(let p=0;p<A.pages;p++)assert.ok(found.has([p,base].join()))
  assert.equal(m,base+half)
  shown.push(m)
 },lanes)
 for(let k=0;feed.busy()&&k<200;k++){
  await tick()
  peak=Math.max(peak,feed.busy());assert.ok(peak<=lanes)
  for(const complete of q.splice(0))complete()
  await tick()
  assert.equal(feed.step(0,false),false)
  frame=0
  feed.step(1.2e6,true)
  peakBytes=Math.max(peakBytes,frame)
 }
 assert.equal(feed.busy(),0)
 assert.equal(peak,lanes)
 assert.deepEqual(shown,half?[2,1]:[2,1,0])
 assert.equal(found.size,A.pages*(A.big-half))
 assert.equal(total,22*(262144+1048576+(half?0:4194304)))
 assert.equal(peakBytes,half?1048576:4194304)
 console.log({half,pages:found.size,total,peak,peakBytes})
}
let put=0
const feed=atlasStream(A,0,async()=>({byteLength:262144}),()=>put++,()=>put++)
feed.close();await tick()
assert.equal(feed.busy(),0);assert.equal(feed.step(1e7,true),false);assert.equal(put,0)
console.log('No texture upload after disposal')
