import {readFileSync} from 'node:fs'
import * as T from 'three'
import {omegaConnections} from './omega-connections.js'
import assert from 'node:assert/strict'
import {roadSurface} from './road-surface.js'
const D=JSON.parse(readFileSync('../Assets/Street/world.json'))
const ground=(x,z)=>{const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,at=r=>(1-a)*D.grid[r][i]+a*D.grid[r][i+1];return (1-b)*at(j)+b*at(j+1)}
const road=roadSurface(D,JSON.parse(readFileSync('../Assets/Street/sidewalks.json')).road)
const scene=new T.Scene()
const {paths,pieces,triangles,height,body,detail,tick}=omegaConnections({D,T,scene,ground},()=>new T.MeshBasicMaterial())
const det=([x,y],[X,Y],[a,b])=>(X-x)*(b-y)-(Y-y)*(a-x)
const collision=[]
for(const {p} of pieces)for(let i=0;i<p.length;i++)for(let j=i+1;j<p.length;j++){
 const a=p[i],b=p[(i+1)%p.length],c=p[j],d=p[(j+1)%p.length]
 if(det(a,b,c)*det(a,b,d)<0&&det(c,d,a)*det(c,d,b)<0)collision.push([a,b,c,d])
}
assert.deepEqual(collision,[])
assert(body.userData.live&&detail.userData.live)
let samples=0
const ray=new T.Raycaster(),slabs=body.children.filter(m=>/slab|asphalt|lawn/.test(m.name))
function check(x,z){
 const y=ground(x,z),h=height(x,z)
 if(road.gap(x,z)<0){assert.equal(h,null);return}
 assert(h>0,'missing walk '+[x,z])
 ray.set(new T.Vector3(x,y+2,z),new T.Vector3(0,-1,0))
 const hit=ray.intersectObjects(slabs)[0]
 assert(hit&&Math.abs(hit.point.y-y-h)<.04,'missing surface '+[x,z,h,hit?.point.y-y])
 samples++
}
for(const [p,q,w] of paths){
 const dx=q[0]-p[0],dz=q[1]-p[1],L=Math.hypot(dx,dz)
 for(let k=.06;k<L;k+=.33)for(const d of [-.38,0,.38])check(p[0]+(k*dx+dz*w*d)/L,p[1]+(k*dz-dx*w*d)/L)
}
for(const p of [[137,-506],[159,-479],[-42,-540],[10,-489],[2,-508],[9,-549],[32,-469]])check(...p)
tick({x:177,z:-510,y:13});assert(body.visible&&detail.visible)
tick({x:1058,z:-30});assert(!body.visible&&!detail.visible)
assert(body.children.length+detail.children.length<15&&triangles<18000)
let incursion=0
for(const m of body.children){
 const p=m.geometry.attributes.position
 assert(p.array.every(Number.isFinite))
 for(let k=0;k<p.count;k+=3){
  const x=(p.getX(k)+p.getX(k+1)+p.getX(k+2))/3,z=(p.getZ(k)+p.getZ(k+1)+p.getZ(k+2))/3
  const y=(p.getY(k)+p.getY(k+1)+p.getY(k+2))/3
  if(road.gap(x,z)<-.1&&y>ground(x,z)+.135){if(incursion<5)console.log(m.name,x,z);incursion++}
 }
}
assert.equal(incursion,0)
console.log({pieces:pieces.length,samples,triangles,draws:body.children.length+detail.children.length})
