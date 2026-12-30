// engine/branches.js leaves out branches outside of the picture. What three.js would draw
// must stay exactly the same, while things move, hide, show, are added and written again.
import assert from 'node:assert/strict'
import * as T from 'three'
import {visibleTransforms} from '../world-transforms.js'
let seed=11;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,spot=()=>(rnd()-.5)*400
const scene=new T.Scene(),box=new T.BoxGeometry(),mat=new T.MeshBasicMaterial(),all=[],pieces=[]
const make=()=>{
 const k=rnd()
 if(k<.15){const m=new T.InstancedMesh(box,mat,3);for(let i=0;i<3;i++)m.setMatrixAt(i,new T.Matrix4().makeTranslation(rnd()*9,0,rnd()*9));return m}
 if(k<.3)return new T.Group()
 const m=new T.Mesh(box,mat);if(k>.97)m.frustumCulled=false;return m
}
const add=parent=>{const o=make();o.position.set(parent===scene?spot():rnd()*8,0,parent===scene?spot():rnd()*8);parent.add(o);all.push(o);return o}
for(let i=0;i<500;i++){const o=add(scene);if(rnd()<.4)for(let k=0;k<4;k++){const c=add(o);c.visible=rnd()<.7;if(rnd()<.3)add(c)}}
for(let i=0;i<1500;i++){const m=new T.Mesh(box,mat);m.position.set(spot(),0,spot());m.visible=false;scene.add(m);pieces.push(m)}
const list=visibleTransforms(scene,T);list.near(pieces)
const cam=new T.PerspectiveCamera(65,1.7,.1,300),frustum=new T.Frustum(),clip=new T.Matrix4()
const drawn=(o,out)=>{if(!o.visible)return out;if(o.isMesh&&(!o.frustumCulled||frustum.intersectsObject(o)))out.push(o.id);for(const c of o.children)drawn(c,out);return out}
let since=99,open=0,sent=0,calls=0,most=0
for(let step=0;step<900;step++){
 cam.rotation.y+=.02+(step%200===0?2:0);cam.position.x+=.1;cam.updateMatrixWorld()
 if(step%6===0)for(const m of pieces)m.visible=m.position.distanceTo(cam.position)<120;if(step%6===0)list.shown()
 // Changes deeper in a branch out of sight and new instances are found within eight pictures.
 const deep=step%60===0
 if(deep)since=0;since++
 if(step%3===0){
  const o=all[Math.floor(rnd()*all.length)],k=rnd()
  // What starts to move out of sight is found within eight pictures.
  if(k<.3)o.visible=!o.visible
  else if(k<.5)add(rnd()<.5||o.parent!==scene&&!deep?scene:o)
  else if(k<.6&&o.parent)o.parent.remove(o)
  else if(deep&&o.isInstancedMesh){o.setMatrixAt(0,new T.Matrix4().makeTranslation(rnd()*9,1,rnd()*9));o.instanceMatrix.needsUpdate=true;o.boundingSphere=null}
 }
 // as WebGLRenderer.render does it
 scene.updateMatrixWorld();scene.onBeforeRender(null,scene,cam)
 frustum.setFromProjectionMatrix(clip.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
 const short=scene.children,got=[];for(const c of short)drawn(c,got)
 assert.notEqual(short,scene.children);assert.ok(scene.children.length>=short.length)
 const want=[];for(const c of scene.children)drawn(c,want)
 if(since>9)assert.deepEqual(got.sort(),want.sort(),'step '+step)
 sent+=short.length;for(const c of scene.children)if(c.visible)open++;calls++;most=Math.max(most,want.length)
}
assert.ok(list.stats.calm>200&&sent/calls<open/calls*.75,JSON.stringify({...list.stats,mean:sent/calls,visible:open/calls}))
// A root that is moved into the picture, or hidden, moved and shown, is there in the same picture.
const far=()=>all.find(o=>o.isMesh&&o.parent===scene&&o.zvBranch?.bound&&o.zvBranch.out&&o.visible)
const frame=()=>{scene.updateMatrixWorld();scene.onBeforeRender(null,scene,cam);return scene.children}
const ahead=o=>o.position.copy(cam.position).add(cam.getWorldDirection(new T.Vector3()).multiplyScalar(20))
let o=far();ahead(o);assert.ok(frame().includes(o))
o=far();o.visible=false;frame();ahead(o);frame();o.visible=true;assert.ok(frame().includes(o))
// What the tiles have replaced (identity.js) is not visited any more, and nothing is lost by it.
{
 const world=new T.Scene(),lens=new T.PerspectiveCamera(65,1.7,.1,300),l=visibleTransforms(world,T),roots=[]
 lens.updateMatrixWorld()
 const cook=m=>{m.userData.cooked=m.layers.mask;m.layers.mask=0;return m},mesh=(x,z=-20)=>{const m=new T.Mesh(box,mat);m.position.set(x,0,z);return m}
 for(let i=0;i<200;i++){const g=new T.Group();g.add(cook(mesh(i%9)),cook(mesh(i%7,20)));world.add(g);roots.push(g)}
 const half=new T.Group(),lamp=mesh(1);half.add(cook(mesh(0)),lamp);world.add(half)
 const lit=new T.Group();lit.add(cook(mesh(0)),new T.PointLight());world.add(lit)
 const bare=new T.Group();world.add(bare)
 const shade=mesh(2);shade.geometry=new T.BoxGeometry();shade.geometry.setDrawRange(0,0);world.add(shade)
 const picture=()=>{world.updateMatrixWorld();world.onBeforeRender(null,world,lens);return world.children}
 l.prime()
 let sent=picture()
 assert.equal(l.stats.resting,200)
 assert.ok(sent.includes(half)&&sent.includes(lit))
 assert.ok(!sent.some(o=>roots.includes(o)))
 for(let k=0;k<900;k++)sent=picture()
 // Of the half cooked branch only the lamp is sent, by itself.
 const same=(a,b)=>a.length===b.length&&b.every(o=>a.includes(o))
 assert.equal(l.stats.resting,200);assert.ok(same(sent,[lamp,lit,bare]))
 // A new part, the classic town given back, a root taken out: all noticed in time.
 const late=mesh(3);roots[5].add(late)
 roots[9].children[0].layers.mask=roots[9].children[0].userData.cooked;delete roots[9].children[0].userData.cooked
 world.remove(roots[11])
 for(let k=0;k<50;k++)sent=picture()
 const holds=o=>sent.includes(o)||o.children.some(c=>sent.includes(c))
 assert.ok(holds(roots[5])&&holds(roots[9])&&!holds(roots[11]));assert.equal(l.stats.resting,197)
 assert.equal(late.matrixWorld.elements[12],3)
 l.rest(false);sent=picture();assert.ok(roots.every((o,i)=>i===11||holds(o)))
 assert.equal(world.children.length,203)
}
// Outside of a render call nobody gets the short list.
scene.onBeforeRender(null,scene,cam);assert.ok(scene.children.length>1500)
console.log('branches ok:',Math.round(sent/calls),'of',scene.children.length,'children sent,',most,'objects drawn at most')
