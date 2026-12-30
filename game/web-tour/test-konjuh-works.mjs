// node web-tour/test-konjuh-works.mjs
// Rebuild the relevant base meshes from the pinned landing page. No browser,
// network, terrain export or retained test fixtures are required.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {runInNewContext} from 'node:vm'
import {fileURLToPath} from 'node:url'
import * as T from 'three'
import {OBB} from 'three/addons/math/OBB.js'
import {buildSync} from 'esbuild'

const at=name=>new URL(name,import.meta.url)
const bytes=buildSync({entryPoints:[fileURLToPath(at('konjuh-works.js'))],bundle:true,write:false,format:'esm',minify:true}).outputFiles[0].contents
const {konjuhWorks}=await import('data:text/javascript;base64,'+Buffer.from(bytes).toString('base64'))
const files=at('../../Deliverables/Files/tour/')
const html=readFileSync(new URL('city.html',files),'utf8')
const pins=JSON.parse(html.match(/window\.WORLD=(.*?)<\/script>/)[1]).files
const pack=name=>gunzipSync(readFileSync(new URL(pins[name].url,files)))
const D=JSON.parse(gunzipSync(Buffer.from(JSON.parse(pack('core')).data,'base64')))
function ground(x,z){
 const u=x/20+210,v=z/20+210,i=u|0,j=v|0,a=u-i,b=v-j
 const row=k=>D.grid[k][i]*(1-a)+D.grid[k][i+1]*a
 return row(j)*(1-b)+row(j+1)*b
}
const packed=pack('geo')
const unpack=runInNewContext(readFileSync(at('unpack.js'),'utf8')+'\nunpackTerrain')
const raw=new Int32Array(unpack(packed.buffer.slice(packed.byteOffset,packed.byteOffset+packed.byteLength)))
const site=new T.Scene(),finish=new T.MeshStandardMaterial({color:0xb6afaa})
const chunks=[],halls=[],keys=new Set(['kilnLight','soot','cement','plantGlass','dust','metal','stone','flat','silver','kiln'])
let start=0
for(const [name,count,type] of D.parts){
 const offset=start;start+=count
 if(type||!count)continue
 const x=raw[4*offset]/1000,z=raw[4*offset+2]/1000
 if(Math.abs(x+397)>170||Math.abs(z+400)>184)continue
 const pos=new Float32Array(count*3)
 for(let i=0;i<count;i++)for(let j=0;j<3;j++)pos[i*3+j]=raw[(offset+i)*4+j]/1000
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(pos,3));g.computeBoundingSphere()
 const m=new T.Mesh(g,finish)
 m.userData.south=false;m.name=name;site.add(m);chunks.push(m)
}
assert.equal(start*4,raw.length)
for(const id of [704,705,706,707,708,712,719,721]){
 const roof=new T.Mesh(new T.BoxGeometry(),finish),detail=new T.Group()
 const window=new T.Mesh(new T.BoxGeometry(),finish)
 detail.add(window);window.layers.enable(2)
 roof.name='Konjuh · krov '+(944706000+id)
 detail.name='Konjuh · hala '+(944706000+id)
 site.add(roof,detail);halls.push({id,roof,window})
}
const before=finish.color.clone()
const update=konjuhWorks(T,site,ground),root=site.children.at(-1)
assert.equal(konjuhWorks(T,site,ground),update)
assert.equal(root.visible,false)
for(const mesh of root.children){
 assert(mesh.instanceMatrix.array.every(Number.isFinite)&&mesh.instanceColor.array.every(Number.isFinite))
 assert(Number.isFinite(mesh.boundingSphere.radius)&&mesh.boundingSphere.radius>0)
}
const hidden=()=>chunks.filter(m=>!m.layers.mask)
update(0)
const original=hidden()
assert.equal(original.length,62)
assert.equal(original.filter(m=>m.name==='plantGlass').length,8)
assert(original.every(m=>keys.has(m.name)),'Shared roads, trees and terrain must remain visible')
const find=s=>root.getObjectByName('Konjuh · '+s)
const readState=()=>root.children.map(m=>m.visible?m.count:0)
const snapshots=[]
for(let i=0;i<=200;i++){
 update(i/200);site.updateMatrixWorld()
 snapshots.push(readState())
 for(const {id,roof,window} of halls){
  const works=find('montaža hale '+(944706000+id))
  assert.equal(Boolean(roof.layers.mask),Boolean(window.layers.mask))
  assert(!(works.visible&&roof.layers.mask),'temporary and permanent roofs overlap')
  if(i>=40)assert(works.visible||roof.layers.mask,'a hall disappeared after construction started')
 }
 if(i===100){
  assert.equal(hidden().length,0)
  assert(find('spremnici piljevine').visible&&find('otprema namještaja').visible)
 }
 if(i===200){
  assert(!find('spremnici piljevine').visible&&!find('otprema namještaja').visible)
  assert(find('samoniklo raslinje').visible&&find('istrošen lim 944706704').visible)
 }
 for(const mesh of root.children)assert(mesh.count<=mesh.instanceMatrix.count&&mesh.matrixWorld.elements.every(Number.isFinite))
}
for(let i=200;i>=0;i--){update(i/200);assert.deepEqual(readState(),snapshots[i])}

// Measure assembled storehouses in the same survey axes as Konjuh.
// The old slabs exist in the base map. No live building may share a plot.
const depot=Array.from({length:8},(_,i)=>find('skladište '+(i+1)))
const pu=find('gradilište Policijske uprave')
const toYard=new T.Matrix4().makeRotationY(-.594).multiply(new T.Matrix4().makeTranslation(411.37,0,452.67))
function extent(mesh){
 const out=new T.Box3(),mat=new T.Matrix4()
 for(let j=0;j<mesh.count;j++){
  mesh.getMatrixAt(j,mat)
  const local=mat.premultiply(mesh.matrixWorld).premultiply(toYard)
  out.union(new T.Box3(new T.Vector3(-.5,-.5,-.5),new T.Vector3(.5,.5,.5)).applyMatrix4(local))
 }
 return out
}
function intersectsPlot(box,poly){
 const points=poly.map(([x,z])=>new T.Vector3(x,0,z).applyMatrix4(toYard))
 const rect=[box.min,box.max,{x:box.max.x,z:box.min.z},{x:box.min.x,z:box.max.z}]
 const axes=[[1,0],[0,1],...points.map((p,i)=>{
  const next=points[(i+1)%points.length]
  return [next.z-p.z,p.x-next.x]
 })]
 return axes.every(([x,z])=>{
  const dot=p=>x*p.x+z*p.z
  return Math.min(...points.map(dot))<Math.max(...rect.map(dot))&&Math.max(...points.map(dot))>Math.min(...rect.map(dot))
 })
}
function vacant(box){
 for(const [poly,id] of D.blocks){
  if(D.openSites.includes(id)||Math.abs(poly[0][0]+250)>550||Math.abs(poly[0][1]+130)>540)continue
  assert.ok(!intersectsPlot(box,poly),'Existing footprint conflict '+id)
 }
}
update(.5);site.updateMatrixWorld()
assert.equal(pu.visible,false)
assert.ok(depot.every(m=>m.visible&&m.count===m.instanceMatrix.count))
const plots=depot.map(extent)
for(const [j,box] of plots.entries()){
 vacant(box)
 for(const other of plots.slice(j+1))assert(!box.intersectsBox(other))
}
assert.ok(Math.max(...plots.map(p=>p.max.z))>540)
const sizes=depot.map(m=>m.count)
for(let i=760;i<=916;i++){
 update(i/1000)
 for(const [j,m] of depot.entries()){
  assert.ok(!m.visible||m.count<=sizes[j],'demolition must not rebuild a removed bay')
  sizes[j]=m.visible?m.count:0
 }
}
assert.ok(sizes.every(n=>!n))
assert.ok(!find('uklanjanje i odvoz šuta').visible)
assert.ok(pu.visible&&pu.count===1)
for(let i=917;i<=1000;i++){
 const n=pu.count
 update(i/1000)
 assert.ok(pu.visible&&pu.count>=n)
}
assert.equal(pu.count,pu.instanceMatrix.count)
vacant(extent(pu))
const scoop=find('uklanjanje krova')
update(.824)
assert.ok(scoop.visible)
const point=scoop.position.clone()
update(.89)
assert.ok(scoop.visible&&scoop.position.distanceTo(point)>75)

// Test the actual swept truck footprint against both rows of stock, the
// hall frontage and all three anchor bases. Include wheel and bumper width.
const truck=find('otprema namještaja'),wheels=find('točkovi')
const bounds=new OBB(new T.Vector3(0,1.7,0),new T.Vector3(1.31,1.7,4.42))
const obstacles=[]
for(const a of [0,2.094,4.189]){
 const x=-411.37+9.6*Math.cos(a),z=-452.67-9.6*Math.sin(a)
 obstacles.push(new T.Sphere(new T.Vector3(x,ground(x,z)+.3,z),.6))
}
const wall=new OBB(new T.Vector3(-421.7225,ground(-421.7225,-423.2925)+4,-423.2925),
 new T.Vector3(10.88,5,82.65),new T.Matrix3().setFromMatrix4(new T.Matrix4().makeRotationY(.5898)))
let samples=0
for(let j=0;j<=500;j++){
 update(.372+.38*j/500);root.updateMatrixWorld(true)
 assert(truck.visible&&wheels.visible&&truck.matrixWorld.equals(wheels.matrixWorld))
 const swept=bounds.clone().applyMatrix4(truck.matrixWorld)
 assert(!swept.intersectsOBB(wall),'truck intersects hall 704')
 for(const base of obstacles)assert(!swept.intersectsSphere(base),'truck intersects an anchor')
 for(const stack of [find('sortirana građa'),find('preostala građa')]){
  const matrix=new T.Matrix4()
  for(let k=0;k<stack.count;k++){
   stack.getMatrixAt(k,matrix)
   const load=new OBB(new T.Vector3(),new T.Vector3(.5,.5,.5)).applyMatrix4(matrix.premultiply(stack.matrixWorld))
   assert(!swept.intersectsOBB(load),'truck intersects stock')
  }
 }
 samples++
}
update(0);update(null)
assert.equal(root.visible,false)
assert.equal(hidden().length,0)
assert(finish.color.equals(before))
assert(halls.every(({roof,window})=>roof.layers.mask===1&&window.layers.mask===5))
console.log('PASS | 8 halls, 8 dismantled storehouses, PU construction, 62 shell meshes, 201 reversible steps,',samples,'truck clearance checks, present scene restored')
