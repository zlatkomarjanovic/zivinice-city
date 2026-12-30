import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fitRoads} from '../road-overrides.js'
import {base} from '../geo-state.mjs'
import {withYards} from '../traffic-visits.js'
import {junctions} from '../traffic-lights.js'
import {laneGraph,pockets} from '../traffic-graph.js'
import {streetPlan} from '../traffic.js'
import {streets} from './street-bake-data.js'
import {solidIndex,replayTurns,laneKey} from './street-bake.js'
const read=name=>JSON.parse(readFileSync(new URL('../../Assets/Street/'+name+'.json',import.meta.url),'utf8'))
function fit(capture){
 const D=read('world'),network=read('network'),housingData=read('homes-graded'),walkData=read('sidewalks')
 const start=performance.now()
 const {stepped}=fitRoads(D,{network,walkData,housingData,streetBake:capture})
 console.log('fit ms',Math.round(performance.now()-start))
 return [D.trees,D.props,housingData.links,stepped]
}
const capture={}
assert.deepEqual(fit(capture),fit())
assert.equal(capture.layout,streets.layout)

const {lanes,network,D}=await base()
const extra=[[[[0,0],[40,0],[40,1]]]],open=new Set(D.openSites)
function checkIndex(){
 const expected=new Map()
 for(const [p,id] of [...D.blocks,...extra]){
  if(open.has(id))continue
  const x=p.map(q=>q[0]),z=p.map(q=>q[1])
  for(let i=Math.floor((Math.min(...x)-1)/40);i<=Math.floor((Math.max(...x)+1)/40);i++)
   for(let j=Math.floor((Math.min(...z)-1)/40);j<=Math.floor((Math.max(...z)+1)/40);j++){
    const key=i*10000+j
    if(!expected.has(key))expected.set(key,[])
    expected.get(key).push(p)
   }
 }
 const got=solidIndex(D.blocks,open,extra)
 assert.equal(got.size,expected.size)
 for(const [k,list] of got){
  assert.equal(list.length,expected.get(k).length)
  list.forEach((v,i)=>assert.equal(v,expected.get(k)[i]))
 }
}
checkIndex()
D.blocks[0][0]=[[39,-41],[50,50],[-41,39]]
D.blocks.reverse();checkIndex()
const rows=lanes.map(([kind,width,pts,...rest])=>[kind==='road'&&width===5&&pts.some(([x,z])=>Math.hypot(x-7.78,z+374.02)<.3)?'parking':kind,width,pts,...rest])
const raw=laneGraph(withYards(rows),network.rules,{wide:pockets(junctions)})
assert.equal(streets.laneKey,laneKey(raw.lanes,raw.moves))
const baked=await streetPlan(rows,network.rules)
const details=g=>[g.lanes.map(l=>[l.stop,[...l.beside].map(o=>o.id),l.dead]),g.moves.map(m=>[...m.conflicts].map(([o,c])=>[o.id,c]))]
assert.deepEqual(details(baked),details(raw))
raw.lanes[0].x[0]+=1
assert.equal(replayTurns(raw.lanes,raw.moves),false)
console.log('PASS road placements, access paths, collision buckets, lane stops and conflicts, edited lane fallback')
