// Offline deterministic seated characters.
import {writeFileSync,mkdirSync} from 'node:fs'
import {people,build} from './people-templates.mjs'
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {createCanvas,loadImage} from '@napi-rs/canvas'

// Bake the rig locally, then share one indexed mesh and one atlas across
// all seats for each design. No rig, raw motions or unused assets in the game.
const V=(...a)=>new T.Vector3(...a)
const encode=a=>Buffer.from(a.buffer).toString('base64')
async function sit(b,i){
 const meta=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)))
 const loader=new GLTFLoader()
 loader.register(()=>({name:'parish',loadTexture(index){
  const map=new T.Texture();map.name=String(index);return Promise.resolve(map)
 }}))
 const {scene,animations}=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')
 const mixer=new T.AnimationMixer(scene)
 mixer.clipAction(animations[0]).play()
 mixer.setTime(i*.193+.08)
 scene.updateMatrixWorld(true)
 const bone=n=>scene.getObjectByName(n),point=n=>bone(n).getWorldPosition(V())
 const hips=point('Hips')
 function turn(name,q){
  const o=bone(name),p=o.parent.getWorldQuaternion(new T.Quaternion())
  o.quaternion.premultiply(p.clone().invert().multiply(q).multiply(p))
  o.updateMatrixWorld(true)
 }
 const rotate=(n,a)=>turn(n,new T.Quaternion().setFromAxisAngle(V(1,0,0),a))
 const bow=[.12,-.245,-.33,.26,-.26,.2,-.22,-.13][i]
 rotate('Spine',.18+Math.max(0,bow)*.24);rotate('Spine1',.08)
 rotate('Neck',bow*.56);rotate('Head',bow*.59)
 function aim(a,b,p){
  const root=point(a)
  turn(a,new T.Quaternion().setFromUnitVectors(point(b).sub(root).normalize(),p.clone().sub(root).normalize()))
 }
 for(const side of [-1,1]){
  const prefix=side>0?'Left':'Right'
  const arm=prefix+'Arm',elbow=prefix+'ForeArm',hand=prefix+'Hand'
  const praying=i===0||i===3||i===5
  const target=hips.clone().add(V(side*(praying?.042:.116),praying?.285:.135,praying?.322:.285))
  const p=point(arm),ax=target.clone().sub(p),a=p.distanceTo(point(elbow)),d=point(elbow).distanceTo(point(hand))
  const len=Math.min(ax.length(),a+d-.001)
  ax.normalize()
  const l=(len*len+a*a-d*d)/(2*len)
  const pole=V(side*.26,-1,-.16)
  pole.addScaledVector(ax,-ax.dot(pole)).normalize()
  aim(arm,elbow,p.addScaledVector(ax,l).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-l*l))))
  aim(elbow,hand,target)
  aim(hand,prefix+'HandMiddle2',point(hand).add(V(-side*(praying?.019:.038),praying?.155:-.03,praying?.025:.135)))
  if(praying){
   // Face the palms inward by rolling each wrist about the middle finger.
   const axis=point(prefix+'HandMiddle2').sub(point(hand)).normalize()
   const plane=v=>v.addScaledVector(axis,-axis.dot(v)).normalize()
   const edge=plane(point(prefix+'HandIndex1').sub(point(prefix+'HandPinky1')))
   const desired=plane(V(0,0,-1))
   turn(hand,new T.Quaternion().setFromAxisAngle(axis,Math.atan2(axis.dot(edge.clone().cross(desired)),edge.dot(desired))))
  }
 }
 scene.updateMatrixWorld(true)
 const canvas=createCanvas(1024,1024),ctx=canvas.getContext('2d')
 ctx.fillStyle='#392f2c';ctx.fillRect(0,0,1024,1024)
 const parts=[]
 scene.traverse(o=>{if(o.isSkinnedMesh)parts.push(o)})
 const position=[],uv=[],index=[],tint=[]
 for(const o of parts){
  const material=o.material,name=material.name,g=o.geometry
  if(['Tongue','Teeth','Skin details','Oxford laces'].includes(name))continue
  let rect={Skin:[0,0,640],Mouth:[0,0,640],Hair:[640,0,384],Eyes:[640,384,128],Eyebrows:[768,384,128],
   Eyelashes:[896,384,128],Outfit:[0,640,384]}[name]
  const foot=!rect
  if(!rect)rect=[912,912,4]
  const [x,y,s]=rect
  if(material.map&&!foot){
   const source=meta.images[meta.textures[+material.map.name].source]
   const view=meta.bufferViews[source.bufferView],start=28+b.readUInt32LE(12)+(view.byteOffset||0)
   const img=await loadImage(b.subarray(start,start+view.byteLength))
   ctx.clearRect(x,y,s,s);ctx.drawImage(img,x,y,s,s)
  }
  const map=new Map(),p=V(),tc=new T.Vector2()
  for(const old of g.index.array){
   if(!map.has(old)){
    map.set(old,position.length/3)
    o.getVertexPosition(old,p).applyMatrix4(o.matrixWorld)
    position.push(p.x-hips.x,p.y,p.z-hips.z)
    tc.fromBufferAttribute(g.attributes.uv,old)
    uv.push((x+.5+(s-1)*tc.x)/1024,(y+.5+(s-1)*tc.y)/1024)
    const ao=.74+.26*Math.min(1,Math.max(0,(p.y-.41)*4))
    tint.push(...material.color.toArray().map(v=>Math.round(255*Math.min(1,v*ao))))
   }
   index.push(map.get(old))
  }
 }
 if(position.length>=65535*3)throw Error('Seat index capacity exceeded')
 let floor=1,seat=1
 for(let j=1;j<position.length;j+=3){
  floor=Math.min(floor,position[j])
  if(Math.abs(position[j+1])<.107&&Math.abs(position[j-1])<.098&&position[j]>hips.y-.188)seat=Math.min(seat,position[j])
 }
 if(!(seat>.32&&seat<.6))throw Error('Bad contact '+seat)
 for(let j=1;j<position.length;j+=3){
  const y=position[j]
  position[j]=y<seat?(y-floor)*.51/(seat-floor):y-seat+.51
 }
 console.log(i,'vertices',position.length/3,'seat',seat.toFixed(3))
 return {p:encode(Int16Array.from(position,x=>Math.round(x*18000))),u:encode(Uint16Array.from(uv,x=>Math.round(x*65535))),
  c:encode(Uint8Array.from(tint)),i:encode(Uint16Array.from(index)),atlas:canvas.toBuffer('image/webp',89).toString('base64')}
}
const result=[]
for(const [i,row] of people.entries())result.push(await sit(build(row,i),i))
mkdirSync('../Assets/Church',{recursive:true})
writeFileSync('../Assets/Church/congregation.json',JSON.stringify(result))
