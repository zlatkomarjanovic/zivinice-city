import assert from 'node:assert/strict'
import * as T from 'three'
import {historySites} from './history-sites.js'
import {historicalBuild} from './history-build.js'

const scene=new T.Scene(),M=new T.Matrix4(),ink=new T.Color(),v=new T.Vector3()
const floor=(x,z)=>8+x*.001-z*.002
function pose(crew){
 return crew.map(m=>Array.from(m.instanceMatrix.array.subarray(0,m.count*16)))
}
for(const site of historySites){
 const b=historicalBuild({T,site,scene,ground:floor})
 if(!b)continue
 const [start,end]=b.span,year=t=>start+(end-start)*t
 const crew=()=>b.root.children.filter(m=>m.name.startsWith('Gradilište · '))
 b.set(start-.03,100)
 assert(!b.moving&&!crew().length)
 b.prepare()
 const ready=crew().map(m=>m.instanceColor)
 assert.equal(ready.filter(Boolean).length,3)
 assert.ok(crew().every(m=>m.count===0))
 b.set(year(.33),10)
 assert.ok(crew().every((m,i)=>ready[i]===m.instanceColor))
 const workers=crew()
 assert.equal(workers.length,4)
 let peak=0,active=0,high=0
 const seen=new Set(),meshEvents=[],disposals=[]
 for(const [j,m] of workers.entries()){
  m.addEventListener('dispose',()=>meshEvents.push(j))
  m.geometry.addEventListener('dispose',()=>disposals.push(j))
 }
 for(let i=0;i<100;i++){
  b.set(year(i/100),143*i)
  const [box,oval,tube,contact]=workers
  if(!b.moving){assert(workers.every(m=>!m.visible&&m.count===0));continue}
  active++
  let helmets=0
  for(let k=0;k<tube.count;k++){
   tube.getColorAt(k,ink)
   if(![0xffba24,0xf4efd8].includes(ink.getHex()))continue
   helmets++
   tube.getMatrixAt(k,M)
   const head=v.setFromMatrixPosition(M).clone()
   let aboveFoot=false
   for(let leg=0;leg<contact.count;leg++){
    contact.getMatrixAt(leg,M)
    v.setFromMatrixPosition(M)
    const height=head.y-v.y
    if(height>1.05&&height<1.86&&Math.hypot(head.x-v.x,head.z-v.z)<.87)aboveFoot=true
   }
   assert(aboveFoot,site.id+' helmet missing grounded feet')
  }
  assert(helmets>=1&&helmets<=16)
  assert(contact.count>=helmets*2&&contact.count<=helmets*3)
  assert(oval.count>=11*helmets)
  assert(tube.count>0&&box.count>0&&contact.count>0)
  assert.equal(workers.length,crew().length)
  for(const m of workers){
   assert(m.count<=m.instanceMatrix.count&&m.visible)
   for(let k=0;k<m.count;k++){
    m.getMatrixAt(k,M)
    assert(M.elements.every(Number.isFinite)&&M.determinant()>0)
    const [x,y,z]=M.elements.slice(12,15)
    const h=y-floor(x,z)
    assert(h>-.02&&h<39,site.id+' height '+h)
    if(m===contact)high=Math.max(high,h)
    if(m===box)seen.add(m.instanceColor.getX(k))
   }
  }
  peak=Math.max(peak,contact.count)
 }
 assert(active>=85&&seen.size>3&&peak<=48,site.id+' active '+active)
 b.set(year(.45),5000)
 assert(b.moving)
 const before=pose(workers)
 b.set(year(.45),5007)
 assert.deepEqual(before,pose(workers))
 b.set(year(.45),5800)
 assert.notDeepEqual(before,pose(workers))
 b.set(year(.8),5000)
 assert.notDeepEqual(before,pose(workers))
 b.set(year(.45),5000)
 assert.deepEqual(before,pose(workers))
 if(site.id==='dzamija')assert(high>7.8)
 b.set(start-.01,5400)
 assert(!b.moving&&workers.every(m=>!m.visible&&m.count===0))
 b.set(year(.45),5500)
 b.set(end,5600)
 if(site.id==='mjesovita'){
  assert(!b.moving&&b.root.visible)
  b.set(2008,5800);assert(b.moving)
  b.set(2010.748,5900)
 }
 if(site.id==='bulevar'){
  assert(!b.moving&&workers.every(m=>!m.visible&&m.count===0))
  b.set(2020,5900)
 }
 assert(!b.moving&&!b.root.visible)
 b.dispose();b.dispose()
 assert.equal(meshEvents.length,4);assert.equal(disposals.length,4)
 assert.equal(scene.children.length,0)
 console.log(site.id,active,'active samples, highest foot point',high.toFixed(2),'m')
}
