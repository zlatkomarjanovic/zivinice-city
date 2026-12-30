import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {police,connections,oskova} from './mobility.js'
import {motorPool} from './meet.js'
import {populate} from './life.js'
import {parking} from './parking.js'
const data=n=>JSON.parse(readFileSync('../Assets/Street/'+n+'.json'))
const D=data('world'),network=data('network')
const lanes=connections(D,network)
const roads=lanes.filter(r=>r[0]==='road')
assert.equal(roads.length,Object.keys(network.rules).length)
assert(Object.values(network.rules).every(r=>r.way>0&&r.limit>=30&&r.limit<=60))
const alije=Object.keys(network.rules).filter(i=>network.rules[i].way===30986678)
assert.equal(alije.length,3)
assert.deepEqual(alije.map(i=>network.rules[i].dir),[1,1,1])
assert.deepEqual(lanes[alije[1]][2][0],[183.49,106.1])
assert.deepEqual(lanes[alije[1]][2].at(-1),[20.27,-238.54])
const pase=Object.keys(network.rules).find(i=>network.rules[i].way===30673919)
const outgoing=network.rules[pase].dir
assert(outgoing===-1 || outgoing===1)
const toward=outgoing<0?[...lanes[pase][2]].reverse():lanes[pase][2]
assert.deepEqual(toward[0],[183.49,106.1])
assert(lanes.some(([,w,p],i)=>network.rules[i]?.way===452677429&&p.some(([x,z])=>x===toward.at(-1)[0]&&z===toward.at(-1)[1])))
assert.equal(network.towers.length,69)
assert.equal(network.checks.length,4)
assert(oskova(-502,-686)>1.85&&oskova(-620,-654)<-.54&&Math.abs(oskova(-700,-641))<.01)
const lookup={}
const scores=new Map(),storage={setItem:(k,v)=>scores.set(k,v),getItem:k=>scores.get(k)}
const game=police(lanes,network,id=>lookup[id]={classList:{toggle(){}}},storage)
for(const [x,z,yaw,w,limit] of network.checks){
 game.reset()
 const step=(p,speed)=>game.tick(.016,x+p*Math.sin(yaw),z-p*Math.cos(yaw),yaw,true,speed/3.6)
 step(-30,limit+10);step(0,limit);assert.equal(game.record.total,0)
 step(108,limit);step(-4,limit+21);step(3,limit+24)
 assert.deepEqual(game.record,{total:60,points:-2})
 assert.equal(game.shot.best,limit+21);assert.equal(game.shot.kmh,limit+21)
 step(-110,limit);step(-4,limit+21);assert.equal(game.record.total,120)
 game.incident({kind:'pedestrian'});game.incident({kind:'pedestrian'})
 assert.deepEqual(game.record,{points:-12,total:240})
}
game.reset()
assert(game.best>0);assert.equal(police(lanes,network,id=>lookup[id],storage).best,game.best)
const p=lanes[alije[0]][2],[a,b]=p[0],[u,v]=p[1],yaw=Math.atan2(a-u,v-b)
for(let i=0;i<200;i++)game.tick(.016,(a+u)/2,(b+v)/2,yaw,true,9)
assert.equal(game.record.points,-2)
game.reset();assert.deepEqual(game.record,{total:0,points:0})
const street=[['road',8,[[0,-160],[0,160]],'M-18',false]]
const test=populate({scene:new T.Scene(),D:{roads:street},blocked:()=>false,ground:()=>0,footHeight:()=>.28,
 walkable:()=>true,span:{land:()=>1.56,grade:()=>1.56,auto:()=>1.56,road:()=>1.71,blocked:()=>false}})
test.tick(1,.016,0,0,0,false,false)
assert(test.walkers.length>0&&test.walkers.every(p=>p.y>1.83&&p.y<1.85))
const scene=new T.Scene(),city={scene,D,T,ground:()=>1,tex:{},mats:{},chunks:[]}
const mall=parking(city),garage=motorPool(city,lanes,network,mall)
assert.equal(garage.parked.length,9)
assert.equal(garage.cars.length,16)
assert.equal(garage.farCars.length,garage.cars.length)
const testCar=(x,z,q,w,d)=>{
 for(const side of [-1,1])for(const face of [-1,1]){
  const a=x+side*w*Math.cos(q)+face*d*Math.sin(q),b=z+side*w*Math.sin(q)-face*d*Math.cos(q)
  assert.equal(mall.level(a,b),.152)
 }
}
for(const [car,x,z,q] of garage.parked.slice(0,5))testCar(x,z,q,1.04,2.48)
// By day nobody drifts: the car is not there. After dark there is one and it keeps on the asphalt.
garage.evening(.025,12,0);garage.tick(.025,-589,-892,1.7,0);assert(garage.showcar.disabled&&!garage.showcar.node.visible)
garage.evening(.025,22,1);let fast=0
for(let i=0;i<700;i++){
 garage.evening(.025,22,1);garage.tick(.025,-589,-892,1.7,1);assert(garage.showcar.node.visible);fast=Math.max(fast,Math.hypot(garage.showcar.vx,garage.showcar.vz))
 const {x,z,yaw}=garage.showcar
 assert(Number.isFinite(x+z+yaw))
 testCar(x,z,yaw,.96,2.13)
}
assert(fast>5,'it drives')
garage.evening(.025,12,0);garage.tick(.025,-589,-892,1.7,0);assert(garage.showcar.disabled&&!garage.showcar.node.visible,'gone with the daylight')
console.log('PASS',roads.length,'directed or bidirectional road sections, four radar zones, tickets, reset, Oskova, drift boundaries')
