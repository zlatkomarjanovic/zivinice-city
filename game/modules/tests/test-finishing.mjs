import assert from 'node:assert/strict'
import * as T from 'three'
import {campusFinish,schoolAxis} from './campus-finish.js'
import {place,inside} from './school-kit.js'
import {nearAdvice} from './folk-talk.js'
import {challenge} from './bingo-club.js'
import {DRIFT,toWorld} from './bingo-levels.js'
import {shower,thunder} from './sound-weather.js'
import {episodeAt,PART} from './sound-storm.js'
import {readFileSync} from 'node:fs'
const D=JSON.parse(readFileSync('../Assets/Street/world.json')),scene=new T.Scene()
const test=campusFinish({T,scene,D,ground:(x,z)=>.02*z})
for(const obj of test.root.children){
 if(obj.isInstancedMesh)assert(obj.instanceMatrix.array.every(Number.isFinite))
 else assert(obj.geometry.attributes.normal.getY(0)>.99)
}
const vicinity=D.blocks.filter(([p,id])=>id!==198669880&&p.some(([x,z])=>x>=80&&x<170&&z>=-100&&z<0))
for(let t=31.6;t<57.5;t+=.2)for(const u of [-1,0,1]){
 const [x,z]=place(schoolAxis,u-1.612,t)
 assert(test.paved(x,z)&&test.height(x,z)>.2)
 for(const [p,id] of vicinity)assert(!inside(p,x,z),'path blocked by '+id+' at '+[x,z])
}
assert(!test.paved(0,0))
const lens=test.root.children.find(m=>m.material.emissive?.getHex()===0xffc47b)
test.tick(122,-51,0);const low=lens.material.emissiveIntensity;test.tick(122,-51,1)
assert(lens.material.emissiveIntensity>low)
test.tick(700,-51,0);assert(!test.root.visible)
// Rain and thunder in detail: test-sound.mjs. Here only that they are there, and one rain in five has a storm.
for(const a of [shower(32000,'asphalt',1),shower(32000,'roof',1),thunder(32000,900,1,3)[0]]){
 let sum=0,max=0
 for(const v of a){max=Math.max(max,Math.abs(v));sum+=v*v}
 assert(max<.99&&sum/a.length>.0004&&sum/a.length<.02)
}
let rains=0,storms=0
for(let k=0;k<30000;){const e=episodeAt((k+.5)*PART);if(e){rains++;storms+=e.storm?1:0;k=e.k1}k++}
assert(storms/rains>.16&&storms/rains<.26,'storms '+storms/rains)
const start=toWorld(DRIFT.u+DRIFT.a,DRIFT.v)
assert(nearAdvice(...start,21,'kisa')[1].includes('Binga'))
const c={speed:9,damage:0,drifting:true},store=new Map()
function play(){return challenge({getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)})}
const g=play()
assert(!g.key('Digit1'));g.tick(0,...start,c);assert(g.key('Digit1'))
for(let i=0;i<70;i++)g.tick(.1,...start,c)
assert.equal(g.score,0,'stationary bonus')
function lap(g,t){return g.tick(.1,...toWorld(DRIFT.u+DRIFT.a*Math.cos(t),DRIFT.v+DRIFT.b*Math.sin(t)),c)}
for(let i=1;i<80;i++)lap(g,i*.1)
assert(g.score>10)
g.tick(.1,...start,{...c,damage:.2});assert(!g.active&&!store.size)
g.tick(.1,...start,c);assert(g.key('Digit2'))
for(let i=0;i<200&&g.active;i++)lap(g,i*.1)
assert(!g.active&&store.get('bingo-v1-2')>1000)
assert(!g.tick(1,0,0,null).includes('Tri kruga'))
console.log('PASS access, street furniture, local advice, storm odds, sound peak, drift score, impact and three laps')
import {joins} from './park-joins.js'
const paths=scene.children.find(m=>m.name.startsWith('Trg veterana')).children.find(m=>m.isMesh&&!m.isInstancedMesh)
for(let i=0;i<paths.geometry.attributes.normal.count;i++)assert(paths.geometry.attributes.normal.getY(i)>.96)
const nearPark=D.blocks.filter(([p])=>p.some(([x,z])=>x>-100&&x<60&&z>-700&&z< -360))
for(const [[x,z],[u,v],w] of joins){
 const l=Math.hypot(u-x,v-z)
 for(const side of [-.42,0,.42]){
  let prev
  for(let i=1;i<100;i++){
   const a=x+(u-x)*i/100-side*w*(v-z)/l,b=z+(v-z)*i/100+side*w*(u-x)/l
   const y=test.height(a,b)
   assert(y>.115&&y<.33,'grade '+[a,b,y])
   if(i>1)assert(Math.abs(y-prev)*100/l<.11)
   prev=y
   for(const [p,id] of nearPark)assert(!inside(p,a,b),'park path inside '+id)
   for(const [X,Z] of D.trees)if(Math.abs(X-a)<.32)assert(Math.abs(Z-b)>.32)
  }
 }
}
console.log('Park joins: both verges, full grade, normals, footprints, trees')
import {pharmacyWalk} from './park-joins.js'
const shops=D.blocks.filter(([p])=>p.some(([x,z])=>x>-30&&x<35&&z>-320&&z< -217))
let samples=0
for(let x=-2;x<14;x+=.1)for(let z=-268;z< -247;z+=.1)if(inside(pharmacyWalk,x,z)){
 assert(test.paved(x,z))
 for(const [p,id] of shops)assert(!inside(p,x,z),'walk intersects building '+id+' '+[x,z])
 assert((20.27-x)*.948+(.318*(238.54+z))>3.5,'in roadway '+[x,z])
 samples++
}
assert(samples>2500)
for(let i=1;i<100;i++)for(const off of [.12,.84,1.35]){
 const x=11.59-i*.0454+off*.938,z=-248.52-i*.1227-off*.347
 assert(test.paved(x,z),'pharmacy sidewalk gap '+[x,z])
}
console.log('Pharmacy / HT, square metres sampled',samples/100)
