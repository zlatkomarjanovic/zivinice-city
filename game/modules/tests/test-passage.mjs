// Run from Source with node test-passage.mjs. No rendering or network needed.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {passage,passageHeadroom,preparePassage,upperStoreys} from './passage.js'
import {south} from './south.js'

const street=name=>readFileSync(new URL('../Assets/Street/'+name,import.meta.url))
const D=JSON.parse(street('world.json'))
const binary=street('mesh.bin')
const idx=D.blocks.findIndex(([,id])=>id===238953781)
const ring=D.blocks[idx][0],count=D.blocks.length
const info=preparePassage(D)
assert.ok(info)
assert.equal(D.blocks.length,count+1)
assert.equal(preparePassage(D),info)
assert.equal(upperStoreys(D,238953781),ring)
function area(p){
 return Math.abs(p.reduce((a,[x,z],j)=>a+x*p[(j+1)%p.length][1]-z*p[(j+1)%p.length][0],0)/2)
}
const removed=area(ring)-area(info.west)-area(info.east)
assert(removed>49&&removed<51)
const scene=new T.Scene(),mats={},chunks=[]
function ground(x,z){
 const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v)
 const row=r=>D.grid[r][i]*(1-u+i)+D.grid[r][i+1]*(u-i)
 return row(j)*(1-v+j)+row(j+1)*(v-j)
}
let offset=0
for(const [key,n,template] of D.parts){
 const start=offset
 offset+=n
 if(template||!['apricot','flat','metal','vitrine','sand','wood','road'].includes(key))continue
 const p=new Float32Array(3*n),g=new T.BufferGeometry()
 for(let i=0;i<n;i++)for(let j=0;j<3;j++)p[i*3+j]=binary.readInt32LE((start+i)*16+4*j)/1000
 g.setAttribute('position',new T.BufferAttribute(p,3))
 g.setAttribute('uv',new T.BufferAttribute(new Float32Array(n*2),2))
 g.setAttribute('color',new T.BufferAttribute(new Uint8Array(n*3).fill(127),3,true))
 g.computeVertexNormals();g.computeBoundingSphere()
 const s=g.boundingSphere
 if(Math.hypot(s.center.x-116.5,s.center.z+252.5)>s.radius+23)continue
 const material=mats[key]??=new T.MeshBasicMaterial({side:T.DoubleSide})
 const mesh=new T.Mesh(g,material)
 chunks.push([mesh,s])
 scene.add(mesh)
}
const city={scene,D,T,mats,chunks,ground}
const front=new T.Vector3(3.35,0,13.47).normalize()
const right=new T.Vector3(front.z,0,-front.x),entry=new T.Vector3(114.85,0,-259.21)
const roads=chunks.filter(([m])=>m.material===mats.road).map(([m])=>m)
function ray(u,y){
 const p=entry.clone().addScaledVector(front,-2.75).addScaledVector(right,u)
 p.y=ground(entry.x,entry.z)+y
 return new T.Raycaster(p,front,0,19.4).intersectObjects(scene.children,true)
}
scene.updateMatrixWorld(true)
assert(ray(0,1.46).length>0)
const built=passage(city)
assert(built.userData.recut>=6)
assert.equal(passage(city),built)
assert(roads.length>0)
for(const [m] of chunks){
 const {color,position,uv}=m.geometry.attributes
 assert(color.normalized&&color.count===position.count&&uv.count===position.count)
}
// Only the facade instances matter in this test. Skip painting their atlas.
const noop=()=>{}
const canvas=new Proxy({}, {get:(o,k)=>o[k]??noop})
canvas.createLinearGradient=canvas.createRadialGradient=()=>({addColorStop:noop})
canvas.getImageData=()=>({data:new Uint8Array(0)})
globalThis.document={createElement:()=>({getContext:()=>canvas})}
try{south(city)}finally{delete globalThis.document}
scene.updateMatrixWorld(true)
for(const u of [-1.24,-.81,0,.81,1.24]){
 for(const y of [.34,1.54,2.04,2.69])assert.equal(ray(u,y).length,0,'unobstructed passage at '+u+', '+y)
 for(const y of [3.82,6.8,11.46])assert(ray(u,y).length>=2,'upper floors retained')
}
assert(ray(-2.28,1.5).length&&ray(2.28,1.5).length)
const edges=[info.west,info.east].flatMap(p=>p.map(([x,z],i)=>{
 const [u,v]=p[(i+1)%p.length]
 return new T.Line3(new T.Vector3(x,0,z),new T.Vector3(u,0,v))
}))
const target=new T.Vector3()
for(let s=0;s<14;s+=.175){
 const p=entry.clone().addScaledVector(front,s)
 assert(passageHeadroom(p.x,p.z)===2.85)
 assert(edges.every(line=>line.closestPointToPoint(p,true,target).distanceTo(p)>1.7))
 const above=p.clone();above.y=ground(p.x,p.z)+3
 const floor=new T.Raycaster(above,new T.Vector3(0,-1,0),0,3).intersectObjects(roads,false)
 assert(floor.length>0&&floor[0].distance>2.8)
}
assert.equal(passageHeadroom(0,0),Infinity)
console.log('PASS   service passage, ground-floor cut',removed.toFixed(2),'m², clear car and eye heights, original road and upper floors')
