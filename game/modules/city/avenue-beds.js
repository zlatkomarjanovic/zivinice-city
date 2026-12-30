import {cutStone,masonry} from './engine/masonry.js'
import {trees as north} from './alije-2-data.js'
import {trees as south} from './alije-3-data.js'
import {point} from './alije-data.js'
import {WALK_LIFT} from './alije-roads.js'
export const beds=[
 ...north.filter(t=>t.kind==='plane').map(t=>({...point(t.metres,t.offset),round:t.ring,h:t.height})),
 ...south.filter(t=>t.kind==='plane'&&Math.abs(t.off)<8).map(t=>({...point(t.m,t.off),round:false,h:t.h}))
]
export function avenueBeds({T,scene,ground,reduced}){
 const root=new T.Group(),m=new T.Object3D()
 root.userData.live=true
 root.name='Platani · kameni rub i zaštita'
 const stone=masonry(T,0xada89a,reduced)
 const iron=new T.MeshStandardMaterial({color:0x464842,metalness:.52,roughness:.48})
 function batch(geom,mat,list){
  const mesh=new T.InstancedMesh(geom,mat,list.length)
  list.forEach(([x,y,z,yaw],i)=>{
   m.position.set(x,y,z)
   m.rotation.set(0,yaw,0)
   m.updateMatrix()
   mesh.setMatrixAt(i,m.matrix)
  })
  mesh.computeBoundingSphere()
  mesh.receiveShadow=mesh.castShadow=true
  root.add(mesh)
 }
 const row=[],posts=[],hoops=[]
 for(const {x,z,round,yaw} of beds){
  const y=ground(x,z)+WALK_LIFT
  if(round)for(let j=0;j<20;j++)row.push([x,y,z,j*Math.PI/10+yaw])
  const h=y+(round?.12:.012)
  for(let j=0;j<6;j++){
   const a=yaw+j*Math.PI/3
   posts.push([x+.49*Math.cos(a),h+.3,z+.49*Math.sin(a),-a])
  }
  for(const k of [.13,.58])hoops.push([x,h+k,z,0])
 }
 // Closed wedges replace the inside-out lathe, with joints between blocks.
 const a=Math.PI/10-.006
 const edge=cutStone(T,a*.851,.34,.262,a,!reduced)
 batch(edge,stone,row)
 batch(new T.CylinderGeometry(.019,.024,.65,8),iron,posts)
 batch(new T.TorusGeometry(.49,.019,6,32).rotateX(Math.PI/2),iron,hoops)
 scene.add(root)
 return root
}
