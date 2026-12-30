import {encodeTile,decodeTile,octEncode,octDecode} from './format.js'
import assert from 'node:assert/strict'
let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647
for(const n of [3,300,70000]){
 const pos=new Uint16Array(n*3).map(()=>r()*65536),mat=new Uint16Array(n).map(()=>r()*900),nor=new Int16Array(n*2),uv=new Float32Array(n*2).map(()=>(r()-.5)*4000),col=new Uint8Array(n*4).map(()=>r()*256)
 for(let k=0;k<n;k++){let v=[r()-.5,r()-.5,r()-.5];const l=Math.hypot(...v);v=v.map(q=>q/l);const o=octEncode(...v);nor.set(o,k*2);const d=octDecode(...o);assert(v.every((q,i)=>Math.abs(q-d[i])<2e-4))}
 const m=Math.floor(n*1.5/3)*3||3,idx=new Uint32Array(m).map(()=>Math.floor(r()*n)),rows=new Uint8Array(52).map(()=>r()*256)
 const d=decodeTile(encodeTile({i:-3,j:4,level:0,base:[-384,-10,512],step:1/256,parts:[{cls:0,i0:0,ni:m}],sets:[{proto:1,count:2,off:0}],pos,mat,nor,uv,col,idx,rows}).buffer)
 const a=new Uint16Array(d.vertex),q=new Int16Array(d.vertex),f=new Float32Array(d.vertex),c=new Uint8Array(d.vertex),x=d.wide?new Uint32Array(d.index):new Uint16Array(d.index)
 for(let k=0;k<n;k++){for(let i=0;i<3;i++)assert.equal(a[k*12+i],pos[k*3+i]);assert.equal(a[k*12+3],mat[k]);for(let i=0;i<2;i++){assert.equal(q[k*12+4+i],nor[k*2+i]);assert.equal(f[k*6+3+i],uv[k*2+i])}for(let i=0;i<4;i++)assert.equal(c[k*24+20+i],col[k*4+i])}
 for(let k=0;k<m;k++)assert.equal(x[k],idx[k]);assert.deepEqual(new Uint8Array(d.rows),rows)
}
console.log('tile format: exact round trip for 3, 300 and 70000 vertices')
