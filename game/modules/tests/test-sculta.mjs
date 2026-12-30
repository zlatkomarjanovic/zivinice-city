import {districtEdits} from './engine/district-edits.js'
import {forTile} from './engine/edit-tile.js'
import {unpack} from './engine/tile-worker.js'
import {bindHouseRows,prepareLibrary,atHouse,doorstep,residentialScenes,gateViews,gateBatch} from './engine/house-parts.js'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {houseFile} from './house-file.js'
import {octDecode} from './engine/format.js'
import {createRequire} from 'node:module'
const root=createRequire(import.meta.url)('./engine/cook/where.cjs').city,buf=readFileSync('public-data/houses.dat')
const data=prepareLibrary(JSON.parse(gunzipSync(buf)))
assert.equal(houseFile,'houses-'+createHash('sha256').update(buf).digest('hex').slice(0,16)+'.dat')
assert.equal(data.version,JSON.parse(readFileSync(root+'city.json')).hash)
const scene={}
residentialScenes.set(scene,data)
const gateView={visible:true,byName:new Map(),revision:0}
gateViews.set(scene,gateView)
const names=(await unpack(readFileSync(root+'protos.zt'))).protos.map(p=>p.name)
const finishes=JSON.parse(readFileSync(root+'mat/materials.json')).rows
assert.equal(bindHouseRows(data,finishes),data)
const {houseRows:ids}=Object.values(data.addresses)[0]
assert.equal(finishes[ids[411]].class,'plaster')
assert.equal(finishes[ids[410]].class,'roof')
assert.equal(finishes[ids[409]].class,'roof')
assert.equal(finishes[ids[485]].class,'wood')
assert.equal(finishes[ids[337]].class,'glass')
const remnants=new Map()
let oldGates=0,deepFootings=0
const visits=Array(100).fill(0),bad=[],times=[]
let apertures=0,count=0,added=0,removed=0,reversed=0,checked=0
for(const [key,g] of Object.entries(data.addresses)){
 const bytes=readFileSync(root+'0/'+key+'.zt')
 const [i,j]=key.split('_').map(Number)
 const edits=forTile(districtEdits,{i,j})
 edits.rows=districtEdits.rows.filter(([,x,,z])=>x>=128*i-34&&x<=128*i+162&&z>=128*j-34&&z<=128*j+162)
 const t=await unpack(bytes,{...edits,houses:structuredClone(g)})
 for(const set of t.sets){
  const take=gateBatch(scene,names[set.proto])
  if(!take)continue
  const m=set.matrix
  for(let i=0;i<m.length;i+=12){
   if(!m[i]&&!m[i+2])continue
   assert(take(m,i)&&take(m,i))
   const rows=gateView.byName.get(names[set.proto]),leaf=rows.at(-1)
   assert.equal(rows.length,i/12+1,'overlapping LODs doubled a gate')
   assert(Math.abs(leaf.c**2+leaf.s**2-1)<.0001)
   const shift=names[set.proto]==='House part gate_swing'?.5:0
   assert(Math.hypot(leaf.x+leaf.c*leaf.w*shift-m[i+9],leaf.z-leaf.s*leaf.w*shift-m[i+11])<.001)
   oldGates++
  }
 }
 if(t.verts===g.verts){bad.push(key);continue}
 const v=new Uint16Array(t.vertex),signed=new Int16Array(t.vertex),ix=t.wide?new Uint32Array(t.index):new Uint16Array(t.index)
 // Inspect surviving geometry after the real worker edits. The declared
 // cut ranges alone cannot detect a forgotten roof, door or wall.
 for(let j=0;j<g.tris*3;j+=3){
  const a=12*ix[j],b=12*ix[j+1],c=12*ix[j+2]
  if(a===b||b===c||a===c)continue
  const y=t.base[1]+(v[a+1]+v[b+1]+v[c+1])*t.stepY/3
  const x=t.base[0]+(v[a]+v[b]+v[c])*t.step/3
  const z=t.base[2]+(v[a+2]+v[b+2]+v[c+2])*t.step/3
  for(const p of g.sites){
   if(y<p.y+.65||y>p.y+14)continue
   const dx=x-p.x,dz=z-p.z
   if(Math.abs(dx*p.c+dz*p.s)>=p.d/2+.05||Math.abs(dz*p.c-dx*p.s)>=p.w/2+.05)continue
   const id=[key,p.x,p.z,finishes[v[a+3]]?.name].join(':')
   remnants.set(id,(remnants.get(id)||0)+1)
  }
 }
 const f=new Float32Array(t.vertex)
 assert.equal(ix.length,t.tris*3)
 assert(t.list.some(([cls])=>cls===2))
 assert(t.part.length<512)
 for(const p of g.sites){
  assert(atHouse(data,p.x,p.z))
  if(p.foot){
   const corners=new Set()
   for(let i=g.verts;i<t.verts;i++){
    const k=i*12
    if(v[k+3]!==ids[403])continue
    const x=t.base[0]+v[k]*t.step-p.x,z=t.base[2]+v[k+2]*t.step-p.z
    const y=t.base[1]+v[k+1]*t.stepY-p.y
    if(Math.abs(y+p.foot)>t.stepY)continue
    const u=-x*p.s+z*p.c,b=x*p.c+z*p.s
    if(Math.abs(Math.abs(u)-p.w/2)<.1&&Math.abs(Math.abs(b)-p.d/2)<.1)corners.add((u>0?1:0)+(b>0?2:0))
   }
   assert.equal(corners.size,4,'footing clipped at '+key)
   deepFootings++
  }
  const m=p.model,u=m.entry*p.w/m.w
  for(const [dist,y] of [[m.porch*.6,.44],[m.porch+.15,.292],[m.porch+.45,.144]]){
   const v=p.d/2+dist*p.d/m.d
   assert(Math.abs(doorstep(scene,p.x-p.s*u+p.c*v,p.z+p.c*u+p.s*v,()=>0)-p.y-y)<.001,key)
  }
  for(const [a,n] of p.runs)for(let j=a;j<a+n;j++){assert(ix[3*j]===ix[3*j+1]&&ix[3*j]===ix[3*j+2]);removed++}
  for(const [proto,i] of p.rows){
   const m=t.sets.find(s=>s.proto===proto).matrix
   assert(m[i*12]===0&&m[i*12+4]===0&&m[i*12+8]===0)
  }
  visits[p.id]++;count++
 }
 assert.equal(t.tris-g.tris,g.sites.reduce((s,p)=>s+p.model.triangles,0))
 added+=t.tris-g.tris
 for(let i=g.verts;i<t.verts;i++){
  assert(v[12*i+3]>0&&Number.isFinite(f[6*i+3]+f[6*i+4])&&Math.abs(f[6*i+4])<1e3)
  if(v[i*12+3]!==ids[337])assert.equal(finishes[v[i*12+3]].flags&4096,0,'no extra window on a fitted house')
  if(v[i*12+3]===ids[337]&&f[6*i+3]<-1016){
   const dims=v[12*i+10]
   assert(f[6*i+3]+1024>=-.001&&f[6*i+3]+1024<(dims&255)/25.5+.021)
   assert(f[6*i+4]>=0&&f[6*i+4]<(dims>>8)/25.5+.021)
   apertures++
  }
 }
 for(let i=g.tris*3;i<ix.length;i+=3){
  const a=ix[i]*12,b=ix[i+1]*12,c=ix[i+2]*12
  assert(a!==b&&a!==c&&b!==c,'district patch folded new geometry at '+key)
  assert(Math.min(a,b,c)>=g.verts*12&&Math.max(a,b,c)<v.length)
  if(i%93)continue
  const x=v[b]-v[a],y=(v[b+1]-v[a+1])*t.stepY/t.step,z=v[b+2]-v[a+2],u=v[c]-v[a],h=(v[c+1]-v[a+1])*t.stepY/t.step,w=v[c+2]-v[a+2]
  const [X,Y,Z]=octDecode(signed[a+4],signed[a+5])
  if((y*w-z*h)*X+(z*u-x*w)*Y+(x*h-y*u)*Z< -1)reversed++
  checked++
 }
 times.push(t.ms)
}
console.log('Residual geometry by address and material',remnants.size,[...remnants].slice(0,10))
assert.equal(remnants.size,0,'Original geometry inside replacement houses')
times.sort((a,b)=>a-b)
assert(oldGates>100&&apertures>count*120)
assert(deepFootings>0)
console.log({deepFootings,apertures,oldGates,count,added,removed,reversed,checked,failed:bad.length,first:bad.slice(0,3),min:Math.min(...visits),medianWorkerMs:times[times.length>>1]})
assert(!bad.length&&visits.every(n=>n>=2)&&reversed<checked*.001)
