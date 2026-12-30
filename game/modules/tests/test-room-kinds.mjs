import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {prepareSchools} from './schools.js'
import {roomKinds,KINDS,KNOWN,word} from './room-kinds.js'
const json=f=>JSON.parse(readFileSync(new URL('../Assets/'+f,import.meta.url)))
const D=json('Street/world.json'),shops=json('shops.json'),corridor=json('Street/corridor.json'),links=json('Street/homes.json').links
prepareSchools(D)
const k=roomKinds({blocks:D.blocks,shops,corridor,links}),byId=new Map(D.blocks.map(b=>[b[1],b[0]])),of=id=>k.of(byId.get(id)).kind
const count=k.count();console.table(count)
console.table([...k.sure].filter(([p])=>p).slice(0,60).map(([p,v])=>({kind:v.kind,name:v.name,why:v.why,x:Math.round(p[0][0]),z:Math.round(p[0][1])})))
console.table([...k.fronts].flatMap(([p,l])=>l.map(f=>({kind:f.kind,name:f.name,x:Math.round(f.x),z:Math.round(f.z)}))))
for(const n of Object.keys(count))assert(KINDS.includes(n),n)
assert.equal(Object.values(count).reduce((a,b)=>a+b,0),D.blocks.length)
// Everybody knows these.
for(const id of [198669880,198669888,238690823,464376108,455118495,198669882,198669884])assert.equal(of(id),'school','škola '+id)
for(const id of [198669875,550397502,1157744346,222765623])assert.equal(of(id),'mosque','džamija '+id)
for(const id of [198670558,238691771])assert.equal(of(id),'church')
for(const id of [238952408,944704830])assert.equal(of(id),'bank','banka '+id)
assert.equal(of(-201231),'health','Dom zdravlja')
assert.equal(of(198669873),'townhall');assert.equal(of(238953628),'sports');assert.equal(of(198669879),'culture');assert.equal(of(835820898),'market')
for(const id of [123452436,885024105,885025216,222765620,966830326])assert.equal(of(id),'station','pumpa '+id)
// Every named or tagged place of its kind lies in a building of that kind.
for(const [name,tag,x,z] of shops){
 const want={cafe:'cafe',pub:'cafe',bank:'bank',clinic:'health',pharmacy:'pharmacy',bakery:'bakery',car_repair:'workshop'}[tag];if(!want)continue
 const p=k.nearest(x,z,9);if(!p){console.log('nema zgrade kod',tag,name,x,z);continue}
 assert.equal(k.of(p,{x,z}).kind,want,`${tag} ${name} ${x},${z}`)
}
assert.equal(word('Džamija Ciljuge'),'mosque');assert.equal(word('Gimnazija'),'school')
assert(count.home>7000&&count.school>=7,JSON.stringify(count))
assert.equal(k.of([[0,0],[20,0],[20,14],[0,14]],{storeys:5}).kind,'block')
assert.equal(k.of([[0,0],[10,0],[10,9],[0,9]],{storeys:2}).kind,'home')
console.log('room kinds ok',KNOWN.size)
