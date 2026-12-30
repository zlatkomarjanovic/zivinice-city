// Inspect the actual streamed triangles, not just source road centre lines.
// Seven probes across each road at intervals of 1.45 m. Report holes and grass above asphalt.
import {readFileSync,writeFileSync} from 'node:fs'
import {unpack} from './engine/tile-worker.js'
import {districtEdits} from './engine/district-edits.js'
import {forTile,editTile} from './engine/edit-tile.js'
import {m18Ways} from './sidewalks.js'
import {base} from './geo-state.mjs'
import {kerbOf} from './road-surface.js'
import {roadInfill} from './road-infill.js'
import {junctionHeight} from './school-junction.js'
import assert from 'node:assert/strict'
const root='../Deliverables/Files/t/7631866ba58bb9ff/'
const {tiles,source,tile:span}=JSON.parse(readFileSync(root+'city.json'))
assert.equal(source.hash,districtEdits.cook)
const raw=process.argv.includes('--raw')
const {D,T,ground}=await base(),kerb=kerbOf(D.roads)
const {min,max,floor,hypot}=Math,skip=new Set(m18Ways(D)),key=(i,j)=>i*8192+j
const level=Number(process.argv[2]||0)
const bins=new Map(),materials=new Set([121,259,260,445,1369,131]),size=8
let bars=0,deleted=0,folds=0
for(const tile of tiles)if(tile.level===level){
 const t=await unpack(readFileSync(root+tile.file));let p=new Uint16Array(t.vertex),ix=t.wide?new Uint32Array(t.index):new Uint16Array(t.index)
 const cfg=forTile(districtEdits,t)
 if(tile.i*span-34< -103&&(tile.i+1)*span+34> -184&&tile.j*span-34< -790&&(tile.j+1)*span+34> -923)cfg.limex=true
 for(let n=0;n<ix.length;n+=3)if(p[ix[n]*12+3]===1369)bars++
 cfg.streetLots=!raw
 folds+=editTile(t,cfg).unfolded||0
 p=new Uint16Array(t.vertex);ix=t.wide?new Uint32Array(t.index):new Uint16Array(t.index)
 assert.equal(ix.length,t.tris*3)
 assert.equal(p.length,t.verts*12)
 for(let j=0;j<t.part.length;j+=2)assert(t.part[j]+t.part[j+1]<=ix.length)

 const v=i=>[t.base[0]+p[i]*t.step,t.base[2]+p[i+2]*t.step,t.base[1]+p[i+1]*t.stepY]
 for(let n=0;n<ix.length;n+=3){
  const m=p[ix[n]*12+3];if(!materials.has(m))continue
  if(ix[n]===ix[n+1]){if(m===1369)deleted++;continue}
  const [a,b,h]=v(ix[n]*12),[c,d,i]=v(ix[n+1]*12),[e,f,j]=v(ix[n+2]*12)
  const det=(d-f)*(a-e)+(e-c)*(b-f)
  if(Math.abs(det)<.00001)continue
  const tri=[m,a,b,c,d,e,f,h,i,j,det,t.i,t.j,n]
  for(let u=floor(min(a,c,e)/size);u<=floor(max(a,c,e)/size);u++)for(let w=floor(min(b,d,f)/size);w<=floor(max(b,d,f)/size);w++){
   const k=key(u,w);let rows=bins.get(k)
   if(!rows){rows=[];bins.set(k,rows)}
   rows.push(tri)
  }
 }
}
assert(bars>100&&deleted===bars,'stale painted stripes')
if(!raw){
 const p=roadInfill({T,ground,mats:{},scene:new T.Scene()}).geometry.attributes.position.array
 for(let k=0;k<p.length;k+=9){
  const [a,h,b,c,i,d,e,j,f]=p.subarray(k,k+9),det=(d-f)*(a-e)+(e-c)*(b-f)
  if(!det)continue
  for(let u=floor(min(a,c,e)/size);u<=floor(max(a,c,e)/size);u++)for(let w=floor(min(b,d,f)/size);w<=floor(max(b,d,f)/size);w++)
   bins.get(key(u,w))?.push([121,a,b,c,d,e,f,h,i,j,det])
 }
}
let checked=0,under=0,absent=0,edge=0
const points=[]
for(const [r,row] of D.roads.entries()){
 const [type,w,line,street,bridge]=row
 if(type!=='road'||bridge||w<3||skip.has(row))continue
 for(let k=1;k<line.length;k++){
  const [a,b]=line[k-1],[c,d]=line[k],len=hypot(c-a,d-b),dx=(c-a)/len,dz=(d-b)/len
  for(let t=.33;t<len;t+=1.45)for(let s=-3;s<=3;s++){
   const off=(w*.5-.28)*s/3,x=a+dx*t-dz*off,z=b+dz*t+dx*off
   if(kerb.gap(x,z)>-.04||junctionHeight(x,z)||hypot(x+581.84,z+1028.9)<53)continue
   let road=-Infinity,lawn=-Infinity,walk=-Infinity
   for(const [m,A,B,C,E,F,G,H,I,J,det] of bins.get(key(floor(x/size),floor(z/size)))||[]){
    const u=((E-G)*(x-F)+(F-C)*(z-G))/det,v=((G-B)*(x-F)+(A-F)*(z-G))/det
    if(u<-.00001||v<-.00001||u+v>1.00001)continue
    const Y=u*H+v*I+(1-u-v)*J
    if(m===121||m===131)road=max(road,Y)
    else if(m===445)walk=max(walk,Y)
    else lawn=max(lawn,Y)
   }
   checked++
   const name=road===-Infinity?'absent':lawn>road+.002?'grass':walk>road+.06?'walk':null
   if(!name)continue
   if(name==='absent')absent++;else if(name==='grass')under++;else edge++
   points.push([name,x,z,r,street,w,off,road,lawn,walk])
  }
 }
}
console.log({checked,under,absent,edge,bars,deleted,folds,level})
if(process.argv.includes('--complete')){
 assert(!raw)
 assert(checked>1000000)
 assert.equal(edge+under,0,'paving or raised soil in traffic lane')
 assert(points.length<100,'unexpected missing base mesh')
 bins.clear()
 const {full}=await import('./geo-state.mjs')
 const state=await full(),ms=[]
 state.scene.updateMatrixWorld()
 state.scene.traverse(o=>{
  if(o.isMesh&&['TC Bingo / asphalt','Kolovoz'].includes(o.name))ms.push(o)
 })
 for(const point of points){
  const [,x,z,r]=point,lawn=point[8],walk=point[9]
  const h=state.ground(x,z)
  const ray=new T.Raycaster(new T.Vector3(x,h+1,z),new T.Vector3(0,-1,0),0,1.3)
  const surface=ray.intersectObjects(ms,false)[0]?.point.y
  assert(surface>Math.max(h+.02,lawn+.002,walk-.06),'open road '+r+' at '+x+' '+z+' '+[h,surface,lawn,walk])
 }
 const {signCheck}=await import('./sign-check.mjs')
 const posts=signCheck(state).plan.list.filter(p=>hypot(p.x+346.08,p.z+777.71)<12)
 assert.equal(posts.length,2)
 console.log('PASS',points.length,'custom asphalt probes and',posts.length,'crossing signs')
}
if(process.argv[3]&&!process.argv[3].startsWith('--')){
 assert(points.length<2000,'Check source materials before expanding the neighbourhood query')
 writeFileSync(process.argv[3],JSON.stringify(points))
 const hits=points.map(([,x,z,r])=>({r,x,z,road:D.roads[r].slice(1,3),tris:[...new Set([-1,0,1].flatMap(i=>[-1,0,1].flatMap(j=>bins.get(key(floor(x/size)+i,floor(z/size)+j))||[])))].filter(t=>t[0]===121||t[0]===445||t[0]===259||t[0]===260)}))
 writeFileSync(process.argv[3]+'.tri',JSON.stringify(hits))
}
