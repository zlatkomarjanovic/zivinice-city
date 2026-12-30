import assert from 'node:assert/strict'
import {patchGrid,boundsOf} from './patch-grid.js'

// Compare the conservative index with exhaustive testing at cell boundaries,
// inside thin seams and in empty cells. Equal heights must keep their order.
const rows=[]
for(let i=-18;i<18;i++)for(let j=-3;j<4;j++){
 const x0=i*4,z0=j*8
 rows.push({x0,x1:x0+(i%2?16:.012),z0,z1:z0+(j%2?8:18)})
}
const byCell=patchGrid(rows)
let tested=0
for(let x=-90;x<=90;x+=2)for(let z=-40;z<=52;z+=2){
 for(const e of [-.012,0,.006,.012,.015]){
  const a=x+e,b=z-e
  const matches=p=>a>=p.x0&&a<=p.x1&&b>=p.z0&&b<=p.z1
  assert.deepEqual(byCell(a,b).filter(matches),rows.filter(matches))
  tested++
 }
}
const near=boundsOf([[-16,1,35],[4,10,55],[3,-32,8]],2)
for(const [x,z] of [[-18,-34],[6,12],[-5,1]])assert.ok(near(x,z))
for(const [x,z] of [[-18.001,-34],[6,12.001],[6.1,1],[3,-34.1]])assert.ok(!near(x,z))
assert.equal(boundsOf([])(0,0),false)
console.log(tested+' queries matched exhaustive bounds checks')
