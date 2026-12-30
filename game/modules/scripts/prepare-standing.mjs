// Adds a standing pose to the seated people of the nave. Run after prepare-parish.mjs:
// the same local rigs, the same order of vertices, so one mesh can rise and sit down.
import {readFileSync,writeFileSync} from 'node:fs'
import {people,build} from './people-templates.mjs'
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
const V=(...a)=>new T.Vector3(...a),file='../Assets/Church/congregation.json'
async function stand(b,i){
 const loader=new GLTFLoader()
 loader.register(()=>({name:'parish',loadTexture(){return Promise.resolve(new T.Texture())}}))
 const {scene}=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')
 const parts=[]
 scene.traverse(o=>{if(o.isSkinnedMesh)parts.push(o)})
 for(const o of parts)o.skeleton.pose()
 scene.updateMatrixWorld(true)
 const bone=n=>scene.getObjectByName(n),point=n=>bone(n).getWorldPosition(V()),hips=point('Hips')
 function turn(name,q){
  const o=bone(name),p=o.parent.getWorldQuaternion(new T.Quaternion())
  o.quaternion.premultiply(p.clone().invert().multiply(q).multiply(p));o.updateMatrixWorld(true)
 }
 const rotate=(n,a)=>turn(n,new T.Quaternion().setFromAxisAngle(V(1,0,0),a))
 function aim(a,c,p){const root=point(a);turn(a,new T.Quaternion().setFromUnitVectors(point(c).sub(root).normalize(),p.clone().sub(root).normalize()))}
 const praying=i===0||i===3||i===5
 rotate('Neck',praying?.13:.05);rotate('Head',praying?.16:.06)
 for(const side of [-1,1]){
  const prefix=side>0?'Left':'Right',arm=prefix+'Arm',elbow=prefix+'ForeArm',hand=prefix+'Hand'
  const target=hips.clone().add(V(side*(praying?.042:.1),praying?.3:.17,praying?.31:.27))
  const p=point(arm),ax=target.clone().sub(p),a=p.distanceTo(point(elbow)),d=point(elbow).distanceTo(point(hand)),len=Math.min(ax.length(),a+d-.001)
  ax.normalize()
  const l=(len*len+a*a-d*d)/(2*len),pole=V(side*.3,-1,-.2)
  pole.addScaledVector(ax,-ax.dot(pole)).normalize()
  aim(arm,elbow,p.addScaledVector(ax,l).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-l*l))))
  aim(elbow,hand,target)
  aim(hand,prefix+'HandMiddle2',point(hand).add(V(-side*(praying?.019:.038),praying?.155:-.01,praying?.025:.135)))
  if(praying){
   const axis=point(prefix+'HandMiddle2').sub(point(hand)).normalize(),plane=v=>v.addScaledVector(axis,-axis.dot(v)).normalize()
   const edge=plane(point(prefix+'HandIndex1').sub(point(prefix+'HandPinky1'))),desired=plane(V(0,0,-1))
   turn(hand,new T.Quaternion().setFromAxisAngle(axis,Math.atan2(axis.dot(edge.clone().cross(desired)),edge.dot(desired))))
  }
 }
 scene.updateMatrixWorld(true)
 const out=[],p=V()
 for(const o of parts){
  if(['Tongue','Teeth','Skin details','Oxford laces'].includes(o.material.name))continue
  const seen=new Set()
  for(const old of o.geometry.index.array){
   if(seen.has(old))continue
   seen.add(old);o.getVertexPosition(old,p).applyMatrix4(o.matrixWorld);out.push(p.x-hips.x,p.y,p.z-hips.z)
  }
 }
 let low=9;for(let j=1;j<out.length;j+=3)low=Math.min(low,out[j])
 for(let j=1;j<out.length;j+=3)out[j]-=low
 return out
}
const all=JSON.parse(readFileSync(file,'utf8'))
for(const [i,row] of people.entries()){
 const raw=all[i],pose=await stand(build(row,i),i),n=Buffer.from(raw.p,'base64').length/2
 if(pose.length!==n)throw Error('Figure '+i+' has '+n+' values, the rig '+pose.length)
 let top=0;for(let j=1;j<n;j+=3)top=Math.max(top,pose[j])
 if(!(top>1.45&&top<2))throw Error('Bad height '+top)
 raw.s=Buffer.from(Int16Array.from(pose,x=>Math.round(x*16000)).buffer).toString('base64')
 console.log(i,'height',top.toFixed(3),'vertices',n/3)
}
writeFileSync(file,JSON.stringify(all))
