import {animatePlant} from './canopy.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {addFixture,addPost} from './fixture-lights.js'

// Municipal lantern anchors, shared with Frontages.inl.
const anchors=[[79.7,-297.95],[60.34,-291.83],[46.71,-281.42],[22.17,-296.04],[10.58,-300.9]]
export function lanterns({T,scene,ground,pbr}){
 const matrix=new T.Matrix4(),point=new T.Vector3(),size=new T.Vector3()
 // Remove only box components of the old exported fixtures.
 scene.updateMatrixWorld(true)
 scene.traverse(o=>{
  if(!o.isInstancedMesh||o.geometry.attributes.position.count!==24)return
  for(let i=0;i<o.count;i++){
   o.getMatrixAt(i,matrix)
   matrix.premultiply(o.matrixWorld)
   point.setFromMatrixPosition(matrix);size.setFromMatrixScale(matrix)
   const {x,y,z}=point
   if(size.x>1.4||size.z>.43||size.y>3.3||!anchors.some(([a,b])=>{
    const r=Math.hypot(x-a,z-b),h=y-ground(a,b)
    return h>.07&&h<4.8&&r<(h>3.48?.91:.075)
   }))continue
   o.setMatrixAt(i,matrix.makeScale(.001,.001,.001).setPosition(o.worldToLocal(point)))
   o.instanceMatrix.needsUpdate=true
  }
 })
 const iron=[],brass=[],glass=[]
 function turn(list,profile,x=0,n=24){
  list.push(new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),n).rotateY(Math.PI/n).translate(x,0,0))
 }
 turn(iron,[[0,0],[.204,0],[.204,.065],[.193,.08],[.164,.08],[.16,.134],[.131,.176],[.114,.69],[.14,.72],[.14,.76],[.112,.78],[.08,.88],[.067,.92],[.046,3.48],[.076,3.56],[.065,3.76],[.082,3.81],[.035,3.91],[0,3.92]])
 for(let i=0;i<12;i++)iron.push(new T.CylinderGeometry(.012,.016,.51,8).translate(.12,.43,0).rotateY(i*Math.PI/6))
 for(const h of [.127,.737,.911,2.24,3.57,3.78]){
  const r=h<.8?.145:h<1?.085:h<3?.065:.079
  turn(brass,[[r-.015,h-.018],[r,h-.01],[r,h+.01],[r-.015,h+.018]])
 }
 iron.push(new T.CylinderGeometry(.032,.032,1.28,12).rotateZ(Math.PI/2).translate(0,3.63,0))
 for(const k of [-1,1]){
  const x=.604*k
  iron.push(new T.TubeGeometry(new T.CatmullRomCurve3([[0,3.18],[.17,3.39],[.44,3.49],[.53,3.56],[.47,3.62],[.423,3.564]].map(([a,h])=>new T.Vector3(a*k,h,0))),24,.016,8,false))
  turn(iron,[[0,3.53],[.048,3.53],[.049,3.74],[.163,3.819],[.169,3.85],[.119,3.874],[0,3.874]],x)
  turn(glass,[[.107,3.864],[.148,4.216]],x,8)
  turn(iron,[[0,4.199],[.194,4.199],[.195,4.225],[.159,4.252],[.085,4.326],[.032,4.353],[0,4.355]],x,8)
  for(let i=0;i<8;i++)iron.push(new T.CylinderGeometry(.009,.008,.36,6).rotateZ(-.116).translate(.129,4.04,0).rotateY((i+.5)*Math.PI/4).translate(x,0,0))
  turn(brass,[[.028,4.346],[.044,4.38],[.039,4.413],[0,4.48]],x)
  turn(brass,[[.166,3.819],[.17,3.833],[.167,3.841]],x)
 }
 const lens=new T.MeshStandardMaterial({color:0xe6dfcb,roughness:.34,emissive:0xffc67b,emissiveIntensity:0})
 lens.onBeforeRender=()=>{lens.emissiveIntensity=.035+4.5*(scene.userData.lightState?.[17]||0)}
 for(const [parts,m] of [[iron,pbr.get('metal_painted',{color:0x435650,roughness:.82,metalness:.26})],[brass,new T.MeshStandardMaterial({color:0xbc9257,metalness:.86,roughness:.34})],[glass,lens]]){
  const o=new T.InstancedMesh(mergeGeometries(parts),m,anchors.length)
  o.name='Monte fenjeri';o.castShadow=m!==lens;o.receiveShadow=true
  anchors.forEach(([x,z],i)=>{
   const y=ground(x,z)+.125
   o.setMatrixAt(i,matrix.makeRotationY(.35).setPosition(x,y,z))
   if(m===lens){addFixture(scene,{x,y:y+3.99,z},0xffce91,7.6,2.9);addPost(scene,{x,y:y+3.99,z})}
  })
  scene.add(o)
 }
}

export function boxwood(T,root,rows,time){
 let seed=871
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const core=new T.SphereGeometry(1,24,16),p=core.attributes.position
 function crown(x,y,z){
  const r=(1+.036*Math.sin(12*x+5*z)*Math.cos(15*y))/(x**4+y**4+z**4)**.25
  return [.54*x*r,.365+.383*y*r,.443*z*r]
 }
 for(let i=0;i<p.count;i++)p.setXYZ(i,...crown(p.getX(i),p.getY(i),p.getZ(i)))
 core.computeVertexNormals()
 const leaves=new T.BufferGeometry(),pos=[],rgb=[],idx=[]
 for(let i=0;i<1680;i++){
  const y=rand()*1.83-.83,a=rand()*6.283,r=Math.sqrt(1-y*y),u=Math.cos(a),v=Math.sin(a)
  const [x,h,z]=crown(u*r,y,v*r),j=pos.length/3,b=a+rand()*2-1,w=.019+rand()*.018
  const dx=Math.cos(b),dz=Math.sin(b),k=.035+rand()*.059,l=rand()*.09-.022
  const c=new T.Color().setHSL(.213+rand()*.059,.3+.29*rand(),.195+.128*rand())
  for(const [t,s,f] of [[-.18,0,0],[.47,-w,.009],[1,0,0],[.47,w,.009],[.5,0,.021]]){
   pos.push(x+t*k*dx-s*dz,h+l*t+f,z+t*k*dz+s*dx)
   const q=(.49+h*.68)*(.68+.44*t)
   rgb.push(c.r*q,c.g*q,c.b*q)
  }
  for(let n=0;n<4;n++)idx.push(j+n,j+(n+1)%4,j+4)
 }
 leaves.setAttribute('position',new T.Float32BufferAttribute(pos,3));leaves.setAttribute('color',new T.Float32BufferAttribute(rgb,3));leaves.setIndex(idx);leaves.computeVertexNormals()
 let fine
 for(const g of [core,leaves]){
  const o=new T.InstancedMesh(g,new T.MeshStandardMaterial({color:g===core?0x344929:0xffffff,vertexColors:g===leaves,roughness:.89,side:T.DoubleSide}),rows.length)
  rows.forEach(([x,y,z,a,s],i)=>o.setMatrixAt(i,new T.Matrix4().makeRotationY(a+i*Math.PI).scale(new T.Vector3(s,s*(.93+.12*rand()),s)).setPosition(x,y,z)))
  animatePlant(T,o,time,null,true)
  o.receiveShadow=true;o.castShadow=g===core;root.add(o);fine=o
 }
 return fine
}
