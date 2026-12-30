// The way on the small map runs along real streets, gives the right turns and tells when it is over.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {streetNet,follow,metres} from './hud-route.js'
import {connections} from './mobility.js'
// A small cross: from the south to the crossing, then east.
{
 const net=streetNet([['road',8,[[0,100],[0,0],[0,-100]]],['road',6,[[0,0],[100,0]]],['road',6,[[-100,0],[0,0]]]])
 const right=net.find([0,90],[90,0],{car:true}),left=net.find([0,90],[-90,0],{car:true})
 assert.equal(right.turns.length,1);assert.equal(right.turns[0].kind,'right');assert.equal(left.turns[0].kind,'left')
 assert(Math.abs(right.length-180)<.01)
 const ride=follow(right);let g=ride.at(1,60);assert.equal(g.turn,'right');assert(Math.abs(g.distance-60)<.01&&g.off===1)
 g=ride.at(50,0);assert.equal(g.turn,'straight');assert(!g.done);assert(ride.at(88,0).done);assert(ride.at(50,60).off>40)
}
// One way: by car around, on foot straight against it.
{
 const roads=[['road',6,[[0,0],[100,0]]],['road',6,[[100,0],[100,50],[0,50],[0,0]]]],net=streetNet(roads,{0:{dir:-1}})
 assert(net.find([0,0],[100,0],{car:true}).length>190);assert(net.find([0,0],[100,0],{car:false}).length<101)
}
assert.deepEqual([metres(3),metres(47),metres(263),metres(1240)],['5 m','45 m','260 m','1,2 km'])
const D=JSON.parse(readFileSync('../Assets/Street/world.json','utf8')),network=JSON.parse(readFileSync('../Assets/Street/network.json','utf8'))
const t0=performance.now(),net=streetNet(connections(D,network),network.rules),made=performance.now()-t0
assert(net.connected>.6,'the street net falls apart: '+net.connected)
let longest=0
for(const [n,x,z] of D.places)for(const [m,u,v] of D.places)if(n!==m)for(const car of [true,false]){
 const t=performance.now(),way=net.find([x,z],[u,v],{car});longest=Math.max(longest,performance.now()-t)
 assert(way,n+' to '+m)
 assert(way.length>=Math.hypot(way.points[0].x-way.points.at(-1).x,way.points[0].z-way.points.at(-1).z)-.1)
 for(let i=1;i<way.points.length;i++)assert(way.points[i].s>=way.points[i-1].s)
}
console.log('PASS street net',net.nodes.length,'points,',Math.round(net.connected*100)+'% in one piece, made in',Math.round(made),'ms, longest search',longest.toFixed(1),'ms, turns, one way streets, arrival')
