// The ground of a piece of town from above, by class, with the faults on it (world-audit.mjs --map=x,z,size).
import {createRequire} from 'node:module'
import {writeFileSync} from 'node:fs'
import {C} from './world-audit-load.mjs'
import {Tile,TILE,CELL,PAD,W} from './world-audit-tile.mjs'
const COL={0:[255,0,255],[C.GRASS]:[126,176,96],[C.ASPH]:[72,72,80],[C.PAVE]:[202,192,176],[C.GRAVEL]:[165,150,120],[C.SOIL]:[130,95,60],[C.HARD]:[172,172,190],[C.KERB]:[245,240,150],[C.PITCH]:[60,140,120],[C.OTHER]:[206,150,200],[C.WATER]:[90,140,210]}
const THING={[C.FENCE]:[0,40,210],[C.GATE]:[0,170,255],[C.POLE]:[255,120,0],[C.SIGN]:[255,170,0],[C.PLANT]:[10,120,20],[C.BENCH]:[255,0,120],[C.BIN]:[255,0,120],[C.STAIRS]:[90,60,40],[C.TABLE]:[150,40,160],[C.YARD]:[150,120,60]}
export async function draw(S,range,faults,[x,z,size=128],file){
 const sharp=createRequire(import.meta.url)('sharp'),k=Math.min(6,Math.max(1,Math.floor(1500/(size/CELL)))),n=Math.round(size/CELL),px=Buffer.alloc(n*n*3,200),T=new Tile(S),x0=x-size/2,z0=z-size/2
 for(let tz=0;tz<S.ix.nz;tz++)for(let tx=0;tx<S.ix.nx;tx++){
  T.build(tx,tz)
  for(let b=PAD;b<W-PAD;b++)for(let a=PAD;a<W-PAD;a++){
   const u=Math.floor((T.x0+(a+.5)*CELL-x0)/CELL),v=Math.floor((T.z0+(b+.5)*CELL-z0)/CELL);if(u<0||v<0||u>=n||v>=n)continue
   const i=b*W+a;let c=COL[T.tc[i]]||[255,0,0]
   if(T.depth[i]>0&&T.tc[i]===C.ASPH)c=[48,48,56]
   if(T.mark[i]>=0)c=[255,255,255]
   if(T.solid[i]>=0)c=c.map((q,j)=>(q+(S.solids[T.solid[i]].open?[90,90,255]:[230,80,70])[j])>>1)
   if(T.obs[i]>=0)c=[110,0,0]
   if(T.thing[i]>=0)c=THING[T.tcls[i]]||[90,0,160]
   px.set(c,(v*n+u)*3)
  }
  for(const t of S.treeGrid.near([T.cx,T.cz,T.cx+TILE,T.cz+TILE])){const u=Math.floor((S.trees[t][0]-x0)/CELL),v=Math.floor((S.trees[t][2]-z0)/CELL);for(let q=-1;q<2;q++)for(let w=-1;w<2;w++)if(u+q>=0&&v+w>=0&&u+q<n&&v+w<n)px.set([0,80,0],((v+w)*n+u+q)*3)}
 }
 const inside=faults.filter(f=>f.x>x0&&f.x<x0+size&&f.z>z0&&f.z<z0+size),s=n*k,esc=t=>t.replace(/[<>&]/g,'')
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}">${inside.map(f=>{const u=(f.x-x0)/CELL*k,v=(f.z-z0)/CELL*k;return `<circle cx="${u}" cy="${v}" r="9" fill="none" stroke="#ff0030" stroke-width="2.5"/><text x="${u+11}" y="${v+4}" font-size="12" font-family="Arial" fill="#fff" stroke="#000" stroke-width="2.6" paint-order="stroke">${esc(f.cat)}</text>`}).join('')}</svg>`
 const pic=await sharp(px,{raw:{width:n,height:n,channels:3}}).resize(s,s,{kernel:'nearest'}).png().toBuffer()
 await sharp(pic).composite([{input:Buffer.from(svg)}]).png().toFile(file)
 return `${file}: ${size} m around ${x}, ${z}, north is up, ${inside.length} faults`
}
