import assert from 'node:assert/strict'
import {autoScale,STEPS} from './auto-scale.js'
const run=cost=>{let t=0,said=0;const a=autoScale({on:()=>true,apply(){},say(){said++}});a.tick(0,true);for(let i=0;i<3000;i++){t+=cost(a.factor);a.tick(t,false)}return [a.factor,said]}
assert.deepEqual(run(()=>16),[1,0]);assert.deepEqual(run(f=>60*f*f),[STEPS[2],2]);assert.deepEqual(run(()=>50),[1,2])
console.log('auto scale ok')
