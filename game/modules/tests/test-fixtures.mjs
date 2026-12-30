import assert from 'node:assert/strict'
import * as T from 'three'
import {addFixture,fixtureGrid,floorBand} from './fixture-lights.js'
const grid=fixtureGrid(),city=new T.Scene()
const camera=new T.Vector3(122,3,-262)
assert.equal(grid.update(city,camera),0)
addFixture(city,{x:113,y:3,z:-267},0xffddab,5,2.62,.35)
addFixture(city,{x:115,y:3,z:-266},0xffeecc,5.5,2.62,.35)
addFixture(city,{x:251,y:4,z:339},0xffddab,4,1.1)
assert.equal(grid.update(city,camera),2)
const u=grid.uniforms,lookup=u.fixtureIndex.value
const ids=(x,z,y=3)=>{
 const a=Math.floor((x-u.fixtureOrigin.value.x)/1.5)
 const b=Math.floor((z-u.fixtureOrigin.value.y)/1.5)+96*floorBand(y,u.fixtureFloor.value)
 return Array.from(lookup.image.data.subarray((b*96+a)*8,(b*96+a+1)*8))
}
assert.deepEqual(ids(114,-266).slice(0,3),[1,2,0])
assert.equal(u.indoorLamp.value,1)
assert.equal(ids(114,-266,12)[0],0)
assert.equal(ids(114,-266,-1)[0],1)
const version=lookup.version
for(let i=0;i<8;i++){camera.x+=1;grid.update(city,camera)}
assert.equal(lookup.version,version)
camera.set(246,0,344);assert.equal(grid.update(city,camera),1)
assert.deepEqual(ids(250,339).slice(0,2),[1,0])
assert.equal(u.indoorLamp.value,0)
for(let j=0;j<16;j++)addFixture(city,{x:250,y:5,z:343},0xffffff,6,2+j)
assert.equal(grid.update(city,camera),17)
assert(ids(250,343).every(i=>i>=10&&i<=17))
assert.equal(grid.update(city,camera.set(-1000,0,2100)),0)
console.log('PASS local light grid, overlap, no upload on small motion, eviction and tunnel falloff')
