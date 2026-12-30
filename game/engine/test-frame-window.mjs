import assert from 'node:assert/strict'
import {frameWindow} from './frame-window.js'
const w=frameWindow(600)
assert.equal(w.read(),null)
for(let i=0;i<=600;i++)w.push(i*1000/60)
assert.deepEqual(w.read(),{count:600,ms:10000,fps:60,p95:16.67,p99:16.67,worst:16.67,slow:0,hitches:0})
w.push(10100)
assert.equal(w.read().hitches,1)
w.push(10200,false)
w.push(120000)
assert.equal(w.read().worst,100)
for(let i=1;i<=600;i++)w.push(120000+i*1000/60)
assert.equal(w.read().hitches,0)
