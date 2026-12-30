// Exercise the release code against delayed rig data and standalone mode.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const read=f=>fs.readFileSync((process.argv[2]||__dirname+'/public')+'/'+f,'utf8')
const flight=read(read('city.html').match(/src="\/(flight-\w+\.js)"/)[1]),tour=read('tour.js')
function cut(s,a,b){
 const start=s.indexOf(a),end=s.indexOf(b,start)
 assert.ok(start>=0&&end>start,a)
 return s.slice(start,end)
}
assert.ok(tour.includes('&tourOnly=1'))
const assets=cut(flight,'Ke=Object.entries(e.files)',',nt=0')
const world={files:{core:1,player:1,rigs:1,fine:1,light:1}}
for(const aerial of [false,true]){
 const names=vm.runInNewContext(assets+';Ke.map(x=>x[0])',{aerial,e:world,Ie:'fine'})
 assert.equal(names.includes('player'),!aerial)
 assert.ok(names.includes('rigs')&&names.includes('fine')&&!names.includes('light'))
}
const crowd=cut(flight,'const spawnCrowd=cast','let hs=D_')
async function exercise(aerial){
 let resolve,insertions=0
 const context={aerial,B:{},pt:{parishAssets:{figures:[]}},Lt:{},w:false,
  v:new Promise(r=>resolve=r),ED:(scene,figures,cast)=>{
   insertions++
   return {update(){return 'walking'},has:x=>cast.includes(x),far:{},count:()=>cast.length}
  }}
 const task=vm.runInNewContext('(async()=>{'+crowd+'return qv})()',context)
 if(!aerial)resolve([8,9])
 const handle=await task
 if(aerial){
  assert.equal(handle.has(8),false)
  assert.equal(insertions,0)
  resolve([8,9])
  await new Promise(r=>setImmediate(r))
 }
 assert.equal(handle.update(),'walking')
 assert.equal(handle.has(8),true)
 assert.equal(handle.count(),2)
 assert.equal(insertions,1)
}
const env={window:{worksTarget:0},ready:0,reduced:false,start:0,sceneTime:()=>env.clock,location:{search:''},URLSearchParams,clock:0}
vm.runInNewContext(cut(tour,'let phase=.23','let frames=[]'),env)
const first=env.window.orbitAngle()
env.window.worksTarget=.4
env.clock=80
const second=env.window.orbitAngle()
assert.equal(second,first)
env.window.syncOrbit(second)
env.ready=80
assert.equal(env.window.orbitAngle(),second)
Promise.all([exercise(true),exercise(false)]).then(()=>console.log('Aerial requests, crowd insertion, standalone viewer and orbit handoff OK'))
