// Every small thing of the town that a car can hit: what it counts as and how it gives way. None
// of them may break into bricks unless it is a walled building.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {CLASS,GOODS,goodOf,judge,family,give,solid,solidStep,throwBy} from './crash-props.js'
const {materials,things}=JSON.parse(readFileSync('./test-crash-props.json'))
const count={},sample={},wrong=[]
const M=1500,V=14
for(const [id,long,thin,area,r,top,mats,n,x,z] of things){
 const list=[];for(let i=0;i<mats.length;i+=2)list.push([...materials[mats[i]],mats[i+1]])
 const kind=judge({m:{long,thin,area,round:r>0,r:r||long/2},id,top,mats:list}),c=CLASS[kind],f=family(list)
 assert(c,'unknown class '+kind);count[kind]=(count[kind]||0)+n
 sample[kind]??=[x,z]
 const say=why=>wrong.push(why+': '+[kind,id,long,thin,top,x,z,list.slice(0,3).map(a=>a[1]+' '+a[2])].join(' '))
 if(kind==='house'&&(area<1.2&&top<2.4||top<2&&top>.12))say('too small for a house')
 if(kind==='house'&&f.all&&f.metal+f.wood+f.leaf+f.bark+f.plastic+f.glass>.8&&area<14)say('a house without walls')
 if(thin<.7&&long<.7&&(kind==='house'||kind==='shed'))say('a post as a building')
 if(/^(metal|plastic|wood)$/.test(c.mat)&&c.bits.includes('stone'))say('stones out of '+c.mat)
}
console.log('  how the things of the town react to a car of 1.5 t at 50 km/h:')
for(const [k,n] of Object.entries(count).sort((a,b)=>b[1]-a[1])){
 const c=CLASS[k],g=give(c,M,V)
 console.log('  '+String(n).padStart(6)+'  '+k.padEnd(17)+c.what.padEnd(7)+(g.holds?'holds':'gives way, car keeps '+Math.round(g.keep*100)+' %').padEnd(29)+c.bits.join(' ')+'  e.g. '+sample[k])
}
assert.equal(wrong.length,0,wrong.length+' wrong\n'+wrong.slice(0,20).join('\n'))
// The town really has them, and posts are the most frequent.
assert(count.post_metal>2000&&count.fence_wood+count.fence_metal>100&&count.bollard_concrete>50)
for(const [rx,kind] of GOODS)assert(CLASS[kind],String(rx))
for(const [n,k] of [['fence_planks_a','fence_wood'],['prop_bin','bin'],['prop_bench','bench'],['fuel_dispenser','pump'],['fence_blockwall','fence_stone']])assert.equal(goodOf(n)?.kind,k,n)
assert.equal(goodOf('wall_plaster'),null)
// What small things take from a car, by their mass and joint.
const keep=(k,v)=>give(CLASS[k],M,v/3.6).keep
assert(keep('bin',50)>.95&&keep('chair',30)>.95,'a bin hardly slows a car')
assert(keep('post_metal',50)>.85&&keep('post_metal',50)<keep('bin',50),'a post costs more than a bin')
assert(keep('fence_stone',50)<.8&&keep('fence_stone',90)>keep('fence_stone',50))
assert(give(CLASS.bollard_concrete,M,3).holds,'a concrete bollard holds at walking pace')
for(const k of ['tree','column','mass','shed'])assert(give(CLASS[k],M,30).holds)
// Whatever flies comes to rest on the ground, lying, not in it and not through it.
let seed=3;const rnd=()=>(seed=seed*16807%2147483647)/2147483647
for(const [k,hx,hy,hz] of [['bin',.22,.5,.22],['post_metal',.06,2,.06],['fence_wood',.75,.75,.04],['bench',.9,.42,.27],['pump',.69,.95,.37],['container',.7,.65,.55]])for(const v of [6,14,28]){
 const b=solid({y:hy+.02,hx,hy,hz,round:k==='bin'?1:0});throwBy(b,CLASS[k],0,-1,v,M,rnd)
 let t=0,top=0;for(;t<9.5&&!b.done;t+=1/60){solidStep(b,1/60,()=>0);top=Math.max(top,b.y);assert(Number.isFinite(b.x+b.y+b.z+b.w))}
 assert(b.done,k+' never rests');assert(b.y>Math.min(hx,hy,hz)*.6&&b.y<Math.max(hx,hy,hz)+.1,k+' rests at '+b.y);assert(top<6&&-b.z<100,k+' flies '+top+' '+b.z)
}
// What scars.js keeps on a tile of the town must not carry a name that city.js uses
// for something else: on 25 December t.near was both a map and a number, and the frame died.
{const scars=readFileSync('engine/scars.js','utf8'),city=readFileSync('engine/city.js','utf8')
 for(const [,n] of scars.matchAll(/\bt\.(\w+)\?\?=/g))assert(!new RegExp('\\bt\\.'+n+'\\s*[|&]?=(?!=)').test(city),'t.'+n+' of scars.js is also written by city.js')}
console.log('PASS '+Object.values(count).reduce((a,b)=>a+b)+' small things classified, none breaks like a house; masses, joints, rest')
