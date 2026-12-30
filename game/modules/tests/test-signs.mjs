// Traffic signs: the rules of sign-plan.js on a small crossing, and falling over.
//   node test-signs.mjs           the whole town against the streets: node sign-check.mjs (40 s)
import * as T from 'three'
import assert from 'node:assert/strict'
import {signPosts} from './sign-plan.js'
import {full} from './geo-state.mjs'
import {signCheck} from './sign-check.mjs'
{
 const part=new T.Matrix4().makeTranslation(0,2,0),geometry=new T.BoxGeometry(),rows=[[10,1,20,.4,1],[12,1,20,0,1]]
 const cell={rows,matrices:rows.map(([x,y,z,a])=>new T.Matrix4().makeRotationY(a).setPosition(x,y,z)),built:[]},mesh=new T.InstancedMesh(geometry,new T.MeshBasicMaterial(),2)
 cell.matrices.forEach((m,i)=>mesh.setMatrixAt(i,new T.Matrix4().multiplyMatrices(m,part)));const group=new T.Group();group.add(mesh);cell.built.push(group)
 const before=[...mesh.instanceMatrix.array],posts=signPosts(T,rows.map(([x,,z])=>({x,z,kind:'prop_sign_stop'})),[{cells:new Map([['a',cell]])}])
 assert.equal(posts.standing(10.2,20.1,.86).name,'prop_sign_stop');assert.equal(posts.standing(15,25,.86),null);assert.equal(posts.standing(-3,-3,.86),null)
 const at=i=>{const m=new T.Matrix4();mesh.getMatrixAt(i,m);return new T.Vector3().setFromMatrixPosition(m)}
 for(const a of [.3,.9,Math.PI/2]){const e=new T.Matrix4().makeRotationZ(-a).elements;posts.tip(10,20,[e[0],e[1],e[2],e[4],e[5],e[6],e[8],e[9],e[10],a/10,0,0])}
 assert(at(0).distanceTo(new T.Vector3(12+Math.PI/20,1,20))<1e-4,'lies flat, two metres from its foot');assert(at(1).distanceTo(new T.Vector3(12,3,20))<1e-6,'the neighbour stands')
 posts.tip();mesh.instanceMatrix.array.forEach((v,i)=>assert(Math.abs(v-before[i])<1e-4))
 console.log('PASS signs fall and stand up again')
}
const r=signCheck(await full())
assert(r.plan.list.length>600,'signs are there');assert.deepEqual(r.after.map(([s,l])=>s.kind+' '+s.x.toFixed(1)+','+s.z.toFixed(1)+' '+l),[]);assert.equal(r.lights.length,12);assert.deepEqual(r.wrong,[])
console.log('PASS',r.plan.list.length,'signs and',r.lights.length,'signal posts stand beside the road; asked for',r.wishes.length)
