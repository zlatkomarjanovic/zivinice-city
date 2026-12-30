import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {axis} from './m18-axis.js'
import {m18Ways} from './sidewalks.js'
import {json} from './geo-state.mjs'
import {indexResidences} from './residential-finish.js'
import {roadPriority,travelLead} from './engine/city.js'
import {layout,unpack} from './engine/tile-worker.js'
import {edgeGap,touchesM18} from './m18-clearance.js'
const ways=m18Ways(json('world'))
assert.deepEqual(axis,ways.flatMap((a,i)=>a[2].slice(i?1:0)))
const root='../Deliverables/Files/t/7631866ba58bb9ff/'
const keys=new Set()
let rails=0,nearest=Infinity
let min=Infinity,live=0,cut=0,tested=0
for(let i=1;i<axis.length;i++){
 const [x,z]=axis[i-1],[X,Z]=axis[i]
 const n=Math.ceil(Math.hypot(X-x,Z-z)/4)
 for(let j=0;j<=n;j++){
  const u=x+(X-x)*j/n,v=z+(Z-z)*j/n
  assert(edgeGap(u,v)<-3.99)
  const x0=Math.floor(u/128)*128,z0=Math.floor(v/128)*128
  assert(touchesM18({x0,z0,x1:x0+128,z1:z0+128}))
  for(const dx of [-24,24])for(const dz of [-24,24])keys.add(Math.floor((u+dx)/128)+'_'+Math.floor((v+dz)/128))
 }
}
function span(x,z,X,Z){
 const n=Math.max(1,Math.ceil(Math.hypot(X-x,Z-z)*12))
 for(let i=0;i<=n;i++)min=Math.min(min,edgeGap(x+(X-x)*i/n,z+(Z-z)*i/n))
 assert(min>=7)
 tested++
}
indexResidences(gunzipSync(readFileSync('public-data/residential.dat')))(0,0,6500,(t,id,x,z,y,a,w)=>{
 if(t>=4&&t<=6)span(x,z,x+w*Math.cos(a),z-w*Math.sin(a))
})
const tiles=JSON.parse(readFileSync(root+'city.json')).tiles
for(const t of tiles){
 if(t.level>1||!keys.has(t.i+'_'+t.j))continue
 const tile=await unpack(readFileSync(root+(t.file||t.level+'/'+t.i+'_'+t.j+'.zt')),{m18:true})
 live++;cut+=tile.removedFences
 for(const {proto:p,count,matrix:m,first,tint} of tile.sets){
  if(p===173)for(let i=0;i<m.length;i+=12)for(let j=0;j<=8;j++){
   const gap=edgeGap(m[i+9]+m[i]*j*.5,m[i+11]+m[i+2]*j*.5)
   if(gap<.25)rails++
   nearest=Math.min(nearest,gap)
  }
  if(![42,43,60,61,62,63,64,65,66,67,68,69,130].includes(p))continue
  assert.equal(count*12,m.length);assert.equal(count*4,tint.length);assert.equal(first.at(-1),count)
  for(let i=0;i<m.length;i+=12){
   const a=p===68?-1.8:p===130||p<60?-.5:0
   const b=p===68?1.8:p===67?4:p===69?1:p===66?0:p===130||p<60?.5:2.5
   const x=m[i+9],z=m[i+11],u=m[i+(p<60?3:0)],v=m[i+(p<60?5:2)]
   span(x+u*a,z+v*a,x+u*b,z+v*b)
  }
 }
}
console.log({live,cut,tested,min,rails,nearest})
assert.equal(rails,0)
assert.equal(travelLead(55,false,900e6),330)
assert.equal(travelLead(55,false,150e6),120)
assert(roadPriority(0,120,1,true,30)<roadPriority(0,120,0,true,30))
assert.equal(layout({parts:[{cls:3,ni:3,i0:0,small:true,box:[0,0,0,1,1,1]}]}).flag[1],0)
assert(cut>0&&live>90&&tested>20000)
