// program-age.cjs: a listed shader program whose own lines are gone from the sources is out
// of date and is left out of the build. Lines that three.js or a template made say nothing.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const age=createRequire(import.meta.url)('./program-age.cjs')
const own=' float zvLevelOfAProbe=mix(.765,.672,w);'
const list={version:2,lines:['#version 300 es','precision highp float;','float made12by3three=1.;'],programs:[{v:[0,1],f:[0,1,2]}]}
age.mark(list)
assert.ok(Array.isArray(list.s))
assert.equal(age.fresh(list).old,0,'nothing of its own, so nothing can be out of date')
// A line that was in the sources when the list was recorded and is in none of them now.
const gone=structuredClone(list);gone.lines.push(own);gone.s.push(3);gone.programs.push({v:[0,1],f:[0,3]})
const {list:kept,old}=age.fresh(gone)
assert.equal(old,1);assert.equal(kept.programs.length,1);assert.deepEqual(kept.programs[0].f,[0,1,2])
console.log('program age ok')
