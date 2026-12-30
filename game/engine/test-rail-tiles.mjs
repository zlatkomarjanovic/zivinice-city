// Run with --write after a new cook, then without to check both paths.
import {railStamp} from './rail-plan.js'
import {routeStamp} from './waterway-plan.js'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {base} from '../geo-state.mjs'
import {setRelief} from '../relief.js'
import {bridges} from '../bridges.js'
import {station} from '../station.js'
import {railDetail} from '../rail.js'
import {cutSurface} from '../highway.js'
import {oskova} from '../mobility.js'
import {hash} from './cook/ledger.js'
import {startIndex} from './start-index.js'
import {identity,describe} from './identity.js'
import where from './cook/where.cjs'
const {T,D,ground,reliefData,scope,roadCuts}=await base()
assert(setRelief(reliefData))
const read=f=>JSON.parse(readFileSync(where.city+f+'.json'))
const facts=read('start'),gone=read('replaced')
const raw=readFileSync('../Assets/Street/mesh.bin')
const ints=new Int32Array(raw.buffer,raw.byteOffset,raw.byteLength/4)
const hashArray=a=>createHash('sha256').update(a).digest('hex')
function build(tiled){
 const circles=D.circles.length
 const scene=new T.Scene(),mats={rail:new T.MeshStandardMaterial(),path:new T.MeshStandardMaterial()},chunks=[]
 const plan=startIndex(facts,gone,D,[],true)
 const city={T,D,scene,ground,mats,chunks,tex:{},pbr:{get:name=>new T.MeshStandardMaterial({name})},
  facts,stationSamples:{},tileFacades:tiled,drawn:plan.drawn,drawnRows:plan.drawnRows,leaves:plan.leaves}
 let start=0
 for(const [key,n,type] of D.parts){
  if(!type&&mats[key]){
   const p=new Float32Array(n*3)
   for(let i=0;i<n;i++){
    for(let j=0;j<3;j++)p[i*3+j]=ints[(start+i)*4+j]*.001
    p[i*3+1]+=oskova(p[i*3],p[i*3+2])
   }
   const g=new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(p,3))
   g.computeBoundingSphere()
   scope.roadFit.mesh(T,g,key,roadCuts[start])
   cutSurface(g,T,key==='path')
   chunks.push([new T.Mesh(g,mats[key]),g.boundingSphere])
  }
  start+=n
 }
 const span=bridges({...city,tileFacades:true})
 const first=scene.children.length,at=performance.now()
 const train=station(city,span)
 const stop=scene.children.length,mid=performance.now(),strip=railStamp(city),rails=railDetail(city,span),end=performance.now()
 scene.updateMatrixWorld(true)
 const full=[],extra=[],dynamic=[]
 for(const [j,o] of scene.children.entries()){
  if(j<first)continue
  o.traverse(m=>{
   if(!m.isMesh)return
   if(j<stop&&!/^Stani/.test(m.name)){
    dynamic.push(identity(m))
    return
   }
   const owner=j<stop?'station-kit':'rail'
   const id=identity(m)
   full.push(id)
   if(!facts.rest[owner].includes(id))extra.push(describe(m))
  })
 }
 console.log('station',Math.round(mid-at),'rail',Math.round(end-mid),'count',rails.count,'meshes',full.length,'extra',extra.length,extra.slice(0,8))
 assert.equal(extra.length,0)
 const physical=chunks.map(([m])=>[m.material.name,...Object.values(m.geometry.attributes).map(a=>hashArray(a.array)),m.geometry.index&&hashArray(m.geometry.index.array)])
 const probes=[]
 for(const [x,z] of [[-66,232],...train.gates.map(g=>[g.x,g.z])]){
  train.callTrain(x,z)
  for(const t of [0,1,4,12,21]){
   train.tick(x,z,0,t)
   probes.push(train.stopDistance(x,z,.1),train.trains.map(q=>q.cars.map(c=>[c.active,c.x,c.z,c.y,c.dx,c.dz])))
   for(let a=-16;a<16;a+=2)for(let b=-30;b<30;b+=2)
    probes.push(train.paved(x+a,z+b),train.height(x+a,z+b),train.blocked(x+a,z+b,.35))
  }
 }
 const {places,cars,gateCount,speed,length}=train
 const added=D.circles.splice(circles)
 return {strip,full,worn:hash(JSON.stringify(city.stationSamples.worn)),state:{places,cars,gateCount,speed,length,added,physical,dynamic,probes,count:rails.count}}
}
const original=build(false)
const kit=facts.rest['station-kit'],track=facts.rest.rail
const rows=kit.flatMap((id,i)=>original.full.includes(id)?[i]:[])
assert.equal(rows.length,47)
assert.deepEqual(original.full.slice().sort(),[...track,...rows.map(i=>kit[i])].sort())
if(process.argv.includes('--write')){
 const manifest={source:facts.source,roads:routeStamp(D),rail:hash(JSON.stringify(track)),'station-kit':hash(JSON.stringify(kit)),
  rows,check:hash(JSON.stringify(rows.map(i=>kit[i]))),strip:original.strip,count:original.state.count,worn:original.worn}
 writeFileSync(new URL('./rail-plan.json',import.meta.url),JSON.stringify(manifest)+'\n')
}else{
 const quick=build(true)
 assert.equal(quick.full.length,0)
 assert.deepEqual(quick.state,original.state)
 console.log('Verified',rows.length,'station batches,',track.length,'rail batches and',quick.state.probes.length,'access and train samples')
}
