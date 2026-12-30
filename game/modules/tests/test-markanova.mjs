// Node-only checks against the actual Blender export.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {prepareMarkanova,markanova} from './markanova.js'
import {pose} from './walk-route.js'
const asset=name=>readFileSync('../Assets/Street/'+name)
const load=name=>JSON.parse(asset(name+'.json'))
const D=load('world'),homes=load('homes-graded'),corridor=load('corridor-graded')
const raw=asset('mesh.bin'),scene=new T.Scene(),mats={},chunks=[]
function ground(x,z){
 const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v)
 const row=r=>D.grid[r][i]*(1-u+i)+D.grid[r][i+1]*(u-i)
 return row(j)*(1-v+j)+row(j+1)*(v-j)
}
let cursor=0
const saved=[]
for(const [key,n,type] of D.parts){
 const start=cursor;cursor+=n
 if(type||(!key.startsWith('stucco')&&!['blue','pink','ivory','white','cream','apricot','flat','metal','silver','vitrine','sand','wood','charcoal','tile','rust','workshop','trim','glass','road','path','stone','olderTile','orangeTile','joinery','firedBrick','bark','canopy','foliage'].includes(key)))continue
 const g=new T.BufferGeometry(),pos=new Float32Array(n*3)
 for(let j=0;j<n;j++)for(let m=0;m<3;m++)pos[j*3+m]=raw.readInt32LE((start+j)*16+m*4)/1000
 g.setAttribute('position',new T.BufferAttribute(pos,3))
 g.computeBoundingSphere()
 const s=g.boundingSphere
 if(s.center.x-s.radius> -449||s.center.x+s.radius< -522||s.center.z-s.radius> -794||s.center.z+s.radius< -855)continue
 mats[key]??=new T.MeshBasicMaterial()
 const m=new T.Mesh(g,mats[key])
 chunks.push([m,s])
 if(['road','path','millYellow','kiln'].includes(key))saved.push([pos,pos.slice()])
}



globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){},strokeRect(){}})})}
const ids=D.blocks.map(q=>q[1]),before=prepareMarkanova(D,homes,corridor)
assert.equal(prepareMarkanova(D),before)
assert.equal(before.idx.size,4);assert.deepEqual(ids,D.blocks.map(q=>q[1]))
const city={T,D,scene,ground,tex:{},mats,chunks},api=markanova(city)
assert(api.hidden>100)
const buildings=D.blocks.filter(([p])=>p.some(([x,z])=>Math.hypot(x+490,z+825)<62))
let clearance=Infinity
function clear(x,z){
 let dist=Infinity
 for(const [a,b,r] of D.circles)dist=Math.min(dist,Math.hypot(a-x,b-z)-r)
 for(const [points] of buildings){
  let inside=false
  for(let i=0,j=points.length-1;i<points.length;j=i++){
   const [a,b]=points[i],[u,v]=points[j],dx=u-a,dz=v-b
   const t=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
   dist=Math.min(dist,Math.hypot(x-a-t*dx,z-b-t*dz))
   if((b>z)!==(v>z)&&x<a+(u-a)*(z-b)/(v-b))inside=!inside
  }
  assert(!inside)
 }
 clearance=Math.min(clearance,dist)
 assert(dist>.515,x+','+z+' clearance '+dist)

}

for(const [name,x,z,yaw] of api.places){assert(name&&Number.isFinite(yaw));clear(x,z)}
for(let i=1318;i<=1450;i+=.1){
 const [x,z]=pose(i)
 clear(x,z)
}
for(const [p,old] of saved)assert.deepEqual(p,old)
let roadGap=Infinity
for(const key of [210,878,61]){
 const [,w,path]=D.roads[key]
 for(let j=1;j<path.length;j++){
  const [x,z]=path[j-1],[u,v]=path[j]
  for(let t=0;t<=50;t++){
   let a=x+(u-x)*t/50,b=z+(v-z)*t/50
   if(Math.hypot(a+488,b+829)>59)continue
   for(const i of before.idx){
    const pts=D.blocks[i][0]
    for(let k=0;k<pts.length;k++){
     const [l,r]=pts[k],[q,p]=pts[(k+1)%pts.length],dx=q-l,dz=p-r
     let f=Math.min(1,Math.max(0,((a-l)*dx+(b-r)*dz)/(dx*dx+dz*dz)))
     roadGap=Math.min(roadGap,Math.hypot(l+f*dx-a,r+f*dz-b)-w/2)
    }
   }
  }
 }
}
assert(roadGap>2.44,roadGap+' road clearance')
console.log({roadGap})
let count=0
for(const m of scene.children.at(-1).children){
 for(const attr of Object.values(m.geometry.attributes))assert(attr.array.every(Number.isFinite))
 if(m.instanceMatrix){assert(m.instanceMatrix.array.every(Number.isFinite));count+=m.count}
}
api.tick(-488,-855,1)
assert(scene.children.at(-1).visible)
api.tick(0,0,0)
assert(!scene.children.at(-1).visible)
console.log({hidden:api.hidden,count,clearance})
