// Guards what was put right around the schools and the health centre: the invented road, the
// AMK building, the axis of the balloon hall, the graffiti, the falling street, Dom zdravlja.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {openLot,meadow,lotPaved,lotCars,AMK,amk} from './school-lot.js'
import {hall,hallOutline,hallPaved,hallCars,schoolHall,prepareHall} from './school-hall.js'
import {specs} from './school-street.js'
import {prepareHealth,westWing,streetWing,STREET,healthPaved,healthCars,spec} from './health-centre.js'
import {forecourtCars,forecourtPaved} from './bezistan-front.js'
import {works,piece} from './school-graffiti.js'
import {inside} from './school-kit.js'
const read=n=>JSON.parse(readFileSync('../Assets/Street/'+n,'utf8'))
const D=read('world.json'),walk={road:{faces:[],paint:[]},tri:[],edge:[]}
const area=p=>Math.abs(p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-b[0]*a[1]},0))/2

// 1. The road that the map leads through the parking of Prva osnovna is gone.
const has=(r,x,z)=>r[2].some(p=>Math.hypot(p[0]-x,p[1]-z)<.3),through=()=>D.roads.filter(r=>r[0]==='road'&&has(r,-346.08,-777.71)&&has(r,-344.01,-720.32)).length
assert.equal(through(),1,'the map still has the invented road');openLot(D,walk);assert.equal(through(),0,'invented road through the parking')
assert(lotPaved(-352,-748)&&lotPaved(-340,-740),'the parking is paved')
assert(lotCars.length>=6&&lotCars.every(([x,z])=>lotPaved(x,z)),'cars of the parking stand on it')
assert(area(amk)>120&&area(amk)<260&&D.blocks.some(b=>b[1]===AMK))

// 2. The hall stands on the axis of its court, 13 degrees off north, with parked cars outside it.
const [a,b,c]=hallOutline,long=Math.hypot(c[0]-b[0],c[1]-b[1]),wide=Math.hypot(b[0]-a[0],b[1]-a[1])
assert(long>44&&long<45.5&&wide>22&&wide<23.5)
assert(Math.abs(Math.abs(Math.atan((c[0]-b[0])/(c[1]-b[1])))*180/Math.PI-13)<.2,'axis of the hall')
assert(hallCars.every(([x,z])=>!inside(hallOutline,x,z)&&hallPaved(x,z)),'cars of the hall stand on paving')
{
 const scene=new T.Scene(),was=new T.Group(),body=new T.Group(),detail=new T.Group();was.name='Balon sala · Meše Selimovića';scene.add(was)
 prepareHall(D);schoolHall({T,D,scene,ground:()=>8},body,detail,{cars:[[250,-100,0],[0,0,0]],stalls:[],places:[]})
 assert(!scene.getObjectByName('Balon sala · Meše Selimovića'),'the crooked green hall is gone')
 const box=new T.Box3().setFromObject(body.getObjectByName('Balon sala SŠ · platno'))
 assert(box.max.y-8>8.5&&box.max.y-8<10.5&&box.min.y>8)
 body.traverse(o=>{if(o.isMesh)for(const v of o.geometry.attributes.position.array)assert(Number.isFinite(v))})
}

// 3. Every letter used in the graffiti has a shape of its own.
{
 const shapes=new Map(),ctx=()=>{const log=[];return {log,p:new Proxy({},{get:(t,k)=>k==='createLinearGradient'||k==='createRadialGradient'?()=>({addColorStop(){}}):(...a)=>{if(k==='moveTo'||k==='lineTo'||k==='quadraticCurveTo')log.push(k,...a.map(v=>Math.round(v)))},set:()=>true})}}
 for(const ch of 'ŽIVNCESKOLADRUGZ'.split('')){const q=ctx();piece(q.p,ch,{x:0,y:0,w:200,h:200,fill:[['#fff','#000']]});shapes.set(ch,q.log.join())}
 assert.equal(new Set(shapes.values()).size,new Set('ŽIVNCESKOLADRUGZ').size,'two letters share one shape')
}
for(const k of ['gym','link','wing','hall'])assert(works[k],'graffiti '+k)

// 4. The falling street: every surveyed house exists on the map or carries its own outline.
const ids=new Set(D.blocks.map(b=>b[1])),seen=new Set()
assert(specs.length>=30)
for(const s of specs){
 assert(s.footprint||ids.has(s.id),'no outline for '+s.name);assert(s.floors>=1&&s.floors<=5);assert(['verified','estimated'].includes(s.status))
 assert(!s.id||!seen.has(s.id),'twice '+s.id);seen.add(s.id)
 if(s.footprint)assert(area(s.footprint)>50&&area(s.footprint)<450,s.name)
}
for(const id of [944706680,944706679,944706673,944706674,238965752,238965750,238965754])assert(seen.has(id),'house '+id)
assert(!seen.has(238965760),'Omega Home belongs to its own module')
{const g=(x,z)=>{const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,r=q=>(1-a)*q[i]+a*q[i+1];return (1-b)*r(D.grid[j])+b*r(D.grid[j+1])};assert(g(-393,-521)-g(-490,-672)>1.5,'the ground rises along the street away from the roundabout')}

// The builder sweeps old dressing off new walls. Boards, hydrant boxes and fences of these files
// carry the mark that keeps them; without it the boards of Dom zdravlja vanished in the game.
for(const f of ['health-centre.js','school-street.js','bezistan-front.js'])assert(/root\.traverse\(o=>\{if\(o\.isMesh\)o\.userData\.street=true\}\)/.test(readFileSync(new URL('./'+f,import.meta.url),'utf8')),f+' lost its mark')
// Every roof closes over its house. The builder loses a roof face when its first corners fall
// together, which left holes in fourteen roofs of the first version.
{
 const v=new T.Vector3(),pbr={get:()=>new T.MeshStandardMaterial()},pen=new Proxy({},{get:(t,k)=>k==='measureText'?()=>({width:10}):/Gradient/.test(String(k))?()=>({addColorStop(){}}):()=>{},set:()=>true})
 globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>pen})}
 const {building}=await import('./street-building.js')
 for(const s of specs){
  const outline=s.footprint||D.blocks.find(b=>b[1]===s.id)[0],city={T,D:{blocks:[],circles:[],trees:[]},scene:new T.Scene(),ground:()=>5,chunks:[],mats:{},batchStreets:true,pbr}
  const q=building(city,{...s,id:null,footprint:outline});assert(q,'not built: '+s.name);q.group.updateMatrixWorld(true)
  const tris=[];q.group.children[0].levels[0].object.traverse(o=>{if(!o.isMesh||!/^roof/.test(o.name))return;const a=o.geometry.attributes.position,ix=o.geometry.index;for(let i=0;i<ix.count;i+=3)tris.push([0,1,2].map(k=>{v.fromBufferAttribute(a,ix.getX(i+k)).applyMatrix4(o.matrixWorld);return [v.x,v.z]}))})
  let hit=0,all=0;const xs=outline.map(p=>p[0]),zs=outline.map(p=>p[1])
  for(let x=Math.min(...xs)+.4;x<Math.max(...xs);x+=.8)for(let z=Math.min(...zs)+.4;z<Math.max(...zs);z+=.8)if(inside(outline,x,z)){all++;if(tris.some(t=>inside(t,x,z)))hit++}
  assert(hit/all>.985,`open roof on ${s.name}: ${Math.round(hit/all*100)} %`)
 }
}
// 5. Health centre: both wings, one closed court.
{
 const before=D.blocks.find(b=>b[1]===STREET)[0].map(p=>p.slice());prepareHealth(D)
 const now=D.blocks.find(b=>b[1]===STREET)[0];assert.notDeepEqual(now,before);assert.deepEqual(now,streetWing)
 assert(area(westWing)>1200&&area(streetWing)>800,'both wings');assert.equal(spec.footprint,westWing)
 for(const p of streetWing)assert(!inside(westWing,...p),'the wings overlap');for(const p of westWing)assert(!inside(streetWing,...p),'the wings overlap')
 assert(healthPaved(30,-80),'court')
 for(const [x,z] of healthCars)assert(!inside(westWing,x,z)&&!inside(streetWing,x,z),'car in the health centre '+[x,z])
}
assert(forecourtCars.every(([x,z])=>forecourtPaved(x,z)),'cars north of Bezistan stand on paving')
// 6. No grain between the houses beside the secondary school.
{const L={fields:[{tri:[[280,-50],[290,-50],[285,-40],[900,900],[910,900],[905,910]]}]};assert.equal(meadow(L),1);assert.equal(L.fields[0].tri.length,3)}
console.log(`PASS invented road gone, ${lotCars.length+hallCars.length+healthCars.length} parked cars on paving, hall at 13 degrees, ${specs.length} houses, two wings of the health centre`)
