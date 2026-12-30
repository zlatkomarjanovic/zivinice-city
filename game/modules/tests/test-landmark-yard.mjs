// Guards the ground around Dom zdravlja and the secondary schools (landmark-yard.js, landmark-walls.js).
import assert from 'node:assert/strict'

import {full} from './geo-state.mjs'
import {yardPaved,yardCars,yardTrees,lot,lotFrame,taken} from './landmark-yard.js'
import {inside,place} from './school-kit.js'
import {healthCars,ambulances} from './health-centre.js'
const s=await full(),{D,scene,T}=s
const open=new Set(D.openSites),solid=D.blocks.filter(([,id])=>!open.has(id))
const corners=([x,z,a],w=.95,l=2.25)=>[[-w,-l],[w,-l],[w,l],[-w,l],[0,0]].map(([u,v])=>[x+u*Math.cos(a)+v*Math.sin(a),z-u*Math.sin(a)+v*Math.cos(a)])
assert(yardCars.length>=25&&yardCars.length<=48,'number of parked cars '+yardCars.length)
for(const c of yardCars)for(const [x,z] of corners(c)){
 assert(yardPaved(x,z),'car beside its paving '+[x,z]);assert(!solid.some(([p])=>inside(p,x,z)),'car in a wall '+[x,z])
 for(const [a,b,r] of D.circles)assert(Math.hypot(a-x,b-z)>r,'car on a post '+[x,z])
}
const all=[...yardCars,...healthCars,...ambulances];for(let i=0;i<all.length;i++)for(let j=0;j<i;j++)assert(Math.hypot(all[i][0]-all[j][0],all[i][1]-all[j][1])>2.2,'two cars in one bay '+all[i])
// Trees stand in the soil, clear of walls, roads and the pavement of the streets.
for(const [x,z] of yardTrees){
 assert(D.trees.some(t=>Math.hypot(t[0]-x,t[1]-z)<.05),'tree lost '+[x,z]);assert(!yardPaved(x,z)&&!s.walks.paved(x,z),'tree on paving '+[x,z]);assert(!solid.some(([p])=>inside(p,x,z)),'tree in a wall '+[x,z])
 for(const [k,w,p] of D.roads)if(k==='road')for(let i=1;i<p.length;i++){const [a,b]=p[i-1],[c,d]=p[i],l=(c-a)**2+(d-b)**2||1,t=Math.max(0,Math.min(1,((x-a)*(c-a)+(z-b)*(d-b))/l));assert(Math.hypot(a+(c-a)*t-x,b+(d-b)*t-z)>w/2+.4,'tree in a lane '+[x,z])}
}
// The way from the street to the lot, along the aisle, and the walk to the lane stay free.
const L=lotFrame,free=(s0,t0)=>{const [x,z]=place(L,s0,t0);assert(yardPaved(x,z),'gap in the way '+[s0,t0]);assert(!solid.some(([p])=>inside(p,x,z)),'way blocked '+[s0,t0]);for(const [a,b,r] of D.circles)assert(Math.hypot(a-x,b-z)>r+.9,'post in the way '+[s0,t0])}
for(let u=56.5;u>41;u-=.5)free(u,33.9);for(let t=33.5;t>12;t-=.5)free(41,t);for(let u=41;u>5;u-=.5)free(u,12.4)
for(const [a,b] of lot)assert(a>25&&a<85&&b>-72&&b<-18)
for(const [x,z] of [[55,-45],[150,-100],[62,-85]])assert(taken(x,z)&&globalThis.__groundTaken(x,z),'ground is free for house yards '+[x,z]);assert(!taken(-30,-60),'a house garden is taken')
for(const name of ['Dom zdravlja i srednje škole · okućnice','Srednje škole i Dom zdravlja · zidovi']){
 const g=scene.getObjectByName(name);assert(g,'missing '+name);let n=0;const v=new T.Box3()
 g.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh){assert(o.userData.street,'mark lost');for(const q of o.geometry.attributes.position.array)assert(Number.isFinite(q));n+=o.geometry.attributes.position.count/3;v.expandByObject(o)}})
 assert(n>1500&&n<60000,name+' triangles '+n);console.log(name,Math.round(n),'triangles');if(/zidovi/.test(name))assert(v.max.y-8<12.5&&v.max.y-8>10,'height of the chimney')
}
console.log(`PASS ${yardCars.length} cars in bays, ${yardTrees.length} trees, drive and walks free`)
