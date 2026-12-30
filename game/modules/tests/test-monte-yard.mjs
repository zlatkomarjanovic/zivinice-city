// The yard behind HT Eronet and the pharmacy: the walk is free of houses and joins both streets.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {yardWalk,yardHeight,yardTrees} from './monte-yard.js'
import {pavingHeight} from './civic-walk.js'
const D=JSON.parse(readFileSync('../Assets/Street/world.json'))
const inside=(x,z,P)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++)if((P[i][1]>z)!==(P[j][1]>z)&&x<(P[j][0]-P[i][0])*(z-P[i][1])/(P[j][1]-P[i][1])+P[i][0])c=!c;return c}
const near=D.blocks.filter(([p])=>Math.hypot(p[0][0]+12,p[0][1]+285)<60)
let hit=0,area=0
for(let x=-34;x<8;x+=.25)for(let z=-314;z<-258;z+=.25)if(inside(x,z,yardWalk)){area++;const h=near.find(([p])=>inside(x,z,p));if(h){hit++;if(process.env.V)console.log(x,z,h[1])}}
assert(area>2000);assert(hit/area<.004,`${hit} of ${area} places of the walk lie in a house`)
for(const [x,z] of yardTrees){assert(!inside(x,z,yardWalk));assert(!near.some(([p])=>inside(x,z,p)),'Tree in a house')}
assert.equal(yardHeight(-19,-299.5),.262);assert.equal(pavingHeight(-19,-299.5),0.262);assert.equal(yardHeight(-28,-300),0)
console.log('PASS yard: '+area/16+' m2 of walk, '+hit+' overlaps')
