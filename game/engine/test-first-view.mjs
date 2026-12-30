import assert from 'node:assert/strict'
import {firstTileRank,localCoverage} from './city.js'
import {fileDesk} from './file-desk.js'
import {waitForGround} from './first-view.js'
import {startRadius,SPAWN_RADIUS} from './street-pass.js'
import {sightlines,prepareSightlines} from './sightlines.js'
import {fetchAhead} from './town.js'

// The boulevard spawn is just six metres from a tile border. Test both sides,
// including the second row of tiles across the negative Z boundary.
const grid=new Map(),put=(l,i,j,share)=>grid.set([l,i,j].join(),{share})
const tile=(...id)=>grid.get(id.join())
const ready=()=>localCoverage(tile,134,-288,96)
assert.equal(ready(),false)
for(let i=0;i<=1;i++)for(let j=-3;j<=-2;j++){
 put(0,i,j,0);put(1,i,j,1);put(2,i,j,1)
}
assert.equal(ready(),false)
put(0,1,-3,1)
assert.equal(ready(),false)
put(0,0,-3,1)
assert.equal(ready(),true)
// A mid-level neighbour is sufficient for travel but not for the launch screen.
assert.equal(localCoverage(tile,134,-288,96,48),false)
put(0,1,-2,1);put(0,0,-2,1)
assert.equal(localCoverage(tile,134,-288,96,48),true)
put(0,1,-2,0);put(0,0,-2,0)
put(1,0,-2,.99)
assert.equal(ready(),false)
Object.assign(tile(1,0,-2),{parked:true,state:8})
assert.equal(ready(),false)
put(0,0,-2,1)
assert.equal(ready(),true)
assert.ok(firstTileRank(0,0)<-200&&firstTileRank(96,1)<-200)
assert.equal(firstTileRank(410,1),null)

let expired=false
const town={ready:(x,z,r,{local,signal})=>{
 assert.deepEqual([x,z,r,local],[134,-288,96,true])
 return new Promise(resolve=>signal.addEventListener('abort',()=>{expired=true;resolve(false)},{once:true}))
}}
const spot={x:134,z:-288}
assert.equal(await waitForGround(town,spot,5),false)
assert.equal(expired,true)
assert.equal(await waitForGround({ready:()=>true},spot,100),true)
assert.equal(await waitForGround({ready:()=>true},spot,-1),false)

// Slow catalogue used to block all geometry and material prefetch. Exercise
// the actual file desk with a held response and check request order.
let done
const slow=new Promise(resolve=>done=resolve),calls=[]
const desk=fileDesk({fetch:async(url,opt)=>{
 calls.push([url,opt.priority])
 if(!url.startsWith('/city/'))await slow
 if(url.includes('city.json'))return Response.json({tiles:[
  {i:0,j:-2,level:0,file:'detail.zt'},
  {i:0,j:-2,level:1,file:'street.zt'},
  {i:1,j:-3,level:0,file:'here.zt'},
  {i:1,j:-3,level:1,file:'visible.zt'},
  {i:0,j:-3,level:1,file:'border.zt'},
  {i:2,j:3,level:1,file:'away.zt'}
 ]})
 if(url.includes('materials.json'))return Response.json({layers:[{},{}],big:3,atlas:{pages:2,big:2,tail:"atlas-tail"},table:{file:'table'},tail:'tail',mid:'mid'})
 return new Response('ok')
}})
const job=fetchAhead(desk,{base:'/city/',v:1})
await new Promise(resolve=>setImmediate(resolve))
const requests=calls.slice()
done()
await job
assert.deepEqual(requests.filter(([url])=>url.includes('.zt')),['visible','border','street','here','detail'].map(file=>['/city/'+file+'.zt?v=1',['visible','border','street'].includes(file)?'high':'low']))
assert.ok(requests.some(([url])=>url.includes('mat/table')))
assert.ok(requests.some(([url])=>url.includes('mat/atlas-tail')))
assert.ok(!calls.some(([url])=>url.includes('.m1.bin')||url.includes('.m2.bin')),'defer detail to material streaming')
console.log('Ground coverage, delayed tiles, timeout, prefetch priority and independent texture requests OK')

assert.equal(SPAWN_RADIUS,1150)
assert.equal(startRadius({level:0,i:-1,j:-1},-4,-2),0)
assert.equal(startRadius({level:2,box:[-10,-30,-42,20,65,0]},20,1150),SPAWN_RADIUS)
assert.ok(startRadius({level:1,i:10,j:0},0,2)>SPAWN_RADIUS)
const walls={blocks:[[[[4,1],[6,1],[6,5],[4,5]],42]],retired:new Set()}
const see=sightlines(walls,()=>12,()=>0),eye={x:0,y:3,z:3}
assert.equal(see(eye,13,4,3),false)
assert.equal(see(eye,13,55,3),true)
assert.equal(see(eye,4,5,3),true)
assert.equal(see(eye,1200,66,3),false)
walls.retired.add(42)
assert.equal(see(eye,13,4,3),true)

let pauses=0
const items={blocks:Array(780).fill(walls.blocks[0])}
const warmed=await prepareSightlines(items,()=>12,()=>0,async()=>{pauses++})
assert.equal(pauses,3)
assert.equal(warmed(eye,13,4,3),false)
assert.equal(warmed(eye,13,55,3),true)
