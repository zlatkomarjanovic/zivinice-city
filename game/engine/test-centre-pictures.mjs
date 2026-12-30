import assert from 'node:assert/strict'
import {centrePictures} from './centre-pictures.js'
import {fileDesk} from './file-desk.js'

const files=['asphalt_02','grass_ground','white','vitrine','unknown']
const images=Object.fromEntries(files.map(url=>[url,{url}]))
let asked=[],decoded=[]
const loader=centrePictures({ahead:async list=>{asked=list}},images,{},async s=>{
 decoded.push(s.url)
 return {image:s.url}
})
assert.deepEqual(asked.sort(),files.slice(0,-1).sort())
assert.equal(decoded.length,3)
for(const key of files)assert.equal((await loader(images[key])).image,key)
assert.deepEqual(decoded.sort(),files.slice().sort())
const desk=fileDesk({fetch:async()=>{throw Error('worker already loading')}})
desk.claimed('tile.zt')
await desk.ahead(['tile.zt'])
assert.equal(desk.has('tile.zt'),false)
console.log('PASS first view only, bounded decode, reuse and worker ownership')
