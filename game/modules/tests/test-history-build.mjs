import * as T from 'three'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {historicalBuild} from './history-build.js'
import {basinView} from './history-basin.js'
import {historySites} from './history-sites.js'
import {storyTime} from './history-view.js'
import {caps,street} from './mosque-body.js'

const scene=new T.Scene(),matrix=new T.Matrix4(),v=new T.Vector3()
const uniforms={zsPeriod:{value:new T.Vector4()},zsDatum:{value:0},
 zsMore:{value:[new T.Vector4(),new T.Vector4(),new T.Vector4()]},zsYaw:{value:new T.Vector3()}}
const grade=(x,z)=>3+.001*x+.002*z
const down=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0))
const count=g=>g.children.reduce((n,m)=>n+(m.isInstancedMesh?m.count:m.geometry.drawRange.count/3),0)
for(const site of historySites){
 assert.equal(storyTime(site,2026),null)
 const midday=storyTime(site,site.from)
 assert(midday>=830&&midday<850)
 const b=historicalBuild({T,scene,site,ground:grade,uniforms})
 if(site.id==='grad'){assert.equal(b,null);continue}
 const {root,bounds,span}=b
 if(site.id==='dzamija')assert.equal(bounds.length,5)
 else assert(bounds.length>0&&bounds.length<=4)
 const [start,end]=span
 const rows=new Map(),total=new Set()
 b.set(start)
 // Sample edges as well as centres of the angled masks before building.
 // Uncovered corners would show straight through to the live lawn.
 const apron=root.children.find(m=>!m.isInstancedMesh)
 assert(apron?.visible,site.id+' missing working surface')
 function covered(x,z){
  const y=grade(x,z)
  down.ray.origin.set(x,y+.44,z)
  const hits=down.intersectObject(apron,false)
  assert(hits.some(hit=>{
   const type=apron.geometry.attributes.finishId.getX(hit.face.a)
   return (type===5||type===8||type===9)&&hit.point.y>y+.027
  }),site.id+' uncovered surface '+x.toFixed(2)+', '+z.toFixed(2))
 }
 for(const [x,z,w,d,a] of bounds){
  for(const u of [-.999,-.66,0,.66,.999])for(const v of [-.999,-.66,0,.66,.999]){
   covered(x+Math.cos(a)*u*w+Math.sin(a)*v*d,z-Math.sin(a)*u*w+Math.cos(a)*v*d)
  }
 }
 const hidden=site.id==='dzamija'?new T.Group():null
 if(hidden){hidden.name='Islamski centar · prednja kupola';scene.add(hidden)}
 for(const m of root.children){
  assert(m.material.depthWrite&&!m.material.transparent)
  if(m.isInstancedMesh){
   for(let j=0;j<m.instanceMatrix.count;j++){
    m.getMatrixAt(j,matrix)
    assert(matrix.determinant()>0&&matrix.elements.every(Number.isFinite),site.id+' malformed part')
   }
   rows.set(m,m.instanceMatrix.array.slice())
  }else{
   const a=m.geometry.attributes.position.array
   assert(a.every(Number.isFinite))
   rows.set(m,a.slice())
  }
 }
 for(let j=0,k=0;j<100;j++){
  b.set(start+(end-start)*j/100)
  assert(root.visible)
  assert.deepEqual(uniforms.zsPeriod.value.toArray(),bounds[0].slice(0,4))
  assert.equal(uniforms.zsDatum.value,bounds[0][4])
  const n=count(root)
  assert(n>=k,site.id+' lost components')
  total.add(n);k=n
 }
 assert(total.size>10,site.id+' too few distinct stages')
 if(hidden){
  assert(!hidden.visible)
  function top(year){
   b.set(year)
   let y=-Infinity
   for(const m of root.children)if(m.isInstancedMesh)for(let j=0;j<m.count;j++){
    m.getMatrixAt(j,matrix)
    y=Math.max(y,v.set(0,.5,0).applyMatrix4(matrix).y)
   }
   return y
  }
  const at=t=>start+(end-start)*t
  const datum=grade(site.x,site.z)
  assert(top(start)-datum<1.7)
  assert(top(at(.6))-datum>20)
  assert(top(at(.999))-datum>49)
  const a=street+Math.PI/4,c=Math.cos(a),s=Math.sin(a)
  const finials=[]
  for(const m of root.children)if(m.isInstancedMesh&&m.geometry.type==='CylinderGeometry'){
   for(let i=0;i<m.count;i++){
    m.getMatrixAt(i,matrix)
    if(Math.abs(matrix.elements[5]-.759)>.0001)continue
    const [x,y,z]=matrix.elements.slice(12,15)
    finials.push([c*(x-site.x)-s*(z-site.z),s*(x-site.x)+c*(z-site.z),y-datum])
   }
  }
  assert.equal(finials.length,7)
  assert.equal(finials.filter(p=>p[1]<-12).length,3)
  for(const [u,v,h,r] of caps){
   assert(finials.some(([a,b,y])=>Math.hypot(a-u,b-v,y-(h+1.42*r*.86+.337))<.002))
  }
  b.set(at(.943))
  const world=(u,y,v)=>new T.Vector3(site.x+c*u+s*v,datum+y,site.z-s*u+c*v)
  const approach=new T.Raycaster(new T.Vector3(),new T.Vector3(s,0,c))
  // Check actual step heights underfoot, not the boxes' nominal lengths.
  root.updateMatrixWorld(true)
  for(let j=0;j<21;j++){
   const z=-25.14+.32*j
   for(const x of [2.35,j<10?7.43:4.463]){
    down.ray.origin.copy(world(x,4.4,z))
    const hit=down.intersectObjects(root.children.filter(m=>m.visible),false)[0]
    assert(hit&&Math.abs(hit.point.y-datum-(.29+.18*j))<.015,'portico step '+j)
   }
  }
  for(const u of [-6,-3.032,-1.516,0,1.516,3.032,6]){
   const X=u+.164
   approach.ray.origin.copy(world(X,8.36,-29))
   const front=approach.intersectObject(apron,false)[0]
   assert(front&&Math.abs(front.distance-(8.45+.0345*X*X))<.04,'glazing bow '+X)
   assert.equal(apron.geometry.attributes.finishId.getX(front.face.a),1)
   down.ray.origin.copy(world(X,11.17,-20.19+.0345*X*X))
   const zinc=down.intersectObject(apron,false)[0]
   assert(zinc&&Math.abs(zinc.point.y-datum-10.634)<.005,'missing portico sheet '+X)
   assert.equal(apron.geometry.attributes.finishId.getX(zinc.face.a),7)
  }
  b.set(start)
  for(const u of [-12,-8,-5,0,5,8,12])for(const v of [-16.3,-11.7,-4.4]){
   covered(site.x+c*u+s*v,site.z-s*u+c*v)
  }
 }
 b.set(start)
 for(const [m,row] of rows)assert.deepEqual(m.isInstancedMesh?m.instanceMatrix.array:m.geometry.attributes.position.array,row)
 b.set(end)
 if(site.id==='mjesovita'){
  assert(root.visible&&uniforms.zsPeriod.value.lengthSq()>0)
  const before=count(root)
  b.set(2000);assert.equal(count(root),before)
  // Only the permanent architecture batch may be visible. All scaffold
  // and pallet batches must have been struck during the 1977-2006 pause.
  const boxes=root.children.filter(m=>m.isInstancedMesh&&m.visible&&m.geometry.type==='BoxGeometry')
  assert.equal(boxes.length,1,'construction equipment left on a completed campus')
  b.set(2009);assert(count(root)>before)
  b.set(2010.748)
 }
 if(site.id==='bulevar'){
  assert(root.visible&&uniforms.zsPeriod.value.z<5,'late boulevard must only hide the fountains')
  assert.equal(root.children.filter(m=>m.visible).length,1)
  b.set(1992);assert.ok(uniforms.zsPeriod.value.z>60)
  b.set(2019);assert.ok(uniforms.zsPeriod.value.z<5)
  b.set(2020)
 }
 if(hidden){assert(hidden.visible);scene.remove(hidden)}
 assert(!root.visible&&!uniforms.zsPeriod.value.lengthSq())
 b.set(start+.625*(end-start))
 b.dispose()
 assert(!uniforms.zsPeriod.value.lengthSq()&&uniforms.zsMore.value.every(x=>x.lengthSq()===0)&&scene.children.length===0)
 console.log(site.id,total.size,'distinct geometry states in 100 samples')
}

const D=JSON.parse(readFileSync(new URL('../Assets/Street/world.json',import.meta.url)))
const city=basinView(T,D),counts=[]
const renderer={autoClear:true,render(layer){
 const meshes=layer.children.filter(m=>m.isInstancedMesh)
 for(const m of meshes)assert(m.instanceMatrix.array.every(Number.isFinite))
 counts.push(meshes.reduce((n,m)=>n+m.count,0))
}}
for(const year of [1533,1764,1948,1949,1533])city.draw(renderer,null,year,1)
city.dispose()
assert(counts[0]===counts.at(-1)&&counts[1]>counts[0]&&counts[2]>counts[1]&&counts[3]>counts[2])
console.log('Historical settlements',counts)
