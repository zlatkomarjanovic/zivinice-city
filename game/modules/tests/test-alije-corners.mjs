// Check the shipped meshes, including the canopy and the fence end posts.
import {readFileSync,existsSync,readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {unpack} from './engine/tile-worker.js'
import {districtEdits} from './engine/district-edits.js'
import {forTile,editTile} from './engine/edit-tile.js'
import {base} from './geo-state.mjs'
import {roadSurface} from './road-surface.js'
import {point} from './alije-data.js'
import {kiosks} from './alije-1-data.js'
import {props,fences} from './alije-5-data.js'
// The edit table is specific to this archived cook. Never apply it to current tiles.
const roots=readdirSync('../Deliverables').filter(n=>/^Files(?:-|$)/.test(n)).map(n=>'../Deliverables/'+n+'/t/7631866ba58bb9ff/')
const root=roots.find(dir=>existsSync(dir+'city.json'))
assert(root,'Missing archived tile fixture 7631866ba58bb9ff')
const {tiles,source}=JSON.parse(readFileSync(root+'city.json'))
assert.equal(source.hash,districtEdits.cook)
const {D}=await base()
const road=roadSurface(D,{points:[],drop:{},faces:{},paint:{},fills:[],mouths:[]})
for(const [m,off,ids,minCount,target,radius] of [
 [117,-9.2,[1038,1042,1043],[96,65],kiosks.at(-1),2.35],
 [922,-8.35,[1518,1519,1520],[1398,181],props.find(q=>q.asset==='prop_cabinet'),.8],
 [1038.5,7,[427],[526,0],fences.find(q=>q.from===1038.5),3.8]
]){
 const a=point(m,off),b=point(target.m??target.from,target.off)
 for(let level=0;level<=1;level++){
  const row=tiles.find(q=>q.level===level&&q.i===Math.floor(a.x/128)&&q.j===Math.floor(a.z/128))
  const tile=await unpack(readFileSync(root+row.file)),p=new Uint16Array(tile.vertex)
  const coord=i=>[tile.base[0]+p[i]*tile.step,tile.base[2]+p[i+2]*tile.step]
  const before=[]
  for(let i=0;i<p.length;i+=12)if(ids.includes(p[i+3])){
   const [x,z]=coord(i)
   if(Math.hypot(x-a.x,z-a.z)<radius)before.push([i,x,z])
  }
  assert.equal(before.length,minCount[level])
  editTile(tile,forTile(districtEdits,tile))
  // The small fence is not part of the middle-distance asset.
  if(!before.length)continue
  let gap=Infinity
  for(const [i,x,z] of before){
   const [X,Z]=coord(i)
   assert(Math.hypot(X-x-b.x+a.x,Z-z-b.z+a.z)<tile.step,'split object '+m)
   gap=Math.min(gap,road.gap(X,Z))
  }
  console.log({m,level,vertices:before.length,gap})
  assert(gap>1,'remaining clearance on the pavement')
 }
}
