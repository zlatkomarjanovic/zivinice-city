// lazy-picture.js: nothing is fetched before the first draw, once for all clones, and
// every clone gets the picture whether it was made before, during or after the load.
import assert from 'node:assert/strict'
import * as T from 'three'
import {requestPicture,lazyPicture,settled,stats,paintLater,paintAll,restful,unread} from './lazy-picture.js'
import {createPBR} from '../pbr.js'
const draw=t=>{const v=t.version;t.onUpdate?.(t);return v},one={width:1,height:1},real={width:1024,height:1024}
{
 let calls=0,arrive;const t=lazyPicture(new T.Texture(one),()=>{calls++;return new Promise(ok=>arrive=()=>ok({image:real,flipY:false}))})
 const before=t.clone(),deep=before.clone();before.repeat.set(4,2);deep.offset.x=.5
 assert.equal(calls,0);assert.equal(before.image,one)
 let freed=0;before.addEventListener('dispose',()=>freed++)
 draw(deep);draw(t);draw(before);assert.equal(calls,1,'one fetch for the family')
 const during=t.clone(),seen=[t,before,deep,during].map(v=>v.version);arrive();assert.equal(await settled(),true)
 for(const [k,v] of [t,before,deep,during].entries()){assert.equal(v.image,real);assert(v.version>seen[k],'a clone keeps the stand-in');assert.equal(v.flipY,false);assert.equal(v.onUpdate,null)}
 assert.equal(freed,1);assert.equal(before.repeat.x,4);assert.equal(deep.offset.x,.5)
 const after=t.clone();assert.equal(after.image,real);assert(!Object.hasOwn(after,'clone'));draw(after);assert.equal(calls,1)
}
{ // a failed fetch leaves the stand-in and does not hold up the start
 const t=lazyPicture(new T.Texture(one),()=>Promise.reject(Error('404'))),w=console.warn;console.warn=()=>{};draw(t);assert.equal(await settled(),true);console.warn=w
 assert.equal(t.image,one);assert.equal(stats.failed,1)
}
{ // Warm-up and first draw may both encounter the same texture family.
 let calls=0
 const t=lazyPicture(new T.Texture(one),async()=>{calls++;return {image:real,flipY:false}})
 const clone=t.clone()
 requestPicture(clone);requestPicture(t);draw(t)
 await settled()
 assert.equal(calls,1);assert.equal(t.image,real);assert.equal(clone.image,real)
 requestPicture(t);assert.equal(calls,1)
}
{ // and a fetch that never ends does not either
 const t=lazyPicture(new T.Texture(one),()=>new Promise(()=>{}));draw(t);assert.equal(await settled(50),false)
}
{ // the materials of pbr.js: lazy fetches nothing by itself, the normal form everything at once
 const data=()=>({index:{brick:{size:2}},images:{brick_col:'a',brick_nor:'b',brick_arm:'c'}}),asked=[]
 const decode=s=>{asked.push(s);return Promise.resolve({image:real,flipY:false})}
 const old=globalThis.document;globalThis.document={createElement:()=>({getContext:()=>({fillRect(){}}),width:1,height:1})}
 const lazy=createPBR(T,data(),decode,false,{lazy:true}),m=lazy.get('brick'),n=lazy.get('brick',{size:4})
 await Promise.resolve();assert.deepEqual(asked,[]);assert(m.map&&m.normalMap)
 draw(n.map);await new Promise(r=>setTimeout(r,5));assert.deepEqual(asked,['a']);assert.equal(m.map.image,real);assert.equal(n.map.image,real)
 asked.length=0;createPBR(T,data(),decode).get('brick');assert.deepEqual(asked.sort(),['a','b','c'])
 globalThis.document=old
}
{ // a picture that a module calculates: at once in the classic town, at the first look in the streamed one
 let n=0;const make=()=>paintLater(new T.Texture(null),()=>{n++;return {width:4,height:4,data:[n]}})
 make();assert.equal(n,1);restful(true)
 const a=make(),b=make(),c=make();a.needsUpdate=true;assert.equal(n,1,'nobody has looked');assert(unread(a.source))
 assert.equal(a.image.data[0],2);assert.equal(a.image,a.image);assert.equal(n,2,'painted once');assert(!unread(a.source))
 b.image={width:9};assert.equal(b.image.width,9);assert.equal(n,2,'replaced before anybody looked')
 paintAll();assert.equal(n,3,'the way back to the classic town');assert.equal(c.image.width,4);restful(false)
}
console.log('PASS first draw, clones, failure, timeout, pbr')
process.exit(0)
