// Shape, colours, joints and price of the shared interlocking pavers.
import assert from 'node:assert/strict'
import * as T from 'three'
import {brickPaving,behaton,joint,kerbBlocks,GREY,RED,ROW,LONG} from './brick-paving.js'
const area=[[0,0],[14,3],[13,9],[1,8]],hole=[[5,4],[6.4,4.2],[6.2,5.6],[4.9,5.4]]
const size=p=>Math.abs(p.reduce((s,[x,z],i)=>{const [a,b]=p[(i+1)%p.length];return s+x*b-a*z},0)/2)
const height=(x,z)=>3+.01*x-.02*z,scene=new T.Scene()
const walk=brickPaving({T,scene},{area,holes:[hole],height,dir:[14,3],from:[0,0],bands:[[1.5,2.6,RED],[4,4.5,RED]],grates:[[3,3,.2]],covers:[[9,5,.2]]})
const g=walk.paving.geometry,p=g.attributes.position,c=g.attributes.color,uv=g.attributes.uv
let covered=0,down=0,wrong=0
const red=new T.Color(RED),grey=new T.Color(GREY)
for(let i=0;i<g.index.count;i+=3){
 const v=[0,1,2].map(k=>g.index.getX(i+k)),q=v.map(k=>new T.Vector3().fromBufferAttribute(p,k))
 const n=q[1].clone().sub(q[0]).cross(q[2].clone().sub(q[0]));covered+=Math.abs(n.y)/2;if(n.y<0)down++
 for(const k of v)assert(Math.abs(p.getY(k)-height(p.getX(k),p.getZ(k)))<1e-5)
 // The colour of a face is the colour of the band its middle lies in.
 const m=q[0].add(q[1]).add(q[2]).divideScalar(3),want=walk.colorAt(m.x,m.z)===RED,is=c.getX(v[0])/c.getZ(v[0])>1.3
 if(want!==is)wrong++
}
assert.equal(down,0);assert.equal(wrong,0)
assert(Math.abs(covered-(size(area)-size(hole)))<.01,'covered '+covered)
assert(g.attributes.normal.array.every(Number.isFinite)&&uv.array.every(Number.isFinite))
assert(walk.triangles<1500,'triangles '+walk.triangles)
assert(joint(0,.5*LONG)<0&&joint(1,.5*LONG)>ROW)
const m=behaton(T);assert(m.isMeshStandardMaterial&&m.metalness===0&&m.map&&m.normalMap)
const blocks=kerbBlocks({T},[[0,0,0]],()=>0);blocks[0].geometry.computeBoundingBox()
assert(Math.abs(blocks[0].geometry.boundingBox.max.x-.475)<1e-6)
for(const b of blocks){const n=b.geometry.attributes.normal,q=b.geometry.attributes.position;for(let i=0;i<n.count;i++)assert(n.getX(i)*q.getX(i)+n.getZ(i)*q.getZ(i)>=-1e-6&&n.getY(i)>=-1e-6)}
if(process.argv[2]){
 const {default:sharp}=await import('sharp')
 for(const [k,t] of [['map',m.map],['nor',m.normalMap]])await sharp(Buffer.from(t.image.data),{raw:{width:1024,height:1024,channels:4}}).png().toFile(process.argv[2]+'/behaton_'+k+'.png')
}
console.log('brick paving',covered.toFixed(2),'m2',walk.triangles,'triangles')
