// picture-store.js: large number fields leave the memory once they are on the card, come
// back unchanged when somebody uploads them again, and a field that its owner changes stays.
import assert from 'node:assert/strict'
import * as T from 'three'
import {pictureStore,origin,squeeze,unfold} from './picture-store.js'
const quick=()=>new Promise(r=>setImmediate(r))
const numbers=Float32Array.from({length:300000},(_,i)=>Math.sin(i)*9)
const same=await unfold(await squeeze(numbers,quick),Float32Array);assert.deepEqual(same,numbers)
const props=new WeakMap(),renderer={properties:{get(o){if(!props.has(o))props.set(o,{});return props.get(o)}}}
const scene=new T.Scene(),field=(n,k=4)=>{const t=new T.DataTexture(new Uint8Array(n*n*4).map((_,i)=>i*k),n,n);t.needsUpdate=true;return t}
const big=field(1024),small=field(64),own=field(1024,7),mine=own.image.data
for(const t of [big,small,own])scene.add(new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({map:t})))
const upload=t=>renderer.properties.get(t.source).__version=t.source.version
;[big,small,own].forEach(upload)
const sum=big.image.data.reduce((a,b)=>a+b,0),store=pictureStore(renderer,scene,{pause:quick})
await store.tidy(()=>false)
assert.equal(store.stats.released,0)
assert.ok(big.image.data)
await store.tidy()
assert.equal(store.stats.released,2);assert.equal(big.image.data,null);assert.equal(big.image.width,1024);assert.ok(small.image.data)
// The context comes back: three makes the storage, sees dataReady and waits for the field.
assert.equal(big.source.dataReady,false);const v=big.version;for(let k=0;k<400&&!big.image.data;k++)await new Promise(r=>setTimeout(r,10))
assert.equal(big.image.data.reduce((a,b)=>a+b,0),sum);assert.ok(big.version>v,'uploaded again');assert.equal(big.source.dataReady,true)
// Once more on the card it is given away again, and the context may be lost a second time.
await new Promise(r=>setTimeout(r,0));upload(big);await store.tidy();assert.equal(big.image.data,null,'given away again after a lost context')
// Its owner still holds the array and writes into it.
mine[0]=99;own.needsUpdate=true;assert.equal(own.image.data,mine);assert.equal(own.source.dataReady,true)
// A module that drops its pixels at the upload (tree-cards.js): a field that was shown to
// guard(), a row of bitmaps with an origin. Without either the texture is named.
globalThis.ImageBitmap=class{constructor(w){this.width=this.height=w}close(){this.width=this.height=0}}
globalThis.document={createElement:()=>({getContext:()=>({drawImage(){}})})}
const row=()=>[8,4,2,1].map(n=>{const b=new ImageBitmap(n);origin.set(b,async()=>new ImageBitmap(n));return b})
const bark=field(1024,5),lost=field(1024,3),leaf=new T.Texture(null),levels=row();leaf.name='leaf';lost.name='lost'
leaf.source.data=levels[0];leaf.mipmaps=levels;leaf.needsUpdate=true
for(const t of [bark,lost,leaf])scene.add(new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({map:t})))
const guarded=store.guard([bark]),total=bark.image.data.reduce((a,b)=>a+b,0)
;[bark,lost,leaf].forEach(upload);bark.image.data=lost.image.data=null;for(const l of levels)l.close()
await guarded
assert.deepEqual(store.naked().sort(),['DataTexture 1024','leaf','lost'].sort())
await store.tidy();assert.deepEqual(store.naked(),['lost'])
assert.deepEqual(leaf.mipmaps.map(m=>m.width),[8,4,2,1],'the size of the storage is known')
assert.equal(bark.source.dataReady,false);assert.equal(leaf.source.dataReady,false)
for(let k=0;k<400&&(!bark.image.data||leaf.source.data?.width!==8||leaf.mipmaps[0]!==leaf.source.data);k++)await new Promise(r=>setTimeout(r,10))
assert.equal(bark.image.data.reduce((a,b)=>a+b,0),total);assert.deepEqual(leaf.mipmaps.map(m=>m.width),[8,4,2,1]);assert.ok(leaf.mipmaps.every(m=>m instanceof ImageBitmap))
upload(leaf);await store.tidy();assert.equal(leaf.source.dataReady,false,'given away again')
// A picture that nobody has needed is not painted by the tidying itself.
{
 const {paintLater,restful}=await import('./lazy-picture.js');restful(true);let painted=0
 const later=paintLater(new T.Texture(null),()=>{painted++;return {data:new Uint8Array(1024*1024*4),width:1024,height:1024}})
 scene.add(new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({map:later})))
 await store.tidy();store.naked();assert.equal(painted,0);restful(false)
}
// Never uploaded: it goes when only replaced objects use it, and stays when a shown one may need it.
{
 const asleep=field(1024,2),awake=field(1024,6),put=(t,m)=>{const o=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({map:t}));if(m)o.layers.mask=0;scene.add(o)}
 put(asleep,1);put(awake,1);put(awake,0);await store.tidy()
 assert.equal(asleep.image.data,null);assert.ok(awake.image.data);assert.equal(asleep.source.dataReady,false)
 for(let k=0;k<400&&!asleep.image.data;k++)await new Promise(r=>setTimeout(r,10));assert.equal(asleep.image.data[4],8)
}
console.log('pictures ok')
