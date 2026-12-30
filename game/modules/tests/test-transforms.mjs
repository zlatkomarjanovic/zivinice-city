// world-transforms.js skips what did not move. After any mix of moves, hiding, showing and
// hanging elsewhere the matrices of the visible objects equal those of three.js.
import assert from 'node:assert/strict'
import * as T from 'three'
import {visibleTransforms} from './world-transforms.js'
let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647
const scene=new T.Scene(),all=[]
for(let i=0;i<900;i++){
 const o=i%37===5?new T.LOD():i%23===3?new T.Bone():new T.Object3D(),p=all.length&&rnd()<.8?all[Math.floor(rnd()*all.length)]:scene
 o.position.set(rnd()*9,rnd(),rnd()*9);o.rotation.set(rnd(),rnd(),rnd());o.scale.setScalar(.5+rnd())
 if(i%11===0){o.updateMatrix();o.matrixAutoUpdate=false}
 if(o.isLOD)o.autoUpdate=false
 p.add(o);all.push(o)
}
visibleTransforms(scene,T)
const want=new T.Matrix4(),truth=o=>{const chain=[];for(let p=o;p;p=p.parent)chain.push(p);want.identity();for(const p of chain.reverse())want.multiply(p.matrixAutoUpdate?new T.Matrix4().compose(p.position,p.quaternion,p.scale):p.matrix);return want.elements}
const shown=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true}
let compared=0
for(let step=0;step<240;step++){
 for(let k=0;k<6;k++){
  const o=all[Math.floor(rnd()*all.length)],what=Math.floor(rnd()*6)
  if(what===0)o.position.x+=rnd()
  else if(what===1)o.rotateY(rnd())
  else if(what===2)o.visible=!o.visible
  else if(what===3&&!o.matrixAutoUpdate)o.matrix.makeTranslation(rnd(),rnd(),rnd())
  else if(what===4){const p=all[Math.floor(rnd()*all.length)];let ok=true;for(let q=p;q;q=q.parent)if(q===o)ok=false;if(ok)p.add(o)}
  else if(what===5)o.scale.setScalar(.5+rnd())
 }
 scene.updateMatrixWorld()
 for(const o of all)if(shown(o)){const a=truth(o),b=o.matrixWorld.elements;for(let i=0;i<16;i++)assert.ok(Math.abs(a[i]-b[i])<=1e-6*Math.max(1,Math.abs(a[i])),`step ${step}: element ${i} is ${b[i]}, should be ${a[i]}`);compared++}
}
// And it is worth it: nothing moves, nothing is multiplied.
let products=0;const own=T.Matrix4.prototype.multiplyMatrices;T.Matrix4.prototype.multiplyMatrices=function(...a){products++;return own.apply(this,a)}
for(const o of all)o.visible=!o.isBone;scene.updateMatrixWorld();products=0;scene.updateMatrixWorld()
const bones=all.filter(o=>o.isBone&&!o.visible).length
assert.ok(products<all.length/10,`${products} products in a still scene (${bones} hidden bones below levels count)`)
console.log('transforms ok,',compared,'matrices compared')
