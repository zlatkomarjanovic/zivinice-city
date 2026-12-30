// engine/cook/ledger.js: what a module call changes in D, written and read back.
//   node engine/test-ledger.mjs
import assert from 'node:assert/strict'
import * as T from 'three'
import {text,hash,shot,rows,apply,changes,marks} from './cook/ledger.js'
let seed=7;const rnd=()=>(seed=Math.imul(seed^seed>>>15,1|seed)+0x6d2b79f5|0,((seed^seed>>>14)>>>0)/4294967296),pick=n=>Math.floor(rnd()*n)
let full=0
for(let n=0;n<3000;n++){
 const a=Array.from({length:pick(40)},()=>String(pick(n%3?1000:6))),b=a.slice()
 for(let k=pick(12);k>0;k--){const i=pick(b.length+1),w=pick(4);if(w===0)b.splice(i,0,String(pick(1000)));else if(w===1)b.splice(i,1);else if(w===2&&i<b.length)b[i]=String(pick(1000));else b.push(String(pick(1000)))}
 if(n%10===0)b.sort()
 const d=rows(a,b);assert.deepEqual(apply(a,d),b);if(d.full)full++
 // The same difference gives the same number, also after a trip through a file.
 assert.deepEqual(apply(a,JSON.parse(JSON.stringify(d))),b)
}
// Nothing of a mesh, a material or a function is written, wherever it lies.
const mesh=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial());let asked=0
const real=T.Object3D.prototype.toJSON;T.Object3D.prototype.toJSON=function(...a){asked++;return real.apply(this,a)}
assert.equal(text(mesh),'"#object"')
assert.equal(text([1,mesh,{a:mesh,b:()=>1,c:[mesh.material,mesh.geometry]}]),'[1,"#object",{"a":"#object","b":"#function","c":["#object","#object"]}]')
assert.equal(text(new Map([['a',mesh]])),'{"map":[["a","#object"]]}');assert.equal(text(new Set([mesh,2])),'{"set":["#object",2]}')
assert.equal(asked,0,'a mesh was asked for its JSON');T.Object3D.prototype.toJSON=real
assert.equal(text(new Float32Array([1,2.5])),'[1,2.5]');assert.equal(text(undefined),'null');assert.equal(text({a:new T.Color(1,0,0)}),'{"a":16711680}')
const ring={};ring.me=ring;assert.equal(text(ring),'"#opaque"')
assert.equal(text(Array.from({length:50},()=>({x:1})),20),'"#large"');assert.equal(text([{x:1}],20),'[{"x":1}]')
// The limit of one call must not stay for the next one.
assert.equal(text(Array.from({length:50},()=>[1])).length,50*4+1)
// D before and after a call.
const D={blocks:[[[[0,0],[1,0],[1,1]],11],[[[2,2],[3,2],[3,3]],12]],trees:[[1,2,3],[4,5,6]],open:new Set([1]),name:'a',f:()=>1,parts:[['road',3]]}
const a=shot(D)
assert.deepEqual(changes(a,shot(D)),{})
D.blocks[1][0][0][0]=2.5;D.blocks.push([[[9,9]],13]);D.trees=D.trees.filter(t=>t[0]!==1);D.open.add(2);D.name='b';D.fresh=[];D.made={x:1};D.f=()=>2
const c=changes(a,shot(D))
assert.deepEqual(Object.keys(c).sort(),['blocks','fresh','made','name','open','trees'])
assert.deepEqual(c.blocks.rows.put.map(q=>q[0]),[1]);assert.deepEqual(c.blocks.rows.add.map(q=>q[0]),[2]);assert.deepEqual(c.trees.rows.drop,[0]);assert.equal(c.made.value,'{"x":1}')
assert.deepEqual(apply(a.get('blocks'),c.blocks.rows),shot(D).get('blocks'))
assert.deepEqual(marks(c),marks(changes(a,shot(D))),'two runs, two numbers')
assert.equal(hash(''),0x811c9dc5);assert.equal(hash('a'),0xe40c292c)
// Another row, another number.
const before=marks(c).trees;D.trees[0][2]=7;assert.notEqual(marks(changes(a,shot(D))).trees,before)
console.log('ledger: 3000 random lists, '+full+' of them written in full, meshes, limits and D hold')
