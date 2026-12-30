// Painted lines, repairs and junctions, checked on the replayed town without a browser:
//   node test-road-marks.mjs
// No repair lies inside a junction or a crossing, no edge line inside the carriageway of another
// road, no line of a main road is missing outside the junctions, and the repairs lie on the
// asphalt below the paint. Prints counts and lengths before and after.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as THREE from 'three'
import {full} from './geo-state.mjs'
import {fitRoads} from './road-overrides.js'
import {roadArea,GAP} from './road-marks.js'
import {LIGHTS} from './road-repairs.js'
import {locate} from './alije-data.js'
const {abs,min,max,hypot,floor,round}=Math
const json=f=>JSON.parse(readFileSync('../Assets/Street/'+f+'.json','utf8'))
const km=v=>(v/1000).toFixed(2)+' km'

// ---- the base mesh alone -----------------------------------------------------------------
const D=json('world'),network=json('network'),cuts=json('roadedges'),bin=readFileSync('../Assets/Street/mesh.bin'),I=new Int32Array(bin.buffer,bin.byteOffset,bin.byteLength/4)
const fit=fitRoads(D,{network,walkData:json('sidewalks'),housingData:json('homes-graded')}),area=roadArea(D.roads)
const lines=[],raw=[],tile=new Map();let start=0,before=0,after=0,parts=0
for(const [key,count,type] of D.parts){
 if(key==='stripe'&&!type){
  const p=new Float32Array(count*3);for(let i=0;i<count;i++)for(let k=0;k<3;k++)p[i*3+k]=I[(start+i)*4+k]*.001
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));raw.push([{material:{name:'stripe'},geometry:g.clone()}]);fit.mesh(THREE,g,key,cuts[start])
  const a=g.attributes.position.array;assert(a.length>=9&&a.every(Number.isFinite),'a paint tile is empty or broken');before+=count/3;after+=a.length/9;parts++
  for(let i=0;i<a.length;i+=9)lines.push([a[i],a[i+2],a[i+3],a[i+5],a[i+6],a[i+8]])
 }
 start+=count
}
for(const t of lines){
 const n=max(1,Math.ceil(max(abs(t[0]-t[2]),abs(t[1]-t[3]),abs(t[2]-t[4]),abs(t[3]-t[5]),abs(t[0]-t[4]),abs(t[1]-t[5]))/2)),seen=new Set()
 for(let i=0;i<=n;i++)for(const [u,v] of [[0,1],[1,2],[2,0]])seen.add(floor((t[u*2]+(t[v*2]-t[u*2])*i/n)/4)*8192+floor((t[u*2+1]+(t[v*2+1]-t[u*2+1])*i/n)/4))
 for(const k of seen){if(!tile.has(k))tile.set(k,[]);tile.get(k).push(t)}
}
const apart=(x,z,a,b,c,d)=>{const dx=c-a,dz=d-b,t=max(0,min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));return hypot(a+dx*t-x,b+dz*t-z)}
const paintAt=(x,z,r)=>{
 for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const t of tile.get((floor(x/4)+i)*8192+floor(z/4)+j)||[])if(min(apart(x,z,t[0],t[1],t[2],t[3]),apart(x,z,t[2],t[3],t[4],t[5]),apart(x,z,t[4],t[5],t[0],t[1]))<r)return true
 return false
}
// The paint of road-surface.py: [lift mm, a0 x,z, a1 x,z, b1 x,z, b0 x,z] in centimetres.
const paint={edge:0,centre:0},rows=[]
for(const f of Object.values(json('sidewalks').road.paint))for(let k=0;k<f.length;k+=9){
 const q=f.slice(k+1,k+9).map(v=>v/100),kind=f[k]===12?'edge':'centre';paint[kind]+=hypot(q[2]-q[0],q[3]-q[1]);rows.push([kind,(q[0]+q[2]+q[4]+q[6])/4,(q[1]+q[3]+q[5]+q[7])/4])
}
console.log(`  edge lines ${km(paint.edge)}, centre dashes ${km(paint.centre)}`)
assert(paint.edge>42000&&paint.centre>9000,'too much paint is gone')
// No line in the carriageway of another street, on a round corner or on the Bingo forecourt.
{
 const wrong=[],drawn=json('sidewalks').road.nips.map(n=>{const r=[];for(let k=2;k<n.length;k+=2)r.push([n[k]/100,n[k+1]/100]);return r})
 for(const [kind,x,z] of rows){
  if(fit.laid.corner(x,z)<.1)wrong.push(['corner',kind,round(x),round(z)])
  const own=area.near(x,z).filter(s=>{const u=(x-s.x)*s.dx+(z-s.z)*s.dz,v=abs(-(x-s.x)*s.dz+(z-s.z)*s.dx);return u>-1&&u<s.L+1&&abs(v-(kind==='edge'?s.r.h-.2:0))<.15}).map(s=>s.r)
  // Beside a house that reaches over the edge the street draws in, and its line with it.
  if(!own.length&&kind==='edge'&&drawn.some(r=>r.some(([a,b],i)=>{const [c,d]=r[(i+1)%r.length];return apart(x,z,a,b,c,d)<.6})))continue
  if(!own.length)wrong.push(['no street',kind,round(x),round(z)])
  else if(kind==='edge'&&own.every(r=>area.depth(x,z,r)>.02))wrong.push(['other street',kind,round(x),round(z)])
 }
 console.log(`  ${wrong.length} of ${rows.length} pieces of paint in the wrong place`,wrong.slice(0,12).join(' | '))
 assert(wrong.length<rows.length*.002)
}

// Every main road still has its line on both sides wherever no other road opens.
{
 let looked=0;const lost=[],moved=new Set(fit.roads)
 D.roads.forEach((r,i)=>{
  if(r[0]!=='road'||r[1]<6.5||r[4]||moved.has(i)||i>=fit.first.length)return
  const row=area.list[i]
  for(let k=1;k<r[2].length;k++){
   const [a,b]=r[2][k-1],[c,d]=r[2][k],l=hypot(c-a,d-b),ux=(c-a)/l,uz=(d-b)/l
   for(let u=.5;u<l;u+=2)for(const s of [-1,1]){
    const x=a+ux*u-uz*s*r[1]/2,z=b+uz*u+ux*s*r[1]/2
    if(abs(x)>1480||abs(z)>1630||area.depth(x,z,row,{more:GAP+1.6}))continue
    looked++;if(!paintAt(x,z,.75)&&!cutByWall(x,z))lost.push([i,round(x),round(z)])
   }
  }
 })
 console.log(`  main roads: ${looked} places looked at, ${lost.length} without their edge line`,lost.slice(0,8).join(' | '))
 assert(looked>6000&&lost.length<looked*.004,'a main road lost its edge line')
}
// Paint under a wall was cut away before (roadedges.json).
function cutByWall(x,z){return D.blocks.some(([p])=>{let c=1e9;for(let i=0,j=p.length-1;i<p.length;j=i++)c=min(c,apart(x,z,...p[j],...p[i]));return c<.8})}

// ---- the replayed town --------------------------------------------------------------------
globalThis.breathe??=async()=>{} // a pause between the steps of app.js that the replay does not need
const state=await full()
assert(!state.complaints.length,'replay: '+state.complaints.join('; '))

const {repairs:list}=globalThis.__roadkit,town=roadArea(state.D.roads),inside=(p,x,z)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,,b]=p[i],[u,,v]=p[j];if((b>z)!==(v>z)&&x<(u-a)*(z-b)/(v-b)+a)c=!c}return c}
{
 const kinds={};let triangles=0,seams=0,fresh=0,area2=0,junction=0;const bins=new Map()
 for(const q of list){
  const k=q.kind+' ('+q.why+')';kinds[k]=(kinds[k]||0)+1;triangles+=q.triangles;seams+=q.seam;fresh+=q.tone<.6
  const r=q.ring,row=town.list[q.way];let s=0
  for(let i=0;i<r.length;i++){
   const a=r[i],b=r[(i+1)%r.length],n=Math.ceil(hypot(b[0]-a[0],b[2]-a[2])/.25)||1;s+=a[0]*b[2]-b[0]*a[2]
   for(let t=0;t<n;t++){const x=a[0]+(b[0]-a[0])*t/n,z=a[2]+(b[2]-a[2])*t/n;if(town.depth(x,z,row,{more:.5,back:row.h+.5})){junction++;q.bad=true}}
  }
  q.size=abs(s)/2;area2+=q.size
  const x0=min(...r.map(p=>p[0])),x1=max(...r.map(p=>p[0])),z0=min(...r.map(p=>p[2])),z1=max(...r.map(p=>p[2]))
  for(let i=floor(x0/8);i<=floor(x1/8);i++)for(let j=floor(z0/8);j<=floor(z1/8);j++){const c=i*8192+j;if(!bins.has(c))bins.set(c,[]);bins.get(c).push(q)}
 }
 console.log(`repairs: 2094 -> ${list.length}, triangles 4188 -> ${triangles}, ${seams} with a sealed joint, ${fresh} fresh and dark, ${round(area2)} m2 in all`)
 console.log('  '+Object.entries(kinds).map(([k,v])=>k+' '+v).join(', '))
 assert.equal(junction,0,'repairs inside a junction: '+list.filter(q=>q.bad).slice(0,5).map(q=>q.ring[0].map(round)))
 assert(list.length>1500&&list.length<2600&&triangles<20000)
 assert(fresh<list.length*.2,'too many dark repairs')
 // Stop lines, crossings and bays of every module that paints its own: none has a repair below.
 const base=new Set(state.chunks.map(c=>c[0])),M=new state.T.Matrix4(),v=new state.T.Vector3(),hit=[],twice=new Set();let bars=0
 state.scene.traverse(o=>{
  if(!o.isMesh||base.has(o)||!(o.material?.userData?.cityFinish==='stripe'||o.name==='Kolovoz: stripe'))return
  const p=o.geometry.attributes.position,ix=o.geometry.index,n=ix?ix.count:p.count
  for(let k=0;k<(o.isInstancedMesh?o.count:1);k++){
   M.copy(o.matrixWorld);if(o.isInstancedMesh){const im=new state.T.Matrix4();o.getMatrixAt(k,im);M.multiply(im)}
   for(let i=0;i<n;i+=3){
    let x=0,z=0,long=0,last=null
    for(let j=0;j<3;j++){v.fromBufferAttribute(p,ix?ix.getX(i+j):i+j).applyMatrix4(M);x+=v.x/3;z+=v.z/3;if(last)long=max(long,hypot(v.x-last[0],v.z-last[1]));last=[v.x,v.z]}
    if(long>5)continue // a line along the road, it runs over old and new asphalt alike
    // Two modules must not paint the same crossing or stop line.
    if(o.name!=='Kolovoz: stripe')for(const [a,b,r] of globalThis.__roadkit.painted)if(hypot(a-x,b-z)<r*.7)twice.add([round(a),round(b),o.name||o.parent?.name||'unnamed'].join())
    bars++;for(const q of bins.get(floor(x/8)*8192+floor(z/8))||[])if(inside(q.ring,x,z))hit.push([o.name,round(x),round(z)])
   }
  }
 })
 console.log(`  ${bars} painted faces of crossings, stop lines and bays, ${hit.length} on a repair`,hit.slice(0,5).join(' | '))
 assert.equal(hit.length,0)
 console.log(`  ${twice.size} crossings and stop lines painted by two modules`,[...twice].slice(0,12).join(' | '))
 assert.equal(twice.size,0)
 assert(!globalThis.__roadkit.painted.some(([x,z])=>LIGHTS.some(([a,b,r])=>hypot(a-x,b-z)<r-5)),'roadkit paints at traffic lights')
 // On the asphalt: higher than the road, lower than the lines of the base mesh (12 mm).
 const roads=new Map()
 for(const [o] of state.chunks)if(o.material.name==='road'){
  const p=o.geometry.attributes.position.array,ix=o.geometry.index?.array,n=ix?ix.length:p.length/3
  for(let i=0;i<n;i+=3){
   const t=[0,1,2].map(j=>{const k=3*(ix?ix[i+j]:i+j);return [p[k],p[k+1],p[k+2]]}),a=t.map(q=>q[0]),b=t.map(q=>q[2])
   for(let u=floor(min(...a)/8);u<=floor(max(...a)/8);u++)for(let w=floor(min(...b)/8);w<=floor(max(...b)/8);w++){const c=u*8192+w;if(!roads.has(c))roads.set(c,[]);roads.get(c).push(t)}
  }
 }
 const off=[];let none=0
 const highest=(l,x,z)=>{
  let top=-1e9
  for(const [a,b,c] of l||[]){
   const d=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);if(abs(d)<1e-6)continue
   const s=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/d,t=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/d
   if(s>-1e-3&&t>-1e-3&&s+t<1.001)top=max(top,a[1]*s+b[1]*t+c[1]*(1-s-t))
  }
  return top
 }
 for(const q of list)for(const [x,y,z] of q.ring){
  const top=highest(roads.get(floor(x/8)*8192+floor(z/8)),x,z)
  if(top<-1e8)none++;else off.push([y+.006-top,x,z,q])
 }
 off.sort((a,b)=>a[0]-b[0]);const at=f=>(off[floor(f*(off.length-1))][0]*1000).toFixed(1)
 console.log(`  above the asphalt in mm: least ${at(0)}, 1% ${at(.01)}, middle ${at(.5)}, 99% ${at(.99)}, most ${at(1)}, ${none} corners without asphalt`,off[0].slice(1,3).map(round).join(),off.at(-1).slice(1,3).map(round).join())
 const wrong=off.filter(o=>o[0]<.001||o[0]>.0115).length
 if(process.env.LIST)for(const o of off)if(o[0]<.001||o[0]>.0115)console.log('  not on the road:',o[3].way,o[3].kind,o[3].why,(o[0]*1000).toFixed(1),o[1].toFixed(1),o[2].toFixed(1))
 console.log(`  ${wrong} of ${off.length} corners sink into the asphalt or rise above the paint`)
 assert(wrong===0&&off[0][0]>0,'repairs do not lie on the road')

 // Covers and gratings show above the asphalt, old or new, in the middle and on all four sides.
 // The first number is the old way: level, at the height of the terrain.
 const laid=new Map();let cracked=0
 state.scene.traverse(o=>{
  if(o.name!=='Kolovoz: patch')return
  const p=o.geometry.attributes.position,uv=o.geometry.attributes.uv,ix=o.geometry.index
  for(let i=0;i<uv.count;i++)cracked+=uv.getX(i)<.159||uv.getX(i)>.701
  for(let i=0;i<ix.count;i+=3){const t=[0,1,2].map(j=>{const k=ix.getX(i+j);return [p.getX(k),p.getY(k),p.getZ(k)]});for(const c of new Set(t.map(q=>floor(q[0]/8)*8192+floor(q[2]/8)))){if(!laid.has(c))laid.set(c,[]);laid.get(c).push(t)}}
 })
 assert.equal(cracked,0,'a repair shows the cracks of the old road')
 for(const [name,top,reach] of [['manhole',.014,.28],['grate',.018,.19]]){
  const rows=globalThis.__roadkit.iron[name],sunk=[0,0],worst=[];let seen=0,tilted=0
  for(const r of rows){
   if(!r[5])continue
   tilted++
   for(const [a,b] of [[0,0],[reach,0],[-reach,0],[0,reach],[0,-reach]]){
    const c=new state.T.Vector3(a,top,b).applyMatrix4(r[5]),key=floor(c.x/8)*8192+floor(c.z/8),y=highest(roads.get(key),c.x,c.z);if(y<-1e8)continue
    const cover=max(y,highest(laid.get(key),c.x,c.z));seen++
    if(c.y<cover+.002){sunk[1]++;worst.push([floor(1000*(c.y-cover)),round(r[0]),round(r[2])])}
    if(oldTop(state,r,name,top)<cover+.002)sunk[0]++
   }
  }
  worst.sort((a,b)=>a[0]-b[0])
  console.log(`  ${name}: ${tilted} of ${rows.length} set on the face of the road, points under the asphalt ${sunk[0]} -> ${sunk[1]} of ${seen}`,worst.slice(0,5).join(' | '))
  assert(tilted>rows.length*.6&&sunk[1]<seen*.02,'covers sink into the road')
 }
}
function oldTop(s,r,name,top){return s.land(r[0],r[2])+.135-(name==='manhole'?.008:.002)+top}
// No crossing or stop line lies on another one (two lay across each other at Cvijet Srebrenice), and
// the south-east arm of that roundabout has exactly one crossing.
{
 const laid=globalThis.__roadkit.crossings,on=(q,x,z)=>abs((x-q.x)*q.ux+(z-q.z)*q.uz)<q.a&&abs(-(x-q.x)*q.uz+(z-q.z)*q.ux)<q.b,double=[]
 for(const p of laid)for(const q of laid)if(p!==q&&hypot(p.x-q.x,p.z-q.z)<14){
  let hit=false;for(let u=-1;u<=1;u+=.1)for(let v=-1;v<=1;v+=.25)hit||=on(q,p.x+p.ux*p.a*u-p.uz*p.b*v,p.z+p.uz*p.a*u+p.ux*p.b*v)
  if(hit)double.push([round(p.x),round(p.z)])
 }
 const short=laid.filter(q=>q.a===1.6&&hypot(q.x+85.39,q.z+323.67)<.3)
 assert.equal(short.length,1,'single zebra beyond the corner near the projecting house')
 assert.equal(short[0].b,2.5,'keep the crossing within the width of the straight lane')
 const arm=laid.filter(q=>q.a===1.6&&hypot(q.x+494,q.z+678)<9)
 console.log(`  ${laid.length} crossings and stop lines, ${double.length} on another one, south-east arm of the roundabout: ${arm.map(q=>[round(q.x),round(q.z)])}`)
 assert(laid.length>100);assert.deepEqual(double,[]);assert.equal(arm.length,1)
}
// The trial surfaces beside Alije Izetbegovica are gone, the survey shows a footway and a lawn.
{
 const left=[];state.scene.traverse(o=>{
  if(!o.isMesh||!/^Ploha|^Parking/.test(o.name))return
  const p=o.geometry.attributes.position;let n=0;for(let i=0;i<p.count;i++){const l=locate(p.getX(i),p.getZ(i));if(l.distance<14&&l.offset<-3&&l.metres>945&&l.metres<1000)n++}
  if(n)left.push(o.name)
 })
 assert.deepEqual(left,[],'trial surfaces are still there')
}
console.log('ok')
