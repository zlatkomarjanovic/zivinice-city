import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {setRelief} from './relief.js'
import {oskova} from './mobility.js'
import {historySites} from './history-sites.js'
import {futurePlans} from './history-plans.js'
const load=file=>JSON.parse(readFileSync(new URL('../Assets/Street/'+file+'.json',import.meta.url)))
const D=load('world'),scene=new T.Scene()
setRelief(load('relief'))
const ground=(x,z)=>{
  const u=x/20+210,v=z/20+210,i=u|0,j=v|0,a=u-i,b=v-j,g=D.grid
  return oskova(x,z)+(g[j][i]*(1-a)+g[j][i+1]*a)*(1-b)+(g[j+1][i]*(1-a)+g[j+1][i+1]*a)*b
}
const segments=[]
for(const [kind,w,p,name] of D.roads)if(kind==='road'||kind==='river')
  for(let i=1;i<p.length;i++){
    const [x,z]=p[i-1],[u,v]=p[i],a=u-x,b=v-z
    if(Math.min(x,u)<110&&Math.max(x,u)>-240&&Math.min(z,v)<540&&Math.max(z,v)>-540)
      segments.push({x,z,a,b,w,name})
  }
const outside=(x,z)=>{
  for(const e of segments){
    const u=x-e.x,v=z-e.z,t=Math.max(0,Math.min(1,(u*e.a+v*e.b)/(e.a**2+e.b**2||1)))
    if(Math.hypot(u-e.a*t,v-e.b*t)<e.w/2)throw Error([x,z,e.name,'road or river'])
  }
}
const blocks=D.blocks.filter(([p])=>p.some(([x,z])=>Math.abs(x+40)<140&&z>=-530&&z<=500))
const occupied=(x,z)=>blocks.find(([p])=>{
  let inside=false
  for(let i=0,j=p.length-1;i<p.length;j=i++){
    const [a,b]=p[i],[u,v]=p[j]
    if((b>z)!==(v>z)&&x<(u-a)*(z-b)/(v-b)+a)inside=!inside
  }
  return inside
})
for(const site of historySites){
  const plan=futurePlans({T,D,site,ground,scene})
  if(site.id!=='grad'){assert.equal(plan,null);continue}
  assert.ok([...plan.eye,...plan.focus].every(Number.isFinite))
  assert.equal(scene.children.length,1)
  const root=scene.children[0]
  plan.set(0)
  assert.equal(root.visible,false)
  plan.set(.2)
  assert(root.visible&&root.children.some(m=>!m.visible)&&root.children.some(m=>m.visible))
  plan.set(1)
  const shapes=new Set(),mat=new T.Matrix4(),point=new T.Vector3()
  let releases=0
  for(const mesh of root.children){
    assert(mesh.visible&&mesh.material.opacity===1&&mesh.material.depthWrite&&mesh.count===mesh.instanceMatrix.count)
    shapes.add(mesh.geometry)
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,mat)
      assert.ok(mat.elements.every(Number.isFinite)&&mat.determinant()>0)
      for(const x of [-.5,0,.5])for(const z of [-.5,0,.5]){
        point.set(x,0,z).applyMatrix4(mat)
        outside(point.x,point.z)
        assert.equal(occupied(point.x,point.z)?.[1],undefined,mesh.name+' intersects building '+point.toArray())
        if(mesh.name.includes(' / 0 / ')){
          point.set(x,-.5,z).applyMatrix4(mat)
          assert(point.y<=ground(point.x,point.z),'floating foundation '+mesh.name)
          point.set(x,.5,z).applyMatrix4(mat)
          assert(point.y>ground(point.x,point.z),'buried foundation '+mesh.name)
        }
      }
    }
    mesh.material.addEventListener('dispose',()=>releases++)
    mesh.addEventListener('dispose',()=>releases++)
  }
  for(const shape of shapes)shape.addEventListener('dispose',()=>releases++)
  plan.dispose()
  plan.dispose()
  assert.equal(scene.children.length,0)
  assert.equal(releases,2*root.children.length+shapes.size)
  console.log(site.id,root.children.length,'batches,',root.children.reduce((n,m)=>n+m.count,0),'instances')
}
