import assert from 'node:assert/strict'
import * as T from 'three'
import {districtKit} from './district-kit.js'
const ctx=new Proxy({}, {get:(obj,key)=>obj[key]??(()=>{})})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
const fresh=()=>districtKit({T,scene:{}},'test')
const turned=(u,v,a)=>(x,y,z)=>[u+Math.cos(a)*x-Math.sin(a)*z,y,v+Math.sin(a)*x+Math.cos(a)*z]
// Signed volume of everything in a kit: positive only if every face of a
// closed part looks outwards.
function volume(K){
 let sum=0
 for(const b of K.batches.values())for(let i=0;i<b.i.length;i+=3){
  const [p,q,r]=[0,1,2].map(j=>b.p.slice(b.i[i+j]*3,b.i[i+j]*3+3))
  sum+=(p[0]*(q[1]*r[2]-q[2]*r[1])-p[1]*(q[0]*r[2]-q[2]*r[0])+p[2]*(q[0]*r[1]-q[1]*r[0]))/6
  // stored normal agrees with the winding
  const n=new T.Vector3().crossVectors(new T.Vector3(q[0]-p[0],q[1]-p[1],q[2]-p[2]),new T.Vector3(r[0]-p[0],r[1]-p[1],r[2]-p[2]))
  if(n.length()>1e-9)assert(n.dot(new T.Vector3(...b.n.slice(b.i[i]*3,b.i[i]*3+3)))>0,'normal against winding in '+b.key)
 }
 return sum
}
const near=(a,b,e,m)=>assert(Math.abs(a-b)<e,`${m}: ${a} against ${b}`)
for(const a of [0,.7,-2.4]){
 let K=fresh(),F=K.frame(turned(3,-2,a))
 F.box('render',0xffffff,1,2,3,2,1,.5,{bevel:0});near(volume(K),1,1e-6,'plain box')
 K=fresh();F=K.frame(turned(3,-2,a));F.box('render',0xffffff,1,2,3,2,1,.5,{bevel:.02,rot:[.3,.2,-.4]});near(volume(K),1-2*.02*.02*3.5,.0006,'chamfered box')
 K=fresh();F=K.frame(turned(3,-2,a));F.run('sheet',0xffffff,[[0,0],[.3,0],[.3,.2],[0,.2]],-1,4);near(volume(K),.3,1e-6,'section')
 for(const side of [1,-1]){
  K=fresh();F=K.frame(turned(3,-2,a))
  const plan=[[0,0],[6,0],[6,4],[0,4]]
  F.trim('sheet',0xffffff,side>0?plan.slice().reverse():plan,[[0,0],[.1,0],[.1,.5],[0,.5]],{closed:true,side});near(volume(K),(6.2*4.2-24)*.5,1e-5,'mitred ring')
 }
 K=fresh();F=K.frame(turned(3,-2,a));F.tube('zinc',0xffffff,[[0,0,0],[0,2,0]],.1,{sides:48});near(volume(K),Math.PI*.05**2*2,2e-4,'tube')
 K=fresh();F=K.frame(turned(3,-2,a));F.lathe('cast',0xffffff,1,0,1,[[0,0],[.5,0],[.5,1],[0,1]],{sides:64});near(volume(K),Math.PI*.25,3e-3,'turned part')
}
// A wall with openings: face area, and reveals that look into the opening.
{
 const K=fresh(),F=K.frame(turned(0,0,0))
 F.wall('render',0xffffff,0,10,0,x=>3+x*.1,0,{holes:[[1,2,1,2,.2],[4,6,.5,2.5,.2]],breaks:[5]})
 const b=K.batches.get('render');let face=0,side=0
 for(let i=0;i<b.i.length;i+=3){
  const v=[0,1,2].map(j=>new T.Vector3(...b.p.slice(b.i[i+j]*3,b.i[i+j]*3+3))),n=new T.Vector3().crossVectors(v[1].clone().sub(v[0]),v[2].clone().sub(v[0]))
  if(n.z>0&&Math.abs(v[0].z)<1e-9)face+=n.length()/2
  else{
   side+=n.length()/2
   const mid=v[0].clone().add(v[1]).add(v[2]).divideScalar(3),c=mid.x<3?new T.Vector3(1.5,1.5,mid.z):new T.Vector3(5,1.5,mid.z)
   assert(c.sub(mid).dot(n)>0,'reveal faces the masonry')
  }
 }
 near(face,35-1-4,1e-6,'wall area');near(side,(4+8)*.2,1e-6,'reveals')
 volume(K)
}
{
 const K=fresh(),F=K.frame(turned(0,0,0))
 F.face('gravel',0xffffff,[[0,1,0],[4,1,0],[4,1,3],[2,1,3],[2,1,1],[0,1,1]],{up:[0,1,0]})
 F.window(0,2,2,1,0,{cols:3,rows:[.4],drape:[[0,.4,0xeeeeee]],blind:[.3,0xffffff]})
 F.condenser(0,2,0);F.downpipe(1,0,0,5,{hopper:true})
 volume(K)
 const body=new T.Group(),out=K.finish(body,body)
 assert(out.length<=8&&out.every(o=>/^[bn]\w+:/.test(o.id)))
 const again=fresh(),G=again.frame(turned(0,0,0));G.box('cast',0xffffff,0,0,0,1,1,1)
 const one=again.finish(body,body)[0].id,other=fresh();other.frame(turned(0,0,0)).box('cast',0xffffff,0,.01,0,1,1,1)
 assert.notEqual(one,other.finish(body,body)[0].id,'a moved part keeps its visibility bake')
}
// An end that does not fall on the rounding grid must not lose its last bay.
{
 const K=fresh(),F=K.frame(turned(0,0,0)),L=14.65136479
 F.wall('render',0xffffff,0,L,0,2,0,{holes:[[3,4,.5,1.5,0]]})
 near(K.batches.get('render').i.length&&K.batches.get('render').p.reduce((m,v,i)=>i%3?m:Math.max(m,v),0),L,1e-3,'last bay')
}
console.log('district kit: closed parts, mitres, openings and signatures hold')
