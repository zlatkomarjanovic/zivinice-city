// Rebuild with --write after a city export, then run without flags to verify.
import {oskova} from '../../mobility.js'
import {setRelief} from '../../relief.js'
import {readFileSync,writeFileSync} from 'node:fs'
import * as T from 'three'
import {streetCut} from '../../highway.js'
import {prepareFuel} from '../../fuel.js'
import {corridor} from '../../corridor.js'
import {identity} from '../identity.js'
import where from './where.cjs'
import assert from 'node:assert/strict'
import {startIndex} from '../start-index.js'
import {hash,text} from './ledger.js'

globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){},measureText:()=>({width:10})})})}
const load=n=>JSON.parse(readFileSync(n,'utf8'))
const facts=load(where.city+'start.json')
const gone=load(where.city+'replaced.json')
async function run(tiled){
 const D=load('../Assets/Street/world.json'),G=D.grid
 const ground=(x,z)=>{const u=x/20+210,v=z/20+210,i=u|0,j=v|0,a=u-i,b=v-j
  return oskova(x,z)+streetCut(x,z)+(G[j][i]*(1-a)+G[j][i+1]*a)*(1-b)+(G[j+1][i]*(1-a)+G[j+1][i+1]*a)*b}
 const relief=load('../Assets/Street/relief.json')
 setRelief(relief)
 D.roads.push(...relief.ditches)
 prepareFuel(D)
 const scene=new T.Scene(),pbr={get(name){let m=new T.MeshStandardMaterial();m.name=name;return m}}
 const c=load('../Assets/Street/corridor-graded.json')
 const plan=startIndex(facts,gone,D,[],true),skipped=[]
 const city={T,D,scene,pbr,ground,tex:{},mats:{},chunks:[],tileFacades:true,facts:tiled?facts:null,
  drawnRows(k,ids){assert.equal(k,'roadside-kit');assert(plan.drawnRows(k,ids));skipped.push(...ids);return true}}
 const at=performance.now()
 await corridor(city,c)
 const ms=performance.now()-at
 scene.updateMatrixWorld(true)
 const groups={},works=D.hallReport
 for(const {root} of works.groups){
  const key=root.name.split(' | ')[1],row=groups[key]={ids:[],tri:0}
  root.traverse(m=>{if(m.isMesh){row.ids.push(identity(m));row.tri+=m.geometry.index.count/3}})
 }
 const {report,done,stock,fences}=works
 return {groups,ms,skipped,live:{blocks:D.blocks,circles:D.circles,report,done,stock,fences}}
}
const full=await run(false),rows=facts.rest['roadside-kit']
const catalog=readFileSync(where.raw+'replaced.txt','utf8').split('\n')
const eligible={},left=new Set(rows),unique=new Set(rows.filter((v,i)=>rows.indexOf(v)===rows.lastIndexOf(v)))
for(const [key,{ids,tri}] of Object.entries(full.groups)){
 if(!ids.length||!ids.every(id=>unique.has(id)&&left.has(id)))continue
 const cooked=catalog.filter(s=>s.includes('mesh|Hale i radionice | '+key+' | ')).map(s=>s.split('\t')[0])
 if(cooked.length!==ids.length||!cooked.every(id=>ids.includes(id)))continue
 eligible[key]={ids,tri}
 for(const id of ids)left.delete(id)
}
const expected=Object.values(eligible).flatMap(q=>q.ids)
assert(expected.length>100)
const file='engine/hall-plan.json',data={source:facts.source,stamp:hash(text(rows)),groups:eligible}
if(process.argv.includes('--write'))writeFileSync(file,JSON.stringify(data)+'\n')
else{
 assert.deepEqual(load(file),data)
 const fast=await run(true)
 assert.deepEqual(fast.live,full.live)
 assert.deepEqual(fast.skipped.sort(),expected.sort())
 for(const key in eligible)delete full.groups[key]
 assert.deepEqual(fast.groups,full.groups)
 console.log('Verified collision, stock and remaining meshes. Corridor ms',Math.round(full.ms),Math.round(fast.ms))
}
console.log('Matched cells, meshes, triangles',Object.keys(eligible).length,expected.length,Object.values(eligible).reduce((s,q)=>s+q.tri,0))
