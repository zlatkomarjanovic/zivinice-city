import assert from 'node:assert/strict'
import {inventory} from './car-inventory.mjs'
import {SPECS} from './car-specs.js'
import * as T from 'three'
import {e46,streetCar} from './player-car.js'
import {m4,heroLook} from './m4.js'
import {useKit} from './car-kit.js'

const wheels=['Front left','Front right','Rear left','Rear right']
function suspension({root,pose}){
 const at=wheels.map(n=>root.getObjectByName(n))
 const level=at.map(p=>p.position.y)
 const turns=[1,2,3,4],drop=[.02,-.01,.01,-.04]
 pose({heave:-.03,drop,turns,steer:-.2,wheelsAt:.28})
 for(const [i,p] of at.entries()){
  assert.equal(p.position.y,level[i]+drop[i])
  assert.equal(p.children[0].rotation.x,turns[i])
  assert.notEqual(p.children[1].rotation.x,turns[i])
 }
 assert(at[1].rotation.y<at[0].rotation.y&&at[0].rotation.y<0)
 assert.equal(root.children[0].position.y,-.03)
 pose({drop,wheelAngle:.6,wheelAngleR:.22})
 assert.equal(at[3].children[0].rotation.x,.22)
 pose({})
 assert.equal(root.children[0].position.y,0)
 assert.deepEqual(at.map(p=>p.position.y),level)
}
useKit(null)
suspension(m4())
const rows=await inventory()
assert.deepEqual(new Set(rows.map(r=>r.id)),new Set(Object.keys(SPECS)))
for(const r of rows){
 assert(r.title&&r.triangles>0&&Number.isInteger(r.triangles)&&r.trim>0&&r.clear>0&&r.wheels===4,r.id)
 if(r.fleetLOD){
  assert.equal(r.fleetLOD.length,5)
  assert(r.triangles>r.fleetLOD[0])
  for(let i=1;i<5;i++)assert(r.fleetLOD[i]<r.fleetLOD[i-1]&&r.fleetLOD[i]>0)
 }else assert.equal(r.doors,2)
}
const look=heroLook()
for(const [name,mat] of [['car_paint',look.paint],['car_head',look.headM],['car_reverse',look.revM],['car_tail',look.tailM]])
 assert.equal(look.own({name:name+'|#112233'}),mat,'coloured material variant')
for(const id of ['golf2','merc','scania','bus','punto','huracan','police']){
 const {root,pose}=streetCar(id,id,'',0x353638)
 const body=root.children[0].children[0],m=body.material[0]
 const {vertexShader,fragmentShader}=T.ShaderLib.physical
 const s={uniforms:{},vertexShader,fragmentShader}
 m.onBeforeCompile(s)
 const region=s.uniforms.reverseRegion.value
 assert(s.fragmentShader.includes('float clearLamp=')&&region.x>.25&&region.y>0)
 assert.equal(region.z,0)
 pose({gear:-1,braking:true});assert.equal(region.z,1)
 assert(m.userData.single.carState.value.z>=2,'braking still works while reversing')
 pose({gear:1});assert.equal(region.z,0)
 const g=body.geometry,p=g.attributes.position,h=g.attributes.hub,ix=g.index.array
 let hit=false
 for(let i=0;i<ix.length&&!hit;i+=3){
  if(h.getW(ix[i])!==5||p.getZ(ix[i])<.5)continue
  const triangle=[ix[i],ix[i+1],ix[i+2]].map(k=>new T.Vector3(p.getX(k),p.getY(k),0))
  hit=new T.Triangle(...triangle).containsPoint(region)
 }
 assert(hit,id+' reverse lamp has to be inside an actual rear lens')
}
for(const make of [m4,e46]){
 const car=make(),{root,pose}=car
 suspension(car)
 const mats=new Map()
 let projected=0
 root.traverse(o=>{
  if(!o.isMesh)return
  const g=o.geometry
  mats.set(o.material.name,o.material)
  if(o.material.transparent){
   assert(!o.castShadow&&o.material.side===T.DoubleSide&&o.material.forceSinglePass,'dark or one-sided cabin glass')
  }
  if(!/anthracite|carbon fibre/.test(o.material.name))return
  assert.equal(g.attributes.uv.count,g.attributes.position.count)
  assert(g.attributes.uv.array.every(Number.isFinite))
  assert(g.attributes.uv.array.some(n=>n>.1))
  if(g.userData.coachwork){
   const i=g.attributes.position.count-1,p=g.attributes.position,uv=g.attributes.uv
   assert(Math.abs(uv.getX(i)-p.getX(i)-.73*p.getY(i))<1e-5,'missing metallic flake coordinates on appended profiles')
  }
  projected++
 })
 assert(projected>0)
 const head=mats.get('head lamps'),stop=mats.get('tail lamps'),back=mats.get('reverse lamps')
 root.userData.night=0;pose({})
 const day=head.emissiveIntensity,rest=stop.emissiveIntensity
 assert.equal(back.emissiveIntensity,0)
 root.userData.night=1;pose({gear:-1})
 assert(head.emissiveIntensity>day&&stop.emissiveIntensity>rest&&back.emissiveIntensity>1)
 pose({braking:true})
 assert(stop.emissiveIntensity>3&&back.emissiveIntensity===0)
 for(const n of ['Driver hinge','Passenger hinge']){
  const leaf=root.getObjectByName(n)
  assert(leaf.children.some(m=>m.material.transparent&&!m.material.depthWrite))
  if(make===e46){
   const card=leaf.getObjectByName('E46 inner trim'),outer=leaf.children.find(o=>o.material.name.includes('anthracite'))
   const dir=new T.Vector3(n==='Driver hinge'?-1:1,0,0)
   for(const z of [-.35,0,.36]){
    const ray=new T.Raycaster(new T.Vector3(0,.68,z),dir)
    const x=ray.intersectObject(outer,false)[0].distance
    const reverse=new T.Raycaster(new T.Vector3(dir.x,.68,z),dir.clone().negate())
    const y=1-reverse.intersectObject(card,false)[0].distance
    assert(Math.abs(x-y)<.012,'detached door lining')
   }
  }
 }
 root.userData.toggleDoors()
 for(let i=0;i<10;i++)root.userData.animateDoors(.1,0)
 assert(root.getObjectByName('Driver hinge').rotation.y<-.9)
 for(let i=0;i<10;i++)root.userData.animateDoors(.1,4)
 assert.equal(Math.abs(root.getObjectByName('Driver hinge').rotation.y),0)
}
console.log('PASS',rows.length,'vehicle variants, fleet levels, doors, UVs, lights and suspension')
