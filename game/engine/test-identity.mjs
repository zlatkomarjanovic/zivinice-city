// identity.js: equal towns give equal names in any order, changes are noticed,
// nothing is hidden that the tiles do not contain.
import assert from 'node:assert/strict'
import * as T from 'three'
import {identity,createReplacer,describe} from './identity.js'
function town(order,jitter=0){
 const scene=new T.Scene(),wall=new T.MeshStandardMaterial({name:'plaster'}),make={
  hall(){const g=new T.Group();g.name='Dvorana';const m=new T.Mesh(new T.BoxGeometry(20,8,40),wall);m.position.set(-147+jitter,4,-757);g.add(m);scene.add(g)},
  twins(){for(let k=0;k<2;k++){const m=new T.Mesh(new T.BoxGeometry(1,1,1),wall);m.name='Kiosk';m.position.set(5,.5,5);scene.add(m)}},
  lamps(){const s=new T.InstancedMesh(new T.CylinderGeometry(.1,.1,6,8),wall,order[0]==='lamps'?4:9);s.name='Lampe';scene.add(s)},
  car(){const m=new T.Mesh(new T.BoxGeometry(2,1.4,4),wall);m.name='Auto';scene.add(m)}
 }
 for(const k of order)make[k]()
 scene.updateMatrixWorld(true);return scene
}
const drawn=s=>{const l=[];s.traverse(o=>{if(o.isMesh)l.push(o)});return l}
const cook=town(['hall','twins','lamps','car']),list=drawn(cook).filter(o=>o.name!=='Auto').map(identity)
{ // another order, another pool size, 3 mm of noise
 const s=town(['lamps','car','twins','hall'],.003),r=createReplacer(list),stats=r.take(s)
 assert.deepEqual(stats,{listed:4,taken:4,extra:0,missing:0})
 const seen=new T.PerspectiveCamera().layers,left=drawn(s).filter(o=>o.layers.test(seen))
 assert.deepEqual(left.map(o=>o.name),['Auto'])
 left[0].visible=true;assert.equal(r.take(s).taken,4,'a second pass takes nothing twice')
 r.restore();assert.equal(drawn(s).filter(o=>o.layers.test(seen)).length,5);assert.equal(r.stats.missing,4)
}
{ // a moved building stays visible and is reported
 const s=town(['hall','twins','lamps','car'],.8),r=createReplacer(list),stats=r.take(s)
 assert.equal(stats.taken,3);assert.equal(stats.missing,1);assert.equal(r.unmatched().length,1)
}
{ // late objects are caught by a later pass
 const s=town(['hall']),r=createReplacer(list);assert.equal(r.take(s).missing,3)
 const late=town(['twins','lamps','car']);for(const o of [...late.children])s.add(o)
 assert.equal(r.take(s).missing,0)
}
{ // after restore the same objects can be taken again
 const s=town(['hall','twins','lamps','car']),r=createReplacer(list);r.take(s);r.restore();assert.equal(r.take(s).taken,4)
}
{ // a module that changes a mesh after the first pass is noticed, the box for ray casts is left alone
 const s=town(['hall'],.8),r=createReplacer(list),hall=drawn(s)[0];assert.equal(r.take(s).taken,0)
 hall.position.x-=.8;assert.equal(r.take(s).taken,1);assert.equal(hall.geometry.boundingBox,null)
}
assert.match(describe(drawn(cook)[0]),/^mesh\|Dvorana\|plaster\|24\|36\|-1470,40,-7570$/)
console.log('PASS identity, order, pools, noise, moved objects, late objects, changed objects, restore')
