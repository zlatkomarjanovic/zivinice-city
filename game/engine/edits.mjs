// Writes engine/edits.js: what the finished tiles still show although a module draws it
// itself since the cook. Run it after a change of the list below, it takes seconds:
//   node engine/edits.mjs
// The list belongs to one cook (its source hash). After the next cook the same things are
// live by themselves (userData.live, RULES in cook/export.js) and the file has no effect.
import {readFileSync,writeFileSync,openSync,readSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const {signalShift}=await import('../signals.js')
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
// owner and name as in the dump (raw/scene.json), what: why it is drawn by its module now.
export const TAKEN=[
 {owner:'portico',name:/^Kapija \//,what:'leaves of the mosque portal, they open'},
 {owner:'mosque-mesh',name:/< Islamski centar · prednja kupola$/,what:'front shell of the mosque, it steps aside for the hall'},
 {owner:'church',name:/(^|< )Vrata( <|$)/,what:'leaves of the church doors, they open'},
 {owner:'promenade',name:/< duhan$/,what:'the kiosk, opened for the seller (kiosk.js)'},
 {owner:'signals',name:/prop_sign_/,what:'signs, placed by sign-plan.js'},
 {owner:'signals',name:/^$/,material:/^signals:canvas$/,tris:[8],what:'plates under four yield signs'},
 // Balls of 20 and 80 flat triangles that are leaves, fruit and smooth balls now (round-kit.js).
 {owner:'pijaca',name:/^Pijaca · fruit/,tris:[20],ball:true,what:'fruit of the market'},
 {owner:'walk-end',name:/./,tris:[18,20],ball:true,what:'greenery and knobs of the first street'},
 {owner:'walk-start',name:/./,tris:[80],ball:true,what:'balls and greenery at the start of the walk'},
 {owner:'schools',name:/./,tris:[80],ball:true,what:'shrubs and flowers of the schools'}
]
// Things that stand elsewhere now, still in the tiles: x, z, turn, half sizes along u and v, height, shift.
export const MOVED=[{owner:'signals',material:/^signals:MeshStandard$/,...signalShift}]
// Whole materials: everything in the tiles that has them.
export const GONE=[/^foliage#/]   // domes and boxes that are shrubs now (mounds.js)
// Whole prototypes of the tiles, every placement.
export const PROTOS=[/^prop_sign_(yield|priority|stop)$/,/^Bulevar · (Šimšir|Tuja|Šaš)/,/^Cvjećara Seka \/ leaf/]

const raw='../Assets/Cooked/raw/',S=JSON.parse(readFileSync(raw+'scene.json','utf8')),city=JSON.parse(readFileSync('../Assets/Cooked/city/city.json','utf8'))
const bin=openSync(raw+'geo.bin'),floats=(at,n)=>{const b=Buffer.alloc(n*4);readSync(bin,b,0,n*4,at);return new Float32Array(b.buffer,b.byteOffset,n)}
const mul=(a,b)=>{const o=new Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o}
// The tiles know the row of the material table, not the number in the dump.
const TABLE=JSON.parse(readFileSync('engine/cook/material-map.json','utf8')),row=m=>TABLE[m].id
function box(m,lo,hi,pad=.03){
 // Rows that take a world point into -1 to 1 of the padded box.
 const len=[0,1,2].map(c=>Math.hypot(m[c*4],m[c*4+1],m[c*4+2])||1e-9),mid=lo.map((a,k)=>(a+hi[k])/2),half=lo.map((a,k)=>(hi[k]-a)/2*len[k]+pad)
 const at=[0,1,2].map(r=>m[r]*mid[0]+m[4+r]*mid[1]+m[8+r]*mid[2]+m[12+r]),out=[],r2=v=>+v.toPrecision(8)
 for(let c=0;c<3;c++){const n=[0,1,2].map(r=>m[c*4+r]/len[c]/half[c]);out.push(...n.map(r2),r2(-(n[0]*at[0]+n[1]*at[1]+n[2]*at[2])))}
 const reach=[0,1,2].map(r=>[0,1,2].reduce((s,c)=>s+Math.abs(m[c*4+r]/len[c])*half[c],0))
 return {row:out,lo:at.map((a,k)=>a-reach[k]),hi:at.map((a,k)=>a+reach[k])}
}
export function collect(){
 const boxes=[],count={}
 for(const kind of ['meshes','sets'])for(const o of S[kind]){
  const mats=o.mat!=null?[o.mat]:(o.groups||[]).map(g=>g[2]),g=S.geos[o.geo],tris=(g.index?g.index[1]:g.pos[1])/3
  const rule=TAKEN.find(t=>t.owner===o.owner&&t.name.test(o.name)&&(!t.material||mats.some(m=>t.material.test(S.materials[m]?.key?.split('#')[0])||t.material.test(S.materials[m]?.name||'')))&&(!t.tris||t.tris.includes(tris)&&(kind==='sets'||t.tris[0]===8)))
  if(!rule)continue
  const p=floats(g.pos[0],g.pos[1]*3),lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let i=0;i<p.length;i++){lo[i%3]=Math.min(lo[i%3],p[i]);hi[i%3]=Math.max(hi[i%3],p[i])}
  const list=kind==='meshes'?[o.m]:Array.from({length:o.count},(_,i)=>[...floats(o.matrices+i*64,16)]).map(m=>o.m?mul(o.m,m):m)
  for(const m of list){
   // How far the corners really are from the middle of the box.
   const mid=lo.map((a,k)=>(a+hi[k])/2);let far=0
   if(rule.ball)for(let i=0;i<p.length;i+=3){const d=[p[i]-mid[0],p[i+1]-mid[1],p[i+2]-mid[2]];far=Math.max(far,Math.hypot(...[0,1,2].map(r=>m[r]*d[0]+m[4+r]*d[1]+m[8+r]*d[2])))}
   for(const mat of mats)boxes.push({far,mat:row(mat),what:rule.what,ball:rule.ball,...box(m,lo,hi)})
  }
  count[rule.what]=(count[rule.what]||0)+tris*list.length
 }
 return {boxes,count}
}
export function lists(){
 const {boxes,count}=collect(),moves=MOVED.map(w=>{
  const c=Math.cos(w.yaw),s=Math.sin(w.yaw),mat=S.meshes.find(o=>o.owner===w.owner&&w.material.test(S.materials[o.mat]?.key?.split('#')[0])).mat
  // u along (cos, sin), v along (sin, -cos): the frame of signals.js
  return {mat:row(mat),shift:[w.dx,w.dz],...box([c,0,s,0,0,1,0,0,s,0,-c,0,w.x,w.y,w.z,1],[w.u[0],0,w.v[0]],[w.u[1],w.h,w.v[1]],0)}
 })
 const protos=city.protos.list.map((p,i)=>PROTOS.some(r=>r.test(p.name))?i:-1).filter(i=>i>=0)
 // Small round things: a point and a reach say enough.
 const balls=boxes.filter(b=>b.ball).map(b=>[b.mat,...b.lo.map((v,k)=>+((v+b.hi[k])/2).toFixed(2)),+(b.far+.012).toFixed(3)])
 const mats=[...new Set(S.materials.flatMap((m,i)=>GONE.some(r=>r.test(m.key))&&TABLE[i]?[row(i)]:[]))]
 return {cook:city.source.hash,mats,protos,tris:boxes.filter(b=>!b.ball).map(b=>[b.mat,...b.row]),balls,move:moves.map(b=>[b.mat,...b.row,...b.shift]),count}
}
if(process.argv[1]&&fileURLToPath(import.meta.url).toLowerCase()===process.argv[1].replaceAll('/','\\').toLowerCase()){
 const {cook,mats,protos,tris,balls,move,count}=lists(),rows=l=>'[\n'+l.map(r=>JSON.stringify(r)).join(',\n')+']'
 writeFileSync('engine/edits.js','// Written by engine/edits.mjs, not by hand. Things of this cook that their modules draw now.\nexport default {"cook":'+JSON.stringify(cook)+',"mats":'+JSON.stringify(mats)+',"protos":'+JSON.stringify(protos)+',"tris":'+rows(tris)+',"balls":'+rows(balls)+',"move":'+rows(move)+'}\n')
 console.log('protos',protos.join(),'boxes',tris.length,'balls',balls.length,'triangles',count)
}
