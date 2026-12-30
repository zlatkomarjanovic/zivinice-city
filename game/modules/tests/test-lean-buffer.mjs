import assert from 'node:assert/strict'
import * as T from 'three'
import {leanAttribute} from './lean-buffer.js'
let made=0,shift=0
const make=()=>{made++;return Float32Array.from({length:9},(_,i)=>i+shift)}
const g=new T.BufferGeometry().setAttribute('position',leanAttribute(new T.BufferAttribute(make(),3),make)),a=g.attributes.position
g.computeBoundingSphere();a.onUploadCallback();assert.equal(made,1);assert.equal(a.count,3);assert.equal(made,1,'the count needs no numbers')
assert.equal(a.getX(1),3);assert.equal(made,2);a.onUploadCallback()
shift=5;const v=a.version;a.renew();assert.equal(a.version,v+1);assert.equal(a.array[0],5);assert.equal(made,3)
console.log('lean buffers ok')
