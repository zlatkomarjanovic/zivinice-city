// Does a coarse level still show the same ground? Looks straight down on level 0 and on
// level 1 (or 2) of a cook and compares what lies on top at every point of a raster:
//   node engine/cook/lod-check.mjs --city=city-2 --box=-700,-1450,200,-200 [--cell=.25] [--level=1]
//   node engine/cook/lod-check.mjs --dir=.venv/lod/new --box=...      a dry run of tiles.rs (--no-pack)
// Reported is the share of road (asphalt and markings) that is something else from far, and
// of pavement, with the largest places. The kerbs that ran across the road in the first cook
// (kerb-data.js, paving-folds.js) are exactly this.
import {readFileSync,readdirSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {createRequire} from 'node:module'
import {decodeTile} from '../format.js'
const where=createRequire(import.meta.url)('./where.cjs')
const opt=(n,d)=>(process.argv.find(v=>v.startsWith(`--${n}=`))||`--${n}=${d}`).slice(n.length+3)
const cell=+opt('cell',.25),level=+opt('level',1),box=opt('box','-700,-1450,200,-200').split(',').map(Number)
const dir=opt('dir',''),city=where.city,span=level===2?512:128
const rows=JSON.parse(readFileSync(city+'mat/materials.json')).rows
const kind=new Uint8Array(65536);for(const r of rows)kind[r.id]=r.class==='asphalt'||r.class==='marking'?1:r.class==='paving'?2:r.class==='grass'||r.class==='soil'||r.class==='gravel'?3:4
const names=['','cesta','plocnik','zemlja','ostalo']
const open=dir?((d=>(l,i,j)=>{const f=`${d}/${l}_${i}_${j}.bin`;return existsSync(f)?readFileSync(f):null})(existsSync(dir+'/.raw')?dir+'/.raw':dir))
 :(map=>(l,i,j)=>{const t=map.get(`${l}_${i}_${j}`);return t?gunzipSync(readFileSync(city+t)):null})(new Map(JSON.parse(readFileSync(city+'city.json')).tiles.map(t=>[`${t.level}_${t.i}_${t.j}`,t.file])))
const nx=Math.round((box[2]-box[0])/cell),nz=Math.round((box[3]-box[1])/cell)
// Highest opaque ground within reach of the ground: roofs and crowns do not matter here, so only ground kinds count.
function raster(l){
 const top=new Float32Array(nx*nz).fill(-1e9),what=new Uint8Array(nx*nz),s=l===2?512:128
 for(let i=Math.floor(box[0]/s);i*s<box[2];i++)for(let j=Math.floor(box[1]/s);j*s<box[3];j++){
  const file=open(l,i,j);if(!file)continue
  const {head:h,vertex,index,wide}=decodeTile(file.buffer.slice(file.byteOffset,file.byteOffset+file.length)),p=new Uint16Array(vertex),ix=wide?new Uint32Array(index):new Uint16Array(index)
  const X=v=>(h.base[0]+p[v*12]*h.step-box[0])/cell-.5,Y=v=>h.base[1]+p[v*12+1]*(h.stepY||h.step),Z=v=>(h.base[2]+p[v*12+2]*h.step-box[1])/cell-.5
  for(let k=0;k<ix.length;k+=3){
   const m=kind[p[ix[k]*12+3]];if(m>3||!m)continue
   const a=X(ix[k]),b=Z(ix[k]),c=X(ix[k+1]),d=Z(ix[k+1]),e=X(ix[k+2]),f=Z(ix[k+2]),q=(d-f)*(a-e)+(e-c)*(b-f);if(q>-1e-6)if(q<1e-6)continue
   const y0=Y(ix[k]),y1=Y(ix[k+1]),y2=Y(ix[k+2])
   for(let z=Math.max(0,Math.ceil(Math.min(b,d,f)));z<=Math.min(nz-1,Math.floor(Math.max(b,d,f)));z++)for(let x=Math.max(0,Math.ceil(Math.min(a,c,e)));x<=Math.min(nx-1,Math.floor(Math.max(a,c,e)));x++){
    const u=((d-f)*(x-e)+(e-c)*(z-f))/q,v=((f-b)*(x-e)+(a-e)*(z-f))/q;if(u<0||v<0||u+v>1)continue
    const y=u*y0+v*y1+(1-u-v)*y2,o=z*nx+x;if(y>top[o]){top[o]=y;what[o]=m}
   }}}
 return {top,what}
}
const near=raster(0),far=raster(level),table=[0,1,2,3].map(()=>[0,0,0,0,0]),spots=new Map
// A shifted outline of one raster step is no fault: a point counts when its whole surrounding differs.
for(let z=1;z<nz-1;z++)for(let x=1;x<nx-1;x++){
 const o=z*nx+x,a=near.what[o],b=far.what[o];if(!a)continue
 let bad=a!==b;if(bad)for(let j=-1;j<2&&bad;j++)for(let i=-1;i<2;i++)if(near.what[o+j*nx+i]===b||far.what[o+j*nx+i]===a){bad=false;break}
 table[a][bad?b:a]++
 if(bad&&a===1){const k=Math.floor(x*cell/12)+','+Math.floor(z*cell/12);spots.set(k,(spots.get(k)||0)+1)}
}
const m2=n=>Math.round(n*cell*cell)
for(const a of [1,2,3]){const all=table[a].reduce((s,v)=>s+v,0);console.log(names[a].padEnd(9),String(m2(all)).padStart(8),'m2 izbliza; izdaleka drukcije:',[0,1,2,3].filter(b=>b!==a).map(b=>`${names[b]||'nista'} ${m2(table[a][b])}`).join(', '),`(${((all-table[a][a])*100/Math.max(all,1)).toFixed(3)} %)`)}
console.log('najvece greske na cesti (x,z polja 12 m, m2):',[...spots].sort((a,b)=>b[1]-a[1]).slice(0,12).map(([k,n])=>{const [i,j]=k.split(',').map(Number);return `${Math.round(box[0]+i*12+6)},${Math.round(box[1]+j*12+6)}: ${m2(n)}`}).join('  '))
