import assert from 'node:assert/strict'
import {signedField} from './district-sdf.js'
const square=[[1,1],[4,1],[4,4],[1,4],[1,1]]
const field=signedField([[square,1]],0,20,0,0)
assert.equal(field[3*20+1],136)
assert.equal(field[3*20+2],120)
assert.equal(field[0],161)
assert.deepEqual(field,signedField([[square.slice().reverse(),1]],0,20,0,0))
assert.ok(signedField([[square,1]],1,20,0,0).every(x=>x===255))
