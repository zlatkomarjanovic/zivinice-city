// Bakes the walking mesh of the town from the solids, streets, pavements, fences and heights of
// the game (nav-town.mjs), without a browser:
//   node nav-bake.mjs                 the ground, about 10 minutes, then the files of the game
//   node nav-bake.mjs --box=x0,z0,x1,z1   only the squares of 320 m that touch this box, the rest stays
//   node nav-bake.mjs --files         only the files again (after a change of nav-core.js or nav-worker.js)
// The ground lies in ../Assets/Cooked/nav. The files of the game go into the same store as those
// of pack.cjs (asset-store.cjs), nav-files.js names them. Bake again after houses, fences or streets
// have moved. test: none of its own yet, see .venv/teams/o/done-libs-recast.md.
import {readFileSync,writeFileSync,mkdirSync,readdirSync,renameSync,existsSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
import {AREA,CS,CH,TILE,SPAN,AREA_TILES,ORIGIN,COARSE,GRID,pack,unpack} from './nav-format.js'
process.chdir(dirname(fileURLToPath(import.meta.url)))
const {floor,ceil,min,max,abs,hypot,round}=Math,out='../Assets/Cooked/nav/',WASM='node_modules/@recast-navigation/wasm/dist/recast-navigation.wasm.wasm'
const N=TILE*TILE,flag=n=>process.argv.find(a=>a.startsWith('--'+n+'='))?.slice(n.length+3)
const save=(file,data)=>{writeFileSync(file+'.tmp',data);renameSync(file+'.tmp',file)}
// How far a walker keeps from the middle of a fence line, beside its own half thickness.
const FENCE=.36,TRUNK=.42,WET=0

async function bake(){
 const {navTown}=await import('./nav-town.mjs'),{navCore,failed}=await import('./nav-core.js')
 let t=performance.now()
 const n=await navTown(),{D,span,ground,blocked,wet,area,kerb}=n
 console.log('town of the game in '+round((performance.now()-t)/1e3)+' s, '+n.pieces.length+' pieces of fence')
 // Where somebody ever walks: round the houses and along the streets and paths.
 const wanted=new Set(),need=(x,z,r)=>{for(let i=floor((x-r-ORIGIN[0])/SPAN);i<=floor((x+r-ORIGIN[0])/SPAN);i++)for(let j=floor((z-r-ORIGIN[1])/SPAN);j<=floor((z+r-ORIGIN[1])/SPAN);j++)if(i>=0&&j>=0&&i<250&&j<188)wanted.add(i*1000+j)}
 for(const [p] of D.blocks)for(const [x,z] of p)need(x,z,26)
 for(const [,,p] of D.roads)for(let i=1;i<p.length;i++){const [a,b]=p[i-1],[c,d]=p[i],l=hypot(c-a,d-b),m=ceil(l/16)||1;for(let k=0;k<=m;k++)need(a+(c-a)*k/m,b+(d-b)*k/m,18)}
 const box=flag('box')?.split(',').map(Number)
 const Q=SPAN*AREA_TILES,outside=(u,v)=>box&&(ORIGIN[0]+(u+1)*Q<box[0]||ORIGIN[0]+u*Q>box[2]||ORIGIN[1]+(v+1)*Q<box[1]||ORIGIN[1]+v*Q>box[3])
 const areas=new Map();for(const k of wanted){const i=floor(k/1000),j=k%1000;if(outside(floor(i/AREA_TILES),floor(j/AREA_TILES)))continue;const a=floor(i/AREA_TILES)+'_'+floor(j/AREA_TILES);if(!areas.has(a))areas.set(a,[]);areas.get(a).push([i,j])}
 console.log(wanted.size+' tiles of '+SPAN+' m, now '+[...areas.values()].reduce((q,l)=>q+l.length,0)+' in '+areas.size+' squares')
 // Tries whether Detour can make polygons of a tile. Each try lies at a place of its own.
 let core=null,tries=0
 async function attempt(row,others){
  if(!core||tries>7900){core=await navCore({wasm:readFileSync(WASM)});tries=0}
  const tx=tries%200,ty=floor(tries/200),move=r=>({...r,tx,ty});tries++
  const mine=move(row),s=core.add(mine,others.filter(o=>o!==row&&o.tx===row.tx&&o.ty===row.ty).map(move));core.leave([mine]);return s
 }
 const stat={tiles:0,layers:0,fine:0,calm:0,bad:0,cells:{}}
 // One tile: the lower floor, and the deck of a bridge above it where people can pass below.
 function tile(tx,ty){
  const x0=ORIGIN[0]+tx*SPAN,z0=ORIGIN[1]+ty*SPAN,at=i=>x0+(i+.5)*CS,to=j=>z0+(j+.5)*CS
  let decks=false
  for(let j=0;j<=16&&!decks;j++)for(let i=0;i<=16&&!decks;i++){const x=x0+i*2,z=z0+j*2;if(span.height(x,z,99)-span.grade(x,z)>.25)decks=true}
  const cells=new Uint8Array(N),up=decks?new Uint8Array(N):null,low=new Float32Array(decks?N:0),high=new Float32Array(decks?N:0)
  const kind=(x,z)=>blocked(x,z)?0:wet(x,z)?0:area(x,z)||AREA.open
  if(decks)for(let j=0,k=0;j<TILE;j++)for(let i=0;i<TILE;i++,k++){
   const x=at(i),z=to(j),g=ground(x,z),a=span.height(x,z,0)||0,b=span.height(x,z,99)||0,shut=blocked(x,z)
   const deck=()=>{const q=area(x,z);return kerb.gap(x,z)<0?AREA.street:q===AREA.rail?AREA.rail:AREA.paved}
   if(b-a<.3){low[k]=g+a;cells[k]=shut||span.blocked(x,z,a)?0:a-span.grade(x,z)>.3?deck():wet(x,z)?0:area(x,z)||AREA.open}
   else if(b-a<2.1){low[k]=g+b;cells[k]=shut||span.blocked(x,z,b)?0:deck()}
   else{low[k]=g+a;cells[k]=shut||span.blocked(x,z,a)||wet(x,z)?0:area(x,z)||AREA.open;high[k]=g+b;up[k]=shut||span.blocked(x,z,b)?0:deck()}
  }else{
   // Metre by metre, and every cell only where the corners differ. Walls carry .48 m of a body, so nothing falls through.
   const M=4,W=TILE/M+1,corner=new Uint8Array(W*W)
   for(let j=0;j<W;j++)for(let i=0;i<W;i++)corner[j*W+i]=kind(at(i*M),to(j*M))
   for(let j=0;j<W-1;j++)for(let i=0;i<W-1;i++){
    const c=corner[j*W+i],same=c===corner[j*W+i+1]&&c===corner[j*W+W+i]&&c===corner[j*W+W+i+1]
    for(let v=0;v<M;v++)for(let u=0;u<M;u++)cells[(j*M+v)*TILE+i*M+u]=same||!(u|v)?c:kind(at(i*M+u),to(j*M+v))
   }
  }
  // Fences and trunks, drawn as lines and discs.
  const disc=(l,r)=>{for(let j=max(0,floor((min(l.a[1],l.b[1])-r-z0)/CS));j<=min(TILE-1,floor((max(l.a[1],l.b[1])+r-z0)/CS));j++)for(let i=max(0,floor((min(l.a[0],l.b[0])-r-x0)/CS));i<=min(TILE-1,floor((max(l.a[0],l.b[0])+r-x0)/CS));i++)if(cells[j*TILE+i]&&n.off(l,at(i),to(j))<r)cells[j*TILE+i]=0}
  for(const l of n.fences.box(x0-1,z0-1,x0+SPAN+1,z0+SPAN+1))disc(l,l.r+FENCE)
  for(const q of trees.get(tx*1000+ty)||[])if(!n.walkable(q[0],q[1]))disc({a:q,b:q},TRUNK)
  // Heights: every 2 m, and for each cell where that is not enough.
  const rows=[],put=(layer,cells,h)=>{
   if(!cells.some(v=>v))return
   const land=(x,z)=>ground(x,z)+span.grade(x,z);let base=1e9,fine=!!h,heights
   if(!h){
    const c=new Float64Array(GRID*GRID);for(let j=0;j<GRID;j++)for(let i=0;i<GRID;i++)c[j*GRID+i]=land(x0+i*COARSE*CS,z0+j*COARSE*CS)
    for(let j=0;j<GRID-1&&!fine;j++)for(let i=0;i<GRID-1&&!fine;i++){const k=j*GRID+i;if(abs((c[k]+c[k+1]+c[k+GRID]+c[k+GRID+1])/4-land(x0+(i+.5)*2,z0+(j+.5)*2))>.22)fine=true}
    if(fine){h=new Float32Array(N);for(let j=0,k=0;j<TILE;j++)for(let i=0;i<TILE;i++,k++)h[k]=land(at(i),to(j))}else h=c
   }
   const live=k=>!fine||cells[k];for(let k=0;k<h.length;k++)if(live(k)&&h[k]<base)base=h[k]
   heights=new Uint8Array(h.length);for(let k=0;k<h.length;k++)heights[k]=live(k)?max(0,min(254,round((h[k]-base)/CH))):0
   rows.push({tx,ty,layer,base,fine,heights,cells})
  }
  put(0,cells,decks?low:null);if(up)put(1,up,high)
  return rows
 }
 const trees=new Map();for(const [x,z] of D.trees)for(const [a,b] of new Set([[-1,-1],[1,-1],[-1,1],[1,1]].map(([u,v])=>[floor((x+u*.6-ORIGIN[0])/SPAN),floor((z+v*.6-ORIGIN[1])/SPAN)]))){const k=a*1000+b;if(!trees.has(k))trees.set(k,[]);const l=trees.get(k);if(!l.some(q=>q[0]===x&&q[1]===z))l.push([x,z])}
 // Detour counts at most 255 patches in a tile. A tile that is too much of a puzzle gets calmer ground:
 // small patches take the kind of ground around them. What is closed stays closed.
 function calm(cells,r){
  const src=cells.slice()
  for(let j=0,k=0;j<TILE;j++)for(let i=0;i<TILE;i++,k++)if(src[k]){
   const c=new Uint16Array(8);for(let v=-r;v<=r;v++)for(let u=-r;u<=r;u++){const a=i+u,b=j+v;if(a>=0&&b>=0&&a<TILE&&b<TILE)c[src[b*TILE+a]]++}
   let best=src[k];for(let q=1;q<8;q++)if(c[q]>c[best])best=q;cells[k]=best
  }
  // Holes a body cannot turn round in are filled with nothing.
  const s2=cells.slice();for(let j=1;j<TILE-1;j++)for(let i=1;i<TILE-1;i++){const k=j*TILE+i;if(s2[k]&&(!s2[k-1]&&!s2[k+1]||!s2[k-TILE]&&!s2[k+TILE]))cells[k]=0}
 }
 mkdirSync(out,{recursive:true})
 let done=0,total=[...areas.values()].reduce((q,l)=>q+l.length,0);t=performance.now();let last=t
 for(const [name,list] of areas){
  const rows=[];for(const [i,j] of list){rows.push(...tile(i,j));done++;stat.tiles++;if(performance.now()-last>3e4){last=performance.now();console.log(done+' of '+total+', '+round((last-t)/1e3)+' s')}}
  // Every tile is built once with Detour before it is kept.
  for(let k=rows.length-1;k>=0;k--){
   const r=rows[k];let s=await attempt(r,rows),step=0
   while(failed(s)&&step<4){calm(r.cells,++step);if(step>2)for(let q=0;q<N;q++)if(r.cells[q]===AREA.yard)r.cells[q]=AREA.open;s=await attempt(r,rows)}
   if(step)stat.calm++;if(failed(s)){stat.bad++;console.warn('no mesh for tile '+r.tx+','+r.ty+' layer '+r.layer+' status '+(s>>>0).toString(16));rows.splice(k,1);continue}
   stat.layers++;if(r.fine)stat.fine++;for(const c of r.cells)stat.cells[c]=(stat.cells[c]||0)+1
  }
  if(rows.length)save(out+name+'.nav',gzipSync(pack(rows),{level:9}))
 }
 console.log('baked in '+round((performance.now()-t)/1e3)+' s',JSON.stringify(stat))
}

// The worker with its library, the WebAssembly and the ground go into the store, nav-files.js names them.
async function files(){
 const require=createRequire(import.meta.url),{store}=require('./asset-store.cjs'),esbuild=require('esbuild')
 // The library also carries its WebAssembly as text. Ours comes as a file.
 const single={name:'single',setup(b){b.onResolve({filter:/^@recast-navigation\/wasm$/},()=>({path:'none',namespace:'none'}));b.onLoad({filter:/.*/,namespace:'none'},()=>({contents:'export default null'}))}}
 const js=(await esbuild.build({entryPoints:['nav-worker.js'],bundle:true,minify:true,write:false,format:'iife',target:'es2022',legalComments:'inline',plugins:[single],logOverride:{'empty-import-meta':'silent'}})).outputFiles[0].text
 const worker=store('nav-worker',Buffer.from(js),'js'),wasm=store('nav-recast',readFileSync(WASM),'wasm'),areas={}
 let bytes=0
 for(const f of readdirSync(out).filter(f=>f.endsWith('.nav')).sort()){const data=readFileSync(out+f);unpack(gunzipSync(data));const q=store('nav-'+f.slice(0,-4),data,'gz');areas[f.slice(0,-4)]=q.url;bytes+=q.bytes}
 save('nav-files.js','// Written by nav-bake.mjs. The files lie in the store of pack.cjs (/a/, on the file host online).\nexport const FILES='+JSON.stringify({worker:worker.url,wasm:wasm.url,areas},null,1)+'\n')
 console.log('files: worker '+worker.bytes+' bytes, recast '+wasm.bytes+', ground '+bytes+' in '+Object.keys(areas).length+' squares')
}
if(!process.argv.includes('--files'))await bake()
await files()
process.exit(0)
