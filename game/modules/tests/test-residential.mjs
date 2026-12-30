import {gateBatch} from './engine/house-parts.js'
import {indexResidences,scultaFrame,streetDetails} from './residential-finish.js'
import {residentialFile} from './residential-data.js'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {strict as assert} from 'node:assert'
import * as T from 'three'
import {roadSurface} from './road-surface.js'
import {json} from './geo-state.mjs'
import {yardAudit} from './yard-check.mjs'
const file=readFileSync('public-data/residential.dat')
assert.equal(residentialFile,'residential-'+createHash('sha256').update(file).digest('hex').slice(0,16)+'.dat')
const lookup=indexResidences(gunzipSync(file)),frames=new Set(),styles=new Set(),count=Array(8).fill(0),lines=[],things=[]
const D=json('world'),walk=json('sidewalks'),kerb=roadSurface(D,walk.road)
let first
lookup(0,0,5400,(t,id,x,z,y,a,w)=>{
 count[t]++
 if(!t){styles.add(id);first??=[x,z]}
 if(t===3)things.push({x,z,r:.61,name:'garden',house:things.length})
 if(t>=4&&t<=6)lines.push({a:[x,z],b:[x+w*Math.cos(a),z-w*Math.sin(a)],gate:t>4,kind:'new',house:lines.length})
})
assert.equal(styles.size,20)
for(const style of styles){
 const g=scultaFrame(T,style),pos=g.attributes.position
 assert(pos.array.every(Number.isFinite))
 frames.add(createHash('sha256').update(pos.array).digest('hex'))
 for(let i=0;i<pos.count;i++)assert(Math.abs(pos.getX(i))>=.55||pos.getY(i)>2.1)
}
console.log({frames:frames.size,count})
const scene=new T.Scene(),draw=streetDetails({T,scene,pbr:{get:()=>new T.MeshStandardMaterial()},ground:(x,z)=>.1*x+.01*z},lookup)
draw(...first,0)
const root=scene.children[0]
assert(root.children.some(o=>typeof o.name==='string'&&/\d+$/.test(o.name)&&o.count>0))
for(const m of root.children){
 assert(m.count<=m.instanceMatrix.count)
 assert(m.instanceMatrix.array.every(Number.isFinite))
}
draw(...first,150);assert(!root.visible)
draw(7000,0,0);assert(root.visible&&!root.children.some(o=>o.count))
const issues=yardAudit({D,kerb,housing:json('homes-graded')},lines,things)
console.log(issues.reduce((m,q)=>(m[q.kind]=(m[q.kind]||0)+1,m),{}),issues.slice(0,4))
assert.deepEqual(issues,[])
assert.equal(frames.size,20)

// A tall downhill foundation cannot be used as a reference for sill heights.
// Feed each opening taken from the actual compressed file into a steep terrain
// fixture, then check world matrices including the local outward orientation.
const steepScene=new T.Scene(),baseY=-45
let opening,framesChecked=0,garagesChecked=0
const detail=streetDetails({T,scene:steepScene,pbr:{get:()=>new T.MeshStandardMaterial()},ground:()=>baseY},(_,z,r,emit)=>emit(...opening))
const find=key=>steepScene.children[0].children.find(o=>o.name==='Stambeni detalji '+key)
const hardware=find('flashing'),ledge=find('stone')
for(const style of styles){
 const g=scultaFrame(T,style,true),p=g.attributes.position
 for(let j=0;j<p.count;j++)assert(Math.abs(p.getX(j))>=1.25||p.getY(j)*.97>2.1)
}
lookup(0,0,5400,(...record)=>{
 const [type,id,x,z,y,yaw,w]=record
 if(type!==1&&type!==7)return
 opening=record
 detail(x+9,z,0);detail(x,z,0)
 if(type===7){
  const m=ledge.instanceMatrix.array
  assert.equal(ledge.count,1)
  assert(Math.abs(m[13]-(y-.042))<.001)
  assert(Math.hypot(m[12]-x-.084*Math.sin(yaw),m[14]-z-.084*Math.cos(yaw))<.001)
  assert(hardware.count>=6)
  framesChecked++
 }else{
  assert(hardware.count>=40&&find(20+id).count===1)
  for(let j=0;j<hardware.count;j++){
   const m=hardware.instanceMatrix.array,i=16*j
   const front=(m[i+12]-x)*Math.sin(yaw)+(m[i+14]-z)*Math.cos(yaw)
   assert(front<.7&&front>0,'equipment outside garage apron')
  }
  garagesChecked++
 }
})
assert.equal(framesChecked,count[7]);assert.equal(garagesChecked,count[1])
console.log({framesChecked,garagesChecked})


// The first version ran out of bars in 76 of these full-detail views.
// Test both pools against dense residential areas as well as centre streets.
for(const reduced of [true,false]){
 const scene=new T.Scene(),tick=streetDetails({T,scene,reduced,pbr:{get:()=>new T.MeshStandardMaterial()},ground:()=>0},lookup)
 let scans=0,peak=0
 for(let i=-900;i<=900;i+=60)for(let j=-1200;j<=700;j+=60){
  tick(i,j,1);scans++
  let triangles=0
  for(const m of scene.children[0].children){
   assert(m.count<m.instanceMatrix.count,m.name+' pool exhausted at '+i+','+j)
   triangles+=(m.geometry.index?.count??m.geometry.attributes.position.count)*m.count/3
  }
  peak=Math.max(peak,triangles)
 }
 console.log({scans,reduced,peak})
}
// Loading completes after the district tick. The viewer may now be elsewhere,
// stationary until the next input. The first draw must use the latest position.
import {residentialFinish} from './residential-finish.js'
import {homeHooks} from './homes-hooks.js'
const saved=globalThis.fetch
let deliver,requests=0
try{
 globalThis.window={}
 globalThis.fetch=async url=>{
  assert.equal(url,'/'+residentialFile);requests++
  return new Promise(r=>{deliver=r})
 }
 const live=new T.Scene()
 residentialFinish({T,scene:live,pbr:{get:()=>new T.MeshStandardMaterial()},ground:()=>0})
 homeHooks.finish(0,0,80)
 assert.equal(requests,0)
 homeHooks.finish(7000,7000,0)
 homeHooks.finish(...first,0)
 assert.equal(requests,1)
 deliver(new Response(file))
 for(let wait=0;wait<100&&!live.children.length;wait++)await new Promise(r=>setTimeout(r,20))
 assert(live.children[0]?.children.some(o=>o.count>0),'first draw did not reach the stationary viewer')
}finally{
 globalThis.fetch=saved;delete globalThis.window;delete homeHooks.finish
}

// Legacy anchors must not add a second boundary over the streamed yard.
const apertureScene=new T.Scene()
const slope=(x,z)=>.021*x+.008*z
const gates=streetDetails({T,scene:apertureScene,pbr:{get:()=>new T.MeshStandardMaterial()},ground:slope},(x,z,r,emit)=>{
 lookup(0,0,5400,(...row)=>{if(row[0]>=4&&row[0]<=6)emit(...row)})
})
const moving=apertureScene.children[0].children.find(m=>m.name==='Stambeni detalji gate')
gates(0,0,0)
assert(count[5]+count[6]>0)
assert(apertureScene.children[0].children.every(m=>m.count===0),'duplicate legacy boundaries')
// Exercise every opening through the same matrix adapter as the streamed town.
let gatesChecked=0
const kinds=new Set()
lookup(0,0,5400,(type,id,x,z,y,a,w)=>{
 if(type!==6&&type!==5)return
 const kind=w<2?'wicket':gatesChecked%2?'swing':'sliding'
 kinds.add(kind)
 const name='House part gate_'+kind,take=gateBatch(apertureScene,name)
 const c=Math.cos(a),s=Math.sin(a),scale=w/(kind==='wicket'?1:kind==='swing'?3.6:4)
 const u=x+.5*w*c,v=z-.5*w*s
 const X=kind==='swing'?u:x,Z=kind==='swing'?v:z
 const m=Float32Array.of(c*scale,slope(c,-s)*scale,-s*scale,0,1,0,s,0,c,X,slope(X,Z),Z)
 assert(take(m,0)&&take(m,0))
 gates.gates(u+16*s,v+16*c)
 assert(moving.visible&&moving.count>0)
 const n=moving.count
 gates.gates(u,v)
 assert.equal(moving.count,0)
 gates.gates(u+16*s,v+16*c)
 assert(moving.visible&&moving.count===n)
 gateBatch(apertureScene,name)
 gates.gates(u+16*s,v+16*c)
 assert.equal(moving.count,0,'stale leaves after batch removal')
 gatesChecked++
})
assert.equal(kinds.size,3)
assert.equal(gatesChecked,count[6]+count[5])
console.log(gatesChecked,'openings clear, reclosed and unloaded')
