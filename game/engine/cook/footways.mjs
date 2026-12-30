// Offline cuts for the public footway survey. Run after switching the cooked town.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {base} from '../../geo-state.mjs'
import {sidewalks,cutFootways,footwayStamp,restoreFootways} from '../../sidewalks.js'
import {bridges} from '../../bridges.js'
import {identity} from '../identity.js'
import where from './where.cjs'

const delta=(a,b,k)=>{
 const index=new Map(),chunks=[]
 for(let i=0;i<a.length;i+=k)index.set(a.slice(i,i+k).join(','),i)
 for(let i=0;i<b.length;){
  const j=index.get(b.slice(i,i+k).join(','))
  if(j===undefined){let last=chunks.at(-1);if(!last||last[0]!==-1)chunks.push(last=[-1]);last.push(...b.slice(i,i+k));i+=k;continue}
  let n=0
  while(i+n<b.length&&a[j+n]===b[i+n])n++
  n-=n%k;chunks.push([j,n]);i+=n
 }
 return chunks
}
const {D,ground,walkData,plan,T,log,scope}=await base()
assert(scope.setRelief(scope.reliefData))
for(const step of log)assert(!step.error,step.error)
const facts=JSON.parse(readFileSync(where.city+'start.json','utf8'))
const mats={road:{},stripe:{},path:{},metal:{},rail:{}},scene=new T.Scene()
const span=bridges({T,scene,D,ground,chunks:[],mats,tex:{}})
scene.clear()
const city={T,scene,D,ground:span.land,chunks:[],mats,tex:{}}
const record={tiles:new Map()},clipped=cutFootways(D,walkData)
const classic=sidewalks(city,span,plan,walkData,{record})
const tiles={},kinds=[],ids=facts.rest.sidewalks
for(const [k,m] of record.tiles){
 const id=identity(m)
 if(ids.includes(id))tiles[k]=id
}
const stones=scene.children.filter(o=>o.name==='Kerbstones').map(identity)
assert(stones.length===3&&stones.every(id=>ids.includes(id)))
for(let i=0;i<record.kinds.length;){
 const start=i,n=record.kinds[i]
 while(record.kinds[i]===n)i++
 if(n)kinds.push([start,i,n])
}
const bake={source:facts.source,stamp:footwayStamp(D,walkData),tiles,stones,kinds,triangles:record.kinds.length,
 points:clipped.points.slice(walkData.points.length),tri:delta(walkData.tri,clipped.tri,3),edge:delta(walkData.edge,clipped.edge,2)}
const payload=JSON.stringify(bake)+'\n',result=restoreFootways(walkData,JSON.parse(payload))
for(const k of ['points','tri','edge'])assert.deepEqual(Array.from(result[k]),clipped[k])
const file=new URL('../footway-plan.json',import.meta.url)
if(process.argv.includes('--check'))assert.equal(readFileSync(file,'utf8').trim()===payload.trim(),true,'Regenerate the street cut plan')
else writeFileSync(file,payload)
console.log('Footways:',Object.keys(tiles).length,'of',record.tiles.size,'matches,',bake.triangles,'triangles,',payload.length,'bytes')
if(process.argv.includes('--check')){
 const {startIndex}=await import('../start-index.js')
 const {createReplacer}=await import('../identity.js')
 const gone=JSON.parse(readFileSync(where.city+'replaced.json','utf8'))
 const index=startIndex(facts,gone,D,[],true)
 const test={...city,scene:new T.Scene(),tileFacades:true,...index,facts}
 const before=performance.now()
 const fast=sidewalks(test,span,plan,walkData)
 const time=performance.now()-before
 const replacer=index.take(createReplacer)
 assert.equal(replacer.stats.skipped,Object.keys(tiles).length+stones.length)
 const remaining=scene.children.filter(o=>!ids.includes(identity(o)))
 assert.equal(test.scene.children.length,remaining.length)
 for(const [i,m] of test.scene.children.entries()){
  const ref=remaining[i]
  assert.equal(identity(m),identity(ref))
  for(const k in ref.geometry.attributes)assert.deepEqual(m.geometry.attributes[k].array,ref.geometry.attributes[k].array)
 }
 fast.tick(100,-300,0)
 classic.tick(100,-300,0)
 for(const [i,m] of test.scene.children.entries())assert.equal(m.visible,remaining[i].visible)
 let sampled=0
 for(let i=0;i<clipped.tri.length;i+=3){
  const [a,b,c]=clipped.tri.slice(i,i+3).map(j=>3*j)
  const x=(clipped.points[a]+clipped.points[b]+clipped.points[c])/300,z=(clipped.points[a+1]+clipped.points[b+1]+clipped.points[c+1])/300
  assert.equal(fast.height(x,z),classic.height(x,z))
  sampled++
 }
 const moved={...walkData,points:walkData.points.slice()};moved.points[0]+=1
 assert.notEqual(footwayStamp(D,moved),bake.stamp)
 console.log('PASS',sampled,'heights and all live geometric attributes. Fast path',Math.round(time),'ms')
}
