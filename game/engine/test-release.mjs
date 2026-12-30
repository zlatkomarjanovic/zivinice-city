import * as T from 'three'
import assert from 'node:assert/strict'
import {releaseBase,releaseCooked} from './release.js'
const scene=new T.Scene(),chunks=[]
function until(g=new T.BoxGeometry()){
 const o=new T.Mesh(g)
 o.userData.cooked=1;o.layers.mask=0
 scene.add(o);chunks.push([o]);return o
}
const drop=until(),shared=until(),array=until(),library=until()
const live=new T.Mesh(new T.BoxGeometry())
scene.add(live,new T.Mesh(shared.geometry),new T.Mesh(new T.BufferGeometry().setAttribute('position',array.geometry.attributes.position)))
chunks.push([live])
const kit={models:new Map([['keep',{scene:new T.Mesh(library.geometry)}]])}
const pool=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),1)
pool.layers.mask=0;pool.userData.cooked=1
scene.add(pool);chunks.push([pool])
drop.geometry.computeBoundingSphere()
const exportParts=chunks.map(row=>row[0])
const data=drop.geometry.attributes.position.array
Object.defineProperty(drop.geometry.attributes,'normal',{enumerable:true,get(){throw Error('expensive getter')}})
assert.equal(releaseBase({scene,chunks,kit,exportParts},{stats:{}}),0)
assert.equal(chunks.length,6)
assert.equal(releaseBase({scene,chunks,kit,exportParts},{stats:{indexed:4}}),1)
assert(drop.geometry.boundingSphere)
assert.equal(drop.geometry.attributes.position,undefined)
assert.equal(drop.geometry.index,null)
assert.equal(data.length,72)
for(const o of [pool,live,shared,array,library])assert(o.geometry.attributes.position)
assert.equal(chunks.length,2)
assert(chunks[0][0]===live&&chunks[1][0]===pool)
console.log('PASS hidden indexed base rows released, retained shared buffers, kit, pools, bounds and lazy attributes')
// Everything else that the tiles replaced, at any depth of the scene.
{
 const scene=new T.Scene(),shop=new T.Group(),mesh=(g=new T.BoxGeometry(),cooked=true)=>{const o=new T.Mesh(g);if(cooked){o.userData.cooked=1;o.layers.mask=0}shop.add(o);return o}
 scene.add(shop)
 const sign=mesh(),twin=mesh(),shown=mesh(twin.geometry,false),model=mesh(),set=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),1)
 set.userData.cooked=1;set.layers.mask=0;shop.add(set)
 const kit={models:new Map([['a',{scene:new T.Mesh(model.geometry)}]])},corners=sign.geometry.attributes.position.array
 let read=0;const other=mesh(new T.PlaneGeometry());other.geometry.boundingSphere=null
 const r=await releaseCooked({scene,kit},{slice:0,pause:async()=>{}})
 assert.equal(r.meshes,2);assert.equal(sign.geometry.attributes.position.count,0);assert.equal(sign.geometry.index,null);assert.equal(corners.length,72)
 assert(sign.geometry.boundingBox.max.x===.5&&other.geometry.boundingSphere.radius>.5)
 for(const o of [shown,model,set])assert(o.geometry.attributes.position.count)
 const late=mesh();assert.equal((await releaseCooked({scene,kit},{trap:()=>read++})).meshes,1);assert.equal(late.geometry.attributes.position.count,24);assert.equal(read,1)
 assert.equal((await releaseCooked({scene,kit})).meshes,0,'once is enough')
}
{
 const scene=new T.Scene()
 for(let i=0;i<500;i++)scene.add(new T.Group())
 let pauses=0
 await releaseCooked({scene},{slice:0,pause:async()=>{pauses++}})
 assert.ok(pauses>=5,'large live scene scanned without yielding')
}
console.log('PASS cooked objects of all modules released, shared and drawn ones kept')
